'use strict';
// Ночной приём, позывные разведки и удары часов.
window.VeilAudio=(()=>{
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
   const b=beat++%64,t=next,tense=key==='accuse',r=[130.81,103.83,87.31,98,130.81,116.54,87.31,98][b>>3];
   const i=b%8,f=r*[1,1.5,2,2.378,2,1.5,2.245,1.5][i];
   if(!i){note(r/2,r/2,t,2.1,.07,'triangle');note(r,r*.998,t,2.1,.026)}
   if(!(i%2)||tense){note(f,f,t,.33,.021,'triangle');note(580,250,t,.033,.016)}
   if(i===3||i===6){note(f*2,f*2.002,t,1.45,.012);note(f*3,f*3,t,.4,.006)}
   if(i===0||i===5)note(91,42,t,.13,.048);
   next+=tense?.17:.248;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='midnight'){
   for(let j=0;j<3;j++)for(const [i,f] of [130.81,261.63,392,539].entries())note(f,f,t+j*.73,2.7,.068/(i+1));
   return;
  }
  if(k==='snapshot'||k==='accuse'){[196,392,588,809].forEach((f,i)=>note(f,f,t,2.2,.045/(i+1)));return}
  if(k==='tap')return note(650,430,t,.078,.031);
  if(k==='pulse'){note(270,110,t,.16,.069);return note(870,690,t,.145,.028)}
  if(k==='confirm'){note(109,28,t,.32,.11);return note(146,73,t+.1,.33,.06)}
  if(k==='letter'){note(660,660,t,.3,.025);return note(880,880,t+.08,.39,.025)}
  if(k==='results'){[293.66,349.23,440,587.33,880,1174.66].forEach((f,i)=>note(f,f,t+.107*i,1.38,.05,'triangle'));return}
  note(293.66,293.66,t,.61,.039);note(440,440,t+.09,.63,.035);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
