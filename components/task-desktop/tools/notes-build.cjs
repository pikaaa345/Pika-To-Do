/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
const fs=require('node:fs');
require('esbuild').buildSync({entryPoints:['tools/notes-entry.cjs'],alias:{katex:require.resolve('katex')},bundle:true,minify:true,outfile:'app/note-render.js'});
const css=fs.readFileSync('node_modules/katex/dist/katex.min.css','utf8')
 .replace(/url\(fonts\/([\w.-]+\.woff2)\)[^;}]+/g,(_,font)=>
 'url(data:font/woff2;base64,'+fs.readFileSync('node_modules/katex/dist/fonts/'+font).toString('base64')+') format("woff2")');
if(css.includes('url(fonts/'))throw Error('Unbundled KaTeX font');
fs.writeFileSync('app/note-math.css',css);
const licenses=Object.keys(require('../package-lock.json').packages).filter(k=>k&&
 !/node_modules\/(@esbuild|electron|playwright|resedit|esbuild)/.test(k)).flatMap(k=>{
 if(!fs.existsSync(k))return [];
 const f=fs.readdirSync(k).find(f=>/^license(\..*)?$/i.test(f));
 return f?[k+'\n'+fs.readFileSync(k+'/'+f,'utf8')]:[];
});
fs.writeFileSync('app/note-licenses.txt',licenses.join('\n\n'));


