package com.moymir.adventure.alarm;
import android.content.Intent;
import android.content.SharedPreferences;
import android.app.NotificationManager;
import android.app.NotificationChannel;
import androidx.core.content.ContextCompat;
import androidx.core.app.NotificationCompat;
import androidx.annotation.NonNull;
import com.google.firebase.messaging.RemoteMessage;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import java.util.Map;

public class RemoteWakeMessaging extends MessagingService {
 @Override public void onMessageReceived(@NonNull RemoteMessage message){
  Map<String,String> d=message.getData();
  if("playtime_arm".equals(d.get("kind"))){
   String child=d.get("child_id"),session=d.get("source_id");
   if(child==null||session==null||!session.matches("[a-fA-F0-9-]{36}")||!child.equals(getSharedPreferences("miro_playtime_owner",MODE_PRIVATE).getString("child","")))return;
   try{
    long end=Long.parseLong(d.get("end_at"));long now=System.currentTimeMillis();
    if(end<=now||end>now+7200000L)return;
    String name=d.get("child_name");if(name==null)name="Илья";
    boolean armed=PlayTimeAlarmReceiver.arm(this,session,end-300000L,end,name.substring(0,Math.min(name.length(),80)),true);
    NotificationManager nm=getSystemService(NotificationManager.class);
    if(android.os.Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("playtime_approved","Разрешение игрового времени",NotificationManager.IMPORTANCE_HIGH));
    nm.notify(7424,new NotificationCompat.Builder(this,"playtime_approved").setSmallIcon(com.moymir.adventure.R.mipmap.ic_launcher).setContentTitle("Папа разрешил играть").setContentText(armed?"Таймер запущен. Миро предупредит за пять минут.":"Открой Мой мир и разреши точные будильники.").setPriority(NotificationCompat.PRIORITY_HIGH).setContentIntent(PlayTimeAlarmReceiver.open(this)).setAutoCancel(true).build());
   }catch(Exception e){android.util.Log.w("PlayTimeAlarm","Could not handle approved session",e);}
   return;
  }
  if(!"remote_wake".equals(d.get("kind"))){super.onMessageReceived(message);return;}
  SharedPreferences p=getSharedPreferences("remote_wake",MODE_PRIVATE);
  String id=d.get("request_id"),key=d.get("request_key");
  if(id==null||key==null||!id.matches("[a-fA-F0-9-]{36}")||!key.matches("[a-fA-F0-9-]{36}")||id.equals(p.getString("last",""))||!p.getString("child","").equals(d.get("child_id"))||!p.getString("device","").equals(d.get("device_id")))return;
  try{if(Long.parseLong(d.get("expires_at"))<=System.currentTimeMillis())return;}catch(Exception e){return;}
  Intent i=new Intent(this,RemoteWakeService.class).putExtra("id",id).putExtra("key",key);
  try{ContextCompat.startForegroundService(this,i);p.edit().putString("last",id).apply();}
  catch(RuntimeException e){
   NotificationManager nm=getSystemService(NotificationManager.class);
   if(android.os.Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("remote_wake_fallback","Сигнал от родителей",NotificationManager.IMPORTANCE_HIGH));
   nm.notify(7413,new NotificationCompat.Builder(this,"remote_wake_fallback").setSmallIcon(com.moymir.adventure.R.mipmap.ic_launcher).setContentTitle("Илья, пора вставать!").setContentText("Родители отправили сигнал пробуждения").setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true).build());
  }
 }
}
