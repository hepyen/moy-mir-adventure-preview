package com.moymir.adventure.alarm;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.moymir.adventure.MainActivity;

public final class PlayTimeAlarmActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        showAlarm(getIntent());
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        showAlarm(intent);
    }
    private void showAlarm(Intent intent) {
        String session = intent.getStringExtra("session");
        boolean warning = intent.getBooleanExtra("warning", false);
        if (!PlayTimeAlarmReceiver.isCurrentSession(this, session) &&
            (warning || !PlayTimeSignalEvents.isOpen(this, session))) { finish(); return; }
        boolean waiting=PlayTimeAlarmReceiver.waitingForParent(this,session);
        if (!warning&&!waiting) PlayTimeSignalEvents.shown(this, session);
        boolean penalty=intent.getBooleanExtra("penaltyEnabled",false);
        String name = intent.getStringExtra("childName");
        String prefix = name == null || name.trim().isEmpty() ? "" : name.trim() + ", ";
        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setGravity(Gravity.CENTER);
        content.setBackgroundColor(Color.rgb(17,30,51));
        int pad = (int)(28 * getResources().getDisplayMetrics().density);
        content.setPadding(pad,pad,pad,pad);
        TextView title = new TextView(this);
        title.setText(warning ? "Миро · осталось 5 минут" : "Миро · время вышло");
        title.setTextSize(32);
        title.setTextColor(Color.WHITE);
        title.setGravity(Gravity.CENTER);
        content.addView(title);
        TextView message = new TextView(this);
        message.setText(waiting?"Окончание отмечено. Ждём подтверждения родителя.":warning
            ? prefix + "у тебя осталось пять минут игрового времени. Пожалуйста, закончи игру вовремя."+
                (penalty?" Если не отметишь окончание, за каждую полную минуту вычитается 20 баллов, максимум 100. Если нужно больше времени, поговори с папой или закончи вовремя.":"")
            : prefix + "игровое время закончилось. Выключи игру и нажми «Я закончил»."+
                (penalty?"\nКаждая полная минута без подтверждения: −20 баллов, не больше 100.":""));
        message.setTextSize(21);
        message.setTextColor(Color.rgb(215,233,250));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0,pad,0,pad);
        content.addView(message);
        Button confirm = new Button(this);
        confirm.setText(warning||waiting ? "Понятно" : "Я закончил");
        confirm.setOnClickListener(v -> {
            if (!warning&&!waiting) {
                PlayTimeSignalEvents.confirm(this, session);
                PlayTimeAlarmReceiver.markChildDone(this, session);
            }
            stopService(new Intent(this,PlayTimeAlarmService.class));
            PlayTimeAlarmService.removeNotice(this);
            if(!warning&&!waiting) startActivity(new Intent(this,MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
            finish();
        });
        content.addView(confirm);
        setContentView(content);
    }
}
