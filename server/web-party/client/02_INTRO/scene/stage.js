// Timeline in seconds, measured from the first silent frame of the new module.
const ShowStage=(()=>{
 const data=typeof module==='undefined'?ShowCast:require('./cast.js');
 const {sin,cos,PI,max,min,exp,abs}=Math,turn=PI*2;
 const first=.76,bar=2.5;
 const timing=n=>({first,bar,group:first+bar*n,motto:first+bar*(n+1),end:first+bar*(n+1)+4.1});
 const sat=v=>min(1,max(0,v)),ramp=(v,a,b)=>sat((v-a)/(b-a)),ease=x=>x*x*(3-2*x);
 const colors={legendary:'#ffce62',epic:'#d794ff',rare:'#6fd6ff',common:'#cce9ff',plain:'#ffde9e'};
 let seed=976;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const dust=Array.from({length:147},()=>[rng(),rng(),rng(),rng()]);
 function render(c,w,h,t,players,assets,still=false){
  const n=players.length,tm=timing(n),unit=Math.min(w/900,h/720),W=w/unit,H=h/unit;
  const portrait=H>W*1.04,clock=still?0:t;
  const now=Math.floor((t-first)/bar),local=t-(first+bar*now),group=t-tm.group,end=t-tm.motto;
  const gold='#ffda8b',white='#fffbec';
  c.save();c.scale(unit,unit);c.translate(W/2,H/2);c.fillStyle='#01030b';c.fillRect(-W/2,-H/2,W,H);
  if(t<first-.075){c.restore();return}
  function stops(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
  const blend=(x,y,X,Y,a)=>stops(c.createLinearGradient(x,y,X,Y),a);
  function circle(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,turn);c.fill()}
  function glow(x,y,r,cs,level,stretch=1){
   if(level<=0)return;c.save();c.translate(x,y);c.scale(1,stretch);c.globalAlpha*=sat(level);
   c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,r),cs);c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function poly(p,f){
   c.fillStyle=f;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  }
  function ring(x,y,r,color,width,a=0,b=turn){
   c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function line(x,y,x2,y2,f,l){c.strokeStyle=f;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
  function fontSize(text,size,width,font='Oswald'){
   c.font='700 '+size+'px '+font+', sans-serif';
   return size*min(1,width/max(1,c.measureText(text).width));
  }
  function label(text,x,y,size,color,limit,font='Oswald'){
   const f=fontSize(text,size,limit,font);c.font='700 '+f+'px '+font+', sans-serif';
   const rect=c.measureText(text);c.textAlign='center';c.textBaseline='alphabetic';
   const base=y+((rect.actualBoundingBoxAscent||f*.77)-(rect.actualBoundingBoxDescent||0))/2;
   c.fillStyle='#030414c9';c.fillText(text,x,base+f*.045,limit);c.fillStyle=color;c.fillText(text,x,base,limit);
  }
  function star(x,y,r,col){
   glow(x,y,r*1.8,[col+'ad',col+'3c',col+'00'],.9,.72);
   poly([[x-r*1.6,y],[x-r*.11,y-r*.12],[x,y-r],[x+r*.1,y-r*.12],[x+r*1.6,y],[x+r*.1,y+r*.12],[x,y+r],[x-r*.1,y+r*.12]],white);
  }
  function sprite(img,idx,rows,x,y,size){
   let a=img.width/4,b=img.height/rows;
   c.drawImage(img,idx%4*a+.65,Math.floor(idx/4)*b+.65,a-1.3,b-1.3,x-size*.5,y-size*.5,size,size);
  }
  function dustLayer(power){
   c.save();c.globalAlpha*=sat(power);
   for(const [a,b,v,j] of dust){
    const x=(a-.5)*W+13*sin(clock*v*2+b*42),y=((b+5-clock*(.02+.025*v))%1-.5)*H;
    const k=.48+.45*sin(clock*2+j*16);c.globalAlpha=power*k*(.22+.6*v);
    circle(x,y,.51+j*1.35,j>.5?'#ffcd79':'#ddf8ff');
   }
   c.restore();
  }
  const lamp=(s)=>still?+(s>=0):ramp(s,.006,.064)*(.83+.17*exp(-s*4))*(1-.35*exp(-(((s-.095)*53)**2)));
  const bright=group<0?(still?1:lamp(local)*ramp(local,2.5,2.26)):1;
  const visibility=max(.05,group>=0?1:bright);
  const overall=ease(ramp(t,first-.07,first+.34));
  c.save();c.globalAlpha=overall*(.29+visibility*.56)*(1-.59*ramp(end,-.44,-.03));
  const bw=max(W,H*1.26),bh=H;
  c.drawImage(assets.stage,-bw*.5,-bh*.5,bw,bh);c.restore();
  function spotlight(sx,sy,ex,ey,width,power,shade,fixture=true){
   if(power<=0)return;
   const height=ey-sy;
   c.save();c.globalAlpha*=sat(power);c.globalCompositeOperation='lighter';
   // Continuous penumbra created by the projection of several area sources.
   c.save();c.translate(sx,sy);c.transform(1,0,(ex-sx)/height,1,0,0);
   for(let j=0;j<3;j++){
    const spread=width*[1.4,.85,.39][j],off=spread*.032*sin(j*3.97+clock*.82);
    c.save();c.beginPath();c.moveTo(-14,-4);c.lineTo(14,-4);
    c.lineTo(off+spread,height);c.lineTo(off-spread,height);c.closePath();c.clip();
    glow(0,-height*.08,spread*.83,[shade+(j?'68':'4c'),shade+'32',shade+'0c',shade+'00'],.9,height*1.18/(spread*.83));
    c.restore();
   }
   c.restore();
   glow(ex,ey,width*1.21,[shade+'c2',shade+'49',shade+'00'],.75,.09);
   glow(ex,ey-7,width*.93,['#fffef9',shade+'34',shade+'00'],.65,.015);
   c.restore();
   if(fixture){
    c.save();c.translate(sx,sy);c.rotate(-Math.atan2(ex-sx,height));
    const steel=blend(-27,0,27,0,['#03070e','#364962','#081221','#253447','#040713']);
    poly([[-17,-64],[17,-64],[24,-22],[23,-7],[-23,-7],[-24,-22]],steel);
    for(let i=0;i<4;i++)line(-23,-38+i*6,23,-38+i*6,'#020611',3);
    c.fillStyle='#080916';c.fillRect(-30,-12,60,14);
    c.fillStyle=shade;c.beginPath();c.ellipse(0,0,25,7,0,0,turn);c.fill();
    c.globalCompositeOperation='lighter';
    glow(0,0,104,['#fffeee',shade+'89',shade+'00'],power,.56);
    glow(0,0,160,['#fdfdff',shade+'66',shade+'00'],power,.045);
    c.restore();
   }
  }
  const top=-H/2+68,ground=H*.417;
  const side=[-1,1,-1,1,-1,1,-1,1][now]||1;
  if(group<0&&now>=0){
   const swept=still?0:1-ease(ramp(local,0,.47));
   spotlight(side*W*.26,top,-side*W*.36*swept,ground,358,bright,'#9ccfff');
   spotlight(-side*W*.36,top-125,40,ground,260,bright*.38,'#ffb367',false);
  }else if(group>=0){
   const k=still?1:ease(ramp(group,0,.55));
   for(const s of [-1,1]){
    spotlight(s*W*.342,top,s*W*(.18-.37*k),ground,300,(1-ramp(end,-.44,0))*.89,'#6fb9ff');
    spotlight(s*W*.15,top-121,s*W*.27,ground,320,.47,'#ffbf6a',false);
   }
  }
  dustLayer(overall*(.21+.68*visibility));
  function portraitDisc(p,x,y,r,a,single){
   const title=data.titles[p.title],col=colors[title?.tier||'plain'];
   c.save();c.translate(x,y);
   const metal=blend(-r,-r,r,r,['#fffbd9','#bc802c','#fffed3','#9e5e18','#ffd175','#fff5d5']);
   glow(0,0,r*1.67,[col+'bb',col+'39',col+'00'],.76);
   circle(0,0,r*1.045,'#080d20');
   ring(0,0,r*1.045,metal,r*.028);
   ring(0,0,r*1.105,col+'b2',r*.008);
   if(single){
    for(let i=0;i<84;i++){
     const ang=i*turn/84+clock*.045;
     const r2=i%7===0?1.19:1.145;
     line(cos(ang)*r*1.12,sin(ang)*r*1.12,cos(ang)*r*r2,sin(ang)*r*r2,metal,i%7?1.3:2.4);
    }
    const spin=(still?0:clock*.62)+.62;
    for(const z of [0,PI])ring(0,0,r*1.19,metal,2.4,z+spin,z+spin+.69);
    for(const s of [-1,1]){
     c.save();c.scale(s,1);
     for(let i=0;i<3;i++){
      const d=r*(1.9-.18*i),b=-r*.11+i*r*.14;
      poly([[r*1.24,b],[d,b-r*.15],[d-r*.13,b-r*.05],[r*1.24,b+r*.054]],metal);
     }c.restore();
    }
   }
   c.save();c.beginPath();c.arc(0,0,r,0,turn);c.clip();
   sprite(assets.avatars,p.avatar,2,0,0,r*2.004);
   if(single&&!still&&a<.84){
    const j=-1.52+3.1*ease(ramp(a,.12,.84));
    c.fillStyle=blend((j-.28)*r,-r*.15,(j+.28)*r,r*.1,['#ffffff00','#fffeef59','#ffffff00']);c.fillRect(-r,-r,r*2,r*2);
   }
   c.restore();
   ring(0,0,r,metal,r*.012);
   if(single){const angle=-1.25+.22*sin(clock*2);star(r*cos(angle)*1.045,r*sin(angle)*1.045,15+4*sin(clock*3),gold)}
   c.restore();
  }
  function award(p,x,y,sz,width,flash=0){
   const info=data.titles[p.title];if(!info)return;
   const col=colors[info.tier],tw=width-sz*1.55,fontsize=fontSize(info.name,sz,tw,'Manrope');
   c.font='700 '+fontsize+'px Manrope,sans-serif';
   const textW=min(tw,c.measureText(info.name).width),cw=textW+sz*1.48;
   c.save();c.translate(x,y);
   glow(0,0,cw*.92,["#010513db","#04092391","#00061700"],.94,sz*1.14/(cw*.92));
   glow(0,0,cw*.83,[col+'44',col+'14',col+'00'],.92,sz*.95/(cw*.83));
   sprite(assets['titles'+info.sheet],info.pos,4,-cw/2+sz*.6,0,sz*1.25);
   label(info.name,sz*.74,0,fontsize,col,tw,'Manrope');
   if(flash>0){
    for(const s of [-1,1]){
     line(s*(cw*.5+19),0,s*(cw*.5+83),0,blend(s*(cw*.5+19),0,s*(cw*.5+83),0,[col,col+'00']),1.25);
    }
    star(-cw*.5+sz*.48,-sz*.37,12*flash,col);
   }
   c.restore();
  }
  if(now>=0&&group<0){
   const p=players[now],s=local;
   c.save();c.globalAlpha=still?1:sat(lamp(s)*1.14*ramp(s,2.47,2.24));
   const sc=portrait?min(1.38,H/910):1;
   c.scale(sc,sc);
   const y=-73;
   glow(0,y,310,['#041338b3','#0106128a','#02061b00'],1);
   c.save();c.translate(0,y);
   const reach=still?1:.86+.14*ease(ramp(s,.04,.45))+.028*ramp(s,.5,2.4);
   c.scale(reach,reach);portraitDisc(p,0,0,143,s,true);c.restore();
   c.save();c.globalAlpha*=ramp(s,.14,.4);
   const ny=171+(still?0:21*(1-ease(ramp(s,.14,.46))));
   label(p.name.toUpperCase(),0,ny,80,blend(0,ny-32,0,ny+34,['#fffffd','#fffaed','#ffe7ab']),min(W/sc*.89,760));
   c.restore();
   c.save();c.globalAlpha*=ramp(s,.59,.79);
   award(p,0,251,30,492,still?.5:.2+.8*exp(-2.8*abs(s-.75)));c.restore();
   const markerY=-283;
   for(let i=0;i<n;i++){
    const dx=(i-(n-1)/2)*23,sz=i===now?6:3.2;
    poly([[dx-sz,markerY],[dx,markerY-sz],[dx+sz,markerY],[dx,markerY+sz]],i===now?'#ffdb8d':i<now?'#ffd4829c':'#b3c9f16a');
   }
   c.restore();
  }
  if(group>=0&&end<0){
   const rows=portrait?(n<=4?2:n<=6?3:4):n<=4?1:2;
   const cols=Math.ceil(n/rows),cw=min(W*.89/cols,portrait?425:376),rh=min(H*.69/rows,portrait?376:390);
   const radius=min(cw*.315,rh*.286);
   c.save();c.globalAlpha=ramp(end,0,-.31);
   label('УЧАСТНИКИ ШОУ',0,-H*.408,portrait?44:31,gold,W*.62);
   players.forEach((p,i)=>{
    const row=Math.floor(i/cols),count=min(cols,n-row*cols);
    const x=(i%cols-(count-1)/2)*cw,y=(row-(rows-1)/2)*rh-1.5*radius*.31+4;
    c.save();const enter=still?1:ease(ramp(group,0,.31));
    c.globalAlpha*=enter;c.translate(x,y+(1-enter)*32);
    portraitDisc(p,0,0,radius,group,false);
    label(p.name,0,radius*1.44,max(22,radius*.35),white,cw*.91);
    award(p,0,radius*1.94,min(27,max(17,radius*.248)),cw*.96);
    c.restore();
   });
   c.restore();
  }
  if(end>=0){
   const a=end;
   const v=min(1.08,W/1040);
   c.save();c.scale(v,v);
   const hit=still?0:.1*exp(-abs(a-1.25)*8);
   c.scale(1+hit,1+hit);
   glow(0,0,681,['#021030','#03091dd9','#02092200'],.9);
   for(let i=0;i<3;i++){
    const d=a-i*.625;if(d<0)continue;
    c.save();const k=still?1:ease(ramp(d,0,.2));c.globalAlpha=k;
    const y=[-141,-27,95][i]+(1-k)*16;
    label(['СЕГОДНЯ','ПОБЕДА ВАЖНЕЕ','ПРИНЦИПОВ.'][i],0,y,[49,105,127][i],i===2?blend(0,y-57,0,y+55,['#fff4c2','#ffd675','#f3a342','#ffe297']):white,880);
    c.restore();
   }
   if(a>1.25){
    const k=still?1:ease(ramp(a,1.25,1.86));
    for(let s of [-1,1])line(0,199,s*350*k,199,blend(0,0,350*s,0,[gold,'#f9c15800']),1.4);
    star(0,199,15*k,gold);star(350*k,199,21*sin(k*PI),gold);
   }
   c.restore();
   c.fillStyle='rgba(0,2,10,'+ease(ramp(a,3.54,4.1))+')';c.fillRect(-W/2,-H/2,W,H);
  }
  c.restore();
 }
 return {timing,render};
})();
if(typeof module!=='undefined')module.exports=ShowStage;
