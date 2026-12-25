/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import android.content.*;
import android.database.*;
import net.zetetic.database.sqlcipher.SQLiteDatabase;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.security.*;
import java.util.*;
import org.json.*;

final class Account {
 private static Account instance,test;
 static synchronized Account trial(Context c){
  if(test==null)test=new Account(c.getApplicationContext(),true);
  return test;
 }
 static synchronized Account personal(Context c){
  if(instance==null)instance=new Account(c.getApplicationContext(),false);
  return instance;
 }
 static synchronized Account of(Context c){
  return c.getSharedPreferences(PrivateSync.TAG,0).getBoolean("trial",false)?trial(c):personal(c);
 }
 private final Context context;
 private final boolean isTest;
 private Account(Context c,boolean demo){context=c;isTest=demo;}
 private SQLiteDatabase vault;
 synchronized SQLiteDatabase getWritableDatabase(){
  try{if(vault==null)vault=Vault.load(context,isTest?"trial.db":"account.db",this);return vault;}
  catch(Exception e){throw new IllegalStateException(PikaLanguage.pick("无法打开加密数据库","Can't open the encrypted database"),e);}
 }
 SQLiteDatabase getReadableDatabase(){return getWritableDatabase();}
 public void onCreate(SQLiteDatabase d){
  d.execSQL("CREATE TABLE state(id INTEGER PRIMARY KEY, body BLOB NOT NULL)");
  d.execSQL("CREATE TABLE files(fid TEXT PRIMARY KEY,task TEXT NOT NULL,name TEXT NOT NULL,sha256 TEXT NOT NULL,body BLOB NOT NULL,UNIQUE(task,name,sha256))");
  if(isTest)return;
  String prior=Host.store(context).getString("state","");
  if(!prior.isEmpty())d.execSQL("INSERT INTO state VALUES(1,?)",new Object[]{prior.getBytes(java.nio.charset.StandardCharsets.UTF_8)});
 }
 public void onUpgrade(SQLiteDatabase d,int from,int to){throw new IllegalStateException();}
 private byte[] bytes(String where,String[] params){
  ByteArrayOutputStream out=new ByteArrayOutputStream();
  int size=0;
  do{
   try(Cursor c=getReadableDatabase().rawQuery("SELECT length(body),substr(body,"+(out.size()+1)+",262144) FROM "+where,params)){
    if(!c.moveToFirst())return null;
    size=c.getInt(0);byte[] part=c.getBlob(1);out.write(part,0,part.length);
    if(part.length==0&&size>out.size())throw new IllegalStateException();
   }
  }while(out.size()<size);
  return out.toByteArray();
 }
 synchronized String snapshot(){
  byte[] b=bytes("state WHERE id=1",null);return b==null?"":new String(b,java.nio.charset.StandardCharsets.UTF_8);
 }
 synchronized boolean put(int expected,String s)throws Exception{
  SQLiteDatabase d=getWritableDatabase();d.beginTransaction();
  try{
   String old=snapshot();if((old.isEmpty()?-1:new JSONObject(old).getInt("revision"))!=expected)return false;
   d.execSQL("INSERT OR REPLACE INTO state VALUES(1,?)",new Object[]{s.getBytes("UTF-8")});d.setTransactionSuccessful();return true;
  }finally{d.endTransaction();}
 }
 static String sha(byte[] bytes)throws Exception{
  StringBuilder out=new StringBuilder();for(byte b:MessageDigest.getInstance("SHA-256").digest(bytes))out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();
 }
 private boolean contains(JSONArray rows,String id)throws Exception{
  if(rows==null)return false;
  for(int i=0;i<rows.length();i++){JSONObject t=rows.getJSONObject(i);if(t.getString("id").equals(id)||contains(t.optJSONArray("steps"),id))return true;}
  return false;
 }
 JSONArray list(String task)throws Exception{
  JSONArray res=new JSONArray();
  try(Cursor c=getReadableDatabase().rawQuery("SELECT fid,name,sha256,length(body) FROM files WHERE task=? ORDER BY rowid",new String[]{task})){
   while(c.moveToNext())res.put(new JSONObject().put("fid",c.getString(0)).put("name",c.getString(1)).put("sha256",c.getString(2)).put("size",c.getInt(3)));
  }return res;
 }
 byte[] verified(String task,JSONObject f)throws Exception{
  byte[] b=bytes("files WHERE task=? AND fid=?",new String[]{task,f.getString("fid")});
  if(b==null||!sha(b).equals(f.getString("sha256")))throw new IOException();return b;
 }
 synchronized JSONObject request(JSONObject p,Main a)throws Exception{
  String op=p.getString("op"),id=p.getString("id");JSONObject s=new JSONObject(snapshot());
  if(!contains(s.getJSONArray("tasks"),id))throw new IOException();
  JSONObject r=new JSONObject().put("ok",true);
  if(op.equals("attach")){
   int revision=p.getInt("revision");if(revision!=s.getInt("revision"))throw new IOException();
   JSONArray items=p.getJSONArray("files");if(items.length()!=1)throw new IOException();
   JSONObject item=items.getJSONObject(0);String name=item.getString("name");
   if(name.isEmpty()||name.length()>255||name.matches(".*[\\p{Cntrl}/\\\\:\u202a-\u202e\u2066-\u2069].*"))throw new IOException();
   byte[] b=Base64.decode(item.getString("bytes"),Base64.NO_WRAP);if(b.length>8388608)throw new IOException();
   SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
   try{
    db.execSQL("INSERT OR IGNORE INTO files VALUES(?,?,?,?,?)",new Object[]{UUID.randomUUID().toString(),id,name,sha(b),b});
    long n=db.compileStatement("SELECT changes()").simpleQueryForLong();
    if(n>0){
     s.put("revision",revision+1);
     db.execSQL("UPDATE state SET body=? WHERE id=1",new Object[]{s.toString().getBytes("UTF-8")});
    }
    r.put("revision",s.getInt("revision")).put("changed",n);db.setTransactionSuccessful();
   }finally{db.endTransaction();}
  }
  JSONArray rows=list(id);
  if(op.equals("attach")||op.equals("list"))return r.put("files",rows);
  for(int i=0;i<rows.length();i++){
   JSONObject f=rows.getJSONObject(i);if(!p.getString("fid").equals(f.getString("fid")))continue;
   byte[] b=verified(id,f);
   if(op.equals("read"))return r.put("file",f.put("body",Base64.encodeToString(b,Base64.NO_WRAP)));
   if(op.equals("export")){String name=f.getString("name");a.runOnUiThread(()->a.exportFile(name,b));return r;}
  }
  throw new IOException();
 }
 private boolean stylesReady;
 private volatile long styleEpoch;
 String styleStamp(){return (isTest?"trial-":"main-")+styleEpoch;}
 private void ensureStyles() throws Exception{
  if(stylesReady)return;
  SQLiteDatabase d=getWritableDatabase();d.beginTransaction();
  try{
   d.execSQL("CREATE TABLE IF NOT EXISTS looks(slot TEXT PRIMARY KEY, body BLOB NOT NULL)");
   if(!isTest){
    for(Map.Entry<String,?> e:Host.store(context).getAll().entrySet()){
     String k=e.getKey();
     if(k.startsWith("look:")&&e.getValue() instanceof String&&k.substring(5).matches("avatar|global|view:[a-zA-Z0-9_-]{1,128}")){
      String json=(String)e.getValue();new JSONObject(json);
      d.execSQL("INSERT OR IGNORE INTO looks VALUES(?,?)",new Object[]{k.substring(5),json.getBytes("UTF-8")});
     }
    }
   }
   d.setTransactionSuccessful();
  }finally{d.endTransaction();}
  if(!isTest){
   SharedPreferences prefs=Host.store(context);SharedPreferences.Editor edit=prefs.edit();
   for(String k:prefs.getAll().keySet())if(k.startsWith("look:")&&k.substring(5).matches("avatar|global|view:[a-zA-Z0-9_-]{1,128}")&&prefs.getAll().get(k) instanceof String)edit.remove(k);
   if(!edit.commit())throw new IOException();
  }
  stylesReady=true;
 }
 synchronized String look(String k)throws Exception{
  ensureStyles();
  // The column contains UTF-8 JSON. A scalar query avoids re-reading the
  // entire picture for each 256 KiB substring and bypasses CursorWindow limits.
  try(net.zetetic.database.sqlcipher.SQLiteStatement q=getReadableDatabase().compileStatement(
      "SELECT COALESCE((SELECT CAST(body AS TEXT) FROM looks WHERE slot=?),'')")){
   q.bindString(1,k);
   return q.simpleQueryForString();
  }
 }
 synchronized JSONArray lookKeys()throws Exception{
  ensureStyles();JSONArray res=new JSONArray();
  try(Cursor c=getReadableDatabase().rawQuery("SELECT slot FROM looks",(String[])null)){
   while(c.moveToNext())res.put(c.getString(0));
  }return res;
 }
 synchronized boolean applyLooks(JSONObject patch,boolean local)throws Exception{
  ensureStyles();SQLiteDatabase d=getWritableDatabase();d.beginTransaction();
  try{
   if(local&&patch.has("global"))d.execSQL("DELETE FROM looks WHERE slot LIKE 'view:%'");
   Iterator<String> keys=patch.keys();
   while(keys.hasNext()){
    String k=keys.next();
    if(!k.matches("avatar|global|view:[a-zA-Z0-9_-]{1,128}"))throw new IOException();
    JSONObject v=patch.getJSONObject(k);
    if(!v.getString("kind").matches("default|inherit|builtin|photo"))throw new IOException();
    d.execSQL("INSERT OR REPLACE INTO looks VALUES(?,?)",new Object[]{k,v.toString().getBytes("UTF-8")});
   }
   d.setTransactionSuccessful();
  }finally{d.endTransaction();}
  styleEpoch++;
  return true;
 }

