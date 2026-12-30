'use strict';
// Вальс клуба, печать и звон монет.
window.PactAudio=(()=>{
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
   const b=beat++%48,t=next,low=key==='talk'?.48:1;
   const [r,third]=[[146.83,1.189],[110,1.26],[116.54,1.26],[130.81,1.26],[146.83,1.189],[98,1.189],[110,1.26],[110,1.26]][Math.floor(b/6)];
   if(b%6===0){
    note(r/2,r/2,t,1.6,.057*low,'triangle');note(r,r*.998,t,1.5,.024*low);
    note(113,44,t,.26,.034*low);
   }
   if(b%6===2||b%6===4)for(const m of [third,1.5,2])note(r*m,r*m,t,.6,.015*low,'triangle');
   if(b%3===0||b%6===5){
    const y=r*[3,4,third*2,3,2,third*2][b%6];
    note(y,y,t,.86,.021*low);note(y*2,y*2.002,t,.3,.006*low);
   }
   if(key==='decide'&&b%2===0)note(700,300,t,.054,.03);
   next+=key==='decide'?.17:.242;
  }
 }
 function reveal(broken){
  if(!bus||!enabled)return;
  const t=ctx.currentTime;
  note(152,38,t,.52,.11);note(115,34,t+.24,.45,.095);
  const chord=broken?[329.63,311.13,220,146.83]:[293.66,440,587.33,880];
  chord.forEach((f,i)=>note(f,f,t+.18+i*.105,1.35,.052,'triangle'));
  if(!broken)for(let i=0;i<5;i++)note(1550+i*103,1550+i*103,t+.64+i*.054,.49,.024);
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='tap')return note(650,430,t,.078,.031);
  if(k==='tick')return note(910,650,t,.118,.043);
  if(k==='pulse'){note(270,110,t,.16,.069);return note(870,690,t,.145,.028)}
  if(k==='confirm'){note(109,28,t,.32,.11);return note(146,73,t+.1,.33,.06)}
  if(k==='letter'){note(660,660,t,.3,.025);return note(880,880,t+.08,.39,.025)}
  if(k==='results'){[293.66,349.23,440,587.33,880,1174.66].forEach((f,i)=>note(f,f,t+.107*i,1.38,.05,'triangle'));return}
  note(293.66,293.66,t,.61,.039);note(440,440,t+.09,.63,.035);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue,reveal};
})();
