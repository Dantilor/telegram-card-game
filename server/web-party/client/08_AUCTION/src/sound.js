'use strict';
// Камерное остинато и короткие звуковые акценты. Все голоса идут через один регулятор.
const AuctionAudio=(()=>{
 let ctx,g,timer,beat=0,mode='';
 function note(f,dt,length,level,wave='sine',attack=.012){
  if(!g||ctx.state!=='running')return;
  const t=ctx.currentTime+dt,o=ctx.createOscillator(),v=ctx.createGain();
  o.frequency.value=f;o.type=wave;
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(level,t+attack);
  v.gain.exponentialRampToValueAtTime(.0001,t+length);
  o.connect(v);v.connect(g);o.start(t);o.stop(t+length+.01);
 }
 function pulse(){
  if(!g||document.hidden||ctx.state!=='running')return;
  const i=beat++%32,r=[55,43.654,48.999,41.203][Math.floor(i/8)];
  if(i%4===0){note(r,0,3.8,.14,'sine',.26);note(r*3,0,3.3,.04,'triangle',.19)}
  note(r*[4,6,8,6,12,8,6,9][i%8],0,1.4,.039,'triangle');
  if(i%4===1)note(r*12,.18,2,.021);
  if(mode==='bid'&&i%2===0)note(75,0,.4,.075);
 }
 function stop(){
  clearInterval(timer);timer=null;
  if(g){const old=g;old.gain.setTargetAtTime(0,ctx.currentTime,.022);setTimeout(()=>old.disconnect(),160);g=null}
 }
 function start(){
  if(!sound||document.hidden||!window.AudioContext)return;
  try{
   ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   if(g)return;
   g=ctx.createGain();g.gain.value=.62;g.connect(ctx.destination);pulse();timer=setInterval(pulse,465)
  }catch{}
 }
 function cue(k){
  if(!sound||!g)return;
  if(k==='reveal'){
   for(const [f,v] of [[91,.62],[173,.39],[411,.21],[799,.1],[1548,.09]]){note(f,0,.23,v,'triangle',.002);note(f,.108,.25,v*.18,'triangle',.002)}
   note(55,0,1.3,.34);note(659,.23,1,.08);note(988,.35,1.2,.06)
  }else if(k==='total'||k==='rules'){[220,330,440,523,659,880].forEach((f,i)=>note(f,i*.086,1.9,.105))}
  else if(k==='tick')note(790,0,.1,.1);
  else if(k==='bid'){note(165,0,.85,.16);note(330,.07,.8,.07)}
  else {note(980,0,.09,.08,'triangle');note(1330,.03,.13,.04)}
 }
 return {start,stop,cue,stage:k=>{mode=k;cue(k)}};
})();
