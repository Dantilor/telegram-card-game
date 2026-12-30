'use strict';
// Басовый пульс арены и сигналы траектории.
window.CoreAudio=(()=>{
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
   const b=beat++%64,root=[82.407,61.735,73.416,55][b>>4];
   const pulse=key==="choose"||key==="move",t=next;
   if(b%8===0){
    note(root/2,root/2,t,2.1,.052,'triangle');
    for(const f of [1,1.5,2.003])note(root*f,root*f,t,3.5,.015);
   }
   if(b%4===0)note(153,44,t,.27,pulse?.07:.038);
   if(b%4===1||b%8===7){
    const f=root*[3,6,8,6,4,6,8,12][b>>2&7];note(f,f,t,.82,.024,'triangle');note(2*f,f*2.005,t+.18,1.2,.009);
   }
   if(b%8===3||b%8===6)note(183,64,t,.18,pulse?.085:.03);
   if(pulse&&b%2===0)note(1200,480,t,.056,.018);
   next+=pulse?.16:.235;
  }
 }
 function flight(effect,hit,fast){
  if(!enabled||!bus)return;
  const t=ctx.currentTime,dt=fast?.12:.61;
  note(178,39,t,.27,.12);note(150,510,t,dt,.041,"triangle");
  if(effect==="portal"){note(920,125,t+dt,.31,.043);note(140,920,t+1.6*dt,.45,.042)}
  if(effect==="boost")note(240,990,t+dt,.35,.046,"triangle");
  if(hit)[329.63,493.88,659.26,987.77,1318.51].forEach((f,i)=>note(f,f,t+dt*2+.08*i,1.3,.061));
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='pulse'){note(116,51,t,.19,.12);note(750,290,t,.078,.03,'triangle');return}
  if(k==='confirm'){note(275,555,t,.24,.046,'triangle');note(830,830,t+.085,.44,.03);return}
  if(k==='tap')return note(720,360,t,.1,.041);
  if(k==='tick')return note(830,660,t,.12,.038);
  if(k==='miss'){note(277,220,t,.8,.07);note(196,147,t+.21,1,.06);return}
  if(k==="freeze"){note(86,420,t,.9,.09);note(698,699,t+.52,1.6,.044);return}
  if(k==='hit'||k==='results'){
   note(178,47,t,.53,.18);
   [293.66,440,587.33,698.46,880,1174.66].forEach((f,i)=>note(f,f,t+.08*i,1.35,.055,'triangle'));return;
  }
  note(330,330,t,.52,.042);note(494,494,t+.09,.61,.032);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue,flight};
})();
