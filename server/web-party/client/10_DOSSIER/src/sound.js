'use strict';
// Музыка галереи и печать.
window.DossierAudio=(()=>{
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
   const b=beat++%64, film=key==='film',root=(film?[146.83,116.54,174.61,130.81]:[110,87.31,73.42,82.41])[b>>4];
   if(b%8===0){
    note(root*.5,root*.5,next,4,.065,'triangle');
    for(const ratio of [1,1.498,2.003,2.99])note(root*ratio,root*ratio*.997,next,5.6,.019);
   }
   if([0,3,6,10,12].includes(b%16)){
    const hz=root*[3,4,4.757,3,2,6,4,3][(b>>1)%8];
    note(hz,hz,next,film?3:2,.029);note(hz*2.005,hz*2,next,.7,.007);
   }
   if(!film&&b%2===0)note(b%4?1460:930,460,next,.065,.015,'triangle');
   next+=film?.39:.5;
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
 function paper(t){
  if(!ctx.createBuffer||!ctx.createBiquadFilter)return;
  const samples=Math.floor(ctx.sampleRate*.32),buf=ctx.createBuffer(1,samples,ctx.sampleRate),x=buf.getChannelData(0);
  for(let i=0;i<samples;i++){
   const k=i/samples;
   x[i]=(Math.random()*2-1)*Math.pow(Math.sin(k*Math.PI),2)*(.09+.045*Math.sin(k*17));
  }
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  src.buffer=buf;filter.type='bandpass';filter.frequency.setValueAtTime(3600,t);filter.frequency.exponentialRampToValueAtTime(620,t+.31);
  src.connect(filter);filter.connect(bus);src.start(t);
 }
 function cue(k){
  if(!bus||!enabled)return;
  const t=ctx.currentTime;
  if(k==='paper'){paper(t)}
  else if(k==='scene'){[146.83,220,293.66,349.23,440].forEach((f,i)=>note(f,f,t+i*.16,3.8,.044))}
  else if(k==='unlock'){note(1050,200,t,.09,.07,'triangle');note(195,40,t+.07,.55,.13);note(880,880,t+.08,1.1,.04)}
  else if(k==='seal'){note(900,80,t,.32,.115,'triangle');note(162,38,t+.07,.87,.27);note(184,120,t+.13,.33,.06,'sawtooth');note(1480,244,t+.1,.18,.04)}
  else if(k==='results')[220,330,440,554,659,880].forEach((f,i)=>note(f,f,t+.08*i,1.3,.085,'triangle'));
  else if(k==='tick')note(790,600,t,.11,.08);
  else if(k==='tap')note(450,180,t,.07,.037);
  else {note(554,554,t,.3,.06);note(830,830,t+.085,.43,.075)}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {unlock,stop,scene,cue};
})();
