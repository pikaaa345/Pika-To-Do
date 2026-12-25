/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// Build-time branding of the pinned, unsigned Electron runtime for Pika To-Do.
import fs from 'node:fs';
import path from 'node:path';
import {NtExecutable,NtExecutableResource,Data,Resource} from 'resedit';
const name='Pika To-Do';
const runtime=fs.readFileSync(process.argv[2]);
const out=path.resolve(process.argv[3]);
if(path.basename(out)!==name+'.exe'||fs.existsSync(out))throw Error('Expected a new Pika To-Do output');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const exe=NtExecutable.from(runtime);
const res=NtExecutableResource.from(exe);
const icons=Data.IconFile.from(fs.readFileSync('app/icon.ico')).icons.map(item=>item.data);
if(icons.length!==10)throw Error('Incomplete multi-resolution icon');
const groups=Resource.IconGroupEntry.fromEntries(res.entries);
if(!groups.length)throw Error('Missing base application icon');
for(const group of groups)Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icons);
const versions=Resource.VersionInfo.fromEntries(res.entries);
if(!versions.length)throw Error('Missing Windows version resource');
for(const version of versions){
 for(const language of version.getAllLanguagesForStringValues()){
   const parts=pkg.version.split('.').map(Number);
   version.setFileVersion(...parts,0,language.lang);
   version.setProductVersion(...parts,0,language.lang);
   version.setStringValues(language,{ProductName:name,FileDescription:name,InternalName:'Pika To-Do',OriginalFilename:'Pika To-Do.exe',CompanyName:name,ProductVersion:pkg.version,FileVersion:pkg.version});
 }
 version.outputToResourceEntries(res.entries)
}
res.outputResource(exe);
fs.writeFileSync(out,Buffer.from(exe.generate()),{flag:'wx'});
