/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.graphics.Color;
import java.io.*;
import java.util.*;
import org.json.*;

public class Main extends Activity {
 WebView web;
 private View launchCover;
 private boolean firstFrameQueued;
 private final Runnable reveal=()->{
  if(launchCover==null||isDestroyed()||isFinishing())return;
  launchCover.setVisibility(View.GONE);
  web.evaluateJavascript("window.pikaFirstFrame?.()",null);
  launchCover=null;
  web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
  reportFullyDrawn();
 };
 void firstFrame(){
  if(firstFrameQueued||web==null||isDestroyed()||isFinishing())return;
  firstFrameQueued=true;
  web.postVisualStateCallback(1,new WebView.VisualStateCallback(){
   public void onComplete(long n){web.removeCallbacks(reveal);reveal.run();}
  });
  // A stopped renderer must not permanently cover the existing error page.
  web.postDelayed(reveal,3000);
 }
 File photo;
 // Devices without a camera can select a local pairing screenshot.
 void selectPairImage(){
  try{
   Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
   i.putExtra(Intent.EXTRA_LOCAL_ONLY,true);startActivityForResult(i,75);
  }catch(Exception e){web.evaluateJavascript("window.pikaScanResult?.('unavailable')",null);}
 }
 void selectedPairImage(Uri uri){
  if(uri==null){web.evaluateJavascript("window.pikaScanResult?.('')",null);return;}
  new Thread(()->{
   File tmp=null;
   try{
    tmp=File.createTempFile("local-pair-",".img",getCacheDir());
    try(InputStream in=getContentResolver().openInputStream(uri);OutputStream out=new FileOutputStream(tmp)){
     byte[] buf=new byte[16384];int total=0,n;
     while((n=in.read(buf))!=-1){if(n==0||(total+=n)>8388608)throw new IOException();out.write(buf,0,n);}
    }
    decodePairImage(tmp);
   }catch(Exception e){runOnUiThread(()->web.evaluateJavascript("window.pikaScanResult?.('unavailable')",null));}
   finally{if(tmp!=null)tmp.delete();}
  }).start();
 }
 boolean hasPairCamera(){
  try{return getSystemService(android.hardware.camera2.CameraManager.class).getCameraIdList().length>0;}
  catch(Exception e){return false;}
 }
 void scanPhoto(){
  if(isFinishing()||isDestroyed()||photo!=null)return;
  if(!hasPairCamera()){selectPairImage();return;}
  try{
   File dir=new File(getCacheDir(),"paircode");dir.mkdirs();
   photo=File.createTempFile("scan-",".jpg",dir);
   Uri uri=androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".paircode",photo);
   Intent intent=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
   intent.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,uri);
   intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
   intent.setClipData(ClipData.newRawUri("Pika",uri));
   startActivityForResult(intent,74);
  }catch(Exception e){
   if(photo!=null)photo.delete();photo=null;
   selectPairImage();
  }
 }
 void scanResult(int result){
  File source=photo;photo=null;
  if(source==null)return;
  if(result!=RESULT_OK){source.delete();web.evaluateJavascript("window.pikaScanResult?.('')",null);return;}
  new Thread(()->{
   try{decodePairImage(source);}
   catch(Exception e){runOnUiThread(()->web.evaluateJavascript("window.pikaScanResult?.('unavailable')",null));}
   finally{source.delete();}
  }).start();
 }
 void decodePairImage(File source)throws IOException{
    android.graphics.BitmapFactory.Options opt=new android.graphics.BitmapFactory.Options();
    opt.inJustDecodeBounds=true;android.graphics.BitmapFactory.decodeFile(source.getPath(),opt);
    if(opt.outWidth<1||opt.outHeight<1||opt.outWidth>18000||opt.outHeight>18000||(long)opt.outWidth*opt.outHeight>64000000L)throw new IOException();
    opt.inJustDecodeBounds=false;opt.inSampleSize=1;
    while(Math.max(opt.outWidth,opt.outHeight)/opt.inSampleSize>2350)opt.inSampleSize*=2;
    android.graphics.Bitmap bitmap=android.graphics.BitmapFactory.decodeFile(source.getPath(),opt);
    if(bitmap==null)throw new IOException();
    ByteArrayOutputStream jpeg=new ByteArrayOutputStream();
    bitmap.compress(android.graphics.Bitmap.CompressFormat.JPEG,90,jpeg);bitmap.recycle();
    String data=android.util.Base64.encodeToString(jpeg.toByteArray(),android.util.Base64.NO_WRAP);
    runOnUiThread(()->web.evaluateJavascript("window.pikaScanImage?.('"+data+"')",null));

 }
 Host host;
 ValueCallback<Uri[]> picker;
 boolean ready;
 static final String SITE="https://pika.invalid/";
 void tell(String s){android.widget.Toast.makeText(this,s,android.widget.Toast.LENGTH_LONG).show();}
 boolean enabled(){
  NotificationManager nm=getSystemService(NotificationManager.class);
  return nm.areNotificationsEnabled()&&nm.getNotificationChannel(Alarm.CHANNEL).getImportance()!=0;
 }
 void warn(){
  if(!enabled()){
   tell(PikaLanguage.pick("提醒已保存，请允许通知","Reminder saved. Allow notifications to receive it."));
   if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},12);
  }else if(!Alarm.exact(this))tell(PikaLanguage.pick("系统可能延迟提醒。可在设置中允许精确闹钟。","Reminders may be delayed. Allow exact alarms in Settings."));
 }
 void permissions(){
  try{
   if(!enabled())startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE",getPackageName()));
   else if(!Alarm.exact(this))startActivity(new Intent("android.settings.REQUEST_SCHEDULE_EXACT_ALARM",Uri.parse("package:"+getPackageName())));
   else tell(PikaLanguage.pick("已允许通知和精确提醒","Notifications and exact alarms are enabled"));
  }catch(ActivityNotFoundException e){tell(PikaLanguage.pick("请到系统设置检查通知和闹钟权限","Check notifications and alarms in system settings"));}
 }
 byte[] pendingExport;
 void exportFile(String name,byte[] body){
  pendingExport=body;
  try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true).putExtra(Intent.EXTRA_TITLE,name),23);}
  catch(ActivityNotFoundException e){pendingExport=null;tell(PikaLanguage.pick("文件选择器不可用","File picker unavailable"));}
 }
 String uiSettings="{}";
 char[] pendingPhrase;
 void export(String ui){
  if(pendingPhrase!=null)return;
  android.widget.EditText pass=new android.widget.EditText(this);
  pass.setInputType(129);pass.setHint(PikaLanguage.pick("备份密码，至少 12 位","Backup passphrase, at least 12 characters"));pass.setSaveEnabled(false);
  AlertDialog box=new AlertDialog.Builder(this).setTitle(PikaLanguage.pick("加密备份","Encrypted backup")).setMessage(PikaLanguage.pick("请保存好密码。忘记后无法恢复这份备份。","Keep this passphrase safe. You can't restore the backup without it.")).setView(pass)
   .setNegativeButton(PikaLanguage.pick("取消","Cancel"),null).setPositiveButton(PikaLanguage.pick("选择位置","Choose location"),null).create();
  box.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  box.show();
  box.getButton(-1).setOnClickListener(v->{
   int len=pass.length();if(len<12){pass.setError(PikaLanguage.pick("至少 12 位","At least 12 characters"));return;}
   uiSettings=ui;pendingPhrase=new char[len];pass.getText().getChars(0,len,pendingPhrase,0);pass.setText("");box.dismiss();
   try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true).putExtra(Intent.EXTRA_TITLE,"Pika-"+java.time.LocalDate.now()+".pikaab"),22);}
   catch(Exception e){Arrays.fill(pendingPhrase,(char)0);pendingPhrase=null;tell(PikaLanguage.pick("未找到系统文件选择器","System file picker unavailable"));}
  });
 }
 protected void onActivityResult(int code,int result,Intent intent){
  super.onActivityResult(code,result,intent);if(code==74){scanResult(result);return;}
  Uri u=result==RESULT_OK&&intent!=null?intent.getData():null;
  if(u!=null&&!"content".equals(u.getScheme()))u=null;
  final Uri uri=u;
  if(code==75){selectedPairImage(uri);return;}
  if(code==21&&picker!=null){picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;}
  if(code==23){
   final byte[] body=pendingExport;pendingExport=null;
   if(uri!=null&&body!=null)new Thread(()->{
    try(OutputStream f=getContentResolver().openOutputStream(uri,"wt")){f.write(body);}
    catch(Exception e){runOnUiThread(()->tell(PikaLanguage.pick("导出失败","Export failed")));return;}
    runOnUiThread(()->tell(PikaLanguage.pick("已导出原件","Original file exported")));
   }).start();
  }
  if(code!=22)return;
  final char[] phrase=pendingPhrase;pendingPhrase=null;
  if(phrase==null){tell(PikaLanguage.pick("请重新导出","Export again"));return;}
  if(uri==null){Arrays.fill(phrase,(char)0);return;}
  final Account account=Account.of(this);
  new Thread(()->{
   try{
    JSONObject backup=new JSONObject(host.prefs.getAll());
    backup.put("schema","pika-android/3");backup.put("presentation",new JSONObject(uiSettings));
    try(OutputStream f=getContentResolver().openOutputStream(uri,"wt")){Protection.backup(account,backup,f,phrase);}
    runOnUiThread(()->tell(PikaLanguage.pick("备份已保存","Backup saved")));
   }catch(Exception e){runOnUiThread(()->tell(PikaLanguage.pick("备份失败，请检查保存位置","Backup failed. Check the destination.")));}finally{Arrays.fill(phrase,(char)0);}
  }).start();
 }
 void focus(){
  String id=getIntent().getAction();
  if(ready&&id!=null&&id.matches("[a-fA-F0-9-]{36}")){
   web.evaluateJavascript("window.focusReminder("+JSONObject.quote(id)+")",null);getIntent().setAction(null);
  }
 }
 protected void onNewIntent(Intent in){super.onNewIntent(in);setIntent(in);focus();}
 public void onCreate(Bundle b){
  super.onCreate(b);
  Context app=getApplicationContext();
  new Thread(()->{
   // Open through the normal synchronized vault path, never cache decrypted task data.
   try{Account.of(app).getReadableDatabase();}catch(RuntimeException ignored){}
  },"pika-vault-start").start();
  new Thread(()->{
  File imgDir=new File(app.getCacheDir(),"paircode");
  if(imgDir.isDirectory()){
   File[] list=imgDir.listFiles();if(list!=null)for(File v:list)if(v.getName().matches("scan-[0-9]+[.]jpg")&&v.lastModified()<System.currentTimeMillis()-600000)v.delete();
  }
  },"pika-housekeeping").start();
  app.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(Alarm.CHANNEL,PikaLanguage.pick("任务提醒","Task reminders"),NotificationManager.IMPORTANCE_HIGH));
  int surface=Color.rgb(22,35,67);
  android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
  frame.setBackgroundColor(surface);
  frame.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  android.widget.FrameLayout cover=new android.widget.FrameLayout(this);
  cover.setBackgroundColor(surface);cover.setClickable(true);
  android.widget.ImageView mark=new android.widget.ImageView(this);
  mark.setImageDrawable(getApplicationInfo().loadIcon(getPackageManager()));
  mark.setContentDescription("Pika To-Do");
  int size=Math.round(80*getResources().getDisplayMetrics().density);
  cover.addView(mark,new android.widget.FrameLayout.LayoutParams(size,size,Gravity.CENTER));
  launchCover=cover;frame.addView(cover);setContentView(frame);
  // Start the renderer immediately behind the launch cover.
  attachWeb(frame,surface);
 }
 private void attachWeb(android.widget.FrameLayout frame,int surface){
  web=new WebView(this);host=new Host(this);
  web.setBackgroundColor(surface);
  web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
  frame.addView(web,0);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setBlockNetworkLoads(true);s.setCacheMode(WebSettings.LOAD_NO_CACHE);
  web.addJavascriptInterface(host,"PikaAndroid");web.addJavascriptInterface(new PrivateSync(this,web),"PikaPrivate");
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(url.startsWith(SITE)){
     String path=url.substring(SITE.length());
     if(path.matches("[a-z-]+[.](html|css|js|mjs)"))try{
      String mime=(path.endsWith(".js")||path.endsWith(".mjs"))?"application/javascript":path.endsWith(".css")?"text/css":"text/html";
      return new WebResourceResponse(mime,"UTF-8",getAssets().open(path));
     }catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
   public void onPageFinished(WebView w,String u){if(u.equals(SITE+"index.html")){ready=true;focus();firstFrame();}}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> result,FileChooserParams params){
    if(picker!=null)picker.onReceiveValue(null);
    picker=result;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(java.util.Arrays.toString(params.getAcceptTypes()).contains("image/")?"image/*":"*/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true),21);}
    catch(ActivityNotFoundException e){result.onReceiveValue(null);picker=null;}
    return true;
   }
  });
  web.loadUrl(SITE+"index.html");
 }
 protected void onPause(){SyncJob.foreground=false;if(ready)web.evaluateJavascript("window.persistEdits()",null);super.onPause();}
 protected void onResume(){super.onResume();SyncJob.foreground=true;if(ready)web.evaluateJavascript("window.resumePika?.()",null);
  // Never schedule from a stale snapshot after edits or an account switch.
  new Thread(()->{
   try{
    Context app=getApplicationContext();
    Account account=Account.of(app);
    String state=account.snapshot();
    Collection<Alarm.Task> alarms=Host.alarms(state).values();
    if(alarms.isEmpty())return;
    synchronized(account){
     if(account!=Account.of(app)||!state.equals(account.snapshot()))return;
     for(Alarm.Task t:alarms)if(t.time()>System.currentTimeMillis())Alarm.schedule(app,t,false);
    }
   }catch(Exception e){runOnUiThread(()->{if(!isFinishing()&&!isDestroyed())tell(PikaLanguage.pick("请检查本地提醒数据","Check your local reminder data"));});}
  },"pika-restore-reminders").start();
 }
 public void onBackPressed(){if(!ready){moveTaskToBack(true);return;}web.evaluateJavascript("window.mobileBack?.()",value->{if(!"true".equals(value))moveTaskToBack(true);});}
 protected void onDestroy(){
  ready=false;
  if(web!=null){web.removeCallbacks(reveal);web.removeJavascriptInterface("PikaAndroid");web.removeJavascriptInterface("PikaPrivate");web.destroy();}
  super.onDestroy();
 }
}
