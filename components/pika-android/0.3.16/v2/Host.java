/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;

import android.content.*;
import android.webkit.JavascriptInterface;
import java.time.*;
import java.util.*;
import org.json.*;
import static local.pika.todo.Alarm.*;

final class Host {
 @android.webkit.JavascriptInterface public String systemLanguage(){return java.util.Locale.getDefault().toLanguageTag();}
 @JavascriptInterface public boolean saveSource(String text){
  if(text==null||text.length()>4000000)return false;
  activity.runOnUiThread(()->activity.exportFile("Pika-Sync-source.json",text.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
  return true;
 }
 final Main activity;
 final SharedPreferences prefs;
 @JavascriptInterface public void listReady(){activity.runOnUiThread(activity::firstFrame);}
 Host(Main a){activity=a;prefs=store(a);}
 static SharedPreferences store(Context c){return c.getSharedPreferences("pika-v2",0);}
 @JavascriptInterface public String snapshot(){return Account.of(activity).snapshot();}
 @JavascriptInterface public String legacy(){
  if(!snapshot().isEmpty())return "";
  SharedPreferences old=activity.getSharedPreferences("pika",0);
  JSONObject o=new JSONObject();
  try{
   o.put("tasks",new JSONArray(old.getString("tasks","[]")));
   o.put("lists",new JSONArray(old.getString("lists","[\"任务\"]")));
   for(String key:old.getAll().keySet())if(key.startsWith("scene"))o.put(key,old.getString(key,"lake"));
  }catch(JSONException e){throw new IllegalStateException(e);}
  return o.toString();
 }
 static void collect(JSONArray rows,Map<String,Task> out,Map<String,String> names)throws JSONException{
  for(int i=0;i<rows.length();i++){
   JSONObject item=rows.getJSONObject(i);
   if(!item.optBoolean("done")&&!item.optString("reminder").isEmpty()){
    Task t=new Task();
    String id=item.getString("id");
    t.put("id",id);t.put("title",item.getString("title"));t.put("list",names.get(item.getString("list")));
    long stamp=LocalDateTime.parse(item.getString("reminderDate")+"T"+item.getString("reminder")).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
    t.put("alarm",Long.toString(stamp+item.optInt("offset",0)));out.put(id,t);
   }
   if(item.has("steps"))collect(item.getJSONArray("steps"),out,names);
  }
 }
 static Map<String,Task> alarms(String json)throws JSONException{
  Map<String,Task> res=new HashMap<>();
  if(json.isEmpty())return res;
  JSONObject state=new JSONObject(json);
  JSONArray rows=state.getJSONArray("lists");
  Map<String,String> names=new HashMap<>();
  for(int i=0;i<rows.length();i++){
   JSONObject l=rows.getJSONObject(i);names.put(l.getString("id"),l.getString("name"));
  }
  collect(state.getJSONArray("tasks"),res,names);return res;
 }
 @JavascriptInterface public int write(int expected,String json){
  try{
   String before=snapshot();
   if((before.isEmpty()?-1:new JSONObject(before).getInt("revision"))!=expected)return 0;
   Map<String,Task> prior=alarms(before),now=alarms(json);
   if(before.isEmpty())for(Task t:new Book(activity).tasks)if(t.time()>0)prior.put(t.s("id"),t);
   if(!Account.of(activity).put(expected,json))return 0;
   boolean added=false;
   for(Task t:prior.values())if(!now.containsKey(t.s("id"))){
    t.flag("done",true);schedule(activity,t,true);
   }
   for(Task t:now.values())if(!t.equals(prior.get(t.s("id")))){
    schedule(activity,t,true);if(t.time()>System.currentTimeMillis())added=true;
   }
   if(added&&expected>=0)activity.runOnUiThread(activity::warn);
   return 1;
  }catch(Exception e){return -1;}
 }
 @JavascriptInterface public String files(String request){
  try{return Account.of(activity).request(new JSONObject(request),activity).toString();}
  catch(Exception e){return (PikaLanguage.english()?"{\"ok\":false,\"error\":\"Attachment failed. Check the file, size and task.\"}":"{\"ok\":false,\"error\":\"附件操作失败，请检查大小、文件和任务状态\"}");}
 }
 @JavascriptInterface public String styleStamp(){return Account.of(activity).styleStamp();}
 @JavascriptInterface public String look(String key){
  try{return Account.of(activity).look(key);}catch(Exception e){return "null";}
 }
 @JavascriptInterface public String lookKeys(){
  try{return Account.of(activity).lookKeys().toString();}catch(Exception e){return "null";}
 }
 @JavascriptInterface public boolean applyLooks(String json){
  try{return Account.of(activity).applyLooks(new org.json.JSONObject(json),false);}catch(Exception e){return false;}
 }
 @JavascriptInterface public boolean style(String key,String json){
  try{return Account.of(activity).applyLooks(new JSONObject().put(key,new JSONObject(json)),true);}catch(Exception e){return false;}
 }
 @JavascriptInterface public void permissions(){activity.runOnUiThread(activity::permissions);}
 @JavascriptInterface public void backup(String ui){activity.runOnUiThread(()->activity.export(ui));}
 @JavascriptInterface public void click(){activity.runOnUiThread(()->activity.web.playSoundEffect(android.view.SoundEffectConstants.CLICK));}
}
