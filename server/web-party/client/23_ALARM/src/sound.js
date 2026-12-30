'use strict';
// Пульс маяка не зависит от выбора игроков.
window.AlarmAudio=(()=>{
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
   const b=beat++%64,t=next,i=b%8,r=[82.41,82.41,98,87.31,110,82.41,73.42,65.41][b>>3],live=key==='place'||key==='swap';
   if(!i){note(r/2,r/2,t,1.9,.064,'triangle');note(r,r*.997,t,1.65,.03)}
   if(live&&(i===0||i===4)){note(112,38,t,.23,.09);note(98,45,t+.16,.17,.052)}
   if(i===2||i===6)note(r*3,r*3,t,.5,.017,'triangle');
   if(i===4||i===1)note(820,270,t,.045,.013);
   if(b%16===17)note(r*4,r*4,t,1.3,.016);
   next+=live?.22:.35;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='seal'){note(116,40,t,.34,.11);note(1250,92,t,.09,.04);return}
  if(k==='place'){note(392,585,t,.24,.036,'triangle');note(110,40,t,.45,.095);return}
  if(k==='fall'){
   for(let j=0;j<6;j++){
    const at=t+j*.084;
    note(770-j*54,160,at,.063,.046,'triangle');note(1980-j*83,450,at,.034,.02);
   }
   note(150,47,t+.5,.48,.12);return
  }
  if(k==='tap')return note(510,290,t,.07,.026);
  if(k==='tick')return note(780,770,t,.09,.028);
  if(k==='confirm')return note(152,64,t,.32,.068);
  if(k==='reveal'){note(151,28,t,.86,.17);note(910,90,t,.27,.039,'triangle')}
  const notes={talk:[164.81,246.94,329.63],result:[220,329.63,440,523,659,880],reveal:[110,164.81,220,329.63]}[k]||[110,220];
  notes.forEach((f,i)=>note(f,f,t+.105*i,1.35,.043,'triangle'));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
