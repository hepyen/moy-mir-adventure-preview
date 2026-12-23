package com.moymir.adventure.alarm;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;
import org.json.JSONObject;
import org.json.JSONArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Calendar;

@CapacitorPlugin(name="MiroAlarm",permissions={@Permission(alias="notifications",strings={Manifest.permission.POST_NOTIFICATIONS})})
public class MiroAlarmPlugin extends Plugin {
    private JSObject status(){
        android.content.SharedPreferences p=MiroAlarmScheduler.prefs(getContext());
        JSObject s=new JSObject();
        s.put("featureVersion",4503);
        s.put("firebaseReady",!com.google.firebase.FirebaseApp.getApps(getContext()).isEmpty());
        s.put("enabled",p.getBoolean("enabled",false));
        s.put("hour",p.getInt("hour",7));s.put("minute",p.getInt("minute",0));
        s.put("days",p.getInt("days",31));s.put("tone",p.getString("tone","sunrise"));
        s.put("voice",p.getBoolean("voice",true));
        s.put("vibrate",p.getBoolean("vibrate",true));s.put("gradual",p.getBoolean("gradual",true));
        s.put("snooze",p.getInt("snooze",5));
        s.put("exactAllowed",MiroAlarmScheduler.canSchedule(getContext()));
        s.put("nextAt",MiroAlarmScheduler.nextTime(getContext()));
        s.put("notificationsAllowed",Build.VERSION.SDK_INT<33||ContextCompat.checkSelfPermission(getContext(),Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);
        NotificationManager manager=(NotificationManager)getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
        s.put("fullScreenAllowed",Build.VERSION.SDK_INT<34||manager.canUseFullScreenIntent());
        return s;
    }
    @PluginMethod public void setPlayTimeOwner(PluginCall call) {
        String child=call.getString("child","");
        if(!child.isEmpty()&&!child.matches("[a-fA-F0-9-]{36}")){call.reject("Invalid child");return;}
        getContext().getSharedPreferences("miro_playtime_owner",0).edit().putString("child",child).apply();
        call.resolve();
    }
    @PluginMethod public void armPlayTime(PluginCall call) {
        String session = call.getString("session", "");
        String name = call.getString("childName", "").trim();
        boolean armed = PlayTimeAlarmReceiver.arm(getContext(), session,
            call.getLong("warningAt", 0L), call.getLong("endAt", 0L),
            name.substring(0, Math.min(name.length(), 80)),Boolean.TRUE.equals(call.getBoolean("penaltyEnabled",false)));
        JSObject out = new JSObject();
        out.put("armed", armed);
        call.resolve(out);
    }
    @PluginMethod public void cancelPlayTime(PluginCall call) {
        PlayTimeAlarmReceiver.cancel(getContext(), call.getString("session", ""));
        call.resolve();
    }
    @PluginMethod public void playTimeEvents(PluginCall call) {
        JSObject out=new JSObject();
        out.put("events",PlayTimeSignalEvents.events(getContext()));
        call.resolve(out);
    }
    @PluginMethod public void markPlayTimePending(PluginCall call) {
        PlayTimeAlarmReceiver.markChildDone(getContext(),call.getString("session",""));
        call.resolve();
    }
    @PluginMethod public void markPlayTimeEndShown(PluginCall call) {
        String session=call.getString("session","");
        if(PlayTimeAlarmReceiver.isCurrentSession(getContext(),session)) {
            PlayTimeSignalEvents.shown(getContext(),session);
        }
        call.resolve();
    }
    @PluginMethod public void acknowledgePlayTime(PluginCall call) {
        String session=call.getString("session","");
        if (PlayTimeAlarmReceiver.isCurrentSession(getContext(),session) || PlayTimeSignalEvents.isOpen(getContext(),session)) {
            PlayTimeSignalEvents.confirm(getContext(),session);
            PlayTimeAlarmReceiver.markChildDone(getContext(),session);
            getContext().stopService(new Intent(getContext(),PlayTimeAlarmService.class));
            PlayTimeAlarmService.removeNotice(getContext());
        }
        call.resolve();
    }
    @PluginMethod public void forgetPlayTimeEvent(PluginCall call) {
        PlayTimeSignalEvents.forget(getContext(),call.getString("session",""));
        call.resolve();
    }
    @PluginMethod public void clearRemoteWake(PluginCall call){getContext().getSharedPreferences("remote_wake",0).edit().clear().apply();call.resolve();}
    @PluginMethod public void registerRemoteWake(PluginCall call){
        String child=call.getString("child",""),device=call.getString("device","");
        if(!child.matches("[a-fA-F0-9-]{36}")||!device.matches("[a-fA-F0-9-]{36}")){call.reject("Invalid child");return;}
        if(Build.VERSION.SDK_INT>=33&&ContextCompat.checkSelfPermission(getContext(),Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){call.reject("Разрешите уведомления");return;}
        try{com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t->{if(!t.isSuccessful()){call.reject("Firebase registration failed");return;}getContext().getSharedPreferences("remote_wake",0).edit().putString("child",child).putString("device",device).apply();JSObject out=new JSObject();out.put("token",t.getResult());call.resolve(out);});}catch(Exception e){call.reject("Firebase unavailable",e);}
    }
    @PluginMethod public void getState(PluginCall call){call.resolve(status());}
    @PluginMethod public void playRemoteAlarm(PluginCall call){
        if(getContext().getSharedPreferences("remote_wake",0).getString("child","").isEmpty()){call.reject("Подключите будильник ребёнка");return;}
        String id=call.getString("id","");
        if(!id.matches("[a-fA-F0-9-]{36}")){call.reject("Invalid wake request");return;}
        try{
            ContextCompat.startForegroundService(getContext(),new Intent(getContext(),RemoteWakeService.class).putExtra("id",id).putExtra("local_only",true));
            call.resolve();
        }catch(Exception e){call.reject("Не удалось запустить системный будильник",e);}
    }
    @PluginMethod public void stopRemoteAlarm(PluginCall call){
        getContext().stopService(new Intent(getContext(),RemoteWakeService.class));call.resolve();
    }

    @PluginMethod public void syncLessons(PluginCall call){
        JSArray lessons=call.getArray("lessons");
        if(lessons==null||lessons.length()>100){call.reject("Некорректное школьное расписание");return;}
        try{
            JSONObject byDay=new JSONObject();
            for(int d=0;d<7;d++)byDay.put(Integer.toString(d),new JSONArray());
            for(int i=0;i<lessons.length();i++){
                JSONObject item=lessons.getJSONObject(i);
                int day=item.optInt("weekday",-1);
                String subject=item.optString("subject","").trim();
                if(day<0||day>6||subject.isEmpty()||subject.length()>100)continue;
                JSONArray dayLessons=byDay.getJSONArray(Integer.toString(day));
                if(dayLessons.length()<12)dayLessons.put(subject);
            }
            String schedule=byDay.toString();
            android.content.SharedPreferences prefs=MiroAlarmScheduler.prefs(getContext());
            if(!schedule.equals(prefs.getString("lessons_week",""))){
                prefs.edit().putString("lessons_week",schedule).putLong("lessons_updated",System.currentTimeMillis()).apply();
            }
            JSObject result=new JSObject();result.put("saved",true);
            result.put("today",MiroAlarmMessages.lessonSummary(getContext()));
            call.resolve(result);
        }catch(Exception e){call.reject("Не получилось сохранить уроки для будильника",e);}
    }
    @PluginMethod public void save(PluginCall call){
        int hour=call.getInt("hour",7),minute=call.getInt("minute",0);
        int days=call.getInt("days",31),snooze=call.getInt("snooze",5);
        String tone=call.getString("tone","sunrise");
        if(hour<0||hour>23||minute<0||minute>59||days<0||days>127||snooze<0||snooze>10||
            !("sunrise".equals(tone)||"robot".equals(tone)||"meadow".equals(tone))){
            call.reject("Некорректные настройки будильника");return;
        }
        boolean enabled=Boolean.TRUE.equals(call.getBoolean("enabled",false));
        if(enabled&&days==0){call.reject("Выберите хотя бы один день недели");return;}
        // Save the configuration even if the user has not yet granted exact-alarm permission.
        // The next activity resume (after Android settings) schedules the stored alarm.
        MiroAlarmScheduler.prefs(getContext()).edit().putBoolean("enabled",enabled)
          .putInt("hour",hour).putInt("minute",minute).putInt("days",days)
          .putInt("snooze",snooze).putString("tone",tone)
          .putBoolean("voice",Boolean.TRUE.equals(call.getBoolean("voice",true)))
          .putBoolean("vibrate",Boolean.TRUE.equals(call.getBoolean("vibrate",true)))
          .putBoolean("gradual",Boolean.TRUE.equals(call.getBoolean("gradual",true))).apply();
        if(enabled)MiroAlarmScheduler.scheduleDaily(getContext());else MiroAlarmScheduler.disable(getContext());
        call.resolve(status());
    }
    @PluginMethod public void requestExactAlarm(PluginCall call){
        if(Build.VERSION.SDK_INT>=31&&!MiroAlarmScheduler.canSchedule(getContext())){
            Intent i=new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getContext().getPackageName()));
            getActivity().startActivity(i);
        }
        call.resolve(status());
    }
    @PluginMethod public void requestFullScreen(PluginCall call){
        if(Build.VERSION.SDK_INT>=34){
            NotificationManager m=(NotificationManager)getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
            if(!m.canUseFullScreenIntent()){
                Intent i=new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,Uri.parse("package:"+getContext().getPackageName()));
                getActivity().startActivity(i);
            }
        }
        call.resolve(status());
    }
    @PluginMethod public void requestNotifications(PluginCall call){
        if(Build.VERSION.SDK_INT>=33&&ContextCompat.checkSelfPermission(getContext(),Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
            requestPermissionForAlias("notifications",call,"notificationResult");
        }else call.resolve(status());
    }
    @PermissionCallback private void notificationResult(PluginCall call){call.resolve(status());}
    @PluginMethod public void test(PluginCall call){
        if(!MiroAlarmScheduler.canSchedule(getContext())){call.reject("Сначала разрешите точные будильники");return;}
        // Test runs only if enabled; it does not alter the weekly recurring schedule.
        if(!MiroAlarmScheduler.prefs(getContext()).getBoolean("enabled",false)){call.reject("Включите и сохраните будильник");return;}
        MiroAlarmScheduler.test(getContext());call.resolve();
    }
    @Override protected void handleOnResume(){
        super.handleOnResume();
        if(MiroAlarmScheduler.canSchedule(getContext()))MiroAlarmScheduler.scheduleDaily(getContext());
    }
}
