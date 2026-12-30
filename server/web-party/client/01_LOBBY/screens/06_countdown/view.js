const launchDuration=8000;
const launched=new Set(),launchSounds=new Set();
let launchAudioElement,launchBufferPromise;
function launchKey(){return room.code+':'+room.startAt}
function stopLaunchTrack(){
 try{launchAudioElement?.pause();if(launchAudioElement)launchAudioElement.currentTime=0}catch{}
}
function ensureLaunchBuffer(){
 if(launchBufferPromise)return launchBufferPromise;
 try{
  audio??=new AudioContext();
  launchBufferPromise=fetch(asset('assets/metal_logo_gnh_8s.mp3'))
   .then(r=>r.ok?r.arrayBuffer():Promise.reject())
   .then(buf=>audio.decodeAudioData(buf.slice(0)))
   .catch(()=>null);
 }catch{launchBufferPromise=Promise.resolve(null)}
 return launchBufferPromise;
}
function playLaunchTrack(){
 if(!sound)return;
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
 ensureLaunchBuffer().then(buffer=>{
  if(!sound)return;
  if(buffer&&audio){
   try{
    const source=audio.createBufferSource(),gain=audio.createGain();
    gain.gain.value=.96;source.buffer=buffer;source.connect(gain);gain.connect(audio.destination);source.start(0);return;
   }catch{}
  }
  try{
    launchAudioElement??=new Audio(asset('assets/metal_logo_gnh_8s.mp3'));
    launchAudioElement.pause();launchAudioElement.currentTime=0;launchAudioElement.volume=.96;
    const p=launchAudioElement.play();if(p?.catch)p.catch(()=>{});
  }catch{}
 }).catch(()=>{});
}
function showBurst(){
 return `<div id="launchBurst" class="launchBurst" hidden aria-hidden="true"><div class="burstRays"></div><div class="burstRing ringOne"></div><div class="burstRing ringTwo"></div><div class="burstGates"><i></i><i></i></div><div class="burstCards">${Array.from({length:7},(_,i)=>`<i style="--i:${i};--x:${(i-3)*20}vw;--r:${(i-3)*26}deg">${icon(i===3?'crown':i%2?'epic':'diamond',40)}</i>`).join('')}</div><div class="burstShards">${Array.from({length:32},(_,i)=>`<i style="--angle:${i*11.25}deg;--reach:${30+(i*17)%40}vmax;--spin:${i%2?145:-130}deg;--size:${5+(i*7)%17}px"></i>`).join('')}</div><div class="burstWord"><div class="eyebrow">Большая игра начинается</div><strong>НЕ ПО<span>ПРАВИЛАМ</span></strong><div class="burstLine"></div><p>Сегодня победа важнее принципов.</p></div></div>`;
}
pages.countdown=()=>{
 if(!window.GNHSequence)ensureLaunchBuffer();
 return `<section class="showcase countdown" id="countdownScene">
<div class="eyebrow">Не по правилам</div>
<h1 id="countLabel">До начала шоу</h1>
<div class="dial"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="141" stroke="#7999bb44" fill="none" stroke-width="2"/><circle cx="150" cy="150" r="135" stroke="#efcc85" fill="none" stroke-dasharray="1 9.6" stroke-width="7"/><circle id="progress" cx="150" cy="150" r="119" stroke="#ffda87" fill="none" pathLength="100" stroke-dasharray="100" stroke-linecap="round" stroke-width="5"/></svg>
<strong id="count" role="timer"></strong></div>
<div id="readyEmblem" hidden>${icon('crown',72)}</div>
<div class="cast">${room.players.map(p=>mask(p.avatar)).join('')}</div>
<p id="bridge" hidden>Сцена открыта. Всё готово к началу игры.</p>
${isHost()?'<button class="sub" data-act="cancel" id="cancel">Отменить старт</button><button class="primary" data-act="reset" id="reset" hidden>Вернуться в комнату</button>':''}
</section>${showBurst()}`;
};
function tick(){
 if(view!=='countdown'||!room||!room.startAt)return;
 if(window.GNHSequence)return window.GNHSequence.tick();
 const elapsed=Date.now()+offset-room.startAt;
 const left=Math.max(0,-elapsed),n=Math.ceil(left/1000);
 $('progress').style.strokeDashoffset=String(Math.max(0,100-left/(room.settings.seconds*10)));
 if($('count').textContent!==(n?String(n):'0')){
  $('count').textContent=n?String(n):'0';
  if(n)tone(n<=3?660:520,.13);
 }
 if(n)return;
 const key=launchKey();
 $('countLabel').textContent='Шоу начинается!';
 if(isHost())$('cancel').hidden=true;
 const burst=$('launchBurst');
 if(elapsed<launchDuration){
  if(burst.hidden){burst.style.cssText=`--elapsed:-${Math.max(0,elapsed)}ms`;burst.hidden=false;}
  if(!launchSounds.has(key)){
   launchSounds.add(key);
   playLaunchTrack();
  }
  return;
 }
 burst.hidden=true;
 stopLaunchTrack();
 $('countdownScene').dataset.phase='ready';
 $('readyEmblem').hidden=false;$('bridge').hidden=false;
 if(isHost())$('reset').hidden=false;
 if(!launched.has(key)){
  launched.add(key);
  window.dispatchEvent(new CustomEvent('gnh:lobby-ready',{detail:{code:room.code,players:room.players}}));
 }
}
