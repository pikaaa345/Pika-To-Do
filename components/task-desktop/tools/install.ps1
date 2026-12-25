[CmdletBinding()]
param([Parameter(Mandatory)][string]$Package,
      [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{64}$')][string]$ExpectedHash,
      [string]$Target=(Join-Path $env:LOCALAPPDATA 'Programs\ObsidianTools\Songjian'),
      [switch]$Shortcut,[switch]$Inspect)
$ErrorActionPreference='Stop'
$root=(Get-Item -LiteralPath $Package).FullName
$manifest=Join-Path $root 'release.json'
if ((Get-FileHash -LiteralPath $manifest).Hash -ne $ExpectedHash) {throw 'Release changed'}
$info=Get-Content -LiteralPath $manifest -Encoding utf8 -Raw | ConvertFrom-Json
if($info.platform -ne 'win32-x64' -or $info.version -ne '0.2.16'){throw 'Wrong release'}
function Assert-Tree([string]$Dir){
    $names=$info.files.psobject.Properties
    if(@(Get-ChildItem -Force -LiteralPath $Dir -Recurse -File).Count -ne @($names).Count+1){throw 'Unexpected package file'}
    foreach($entry in $names){
        $f=[IO.Path]::GetFullPath([IO.Path]::Combine($Dir,$entry.Name))
        if(!$f.StartsWith($Dir+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Unsafe package entry'}
        if((Get-Item -LiteralPath $f).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected reparse point'}
        if((Get-FileHash -LiteralPath $f).Hash -ne $entry.Value){throw 'Payload verification failed'}
    }
    if((Get-FileHash -LiteralPath (Join-Path $Dir 'release.json')).Hash -ne $ExpectedHash){throw 'Wrong installed manifest'}
}
$Target=[IO.Path]::GetFullPath($Target)
$label='Pika To-Do'
if($Shortcut){$lnk=Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) ($label+'.lnk')}
$exe=Join-Path $Target 'Pika To-Do.exe'
if(!$Inspect){
    if((Test-Path -LiteralPath $Target) -or ($Shortcut -and (Test-Path -LiteralPath $lnk))){throw 'Target or shortcut already exists. Inspect before proceeding.'}
    Assert-Tree $root
    $parent=[IO.Path]::GetDirectoryName($Target)
    [void][IO.Directory]::CreateDirectory($parent)
    $temp=Join-Path $parent ('Songjian-stage-'+[Guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($temp)
    foreach($file in (Get-ChildItem -LiteralPath $root -Recurse -File -Force)){
        $dest=Join-Path $temp $file.FullName.Substring($root.Length+1)
        [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
        [IO.File]::Copy($file.FullName,$dest,$false)
    }
    Assert-Tree $temp
    [IO.Directory]::Move($temp,$Target)
    if($Shortcut){
        if(Test-Path -LiteralPath $lnk){throw 'Shortcut collision'}
        $s=(New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
        $s.TargetPath=$exe
        $s.WorkingDirectory=$Target
        $s.IconLocation=(Join-Path $Target 'resources\app\app\Pika-Check.ico')+',0'
        $s.Description=$label
        $s.Save()
    }
}
Assert-Tree $Target
if($Shortcut){
    if(!(Test-Path -LiteralPath $lnk)){throw 'Missing shortcut'}
    $link=(New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
    if($link.TargetPath -ne $exe -or $link.WorkingDirectory -ne $Target -or $link.Arguments -or $link.IconLocation.Replace(', 0',',0') -ne ((Join-Path $Target 'resources\app\app\Pika-Check.ico')+',0')){throw 'Shortcut readback failed'}
}
$cli=Join-Path $Target 'PikaCLI.exe'
$v=& $cli --version|ConvertFrom-Json
if($LASTEXITCODE -ne 0 -or $v.version -ne $info.version){throw 'Launch check failed'}
[ordered]@{ok=$true;operation=if($Inspect){'inspect'}else{'install'};version=$info.version;manifest=$ExpectedHash;entry=(Get-FileHash -LiteralPath $exe).Hash.ToLower();cli=(Get-FileHash -LiteralPath $cli).Hash.ToLower();shortcut=[bool]$Shortcut;utc=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json -Compress

