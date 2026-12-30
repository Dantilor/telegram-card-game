'use strict';
// Выставка. Приглушаем музыку во время устных выступлений.
window.ExpoAudio=(()=>{
 let ctx,bus,beat=0,next=0,timer,key='',enabled=false;
 function note(hz,finish,t,dur,vol,wave='sine'){
  if(!bus||!enabled)return;
  const src=ctx.createOscillator(),gain=ctx.createGain();
  src.type=wave;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(finish,t+dur);
  gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.009);gain.gain.exponentialRampToValueAtTime(.00001,t+dur);
  src.connect(gain);gain.connect(bus);src.start(t);src.stop(t+dur+.02);
 }
 function unlock(){
  if(!window.AudioContext||document.hidden)return;
  try{
   ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   if(!bus){bus=ctx.createGain();bus.connect(ctx.destination);next=ctx.currentTime;timer=setInterval(loop,95)}
  }catch{}
 }
 function stop(){
  enabled=false;clearInterval(timer);key='';
  if(bus){const old=bus;bus=null;old.gain.setTargetAtTime(0,ctx.currentTime,.018);setTimeout(()=>old.disconnect(),160)}
 }
 function scene(k,on){
  if(!on||document.hidden){if(bus)stop();return}
  enabled=true;key=k;if(!bus)unlock();
 }
 function loop(){
  if(!enabled||!bus||ctx.state!=='running')return;
  next=Math.max(next,ctx.currentTime);
  while(next<ctx.currentTime+.14){
   const b=beat++%64,t=next,i=b%8,r=[130.81,164.81,174.61,146.83,130.81,110,146.83,98][b>>3],vol=['pitch','question'].includes(key)?.1:1;
   if([0,3,6].includes(i)){
    const f=i===3?r*.75:r;
    note(f,f*.996,t,.5,vol*.048,'triangle');
    note(f/2,f/2,t,.46,vol*.036);
   }
   if(i===2||i===5)for(const h of [2,3,4.5])note(r*h,r*h,t,.65,vol*.014);
   if(i===4||i===1)note(700,300,t,.048,vol*.012);
   if(b%16===14)note(r*4,r*4,t,1.3,vol*.016);
   next+=.255;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='tap')return note(510,290,t,.07,.026);
  if(k==='tick')return note(780,770,t,.09,.028);
  if(k==='coin'){note(988,988,t,.17,.047);return note(1318,1318,t+.06,.4,.03)}
  if(k==='confirm')return note(152,64,t,.32,.068);
  const notes={invest:[392,523,659,784],result:[261,392,523,659,784,1046],pitch:[392,523,784],question:[659,523]}[k]||[261,392];
  notes.forEach((f,i)=>note(f,f,t+.105*i,.91,.042,'triangle'));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
