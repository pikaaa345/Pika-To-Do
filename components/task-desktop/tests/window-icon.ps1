[CmdletBinding()]
param([Parameter(Mandatory)][string]$Program,[switch]$Window,[switch]$Shortcut,[long]$TestHandle)
$ErrorActionPreference='Stop'
$exe=(Get-Item -LiteralPath $Program).FullName
Add-Type -AssemblyName System.Drawing
if($Window){
 Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class PikaWindowIcon {
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hwnd, out int pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
  [DllImport("user32.dll",EntryPoint="SendMessageTimeoutW",SetLastError=true)]
  private static extern IntPtr SendMessageTimeout(IntPtr wnd, uint msg, UIntPtr kind, IntPtr extra, uint flags, uint timeout, out IntPtr handle);
  public static IntPtr GetIcon(IntPtr wnd, uint type) {
    IntPtr icon;
    SendMessageTimeout(wnd, 0x007f, (UIntPtr)type, IntPtr.Zero, 2, 1500, out icon);
    return icon;
  }
}
"@
}
function Test-PikaImage([System.Drawing.Icon]$icon){
 $bitmap=$icon.ToBitmap()
 try{
  $total=0; $opaque=0; $blue=0; $paper=0; $sampled=0; $match=0
  for($y=0;$y -lt $bitmap.Height;$y++){
   for($x=0;$x -lt $bitmap.Width;$x++){
    $px=$bitmap.GetPixel($x,$y)
    $total++
    if($px.A -gt 200){$opaque++}
    if($px.A -gt 200 -and $px.B -gt 180 -and $px.B -gt $px.R+42){$blue++}
    if($px.R -gt 228 -and $px.G -gt 228 -and $px.B -gt 230 -and $px.A -gt 200){$paper++}
   }
  }
  foreach($spot in @(@(.268,.481),@(.419,.635),@(.613,.455),@(.738,.327))){
   $col=$bitmap.GetPixel([int][Math]::Floor($bitmap.Width*$spot[0]),[int][Math]::Floor($bitmap.Height*$spot[1]))
   $sampled++;if($col.A -gt 200 -and $col.R -gt 184 -and $col.G -gt 192 -and $col.B -gt 207){$match++}
  }
  [ordered]@{size=$bitmap.Width;ok=($opaque/$total -gt .66 -and $blue/$total -gt .42 -and $paper/$total -gt .06 -and $match -ge 3);opaque=$opaque;blue=$blue;white=$paper;tick=$match}
 }finally{$bitmap.Dispose()}
}
$result=[ordered]@{programHash=(Get-FileHash $exe).Hash.ToLower();images=@()}
$embedded=[Drawing.Icon]::ExtractAssociatedIcon($exe)
try{$result.images+=Test-PikaImage $embedded}finally{$embedded.Dispose()}
if($Window){
 if($TestHandle){
  $hwnd=[IntPtr]$TestHandle
  $owner=0
  [void][PikaWindowIcon]::GetWindowThreadProcessId($hwnd,[ref]$owner)
  if(!$env:SONGJIAN_DATA_DIR -or !$owner -or (Get-Process -Id $owner).Path -ne $exe -or ![PikaWindowIcon]::IsWindowVisible($hwnd)){throw 'Invalid isolated window'}
 }else{
 $p=@(Get-Process -Name 'Pika To-Do' -ErrorAction SilentlyContinue |Where-Object {$_.Path -eq $exe -and $_.MainWindowHandle -ne 0 -and $_.Responding})
 if($p.Count -ne 1){throw 'Expected one visible Pika To-Do main window'}
  $hwnd=$p[0].MainWindowHandle
 }
 foreach($type in @(0,1)){
  $handle=[PikaWindowIcon]::GetIcon($hwnd,$type)
  if($handle -ne [IntPtr]::Zero){
   $icon=[Drawing.Icon]::FromHandle($handle)
   $result.images+=Test-PikaImage $icon
  }
 }
 $result.windowImages=$result.images.Count-1
}
if($Shortcut){
 $lnk=Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Pika To-Do.lnk'
 $link=(New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
 $result.shortcut=($link.TargetPath -eq $exe -and $link.IconLocation.Replace(', 0',',0') -eq ((Join-Path (Split-Path $exe) 'resources\app\app\Pika-Check.ico')+',0'))
}
$result.ok=(@($result.images|Where-Object {!$_.ok}).Count -eq 0 -and (!$Window -or $result.windowImages -gt 0) -and (!$Shortcut -or $result.shortcut))
$result|ConvertTo-Json -Depth 4 -Compress
if(!$result.ok){exit 1}
