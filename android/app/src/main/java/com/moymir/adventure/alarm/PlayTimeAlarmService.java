package com.moymir.adventure.alarm;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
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
    private static final String CHANNEL = "miro_playtime_v1";
    private static final int NOTICE = 7420;
    private static final long RING_MS = 14000;
    private static final AudioAttributes ALARM_AUDIO = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private MediaPlayer tone;
    private TextToSpeech voice;

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf(startId);
            return START_NOT_STICKY;
        }
        releaseAudio();
        boolean warning = intent.getBooleanExtra("warning", false);
        String message = warning ? "У тебя осталось пять минут." : "Игровое время закончилось.";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Миро · Игровое время",
                NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(null, null);
            ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(channel);
        }
        PendingIntent dismiss = PendingIntent.getBroadcast(this, 7424,
            new Intent(this, PlayTimeAlarmReceiver.class).setAction(PlayTimeAlarmReceiver.STOP),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        startForeground(NOTICE, new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.mipmap.ic_launcher).setContentTitle("Миро · Игровое время")
            .setContentText(message).setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE).setSilent(true).setOngoing(true)
            .setContentIntent(PlayTimeAlarmReceiver.open(this))
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Выключить сигнал", dismiss).build());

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
        if (warning) {
            String name = intent.getStringExtra("childName");
            String words = name == null || name.trim().isEmpty() ? message : name.trim() + ", у тебя осталось пять минут.";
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
        handler.postDelayed(() -> stopSelf(startId), RING_MS);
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
