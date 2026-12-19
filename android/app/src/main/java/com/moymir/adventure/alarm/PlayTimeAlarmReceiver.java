package com.moymir.adventure.alarm;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.content.ContextCompat;
import com.moymir.adventure.MainActivity;

public final class PlayTimeAlarmReceiver extends BroadcastReceiver {
    static final String WARNING = "com.moymir.adventure.playtime.WARNING";
    static final String END = "com.moymir.adventure.playtime.END";
    static final String CONFIRM = "com.moymir.adventure.playtime.CONFIRM";
    static final String STOP = "com.moymir.adventure.playtime.STOP";
    private static final int FLAGS = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
    private static final String STORE = "miro_playtime_alarm_v1";

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
    }

    private static AlarmManager manager(Context context) {
        return (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
    }

    static boolean isCurrentSession(Context context,String session) {
        return session != null && !session.isEmpty() && session.equals(prefs(context).getString("session",""));
    }

    static void markChildDone(Context context,String session) {
        if(isCurrentSession(context,session))prefs(context).edit().putBoolean("child_done",true).commit();
    }
    static boolean waitingForParent(Context context,String session) {
        return isCurrentSession(context,session)&&prefs(context).getBoolean("child_done",false);
    }

    static PendingIntent open(Context context) {
        return PendingIntent.getActivity(context, 7421,
            new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP),
            FLAGS);
    }

    private static PendingIntent operation(Context context, String action, String session, long at) {
        int code = WARNING.equals(action) ? 7422 : 7423;
        return PendingIntent.getBroadcast(context, code,
            new Intent(context, PlayTimeAlarmReceiver.class).setAction(action)
                .putExtra("session", session).putExtra("at", at), FLAGS);
    }

    private static void clear(Context context) {
        prefs(context).edit().clear().commit();
        manager(context).cancel(operation(context, WARNING, "", 0));
        manager(context).cancel(operation(context, END, "", 0));
        context.stopService(new Intent(context, PlayTimeAlarmService.class));
    }

    static boolean arm(Context context, String session, long warningAt, long endAt, String childName, boolean penaltyEnabled) {
        long now = System.currentTimeMillis();
        if (session.isEmpty() || endAt <= now || !MiroAlarmScheduler.canSchedule(context)) return false;
        if (session.equals(prefs(context).getString("session", "")) &&
            endAt == prefs(context).getLong("endAt", 0)) return true;

        clear(context);
        if (!prefs(context).edit().putString("session", session).putLong("endAt", endAt)
            .putString("childName", childName).putBoolean("penaltyEnabled",penaltyEnabled).commit()) return false;
        try {
            PendingIntent show = open(context);
            manager(context).setAlarmClock(new AlarmManager.AlarmClockInfo(endAt, show),
                operation(context, END, session, endAt));
            if (warningAt > now && endAt - warningAt == 300000L) {
                manager(context).setAlarmClock(new AlarmManager.AlarmClockInfo(warningAt, show),
                    operation(context, WARNING, session, warningAt));
            }
            return true;
        } catch (RuntimeException e) {
            clear(context);
            android.util.Log.w("PlayTimeAlarm", "Could not schedule", e);
            return false;
        }
    }

    static void cancel(Context context, String session) {
        if (!session.isEmpty() && session.equals(prefs(context).getString("session", ""))) clear(context);
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (CONFIRM.equals(action)) {
            String id=intent.getStringExtra("session");
            if (isCurrentSession(context,id)||PlayTimeSignalEvents.isOpen(context,id)) {
                PlayTimeSignalEvents.confirm(context,id);
                markChildDone(context,id);
            }
            context.stopService(new Intent(context,PlayTimeAlarmService.class));
            PlayTimeAlarmService.removeNotice(context);
            return;
        }
        if (STOP.equals(action)) {
            context.stopService(new Intent(context, PlayTimeAlarmService.class));
            return;
        }
        if (!WARNING.equals(action) && !END.equals(action)) return;
        SharedPreferences state = prefs(context);
        String session = intent.getStringExtra("session");
        if (session == null || !session.equals(state.getString("session", ""))) return;
        long at = intent.getLongExtra("at", 0);
        long now = System.currentTimeMillis();
        if (at <= 0 || now < at - 2000 || now > at + 90000) return;
        try {
            ContextCompat.startForegroundService(context, new Intent(context, PlayTimeAlarmService.class)
                .putExtra("warning", WARNING.equals(action)).putExtra("session",session)
                .putExtra("childName", state.getString("childName", ""))
                .putExtra("penaltyEnabled",state.getBoolean("penaltyEnabled",false)));
        } catch (RuntimeException e) {
            android.util.Log.w("PlayTimeAlarm", "Could not play alarm", e);
        }
    }
}
