const palettes=[
 ['#d9e8ff','#f1f7ff','#fff3dc','#a5c1e0','#819fca','#5c83b5','#346092','#254975','#102e54','#122541','#d8e7f7','#6b9fc5','#ffdfac'],
 ['#eadfff','#fff0f3','#ffd39e','#cbb0c7','#b398bb','#976fa2','#72538a','#4c406e','#35325a','#211f41','#f9c3ae','#9883ad','#ffce80'],
 ['#d3efef','#eefaf5','#fff5ce','#9ac8c2','#78b1ac','#51958f','#327978','#23565c','#184451','#0b323d','#cde8db','#509aa2','#ffe6a5']
];
function vista(cnv,idx,small=false){
 const c=cnv.getContext('2d'),p=palettes[idx],W=cnv.clientWidth,H=cnv.clientHeight;
 if(!W||!H)return;
 const scale=small?2:Math.min(devicePixelRatio||1,2);
 cnv.width=Math.round(W*scale);cnv.height=Math.round(H*scale);
 c.scale(scale,scale);
 let seed=9843+idx*405;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const grad=(x1,y1,x2,y2,...colors)=>{const g=c.createLinearGradient(x1,y1,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const fill=(s,x=0,y=0,w=W,h=H)=>{c.fillStyle=s;c.fillRect(x,y,w,h)};
 const glow=(x,y,rad,cl)=>{const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,cl);g.addColorStop(1,cl.slice(0,7)+'00');fill(g)};
 const narrow=W<760&&!small;
 const lake=H*(small?.73:narrow?.855:.822),center=W*(small?.53:.436);
 fill(grad(0,0,0,lake,p[0],p[1],p[2]));
 fill(grad(0,0,W,0,'#ffffffbb','#ffffff50',p[0]+'25'));
 if(!small){
  glow(.22*W,.33*H,.63*W,'#ffffffd9');
  glow(.88*W,.3*H,.42*W,p[3]+'55');
  let yoff=0;
  for(let i=0;i<36;i++){
   const x=r()*W, y=H*(.04+r()*.66),w=(.05+r()*.21)*W;
   c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w*.5,y-H*.004,x+w*.1,y-H*.021,x+w*.28,y-H*.015);c.quadraticCurveTo(x+w*.46,y-H*.007,x+w,y-H*.012);c.quadraticCurveTo(x+.14*w,y+.006*H,x-w,y);
   c.fillStyle=grad(x,y-H*.017,x,y+9,'#ffffff06','#ffffff86');c.fill()
  }
 }
 glow(center,lake-.04*H,.33*W,p[12]+'85');
 const shape=(a,color)=>{c.fillStyle=color;c.beginPath();c.moveTo(...a[0]);for(let i=1;i<a.length;i++)c.lineTo(...a[i]);c.closePath();c.fill()};
 function mid(points,amount){
  const result=[];
  function part(a,b,k){
   if(b[0]-a[0]<(small?1.6:2)){result.push(a);return}
   const m=[(a[0]+b[0])/2,(a[1]+b[1])/2+(r()-.5)*k];
   part(a,m,k*.59);part(m,b,k*.59)
  }
  for(let i=1;i<points.length;i++)part(points[i-1],points[i],amount);
  return result.concat([points.at(-1)])
 }
 function tree(x,y,h,color){
  const width=h*(.07+.075*r()),top=y-h;
  let a=[[x,top]],b=[];
  for(let i=1;i<=14;i++){
   const t=i/14,k=width*t**.8;
   for(const side of [-1,1]){
    const dir=side===-1?a:b;
    dir.push([x+side*k*(.64+r()*.6),top+h*(t*.88+.015)],[x+side*k*(.21+.22*r()),top+h*t*.84])
   }
  }
  shape([...a,...b.reverse()],color);fill(color,x-.012*h,y-.21*h,.024*h,.24*h)
 }
 let ridgeSet=[
 [[0,.545],[.062,.594],[.125,.57],[.191,.677],[.252,.626],[.311,.698],[.349,.676],[.41,.741],[.448,.719],[.506,.663],[.606,.614],[.642,.584],[.731,.63],[.873,.525],[.93,.538],[1,.39]],
 [[0,.59],[.072,.657],[.133,.623],[.2,.688],[.245,.687],[.335,.753],[.377,.727],[.46,.762],[.54,.715],[.6,.749],[.74,.615],[.85,.635],[.958,.53],[1,.515]],
 [[0,.63],[.07,.675],[.13,.718],[.207,.71],[.294,.758],[.394,.786],[.495,.751],[.636,.695],[.79,.7],[.86,.59],[1,.563]],
 [[0,.671],[.094,.734],[.177,.765],[.26,.77],[.37,.814],[.445,.813],[.569,.772],[.72,.751],[.883,.678],[1,.643]],
 [[0,.748],[.12,.785],[.191,.802],[.319,.842],[.409,.86],[.511,.835],[.64,.798],[.778,.762],[.9,.746],[1,.666]]
 ];
 const map=([x,y])=>[x*W, lake+(y-.822)*H*(small?1.45:narrow?.62:.82)];
 c.save();c.beginPath();c.rect(0,0,W,lake+1);c.clip();
 ridgeSet.forEach((l,i)=>{
  let ridge=mid(l.map(map),H*[.04,.03,.023,.018,.012][i]);
  c.globalAlpha=[.48,.51,.62,.72,.8][i];
  shape([...ridge,[W,H],[0,H]],grad(0,H*(.46+i*.05),0,lake,p[i+3],p[i+3]+'95'));
  if(i<2){
   c.globalAlpha=.22;
   for(let j=4;j<ridge.length-16;j+=Math.ceil(3+4*r())){
    let x=ridge[j][0],y=ridge[j][1],length=H*r()*.07;
    if(y<H*.61&&ridge[j+4][1]>y)shape([ridge[j],ridge[j+3],[x+length*.88,y+length],[x+length*.3,y+length*.27]],'#ffffff')
   }
  }
  if(i>=3&&!small){c.globalAlpha=.41;for(const [x,y]of ridge)if(r()>.16)tree(x,y+1,H*(.002+.012*r())*(i-2),p[i+3])}
 });
 c.restore();
 fill(grad(0,lake,0,H,p[10],p[11]),0,lake,W,H-lake);
 c.save();c.beginPath();c.rect(0,lake,W,H);c.clip();
 glow(center,lake,.27*W,p[2]+'f0');
 for(let i=0;i<(small?60:1550);i++){
  const y=r(),x=r()*W;
  fill(Math.abs(x-center)<W*.085*r()?'#ffffff8a':r()>.55?'#ffffff43':p[6]+'21',x,lake+y*y*(H-lake),W*(.002+r()*.033),r()*.95+.28)
 }
 c.restore();
 for(let i=0;i<3;i++){
  let sets=[[[0,.732],[.07,.781],[.183,.839],[.268,.87],[.32,.878],[.39,1.07],[.54,1.05],[.65,.898],[.795,.852],[.956,.788],[1,.752]],
   [[0,.809],[.08,.842],[.13,.866],[.19,.916],[.236,.933],[.362,1.08],[.605,1.09],[.732,.967],[.806,.939],[.916,.875],[1,.82]],
   [[0,.91],[.062,.946],[.156,1.003],[.24,1.05],[.695,1.08],[.879,.986],[1,.926]]];
  let coast=mid(sets[i].map(v=>v[1]>.96?[v[0]*W,v[1]*H]:map(v)),H*.009);
  const col=p[7+i];c.globalAlpha=[.72,.86,.99][i];
  shape([...coast,[W,H],[0,H]],col);
  for(const [x,y] of coast)if(y<H*1.06){
   const edge=Math.pow(Math.max(0,1-Math.min(x,W-x)/(.33*W)),1.6);
   if(r()>.08)tree(x,y+1,H*((.005+r()*.031)+edge*(.026+i*.027)*(.3+r())),col)
  }
  c.globalAlpha=1
 }
 if(small)return;
 for(let j=0;j<20;j++){
  let x=r()**1.6*.13;tree(W*(j%2?x:1-x),H*1.04,H*(.13+r()*.18)*(1-x*3),p[9])
 }
 if(!narrow){
  const boat=center-W*.01,by=lake+(H-lake)*.44,bw=W*.013;
  shape([[boat-bw,by],[boat+bw,by],[boat+bw*.62,by+3],[boat-bw*.53,by+3]],p[7]);
  shape([[boat-1,by-bw*1.7],[boat-1,by-1],[boat-bw*.85,by-1]],'#fffefa');
  shape([[boat+1,by-bw*1.45],[boat+1,by-1],[boat+bw*.65,by-1]],p[2]);
  for(let i=0;i<10;i++)fill('#ffffff85',boat-bw*r(),by+5+r()*bw*1.32,bw*r(),.9)
 }
 const noise=document.createElement('canvas');noise.width=noise.height=158;
 let k=noise.getContext('2d'),img=k.createImageData(158,158);
 for(let i=0;i<img.data.length;i+=4){let v=r()*255;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=5}
 k.putImageData(img,0,0);fill(c.createPattern(noise,'repeat'));
}
