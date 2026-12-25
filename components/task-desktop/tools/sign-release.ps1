[CmdletBinding()]
param([Parameter(Mandatory)][string]$Package,[Parameter(Mandatory)][string]$Target,
 [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{40}$')][string]$Thumbprint,
 [Parameter(Mandatory)][ValidatePattern('^[a-fA-F0-9]{64}$')][string]$ExpectedHash,
 [Parameter(Mandatory)][uri]$TimestampServer)
$ErrorActionPreference='Stop'
if($TimestampServer.Scheme -notin @('https','http') -or !$TimestampServer.Host){throw 'Timestamp service required'}
$cert=Get-Item -LiteralPath "Cert:\CurrentUser\My\$Thumbprint"
if(!$cert.HasPrivateKey -or $cert.NotAfter -lt (Get-Date) -or $cert.EnhancedKeyUsageList.ObjectId -notcontains '1.3.6.1.5.5.7.3.3' -or !$cert.Verify()){throw 'Trusted publisher certificate required'}
$source=(Resolve-Path -LiteralPath $Package).Path
$root=[IO.Path]::GetFullPath($Target)
if((Test-Path $root) -or $root.StartsWith($source+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Provide a new output folder'}
$manifest=Join-Path $source release.json
if((Get-FileHash $manifest).Hash -ne $ExpectedHash){throw 'Unknown release manifest'}
$m=Get-Content -LiteralPath $manifest -Raw|ConvertFrom-Json -AsHashtable
$sign=Get-Command signtool.exe -CommandType Application|Select-Object -First 1
$bins=@('Pika To-Do.exe','PikaCLI.exe','SongjianCLI.exe')
foreach($bin in $bins){if(!$m.files.Contains($bin)){throw 'Entry point missing'}}
foreach($pair in $m.files.GetEnumerator()){
 $f=[IO.Path]::GetFullPath((Join-Path $source $pair.Key))
 if(!$f.StartsWith($source+'\',[StringComparison]::OrdinalIgnoreCase) -or (Get-FileHash -LiteralPath $f).Hash -ne $pair.Value){throw 'Package integrity error'}
}
New-Item -ItemType Directory -Path $root|Out-Null
foreach($name in @($m.files.Keys)){
 $file=Join-Path $root $name
 [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file))|Out-Null
 [IO.File]::Copy((Join-Path $source $name),$file,$false)
 if((Get-FileHash -LiteralPath $file).Hash -ne $m.files[$name]){throw 'Copy mismatch'}
 if($name -in $bins){
  & $sign.Source sign /sha1 $Thumbprint /fd SHA256 /td SHA256 /tr $TimestampServer.AbsoluteUri $file
  if($LASTEXITCODE){throw 'Signing failed'}
  $sig=Get-AuthenticodeSignature -LiteralPath $file
  if($sig.Status -ne 'Valid' -or !$sig.TimeStamperCertificate -or $sig.SignerCertificate.Thumbprint -ne $Thumbprint){throw 'Signature verification failed'}
  $m.files[$name]=(Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant()
 }
}
$m|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $root release.json) -Encoding utf8NoBOM
(Get-FileHash (Join-Path $root release.json)).Hash
