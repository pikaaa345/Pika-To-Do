/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const {_electron}=require('playwright-core'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const exe=path.resolve(process.argv[2]),root=fs.mkdtempSync(path.join(os.tmpdir(),'pika-files-ui-')),env={...process.env,SONGJIAN_DATA_DIR:root};delete env.ELECTRON_RUN_AS_NODE;
function pdf(){
 let s='%PDF-1.4\n',offsets=[];
 for(const obj of ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>',...Array(2).fill('<< /Type /Page /Parent 2 0 R /Resources << >> /MediaBox [0 0 300 400] /Contents 5 0 R >>'),'<< /Length 24 >>\nstream\n0 0 100 100 re f\nendstream']){
  offsets.push(s.length);s+=offsets.length+' 0 obj\n'+obj+'\nendobj\n'
 }
 const off=s.length;return Buffer.from(s+'xref\n0 6\n0000000000 65535 f \n'+offsets.map(i=>String(i).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+off+'\n%%EOF\n')
}
(async()=>{
 const app=await _electron.launch({executablePath:exe,env,timeout:25000});
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(8000);
  page.on('pageerror',e=>console.error(e.message));page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))});
  let traffic=0;page.on('request',r=>{if(/^https?:/.test(r.url()))traffic++});
  await page.fill('#quick','Synthetic');await page.press('#quick','Enter');await page.click('.taskbtn');
  const file=path.join(root,'虚构.md');
  fs.writeFileSync(file,'# 预览\n\n$x^2$\n\n<script>alert(1)</script>\n![no](https://invalid.invalid/pic)');
  await page.setInputFiles('#managed-files input',[file,{name:'a.py',mimeType:'text/plain',buffer:Buffer.from('print("<script>123</script>")')}].slice(0,1));
  await page.getByText('虚构.md',{exact:true}).waitFor();fs.unlinkSync(file);
  await page.reload();await page.click('.taskbtn');await page.getByText('虚构.md',{exact:true}).click();
  await page.waitForSelector('#file-reader .katex');assert.equal(await page.textContent('#file-reader h1'),'预览');
  assert.equal(await page.locator('#file-reader script,#file-reader img').count(),0);await page.click('[data-f=close]');
  await page.evaluate(()=>{const d=new DataTransfer();d.items.add(new File(['print("<b>code</b>")'],'a.py'));document.querySelector('#notes').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:d}))});
  await page.getByText('a.py',{exact:true}).click();assert.equal(await page.textContent('#file-reader pre'),'print("<b>code</b>")');
  const dest=path.join(root,'out.py');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({filePath:file,canceled:false})},dest);await page.click('[data-f=export]');await page.waitForTimeout(400);assert.equal(fs.readFileSync(dest,'utf8'),'print("<b>code</b>")');
  await page.click('[data-f=close]');
  await page.setInputFiles('#managed-files input',{name:'pages.pdf',mimeType:'application/pdf',buffer:pdf()});
  await page.getByText('pages.pdf',{exact:true}).click();await page.waitForSelector('#file-reader canvas');await page.click('[data-f=next]');await page.waitForFunction(()=>document.querySelector('#file-reader nav span').textContent==='2 / 2');
  assert.equal(traffic,0);assert.equal(await page.inputValue('#notes'),'');console.log('PASS pick drop reopen md math inert export pdf pages no-network');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
