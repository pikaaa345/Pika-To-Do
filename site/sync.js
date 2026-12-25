;(()=>{
 // A purely illustrative local story. The only inputs are these bilingual examples.
 const el=document.querySelector('#journey'), q=s=>el.querySelector(s);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const captions=[
  ['写下任务','Write a task','你在电脑上写下「给妈妈买花」，想让手机也能提醒你。','You type “Buy Mom flowers” on your computer and want the reminder on your phone.'],
  ['先锁好，再发送','Lock before sending','电脑把发出去的那份变成密文。解锁的钥匙留在设备上。','Your computer turns the outgoing copy into unreadable text. The key stays on your devices.'],
  ['服务器没有钥匙','The server has no key','服务器能保存、转交这串密文，却不知道你要买什么。','Your server stores and passes on the encrypted copy. It cannot tell what you plan to buy.'],
  ['手机解锁','Unlock on your phone','配对手机用自己的钥匙还原任务。两端都能读，中间的服务器不能。','Your paired phone reads the task using its key. Both devices can read it. The server still cannot.']
 ];
 const stops=[0,2800,6550,10900,15500], points=[1300,4700,7850,15500];
 const chapters=[...el.querySelectorAll('[data-chapter]')], places=[...el.querySelectorAll('.station')];
 const pc=q('.laptop .sample'),phone=q('.handset .sample'),server=q('.relay .sample');
 const pcStatus=q('.laptop .v-status'), phoneStatus=q('.handset .v-status'),serverStatus=q('.relay .v-status');
 const play=q('.run-story'),peek=q('#peek'),compare=q('#compare'),story=q('#story');
 const cipher='7bQ3…xF9k',duration=stops.at(-1);
 let t=reduced.matches?duration:0, intent=!reduced.matches, visible=false;
 let frame=0,prev=0,current=-1,wasRunning=false;
 const tx=(a,b)=>document.documentElement.lang==='en'?b:a;
 const clamp=v=>Math.min(1,Math.max(0,v));
 const blend=v=>clamp(v)**2*(3-2*clamp(v));
 const from=(a,b)=>clamp((t-a)/(b-a));
 const svg=name=>'<svg aria-hidden="true"><use href="#v'+name+'"/></svg>';
 const title=()=>tx('给妈妈买花','Buy Mom flowers');
 function card(node,kind,text){
  if(node.dataset.stage===kind && node.dataset.value===text)return;
  node.dataset.stage=kind;node.dataset.value=text;
  node.classList.toggle('encrypted',kind==='lock');
  node.classList.toggle('waiting',kind==='waiting');
  node.innerHTML=(kind==='waiting'?'':svg(kind==='lock'?'Lock':'Bouquet'))+'<b></b>';
  node.lastElementChild.textContent=text;
 }
 function label(node,iconName,value){
  if(node.dataset.value===value)return;
  node.dataset.value=value;node.innerHTML=svg(iconName);node.append(document.createTextNode(value));
 }
 function accessible(btn,text){btn.title=text;btn.setAttribute('aria-label',text)}
 function scrambled(plain,amount){
  const split=Math.round(clamp(amount)*plain.length);
  return plain.slice(0,plain.length-split)+cipher.slice(0,Math.round(amount*cipher.length));
 }
 function draw(force=false){
  let k=stops.findLastIndex(s=>t>=s);if(k>3)k=3;
  if(k!==current||force){
   current=k;el.dataset.step=k;
   const [a,b,c,d]=captions[k];
   q('#sync-index').textContent='0'+(k+1)+' / 04';
   q('#sync-action').textContent=tx(a,b);q('#sync-narration').textContent=tx(c,d);
   accessible(q('.replay'),tx('从头重播','Replay from the start'));
   chapters.forEach((e,i)=>{if(k===i)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current')});
   places.forEach((s,j)=>s.style.setProperty('--active',Number(j===Math.max(0,k-1)||t===duration)));
  }
  const s=from(2900,3650),r=from(11250,12050),received=t>=10650,delivered=t>=12050;
  if(t<2900||t>=6500)card(pc,'plain',title());
  else if(s<1)card(pc,'lock',scrambled(title(),s));
  else card(pc,'lock',cipher);
  label(pcStatus,'Key',t<2900||t>=6500?tx('有钥匙 · 能读懂','Has a key · Readable'):tx('加密副本 · 钥匙留在本机','Copy locked · Key stays here'));
  if(t>=6160)card(server,'lock',cipher);
  else card(server,'waiting',tx('等待接收','Waiting'));
  label(serverStatus,'Lock',t>=6160?tx('没有钥匙 · 只有密文','No key · Encrypted'):tx('没有解密钥匙','No decryption key'));
  if(!received)card(phone,'waiting',tx('等待同步','Waiting for sync'));
  else if(!delivered)card(phone,'lock',scrambled(title(),1-r));
  else card(phone,'plain',title());
  label(phoneStatus,'Key',delivered?tx('有钥匙 · 能读懂','Has a key · Readable'):received?tx('正在解密','Unlocking'):tx('已配对 · 有钥匙','Paired · Has a key'));
  let x=50*blend(from(4170,6380))+50*blend(from(8560,10980));
  const size=blend(from(3550,3940))*(1-blend(from(10950,11400)));
  el.style.setProperty('--x',x+'%');el.style.setProperty('--size',String(size));
  el.style.setProperty('--pulse',String(size*(.25+.18*Math.cos(t/312))));
  // Only the locked copy travels. The device keys remain at opposite ends.
  for(let i=0;i<2;i++){
   const icon=places[i*2].querySelector('.held-key');
   const amount=i===0?from(2790,3750):from(11020,12150);
   icon.style.transform='scale('+(1+Math.sin(Math.PI*amount)*.23)+') rotate('+(Math.sin(Math.PI*amount)*-38)+'deg)';
  }
  chapters.forEach((b,i)=>b.style.setProperty('--progress',100*from(stops[i],stops[i+1])+'%'));
 }
 function update(){
  cancelAnimationFrame(frame);frame=0;prev=0;
  const run=visible&&!document.hidden&&compare.hidden&&intent&&t<duration;
  el.dataset.state=run?'playing':t===duration?'finished':'paused';
  accessible(play,run?tx('暂停演示','Pause demo'):t===duration?tx('重新播放','Replay demo'):tx('播放演示','Play demo'));
  if(run)frame=requestAnimationFrame(tick);
 }
 function tick(now){
  if(prev)t=Math.min(duration,t+Math.min(150,now-prev));prev=now;
  if(t>=duration){intent=false;draw(true);update();return}
  draw();frame=requestAnimationFrame(tick);
 }
 function restart(){t=0;intent=true;draw(true);update()}
 play.addEventListener('click',()=>{if(t>=duration)return restart();intent=!intent;update()});
 q('.replay').addEventListener('click',restart);
 chapters.forEach((btn,i)=>btn.addEventListener('click',()=>{
  intent=false;t=points[i];draw(true);update();
 }));
 function peekLabel(){
  peek.querySelectorAll('span').forEach(s=>{
   s.textContent=s.classList.contains('zh')?(compare.hidden?'看看服务器收到什么':'返回演示'):(compare.hidden?'See what the server gets':'Back to demo');
  });
 }
 function seeServer(on){
  if(on){wasRunning=intent;intent=false}else intent=wasRunning&&!reduced.matches;
  story.hidden=on;compare.hidden=!on;peek.setAttribute('aria-expanded',String(on));peekLabel();update();
 }
 peek.addEventListener('click',()=>seeServer(compare.hidden));
 el.addEventListener('keydown',e=>{if(e.key==='Escape'&&!compare.hidden){seeServer(false);peek.focus()}});
 reduced.addEventListener('change',()=>{if(reduced.matches){t=duration;intent=false;draw(true);update()}});
 new MutationObserver(()=>{draw(true);update();peekLabel()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 new IntersectionObserver(([entry])=>{
   const next=entry.isIntersecting&&entry.intersectionRatio>=.46;
   if(next!==visible){visible=next;update()}
 },{threshold:[0,.46,.65]}).observe(el);
 document.addEventListener('visibilitychange',update);
 draw(true);update();
})();
