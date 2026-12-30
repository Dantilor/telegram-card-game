'use strict';
// Партитура исполняется локально. Отдельная шина для фоновой музыки и фоли.
const Score=(()=>{
 let ac,bus,bed,space,noise,active=false,phase=-1,event=0,start=0;
 const hz=m=>440*2**((m-69)/12);
 function open(){
   if(ac)return true;
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return false;
   try{
     ac=new Audio();
     const limit=ac.createDynamicsCompressor();limit.threshold.value=-16;limit.ratio.value=5;
     bus=ac.createGain();bed=ac.createGain();bus.gain.value=.0001;bed.gain.value=.6;
     bed.connect(bus);bus.connect(limit);limit.connect(ac.destination);
     const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*2.7),ac.sampleRate);
     for(let c=0;c<2;c++){
       const samples=ir.getChannelData(c);
       for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length)**4;
     }
     space=ac.createConvolver();space.buffer=ir;
     const wet=ac.createGain();wet.gain.value=.32;space.connect(wet);wet.connect(bus);
     noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
     const buf=noise.getChannelData(0);for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1;
     setInterval(play,110);
     return true;
   }catch{ac=null;bus=bed=null;return false}
 }
 function fade(node,value,duration=.06){
   const t=ac.currentTime;
   node.gain.cancelScheduledValues(t);node.gain.setTargetAtTime(value,t,duration);
 }
 function envelope(node,t,attack,dur,vol,music=false){
   const g=ac.createGain();
   g.gain.setValueAtTime(.00001,t);
   g.gain.linearRampToValueAtTime(vol,t+attack);
   g.gain.exponentialRampToValueAtTime(.00001,t+dur);
   node.connect(g);g.connect(music?bed:bus);g.connect(space);
 }
 function note(freq,t,dur,vol,attack=.012,shape='sine',end=freq,music=false){
   const osc=ac.createOscillator();osc.type=shape;
   osc.frequency.setValueAtTime(freq,t);
   osc.frequency.exponentialRampToValueAtTime(end,t+Math.min(.4,dur*.82));
   envelope(osc,t,attack,dur,vol,music);
   osc.start(t);osc.stop(t+dur+.02);
 }
 function air(freq,t,len,vol,attack=.008){
   const n=ac.createBufferSource(),bp=ac.createBiquadFilter();n.buffer=noise;n.loop=true;
   bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=1.6;
   n.connect(bp);envelope(bp,t,attack,len,vol);n.start(t);n.stop(t+len);
 }
 function boom(t){
   note(135,t,1.8,.29,.007,'sine',41);
   note(192,t,1.1,.10,.01,'triangle',72);
   air(180,t,.9,.42);
 }
 function chime(m,t,depth=1){
   for(const [ratio,amp] of [[1,.084],[2,.028],[3.012,.013],[5.3,.005]])note(hz(m)*ratio,t,2.4/ratio**.45,amp*depth);
 }
 function cue(type){
   if(!active||!ac)return;
   const t=ac.currentTime+.012;
   switch(type){
     case 'call':
       for(const off of [0,.24]){
         note(462,t+off,.19,.057);note(615,t+off,.19,.042);
       }
       air(1800,t+.39,.21,.23);boom(t+.44);break;
     case 'unseal':
       air(2100,t,.56,.19,.1);air(5250,t+.15,.19,.11);chime(74,t+.19);chime(81,t+.31,.55);break;
     case 'lock':
       air(370,t,.21,.5);air(2400,t+.084,.18,.27);note(156,t+.08,.45,.2,.01,'triangle',74);break;
     case 'reveal':
       air(940,t,.83,.33,.41);boom(t+.47);
       [50,57,62].forEach((m,i)=>chime(m,t+.49+i*.085,.85));break;
     case 'tick':air(4800,t,.092,.13);note(880,t,.115,.035);break;
     case 'click':air(3200,t,.108,.13);note(493,t,.125,.043,.004,'triangle',264);break;
     case 'rise':case 'final':
       boom(t);
       (type==='final'?[50,57,62,66,69,74]:[46,53,58,65,69]).forEach((m,i)=>chime(m,t+i*.113,.95));
       air(4500,t+.1,1.9,.065,.47);break;
     case 'fall':boom(t);note(184,t,2.7,.11,.08,'triangle',99);break;
     default:air(1100,t,.52,.11,.1);note(155,t+.08,.66,.098,.01,'sine',73);
   }
 }
 // Восьмитактовый мотив. В переговорах остаются низкие струны и тихое пиано.
 function play(){
   if(!active||!ac||phase<0||phase===8||document.hidden)return;
   const t=ac.currentTime;
   if(start<t-.4)start=t+.03;
   const urgent=phase===4,step=urgent?.25:.375;
   while(start<t+.19){
     const bar=Math.floor(event/8)%8,k=event%8;
     const root=[38,38,34,36,38,41,34,33][bar];
     const third=[3,3,4,4,3,4,4,4][bar];
     const notes=[0,7,12,14,third+12,14,12,7];
     if(!k){
       note(hz(root),start,step*11,.116,.22,'triangle',hz(root),true);
       for(const degree of [12,19,24+third]){
         const f=hz(root+degree);
         for(const fac of [.997,1.003])note(f*fac,start,step*14,.021,step*2.8,'triangle',f*fac,true);
       }
     }
     if(urgent||phase===1||phase===5||phase===7){
       if(k===0||k===4)note(102,start,.56,.125,.008,'sine',49,true);
       if(urgent||k%2===0)note(hz(root+12+notes[k]),start,step*2,.055,.014,'triangle',hz(root+12+notes[k]),true);
     }
     if((event%16===3||event%16===6||event%16===12)&&phase!==4){
       const f=hz(root+24+notes[k]);
       note(f,start,2.9,.043,.022,'sine',f,true);
       note(f*2.004,start,1.3,.009,.012,'triangle',f*2.004,true);
     }
     start+=step;event++;
   }
 }
 return {
   cue,
   stage(n){
     phase=n;event=0;
     if(ac){start=ac.currentTime+.08;fade(bed,n===3?.24:n===8||n<0?0:n===4?.65:.47,.22)}
   },
   enable(){
     if(active||!open())return;
     active=true;
     if(ac.state!=='running')ac.resume().catch(()=>{active=false});
     fade(bus,.7);fade(bed,phase===3?.24:phase===8?0:.47);
     start=ac.currentTime+.04;play();
   },
   mute(){active=false;if(ac)fade(bus,0,.03)},
   visibility(hidden){if(ac&&active)fade(bus,hidden?0:.7,.05)}
 };
})();
