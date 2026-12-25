$ErrorActionPreference="Stop"
$root=$PSScriptRoot
Set-Location $root
New-Item qa -ItemType Directory -Force|Out-Null
Copy-Item v2/*.java,v2/build.ps1,v2/AndroidManifest.xml,v2/res,v2/assets qa -Recurse -Force
Copy-Item suite.js qa/assets/
(Get-Content qa/assets/index.html -Raw -Encoding utf8).Replace('</body>','<script src="suite.js"></script></body>')|Set-Content qa/assets/index.html -Encoding utf8
(Get-Content qa/AndroidManifest.xml -Raw).Replace('local.pika.todo','local.pika.check').Replace('Pika To-Do','Pika QA')|Set-Content qa/AndroidManifest.xml
foreach($file in Get-ChildItem qa/*.java){
 $src=(Get-Content $file -Raw -Encoding utf8).Replace('local.pika.todo','local.pika.check').Replace('new WebChromeClient(){','new WebChromeClient(){public boolean onConsoleMessage(ConsoleMessage m){android.util.Log.i("PikaCheck",m.message());return true;}').Replace('web.loadUrl(SITE','web.evaluateJavascript("localStorage.clear()",null);web.loadUrl(SITE').Replace('web=new WebView(this);host=new Host(this);','web=new WebView(this);host=new Host(this);host.prefs.edit().clear().commit();Account.of(this).getWritableDatabase().delete("files",null,null);Account.of(this).getWritableDatabase().delete("state",null,null);')
 Set-Content $file $src -Encoding utf8
}
if(!(Test-Path gms/m2)){python -B gms/deps.py}
python -B gms/build.py qa
if($LASTEXITCODE){throw 'QA build failed'}

