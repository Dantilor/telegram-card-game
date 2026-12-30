'use strict';
// Пульс студии, обратный отсчёт и акценты. Ни записи, ни доступа к микрофону.
window.ImprovAudio=(()=>{
 let ctx,bus,beat=0,next=0,timer,key='',enabled=false;
 function note(hz,finish,t,dur,vol,wave='sine'){
  if(!bus||!enabled)return;
  const src=ctx.createOscillator(),gain=ctx.createGain();
  src.type=wave;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(finish,t+dur);
  gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.009);gain.gain.exponentialRampToValueAtTime(.00001,t+dur);
  src.connect(gain);gain.connect(bus);src.start(t);src.stop(t+dur+.02);
 }
 function loop(){
  if(!ctx||ctx.state!=='running'||!enabled)return;
  next=Math.max(next,ctx.currentTime);
  while(next<ctx.currentTime+.19){
   const b=beat++%64,root=[110,87.307,130.813,97.999][b>>4],talk=key==='talk';
   if(b%4===0)note(root*.5,root*.5,next,1.3,talk?.024:.05,'triangle');
   if(b%8===0)for(const m of [1,1.5,2.01])note(root*m,root*m,next,2.6,talk?.006:.014);
   if(!talk&&b%2===0){const f=root*[2,3,4,3,6,4,3,4][(b>>1)%8];note(f,f,next,.59,.017,'triangle')}
   if(b%4===0)note(135,41,next,.24,talk?.028:.065);
   next+=key==='prep'?.22:.295;
  }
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
 function cue(k){
  if(!bus||!enabled)return;
  const t=ctx.currentTime;
  if(k==='hit'){
   // Два отчётливых сигнала в диапазоне динамика телефона.
   note(205,65,t,.6,.23);
   [830,1109].forEach((f,i)=>{
    const at=t+i*.23;
    note(f*.93,f,at,.52,.34,'triangle');
    note(f*1.5,f*1.5,at+.016,.47,.21);
   });
  }
  else if(k==='results')[220,330,440,554,659,880].forEach((f,i)=>note(f,f,t+.08*i,1.3,.085,'triangle'));
  else if(k==='tick')note(790,600,t,.11,.08);
  else if(k==='tap')note(610,350,t,.09,.055);
  else {note(554,554,t,.3,.06);note(830,830,t+.085,.43,.075)}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
