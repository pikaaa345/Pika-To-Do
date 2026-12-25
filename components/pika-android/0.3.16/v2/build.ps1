$ErrorActionPreference='Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try{
 python -B gms/deps.py;if($LASTEXITCODE){throw 'dependencies'}
 python -B gms/build.py v2
 if($LASTEXITCODE){throw 'build failed'}
}finally{Pop-Location}
