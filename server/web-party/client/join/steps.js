// 03. Правила. Часы управляют анимацией, номер главы меняется только при действии игрока.
window.GNHSteps=(()=>{
 const B=RulesBook,art={},reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const names=['stage','avatars','titles-a','titles-b','crown','token0','token1','token2','token3','token4'];
 const load=Promise.all(names.map(async n=>{
   if(window.gnhWarmup) await window.gnhWarmup;
   const img=new Image();img.src=window.GNHMedia?.[n]||'01_LOBBY/assets/'+n+'.png';
   await img.decode();art[n]=img;
 }));
 let loaded=false,broken=false;
 load.then(()=>loaded=true,()=>broken=true);
 let live=null,decoded,owner;
 function tracks(ctx){
  if(owner===ctx&&decoded)return decoded;
  owner=ctx;
  decoded=Promise.all(['score','foley'].map(name=>{
   if(window.gnhDecode)return window.gnhDecode(ctx,window.RulesAudio[name]);
   const raw=atob(window.RulesAudio[name]),data=new Uint8Array(raw.length);
   for(let j=0;j<data.length;j++)data[j]=raw.charCodeAt(j);
   return ctx.decodeAudioData(data.buffer)
  })).catch(e=>{decoded=null;throw e});
  return decoded
 }
 const startAt=i=>B.chapters[i]?.at??B.duration;
 const span=i=>startAt(i+1)-startAt(i);
 const age=s=>Math.max(0,(Date.now()-s.began)/1000);
 // Последние 80 мс плавно смешиваем с началом этого же музыкального фрагмента.
 // Эффекты на удержании не повторяем. В финале оставляем вступление до последнего аккорда.
 function bed(ctx,music,i){
  const hz=music.sampleRate,first=Math.round(startAt(i)*hz),n=Math.round((i===4?5:span(i))*hz),fade=Math.round(hz*.08);
  if(!ctx.createBuffer||!music.getChannelData)return music;
  const buf=ctx.createBuffer(music.numberOfChannels,n,hz);
  for(let ch=0;ch<music.numberOfChannels;ch++){
   const to=buf.getChannelData(ch);to.set(music.getChannelData(ch).subarray(first,first+n));
   for(let j=0;j<fade;j++){
    const q=.5-.5*Math.cos(Math.PI*j/fade);to[n-fade+j]=to[n-fade+j]*(1-q)+to[j]*q;
   }
  }
  return buf;
 }
 function fade(src,g){
  try{
   const t=audio.currentTime;
   g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.016);
   src.stop(t+.085)
  }catch{try{src.stop()}catch{}}
 }
 function silence(s){
  if(!s)return;
  s.generation++;
  for(const [src,g] of s.sources)fade(src,g);
  s.sources=[]
 }
 // На экранах готовности продолжается музыкальный такт последней главы.
 // Отдельные эффекты главы затихают и больше не повторяются.
 function hold(s,previous){
  const bg=s.sources.find(([src])=>src.loop);
  if(previous!==s.index||!bg||audio?.state!=='running'){
   schedule(s,true);return
  }
  for(const pair of s.sources)if(pair!==bg)fade(...pair);
  s.sources=[bg];
  const gain=bg[1].gain,t=audio.currentTime;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
  else gain.cancelScheduledValues(t);
  gain.setTargetAtTime(.48,t,.16)
 }
 function soundButton(){
  if(!live)return;
  const b=$('lessonSound'),on=sound&&!live.blocked;
  b.setAttribute('aria-label',on?'Выключить звук':'Включить звук');
  b.innerHTML=icon(on?'sound':'mute');b.className='round'+(live.blocked&&sound?' unlock':'')
 }
 async function schedule(s,gesture=false){
  silence(s);
  if(!sound)return;
  const g=s.generation;
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)();
   if(audio.state!=='running'){
    s.blocked=true;soundButton();
    if(!gesture)return;
    await audio.resume()
   }
   const [music,effects]=await tracks(audio);
   if(live!==s||g!==s.generation||!sound)return;
   s.blocked=false;soundButton();
   const i=s.index,from=startAt(i),d=span(i),a=age(s),when=audio.currentTime+.025;
   const voice=(buffer,level)=>{
    const src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=buffer;src.connect(gain);gain.connect(audio.destination);
    gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(level,when+.034);
    s.sources.push([src,gain]);return [src,gain]
   };
   const loop=bed(audio,music,i),len=i===4?5:d;
   const reading=s.mode==='read';
   const [bg,level]=voice(loop,reading?(a>len-.4?.37:.89):.48);
   bg.loop=true;bg.loopStart=.08;bg.loopEnd=len;
   if(reading)level.gain.setTargetAtTime(.37,when+Math.max(.05,len-a-.52),.28);
   bg.start(when,a<len?a:.08+(a-len)%(len-.08));
   if(reading&&a<d-.18){
    const [fx,v]=voice(effects,1);
    v.gain.setTargetAtTime(0,when+d-a-.145,.024);
    fx.start(when,from+a,d-a-.012)
   }
  }catch{
   if(s===live&&g===s.generation){silence(s);s.blocked=true;soundButton()}
  }
 }
 function emit(s,kind){
  window.dispatchEvent(new CustomEvent('gnh:rules-'+kind,{detail:{code:s.code,startAt:s.epoch,players:s.cast.map(p=>({...p})),reason:s.reason}}))
 }
 function refresh(){
  const s=live;if(!s||s.mode!=='sent')return;
  const count=room.players.filter(p=>p.bot||p.rulesReady).length,all=count===room.players.length;
  $('lessonStatus').textContent=all?'Все готовы к первому испытанию':'Готовы '+count+' из '+room.players.length+' · Ждём остальных';
  $('lessonReset').hidden=!isHost();$('lessonExit').hidden=isHost();
 }
 function tick(){
  const s=live;if(!s)return;
  if(broken){$('lessonLive').textContent='Не удалось открыть правила. Можно пропустить.';$('tapHint').textContent='Не удалось загрузить сцену';return}
  if(!loaded)return;
  const {canvas:c,ctx}=s;
  const k=Math.min(window.devicePixelRatio||1,2.4,1920/Math.max(1,innerWidth,innerHeight));
  const w=Math.max(1,Math.round(k*innerWidth)),h=Math.max(1,Math.round(k*innerHeight));
  const ageNow=age(s),a=reduce.matches?0:ageNow,dt=Date.now()-s.paint;
  if(s.paint!==null&&c.width===w&&c.height===h&&(reduce.matches||dt<(a>4?33:15)))return;
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  s.paint=Date.now();
  // Останавливаем монтаж до затемнения, но свет и частицы продолжают двигаться.
  const cursor=startAt(s.index)+Math.min(a,span(s.index)-.77);
  RulesStage.draw(ctx,w,h,art,cursor,s.cast,s.mode==='read'?'play':s.mode,reduce.matches,startAt(s.index)+a);
  if(!reduce.matches&&!s.timer&&typeof requestAnimationFrame==='function'){
   s.timer=requestAnimationFrame(()=>{s.timer=0;if(live===s)tick()})
  }
 }
 function show(s,index,mode='read'){
  if(live!==s)return;
  const previous=s.index;
  s.index=index;s.mode=mode;s.began=Date.now();s.paint=null;
  const read=mode==='read',last=index===B.chapters.length-1,chapter=B.chapters[index];
  const msg=last?'Нажми на экран, чтобы завершить':'Нажми на экран, чтобы продолжить';
  $('tapRule').hidden=!read;$('tapHint').textContent=msg;$('tapRule').setAttribute('aria-label',msg);
  $('lessonSkip').hidden=!read;$('lessonBack').hidden=!read||index===0;
  $('lessonDecision').hidden=read;
  $('lessonReady').hidden=mode!=='ready';$('lessonReplay').hidden=mode!=='ready';
  $('lessonStatus').hidden=mode!=='sent';$('lessonReset').hidden=true;$('lessonExit').hidden=true;
  $('lessonLive').textContent=read?'Правило '+(index+1)+'. '+chapter.title+'. '+chapter.text.join(' ')+(index===2?' Усиление стоит 2, саботаж 3, защита 2 влияния.':''):mode==='ready'?'Подтверди готовность':'Ты в игре';
  document.body.dataset.rule=read?String(index+1):mode;
  s.canvas.dataset.chapter=String(index+1);
  if(read)s.reason='finished';
  soundButton();refresh();tick();
  if(read)schedule(s);else hold(s,previous);
 }
 function end(s,reason){
  s.reason=reason;
  show(s,4,'ready');emit(s,'ended')
 }
 actions.lessonNext=()=>{
  const s=live;if(!s||s.mode!=='read'||!loaded||age(s)<.33)return;
  if(s.index<4)show(s,s.index+1);else end(s,'finished')
 };
 actions.lessonBack=()=>{if(live?.mode==='read'&&live.index)show(live,live.index-1)};
 actions.lessonSkip=()=>{if(live?.mode==='read')end(live,'skipped')};
 actions.lessonReplay=()=>{if(live?.mode==='ready')show(live,0)};
 actions.lessonReady=async()=>{
  const s=live;if(!s||s.mode!=='ready'||s.sending)return;
  s.sending=true;
  try{
   const r=await request('rulesReady',{startAt:s.epoch});
   if(live!==s)return;
   if(r.gone){clearRoom();return}
   accept(r);show(s,4,'sent');emit(s,'ready')
  }finally{s.sending=false}
 };
 function soundChanged(){
  if(!live)return;
  live.blocked=false;soundButton();schedule(live,true)
 }
 actions.lessonSound=()=>{
  if(!live)return;
  if(sound&&live.blocked)soundChanged();else actions.sound()
 };
 function stop(){
  const s=live;if(!s)return;
  live=null;
  if(s.timer)cancelAnimationFrame(s.timer);silence(s);
  delete document.body.dataset.rule;
 }
 function start(source){
  stop();
  document.body.dataset.film='rules';
  $('main').insertAdjacentHTML('beforeend',`<section id="lesson">
  <canvas id="ruleCanvas" aria-hidden="true"></canvas>
  <button type="button" id="tapRule" data-act="lessonNext"><span id="tapHint"></span></button>
  <div id="lessonControls">
   <button id="lessonBack" type="button" class="round" data-act="lessonBack" aria-label="Предыдущее правило">${icon('back')}</button>
   <div><button id="lessonSkip" type="button" class="small" data-act="lessonSkip">Пропустить</button><button id="lessonSound" class="round" type="button" data-act="lessonSound"></button></div>
  </div>
  <div id="lessonDecision" hidden>
   <button id="lessonReady" class="primary" data-act="lessonReady">Я готов</button>
   <button id="lessonReplay" class="small" data-act="lessonReplay">Повторить правила</button>
   <p role="status" id="lessonStatus" hidden></p>
   <button class="sub" id="lessonReset" data-act="reset" hidden>Вернуться в комнату</button>
   <button class="sub" id="lessonExit" data-act="leave" hidden>Выйти из комнаты</button>
  </div>
  <span id="lessonLive" aria-live="polite"></span>
  </section>`);
  const canvas=$('ruleCanvas'),s=live={canvas,ctx:canvas.getContext('2d'),code:source.code,epoch:source.epoch,cast:source.cast,blocked:false,sources:[],timer:0,generation:0};
  if(me()?.rulesReady)show(s,4,'sent');else show(s,0)
 }
 document.addEventListener('keydown',e=>{
  if(!live||live.mode!=='read'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||$('modal').open)return;
  const button=e.target?.closest?.('button');
  if(button&&!button.hidden&&button.id!=='tapRule'&&(e.code==='Space'||e.code==='Enter'))return;
  if(['Space','Enter','ArrowRight','ArrowLeft'].includes(e.code)){
   e.preventDefault();dispatch(e.code==='ArrowLeft'?'lessonBack':'lessonNext')
  }
 });
 document.addEventListener('visibilitychange',()=>{
  if(!live||document.hidden)return;
  live.paint=null;tick();
  if(sound&&audio?.state!=='running'){live.blocked=true;soundButton()}
 });
 return {start,stop,refresh,soundChanged,tick};
})();
