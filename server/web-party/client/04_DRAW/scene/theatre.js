const DrawStage=(()=>{
const {min,max,sin,cos,abs,exp,PI,pow,round}=Math,T=PI*2;
const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x)),out=x=>1-(1-sat(x))**3;
let seed=72719;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const dust=Array.from({length:200},()=>[random(),random(),random(),random()]);
const travel=t=>{const u=sat((t-.625)/4.375);return 36*(1-(1-u)**3*(1+3*u))};
const gold='#ffda87',white='#fffcde',dark='#020516';
function create(art,canvas){
 const cache=new Map();
 function surface(item){
  if(!item)return art.back;
  if(cache.has(item.id))return cache.get(item.id);
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  const cv=canvas(528,800),c=cv.getContext('2d');c.drawImage(art.face,0,0);
  const s=art['titles-'+(item.sheet?'b':'a')],n=item.pos;
  const g=c.createRadialGradient(264,400,56,264,400,248);
  g.addColorStop(0,item.color+'ac');g.addColorStop(.58,item.color+'4e');g.addColorStop(1,item.color+'00');
  c.fillStyle=g;c.fillRect(12,135,504,530);
  const sz=s.width/4;
  c.shadowColor='#030412';c.shadowBlur=22;c.shadowOffsetY=12;
  c.drawImage(s,(n%4)*sz+1,Math.floor(n/4)*sz+1,sz-2,sz-2,85,221,358,358);
  cache.set(item.id,cv);return cv
 }
 function paint(c,w,h,state){
  const {mode,slot,item,still=false}=state,home=mode==='home',show=mode==='reveal',done=mode==='final'||mode==='event';
  const clock=still?0:state.clock,portrait=h>w*1.03;
  const t=still?(show?3:home?0:6.7):state.t;
  const factor=min(w/760,h/900),W=w/factor,H=h/factor;
  const pick=home?0:show||done?1:ease((t-4.9)/.75);
  const flip=show?ease((t-.38)/.88):0,front=flip>.5;
  const pulse=still?0:show?exp(-abs(t-1.25)*8):home||done?0:exp(-abs(t-5)*7);
  const hue=front?item.color:done?'#dca2ff':'#58adff';
  const zoom=min(portrait?1.31:1.04,H/(portrait?1250:920));
  const cy=H*(portrait?.38:.378),base=H*(portrait?.639:.704);
  function at(x,y,f,a=1,angle=0,k=1){if(a<=0||k<=0)return;c.save();c.translate(x,y);c.globalAlpha*=sat(a);if(angle)c.rotate(angle);if(k!==1)c.scale(k,k);f();c.restore()}
  function colors(g,list){list.forEach((v,j)=>g.addColorStop(j/(list.length-1),v));return g}
  function grad(x,y,u,v,list){return colors(c.createLinearGradient(x,y,u,v),list)}
  function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
  function line(x,y,u,v,col,d=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=d;c.stroke()}
  function poly(ps,col){c.beginPath();for(const p of ps)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
  function ring(x,y,r,col,d=1,a=0,b=T){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=d;c.stroke()}
  function glow(x,y,r,col,p=1,k=1){at(x,y,()=>{c.scale(1,k);rect(-r,-r,r*2,r*2,colors(c.createRadialGradient(0,0,0,0,0,r),[col+'c9',col+'45',col+'00']))},p)}
  function diamond(x,y,r,col){poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],col)}
  function star(x,y,r,col=gold){
   if(r<.1)return;glow(x,y,r*1.6,col,.55);poly([[x-r,y],[x-r*.1,y-r*.09],[x,y-r],[x+r*.1,y-r*.09],[x+r,y],[x+r*.1,y+r*.09],[x,y+r],[x-r*.1,y+r*.09]],white)
  }
  function text(v,x,y,size,col,limit=W*.92,face='Oswald'){
   c.font='700 '+size+'px '+face;c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(v,x,y,limit)
  }
  function spark(dt,x,y,n){
   if(still||dt<0||dt>2)return;
   at(x,y,()=>{c.globalCompositeOperation='lighter';
    for(const [a,b,v,j] of dust.slice(0,n)){
     const r=(110+490*b)*out(dt/1.76),p=a*T;
     const u=cos(p)*r,l=sin(p)*r*.69+88*dt*dt;
     line(u,l,u+cos(p)*(2+32*exp(-4*dt)),l+sin(p)*(2+22*exp(-4*dt)),v>.35?gold:hue,j*2.7+.3)
    }
   },1-ease(dt/1.8))
  }
  c.save();c.scale(factor,factor);c.translate(W/2,0);
  rect(-W/2,0,W,H,dark);
  at(0,0,()=>{const bw=max(W,H*1.12);c.drawImage(art.stage,-bw/2,0,bw,H)},.83);
  rect(-W/2,0,W,H,grad(0,0,0,H,['#02051b88','#03143728','#02061ac2','#020621d9','#06113577']));
  const rays=home?.45:pick*.83+pulse*.29+.2;
  for(const d of [-1,1]){
   const x=d*min(W*.355,H*.54),y=H*.77;
   for(let j=0;j<2;j++){
    const dx=d*(j?106:-100)+96*sin(clock*.9+2*j),u=j?92:161;
    const col=j?gold:hue;
    at(0,0,()=>poly([[x-12,0],[x+12,0],[dx+u,y],[dx-u,y]],grad(0,0,0,y,[col+'73',col+'26',col+'00'])),rays*.76);
    glow(x,4,125,col,.59,.22)
   }
  }
  glow(0,cy,620*zoom,hue,.44,.74);
  for(const [a,b,v,j] of dust){
   const x=(a-.5)*W+sin(clock*.55+j*31)*17,y=((b+1-(clock*(9+14*j)/H)%1)%1)*H*.88;
   const r=.55+j*1.77;c.globalAlpha=(.36+.32*sin(a*354+clock*(.8+v)))*min(1,y/58);
   rect(x,y,r,r,v>.43?gold:'#b4e1ff')
  }c.globalAlpha=1;
  // Положение камеры вдоль оси Z и высота над центром карусели.
  const orbit=mode==='spin'&&!still?ease(t/.97)*(1-ease((t-3.54)/1.46)):0;
  const yaw=home?.032*sin(clock*.7):show||done||still?0:travel(t)*T/18;
  const van=1200+orbit*540,scale0=1-orbit*.33,eye=176*orbit+46;
  const float=still?0:sin(clock*1.72)*4;
  function plaque(cx,cz,angle,dy,alpha,sz,main,isFront){
   const d=van-cz,d0=van*scale0/d;
   const px=cx*d0,py=dy*d0-eye*(1-d0);
   const proj=x=>{const q=van*scale0/(d+x*sin(angle)*sz);return [(cx+x*cos(angle)*sz)*q,dy*q-eye*(1-q),sz*q]};
   const [x0,y0,u0]=proj(-132),[x1,y1,u1]=proj(132);
   if(max(x0,x1)<-W/(zoom*2)-30||min(x0,x1)>W/(zoom*2)+30||alpha<.004)return;
   const tex=surface(isFront?item:null);
   at(0,0,()=>{
    const depth=max(1,abs(sin(angle))*8*d0),edge=x0<x1?x1:x0;
    const u=x0<x1?u1:u0,v=x0<x1?y1:y0;
    if(abs(x1-x0)<3){rect(px-3,py-186*u,6,372*u,gold);return}
    const outline=[[x0,y0-188*u0],[x1,y1-188*u1],[x1,y1+188*u1],[x0,y0+188*u0]];
    const count=Math.ceil(1+min(28,abs(u0-u1)*120));
    rect(edge-1,v-185*u,depth+1,370*u,grad(edge,0,edge+depth,0,['#f9d27f','#785129','#f9d383']));
    for(let k=0;k<count;k++){
     const [a,b,l]=proj((k/count-.5)*264),[m,z,r]=proj(((k+1)/count-.5)*264);
     const width=abs(m-a);if(width<.01)continue;
     const hh=(l+r)*200;
     c.drawImage(tex,(x1<x0?count-1-k:k)*tex.width/count,0,tex.width/count,tex.height,min(m,a),(b+z-hh)/2,width+(count>1?.62:0),hh)
    }
    const shade=sat((1-d0)*.91+abs(sin(angle))*.24);
    if(!main&&shade>.01)poly(outline,'rgba(1,4,24,'+shade+')');
    if(main){
     const u=abs(x1-x0)/264;
     if(!isFront){
      const pop=home?0:show?1:ease((t-5.17)/.45),breakUp=show?out(t/.31):0;
      if(pop>0&&breakUp<1){
       const r=83*(1+.69*(1-pop)+.14*breakUp);
       at(px,py,()=>{c.scale(u,d0*sz);glow(0,0,r*1.76,'#fa3a1c',.53);c.drawImage(art.seal,-r,-r,2*r,2*r)},pop*(1-breakUp),-.36*(1-pop));
      }
     }
     if(u>.25){
      star(x0+10*u,y0-189*u0,10+10*max(0,sin(clock*2.32)));
      star(x1-11*u,y1+181*u1,12+9*max(0,cos(clock*1.81)))
     }
    }
   },alpha)
  }
  at(0,cy,()=>{
   const r=234;
   // Встречное движение двух ободов из латуни.
   at(0,0,()=>{
    for(let j=0;j<3;j++){
     ring(0,0,r+8*j,j===1?'#ffe29485':'#e4ad6355',j===1?2:1);
     for(let k=0;k<6;k++){
      const a=T*k/6+clock*(j===1?.147:-.11);
      ring(0,0,r+8*j,gold,2.1,a,a+.18+j*.04);diamond((r+8*j)*cos(a),(r+8*j)*sin(a),4,gold)
     }
    }
    for(let j=0;j<144;j++){
     const a=T*j/144+clock*.065,r2=r+(j%6===0?19:7);
     line(r*cos(a),r*sin(a),r2*cos(a),r2*sin(a),j%6?'#96c9ff60':gold,1.3);
    }
    for(let j=0;j<36;j++){
     const a=T*j/36+clock*.035;poly([[136*cos(a-.027),136*sin(a-.027)],[221*cos(a),221*sin(a)],[136*cos(a+.027),136*sin(a+.027)]],'#fcd17740')
    }
   },.38+pick*.59,0,1-orbit*.42);
   glow(0,226,391,hue,.63,.079);
   glow(0,222,266,gold,.52,.021);
   if(done){
    glow(0,0,225,hue,.55);
    const r=141,a=art[mode==='event'?'titles-b':'titles-a'],n=mode==='event'?14:13;
    c.drawImage(a,n%4*a.width/4,Math.floor(n/4)*a.height/4,a.width/4,a.height/4,-r,-r,2*r,2*r);
    return
   }
   if(orbit>0){
    at(0,51,()=>{
     c.globalCompositeOperation='lighter';c.scale(1,.213);
     for(let j=0;j<17;j++){
      const r=519+j*5.2,a=yaw*(j%2?1.18:.85)+j*.944;
      ring(0,0,r,j%3===0?'#ffc664ae':'#80bdffaf',j%3===0?2.45:1.9,a,a+1.6);
     }
    },orbit*.85);
    glow(0,-31,394,'#056bff',orbit,.44);
   }
   const cards=[];
   for(let j=0;j<18;j++){
    const a=j*T/18+yaw;
    const frontmost=j===0&&abs(sin(a))<.17&&cos(a)>.97&&orbit<.04;
    const x=837*sin(a),z=837*(cos(a)-1);
    const exit=j===0?0:pick;
    const drop=exit*exit*(360+120*cos(j*13));
    const dy=float+drop+109*orbit-137*orbit*cos(a+PI)+5*sin(j*5.31)*orbit;
    const size=1-(j===0?0:exit*.3);
    cards.push({x:x*(1+exit*.51),z,a:a+(frontmost?PI*flip:0)+exit*1.2,dy:dy-(flip>0?43*sin(PI*flip):0),op:(1-exit)*(.68+.32*cos(a)),size,main:frontmost})
   }
   cards.sort((a,b)=>a.z-b.z);
   for(const v of cards){
    if(v.main){
     glow(0,0,363,hue,.47);
     for(const d of [-1,1]){
      glow(d*148,0,46,gold,.5,4.3);
      if(pick>.75)for(let k=0;k<4;k++){
       const q=out((pick-.75)*4);
       const x=156*d,r=(122-k*23)*d*q,b=k*21-25;
       poly([[x,b],[x+r,b-37],[x+r-d*16,b-16],[x,b+7]],grad(x,0,x+r,0,['#965124','#ffe7a4','#fffef6']))
      }
     }
    }
    plaque(v.x,v.z,v.a,v.dy,v.op,v.size*(v.main?1+pulse*.074:1),v.main,front&&v.main)
   }
   if(orbit>0){
    at(0,210,()=>{
     c.globalCompositeOperation='lighter';
     for(let j=0;j<32;j++){
      const [m,n,q]=dust[j],x=((yaw*.56+n)%1-.5)*1198;
      const y=95*m-274*(x/563)**2-48;
      line(x,y,x-30-112*q,y+67*x/485,grad(x,y,x-120,y,['#ffce78','#ffae3d00']),.72+q*2);
      star(x,y,1+6*q);
     }
    },orbit*.83);
    glow(0,142,412,'#4797ff',orbit*.6,.22);
   }
   if(mode==='spin'&&!still){
    const clack=exp(-12*(travel(t)%1)),q=1-pick;
    at(0,-242+orbit*133+clack*11,()=>{poly([[-21,-15],[0,17],[21,-15],[0,-9]],gold);star(0,11,clack*11)},q);
    spark(t-5,0,0,180);spark(t-5.625,0,0,87)
   }
   if(show&&!still){
    if(t<1.6)at(0,0,()=>{for(const [a,b,v,j] of dust.slice(0,65)){
     const angle=a*T,r=(53+390*t)*(b+.42),x=r*cos(angle),y=r*sin(angle)+211*t*t;
     at(x,y,()=>poly([[-6,-8],[9,-4],[4,7],[-5,3]],v>.47?'#c62219':'#f09e36'),1-ease(t/1.33),a*21+t*11,j+.19)
    }});
    spark(t-1.25,0,0,200);spark(t-2.5,0,90,54)
   }
   glow(0,0,652,'#ffdea2',pulse*.77,.18);
   glow(0,0,370,'#fff0ce',pulse*.78)
  },1,0,zoom);
  const top=H*(portrait?.126:.073);
  at(0,top,()=>{
   glow(0,0,234,dark,orbit,.44);
   const label=mode==='event'?'ПОСЛЕ ТРЕТЬЕГО ИСПЫТАНИЯ':mode==='final'?'ШЕСТЬ ИСПЫТАНИЙ ПОЗАДИ':'РАУНД    0'+slot+'    /    06';
   text(label,0,-8,portrait?25:21,gold,432,'Manrope');
   for(let k=1;k<=6;k++){
    const x=(k-3.5)*29;
    diamond(x,23,k===slot?7:4,k<=slot?gold:'#798aa9');if(k===slot)diamond(x,23,3,'#451e0a')
   }
  });
  const title=home?'Жеребьёвка':mode==='event'?'Переломный момент':mode==='final'?'Большой финал':show?item.name:pick>.5?'Выбор сделан':'Жеребьёвка';
  const line2=state.brief?item.brief:home?'18 испытаний. В игру войдут шесть.':mode==='event'?'В игре здесь откроется глобальное событие.':mode==='final'?'Все участники выходят в финал.':show?item.line:pick>.5&&state.manual?'Одно касание — и тайна раскрыта.':'';
  const opacity=show?ease((t-1.13)/.37):mode==='spin'?1-ease((t-4.45)/.44)+ease((t-5.17)/.39):1;
  at(0,base+22*(1-sat(opacity)),()=>{
   const fs=portrait?82:78;
   text(title.toUpperCase(),0,-6,fs,grad(0,-40,0,36,['#fffef3','#fff1ce','#ffdc90','#dd963d']),W*.9);
   for(const d of [-1,1])line(8*d,51,193*d,51,grad(0,0,193*d,0,[gold,'#f7b34000']),1.3);
   diamond(0,51,5,gold);
   const lineSize=portrait?32:state.brief?24:26;
   c.font='700 '+lineSize+'px Manrope';
   const measure=v=>c.measureText(v).width;
   const lines=[line2];
   if(measure(line2)>W*.89){
    const words=line2.split(' ');let pos=1,best=Infinity;
    for(let j=1;j<words.length;j++){
     const a=words.slice(0,j).join(' '),b=words.slice(j).join(' '),q=abs(measure(a)-measure(b));
     if(q<best){best=q;pos=j}
    }
    lines.splice(0,1,words.slice(0,pos).join(' '),words.slice(pos).join(' '))
   }
   at(0,state.brief&&!portrait?84:94,()=>lines.forEach((v,j)=>text(v,0,j*(portrait?41:32),lineSize,'#f8f6ff',W*.9,'Manrope')),show?ease((t-1.46)/.34):1)
  },opacity);
  c.restore()
 }
 return {paint};
}
return {travel,create}
})();
if(typeof module!=='undefined')module.exports=DrawStage;
