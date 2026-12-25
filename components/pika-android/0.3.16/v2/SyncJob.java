/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import android.app.job.*;
import android.webkit.*;
import java.io.*;
import java.util.*;
public class SyncJob extends JobService {
 static volatile boolean foreground;
 private WebView web;
 private volatile JobParameters running;
 private final android.os.Handler main=new android.os.Handler(android.os.Looper.getMainLooper());
 private Runnable timeout;
 void deliver(WebView target,String script){
  main.post(()->{if(web==target&&running!=null)target.evaluateJavascript(script,null);});
 }
 public boolean onStartJob(JobParameters params){
  if(foreground||running!=null)return false;
  running=params;
  web=new WebView(this);
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setBlockNetworkLoads(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
  web.addJavascriptInterface(new PrivateSync(this,web),"PikaPrivate");
  web.addJavascriptInterface(new Worker(params),"PikaBackground");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(url.startsWith(Main.SITE)){
     String path=url.substring(Main.SITE.length());
     if(path.matches("(job[.]html|(language|engine|protocol|io|job|motion|photo-format|look-sync)[.]js)"))try{
      return new WebResourceResponse(path.endsWith(".js")?"application/javascript":"text/html","UTF-8",getAssets().open(path));
     }catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  web.loadUrl(Main.SITE+"job.html");
  timeout=()->{if(running==params)finish(true);};
  main.postDelayed(timeout,90000);return true;
 }
 private void finish(boolean send){
  JobParameters p=running;running=null;
  if(timeout!=null){main.removeCallbacks(timeout);timeout=null;}
  if(web!=null){web.destroy();web=null;}
  if(send&&p!=null)jobFinished(p,false);
 }
 public boolean onStopJob(JobParameters p){finish(false);return false;}
 public void onDestroy(){finish(false);super.onDestroy();}
 private final class Worker{
  private final JobParameters owner;
  Worker(JobParameters p){owner=p;}
 @JavascriptInterface public String look(String key){
  try{return Account.of(SyncJob.this).look(key);}catch(Exception e){return "null";}
 }
 @JavascriptInterface public String lookKeys(){
  try{return Account.of(SyncJob.this).lookKeys().toString();}catch(Exception e){return "null";}
 }
 @JavascriptInterface public boolean applyLooks(String json){
  try{return idle()&&Account.of(SyncJob.this).applyLooks(new org.json.JSONObject(json),false);}catch(Exception e){return false;}
 }

  @JavascriptInterface public boolean idle(){return running==owner&&!foreground;}
  @JavascriptInterface public String snapshot(){return Account.of(SyncJob.this).snapshot();}
  @JavascriptInterface public boolean replace(int rev,String json){
   try{
    Map<String,Alarm.Task> old=Host.alarms(snapshot()),next=Host.alarms(json);
    if(!idle()||!Account.of(SyncJob.this).put(rev,json))return false;
    for(Alarm.Task t:old.values())if(!next.containsKey(t.s("id"))){t.flag("done",true);Alarm.schedule(SyncJob.this,t,true);}
    for(Alarm.Task t:next.values())if(!t.equals(old.get(t.s("id"))))Alarm.schedule(SyncJob.this,t,true);
    return true;
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public void done(){main.post(()->{if(running==owner)finish(true);});}
 }
}
