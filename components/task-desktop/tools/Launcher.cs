/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Collections.Generic;
class SongjianCLI {
 // Win32 argv quoting. Never concatenate parameters into a shell command.
 static string Quote(string value) {
   StringBuilder b=new StringBuilder("\"");
   int slashes=0;
   foreach(char ch in value) {
     if(ch=='\\'){slashes++;continue;}
     if(ch=='"') b.Append('\\',slashes*2+1);
     else b.Append('\\',slashes);
     b.Append(ch);slashes=0;
   }
   b.Append('\\',slashes*2);b.Append('"');return b.ToString();
 }
 static int Main(string[] args) {
   var root=AppDomain.CurrentDomain.BaseDirectory;
   var parts=new List<string>();
   parts.Add(Quote(Path.Combine(root,"resources","app","app","cli.cjs")));
   foreach(var arg in args)parts.Add(Quote(arg));
   var start=new ProcessStartInfo(Path.Combine(root,"Pika To-Do.exe"),String.Join(" ",parts));
   start.UseShellExecute=false;
   start.EnvironmentVariables["ELECTRON_RUN_AS_NODE"]="1";
   start.EnvironmentVariables["NODE_NO_WARNINGS"]="1";
   start.EnvironmentVariables.Remove("NODE_OPTIONS");
   try {
     using(var child=Process.Start(start)){child.WaitForExit();return child.ExitCode;}
   }catch{Console.Error.WriteLine("Local CLI could not start.");return 1;}
 }
}
