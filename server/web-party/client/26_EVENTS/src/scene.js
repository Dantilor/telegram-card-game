'use strict';
window.BreakShow=(()=>{
 const media=window.BreakMedia,clock=new Image(),icons=new Image();
 function preload(){clock.src=media.clock;icons.src=media.icons}
 if(window.gnhWarmup)window.gnhWarmup.then(preload);else preload();
 const PI=Math.PI,TAU=2*PI,{sin,cos,min,max}=Math;
 const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x));
 const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const sign=n=>n>0?'+'+n:String(n);
 const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const rnd=i=>Math.abs(sin(i*12.321+1.6)*63718)%1;
 // Треугольные осколки сохраняют исходные координаты на циферблате.
 const shards=[];
 for(let j=0;j<20;j++){
  const ray=k=>[(.46+.33*rnd(k%20))*cos(k*TAU/20),(.46+.33*rnd(k%20))*sin(k*TAU/20)];
  const a=ray(j),b=ray(j+1),mid=[(a[0]+b[0])*.25,(a[1]+b[1])*.25];
  for(const [x,y,z] of [[[0,0],a,mid],[[0,0],mid,b],[mid,a,b]])shards.push({x,y,z,angle:(j+.5)*TAU/20});
 }
 let cache,ctx,gen=0,node;
 function hush(){gen++;try{node?.stop()}catch{}node=null}
 async function play(audio,t){
  hush();const id=gen,at=audio.currentTime;
  if(ctx!==audio){ctx=audio;cache=null}
  cache??=window.gnhDecode?window.gnhDecode(audio,media.sound):audio.decodeAudioData(Uint8Array.from(atob(media.sound),x=>x.charCodeAt(0)).buffer);
  const buffer=await cache;
  if(id!==gen)return;
  const offset=max(0,t+audio.currentTime-at);if(offset>=buffer.duration)return;
  node=audio.createBufferSource();node.buffer=buffer;node.connect(audio.destination);node.start(0,offset)
 }
 function paint(canvas,t,spin,closed=false){
  const c=canvas.getContext('2d'),d=min(2,window.devicePixelRatio||1,1720/max(innerWidth,innerHeight));
  const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d),m=min(w,h);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  c.fillStyle='#04030c';c.fillRect(0,0,w,h);
  const waiting=still&&!closed&&t<11.4;
  if(closed||still)t=15;
  if(t<2.27&&spin){
   spin.paint(c,w,h,{slot:4,mode:'spin',t:min(t,1.82),clock:t,still:false});
   c.setTransform(1,0,0,1,0,0);
   if(t>1.82){
    for(let i=0;i<24;i++){
     const y=h*rnd(i+t),n=h*rnd(i)/18;
     c.drawImage(canvas,0,y,w,n,w*(rnd(i*17+t)-.5)*.24,y,w,n)
    }
    c.fillStyle='#ec173142';c.fillRect(0,0,w,h)
   }
   return
  }
  c.save();c.translate(w/2,h/2);
  function halo(x,y,r,a){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,'#34030900');
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function disk(size,rot,alpha){
   if(!clock.width||clock.complete===false)return;
   c.save();c.rotate(rot);c.globalAlpha=alpha;
   if(t<7.76){c.beginPath();c.arc(0,0,size*.478,0,TAU);c.clip()}
   c.drawImage(clock,-size*.5,-size*.48,size,size);c.restore()
  }
  const impact=t-7.76,open=t-11.4;
  if(open>=0){
    disk(max(w*1.14,h*1.2),sin(t*.084)*.18,closed?.19:.33);
    halo(0,-h*.23,m*.72,'#b52e174d');
  }else if(t>=2.27){
    const u=sat((t-2.27)/5.49);
    const r=m*(.72+.29*ease(u*2)+.32*u**6);
    if(impact<0){
     disk(max(w,h)*1.6,-u*.35,.14*ease(u*5));halo(0,0,r*.8,'#ff440977');disk(r,(1-u)**3*1.1,ease(u*5));
     for(const a of [1,2]){
      c.save();c.rotate((1-u*u)*PI*(a===1?4.7:11.4));
      c.fillStyle='#ffe198';c.shadowBlur=m*.028;c.shadowColor='#ff4315';
      c.beginPath();c.moveTo(-m*.014,0);c.lineTo(0,-r*(a===1?.26:.42));c.lineTo(m*.014,0);c.lineTo(0,r*.07);c.fill();c.restore()
     }
     c.fillStyle='#ffe8a2';c.beginPath();c.arc(0,0,r*.014,0,TAU);c.fill();
     if(icons.width&&icons.complete!==false){
      const size=r*.115,dx=icons.width/4,dy=icons.height/3;
      for(let j=0;j<12;j++){
       c.save();const a=TAU*j/12+u*u*5;
       c.translate(r*.313*cos(a),r*.313*sin(a));
       c.fillStyle='#100413';c.beginPath();c.arc(0,0,size*.58,0,TAU);c.fill();c.strokeStyle='#ffcb70';c.lineWidth=r*.002;c.stroke();
       c.globalCompositeOperation='screen';c.drawImage(icons,(j%4)*dx,Math.floor(j/4)*dy,dx,dy,-size/2,-size/2,size,size);c.restore()
      }
     }
    }else if(impact<2.58&&clock.width){
     shards.forEach(({x,y,z,angle},i)=>{
      const s=impact*(.36+rnd(i)*1.25),dist=s*(.25+rnd(i+3));
      c.save();c.globalAlpha=sat(1.3-impact*.57);
      c.translate(r*dist*cos(angle),r*(dist*sin(angle)+.25*s*s));
      c.rotate(s*(rnd(i)-.5)*2);c.scale(r*cos(s*3),r);
      c.beginPath();c.moveTo(...x);c.lineTo(...y);c.lineTo(...z);c.closePath();c.clip();
      c.beginPath();c.arc(0,0,.478,0,TAU);c.clip();c.drawImage(clock,-.5,-.48,1,1);c.restore()
     })
    }
    if(t>8.34&&t<10.67){
     const u=ease((t-8.34)/.36)*(1-ease((t-10.22)/.45));
     c.globalAlpha=u;halo(0,0,m*.69,'#03000aff');c.textAlign='center';
     c.shadowColor='#090304';c.shadowBlur=m*.026;
     c.font='700 '+m*(.119+.007*u)+'px Oswald';c.fillStyle='#fff0c7';
     c.fillText('ПЕРЕЛОМНЫЙ',0,-.015*m,.9*w);c.fillStyle='#ffaf4e';c.fillText('МОМЕНТ',0,.128*m);
     c.globalAlpha=1;c.shadowBlur=0
    }
  }
  if(waiting){
   c.fillStyle='#ffde9a';c.textAlign='center';c.font='700 '+m*.084+'px Oswald';
   c.fillText('ПЕРЕЛОМНЫЙ МОМЕНТ',0,0,w*.9)
  }
  if(t<10.55||open>=0){
   const age=open>=0?open:impact;
   for(let j=0;j<150;j++){
    const a=TAU*rnd(j),p=rnd(j+1);
    const length=m*((age>=0&&age<2.4)?(.1+p)*age*.78:.09+rnd(j+93)*1.1);
    const x=length*cos(a+t*.055),y=length*sin(a+t*.055)-m*.015*t;
    c.fillStyle=j%4?'#ff8b3a':'#ffeeb9';c.globalAlpha=(.4+.31*sin(t*4+j))*sat(t-2.27);
    c.fillRect(x,y,m*.003*(1+p),m*.004*(1+p))
   }
   c.globalAlpha=1;
   if(age>=0&&age<.48){c.globalAlpha=(1-age/.48)**3;halo(0,0,1.6*m,'#ffefbf');c.globalAlpha=1}
  }
  c.restore()
 }
 const symbol=id=>'<div class="sigil"><div style="background-position:'+((id-1)%4*100/3)+'% '+Math.floor((id-1)/4)*50+'%"></div></div>';
 const button=(act,txt,cls='',val='',off=false)=>'<button class="'+cls+'" data-act="'+act+'" data-value="'+val+'" '+(off?'disabled':'')+'>'+txt+'</button>';
 function render(el,v,k,choice,practice=false){
  const stamp=JSON.stringify([v,k,choice]);
  if(el._stamp===stamp)return;
  const same=el._key===k,scroll=same?el.scrollTop:0;
  el._stamp=stamp;el._key=k;
  if(!v){el.innerHTML='';return}
  const contract=v.id===12&&!v.closed;
  const title='<h1>'+safe(v.name)+'</h1>';
  const caption=({2:'Цены действовали три раунда.',3:'У всех было по 2 влияния после третьего раунда.',7:'Цены действовали три раунда.',10:'Магазины были закрыты три раунда.'})[v.id];
  const content=v.closed?
   '<small>ПЕРЕД ФИНАЛОМ</small>'+title+(caption?'<p>'+caption+' Событие завершено.</p><div class="ledger">'+v.rows.map(r=>'<div class="'+(r.self?'own':'')+'"><strong>'+safe(r.name)+'</strong><span>Влияние</span><b>'+r.influence+'</b></div>').join(''):'<p>'+(v.id===12?'Контракты открыты. В центре — порог и набранные очки.':v.id===8?'В центре — покупки в доступных магазинах.':v.id===5?'Сравни свой результат с очками тайной цели.':'В центре — изменения за раунды 4, 5 и 6.')+' Справа — итог за событие.</p><div class="ledger">'+v.rows.map(r=>'<div class="'+(r.self?'own':'')+'"><strong>'+safe(r.name)+'</strong><span>'+safe(r.detail)+'</span><b>'+sign(r.delta)+'</b></div>').join(''))+'</div>':
   '<small>РАУНДЫ 04 — 06</small>'+symbol(v.id)+title+'<h3>'+safe(v.hook)+'</h3><p>'+safe(v.text)+'</p>'+
   (v.note?'<strong class="personal">'+safe(v.note)+'</strong>':'')+
   (contract&&!v.ready?'<div class="choices">'+TurningPoint.threshold.map((n,j)=>button('drawPick','<strong>'+n+'%</strong><span>±'+2*(j+1)+' очк'+(j===2?'ов':'а')+'</span>',choice===j?'chosen':'',j)).join('')+'</div>':'');
  const end=practice&&v.ready?button('home','Все события','confirm'):v.ready?'<p role="status">Ждём остальных · '+v.count+' из '+v.size+'</p>':
   button('drawDone',practice&&!contract?'Другое событие':v.closed?'Войти в финал':contract?'Подписать контракт':'Я готов','confirm','',contract&&choice==null);
  el.innerHTML='<div class="showcase '+(same?'':'arrive')+'">'+content+end+'</div>';
  el.scrollTop=scroll
 }
 return {paint,render,play,hush,symbol,still}
})();
