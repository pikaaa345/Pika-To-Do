[CmdletBinding()]
param(
 [Parameter(Mandatory)][string]$Package,
 [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ExpectedHash,
 [string]$IsolatedRoot,
 [switch]$Restore,
 [switch]$ResumeAfterAccept
)
$ErrorActionPreference='Stop'
$oldHash='1761edcd7f1c69c4e46de9b3222c9d2641cdfefc6c8934d04565f15287917fab'
$test=[bool]$IsolatedRoot
if($test){
 $base=(Resolve-Path -LiteralPath $IsolatedRoot).Path
 if(!(Test-Path -LiteralPath (Join-Path $base 'isolated.test'))){throw 'Missing test marker'}
 $desktop=Join-Path $base 'Desktop'
 $env:SONGJIAN_DATA_DIR=Join-Path $base 'data'
}else{
 if($env:SONGJIAN_DATA_DIR){throw 'Unexpected data directory override'}
 $base=(Resolve-Path -LiteralPath (Join-Path $env:LOCALAPPDATA 'Programs\ObsidianTools')).Path
 $desktop=[Environment]::GetFolderPath('DesktopDirectory')
}
$live=Join-Path $base 'Songjian'
$backup=Join-Path $base 'Pika-v0214preRC8-recovery'
$candidate=Join-Path $base 'Pika-v0215rc7-stage'
$retired=Join-Path $base 'Pika-v0215rc7-withdrawn'
$link=Join-Path $desktop 'Pika To-Do.lnk'
if(!(Test-Path -LiteralPath $link) -and !$test){
 $link=Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Pika To-Do.lnk'
}
$oldLink=$link
$savedLink=Join-Path $base 'Pika-v0214preRC8-recovery.lnk'
$awayLink=Join-Path $base 'Pika-v0215rc7-withdrawn.lnk'
$exe=Join-Path $live 'Pika To-Do.exe'
$prevExe=$exe
$ws=New-Object -ComObject WScript.Shell
function Assert-AppFolder([string]$Folder,[string]$Required){
 if($Folder -notin @($live,$backup,$candidate,$retired)){throw 'Unexpected application path'}
 $item=Get-Item -LiteralPath $Folder
 if($item.FullName -ne $Folder -or $item.Parent.FullName -ne $base -or $item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Application root differs'}
 $manifest=Join-Path $Folder 'release.json'
 if((Get-FileHash -LiteralPath $manifest).Hash -ne $Required){throw 'Version mismatch'}
 $files=(Get-Content -LiteralPath $manifest -Encoding utf8 -Raw|ConvertFrom-Json).files
 $all=@(Get-ChildItem -LiteralPath $Folder -Recurse -Force)
 if(@($all|Where-Object {$_.Attributes -band [IO.FileAttributes]::ReparsePoint}).Count -or @($all|Where-Object {!$_.PSIsContainer}).Count -ne @($files.psobject.Properties).Count+1){throw 'Unexpected installation entries'}
 foreach($e in $files.psobject.Properties){
  $p=[IO.Path]::GetFullPath([IO.Path]::Combine($Folder,$e.Name))
  if(!$p.StartsWith($Folder+'\',[StringComparison]::OrdinalIgnoreCase) -or (Get-FileHash -LiteralPath $p).Hash -ne $e.Value){throw 'Payload changed'}
 }
}
function Move-App([string]$From,[string]$To,[string]$Required){
 if($To -notin @($live,$backup,$retired) -or (Test-Path -LiteralPath $To) -or [IO.Path]::GetDirectoryName($To) -ne $base){throw 'Destination occupied'}
 Assert-AppFolder $From $Required
 [IO.Directory]::Move($From,$To)
}
function Assert-Link([string]$Path,[string]$Program) {
 if(!(Test-Path -LiteralPath $Path -PathType Leaf)){throw 'Shortcut missing'}
 $existing=$ws.CreateShortcut($Path)
 if($existing.TargetPath -ne $Program -or $existing.Arguments){throw 'Not the expected shortcut'}
}
function Get-UI([string]$File) {
 @(Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($File)) -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq $File -and $_.MainWindowHandle -ne 0})
}
function Close-UI([string]$File) {
 $windows=@(Get-UI $File)
 if($windows.Count -gt 1){throw 'Multiple application windows'}
 if(!$windows.Count){
  if(@(Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($File)) -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq $File}).Count){throw 'Active non-window client'}
  return $false
 }
 if(!$windows[0].CloseMainWindow() -or !$windows[0].WaitForExit(18000)){throw 'Normal window close incomplete'}
 $timer=[Diagnostics.Stopwatch]::StartNew()
 while(@(Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($File)) -ErrorAction SilentlyContinue|Where-Object {$_.Path -eq $File}).Count){
  if($timer.Elapsed.TotalSeconds -gt 12){throw 'Application still active'}
  Start-Sleep -Milliseconds 200
 }
 return $true
}
function Start-UI([string]$File) {
 if($test){return}
 if(!@(Get-UI $File).Count){Start-Process -FilePath $File -WorkingDirectory $live -WindowStyle Normal}
 $timer=[Diagnostics.Stopwatch]::StartNew()
 do{
   Start-Sleep -Milliseconds 260
   $windows=@(Get-UI $File)
   if($windows.Count -eq 1 -and $windows[0].Responding -and ($File -ne $exe -or $windows[0].MainWindowTitle.EndsWith('Pika To-Do'))){return}
 }while($timer.Elapsed.TotalSeconds -lt 24)
 throw 'Restart was not verified'
}
function Restore-Release([bool]$Restart){
 Assert-AppFolder $backup $oldHash
 if(Test-Path -LiteralPath $live){
   Assert-AppFolder $live $ExpectedHash
   $open=Close-UI $exe
   Move-App $live $retired $ExpectedHash
 }
 if((Test-Path -LiteralPath $savedLink) -and (Test-Path -LiteralPath $link)){Assert-Link $link $exe;[IO.File]::Move($link,$awayLink)}
 Move-App $backup $live $oldHash
 if(Test-Path -LiteralPath $savedLink){[IO.File]::Move($savedLink,$oldLink)}
 Assert-Link $oldLink $prevExe
 if($Restart -or $open){Start-UI $prevExe}
}
if($Restore){
 Restore-Release $false
 [ordered]@{status='restored';original=$oldHash}|ConvertTo-Json -Compress
 exit 0
}
if($ResumeAfterAccept){
 Assert-AppFolder $live $ExpectedHash;Assert-Link $link $exe; Start-UI $exe
 [ordered]@{status='running';manifest=$ExpectedHash}|ConvertTo-Json -Compress
 exit 0
}
foreach($path in @($candidate,$retired,$savedLink,$backup,$awayLink)){
 if(Test-Path -LiteralPath $path){throw 'Destination occupied. Reconcile previous operation first.'}
}
Assert-AppFolder $live $oldHash
Assert-Link $oldLink $prevExe
$staged=& (Join-Path $PSScriptRoot 'install.ps1') -Package $Package -ExpectedHash $ExpectedHash -Target $candidate|ConvertFrom-Json
if(!$staged.ok -or $staged.version -ne '0.2.16'){throw 'Stage failed'}
Assert-AppFolder $candidate $ExpectedHash
$restart=Close-UI $prevExe
try{
 $before=& "$live\SongjianCLI.exe" --doctor|ConvertFrom-Json
 if(!$before.ok){throw 'Cannot verify existing database'}
 Move-App $live $backup $oldHash
 [IO.File]::Move($oldLink,$savedLink)
 Move-App $candidate $live $ExpectedHash
 if(Test-Path -LiteralPath $link){throw 'Shortcut destination changed'}
 $new=$ws.CreateShortcut($link)
 $new.TargetPath=$exe;$new.WorkingDirectory=$live
 $new.IconLocation=(Join-Path $live 'resources\app\app\Pika-Check.ico')+',0';$new.Description='Pika To-Do';$new.Save()
 Assert-Link $link $exe
 $after=& "$live\PikaCLI.exe" --doctor|ConvertFrom-Json
 if(!$after.ok -or $after.version -ne $staged.version){throw 'New CLI is not ready'}
 foreach($key in 'tasks','lists','children','done','revision'){
  if($before.$key -ne $after.$key){throw 'Task data changed during replacement'}
 }
 if($restart){Start-UI $exe}
 [ordered]@{status='installed';manifest=$ExpectedHash;databaseUnchanged=$true;shortcut=$true;restarted=$restart;recovery=$oldHash}|ConvertTo-Json -Compress
}catch{
 if(Test-Path -LiteralPath $backup){Restore-Release $restart}
 elseif($restart){Start-UI $prevExe}
 throw
}



