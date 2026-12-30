'use strict';
// Две мелодические линии и звуки совпадения.
window.LogicAudio=(()=>{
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
  while(next<ctx.currentTime+.15){
   const b=beat++%64,root=[110,130.813,87.307,97.999][b>>4];
   const pulse=key==='pair'||key==='guess',t=next;
   if(b%8===0){
    note(root/2,root/2,t,2.1,.052,'triangle');
    for(const f of [1,1.5,2.003])note(root*f,root*f,t,3.5,.015);
   }
   if(b%4===0)note(120,39,t,.27,pulse?.07:.038);
   if(b%4===1||b%8===7){
    const f=root*[3,4,4.76,3,2,4,3,6][b>>2&7];note(f,f,t,.82,.024,'triangle');note(2*f,f*2.005,t+.18,1.2,.009);
   }
   if(pulse&&b%2===0)note(1200,480,t,.056,.018);
   next+=pulse?.218:.28;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='tap')return note(510,290,t,.1,.041);
  if(k==='tick')return note(830,660,t,.12,.038);
  if(k==='miss'){note(277,220,t,.8,.07);note(196,147,t+.21,1,.06);return}
  if(k==='pair'){note(86,420,t,.9,.09);note(698,699,t+.52,1.6,.044);return}
  if(k==='hit'||k==='results'){
   note(178,47,t,.53,.18);
   [261.63,392,523.25,659.25,784,1046.5].forEach((f,i)=>note(f,f,t+.08*i,1.35,.055,'triangle'));return;
  }
  note(330,330,t,.52,.042);note(494,494,t+.09,.61,.032);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
