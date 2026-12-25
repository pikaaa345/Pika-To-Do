/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.*;
import org.json.*;

public class Alarm extends BroadcastReceiver {
 static final String CHANNEL="tasks";
 static class Task extends HashMap<String,String>{
  String s(String k){String v=get(k); return v==null?"":v;}
  boolean yes(String k){return "1".equals(s(k));}
  void flag(String k,boolean v){put(k,v?"1":"");}
  void toggle(String k){flag(k,!yes(k));}
  long time(){return s("alarm").isEmpty()?0:Long.parseLong(s("alarm"));}
 }
 static class Book {
  ArrayList<Task> tasks=new ArrayList<>();
  ArrayList<String> lists=new ArrayList<>();
  SharedPreferences prefs;
  Book(Context c){
   prefs=c.getSharedPreferences("pika",0);
   try{
    JSONArray a=new JSONArray(prefs.getString("tasks","[]"));
    for(int i=0;i<a.length();i++){
     JSONObject o=a.getJSONObject(i);Task t=new Task();
     for(Iterator<String> j=o.keys();j.hasNext();){String k=j.next();t.put(k,o.getString(k));}
     tasks.add(t);
    }
    a=new JSONArray(prefs.getString("lists","[\"任务\"]"));
    for(int i=0;i<a.length();i++)lists.add(a.getString(i));
   }catch(JSONException e){throw new IllegalStateException(e);}
  }
  void save(){
   JSONArray a=new JSONArray(); for(Task t:tasks)a.put(new JSONObject(t));
   prefs.edit().putString("tasks",a.toString()).putString("lists",new JSONArray(lists).toString()).apply();
  }
 }
 static boolean exact(Context c){return Build.VERSION.SDK_INT<31||c.getSystemService(AlarmManager.class).canScheduleExactAlarms();}
 static void schedule(Context c, Task t,boolean clear){
  String id=t.s("id");
  AlarmManager am=c.getSystemService(AlarmManager.class);
  PendingIntent p=PendingIntent.getBroadcast(c,0,new Intent(c,Alarm.class).setAction(id),PendingIntent.FLAG_IMMUTABLE);
  am.cancel(p);
  if(clear)c.getSystemService(NotificationManager.class).cancel(id,1);
  if(t.yes("done")||t.time()<=System.currentTimeMillis())return;
  if(exact(c))try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.time(),p);return;}catch(SecurityException ignored){}
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,t.time(),p);
 }
 public void onReceive(Context c,Intent in){
  String action=in.getAction();
  boolean reset=Intent.ACTION_TIME_CHANGED.equals(action)||Intent.ACTION_TIMEZONE_CHANGED.equals(action)||Intent.ACTION_BOOT_COMPLETED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)||"android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(action);
  String json=Account.personal(c).snapshot();Collection<Task> pending; try{pending=json.isEmpty()?new Book(c).tasks:Host.alarms(json).values();if(Account.of(c)!=Account.personal(c)){pending=new ArrayList<>(pending);pending.addAll(Host.alarms(Account.of(c).snapshot()).values());}}catch(Exception e){return;} for(Task t:pending){
   if(reset){if(t.time()>0)schedule(c,t,false);continue;}
   if(!t.s("id").equals(action)||t.yes("done")||t.time()==0||t.time()>System.currentTimeMillis()+1000)continue;
   NotificationManager nm=c.getSystemService(NotificationManager.class);
   PendingIntent tap=PendingIntent.getActivity(c,0,new Intent(c,Main.class).setAction(action).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE);
   nm.notify(action,1,new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_reminder)
     .setContentTitle(t.s("title")).setContentText("Pika To-Do · "+t.s("list")).setVisibility(Notification.VISIBILITY_PRIVATE)
     .setContentIntent(tap).setAutoCancel(true).build());
  }
 }
}

