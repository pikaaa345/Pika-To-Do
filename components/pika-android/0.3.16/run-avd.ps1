param([Parameter(Mandatory=$true)][ValidatePattern('^emulator-[0-9]+$')][string]$Serial)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$adb="$env:USERPROFILE/AppData/Local/Android/Sdk/platform-tools/adb.exe"
function Invoke-TargetAdb { & $adb -s $Serial @args; if($LASTEXITCODE){throw 'ADB failed'} }
if((Invoke-TargetAdb emu avd name)[0].Trim() -ne 'Pixel_7_Pro'){throw 'Unexpected AVD'}
if((Invoke-TargetAdb shell getprop sys.boot_completed).Trim() -ne '1'){throw 'AVD not ready'}
& ./test-build.ps1
Set-Location $PSScriptRoot
Invoke-TargetAdb install --no-incremental -r qa/Pika.apk
Invoke-TargetAdb shell am start -W -n local.pika.check/.Main
for($i=0;$i -lt 30;$i++){
 Start-Sleep 1
 $instance=(Invoke-TargetAdb shell pidof local.pika.check).Trim()
 if(!$instance){throw 'Missing check process'}
 $lines=Invoke-TargetAdb logcat -d --pid=$instance -s PikaCheck:I | Select-String 'PikaTest '
 if($lines -match 'PikaTest FAILED'){ $lines;throw 'Regression failed' }
 if($lines -match 'PikaTest FINISH 66'){ $lines;return }
}
throw 'Checks timed out'



