/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
package local.pika.todo;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import android.security.keystore.*;
import android.content.Context;

final class Protection {
 static void backup(Account a,org.json.JSONObject value,OutputStream out,char[] phrase)throws Exception{
  byte[] salt=new byte[16],iv=new byte[12];SecureRandom rng=new SecureRandom();rng.nextBytes(salt);rng.nextBytes(iv);
  PBEKeySpec params=new PBEKeySpec(phrase,salt,600000,256);
  byte[] key=null;
  try{
   key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(params).getEncoded();
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));
   byte[] header="PIKAAB1\n".getBytes(StandardCharsets.US_ASCII);c.updateAAD(header);
   out.write(header);out.write(salt);out.write(iv);
   a.backup(new OutputStream(){
    public void write(int n)throws IOException{write(new byte[]{(byte)n},0,1);}
    public void write(byte[] b,int off,int len)throws IOException{byte[] encrypted=c.update(b,off,len);if(encrypted!=null)out.write(encrypted);}
   },value);
   out.write(c.doFinal());out.flush();
  }finally{params.clearPassword();Arrays.fill(phrase,'\0');if(key!=null)Arrays.fill(key,(byte)0);}
 }
}
