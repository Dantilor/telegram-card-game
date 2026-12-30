'use strict';
// Клуб. Мягкий бас и синкопы. При разговоре приглушаем фон.
window.ProvAudio=(()=>{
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
   const b=beat++%64,t=next,i=b%8,r=[110,110,146.83,155.56,130.81,98,92.5,82.41][b>>3],vol=key==='talk'?.18:1;
   if(!i||i===5){
    const f=i?r*.75:r;
    note(f,f*.996,t,1.3,vol*.043,'triangle');
    note(f/2,f/2,t,.87,vol*.049);
   }
   if(i===2||i===7)for(const h of [2.378,3,3.56])note(r*h,r*h,t,.86,vol*.012);
   if(i===4||i===1)note(700,300,t,.048,vol*.012);
   if(b%16===14)note(r*4,r*4,t,1.3,vol*.016);
   next+=.305;
  }
 }
 function cue(k){
  if(!enabled||!bus)return;
  const t=ctx.currentTime;
  if(k==='tap')return note(510,290,t,.07,.026);
  if(k==='tick')return note(780,770,t,.09,.028);
  if(k==='pulse'){note(270,110,t,.16,.054);return note(870,690,t,.145,.022)}
  if(k==='confirm')return note(152,64,t,.32,.068);
  const notes={switch:[440,330,660],result:[220,329.63,440,523.25,659.26],talk:[330,440],review:[660,440,220]}[k]||[220,329.63];
  notes.forEach((f,i)=>note(f,f,t+.115*i,.91,.042,'triangle'));
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
