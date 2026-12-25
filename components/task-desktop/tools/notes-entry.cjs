/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
const MarkdownIt=require('markdown-it');
const math=require('@vscode/markdown-it-katex').default;
const md=new MarkdownIt({html:false,breaks:true}).use(math,{
 trust:false,throwOnError:false,maxExpand:500,maxSize:20
});
// Render pasted links as readable text. Never fetch embeds or open URLs.
md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml(tokens[i].content||'［图片］');
md.renderer.rules.link_open=(tokens,i)=>'<span class="note-link" title="'+md.utils.escapeHtml(tokens[i].attrGet('href')||'')+'">';
md.renderer.rules.link_close=()=>'</span>';
window.renderNote=text=>md.render(text);

