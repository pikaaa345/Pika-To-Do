/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import android.content.*;
import android.webkit.*;
import android.os.*;
import android.security.keystore.*;
import android.util.Base64;
import android.app.job.*;
import java.io.*;
import java.net.*;
import java.security.*;
import java.security.cert.X509Certificate;
import javax.crypto.*;
import javax.crypto.spec.*;
import javax.net.ssl.*;
import org.json.*;
import java.util.concurrent.*;

public final class PrivateSync {
 static final String TAG="pika.sync.v1";
 static final ExecutorService pool=Executors.newSingleThreadExecutor();
 final Context ctx;
 final WebView web;
 PrivateSync(Context context,WebView w){ctx=context;web=w;}
 @JavascriptInterface public String model(){String m=android.os.Build.MODEL;return m==null||m.isEmpty()||m.startsWith("sdk_")?PikaLanguage.pick("Android 手机","Android phone"):m;}
 @JavascriptInterface public boolean enterTrial(){
  try{
   Account demo=Account.trial(ctx);
   if(demo.snapshot().isEmpty()){
    String empty="{\"revision\":0,\"lists\":[{\"id\":\"in\",\"name\":\"任务\",\"ico\":\"home\",\"color\":\"#3775ba\"}],\"tasks\":[],\"mode\":\"light\",\"backgrounds\":{},\"sorts\":{},\"showDone\":false,\"sound\":true}";
    if(!demo.put(-1,empty))return false;
   }
   return prefs().edit().putBoolean("trial",true).commit();
  }catch(Exception e){return false;}
 }
 @JavascriptInterface public boolean leaveTrial(){
  ctx.getSystemService(JobScheduler.class).cancel(510);
  return prefs().edit().remove("state").remove("trial").commit();
 }
 private void result(String value){
  web.post(()->web.evaluateJavascript("window.pikaScanResult?.("+JSONObject.quote(value)+")",null));
 }
 private void fallback(){
  web.post(()->{if(ctx instanceof Main)((Main)ctx).scanPhoto();else result("unavailable");});
 }
 // Standalone candidate: use the existing system-camera and local jsQR path.
 @JavascriptInterface public void scan(){fallback();}
 private SecretKey key()throws Exception{
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(ks.containsAlias(TAG))return (SecretKey)ks.getKey(TAG,null);
  KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
  gen.init(new KeyGenParameterSpec.Builder(TAG,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
  return gen.generateKey();
 }
 private SharedPreferences prefs(){return ctx.getSharedPreferences(TAG,0);}
 @JavascriptInterface public String load(){
  try{
   String s=prefs().getString("state","");if(s.isEmpty())return "null";
   byte[] raw=Base64.decode(s,2);Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
   c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,raw,0,12));return new String(c.doFinal(raw,12,raw.length-12),"UTF-8");
  }catch(Exception e){return "{\"error\":\"local\"}";}
 }
 @JavascriptInterface public boolean save(String json){
  try{
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
   ByteArrayOutputStream b=new ByteArrayOutputStream();b.write(c.getIV());b.write(c.doFinal(json.getBytes("UTF-8")));
   boolean ok=prefs().edit().putString("state",Base64.encodeToString(b.toByteArray(),2)).commit();
   if(ok){
    JSONObject obj=new JSONObject(json);
    JobScheduler js=ctx.getSystemService(JobScheduler.class);
    boolean enabled=obj.optBoolean("auto")&&obj.has("key");
    int mins=obj.optInt("minutes",30);
    if(mins!=15&&mins!=60)mins=30;
    JobInfo old=js.getPendingJob(510);
    if(!enabled)js.cancel(510);
    else if(old==null||old.getIntervalMillis()!=mins*60000L)js.schedule(new JobInfo.Builder(510,new ComponentName(ctx,SyncJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(mins*60000L).setPersisted(true).build());
   }
   return ok;
  }catch(Exception e){return false;}
 }
 static String request(JSONObject cfg,String payload)throws Exception{
  String host=cfg.getString("host"),pin=cfg.getString("pin");int port=cfg.getInt("port");
  if(!host.matches("[0-9.]{7,15}")||!pin.matches("[0-9a-f]{64}"))throw new IOException();
  SSLContext ssl=SSLContext.getInstance("TLS");
  ssl.init(null,new TrustManager[]{new X509TrustManager(){
   public X509Certificate[] getAcceptedIssuers(){return new X509Certificate[0];}
   public void checkClientTrusted(X509Certificate[] a,String b)throws java.security.cert.CertificateException{throw new java.security.cert.CertificateException();}
   public void checkServerTrusted(X509Certificate[] chain,String auth)throws java.security.cert.CertificateException{
    try{chain[0].checkValidity();if(!pin.equals(Account.sha(chain[0].getEncoded())))throw new GeneralSecurityException();}
    catch(Exception e){throw new java.security.cert.CertificateException();}
   }
  }},null);
  HttpsURLConnection c=(HttpsURLConnection)new URL("https",host,port,"/v1").openConnection();
  try{
   c.setSSLSocketFactory(ssl.getSocketFactory());c.setConnectTimeout(10000);c.setReadTimeout(18000);c.setInstanceFollowRedirects(false);
   c.setDoOutput(true);c.setRequestMethod("POST");c.setRequestProperty("Content-Type","application/json");
   byte[] data=payload.getBytes("UTF-8");if(data.length>12100000)throw new IOException();c.setFixedLengthStreamingMode(data.length);
   try(OutputStream f=c.getOutputStream()){f.write(data);}
   ByteArrayOutputStream r=new ByteArrayOutputStream();
   try(InputStream f=c.getInputStream()){
    byte[] b=new byte[32768];int n;while((n=f.read(b))>0){if(r.size()+n>12200000)throw new IOException();r.write(b,0,n);}
   }
   return r.toString("UTF-8");
  }finally{c.disconnect();}
 }
 @JavascriptInterface public void post(int id,String conf,String payload){
  pool.execute(()->{
   String res;
   try{res=request(new JSONObject(conf),payload);}
   catch(SSLHandshakeException|SSLPeerUnverifiedException e){res="{\"error\":\"pin\"}";}
   catch(Exception e){res="{\"error\":\"offline\"}";}
   String script="window.syncResponse("+id+","+JSONObject.quote(res)+")";
   // The job WebView has no window. View.post would wait for attachment.
   if(ctx instanceof SyncJob)((SyncJob)ctx).deliver(web,script);
   else web.post(()->web.evaluateJavascript(script,null));
  });
 }
}

