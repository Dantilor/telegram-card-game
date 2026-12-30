window.FinaleSound=(()=>{
 let ac,master,tracks=[],theme="",enabled=false,epoch=0;
 function note(hz,end,len,amp,delay=0,wave='sine'){
   if(!master||!enabled)return;
   const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.012+delay;
   o.type=wave;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.014);
   g.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(g);g.connect(master);o.start(t);o.stop(t+len+.01)
 }
 function cue(k){
   if(!enabled)return;
   if(k==='tap'){note(988,740,.2,.08);note(1480,1480,.3,.04,.05);return}
   const crown=k==='crown',intro=k==='intro',big=crown||intro||['glory','power','throne'].includes(k);
   const times=intro?[.26,.51,.76]:[0];
   for(const t of times){note(134,32,big?1.32:.55,.46,t);note(73,35,.76,.22,t+.05,'triangle')}
   const chord={intro:[294,440,587],glory:[392,587,784],power:[440,659,880],throne:[494,740,988],crown:[147,220,294,370,440,587,740,880,1175]}[k]||[294,440];
   chord.forEach((f,i)=>{
     const t=intro?times[i]:i*(crown?.138:.1);
     note(f,f,big?2.45:.8,.117,t,'triangle');note(f*2.008,f*2,1.7,.062,t+.013);
     if(crown)note(f/2,f/2,4.2,.09,t+.04)
   })
 }
 const library={};
 function load(k){
   return library[k]??=window.gnhDecode?window.gnhDecode(ac,window.FinalArt[k]):ac.decodeAudioData(Uint8Array.from(atob(window.FinalArt[k].split(',')[1]),c=>c.charCodeAt(0)).buffer)
 }
 function stop(){
   enabled=false;theme='';epoch++;
   if(master){master.gain.setTargetAtTime(0,ac.currentTime,.042);for(const t of tracks)t.stop(ac.currentTime+.24)}
   master=null;tracks=[]
 }
 function play(on,k,context,offset=0,edit){
   if(!on){stop();return}
   try{
     ac??=context||new(window.AudioContext||window.webkitAudioContext)();
     if(ac.state!=='running')ac.resume().catch(()=>{});
     if(enabled&&theme===k)return;
     stop();theme=k;enabled=true;
     master=ac.createGain();master.gain.value=.8;master.connect(ac.destination);
     const id=++epoch,start=Date.now();
     load(k).then(data=>{
       if(id!==epoch)return;
       const loop=k==='eclipse',when=Math.max(0,offset+(Date.now()-start)/1000);
       if(when>=data.duration&&!loop)return;
       const gain=ac.createGain();gain.gain.value=loop?.43:.87;gain.connect(master);
       const startAt=ac.currentTime+.014;
       const segments=edit?.audio||[{at:0,start:0,duration:data.duration}];
       for(const piece of segments){
         const passed=loop?when%data.duration:Math.max(0,when-piece.at);
         if(!loop&&passed>=piece.duration)continue;
         const src=ac.createBufferSource();src.buffer=data;src.loop=loop;src.connect(gain);tracks.push(src);
         const at=startAt+Math.max(0,piece.at-when);
         if(loop)src.start(at,passed);
         else src.start(at,piece.start+passed,piece.duration-passed)
       }
     }).catch(()=>{delete library[k];if(id===epoch)stop()});
     if(k==='eclipse')load('encore').catch(()=>{delete library.encore})
   }catch{stop()}
 }
 return {cue,play,stop}
})();
