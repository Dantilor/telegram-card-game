// В общей сборке оба эпизода идут по времени комнаты. В студии работает отдельный player.js.
window.GNHSequence=(()=>{
 const art={},launchedOnce=new Set(),finishedOnce=new Set();
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const artReady=Promise.all(Object.entries({stage:'stage',avatars:'avatars',titles0:'titles-a',titles1:'titles-b'}).map(async([key,name])=>{
   if(window.gnhWarmup) await window.gnhWarmup;
   const img=new Image();
   img.src=window.GNHMedia?.[name]||'01_LOBBY/assets/'+name+'.png';
   await img.decode();art[key]=img;
 }).concat([document.fonts.load('700 50px Oswald'),document.fonts.load('700 24px Manrope')]));
 let current=null,artLoaded=false,cache=null;
 artReady.then(()=>{artLoaded=true}).catch(()=>notify('Не удалось загрузить графику вступления.'));
 const clock=()=>Date.now()+offset;
 const elapsed=s=>(clock()-s.epoch)/1000;
 const base=launchDuration/1000;
 const phase=(t,duration)=>t<0?'count':t<base?'metal':t<duration?'intro':'done';
 function event(type,s,once){
  if(once.has(s.key))return;
  once.add(s.key);
  window.dispatchEvent(new CustomEvent(type,{detail:{code:s.code,startAt:s.epoch,players:s.cast.map(p=>({...p}))}}));
 }
 function decode(ctx,data){
  if(window.gnhDecode)return window.gnhDecode(ctx,data);
   const raw=atob(data),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return ctx.decodeAudioData(bytes.buffer);
 }
 function soundtrack(ctx,n){
  if(cache?.ctx===ctx&&cache.n===n)return cache.promise;
  const promise=Promise.all([GNHMetal,...ShowSound[n]].map(src=>decode(ctx,src)));
  cache={ctx,n,promise};
  promise.catch(()=>{if(cache?.promise===promise)cache=null});
  return promise;
 }
 function silence(s){
  if(!s)return;
  s.generation++;
  for(const src of s.sources){
   try{src.stop()}catch{}
   src.disconnect();
  }
  s.sources.length=0;s.origin=null;s.loading=false;
 }
 function updateSoundIcon(s){
  const button=$('filmSound');
  if(!button)return;
  const need=s.blocked&&sound;
  button.className=need?'pill need':'round';
  button.innerHTML=icon(sound&&!need?'sound':'mute')+(need?'Включить звук':'');
  button.setAttribute('aria-label',need||!sound?'Включить звук':'Выключить звук');
 }
 async function schedule(s,gesture=false){
  if(!s||s!==current||!sound||s.phase==='done'||s.loading)return;
  silence(s);s.loading=true;const generation=s.generation;
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running'){
    s.blocked=true;updateSoundIcon(s);
    // В браузере с запретом автовоспроизведения повторный вызов идёт от нажатия.
    if(!gesture){audio.resume().then(()=>{if(current===s&&sound&&s.blocked&&s.generation===generation)schedule(s,true)}).catch(()=>{});return}
    await audio.resume();
   }
   const tracks=await soundtrack(audio,s.cast.length);
   if(current!==s||generation!==s.generation||!sound)return;
   const epoch=audio.currentTime-elapsed(s);
   s.origin=epoch;s.blocked=false;updateSoundIcon(s);
   const earliest=audio.currentTime+.018;
   // Восстановление пропускает прозрачную паузу и уже прозвучавшую часть.
   for(let i=0;i<tracks.length;i++){
    const buffer=tracks[i],start=epoch+(i===0?0:base),when=Math.max(start,earliest);
    const skip=when-start,limit=Math.min(buffer.duration,i===0?base:s.duration-base);
    if(skip>=limit)continue;
    const voice=audio.createBufferSource(),gain=audio.createGain();
    voice.buffer=buffer;gain.gain.value=i===0?.96:1;
    voice.connect(gain);gain.connect(audio.destination);
    voice.start(when,skip,limit-skip);s.sources.push(voice);
   }
  }catch(e){
   if(current===s&&s.generation===generation){silence(s);s.blocked=true;updateSoundIcon(s)}
  }finally{if(s.generation===generation)s.loading=false}
 }
 function stop(){
  window.ShowDraw.stop();window.GNHSteps.stop();
  const s=current;current=null;
  if(s?.frame)cancelAnimationFrame(s.frame);
  silence(s);delete document.body.dataset.film;
 }
 function soundChanged(){
  const s=current;if(!s)return;
  if(s.phase==='done'){if(window.ShowDraw.active())window.ShowDraw.soundChanged();else window.GNHSteps.soundChanged();return}
  silence(s);s.blocked=false;updateSoundIcon(s);
  if(sound)schedule(s,true);
 }
 actions.filmSound=()=>{
  if(current?.blocked&&sound){silence(current);schedule(current,true)}
  else actions.sound();
 };
 function mount(){
  const cast=(room.showCast||room.players).map(({id,name,avatar,title})=>({id,name,avatar,title}));
  const timing=ShowStage.timing(cast.length);
  const s=current={cast,timing,code:room.code,key:launchKey(),epoch:room.startAt,duration:base+timing.end,
   phase:'',sources:[],generation:0,origin:null,loading:false,blocked:false,frame:0,rendered:false};
  $('main').insertAdjacentHTML('beforeend','<canvas id="introScreen" aria-label="Выход участников" hidden></canvas><button type="button" class="round" data-act="filmSound" id="filmSound" hidden></button><span id="introLive" aria-live="polite"></span>');
  s.canvas=$('introScreen');s.ctx=s.canvas.getContext('2d');
  updateSoundIcon(s);
  if(elapsed(s)<s.duration)schedule(s);
 }
 function draw(s,t){
  const canvas=s.canvas;
  const k=Math.min(window.devicePixelRatio||1,2,1920/Math.max(1,innerWidth,innerHeight));
  const w=Math.max(1,Math.round(innerWidth*k)),h=Math.max(1,Math.round(innerHeight*k));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(artLoaded&&s.ctx){
   ShowStage.render(s.ctx,w,h,t,s.cast,art,reduce.matches);
   s.rendered=true;
  }
  const i=Math.floor((t-s.timing.first)/s.timing.bar);
  if(i>=0&&s.announced!==i){
   s.announced=i;
   const p=s.cast[i];
   $('introLive').textContent=p?[p.name,ShowCast.titles[p.title]?.name].filter(Boolean).join(' · '):i===s.cast.length?'Участники шоу':'Сегодня победа важнее принципов.';
  }
 }
 function advance(s,t){
  const next=phase(t,s.duration);
  if(next!==s.phase){
   s.phase=next;
   if(next==='metal'||next==='intro')document.body.dataset.film=next;
   else delete document.body.dataset.film;
   const burst=$('launchBurst');
   if(next==='metal')burst.style.cssText='--elapsed:-'+Math.max(0,Math.round(t*1000))+'ms';
   burst.hidden=next!=='metal';
   $('countdownScene').hidden=next==='metal'||next==='intro';
   $('filmSound').hidden=next!=='metal'&&next!=='intro';
   s.canvas.hidden=next!=='intro';
   if(isHost()){$('cancel').hidden=next!=='count';$('reset').hidden=next!=='done'}
   if(next==='intro'||next==='done')event('gnh:lobby-ready',s,launchedOnce);
   if(next==='done'){
    silence(s);
    $('countdownScene').hidden=true;
    if(isHost())$('reset').hidden=true;
    event('gnh:intro-ended',s,finishedOnce);
    if(!window.ShowDraw.tick())window.GNHSteps.start(s);
   }
  }
  if(next==='count'){
   const n=Math.ceil(-t);
   $('progress').style.strokeDashoffset=String(100-Math.min(100,-100*t/room.settings.seconds));
   if($('count').textContent!==String(n)){$('count').textContent=String(n);tone(n<=3?660:520,.13)}
  }
  if(next==='intro'&&(s.lastPaint===undefined||t-s.lastPaint>.007)){s.lastPaint=t;draw(s,Math.max(0,t-base))}
 }
 function tick(){
  const s=current;if(!s)return;if(s.phase==='done'){if(!window.ShowDraw.tick())window.GNHSteps.tick();return}
  // Привязка к серверным часам. Небольшой сетевой джиттер не перезапускает проигрывание.
  const real=elapsed(s);
  if(sound&&s.origin!==null&&audio){
   if(audio.state!=='running'){silence(s);s.blocked=true;updateSoundIcon(s)}
   else if(Math.abs(audio.currentTime-s.origin-real)>.145)schedule(s);
  }
  const t=s.origin!==null?audio.currentTime-s.origin:real;
  advance(s,t);
  if(current===s&&s.phase!=='done'&&!s.frame&&typeof requestAnimationFrame==='function'){
   s.frame=requestAnimationFrame(()=>{s.frame=0;if(current===s)tick()});
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&current){
   if(sound&&current.blocked){silence(current);schedule(current)}
   tick();
  }
 });
 return {tick,stop,mount,soundChanged,phase};
})();
