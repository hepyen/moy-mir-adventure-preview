package com.moymir.adventure.alarm;
import android.app.*;
import android.content.*;
import android.media.*;
import android.os.*;
import androidx.core.app.NotificationCompat;
import com.moymir.adventure.R;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public class RemoteWakeService extends Service {
 static final String CHANNEL="remote_wake_alarm_v2",ACTION_AWAKE="com.moymir.adventure.remote.AWAKE";
 static final int NOTIFY=7412;
 private static final ExecutorService network=Executors.newSingleThreadExecutor();
 private final Handler handler=new Handler(Looper.getMainLooper());
 private MediaPlayer player;private Vibrator vibrator;private String id,key;
 private AudioManager alarmAudio;private int oldAlarmVolume=-1,forcedAlarmVolume=-1;
 private long rampStarted=-1;private boolean localOnly=false;
 private void preferSpeaker(){
  alarmAudio=(AudioManager)getSystemService(AUDIO_SERVICE);
  if(alarmAudio==null)return;
  for(AudioDeviceInfo d:alarmAudio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)){
   if(d.getType()==AudioDeviceInfo.TYPE_BUILTIN_SPEAKER){player.setPreferredDevice(d);break;}
  }
 }
 private boolean onSpeaker(){
  if(player==null||Build.VERSION.SDK_INT<28)return false;
  AudioDeviceInfo d=player.getRoutedDevice();
  return d!=null&&d.getType()==AudioDeviceInfo.TYPE_BUILTIN_SPEAKER;
 }
 private void raiseAlarmVolume(){
  if(alarmAudio==null||alarmAudio.isVolumeFixed())return;
  try{
   if(oldAlarmVolume<0)oldAlarmVolume=alarmAudio.getStreamVolume(AudioManager.STREAM_ALARM);
   forcedAlarmVolume=alarmAudio.getStreamMaxVolume(AudioManager.STREAM_ALARM);
   alarmAudio.setStreamVolume(AudioManager.STREAM_ALARM,forcedAlarmVolume,0);
   android.util.Log.i("RemoteWake","Alarm stream "+alarmAudio.getStreamVolume(AudioManager.STREAM_ALARM)+"/"+forcedAlarmVolume);
  }catch(Exception e){android.util.Log.w("RemoteWake","Alarm volume unavailable",e);}
 }
 private void restoreAlarmVolume(){
  try{if(alarmAudio!=null&&oldAlarmVolume>=0&&forcedAlarmVolume>=0&&alarmAudio.getStreamVolume(AudioManager.STREAM_ALARM)==forcedAlarmVolume)
   alarmAudio.setStreamVolume(AudioManager.STREAM_ALARM,oldAlarmVolume,0);
  }catch(Exception e){android.util.Log.w("RemoteWake","Alarm volume restore failed",e);}
  finally{oldAlarmVolume=-1;forcedAlarmVolume=-1;rampStarted=-1;}
 }
 private final Runnable volumeRamp=new Runnable(){public void run(){
  if(player==null||!ringing)return;
  try{
   if(onSpeaker()){
    if(rampStarted<0){raiseAlarmVolume();rampStarted=SystemClock.elapsedRealtime();}
    float v=Math.min(1f,.2f+.8f*(SystemClock.elapsedRealtime()-rampStarted)/1500f);
    player.setVolume(v,v);
   }else{
    player.setVolume(.08f,.08f);
    if(rampStarted>=0)restoreAlarmVolume();
   }
  }catch(Exception e){android.util.Log.w("RemoteWake","Volume ramp failed",e);}
  handler.postDelayed(this,150);
 }};
 public static boolean ringing=false;
 public static void event(String id,String key,String event){
  if(id==null||key==null)return;
  network.execute(()->{try{
   HttpURLConnection c=(HttpURLConnection)new URL("https://ueqtitxbvsnqmbudwxwu.supabase.co/rest/v1/rpc/moymir_wake_native_event").openConnection();
   c.setConnectTimeout(5000);c.setReadTimeout(5000);c.setRequestMethod("POST");c.setDoOutput(true);
   c.setRequestProperty("apikey","sb_publishable_qWop6aV_TzUgWwn_0YCCzg_QzstXqKQ");c.setRequestProperty("Content-Type","application/json");
   byte[] body=new JSONObject().put("p_id",id).put("p_key",key).put("p_event",event).toString().getBytes(StandardCharsets.UTF_8);
   try(java.io.OutputStream out=c.getOutputStream()){out.write(body);} c.getResponseCode();c.disconnect();
  }catch(Exception ignored){}});
 }
 @Override public int onStartCommand(Intent i,int flags,int startId){
  if(i==null){stopSelf();return START_NOT_STICKY;}
  if(ACTION_AWAKE.equals(i.getAction())){if(ringing&&!localOnly)event(id,key,"awake");stopSelf();return START_NOT_STICKY;}
  if(ringing)return START_NOT_STICKY;
  localOnly=i.getBooleanExtra("local_only",false);id=i.getStringExtra("id");key=i.getStringExtra("key");if(id==null||(!localOnly&&key==null)){stopSelf();return START_NOT_STICKY;}
  NotificationManager nm=getSystemService(NotificationManager.class);
  if(Build.VERSION.SDK_INT>=26){NotificationChannel ch=new NotificationChannel(CHANNEL,"Удалённый будильник Миро",NotificationManager.IMPORTANCE_HIGH);ch.setSound(null,null);ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);nm.createNotificationChannel(ch);}
  PendingIntent open=PendingIntent.getActivity(this,7412,new Intent(this,RemoteWakeActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  PendingIntent awake=PendingIntent.getService(this,7414,new Intent(this,RemoteWakeService.class).setAction(ACTION_AWAKE),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  Notification n=new NotificationCompat.Builder(this,CHANNEL).setSmallIcon(R.mipmap.ic_launcher).setContentTitle("☀ Илья, пора вставать!").setContentText("Родители отправили сигнал пробуждения").setCategory(NotificationCompat.CATEGORY_ALARM).setPriority(NotificationCompat.PRIORITY_MAX).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setContentIntent(open).setFullScreenIntent(open,!localOnly).addAction(android.R.drawable.ic_menu_close_clear_cancel,"Я проснулся",awake).build();
  try{if(Build.VERSION.SDK_INT>=29)startForeground(NOTIFY,n,android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);else startForeground(NOTIFY,n);}catch(Exception e){stopSelf();return START_NOT_STICKY;}
  ringing=true;
  try{player=new MediaPlayer();player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
   player.setWakeMode(this,PowerManager.PARTIAL_WAKE_LOCK);try(android.content.res.AssetFileDescriptor fd=getResources().openRawResourceFd(R.raw.miro_alarm_remote)){player.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());}player.setLooping(true);player.setVolume(.08f,.08f);player.prepare();preferSpeaker();player.start();handler.post(volumeRamp);
  }catch(Exception e){android.util.Log.e("RemoteWake","Alarm audio failed",e);restoreAlarmVolume();}
  try{vibrator=(Vibrator)getSystemService(VIBRATOR_SERVICE);if(vibrator!=null&&vibrator.hasVibrator()){long[] pattern={0,300,350,300,1500};if(Build.VERSION.SDK_INT>=26)vibrator.vibrate(VibrationEffect.createWaveform(pattern,0));else vibrator.vibrate(pattern,0);}}catch(Exception ignored){}
  if(!localOnly)event(id,key,"received");handler.postDelayed(()->stopSelf(),45000);return START_NOT_STICKY;
 }
 @Override public void onDestroy(){ringing=false;handler.removeCallbacksAndMessages(null);if(vibrator!=null)vibrator.cancel();if(player!=null){try{player.stop();}catch(Exception ignored){}player.release();}restoreAlarmVolume();super.onDestroy();}
 @Override public IBinder onBind(Intent i){return null;}
}
