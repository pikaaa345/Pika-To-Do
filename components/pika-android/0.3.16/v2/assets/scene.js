/* Pika To-Do  Copyright (C) 2026 Pika To-Do contributors
SPDX-License-Identifier: LicenseRef-PerryLink-GPLNC-1.0
PerryLink edition, revised 2026-12-21, version 1.0 only.
https://github.com/PerryLink/gplnc/blob/main/LICENSE
See LICENSE and NOTICE. No rights granted to Anthropic, PBC or other Excluded Parties. NO WARRANTY. */
// Original landscape drawn locally. The same seed keeps the horizon stable on resize.
const themes = {
  lake: {name:PikaLang.text('湖畔晨光'),sky:['#22588a','#609acb','#bfdbe7','#ffddaf'],sun:'#fff2c7',peaks:['#859bac','#5c88a7','#396985','#24556e','#153e56','#0c3044'],water:['#90bbcc','#3b7898','#164561'],tint:'#2668af'},
  evening: {name:PikaLang.text('暮色山谷'),sky:['#463d73','#9e7597','#f39c87','#ffdaad'],sun:'#fff3bb',peaks:['#af8291','#986e8e','#775379','#554268','#392f56','#251f42'],water:['#e5a298','#93678a','#413c69'],tint:'#805494'},
  pine: {name:PikaLang.text('松林薄雾'),sky:['#13565b','#4a918c','#b1d5c5','#f8eab4'],sun:'#fff8d8',peaks:['#90ada1','#67958b','#497f78','#2b6561','#1b4c49','#0c3436'],water:['#a0ccc1','#438780','#144846'],tint:'#14756c'},
  blue: {name:PikaLang.text('静谧蓝'),sky:['#255996','#3b79bc','#6096ce','#99b6da'],tint:'#276ab8'}
};
function landscape(key,elem=document.querySelector('#scene')) {
 const t=themes[key] || themes.lake;
 const W=elem.clientWidth,H=elem.clientHeight;
 if(!W||!H) return;
 const d=Math.min(devicePixelRatio || 1,1.8);
 if(elem.dataset.render===[W,H,key,d].join('/'))return;
 elem.dataset.render=[W,H,key,d].join('/');
 elem.width=Math.round(W*d);elem.height=Math.round(H*d);
 const c=elem.getContext('2d',{alpha:false});c.scale(d,d);
 let seed=10771;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function gradient(top,bottom,colors){let g=c.createLinearGradient(0,top,0,bottom);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
 const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const poly=(points,color)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill()};
 const glow=(x,y,rad,clr)=>{const g=c.createRadialGradient(x,y,0,x,y,rad);clr.forEach((v,i)=>g.addColorStop(i/(clr.length-1),v));fill(g,x-rad,y-rad,rad*2,rad*2)};
 const circle=(x,y,r,clr)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=clr;c.fill()};
 const water=H*.766, horizon=water*.92, sunx=W*.665, sy=H*.67;
 fill(gradient(0,key==='blue'?H:horizon,t.sky),0,0,W,H);
 if(key==='blue')return;
 glow(sunx,sy,Math.min(W*.48,H*.54),['#fff6caed','#ffce8979','#f6ac7000']);
 c.save();c.globalAlpha=.22;
 for(let i=0;i<52;i++){
  let x=rand()*W,y=(.14+rand()*.52)*H,b=35+rand()*115;
  c.beginPath();c.moveTo(x-b,y);c.bezierCurveTo(x,y-1,x+b*.31,y-9-rand()*9,x+b,y-3);c.quadraticCurveTo(x+b*.6,y,x-b,y);
  c.fillStyle=gradient(y-12,y,['#ffffff06','#fff2ce99']);c.fill()
 }
 c.restore();
 circle(sunx,sy,Math.min(W,H)*.036,t.sun);
 function ridge(coords,rough){
   let r=[];
   function line(x,y,X,Y,scale){
    if(X-x<3){r.push([x,y]);return}
    let mx=(x+X)/2,my=(y+Y)/2+(rand()-.5)*scale;
    line(x,y,mx,my,scale*.58);line(mx,my,X,Y,scale*.58)
   }
   for(let i=1;i<coords.length;i++)line(coords[i-1][0]*W,coords[i-1][1]*H,coords[i][0]*W,coords[i][1]*H,rough*H);
   r.push([W,coords.at(-1)[1]*H]);return r
 }
 function pine(x,y,h,color){
  if(h<2)return;
  let w=h*(.09+rand()*.12);
  fill(color,x-.013*h,y-h,.026*h,h+1);
  let p=[[x,y-h]];
  for(let side of [1,-1]){
    let a=[];for(let i=1;i<=12;i++){
      const j=i/12,l=w*j*(.52+rand()*.63);
      a.push([x+side*l,y-h+h*j*.93],[x+side*l*.33,y-h+h*j*.89])
    }
    p.push(...(side===1?a:a.reverse()))
  }
  poly(p,color)
 }
 const ranges=[
 [[0,.49],[.12,.425],[.18,.49],[.3,.45],[.39,.545],[.48,.514],[.58,.625],[.66,.697],[.73,.626],[.8,.57],[.885,.46],[.95,.50],[1,.47]],
 [[0,.50],[.09,.575],[.18,.543],[.35,.64],[.45,.61],[.55,.665],[.655,.72],[.76,.667],[.92,.53],[1,.51]],
 [[0,.565],[.1,.59],[.21,.65],[.35,.668],[.47,.705],[.58,.717],[.68,.745],[.81,.71],[.93,.63],[1,.605]],
 [[0,.62],[.12,.68],[.21,.695],[.3,.732],[.48,.748],[.55,.769],[.79,.77],[.86,.733],[.94,.70],[1,.67]]
 ];
 ranges.forEach((r,i)=>{
  let p=ridge(r,.035-i*.006),color=t.peaks[i];
  poly([...p,[W,water],[0,water]],gradient(H*.54,water,[color,color+'a6']));
  if(i===0){
   for(let j=0;j<p.length-6;j++){
    let [x,y]=p[j],[u,v]=p[j+5];
    if(y<H*.56&&v>y){
     let h=(.57-y/H)*H*(.2+rand()*.76);
     poly([[x,y],[u,v],[x+h*.86,y+h],[x+h*.14,y+h*.45]],'#fff7e44a')
    }
   }
  }
  if(i>1) p.forEach(([x,y])=>{if(y<water-H*.015)pine(x,y+1,(water-y)*(.03+rand()*.11),color)})
 });
 fill(gradient(water,H,t.water),0,water,W,H-water);
 glow(sunx,water,W*.26,['#fff0b080','#f8b56700']);
 for(let i=0;i<1800;i++){
   let p=rand()**1.65,y=water+(H-water)*p,x=rand()*W,w=rand()*W*(.009+p*.065)+1;
   fill(rand()>.45?'#c4ecff36':'#12426721',x,y,w,.25+rand()*(p+.6))
 }
 for(let i=0;i<460;i++){
   let p=rand()**1.7,w=rand()*(5+p*25),x=sunx+(rand()+rand()-1)*(.09+.25*p)*W;
   fill(p<.55?'#ffe6ab88':'#ffd59d48',x,water+(H-water)*p,w,.4+rand())
 }
 function shore(points,color,size){
   let p=ridge(points,.009);
   poly([...p,[W,H],[0,H]],color);
   p.forEach(([x,y])=>{if(y<H+.02*H){let h=size*H*(.2+rand()*.82)*Math.max(.15,1-Math.abs(x/W-(x<W/2?0:1))*2);pine(x,y+3,h,color)}})
 }
 shore([[0,.735],[.14,.786],[.245,.814],[.33,.87],[.42,1.1],[.58,1.1],[.74,.942],[.87,.869],[1,.794]],t.peaks[4],.165);
 shore([[0,.823],[.20,.885],[.32,.953],[.5,1.1],[.65,1.1],[.82,1],[.965,.914],[1,.88]],t.peaks[5],.21);
 for(let i=0;i<7;i++){let p=rand()*.13;pine(W*(i%2?p:1-p),H*(.97+rand()*.08),H*(.18+rand()*.21),t.peaks[5])}
 const tile=document.createElement('canvas');tile.width=tile.height=128;
 const ctx=tile.getContext('2d'),im=ctx.createImageData(128,128);
 for(let i=0;i<im.data.length;i+=4){
   let v=rand()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=11
 }
 ctx.putImageData(im,0,0);fill(c.createPattern(tile,'repeat'),0,0,W,H);
}
