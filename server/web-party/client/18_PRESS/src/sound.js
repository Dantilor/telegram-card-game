'use strict';
// Ночная редакция. Размеренный ритм под тихий стук клавиш.
window.PressAudio=(()=>{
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
   const b=beat++%64,t=next,i=b%8,r=[98,116.54,130.81,146.83,98,87.31,77.78,73.42][b>>3],vol=key==='write'?.46:1;
   if(!i||i===5){
    const f=i?r*1.5:r;
    note(f,f*.996,t,.89,vol*.041,'triangle');note(f/2,f/2,t,.7,vol*.036);
   }
   if(i===2||i===6)for(const h of [2.378,3,3.56])note(r*h,r*h,t,1.1,vol*.012);
   if(i===4||i===1){note(860,320,t,.036,vol*.023);note(210,130,t+.017,.07,vol*.02)}
   if(b%16===14)note(r*4,r*4,t,1.3,vol*.014);
   next+=.263;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='tap')return note(510,290,t,.07,.026);
  if(k==='tick')return note(780,770,t,.09,.028);
  if(k==='key'){note(855,320,t,.04,.034);return note(182,122,t+.02,.084,.045)}
  if(k==='confirm')return note(152,64,t,.32,.068);
  if(k==='reveal'){note(185,38,t+.1,.44,.17);note(630,118,t+.11,.108,.072)}
  const notes={vote:[392,784],result:[196,293.66,392,493.88,587,784],reveal:[196,293.66,587],write:[784,1174.66]}[k]||[196,293.66];
  notes.forEach((f,i)=>note(f,f,t+.105*i,.91,.042,'triangle'));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
