/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
import java.nio.file.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
class Recover {
 static byte[] decode(byte[] b,char[] p)throws Exception{
  if(b.length<52||!Arrays.equals(Arrays.copyOf(b,8),"PIKAAB1\n".getBytes("US-ASCII")))throw new java.io.IOException();
  PBEKeySpec k=new PBEKeySpec(p,Arrays.copyOfRange(b,8,24),600000,256);
  Arrays.fill(p,(char)0);
  try{
   SecretKey key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(k);
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
   c.init(Cipher.DECRYPT_MODE,new SecretKeySpec(key.getEncoded(),"AES"),new GCMParameterSpec(128,b,24,12));
   c.updateAAD(b,0,8);return c.doFinal(b,36,b.length-36);
  }finally{k.clearPassword();}
 }
 public static void main(String[] args){
  if(args.length!=2||System.console()==null){System.err.println("java Recover.java 输入.pikaab 新文件.json");System.exit(2);}
  try{
   byte[] clear=decode(Files.readAllBytes(Path.of(args[0])),System.console().readPassword("备份密码 "));
   Files.write(Path.of(args[1]),clear,StandardOpenOption.CREATE_NEW);
   System.out.println("已恢复为明文副本，请妥善保管。");
  }catch(Exception ex){System.err.println("恢复失败，请检查密码、文件完整性和新文件路径。");System.exit(1);}
 }
}
