// Общая сцена для прямого запуска и локальной комнаты. Получаем только карту текущего раунда.
window.ShowDraw=(()=>{
 const art={},reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const shared=['stage','titles-a','titles-b'];
 const loaded=Promise.all([...shared,'back','face','seal'].map(async name=>{
  if(window.gnhWarmup) await window.gnhWarmup;
   const img=new Image();
  img.src=window.GNHMedia?.[name]||(shared.includes(name)?'01_LOBBY':'04_DRAW')+'/assets/'+name+'.png';
  await img.decode();art[name]=img;
 }));
 let live=null,painter=null,cache,cacheCtx,failed=false;
 loaded.then(()=>{painter=DrawStage.create(art,(w,h)=>{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas
 })},()=>{failed=true});
 const now=()=>Date.now()+offset;
 function tracks(ctx){
  if(ctx===cacheCtx&&cache)return cache;
  cacheCtx=ctx;
  cache=Promise.all(['spin','reveal'].map(n=>{
   if(window.gnhDecode)return window.gnhDecode(ctx,window.DrawSound[n]);
   const d=atob(window.DrawSound[n]),b=new Uint8Array(d.length);
   for(let j=0;j<d.length;j++)b[j]=d.charCodeAt(j);
   return ctx.decodeAudioData(b.buffer)
  })).catch(e=>{cache=null;throw e});
  return cache
 }
 function silence(s){
  if(!s)return;
  window.BreakShow.hush();s.generation++;
  for(const [src,g] of s.sources){
   try{g.gain.setTargetAtTime(0,audio.currentTime,.009);src.stop(audio.currentTime+.05)}catch{try{src.stop()}catch{}}
  }
  s.sources=[]
 }
 function soundUI(s){
  const button=$('drawSound'),on=sound&&!s.blocked;
  button.innerHTML=icon(on?'sound':'mute')+(sound&&s.blocked?'Включить звук':'');
  button.className=sound&&s.blocked?'pill':'round';
  button.setAttribute('aria-label',on?'Выключить звук':'Включить звук')
 }
 async function schedule(s,gesture=false){
  silence(s);
  const interruption=s.round.state==='event'&&s.round.position===3;
  if(!sound||(!interruption&&(s.round.state!=='spin'||now()>=s.round.at+12500)))return;
  const tag=s.generation;
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running'){
    s.blocked=true;soundUI(s);
    if(!gesture)return;
    await audio.resume()
   }
   if(interruption){
    if(s!==live||tag!==s.generation||!sound)return;
    s.blocked=false;soundUI(s);
    await window.BreakShow.play(audio,(now()-s.round.at)/1000);return
   }
   const list=await tracks(audio);
   if(s!==live||tag!==s.generation||!sound)return;
   s.blocked=false;soundUI(s);
   const zero=audio.currentTime+(s.round.at-now())/1000;
   for(let i=0;i<2;i++){
    const cue=zero+(i?7.5:0),when=Math.max(audio.currentTime+.016,cue),off=when-cue;
    const duration=Math.min(i?5:7.5,list[i].duration);
    if(off>=duration)continue;
    const src=audio.createBufferSource(),g=audio.createGain();
    src.buffer=list[i];src.connect(g);g.connect(audio.destination);g.gain.value=.93;
    src.start(when,off,duration-off);s.sources.push([src,g])
   }
  }catch{if(live===s&&tag===s.generation){s.blocked=true;soundUI(s)}}
 }
 function soundChanged(){
  if(!live)return;live.blocked=false;soundUI(live);schedule(live,true)
 }
 actions.drawSound=()=>{if(live?.blocked&&sound)soundChanged();else actions.sound()};
 function stop(){
  window.FinaleStage.stop();
  window.ShowPlay.stop();
  const s=live;if(!s)return;
  live=null;if(s.frame)cancelAnimationFrame(s.frame);silence(s);
  delete document.body.dataset.draw;
 }
 function mount(){
  window.GNHSteps.stop();
  if($('lesson'))$('lesson').hidden=true;
  document.body.dataset.film='draw';
  $('main').insertAdjacentHTML('beforeend',`<section id="drawScene">
   <canvas id="drawCanvas" aria-hidden="true"></canvas>
   <style>${window.BreakMedia.css}</style><div id="breakPanel"></div><div id="breakMemo"></div>
   <div id="drawNav"><button class="pill" data-act="leave">${icon('back',17)}Выйти</button>
    <button id="drawRank" class="pill" data-act="drawRank" hidden>Рейтинг</button>
    <button class="round" data-act="drawSound" id="drawSound" aria-label="Звук"></button></div>
   <span id="drawLive" aria-live="polite"></span>
   <div id="drawCommands" hidden><button class="primary" data-act="drawDone" id="drawAction"></button><span id="drawWait" role="status"></span></div>
  </section>`);
  $('breakPanel').style.setProperty('--event-art','url('+window.BreakMedia.icons+')');
  const canvas=$('drawCanvas');
  live={canvas,ctx:canvas.getContext('2d'),key:'',generation:0,sources:[],blocked:false,frame:0,stamp:null,phase:'',refreshAt:0};
  soundUI(live);
  return live
 }
 function phase(q,ms){
  if(q.state!=='spin')return q.state;
  if(ms<6190)return 'spin';
  if(!q.id||ms<ShowRounds.revealAt)return 'sealed';
  return ms<ShowRounds.trialAt?'reveal':'trial'
 }
 function controls(s){
  const p=s.phase,visible=p==='final',host=isHost();
  $('drawRank').hidden=!visible;
  $('drawCommands').hidden=!visible;
  $('drawWait').hidden=host;$('drawAction').hidden=!host;
  $('drawWait').textContent=p==='final'?'Ждём возвращения в комнату':'Ждём ведущего';
  $('drawAction').textContent='Вернуться в комнату'
 }
 function setPhase(s,next){
  if(next===s.phase)return;
  s.phase=next;s.stamp=null;document.body.dataset.draw=next;
  controls(s);
  const q=s.round,card=q.id?DrawCatalog[q.id-1]:null;
  $('drawLive').textContent=next==='trial'?card.name+(/[.!?]$/.test(card.name)?' ':'. ')+card.brief:next==='event'?'Раунд 4':next==='final'?'Большой финал':next==='sealed'?'Карта выбрана':next==='reveal'?card.name:'Жеребьёвка. Раунд '+q.position+' из 6';
  const type={sealed:'sealed',trial:'revealed',final:'final'}[next];
  if(type)window.dispatchEvent(new CustomEvent('gnh:draw-'+type,{detail:{run:q.run,position:q.position,...(next==='trial'?{id:q.id}:{})}}))
 }
 function draw(s,ms){
  const q=s.round,p=s.phase;
  const k=Math.min(window.devicePixelRatio||1,2.4,1920/Math.max(1,innerWidth,innerHeight));
  const w=Math.max(1,Math.round(k*innerWidth)),h=Math.max(1,Math.round(k*innerHeight));
  if(!painter){
   if(failed&&!s.error){s.error=true;notify('Не удалось загрузить графику карт. Проверь файлы проекта.')}
   return
  }
  const moving=p==='spin'||p==='reveal';
  if(s.stamp!==null&&s.canvas.width===w&&s.canvas.height===h&&(reduce.matches||Date.now()-s.stamp<(moving?14:35)))return;
  s.stamp=Date.now();
  if(s.canvas.width!==w||s.canvas.height!==h){s.canvas.width=w;s.canvas.height=h}
  const turned=p==='reveal'||p==='trial';
  const seconds=Math.max(0,ms/1000);
  painter.paint(s.ctx,w,h,{slot:q.position,mode:turned?'reveal':p==='sealed'?'spin':p,
    item:turned?DrawCatalog[q.id-1]:null,brief:p==='trial',manual:false,
    t:turned?seconds-7.5:seconds,clock:seconds,still:reduce.matches})
 }
 function tick(){
  const q=room?.round;
  if(!q)return false;
  const ms=now()-q.at;
  if(ms<0&&!live&&document.body.dataset.film==='rules')return false;
  const s=live||mount(),key=q.run+'/'+q.position+'/'+q.state;
  if(key!==s.key){
   s.pick=null;s.revealed=false;
   window.BreakShow.render($('breakPanel'),null,key);
   $('breakMemo').textContent='';
   s.key=key;s.phase='';s.round=q;s.refreshAt=0;s.stamp=null;s.blocked=false;
   soundUI(s);schedule(s)
  }
  s.round=q;
  const next=phase(q,ms);
  setPhase(s,next);
  if(next==='sealed'&&!q.id&&ms>=ShowRounds.revealAt&&Date.now()>=s.refreshAt){
   s.refreshAt=Date.now()+200;sync()
  }
  if(next==='trial'&&!room.trial&&Date.now()>=s.refreshAt){s.refreshAt=Date.now()+220;sync()}
  if(room.turn&&q.state==='spin'){
   const v=room.turn;
   const memo=v.name+(v.note?' · '+v.note:'')+(v.last?' · '+(v.last>0?'+':'')+v.last+' за прошлый раунд':'');
   if($('breakMemo').textContent!==memo)$('breakMemo').textContent=memo
  }
  if(next==='trial'&&room.trial){
   if(!window.ShowPlay.active())draw(s,ms);
   window.ShowPlay.tick();return true
  }
  window.ShowPlay.stop();
  if(next==='final'&&room.finale){
    $('drawScene').hidden=true;
    window.FinaleStage.tick(room.finale,{host:isHost(),clock:now,startAt:q.at,sound,context:audio,run:q.run,
      again:()=>actions.drawDone(),leave:()=>actions.confirmLeave(),volume:()=>{actions.sound();tick()},
      send:async d=>{
        const reply=await request('play',{...d,run:q.run,finale:true});
        if(live!==s||room?.round?.run!==q.run)return;
        if(reply.gone){clearRoom();return}
        accept(reply);tick()
      }
    });
    return true
  }
  if(next==='event'){
    if(!room.turn&&ms>=TurningPoint.reveal&&Date.now()>=s.refreshAt){s.refreshAt=Date.now()+180;sync()}
    if(s.stamp===null||Date.now()-s.stamp>(ms<11400&&q.position===3?15:55)){
      window.BreakShow.paint(s.canvas,ms/1000,painter,q.position===6);s.stamp=Date.now()
    }
    if(room.turn&&!s.revealed){
     s.revealed=true;$('drawRank').hidden=false;
     $('drawLive').textContent=room.turn.name;
     window.dispatchEvent(new CustomEvent('gnh:draw-event',{detail:{run:q.run,position:q.position,id:room.turn.id}}))
    }
    window.BreakShow.render($('breakPanel'),room.turn,key,s.pick)
  }else draw(s,ms);
  if(!reduce.matches&&!s.frame&&live===s&&typeof requestAnimationFrame==='function'){
   s.frame=requestAnimationFrame(()=>{s.frame=0;if(live===s)tick()})
  }
  return true
 }
 actions.drawRank=()=>{
  if(!room?.standings)return;
  const rows=[...room.standings].sort((a,b)=>b.score-a.score).map(p=>'<div class="summaryRow">'+mask(p.avatar)+'<b>'+esc(p.name)+'</b><strong>'+p.score+'</strong><span>'+p.influence+'</span></div>');
  dialog('<h2>Рейтинг</h2><div class="summaryRow"><span></span><b>Игрок</b><span>Очки</span><span>Влияние</span></div>'+rows.join(''))
 };
 actions.drawPick=val=>{if(live&&room.turn?.id===12&&!room.turn.ready){live.pick=+val;tick()}};
 actions.drawDone=async()=>{
  if(!live)return;
  const s=live,q=s.round;
  if(s.phase==='final'){if(isHost())await actions.reset();return}
  if(s.phase!=='event'||!room.turn||room.turn.ready)return;
  const result=await request('play',{run:q.run,position:q.position,event:true,choice:s.pick});
  if(live!==s)return;
  if(result.gone){clearRoom();return}
  accept(result);tick()
 };
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!live)return;
  sync();tick();if(live&&sound)schedule(live)
 });
 return {tick,active:()=>!!live,stop,soundChanged}
})();
