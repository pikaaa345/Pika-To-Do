/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const paths={
 sun:'M2 15H22M5 19H15M8 11A4.4 4.4 0 0 1 16.5 11M12 3V5M3.5 7L5 8.5M20.5 7L19 8.5',
 star:'M12 2.6L15.25 9L22 10L17 14.8L18.2 21.5L12 18.2L5.8 21.5L7 14.8L2 10L8.75 9Z',
 cal:'M7 3V7M17 3V7M4 9V7Q4 5 6 5H18Q20 5 20 7V16L15.5 21H6Q4 21 4 19ZM15 20V16H19M8 11H12M8 15H10',
 layers:'M3 4H10V12H3ZM14 4H21V8H14ZM3 16H10V20H3ZM14 12H21V20H14Z',
 box:'M4 5H20V10L17 19Q16 21 14 21H6Q4 21 4 19ZM8 11L11 14L16 9',
 sparkle:'M11 3L14 10L20 13L14 16L11 22L8 16L2 13L8 10ZM19 2V7M16.5 4.5H21.5',
 pin:'M7 4H17M8 4L9 9L5 13V14H19V13L15 9L16 4M12 14V21',
 home:'M4 10L12 3L20 10V19Q20 21 18 21H6Q4 21 4 19ZM9 20V15H15V20',
 house:'M2.5 11L12 3L21.5 11M5 13V20H19V13M10 12H14',
 list:'M4 6H6M10 6H20M4 12H6M10 12H18M4 18H6M10 18H14',
 code:'M8 7L3 12L8 17M16 7L21 12L16 17M14 4L10 20',
 video:'M4 5H15V19H4Q2 19 2 17V7Q2 5 4 5ZM15 11L21 7V17L15 13',
 book:'M4 4Q9 3 12 6Q15 3 20 4V18Q15 17 12 20Q9 17 4 18ZM12 6V20',
 heart:'M12 21C8 18 3 13 3 9C3 3 9 2 12 7C15 2 21 3 21 9C21 13 16 18 12 21Z',
 wallet:'M4 7L17 3V7M19 7H5Q3 7 3 10V17Q3 20 6 20H19ZM20 12H15V15H20Z',
 cup:'M4 8H16V14Q16 20 10 20Q4 20 4 14ZM16 10H19Q23 13 19 16H16M8 3V5M12 3V5',
 text:'M5 18L6 14L16 4Q19 2 21 7L11 17L5 18ZM14 6L19 11M4 21H18',
 flag:'M5 21V4Q10 2 14 5Q17 7 20 4V14Q16 16 12 13Q9 11 5 13',
 search:'M17.5 10.5A7 7 0 1 1 3.5 10.5A7 7 0 1 1 17.5 10.5ZM16 16L21 21',
 settings:'M3 7H8M13 7H21M3 17H12M17 17H21M13 7A2.5 2.5 0 1 1 8 7A2.5 2.5 0 1 1 13 7M17 17A2.5 2.5 0 1 1 12 17A2.5 2.5 0 1 1 17 17',
 plus:'M4.5 12H19.5M12 4.5V19.5',
 close:'M5.5 5.5L18.5 18.5M5.5 18.5L18.5 5.5',
 tick:'M4 12.5L9.8 18L20 6.5',
 down:'M5.5 9L12 15.5L18.5 9',
 right:'M9 5.5L15.5 12L9 18.5',
 left:'M15 5.5L8.5 12L15 18.5',
 dots:'M4.8 12H4.9M11.9 12H12M19 12H19.1',
 menu:'M3 6H21M3 12H17M3 18H13',
 bulb:'M9 16C9 13 5 13 5 9A7 7 0 1 1 19 9C19 13 15 13 15 16ZM10 20H14M12 16V10',
 sort:'M3 5H14M3 11H11M3 17H8M18 4V20L15 17M18 20L21 17',
 repeat:'M4 10Q4 6 8 6H20L17 3M20 6L17 9M20 14Q20 18 16 18H4L7 21M4 18L7 15',
 bell:'M3 17Q6 14 6 10C6 1 18 1 18 10Q18 14 21 17ZM10 20Q12 22 14 20M12 3V2',
 step:'M3 6L5 8L8 4M11 6H21M3 14L5 16L8 12M11 14H21M11 19H16',
 note:'M4 4H20V15L14 21H4ZM14 20V15H19M8 8H16M8 12H12',
 panel:'M3 4H21V20H3ZM14 4V20M7 9H10',
 trash:'M4 6H20M9 6V3H15V6M6 9L7 20H17L18 9M10 10V16M14 10V16',
 photo:'M3 4H21V20H3ZM3 17L8 12L11 15L16 9L21 15M8 8H9',
 moon:'M15 3C8 7 10 17 21 16C15 26 2 20 4 10Q6 2 15 3Z',
 enter:'M20 6V15H5L10 10M5 15L10 20',
 undo:'M4 9L10 4M4 9L10 14M4 9H13Q20 9 20 18',
 move:'M3 12H21L15 6M21 12L15 18',
 clock:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L8 14',
 folder:'M3 5H10L13 8H21V18Q21 20 19 20H5Q3 20 3 18ZM4 11H17'
};
const icon=(id,n=19,color='')=>`<svg class="ico" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" style="${color?'color:'+color+';':''}${id==='dots'?'stroke-width:3.5':''}"><path d="${paths[id]||paths.list}"/></svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const pad=n=>('0'+n).slice(-2);
const localDate=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const when=(offset=0,base=new Date())=>{let d=new Date(base);d.setDate(d.getDate()+offset);return localDate(d)};
const readable=s=>PikaLang.english?PikaLang.date(s,when):(s=>{if(!s)return '';const d=new Date(s+'T12:00:00');return s===when()?PikaLang.text('今天'):s===when(1)?PikaLang.text('明天'):s===when(-1)?PikaLang.text('昨天'):(d.getFullYear()!==new Date().getFullYear()?d.getFullYear()+PikaLang.text('年'):'')+(d.getMonth()+1)+PikaLang.text('月')+d.getDate()+PikaLang.text('日')})(s);
const headerDate=()=>PikaLang.english?new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}):(()=>{let d=new Date();return (d.getMonth()+1)+PikaLang.text('月')+d.getDate()+PikaLang.text('日，星期')+PikaLang.text('日一二三四五六')[d.getDay()]})();
const uid=()=>crypto.randomUUID?.()||String(Math.random()).slice(2);
const smart=[
 ['day',PikaLang.text('我的一天'),'sun','#2586bf'],['important',PikaLang.text('重要'),'star','#d5607d'],['planned',PikaLang.text('计划内'),'cal','#318c78'],['all',PikaLang.text('全部任务'),'layers','#6d65bb'],['done',PikaLang.text('已完成'),'box','#4b917b'],['agent',PikaLang.text('交给 Agent'),'sparkle','#8964c7'],['overdue',PikaLang.text('已逾期'),'clock','#bc5143']
];
const palette=['#3276be','#498ca7','#9665bf','#d48b40','#369880','#d26582','#607bd0','#8e75cc','#ce7842','#3993a5'];
let data={lists:[],tasks:[]};
let view='day',query='',sel=null,panel='',limit=70,collapsed=false,draft='',undo=null,toastTimer;
const get=id=>findDeep(id)?.t,list=id=>data.lists.find(l=>l.id===id);
const selected=()=>get(sel),active=()=>list(view),nameOf=id=>PikaLang.list(list(id))||smart.find(x=>x[0]===id)?.[1]||PikaLang.text('搜索结果');

const inView=(t,v)=>v==='day'?Domain.myDay(t,when()):v==='important'?t.star:v==='planned'?(t.due||t.scheduled):v==='done'?t.done:v==='all'?true:v==='agent'?t.agent:v==='overdue'?!t.done&&t.due&&t.due<when():t.list===v;
const has=(t,q)=>[t.title,t.notes,PikaLang.list(list(t.list))].join(' ').toLocaleLowerCase().includes(q.toLocaleLowerCase());
const orderOptions={manual:PikaLang.text('默认顺序'),star:PikaLang.text('重要程度'),due:PikaLang.text('截止日期'),alpha:PikaLang.text('按名称'),recent:PikaLang.text('最近创建')};
const repeatOptions={none:PikaLang.text('不重复'),daily:PikaLang.text('每天'),weekdays:PikaLang.text('工作日'),weekly:PikaLang.text('每周'),monthly:PikaLang.text('每月'),yearly:PikaLang.text('每年')};
function scopeTasks(v){if(!query&&!['day','important','planned','agent','done','overdue'].includes(v))return data.tasks;const a=[];Domain.each(data.tasks,t=>a.push(t));return a}
// Pins are local presentation preferences. Never reorder the shared task tree.
let pinScope, pinRanks;
function pins(){
 const key='pika.pins.v1.'+(query?'search':'view.'+view);
 if(key!==pinScope){
  let ids;
  try{ids=JSON.parse(localStorage.getItem(key))}catch{}
  pinRanks=new Map();
  if(Array.isArray(ids))for(const id of ids)if(typeof id==='string')pinRanks.set(id,pinRanks.size);
  pinScope=key
 }
 return pinRanks
}
function togglePin(id){
 const current=pins(), add=!current.has(id);
 const ids=[...current.keys()].filter(x=>x!==id&&findDeep(x));
 if(add)ids.unshift(id);
 try{
  if(ids.length)localStorage.setItem(pinScope,JSON.stringify(ids));
  else localStorage.removeItem(pinScope)
 }catch{toast(PikaLang.text('无法保存置顶设置'));return}
 pinScope=null;
 tasks();
 const row=$$('.task').find(el=>el.dataset.key===id);
 if(add)row?.scrollIntoView({block:'nearest'});
 row?.querySelector('.taskbtn')?.focus({preventScroll:true});
 toast(add?PikaLang.text('已置顶'):PikaLang.text('已取消置顶'))
}
function visible(){
 const sort=data.sorts[view==='overdue'?'planned':view]||(view==='planned'?'due':'manual');
 const rows=scopeTasks(view).filter(t=>query?has(t,query):inView(t,view));
 if(sort==='star')rows.sort((a,b)=>Number(!!b.star)-Number(!!a.star));
 if(sort==='due')rows.sort((a,b)=>(a.due||a.scheduled||'z').localeCompare(b.due||b.scheduled||'z'));
 if(sort==='alpha')rows.sort((a,b)=>a.title.localeCompare(b.title,PikaLang.locale));
 if(sort==='recent')rows.sort((a,b)=>b.created.localeCompare(a.created));
 const ranks=pins();
 if(ranks.size)rows.sort((a,b)=>(ranks.get(a.id)??ranks.size)-(ranks.get(b.id)??ranks.size));
 return rows
}
const btn=(a,ico,title,context='',size=19,cl='')=>`<button type="button" class="i ${cl}" data-act="${a}" data-id="${esc(context)}" aria-label="${esc(title)}" title="${esc(title)}">${icon(ico,size)}</button>`;
const check=(t,step=false)=>`<button type="button" class="check ${t.done?'checked':''}" role="checkbox" aria-checked="${!!t.done}" aria-label="${t.done?PikaLang.text('重新打开'):PikaLang.text('完成')}${PikaLang.english?': ':'：'}${esc(t.title)}" data-act="${step?'step-check':'check'}" data-id="${esc(t.id)}"><span>${icon('tick',step?12:15)}</span></button>`;
const star=t=>`<button type="button" class="star ${t.star?'on':''}" data-act="star" data-id="${esc(t.id)}" aria-label="${t.star?PikaLang.text('取消重要'):PikaLang.text('标为重要')}" aria-pressed="${!!t.star}" title="${t.star?PikaLang.text('取消重要'):PikaLang.text('标为重要')}">${icon('star',20)}</button>`;
function nav(){
 let scroll=$('.navbody')?.scrollTop||0;
 const totals=new Map(),byList=new Map(),day=when();
 const add=(map,id)=>map.set(id,(map.get(id)||0)+1);
 for(const t of data.tasks)if(!t.done){add(totals,'all');add(byList,t.list)}
 Domain.each(data.tasks,t=>{
  if(t.done){add(totals,'done');return}
  if(Domain.myDay(t,day))add(totals,'day');
  if(t.star)add(totals,'important');
  if(t.due||t.scheduled)add(totals,'planned');
  if(t.agent)add(totals,'agent');
  if(t.due&&t.due<day)add(totals,'overdue')
 });
 function row(id,name,ico,color){
  const n=(smart.some(s=>s[0]===id)?totals:byList).get(id)||0;
  if(id==='overdue'&&!n)return '';return `<button class="navitem ${smart.some(x=>x[0]===id)?'':'custom'} ${view===id&&!query?'sel':''}" data-act="nav" ${list(id)&&id!=='in'?'draggable="true"':''} data-id="${id}" title="${esc(name)}">${icon(ico,20,color)}<span class="grow truncate">${id==='agent'?'Agent':esc(name)}</span><span class="count">${n}</span></button>`
 }
 $('#side').innerHTML=PikaLang.html`<div class="account"><button type="button" class="avatar" data-act="profile" aria-label="更换头像" title="更换头像"><span class="default-mark"><svg viewBox="0 0 128 128" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="pBase" x2=".32" y2="1"><stop stop-color="#6585ff"/><stop offset="1" stop-color="#5c30ce"/></linearGradient><linearGradient id="paper" x2=".7" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f3efff"/></linearGradient><linearGradient id="fold" x1=".9" y1="1" x2="0" y2="0"><stop stop-color="#b09bff"/><stop offset="1" stop-color="#ede6ff"/></linearGradient></defs><rect x="2" y="2" width="124" height="124" rx="32" fill="url(#pBase)"/><g transform="rotate(-7 64 64)"><path d="M42 22H87Q99 22 99 34V81L75 105H42Q30 105 30 93V34Q30 22 42 22Z" fill="#3c1b9b" opacity=".32" transform="translate(1 5)"/><path d="M42 22H87Q99 22 99 34V81L75 105H42Q30 105 30 93V34Q30 22 42 22Z" fill="url(#paper)"/><g fill="#6052d6"><circle cx="46" cy="44" r="4"/><circle cx="46" cy="60" r="4"/><circle cx="46" cy="76" r="4"/></g><path d="M58 44H84M58 60H79M58 76H68" stroke="#6052d6" stroke-width="6.2" stroke-linecap="round"/><path fill="#43298d" opacity=".14" d="M75 105L70 94Q68 81 80 79L99 81Z"/><path d="M75 105V91Q75 81 85 81H99Z" fill="url(#fold)"/></g></svg></span><span class="edit-pen">${icon("text",11)}</span></button><button type="button" id="sync-entry" class="grow" disabled><span class="name">Pika To-Do</span><span class="sub" role="status" aria-live="polite">本地账户</span></button>${btn('settings','settings',PikaLang.text('设置'),'',19)}</div>
 <label class="search">${icon('search',17)}<input id="query" type="text" placeholder="搜索任务" autocomplete="off" aria-label="搜索任务" value="${esc(query)}"><kbd ${query?'hidden':''}>Ctrl K</kbd><button type="button" class="i" data-act="clear" title="清除搜索" aria-label="清除搜索" ${!query?'hidden':''}>${icon('close',15)}</button></label>
 <div class="navbody"><div class="tileRack">${smart.map(x=>row(...x)).join('')}</div><div class="rule"></div>
 <button class="groupHeader" data-act="group" aria-expanded="${!collapsed}">我的清单${icon(collapsed?'right':'down',15)}</button>
 ${collapsed?'':data.lists.map(l=>row(l.id,PikaLang.list(l),l.ico,l.color)).join('')}</div>
 <button class="new-list" data-act="new">${icon('plus',20)}新建清单</button>`;
 $('.navbody').scrollTop=scroll;PikaLook.showAvatar();globalThis.PikaSync?.mount();
}
// Count exactly the rows in My Day, including collapsed completed items.
function dayMeter(rows){
 const header=$('#header'),prev=header.querySelector('.pikaDay');
 if(view!=='day'||query||!rows.length){prev?.remove();return}
 const done=rows.reduce((sum,t)=>sum+Number(!!t.done),0);
 const label=PikaLang.english?done+' / '+rows.length+' done':'已完成 '+done+' / '+rows.length;
 const bar=prev||document.createElement('div');
 bar.className='pikaDay';
 bar.setAttribute('role','progressbar');
 bar.setAttribute('aria-label',PikaLang.english?'My Day progress':'我的一天进度');
 bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',rows.length);
 bar.setAttribute('aria-valuenow',done);bar.setAttribute('aria-valuetext',label);
 if(!prev){
  bar.innerHTML='<span></span><div><i></i></div>';
  header.append(bar)
 }
 bar.firstChild.textContent=label;
 const pct=done/rows.length;
 bar.lastChild.firstChild.style.transform='scaleX('+pct+')';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof lastDayMeter==='number'&&lastDayMeter!==pct)
  bar.lastChild.firstChild.animate([{transform:'scaleX('+lastDayMeter+')'},{transform:'scaleX('+pct+')'}],{duration:320,easing:'ease-out'});
 lastDayMeter=pct
}
var lastDayMeter;
function header(){
 const n=query?PikaLang.text('搜索结果'):nameOf(view);
 document.title=n+' · Pika To-Do';
 const amount=!query&&(view==='day'||view==='agent')?0:visible().filter(t=>view==='done'?t.done:!t.done).length;
 const sub=PikaLang.english?(query?PikaLang.count(visible().length,'result'):view==='day'?headerDate():view==='agent'?'Local list · No agent connected':view==='done'?amount+' completed':PikaLang.count(amount,'open task')):query?PikaLang.html`找到 ${visible().length} 项任务`:view==='day'?headerDate():view==='agent'?PikaLang.text('本地委派清单 · 尚未连接 Agent'):view==='done'?PikaLang.html`已完成 ${amount} 项`:PikaLang.html`${amount} 项待办`;
 $('#header').innerHTML=PikaLang.html`<button class="i" id="mobile" data-act="menu" aria-label="打开导航">${icon('menu')}</button><div class="grow"><h1 class="truncate">${esc(n)}</h1><p>${sub}</p></div><div class="flex tools">${btn('theme','photo',PikaLang.text('更换背景'),'',18)}${btn('sort','sort',PikaLang.text('排序'),'',18)}${btn('ideas','bulb',PikaLang.text('我的一天建议'),'',18,panel==='ideas'?'active':'')}${btn('more','dots',PikaLang.text('清单选项'),'',19)}</div>`;
 document.documentElement.dataset.mode=data.mode;
 const theme=PikaLook.styleFor(view);
 if(data.mode==='light')document.documentElement.style.setProperty('--tint',themes[theme].tint);else document.documentElement.style.removeProperty('--tint');
 requestAnimationFrame(PikaLook.drawWall)
}
function card(t){
 const parts=[];
 if(pins().has(t.id))parts.push('<span>'+icon('pin',14)+PikaLang.text('已置顶</span>'));
 if(findDeep(t.id)?.p)parts.push(`<span class="listname">${esc(findDeep(t.id).p.title)}</span>`);if(view!==t.list||query)parts.push(`<span class="listname">${esc(PikaLang.list(list(t.list)))}</span>`);
 if(t.steps.length)parts.push(`<span>${icon('step',14)}${t.steps.filter(s=>s.done).length}/${t.steps.length}</span>`);
 if(t.scheduled&&t.scheduled!==t.due)parts.push(PikaLang.html`<span>${icon('clock',13)}计划 ${readable(t.scheduled)}</span>`);
 if(t.due)parts.push(`<span class="${!t.done&&t.due<when()?'overdue':t.due===when()?'due':''}">${icon('cal',13)}${readable(t.due)}</span>`);
 if(t.reminder)parts.push(`<span>${icon('bell',13)}${esc(t.reminder)}</span>`);
 if(t.repeat)parts.push(`<span>${icon('repeat',13)}${repeatOptions[t.repeat]||PikaLang.text('自定义重复')}</span>`);
 if(t.agent)parts.push(`<span class="tag-agent">${icon('sparkle',13)}Agent</span>`);
 if(t.notes)parts.push(PikaLang.html`<span title="有备注">${icon('note',13)}</span>`);
 return `<div draggable="true" class="task ${t.star?'isimportant':''} ${sel===t.id?'focused':''} ${t.done?'isdone':''}" data-key="${t.id}">${check(t)}<button class="taskbtn" aria-haspopup="menu" aria-keyshortcuts="Shift+F10 Control+T Control+D Delete" data-act="open" data-id="${t.id}"><span class="task-title">${esc(t.title)}</span>${parts.length?'<span class="tags">'+parts.join('<span class="sep"></span>')+'</span>':''}</button>${star(t)}</div>`
}
function tasks(reset=false){
 const sc=$('#tasks'),top=reset?0:sc.scrollTop,all=visible(),a=all.filter(t=>!t.done),b=all.filter(t=>t.done);
 dayMeter(all);
 const rows=l=>`<div class="rows">${l.slice(0,limit).map(card).join('')}</div>${l.length>limit?PikaLang.text('<button class="more" data-act="load">显示更多 · 剩余 ')+(l.length-limit)+PikaLang.text(' 项</button>'):''}`;
 const show=data.showDone||!!query||!a.length;
 sc.innerHTML=all.length?rows(a)+(b.length?PikaLang.html`<button class="collapse" data-act="collapse" aria-expanded="${!!show}">${icon(show?'down':'right',14)}已完成 <b>${b.length}</b></button>${show?rows(b):''}`:''):`<div class="empty">${icon(query?'search':smart.find(s=>s[0]===view)?.[2]||'list',38)}<h2>${query?PikaLang.text('没有找到任务'):view==='done'?PikaLang.text('还没有已完成的任务'):view==='day'?PikaLang.text('今天，想做些什么？'):PikaLang.text('清单里还没有任务')}</h2><p>${query?PikaLang.text('换个关键词，或试试清单名称。'):view==='done'?PikaLang.text('点击任务左侧的圆圈即可完成。'):view==='day'?PikaLang.text('点击右上角的灯泡，从现有任务中挑选。'):PikaLang.text('在下方输入任务名称，按回车添加。')}</p></div>`;
 sc.scrollTop=top;
}
function composer(){
 const dock=$('#composer');
 dock.hidden=!!query||view==='done';
 if(dock.hidden){dock.replaceChildren();return}
 const T=(zh,en)=>PikaLang.english?en:zh;
 const title=T('添加任务','Add a task');
 const field='<input id="quick" class="grow" maxlength="650" enterkeyhint="done" placeholder="'+title+'" aria-label="'+title+'" value="'+esc(draft)+'" autocomplete="off">';
 const submit='<button class="send" type="submit" aria-label="'+T('创建任务','Create task')+'" title="'+T('创建任务','Create task')+'" '+(draft.trim()?'':'hidden')+'>'+icon('enter',19)+'</button>';
 const plus='<span class="lead">'+icon('plus',23)+'</span>';
 const main='<div class="entry">'+plus+field+submit+'</div>';
 dock.innerHTML='<form id="new-task" class="add addB">'+main+'</form>';
}


const host=window.songjian, live=true;
function findDeep(id){
 if(!id)return null;
 if(cachedTree!==data.tasks){cachedTree=data.tasks;cacheIndex=new Map();Domain.each(data.tasks,(t,p)=>cacheIndex.set(t.id,{t,p}))}
 return cacheIndex.get(id)||null
}
const field=(act,ic,label,value='',cl='')=>`<button class="field ${cl}" data-act="${act}">${icon(ic,18)}<span class="truncate">${esc(label)}</span><span class="fieldval truncate">${esc(value)}</span></button>`;
const detailScroll=()=>$('.scroll-detail')?.scrollTop||0;
let detailTaskId='', arrangementsOpen=false;
function fillDetail(t){
 const root=$('#details .scroll-detail');
 const [first,day,schedule,agent,note,files,...legacy]=root.children;
 const title=first.querySelector('.titleline'),summary=first.querySelector('.stepsummary');
 const count=t.steps.filter(s=>s.done).length;
 const en=PikaLang.english,tr=(a,b)=>en?b:a;
 const make=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls;if(text)node.textContent=text;return node};
 const heading=(label,key)=>{const e=make('div','part');e.innerHTML=icon(key,17);e.append(make('b','',label));return e};
 const chips=make('div','whenChips');
 function shortcut(act,ic,text,label,active=false){
  const s=make('button','whenTag');s.type='button';s.dataset.act=act;s.title=label;
  s.setAttribute('aria-label',label+' '+text);
  s.innerHTML=icon(ic,15);s.append(document.createTextNode(text));chips.append(s);
  if(active)s.classList.add('cycleOn')
 }
 const isDay=Domain.myDay(t);
 shortcut('day','sun',isDay?tr('我的一天','My Day'):tr('加入今天','Add today'),isDay?tr('移出我的一天','Remove from My Day'):tr('加入我的一天','Add to My Day'),isDay);
 const remind=t.reminder?((t.reminderDate&&t.reminderDate!==when()?readable(t.reminderDate)+' ':'')+t.reminder):tr('提醒','Remind');
 shortcut('reminder','bell',remind,tr('提醒我','Remind me'));
 shortcut('due','cal',t.due?(en?'Due '+readable(t.due):readable(t.due)+'截止'):tr('截止日','Due date'),tr('截止日期','Due date'));
 const next=t.next&&findDeep(t.next)?.t;
 const allowRepeat=!next&&!t.done;
 if(allowRepeat)shortcut('repeat','repeat',t.repeat?(repeatOptions[t.repeat]||tr('自定义重复','Custom')):tr('重复','Repeat'),tr('重复频率','Repeat frequency'),!!t.repeat);
 const head=make('div','detailHeading');head.append(title);
 first.classList.add('subtasks');
 const st=heading(tr('步骤','Steps'),'step');
 if(summary){st.append(summary);summary.lastElementChild.textContent=count+' / '+t.steps.length}
 first.prepend(st);
 const more=make('details','block planInfo'),toggle=make('summary','');
 toggle.append(heading(tr('更多安排','More options'),'cal'),make('span','planCaption',tr('计划日期、重复、委派','Schedule & more')));
 toggle.insertAdjacentHTML('beforeend',icon('down',15));more.append(toggle);
 if(!allowRepeat)schedule.querySelector('[data-act=repeat]').remove();
 more.append(day.querySelector('button'),...Array.from(schedule.children),agent.querySelector('button'));
 if(detailTaskId!==t.id){arrangementsOpen=false;detailTaskId=t.id}
 more.open=arrangementsOpen;
 more.ontoggle=()=>{if(more.isConnected)arrangementsOpen=more.open};
 const topCard=make('div','block identityA');topCard.append(head,chips);
 if(next){
  const stamp=readable(next.due||next.scheduled);
  const link=make('button','cycleNext');link.type='button';link.onclick=()=>openTask(next.id);
  link.append(make('span','',tr('下一次','Next occurrence')+(stamp?' · '+stamp:'')),make('b','',tr('查看 ›','View ›')));
  topCard.append(link)
 }
 const page=make('div','detailPage');
 page.append(topCard,first,note,files,...legacy,more);
 root.replaceChildren(page)
}
function relativeReminder(t,minutes){
 if(!t||![1,20,30].includes(minutes))return;
 const at=new Date(Date.now()+minutes*60000);
 const date=localDate(at),time=pad(at.getHours())+':'+pad(at.getMinutes());
 const fields={reminderDate:date,reminder:time};
 const label=(date===when()?'':readable(date)+' ')+time;
 commit('edit',{id:t.id,fields,...(typeof PikaAndroid!=='undefined'?{offset:at.getSeconds()*1000+at.getMilliseconds()}:{})},
  PikaLang.english?'Reminder set for '+label:'已设为 '+label+' 提醒')
}
function reminderChoices(t){
 const en=PikaLang.english;
 const choices=[20,30];
 if(typeof PikaAndroid!=='undefined')choices.push(1);
 return '<div class="optheading">'+(en?'Remind me':'提醒我')+'</div>'+
  choices.map(n=>opt('relative-reminder','bell',en?'In '+n+(n===1?' minute':' minutes'):n+' 分钟后',String(n))).join('')+
  opt('time','clock',PikaLang.text('设置日期和时间…'))+(t.reminder?opt('no-time','close',PikaLang.text('移除提醒')):'')
}

function details(reset=false){
 const box=$('#details'),node=findDeep(sel),t=node?.t,scroll=reset?0:detailScroll();
 $('#shell').classList.toggle('with-detail',!!(t||panel));
 if(panel==='ideas'){
  let a=data.tasks.filter(x=>!x.done&&!Domain.myDay(x)).sort((x,y)=>Number(!!y.star)-Number(!!x.star)||(x.due||'z').localeCompare(y.due||'z')).slice(0,12);
  box.innerHTML=PikaLang.html`<div class="dtop">${icon('bulb')}<span class="panel-title grow">建议</span>${btn('close','close',PikaLang.text('关闭建议'))}</div><div class="scroll-detail"><p class="panelcopy">从重要、即将到期和未完成的任务中，挑几件加入今天。</p><div class="block">${a.map(x=>`<div class="suggest" data-key="${x.id}"><button class="grow" data-act="open" data-id="${x.id}">${esc(x.title)}<div class="sub">${esc(PikaLang.list(list(x.list)))} ${x.due?' · '+readable(x.due):''}</div></button>${btn('suggest','plus',PikaLang.text('加入我的一天'),x.id)}</div>`).join('')||PikaLang.text('<p class="suggest">暂时没有其他待办</p>')}</div></div>`;
 }else if(t){
 const n=t.steps.filter(x=>x.done).length,istoday=Domain.myDay(t),p=node.p;
 box.innerHTML=PikaLang.html`<div class="dtop">${p?btn('open','left',PikaLang.text('返回上级任务'),p.id):''}<button class="list-title flex grow" data-act="${p?'open':'move'}" data-id="${p?p.id:''}">${icon(p?'step':list(t.list)?.ico,17)}<span class="truncate">${esc(p?p.title:PikaLang.list(list(t.list)))}</span></button>${btn('close','close',PikaLang.text('关闭详情'),'',18)}</div>
 <div class="scroll-detail">
 <div class="block">
 <div class="titleline" data-key="${t.id}">${check(t)}<textarea rows="1" maxlength="4096" id="title" data-edit="title" data-id="${t.id}" aria-label="任务标题" class="${t.done?'done-title':''}">${esc(t.title)}</textarea>${star(t)}</div>
 ${t.steps.length?`<div class="stepsummary"><div class="progress"><div style="width:${n/t.steps.length*100}%"></div></div><span>${n}/${t.steps.length}</span></div>`:''}
 ${t.steps.map(s=>PikaLang.html`<div data-key="${s.id}" class="step ${s.done?'done':''}">${StepOrder.handle(s.id)}${check(s,true)}<input class="grow" maxlength="4096" data-edit="title" data-id="${s.id}" aria-label="步骤名称" value="${esc(s.title)}" title="${esc(s.title)}">${s.steps?.length?'<span class="sub">'+s.steps.length+'</span>':''}${btn('open','right',PikaLang.text('查看步骤详情'),s.id,16)}${btn('remove-step','close',PikaLang.text('移除步骤'),s.id,15)}</div>`).join('')}
 <form class="step addstep" id="new-step"><span class="add-step-ico">${icon('plus',18)}</span><input class="grow" id="step-input" maxlength="4096" placeholder="添加步骤" aria-label="添加步骤" autocomplete="off"></form>
 </div>
 <div class="block">${field('day','sun',istoday?PikaLang.text('已添加到“我的一天”'):PikaLang.text('添加到“我的一天”'),istoday?PikaLang.text('移除'):'',istoday?'accent':'')}</div>
 <div class="block">${field('reminder','bell',PikaLang.text('提醒我'),t.reminder?((t.reminderDate?readable(t.reminderDate)+' ':'')+t.reminder):'',t.reminder?'accent':'')}${field('due','cal',PikaLang.text('截止日期'),t.due?readable(t.due):PikaLang.text('添加日期'),t.due?'accent':'')}${field('repeat','repeat',PikaLang.text('重复'),t.repeat?(repeatOptions[t.repeat]||PikaLang.text('自定义规则')):'',t.repeat?'accent':'')}${field('scheduled','clock',PikaLang.text('计划日期'),readable(t.scheduled),t.scheduled?'accent':'')}</div>
 <div class="block agent">${field('agent','sparkle',t.agent?PikaLang.text('已标记给 Agent'):PikaLang.text('交给 Agent'),t.agent?PikaLang.text('取消标记'):PikaLang.text('待委派'))}</div>
 <div class="block note"><div class="label">${icon('note',16)}备注<button id="edit-small" type="button" hidden>编辑</button><button id="expand-note" data-act="expand-note" type="button" aria-haspopup="dialog">⤢ 放大</button></div><article id="compact-preview" aria-label="备注预览" hidden></article><textarea placeholder="添加备注" id="notes" data-edit="notes" data-id="${t.id}" aria-label="备注" maxlength="1048576"></textarea></div>
 <div id="managed-files" class="block"><div class="label">附件<button type="button">＋ 添加文件</button></div><div class="managed-items"></div><input type="file" hidden></div>
 ${t.attachments?.length?PikaLang.html`<div class="block note"><div class="label">附件引用</div><div style="overflow-wrap:anywhere">${t.attachments.map(esc).join('<br>')}</div></div>`:''}
 </div><div class="foot">${btn('close','panel',PikaLang.text('收起详情'),'',17)}<span class="grow">${t.done&&t.completed?PikaLang.text('完成于 ')+readable(t.completed):t.created?PikaLang.text('创建于 ')+readable(t.created):''}</span>${btn('remove','trash',PikaLang.text('删除任务'),t.id,18,'danger')}</div>`;
 NoteReader.mount($('#notes'),t.notes);fillDetail(t);PikaFiles.mount(t.id);resizeTitle()
 }else{box.innerHTML=''}
 if($('.scroll-detail'))$('.scroll-detail').scrollTop=scroll
}
function resizeTitle(){const el=$('#title');if(el){el.style.height='auto';el.style.height=Math.min(150,el.scrollHeight+1)+'px'}}
function paint(reset=false){
 nav();header();tasks(reset);composer();details(reset);
}
function navigate(id){
 query='';view=id;sel=null;panel='';limit=70;draft='';
 $('#shell').classList.remove('show-side');paint(true);
}
function openTask(id){
 sel=id;panel='';$('#shell').classList.remove('show-side');header();tasks();details(true)
}
let cachedTree=null,cacheIndex;
function toast(s,offer=false){
 const el=$('#toast');el.hidden=false;el.innerHTML=`<span>${esc(s)}</span>${offer?PikaLang.text('<button data-act="undo">撤销</button>'):''}`;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,offer?6500:3500)
}

function ceramic(rate=48000,kind="full"){


 const final=kind==='full',n=Math.ceil(rate*(final?.54:.125));
 const buf=new Float32Array(n);
 const tau=Math.PI*2;
 let energy=0,peak=0;
 for(let k=0;k<n;k++){
  const t=k/rate;
  const hit=(freq,decay,attack=.0018,s=0)=>Math.sin(tau*freq*t+s*(1-Math.exp(-t*82)))*env(t,attack,decay);
  let y=0;
   // One soft ceramic contact. No delayed second strike.
   y=.43*hit(720,final?.102:.021,.003)+.17*hit(1437,.029,.003)+.13*air*env(t,.001,.008);
   if(final)y+=.48*hit(480,.085,.004)+.16*hit(960,.13,.012)+.04*hit(2164,.047,.007);
  y*=Math.min(1,(n-k)/(.015*rate));buf[k]=y;energy+=y*y;peak=Math.max(peak,Math.abs(y))
 }
 const gain=Math.min((final?.17:.097)/peak,Math.sqrt((final?.00035:.000061)*rate/energy));
 for(let k=0;k<n;k++)buf[k]*=gain;
 return buf
}

let audioBus=null,completionVoice=null;
function savedLevel(){
 try{const v=localStorage.getItem('pika.completion.level');if(v!==null&&Number.isFinite(+v))return Math.max(0,Math.min(1,+v))}catch{}
 return .54
}
function sound(level=savedLevel(),preview=false,kind="full"){
 if((!preview&&data.sound===false)||!(level>0))return;
 try{
  const a=audioBus??=new AudioContext();
  if(a.state==='suspended')a.resume().catch(()=>{});
  if(completionVoice)completionVoice.gain.setTargetAtTime(0,a.currentTime,.005);
  const v=completionVoice=a.createGain();v.gain.value=level;v.connect(a.destination);
  const samples=ceramic(a.sampleRate,kind),b=a.createBuffer(1,samples.length,a.sampleRate);
  b.copyToChannel(samples,0);const source=a.createBufferSource();source.buffer=b;source.connect(v);
  source.onended=()=>{v.disconnect();if(completionVoice===v)completionVoice=null};source.start()
 }catch{}
}
function completionSettings(){
 const en=PikaLang.english,level=Math.round(100*savedLevel());
 modal(en?'Completion sound':'完成音效','<div class="soundPanel"><label><input type="checkbox" name="enabled" '+(data.sound===false?'':'checked')+'>'+(en?'Play a sound on completion':'完成任务时播放声音')+'</label><label>'+(en?'Volume':'音量')+'<input type="range" name="volume" min="0" max="100" value="'+level+'"><output>'+level+'%</output></label><button type="button" class="secondary" id="sampleSound">'+(en?'Listen':'试听')+'</button></div>',en?'Save':'保存',f=>{
  const value=Number(f.get('volume'))/100;
  if(prefs({sound:f.has('enabled')}))try{localStorage.setItem('pika.completion.level',String(value))}catch{toast(en?'Volume not saved':'音量未保存')}
 });
 const form=$('#prompt'),slider=form.elements.volume;
 slider.oninput=()=>form.querySelector('output').textContent=slider.value+'%';
 $('#sampleSound').onclick=()=>sound(Number(slider.value)/100,true)
}
function captureCompletion(id){
 const row=Array.from(document.querySelectorAll('#tasks .task')).find(n=>n.dataset.key===id);
 if(!row||row.classList.contains('isdone')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const group=row.parentElement,idx=[...group.children].indexOf(row),bounds=row.getBoundingClientRect(),area=$('#tasks').getBoundingClientRect();
 if(bounds.bottom<area.top||bounds.top>area.bottom)return;
 return {idx,height:bounds.height,view,scroll:$('#tasks').scrollTop}
}
function showCompletion(before,title){
 if(!before||before.view!==view)return;
 const sc=$('#tasks'),group=sc.querySelector('.rows');
 if(!group)return;
 const el=document.createElement('div');el.className='pikaSuccess';el.setAttribute('role','status');
 el.innerHTML='<span class="rulebar"></span><div class="medal"><svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="18" stroke="#ebd5ac" stroke-width="1.6" pathLength="1"/><path d="M11 20L18 27L30 14" stroke="#ffe6b4" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></svg><div><small></small><b></b></div></div><span class="rulebar"></span>';
 el.querySelector('small').textContent=PikaLang.english?'COMPLETED':'已完成';
 el.querySelector('b').textContent=title;
 el.style.height=before.height+'px';el.style.flex='none';
 group.insertBefore(el,group.children[before.idx]||null);
 sc.scrollTop=before.scroll;
 const gap=parseFloat(getComputedStyle(group).rowGap)||0;
 const leave=el.animate([{opacity:1,height:before.height+'px',marginBottom:'0px'},{opacity:0,height:'0px',marginBottom:-gap+'px'}],{delay:870,duration:264,easing:'cubic-bezier(.43,0,.2,1)',fill:'forwards'});
 leave.onfinish=leave.oncancel=()=>el.remove()
}

function commit(op,args={},message='',refresh=true){
 try{
  let result;
  if(live){
   const r=host.command({op,args,revision:data.revision});
   if(!r.ok){
    if(r.conflict){
     data=host.snapshot();undo=null;
     if(!findDeep(sel))sel=null;
     paint();
     if(op==='edit'&&args.fields&&(args.fields.notes!==undefined||args.fields.title!==undefined)){
      const key=args.fields.notes!==undefined?'notes':'title',draftText=args.fields[key];
      const current=findDeep(args.id)?.t;
      modal(PikaLang.text('检测到其他修改'),PikaLang.text('<p>应用已重新读取任务，尚未提交下方草稿。')+(current?PikaLang.text('请核对最新内容，确认是否使用草稿。'):PikaLang.text('原任务已移除，请先复制草稿。'))+'</p>'+(current?PikaLang.text('<p>当前内容</p><textarea rows="3" readonly>')+esc(current[key])+'</textarea>':'')+PikaLang.text('<p>本次草稿</p><textarea rows="4" name="draft">')+esc(draftText)+'</textarea>',current?PikaLang.text('使用草稿'):PikaLang.text('关闭'),f=>{if(current)update(args.id,{[key]:f.get('draft')},PikaLang.text('已保存草稿'))});return null
     }
    }
    throw Error(r.error)
   }
   data=r.data;result=r.result;undo=r.canUndo;globalThis.PikaSync?.edited()
  }
  if(!findDeep(sel))sel=null;if(!list(view)&&!smart.some(x=>x[0]===view))view='all';
  if(refresh){
   const pending=op==='add'&&args.parent===sel?'':$('#step-input')?.value;
   paint();
   if(pending&&$('#step-input'))$('#step-input').value=pending
  }else{setTimeout(()=>{if(!document.activeElement?.matches('#query,#quick')&&!TaskMenu.open()){nav();header();tasks()}},180)}
  if(!message)$('#toast').hidden=true;
  if(message)toast(message+(result.next?PikaLang.text('，已安排下次'):''),op!=='prefs'&&!!undo);
  return result
 }catch(err){toast(PikaLang.text(err.message)||PikaLang.text('操作失败'));return null}
}
const update=(id,fields,msg,refresh)=>commit('edit',{id,fields},msg,refresh);
const prefs=o=>commit('prefs',{...o,view:view==='overdue'?'planned':view});
const opt=(act,ic,name,id='',on=false,more='')=>`<button type="button" class="opt ${on?'selected':''}" data-act="${act}" data-id="${esc(id)}">${more||icon(ic,17)}<span class="grow truncate">${esc(name)}</span>${on?icon('tick',16):''}</button>`;
function hideFloat(){$('#float').hidden=true}
function pop(b,body){
 const f=$('#float'),r=b.getBoundingClientRect();f.innerHTML=body;f.hidden=false;
 f.style.left=Math.max(8,Math.min(innerWidth-f.offsetWidth-8,r.right-f.offsetWidth))+'px';
 f.style.top=Math.max(8,Math.min(innerHeight-8-f.offsetHeight,(r.bottom+f.offsetHeight+6<innerHeight?r.bottom+5:r.top-f.offsetHeight-5)))+'px';
 f.querySelector('button')?.focus({preventScroll:true})
}
function modal(title,body,label,fn,danger=false){
 hideFloat();const q=$('#modal');
 q.innerHTML=PikaLang.html`<form id="prompt"><h2>${esc(title)}</h2>${body}<div class="actions"><button type="button" data-act="cancel" class="secondary">取消</button><button type="submit" class="primary ${danger?'red':''}">${esc(label)}</button></div></form>`;
 $('#prompt').onsubmit=e=>{e.preventDefault();const form=new FormData(e.currentTarget);q.close();fn(form)};
 q.showModal();q.querySelector('input:not([type=date]),textarea')?.focus()
}
function dateMenu(b,kind){
 let current=selected()?.[kind];
 pop(b,PikaLang.text('<div class="optheading">选择日期</div>')+[0,1,7].map((n,i)=>opt('date-'+kind,'cal',[PikaLang.text('今天'),PikaLang.text('明天'),PikaLang.text('一周后')][i],when(n),current===when(n))).join('')+opt('pick-'+kind,'cal',PikaLang.text('选择其他日期…'))+(current?opt('date-'+kind,'close',PikaLang.text('移除日期'),''):''))
}
function setDate(kind,v){
 update(sel,{[kind]:v})
}
function toggleDone(t){
 const now=!t.done;
 const parent=findDeep(t.id)?.p;
 const before=now&&!parent?captureCompletion(t.id):null;
 const prior=parent?.steps.filter(x=>x.done).length||0;
 if(commit('complete',{id:t.id,done:now},now?PikaLang.text('任务已完成'):PikaLang.text('任务已重新打开'))&&now){
  if(parent){
   const steps=findDeep(parent.id)?.t.steps||[],last=steps.length>0&&steps.every(s=>s.done);
   sound(savedLevel(),false,last?'full':'step');
   const row=Array.from(document.querySelectorAll('#details .step')).find(e=>e.dataset.key===t.id);
   if(!row)return;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const bar=document.querySelector('#details .stepsummary .progress div');
    if(bar&&steps.length)bar.animate([{width:100*prior/steps.length+'%'},{width:100*(prior+1)/steps.length+'%'}],{duration:300,easing:'ease-out'});
    if(last){
     const badge=document.createElement('div');badge.className='pikaSuccess';
     badge.setAttribute('role','status');badge.style.cssText='position:absolute;inset:0;z-index:2;gap:12px;font-weight:600';
     badge.textContent='✓  '+steps.length+'/'+steps.length+'   '+(PikaLang.english?'All steps complete':'全部步骤完成');
     row.style.position='relative';row.append(badge);
     const a=badge.animate([{opacity:1},{opacity:0}],{delay:880,duration:180,fill:'forwards'});
     a.onfinish=a.oncancel=()=>badge.remove()
    }
   }
   if(!t.repeat){if(undo)toast("",true);else document.querySelector("#toast").hidden=true}
   return
  }
  sound();showCompletion(before,t.title);
  if(before&&document.querySelector(".pikaSuccess")&&!t.repeat){if(undo)toast("",true);else document.querySelector("#toast").hidden=true}
 }
}
function newDialog(id){
 const l=list(id);
 modal(l?PikaLang.text('重命名清单'):PikaLang.text('新建清单'),PikaLang.html`<input name="name" placeholder="清单名称" maxlength="100" value="${esc(l?.name||'')}" required autofocus autocomplete="off">`,l?PikaLang.text('保存'):PikaLang.text('创建'),fd=>{
  const r=commit(l?'renameList':'newList',{name:fd.get('name'),id},l?PikaLang.text('已重命名'):PikaLang.text('已创建清单'));
  if(r){collapsed=false;navigate(r.id);$('.navitem.sel')?.scrollIntoView({block:'nearest'});$('#quick')?.focus()}
 })
}
function act(b){
 let {act:a,id}=b.dataset;const t=selected(),x=findDeep(id)?.t;
 const f=$('#float');
 if(!f.contains(b)||b.classList.contains('opt'))hideFloat();
 if(a.startsWith('date-')){hideFloat();setDate(a.slice(5),id);return}
 if(a.startsWith('pick-')){
  const k=a.slice(5);
  modal(PikaLang.text('选择日期'),`<input type="date" name="d" required value="${esc(t[k]||when())}">`,PikaLang.text('确定'),fd=>setDate(k,fd.get('d')));return
 }
 const prefsOpts=()=>opt('profile','text',PikaLang.text('更换头像'))+opt('mode',data.mode==='light'?'moon':'sun',data.mode==='light'?PikaLang.text('切换深色模式'):PikaLang.text('切换浅色模式'))+opt('sound','bell',PikaLang.english?'Completion sound':'完成音效')+opt('theme','photo',PikaLang.text('更换背景'))+opt('help','box',PikaLang.text('使用说明'));
 switch(a){
  case 'menu':$('#shell').classList.add('show-side');PikaLook.showAvatar();return;
  case 'scrim':if($('#shell').classList.contains('show-side'))$('#shell').classList.remove('show-side');else openTask(null);return;
  case 'expand-note':NoteReader.open(t);return;
  case 'close':openTask(null);return;
  case 'cancel':$('#modal').close();return;
  case 'nav':navigate(id);return;
  case 'open':openTask(sel===id&&b.classList.contains('taskbtn')?null:id);return;
  case 'check':case 'step-check':if(x)toggleDone(x);break;
  case 'star':if(x)update(id,{star:!x.star});break;
  case 'day':update(sel,{day:Domain.myDay(t)?'':when()},Domain.myDay(t)?PikaLang.text('已从今天移除'):PikaLang.text('已加入我的一天'));break;
  case 'agent':update(sel,{agent:!t.agent},t.agent?PikaLang.text('已取消委派标记'):PikaLang.text('已加入委派清单，不会自动执行'));break;
  case 'suggest':update(id,{day:when()},PikaLang.text('已加入我的一天'));break;
  case 'ideas':panel=panel?'':'ideas';sel=null;header();tasks();details(true);return;
  case 'load':limit+=70;tasks();return;
  case 'group':collapsed=!collapsed;nav();return;
  case 'clear':query='';paint(true);$('#query').focus();return;
  case 'collapse':if(!query&&visible().some(t=>!t.done)){prefs({showDone:!data.showDone})}else{const r=b.nextElementSibling;r.hidden=!r.hidden;b.setAttribute('aria-expanded',!r.hidden);b.querySelector('svg').outerHTML=icon(r.hidden?'right':'down',14);if(r.nextElementSibling)r.nextElementSibling.hidden=r.hidden}return;
  case 'new':newDialog();return;case 'rename':newDialog(view);return;
  case 'remove-list':modal(PikaLang.text('移除空清单？'),PikaLang.text('<p>仅可移除没有任务的清单。</p>'),PikaLang.text('移除'),()=>commit('removeList',{id:view},PikaLang.text('已移除清单')),true);return;
  case 'due':case 'scheduled':dateMenu(b,a);return;
  case 'sort':pop(b,PikaLang.text('<div class="optheading">排序方式</div>')+Object.entries(orderOptions).map(([k,n])=>opt('set-sort','sort',n,k,(data.sorts[view==='overdue'?'planned':view]||(view==='planned'?'due':'manual'))===k)).join(''));return;
  case 'set-sort':prefs({sort:id});break;
  case 'more':pop(b,opt('theme','photo',PikaLang.text('更换背景'))+opt('sort','sort',PikaLang.text('排序方式'))+(active()&&!query?opt('rename','text',PikaLang.text('重命名清单'))+(!data.tasks.some(t=>t.list===view)?opt('remove-list','trash',PikaLang.text('移除空清单')):''):'')+opt('mode',data.mode==='light'?'moon':'sun',data.mode==='light'?PikaLang.text('深色模式'):PikaLang.text('浅色模式'))+opt('help','box',PikaLang.text('使用说明')));return;
  case 'legal':hideFloat();PikaExtra('legal').then(()=>PikaLegal.show()).catch(()=>toast(PikaLang.text('加载失败')));return;
  case 'sync-settings':hideFloat();PikaSync.settings();return;
  case 'settings':pop(b,'<div class="optheading">Pika To-Do</div>'+opt('sync-settings','settings',PikaLang.text('同步设置'))+prefsOpts()+opt('permissions','bell',PikaLang.text('通知与精确提醒权限'))+opt('backup','folder',PikaLang.text('导出加密备份'))+opt('agent-info','sparkle',PikaLang.text('Agent 接入说明'))+opt('legal','box',PikaLang.text('许可与声明')));return;
  case 'mode':prefs({mode:data.mode==='dark'?'light':'dark'});break;
  case 'sound':completionSettings();break;
  case 'profile':PikaLook.open(true);return;
  case 'theme':PikaLook.open(false);return;
case 'help':modal('Pika To-Do',PikaLang.text('<p>Android 0.3.16 · 本机优先，可选自托管加密同步。</p><p>点圆圈完成，点星标设为重要。长按任务变蓝后上下拖动可排序，原地松手打开快捷菜单，长按清单调整顺序。灯泡列出建议。</p><p>在任务详情里添加步骤、设置提醒或放大备注。支持 Markdown 和数学公式。头像和背景可选本机图片。</p><p>允许通知和精确提醒后可在后台提醒。强行停止后需重新打开。导出备份需设置密码，请妥善保管。</p>'),PikaLang.text('知道了'),()=>{});return;
case 'backup':host.backup();return;
  case 'permissions':PikaAndroid.permissions();return;
  case 'list-up':case 'list-down':shiftMobile(id,a==='list-up',true);return;
case 'agent-info':modal(PikaLang.text('交给 Agent'),PikaLang.text('<p>委派标记只整理任务，不会自动执行。可在同步设置中配对电脑。CLI 和 MCP 在 Windows 端运行。</p>'),PikaLang.text('知道了'),()=>{});return;
  case 'repeat':pop(b,'<div class="optheading">'+(t.repeat==='custom'?PikaLang.text('当前为导入的自定义周期'):PikaLang.text('重复频率'))+'</div>'+Object.entries(repeatOptions).map(([k,n])=>opt('set-repeat','repeat',n,k,(t.repeat||'none')===k)).join(''));return;
  case 'set-repeat':{
   if(!t||t.done||(t.next&&findDeep(t.next)))break;
   const fields={repeat:id==='none'?'':id};
   if(id==='daily'&&!t.due&&!t.scheduled&&!t.day&&!t.notToday)fields.scheduled=when();
   update(sel,fields);break
  }
  case 'move':pop(b,PikaLang.text('<div class="optheading">移到清单</div>')+data.lists.map(l=>opt('to-list',l.ico,PikaLang.list(l),l.id,l.id===t.list)).join(''));return;
  case 'to-list':update(sel,{list:id},PikaLang.text('已移动任务'));break;
  case 'reminder':pop(b,reminderChoices(t));return;
  case 'relative-reminder':relativeReminder(t,Number(id));break;
  case 'time':modal(PikaLang.text('设置提醒'),PikaLang.html`<p>请允许通知及精确闹钟。</p><input type="date" name="date" value="${esc(t.reminderDate||t.due||when())}" required><input type="time" name="time" value="${esc(t.reminder||'09:00')}" required>`,PikaLang.text('保存'),fd=>{const d=fd.get('date'),h=fd.get('time');if(+new Date(d+'T'+h)<=Date.now()){toast(PikaLang.text('请选择未来时间'));return}update(t.id,{reminderDate:d,reminder:h})});return;
  case 'no-time':update(sel,{reminder:'',reminderDate:''});break;
  case 'remove-step':case 'remove':TaskMenu.confirmDelete(id);return;
  case 'undo':if(undo){commit('undo');$('#toast').hidden=true}break
 }
 hideFloat()
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');
 if(b){act(b);return}
 if(!$('#float').contains(e.target))hideFloat();
 if(e.target.closest('.add'))$('#quick')?.focus()
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='query'){
  query=el.value.trim();sel=null;panel='';limit=70;
  $('.search kbd').hidden=!!query;$('.search .i').hidden=!query;
  header();tasks(true);details();composer()
 }
 if(el.id==='quick'){draft=el.value;$('.add [type=submit]').hidden=!draft.trim()}
 if(el.id==='title')resizeTitle()
});
function flushEdit(el){
 if(el?.dataset?.edit){
  const k=el.dataset.edit,t=findDeep(el.dataset.id)?.t;if(!t)return;
  const value=k==='notes'?el.value:el.value.trim();
  if(k==='title'&&!value){el.value=t.title;return}
  if(value!==t[k])update(t.id,{[k]:value},'',false)
 }
}
document.addEventListener('change',e=>flushEdit(e.target));
let delayedEdit=0,composition=false;
function idleSave(e){
 clearTimeout(delayedEdit);
 const el=e.target;
 if(!el.matches?.('[data-edit],#note-editor')||composition||e.isComposing)return;
 delayedEdit=setTimeout(()=>{
  if(!el.isConnected||composition||el!==document.activeElement)return;
  if(el.id==='note-editor'){NoteReader.saveIdle();return}
  if(el.dataset.edit==='title'&&!el.value.trim())return;
  flushEdit(el)
 },900)
}
document.addEventListener('compositionstart',()=>{composition=true;clearTimeout(delayedEdit)});
document.addEventListener('compositionend',e=>{composition=false;idleSave(e)});
document.addEventListener('input',idleSave);
document.addEventListener('submit',e=>{
 e.preventDefault();const el=e.target;
 if(el.id==='new-task'){
  const title=$('#quick').value.trim();if(!title)return;
  const fields={...(view==='day'?{day:when()}:{}),star:view==='important',due:(view==='planned'?when():''),agent:view==='agent'};
  const r=commit('add',{title,list:active()?.id||data.lists[0]?.id,fields},PikaLang.text('已添加任务'));
  if(r){draft='';composer();$('#quick')?.focus();$('#tasks').scrollTop=0}
 }else if(el.id==='new-step'){
  const title=$('#step-input').value.trim();if(!title)return;
  if(commit('add',{title,parent:sel}))$('#step-input')?.focus()
 }
});
document.addEventListener('keydown',e=>{
 if(globalThis.PikaResolution?.busy()||document.querySelector('#sync-view')?.open||document.querySelector('#file-reader')?.open||e.isComposing||PikaLook.isOpen()||$('#note-reader').open||$('#modal').open)return;
 if(e.key==='Escape'){
  if(!$('#float').hidden){hideFloat();return}
  if($('#shell').classList.contains('show-side'))$('#shell').classList.remove('show-side');
  else if(sel||panel)openTask(null);else if(query){query='';paint(true)}else document.activeElement.blur();
  return
 }
 if(e.key==='Enter'&&e.target.dataset.edit==='title'){e.preventDefault();e.target.blur();return}
 if(e.ctrlKey||e.metaKey){
  if(['k','f'].includes(e.key.toLowerCase())){e.preventDefault();if(innerWidth<=720)$('#shell').classList.add('show-side');$('#query').focus();$('#query').select()}
  if(e.key.toLowerCase()==='n'){e.preventDefault();if(query||view==='done')navigate('day');$('#quick')?.focus()}
  if(e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea')&&undo){e.preventDefault();commit('undo');$('#toast').hidden=true}
 }
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#float')&&!e.target.closest('[data-act]'))hideFloat()});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')&&e.clientX&&!(e.offsetX>=0&&e.offsetY>=0&&e.offsetX<e.target.clientWidth&&e.offsetY<e.target.clientHeight))e.target.close()});
let beforeDay=when(),lastWidth=innerWidth;
window.addEventListener('resize',()=>{hideFloat();resizeTitle();if(!$('#note-reader').open&&innerWidth<=1020&&lastWidth>1020)openTask(null);lastWidth=innerWidth});
new ResizeObserver(PikaLook.drawWall).observe($('#main'));
function refresh(){
 if(dragging||TaskOrder.busy()||StepOrder.busy()||globalThis.PikaResolution?.busy())return;
 if(document.hidden||TaskMenu.open()||PikaLook.isOpen()||$('#note-reader').open||$('#modal').open||!$('#float').hidden||document.activeElement?.matches('input,textarea')||$('#step-input')?.value)return;
 if(live&&host.revision()!==data.revision){data=host.snapshot();globalThis.PikaSync?.edited();undo=null;if(!findDeep(sel))sel=null;if(!active()&&!smart.some(v=>v[0]===view))view='day';paint()}
 if(beforeDay!==when()){beforeDay=when();paint()}
}
if(live){
 data=host.snapshot();sel=null;
 let queue=[];
 const bar=document.createElement('div');
 bar.className='reminder-switch';bar.hidden=true;
 document.body.append(bar);
 function showReminder(){
   if(!NoteReader.finish())return;
   flushEdit(document.activeElement);
   data=host.snapshot();
   while(queue.length&&!findDeep(queue[0]))queue.shift();
   if(!queue.length){bar.hidden=true;toast(PikaLang.text('提醒对应的任务已删除'));return}
   const id=queue.shift();
   const saved=draft;
   navigate(findDeep(id).t.list);openTask(id);
   if(saved){draft=saved;composer()}
   document.querySelector('.taskbtn[data-id="'+id+'"]')?.scrollIntoView({block:'nearest'});
   bar.hidden=!queue.length;
   bar.replaceChildren();
   if(queue.length){
     const next=document.createElement('button'),close=document.createElement('button');
     next.textContent=PikaLang.text('下一条提醒（剩余 ')+queue.length+PikaLang.text('）');next.onclick=showReminder;
     close.textContent=PikaLang.text('关闭');close.onclick=()=>{queue=[];bar.hidden=true};
     bar.append(next,close);
   }
 }
 host.onFocusTask(value=>{queue=[...new Set([...[value].flat(),...queue])];showReminder()})
}

paint();window.PikaAndroid?.listReady?.();setInterval(refresh,live?2200:30000);window.addEventListener('focus',refresh);
window.addEventListener('beforeunload',e=>{if(!NoteReader.finish())e.returnValue=false;else flushEdit(document.activeElement)});

let dragging=null,marked=null;
const manualOrder=()=> (data.sorts[view==='overdue'?'planned':view]||(view==='planned'?'due':'manual'))==='manual';
function clearMark(){
 marked?.classList.remove('drag-over','insert-before','insert-after');marked=null
}
function endDrag(){dragging?.row?.classList.remove('order-mouse');dragging=null;clearMark()}
function destination(e){
 if(!dragging)return;
 const node=e.target.closest('.task,.navitem');
 if(!node){
  if(!dragging.isList&&e.target.closest('#tasks'))return TaskOrder.position(dragging.row,e.clientX,e.clientY);
  return
 }
 const {id,isList}=dragging;
 if(!isList&&node.matches('.navitem'))return {node,move:true};
 const target=isList?node.dataset.id:node.dataset.key;
 if(!target||target===id||(isList&&!node.draggable))return;
 const box=node.getBoundingClientRect();
 return {node,target,side:e.clientY<box.top+box.height/2?'before':'after'}
}
document.addEventListener('dragstart',e=>{
 const el=e.target.closest('.task,.navitem[draggable=true]');if(!el)return;
 const id=el.dataset.key||el.dataset.id;
 if(TaskOrder.busy()){e.preventDefault();return}
 dragging={id,row:el,isList:el.matches('.navitem')};
 if(!dragging.isList)el.classList.add('order-mouse');
 e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',id)
});
document.addEventListener('dragover',e=>{
 const dest=destination(e);clearMark();if(!dest)return;
 e.preventDefault();
 if(!dest.move&&!dragging.isList&&TaskOrder.reason(dragging.id,dest.target))return;
 marked=dest.node;marked.classList.add(dest.move?'drag-over':'insert-'+dest.side)
});
document.addEventListener('dragleave',e=>{
 if(marked?.contains(e.target)&&!marked.contains(e.relatedTarget))clearMark()
});
document.addEventListener('dragend',endDrag);
document.addEventListener('drop',e=>{
 if(!dragging)return;
 e.preventDefault();
 const {id,isList}=dragging,dest=destination(e);endDrag();
 if(!dest)return;
 if(!dest.move){
   if(isList)commit('reorderList',{id,[dest.side]:dest.target},PikaLang.text('已调整顺序'));
   else TaskOrder.place(id,dest.target,dest.side)
 }else{
   const x=dest.node.dataset.id;if(list(x))update(id,{list:x},PikaLang.text('已移动到清单'));
   else if(x==='important')update(id,{star:true},PikaLang.text('已标记重要'));
   else if(x==='agent')update(id,{agent:true},PikaLang.text('已加入委派清单'));
   else if(x==='day')update(id,{day:when()},PikaLang.text('已加入我的一天'))
 }
});
