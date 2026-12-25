param([Parameter(Mandatory)][string]$Previous,[Parameter(Mandatory)][string]$Package,[Parameter(Mandatory)][string]$ExpectedHash)
$ErrorActionPreference='Stop'
$root=Join-Path $env:TEMP ('pika-upgrade-'+[guid]::NewGuid().ToString('N'))
$desktop=Join-Path $root 'Desktop';[void][IO.Directory]::CreateDirectory($desktop)
[IO.File]::WriteAllText((Join-Path $root 'isolated.test'),'isolated only')
$live=Join-Path $root 'Songjian'
Copy-Item -LiteralPath $Previous -Destination $live -Recurse
$oldName='Pika To-Do'
$oldLink=Join-Path $desktop ($oldName+'.lnk')
$sc=(New-Object -ComObject WScript.Shell).CreateShortcut($oldLink)
$sc.TargetPath=Join-Path $live 'Pika To-Do.exe';$sc.WorkingDirectory=$live;$sc.Save()
$env:SONGJIAN_DATA_DIR=Join-Path $root 'data'
$cli=Join-Path $live 'SongjianCLI.exe'
$fixture='{"revision":0,"title":"fixture","steps":["a","b"]}' | & $cli --write add - | ConvertFrom-Json
if(!$fixture.id){throw 'No fixture'}
$script=Join-Path $PSScriptRoot '../tools/upgrade.ps1'
$params=@{Package=$Package;ExpectedHash=$ExpectedHash;IsolatedRoot=$root}
$conflict=Join-Path $root 'Pika-v0215rc7-withdrawn.lnk'
[IO.File]::WriteAllText($conflict,'occupied')
$rejected=$false
try{& $script @params}catch{$rejected=$_.Exception.Message -like '*Destination occupied*'}
if(!$rejected -or [IO.File]::ReadAllText($conflict) -ne 'occupied'){throw 'Conflict not protected'}
[IO.File]::Move($conflict,(Join-Path $root 'collision-kept'))
$value=& $script @params|ConvertFrom-Json
if(!$value.databaseUnchanged -or !$value.shortcut){throw 'Install did not pass'}
$stored= & $cli --doctor|ConvertFrom-Json
if($stored.tasks -ne 1 -or $stored.children -ne 2 -or $stored.version -ne '0.2.16'){throw 'Mismatch'}
$r=& $script @params -Restore|ConvertFrom-Json
$prior= & $cli --doctor|ConvertFrom-Json
if($r.status -ne 'restored' -or $prior.version -ne '0.2.14' -or $prior.tasks -ne 1 -or $prior.children -ne 2 -or !(Test-Path -LiteralPath $oldLink)){throw 'Restore did not pass'}
[ordered]@{status='passed';collisionRejected=$rejected;dataPreserved=$true;rollback=$true;fixtureRoot=[IO.Path]::GetFileName($root)}|ConvertTo-Json -Compress


