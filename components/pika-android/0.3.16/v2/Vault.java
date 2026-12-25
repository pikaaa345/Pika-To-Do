/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import android.content.*;
import android.database.Cursor;
import android.util.Base64;
import android.security.keystore.*;
import java.io.*;
import java.security.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import net.zetetic.database.sqlcipher.SQLiteDatabase;

final class Vault {
 static {System.loadLibrary("sqlcipher");}
 static synchronized byte[] secret(Context c,String name,boolean exists)throws Exception{
  String alias="pika.db."+name;
  SharedPreferences v=c.getSharedPreferences("database-keys",0);
  String saved=v.getString(name,null);
  KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
  if(!ks.containsAlias(alias)){
   if(exists||saved!=null)throw new GeneralSecurityException();
   KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
   g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setKeySize(256).setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
   g.generateKey();
  }
  SecretKey key=(SecretKey)ks.getKey(alias,null);
  Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
  if(saved==null){
   if(exists)throw new GeneralSecurityException();
   byte[] pass=new byte[32];new SecureRandom().nextBytes(pass);
   cipher.init(Cipher.ENCRYPT_MODE,key);
   if(cipher.getIV().length!=12)throw new GeneralSecurityException();
   ByteArrayOutputStream out=new ByteArrayOutputStream();out.write(cipher.getIV());out.write(cipher.doFinal(pass));Arrays.fill(pass,(byte)0);
   saved=Base64.encodeToString(out.toByteArray(),2);
   if(!v.edit().putString(name,saved).commit())throw new IOException();
  }
  byte[] b=Base64.decode(saved,2);
  cipher.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,b,0,12));return cipher.doFinal(b,12,b.length-12);
 }
 static SQLiteDatabase open(File f,byte[] pass,boolean fresh){
  return SQLiteDatabase.openDatabase(f.getPath(),pass,null,fresh?SQLiteDatabase.CREATE_IF_NECESSARY:SQLiteDatabase.OPEN_READWRITE,(db,e)->{throw e;},null);
 }
 static void audit(SQLiteDatabase d){
  try(Cursor c=d.rawQuery("PRAGMA quick_check",(String[])null)){
   if(!c.moveToFirst()||!"ok".equals(c.getString(0)))throw new IllegalStateException();
  }
  if(d.getVersion()!=1)throw new IllegalStateException();
 }
 static SQLiteDatabase load(Context ctx,String name,Account a)throws Exception{
  File old=ctx.getDatabasePath(name),dest=ctx.getDatabasePath(name+".secure");
  File parent=dest.getParentFile();parent.mkdirs();
  boolean fresh=!dest.exists();
  byte[] p=secret(ctx,name,!fresh);
  SQLiteDatabase d=null;
  try{
   if(fresh){
    File stage=new File(parent,name+".stage-"+UUID.randomUUID());
    try(SQLiteDatabase tmp=open(stage,p,true)){
     tmp.execSQL("PRAGMA temp_store=MEMORY");
     if(old.exists()){
      tmp.execSQL("ATTACH DATABASE ? AS prior KEY ''",new Object[]{old.getPath()});
      tmp.beginTransaction();
      try{
       tmp.execSQL("CREATE TABLE state(id INTEGER PRIMARY KEY,body BLOB NOT NULL)");
       tmp.execSQL("CREATE TABLE files(fid TEXT PRIMARY KEY,task TEXT NOT NULL,name TEXT NOT NULL,sha256 TEXT NOT NULL,body BLOB NOT NULL,UNIQUE(task,name,sha256))");
       for(String t:new String[]{"state","files"}){
        tmp.execSQL("INSERT INTO main."+t+" SELECT * FROM prior."+t+" ORDER BY rowid");
        try(Cursor q=tmp.rawQuery("SELECT EXISTS(SELECT * FROM prior."+t+" EXCEPT SELECT * FROM main."+t+")",(String[])null)){
         if(!q.moveToFirst()||q.getInt(0)!=0)throw new IOException();
        }
       }
       tmp.setVersion(1);tmp.setTransactionSuccessful();
      }finally{tmp.endTransaction();}
      tmp.execSQL("DETACH DATABASE prior");
     }else{a.onCreate(tmp);tmp.setVersion(1);}
     audit(tmp);
    }
    try(SQLiteDatabase check=open(stage,p,false)){audit(check);}
    if(dest.exists()||!stage.renameTo(dest))throw new IOException();
   }
   d=open(dest,p,false);audit(d);
   if(fresh&&old.exists()&&!ctx.deleteDatabase(name))throw new IOException();
   if(fresh&&name.equals("account.db"))Host.store(ctx).edit().remove("state").commit();
   return d;
  }catch(Exception e){if(d!=null)d.close();throw e;}finally{Arrays.fill(p,(byte)0);}
 }
}