 synchronized void backup(OutputStream out,JSONObject data)throws Exception{
  for(Iterator<String> it=data.keys();it.hasNext();)if(it.next().startsWith("look:"))it.remove();
  JSONArray styles=lookKeys();
  for(int i=0;i<styles.length();i++){String slot=styles.getString(i);data.put("look:"+slot,look(slot));}
  JSONArray tasks=new JSONObject(snapshot()).getJSONArray("tasks");data.put("state",snapshot());String head=data.toString();
  out.write(head.substring(0,head.length()-1).getBytes("UTF-8"));out.write(",\"files\":[".getBytes("UTF-8"));
  boolean comma=false;
  try(Cursor c=getReadableDatabase().rawQuery("SELECT DISTINCT task FROM files",(String[])null)){
   while(c.moveToNext()){
    String id=c.getString(0);if(!contains(tasks,id))continue;JSONArray rows=list(id);
    for(int i=0;i<rows.length();i++){
     JSONObject f=rows.getJSONObject(i);if(comma)out.write(',');comma=true;
     out.write(f.put("task",id).put("body",Base64.encodeToString(verified(id,f),Base64.NO_WRAP)).toString().getBytes("UTF-8"));
    }
   }
  }out.write("]}".getBytes("UTF-8"));
 }
}
