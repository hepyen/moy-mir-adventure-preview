package com.moymir.adventure.alarm;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import androidx.core.app.NotificationCompat;
import com.moymir.adventure.R;
import java.util.Locale;
import java.util.Set;

public final class PlayTimeAlarmService extends Service {
    private static final String CHANNEL = "miro_playtime_v2";
    private static final int NOTICE = 7420;
    private static final long RING_MS = 14000;
    private static final AudioAttributes ALARM_AUDIO = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer tone;
    private TextToSpeech voice;
    private boolean endAlarm;
    private String sessionId;

    static void removeNotice(Context context) {
        ((NotificationManager)context.getSystemService(NOTIFICATION_SERVICE)).cancel(NOTICE);
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf(startId);
            return START_NOT_STICKY;
        }
        releaseAudio();
        boolean warning = intent.getBooleanExtra("warning", false);
        boolean penalty = intent.getBooleanExtra("penaltyEnabled",false);
        String message = warning ? "У тебя осталось пять минут игрового времени. Пожалуйста, закончи игру вовремя." : "Игровое время закончилось. Подтверди: «Я закончил».";
        String session= intent.getStringExtra("session");
        boolean waiting=PlayTimeAlarmReceiver.waitingForParent(this,session);
        if(waiting)message="Окончание отмечено. Ждём подтверждения родителя.";
        sessionId=session; endAlarm=!warning;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Миро · Игровое время",
                NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(null, null);
            ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(channel);
        }
        PendingIntent dismiss = PendingIntent.getBroadcast(this, 7424,
            new Intent(this, PlayTimeAlarmReceiver.class).setAction(PlayTimeAlarmReceiver.STOP),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent alarmScreen=PendingIntent.getActivity(this, warning ? 7425 : 7426,
            new Intent(this,PlayTimeAlarmActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("warning",warning).putExtra("session",session).putExtra("childName",intent.getStringExtra("childName")).putExtra("penaltyEnabled",penalty&&!waiting),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder notice=new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Миро · Игровое время")
            .setContentText(message).setStyle(new NotificationCompat.BigTextStyle().bigText(message))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setOngoing(warning)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(alarmScreen).setFullScreenIntent(alarmScreen,true);
        if(warning||waiting) notice.addAction(android.R.drawable.ic_menu_close_clear_cancel,"Выключить звук",dismiss);
        else {
            PendingIntent confirm=PendingIntent.getBroadcast(this,7427,
                new Intent(this,PlayTimeAlarmReceiver.class).setAction(PlayTimeAlarmReceiver.CONFIRM).putExtra("session",session),
                PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
            notice.addAction(android.R.drawable.checkbox_on_background,"Я закончил",confirm);
        }
        startForeground(NOTICE,notice.build());

        String ringtone = MiroAlarmScheduler.prefs(this).getString("tone", "sunrise");
        int raw = "robot".equals(ringtone) ? R.raw.miro_alarm_robot :
            "meadow".equals(ringtone) ? R.raw.miro_alarm_meadow : R.raw.miro_alarm_sunrise;
        try {
            tone = MediaPlayer.create(this, raw, ALARM_AUDIO, AudioManager.AUDIO_SESSION_ID_GENERATE);
            if (tone != null) {
                tone.setLooping(true);
                tone.setVolume(1f, 1f);
                tone.start();
            }
        } catch (RuntimeException e) {
            android.util.Log.w("PlayTimeAlarm", "Cannot start game timer melody", e);
        }
        if (warning&&!waiting) {
            String name = intent.getStringExtra("childName");
            String first = name == null || name.trim().isEmpty() ? "Осталось пять минут игрового времени." : name.trim() + ", у тебя осталось пять минут.";
            String words = first + (penalty ? " За минуту просрочки минус двадцать баллов. Попроси папу продлить время или закончи вовремя." : " Пожалуйста, закончи игру вовремя.");
            try {
                voice = new TextToSpeech(this, status -> handler.post(() -> {
                    if (status != TextToSpeech.SUCCESS || voice == null) return;
                    try {
                        Set<Voice> available = voice.getVoices();
                        if (available == null) return;
                        Voice russian = null;
                        for (Voice candidate : available) {
                            if ("ru".equals(candidate.getLocale().getLanguage()) && !candidate.isNetworkConnectionRequired()
                                    && (candidate.getFeatures() == null ||
                                        !candidate.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) {
                                russian = candidate;
                                break;
                            }
                        }
                        if (russian == null || voice.setVoice(russian) != TextToSpeech.SUCCESS) return;
                        voice.setAudioAttributes(ALARM_AUDIO);
                        handler.postDelayed(() -> {
                            if (voice == null) return;
                            if (voice.speak(words, TextToSpeech.QUEUE_FLUSH, null, "playtime-warning") == TextToSpeech.SUCCESS
                                    && tone != null) tone.setVolume(0.18f, 0.18f);
                        }, 1800);
                    } catch (RuntimeException e) {
                        android.util.Log.w("PlayTimeAlarm", "Offline Russian voice unavailable", e);
                    }
                }));
            } catch (RuntimeException e) {
                android.util.Log.w("PlayTimeAlarm", "Speech service unavailable", e);
            }
        }
        handler.postDelayed(() -> {
            if(endAlarm && !PlayTimeSignalEvents.isConfirmed(this,sessionId)) stopForeground(STOP_FOREGROUND_DETACH);
            stopSelf(startId);
        }, RING_MS);
        return START_NOT_STICKY;
    }

    private void releaseAudio() {
        handler.removeCallbacksAndMessages(null);
        if (tone != null) { tone.release(); tone = null; }
        if (voice != null) { voice.stop(); voice.shutdown(); voice = null; }
    }

    @Override public void onDestroy() {
        releaseAudio();
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}
