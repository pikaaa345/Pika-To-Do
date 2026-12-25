/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {NtExecutable,NtExecutableResource,Data,Resource} from 'resedit';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const folder=path.resolve(process.argv[2]),name='Pika To-Do';
const hash=data=>createHash('sha256').update(data).digest('hex');
const ico=fs.readFileSync('app/icon.ico');
const images=Data.IconFile.from(ico).icons.map(x=>x.data);
const wanted=images.map(x=>hash(Buffer.from(x.bin))).sort();
const sizes=images.map(x=>x.width);
assert.deepEqual(sizes,[16,20,24,32,40,48,64,96,128,256]);
const branded=path.join(folder,'Pika To-Do.exe');
function describe(file){
 const exe=NtExecutable.from(fs.readFileSync(file));
 const r=NtExecutableResource.from(exe);
 const names=Resource.VersionInfo.fromEntries(r.entries).map(v=>v.getStringValues({lang:1033,codepage:1200}));
 return {names,icons:r.entries.filter(x=>x.type===3).map(x=>hash(Buffer.from(x.bin))).sort(),groups:Resource.IconGroupEntry.fromEntries(r.entries).map(g=>g.icons.length)}
}
const old=describe(require('electron'));
assert.notDeepEqual(old.icons,wanted);
const result=describe(branded);
assert.deepEqual(result.icons,wanted);
assert.deepEqual(result.groups,[sizes.length]);assert(result.names.length);
for(const v of result.names){assert.equal(v.FileDescription,name);assert.equal(v.ProductName,name);assert.equal(v.ProductVersion,require('../package.json').version)}
assert.deepEqual(fs.readFileSync(path.join(folder,'resources/app/app/icon.ico')),ico);
assert.deepEqual(fs.readFileSync(path.join(folder,'resources/app/app/icon.png')),fs.readFileSync('app/icon.png'));
console.log(JSON.stringify({status:'passed',sizes,product:name,previousRejected:true,allImagesExact:true,iconHash:hash(ico),app:hash(fs.readFileSync(branded))}));
