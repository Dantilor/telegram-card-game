const RulesStage=(()=>{
const book=typeof module==='undefined'?RulesBook:require('./rules.js');
const {PI,sin,cos,min,max,exp,abs,sqrt}=Math,T=2*PI;
const clamp=t=>max(0,min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t)),out=t=>1-(1-clamp(t))**3;
let seed=2417;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const specks=Array.from({length:185},()=>[rnd(),rnd(),rnd(),rnd()]);
const cloud=Array.from({length:2450},()=>[rnd(),rnd(),rnd(),rnd()]);
let points;
function draw(c,w,h,assets,time,players,mode='play',still=false,ambient=time){
 const {i,chapter:ch,local,left}=book.frame(time),home=mode==='home',ready=mode==='ready'||mode==='sent';
 const id=home?0:ready?4:i;
 const fixed=still||home||ready,s=fixed?4:local,clock=still?4:ambient;
 const S=min(w/760,h/900),W=w/S,H=h/S,phone=H>W*1.07;
 const accent=home||ready?'#ffcd6c':ch.color,gold='#ffd184',ice='#f8fbff';
 const alpha=a=>{c.globalAlpha*=clamp(a)};
 function at(x,y,f,a=1,angle=0,k=1){if(a<=0||k===0)return;c.save();c.translate(x,y);alpha(a);if(angle)c.rotate(angle);if(k!==1)c.scale(k,k);f();c.restore()}
 function colors(g,list){list.forEach((v,j)=>g.addColorStop(j/(list.length-1),v));return g}
 function grad(x,y,u,v,list){return colors(c.createLinearGradient(x,y,u,v),list)}
 function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
 function line(x,y,u,v,col,d=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=d;c.stroke()}
 function poly(ps,col){c.beginPath();for(const p of ps)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
 function ring(x,y,r,col,d=1,a=0,b=T){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=d;c.stroke()}
 function disc(x,y,r,col){c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=col;c.fill()}
 function glow(x,y,r,col,p=1,k=1){at(x,y,()=>{c.scale(1,k);rect(-r,-r,r*2,r*2,colors(c.createRadialGradient(0,0,0,0,0,r),[col+'c9',col+'45',col+'00']))},p)}
 function diamond(x,y,r,col){poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],col)}
 function star(x,y,r,col=gold){
  if(r<=0)return;glow(x,y,r*1.62,col,.52);poly([[x-r,y],[x-r*.11,y-r*.095],[x,y-r],[x+r*.1,y-r*.09],[x+r,y],[x+r*.1,y+r*.09],[x,y+r],[x-r*.09,y+r*.1]],'#ffffeb')
 }
 function text(v,x,y,size,col,limit=W*.93,face='Oswald',weight=700){
  c.font=weight+' '+size+'px '+face;c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(v,x,y,limit)
 }
 function sprite(name,n,rows,x,y,r){
  const a=assets[name],cw=a.width/4,rh=a.height/rows;
  c.drawImage(a,n%4*cw+.7,Math.floor(n/4)*rh+.7,cw-1.4,rh-1.4,x-r,y-r,2*r,2*r)
 }
 const metal=grad(-180,-90,210,100,['#ad6921','#ffde7f','#fffad3','#ab5d1e','#fff4ac','#dc8f36']);
 const cy=H*(phone?.359:id===4?.36:.373),size=min(W/(phone?830:885),H/(phone?1310:900),phone?1.12:1.04);
 c.save();c.scale(S,S);c.translate(W/2,0);
 rect(-W/2,0,W,H,'#010517');
 // The same deep blue proscenium as the introduction.
 at(0,0,()=>{const bw=max(W,H*1.11);c.drawImage(assets.stage,-bw/2,0,bw,H)},.72);
 rect(-W/2,0,W,H,grad(0,0,0,H,['#02051bb5','#03143741','#02061ac5','#020621ee','#06113593']));
 const swing=.038*sin(clock*.57);
 for(const dir of [-1,1]){
  const x=W*dir*.32,y=cy*1.34;
  poly([[x-25,0],[x+25,0],[W*(.14+swing),y],[W*(-.14+swing),y]],grad(0,0,0,y,['#b7dbff03','#9ac7ff12','#7caaff00']));
 }
 glow(0,cy,515*size,'#0c42ab',.55,.76);glow(0,cy,326*size,accent,.29,.86);
 for(const [a,b,v,j] of specks){
  const x=(a-.5)*W+sin(clock*.55+j*31)*17,y=((b+1-(clock*(9+14*j)/H)%1)%1)*H*.88;
  const r=.55+j*1.45;c.globalAlpha=(.28+.28*sin(a*354+clock*(.8+v)))*min(1,y/58);
  rect(x,y,r,r,v>.43?gold:'#b4e1ff')
 }c.globalAlpha=1;
 const fade=fixed?1:ease(s/.46)*ease(left/.44);
 const headerY=phone?max(122,H*.111):98;
 at(0,headerY,()=>{
  const length=home||ready?158:133;
  for(let d of [-1,1]){
   line(d*length,0,d*(length+95),0,grad(d*length,0,d*(length+95),0,[gold,'#fdb53f00']),1.2);
   diamond(d*length,0,4.2,gold)
  }
  text(home||ready?'НЕ ПО ПРАВИЛАМ':'ПРАВИЛО   0'+(i+1)+'   /   05',0,-2,phone?25:19,gold,2*length-18,'Manrope')
 },fade);
 function dial(r){
  ring(0,0,r,accent+'4f',1.25);ring(0,0,r-10,accent+'44',.8);
  for(let j=0;j<120;j++){
   const a=j*T/120+clock*.038,u=r+(j%10===0?10:4);
   line(r*cos(a),r*sin(a),u*cos(a),u*sin(a),j%10?accent+'4d':gold,1.3)
  }
  for(let j=0;j<4;j++){
   const a=j*PI*.5+clock*.125;
   ring(0,0,r+17,accent+'7b',1.6,a,a+.75);
   diamond(cos(a)*(r+17),sin(a)*(r+17),4.3,gold)
  }
 }
 function sparks(t,x,y,count=38){
  if(t<0||t>1.8)return;
  at(x,y,()=>{for(const [a,b,v,j] of specks.slice(0,count)){
   const r=(28+157*b)*(1-exp(-t*3.1)),p=a*T;
   const u=cos(p)*r,l=sin(p)*r+60*t*t;
   line(u,l,u+cos(p)*(2+13*exp(-5*t)),l+sin(p)*(2+13*exp(-5*t)),v>.5?gold:ice,j*2.7+.3)
  }},1-ease(t/1.39))
 }
 function crown(){
  const prog=ease((s-.72)/.99),y=4.8*sin(clock*1.95);
  if(s<1.78&&!fixed){
   if(!points){
    const aux=typeof document==='undefined'?new c.canvas.constructor(133,106):document.createElement('canvas');
    aux.width=133;aux.height=106;const ctx=aux.getContext('2d');
    ctx.drawImage(assets.crown,0,0,133,106);
    let raw;
    try{raw=ctx.getImageData(0,0,133,106).data}catch{raw=[]}
    points=[];for(let j=0;j<raw.length;j+=4)if(raw[j+3]>100)points.push([(j/4%133-66.5)*3.25,(Math.floor(j/4/133)-53)*3.25]);c.restore()
   }
   for(let j=0;j<cloud.length;j++){
    const [a,b,v,z]=cloud[j],target=points[j*131%points.length]||[0,0];
    const l=out((s-z*.35)/1.32),r=(1-l)*(227+470*v),theta=T*a+1.79*l;
    const px=target[0]*l+r*cos(theta),py=target[1]*l+r*sin(theta)-6;
    rect(px,py,1+2*b,1+2*b,j%3===0?ice:gold)
   }
  }
  at(0,y,()=>{c.drawImage(assets.crown,-220,-179,440,349);for(const [j,x,z] of [[0,0,-133],[1,-138,-99],[2,172,-112],[3,52,136]]){
   star(x,z,24*Math.pow(max(0,cos(clock*2.44+j*2)),8)+2)
  }},prog,0,.91+prog*.09);
  if(!fixed){sparks(s-1.55,0,5,121);glow(0,0,370,gold,exp(-abs(s-1.55)*9),.105)}
 }
 function tokens(){
  const xs=[-269,-91,91,269];
  for(let j=0;j<4;j++){
   const a=s-.625-j*.625,go=out((a+.5)/.5),x=xs[j],y=(j===0||j===3?6:-25)+5*sin(clock*2+j);
   if(go===0)continue;
   const bounce=a>0?-24*abs(sin(a*11))*exp(-5*a):0;
   at(x*go,y-325*(1-go)+bounce,()=>{
    const sample=Math.round(4*(.5-.5*cos(max(0,-a)*23.8)));
    glow(0,0,151,accent,.51);c.drawImage(assets['token'+sample],-93,-93,186,186);
    if(a>=0)star(-56,-63,19*(.48+.52*cos(5*clock+2*j)))
   },go,(1-go)*1.95+.065*sin(clock*1.59+j));
   sparks(a,x,y);
  }
  at(0,120,()=>{text('4   ·   СТАРТОВЫЙ ЗАПАС',0,0,25,'#abffe1',510,'Manrope')},ease((s-2.51)/.46))
 }
 function card(j){
  const [name,cost,tint,atlas,n]=book.cards[j];
  const a=s-.625*(j+1),p=out((a+.56)/.56);if(p===0)return;
  const x=(j-1)*231,y=(j===1?-17:10)+4*sin(clock*1.9+j);
  at(x*p,y+310*(1-p),()=>{
   glow(0,0,187,tint,.39,1.27);
   const body=(w,h,r,fill,stroke,l)=>{c.beginPath();c.roundRect(-w/2,-h/2,w,h,r);if(fill){c.fillStyle=fill;c.fill()}c.lineWidth=l;c.strokeStyle=stroke;c.stroke()};
   body(202,304,16,grad(0,-152,0,152,['#050b1e','#111631','#040615']),metal,4);
   body(187,289,11,null,tint,1.6);
   body(180,282,10,null,'#fff5df55',.8);
   for(const e of [-1,1]){
    for(const k of [-1,1]){diamond(e*78,k*126,5,metal);line(e*69,k*126,e*49,k*126,tint)}
    line(-70,e*66,70,e*66,tint+'70',.9);
   }
   glow(0,-36,113,tint,.57);
   at(0,-36,()=>{ring(0,0,74,tint+'a0');for(let z=0;z<48;z++){
    const a=z*PI/24,r=75;line(r*cos(a),r*sin(a),82*cos(a),82*sin(a),tint+'7f')
   }});
   sprite(atlas,n,4,0,-35,73);
   text(name.toUpperCase(),0,68,31,ice,170);
   c.drawImage(assets.token0,-32,94,34,34);text(String(cost),18,108,32,gold);
   star(60,-143,6+10*(.5+.5*sin(clock*3+j)))
  },p,(j-1)*.139*p+.84*(1-p),.79+p*.21);
  sparks(a,x,y+9)
 }
 function event(){
  const dt=s-1.875,broken=out(dt/.75),k=broken*.61;
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  glow(0,0,290,'#ff553b',.33);
  for(let j=0;j<12;j++){
   const a=j*PI/6-PI/2,b=(a+PI*.5);
   const v=k*(56+37*sin(7*j)),r=146;
   at(v*cos(a),v*sin(a),()=>{
    c.beginPath();c.arc(0,0,r,a-.253,a+.253);c.arc(0,0,71,a+.253,a-.253,true);c.closePath();
    c.fillStyle=grad(0,-150,0,150,['#330516','#130715','#45081b']);c.fill();
    c.lineWidth=1.6;c.strokeStyle='#ffae71';c.stroke();
    ring(0,0,r+6,metal,4,a-.254,a+.254);ring(0,0,81,metal,2,a-.254,a+.254);
    for(let m=-2;m<=2;m++){
     const v=a+m*.095;line(cos(v)*133,sin(v)*133,cos(v)*143,sin(v)*143,gold,1.9)
    }
    at(109*cos(a),109*sin(a),()=>text(roman[j],0,-1,26,'#ffe9c3'),1,b)
   },1,k*.139*sin(j*77))
  }
  if(dt<0)at(0,0,()=>{
   disc(0,0,69,'#080c1a');ring(0,0,68,gold,2);
   for(const [a,r] of [[Math.floor(s/.3125)*PI/3,119],[s*.81,78]])at(0,0,()=>poly([[-7,7],[0,-r],[7,7]],metal),1,a);
   disc(0,0,12,gold)
  });
  at(0,0,()=>{
   glow(0,0,155,'#e63027',.8);
   sprite('titles-b',14,4,0,0,79);
   star(32,-52,12)
  },broken,0,.67+broken*.33);
  if(!fixed){
   sparks(dt,0,0,174);
   if(dt>=0&&dt<.41)for(let l=0;l<7;l++){
    const yy=-172+l*57+12*sin(l*99);rect(-276+50*sin(l*14),yy,468,6+12*sin(l+1)**2,'#ff996944')
   }
   glow(0,0,480,'#ff7041',exp(-8*abs(dt)),.16)
  }
 }
 function finale(){
  const n=players.length;
  for(let j=0;j<n;j++){
   const a=(j+.5)*T/n-PI/2+clock*.074,dx=302*cos(a),dy=142*sin(a);
   const p=out((s-.27-1.2*j/n)/.49),r=47;
   at(dx*p,dy*p,()=>{
    glow(0,0,r*1.65,gold,.48);disc(0,0,r+5,'#03081b');ring(0,0,r+4,metal,2.4);
    c.save();c.beginPath();c.arc(0,0,r,0,T);c.clip();sprite('avatars',players[j].avatar,2,0,0,r+1);c.restore();
    ring(0,0,r,metal,2.4)
   },p,0,p)
  }
  const p=out((s-1.19)/.69);
  at(0,-2,()=>{glow(0,0,180,gold,.4);c.drawImage(assets.crown,-129,-110,258,205);star(0,-86,16+6*sin(3*clock))},p,0,.4+.6*p);
  if(!fixed){sparks(s-1.88,0,0,159);sparks(s-5,0,0,164)}
 }
 at(0,cy,()=>{
  glow(0,181,345,accent,.54,.056);
  if(id===0||id===1)dial(169);
  if(id===4){at(0,0,()=>{c.scale(1,.47);ring(0,0,300,'#ffd77d80',2);ring(0,0,318,'#ffd77d34',2)})}
  if(id===0)crown();else if(id===1)tokens();else if(id===2)[0,2,1].forEach(card);else if(id===3)event();else finale()
 },fade,0,size);
 const base=H*(phone?.585:.657);
 const heading=home?'Правила шоу':ready?(mode==='sent'?'Ты в игре':'Всё понятно?'):ch.title;
 const reveal=fixed?1:ease((s-.26)/.46)*ease(left/.4);
 at(0,base+19*(1-reveal),()=>{
  const col=grad(0,-41,0,47,['#fffef9','#fff8e4','#ffdc90','#c1832e']);
  const f=phone?78:home?90:78;
  text(heading.toUpperCase(),0,-5,f,col,W*.89);
  const ly=56;
  for(const d of [-1,1])line(7*d,ly,177*d,ly,grad(0,0,177*d,0,[gold,'#efa23e00']),1.4);
  diamond(0,ly,5,gold)
 },reveal);
 if(!home&&!ready){
  const maxWidth=min(W*.91,1150),fs=phone?34:27;
  const lines=[];c.font='700 '+fs+'px Manrope';
  for(const phrase of ch.text){
   if(c.measureText(phrase).width<=maxWidth){lines.push(phrase);continue}
   const parts=phrase.split(' ');let best=1,score=Infinity;
   for(let j=1;j<parts.length;j++){
    const a=parts.slice(0,j).join(' '),b=parts.slice(j).join(' '),err=max(c.measureText(a).width,c.measureText(b).width)+(a.match(/ (и|в|с|от|на|у|за|до|к)$/)?130:0);
    if(err<score){score=err;best=j}
   }lines.push(parts.slice(0,best).join(' '),parts.slice(best).join(' '))
  }
  const dy=min(fs*1.44,(H*.88-base-75)/lines.length);
  at(0,base+78+dy/2,()=>lines.forEach((v,j)=>text(v,0,j*dy,Math.min(fs,dy*.83),ice,maxWidth,'Manrope')),still?1:ease((s-.53)/.34)*ease(left/.36))
 }
 if(!fixed){
  const pass=1-clamp(min(s,left)/.38);
  rect(-W/2,0,W,H,'rgba(0,2,13,'+ease(pass)*.938+')')
 }
 c.restore()
}
return {draw};
})();
if(typeof module!=='undefined')module.exports=RulesStage;
