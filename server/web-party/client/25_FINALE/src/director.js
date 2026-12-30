// Монтаж привязан к двум фонограммам. Для титров используются только данные открытого этапа.
const FinaleDirector=(()=>{
 const breaks={overture:[0,3.2,6.8,9.6,12.8],encore:[0,3.2,7.2,11.2,15.2,19.2,23.2,29.2,33,39.06,41.73,43.2]};
 const points=n=>n+' '+(n%100>=11&&n%100<=14?'очков':n%10===1?'очко':n%10>=2&&n%10<=4?'очка':'очков');
 function standings(players){
   const sorted=[...players].sort((a,b)=>b.score-a.score);
   const max=sorted[0].score,winners=players.filter(p=>p.score===max);
   const pursuers=players.filter(p=>p.score===sorted[1].score&&p.score<max);
   const duel=players.filter(p=>winners.includes(p)||pursuers.includes(p));
   const bronze=players.filter(p=>players.filter(x=>x.score>p.score).length===2);
   const best=Math.max(...players.map(p=>p.reward.bonus));
   return {sorted,winners,duel,bronze,best,leaders:players.filter(p=>p.reward.bonus===best),gap:max-sorted[1].score}
 }
 // При одинаковом счёте объявляем место один раз. В дуэли сохраняем порядок посадки.
 const victoryCue=43.2;
 function edit(players){
   const s=standings(players),scenes=[],audio=[];
   let cursor=0;
   const rank=p=>1+players.filter(x=>x.score>p.score).length;
   const add=(name,length,props={})=>{
     scenes.push({name,at:cursor,...props});cursor=+(cursor+length).toFixed(3)
   };
   const splice=(start,duration)=>audio.push({at:cursor,start,duration});
   splice(0,3.2);add('sealed',3.2);
   const ranks=[...new Set(players.map(rank))].filter(k=>k>2).sort((a,b)=>b-a);
   for(const place of ranks){
     const bronze=place===3;
     const group=players.filter(p=>rank(p)===place);
     const span=bronze?6:4,delay=bronze?2.55:1.4;
     splice(bronze?23.2:3.2+(8-place)*4,span);
     add('hidden',delay,{place});
     add('rank',span-delay,{place,group});
   }
   splice(29.2,23.8);
   add('duel',3.8,{group:s.duel});
   add('pulse',6.06,{group:s.duel,gap:s.gap});
   add('question',2.67);
   add('silence',1.47);
   return {scenes,audio,end:cursor,breaks:scenes.map(x=>x.at).concat(cursor)}
 }
 function frame(mode,t,plan){
   const list=plan?.breaks||breaks[mode],index=Math.max(0,list.filter(x=>x<=t).length-1);
   return {index,local:t-list[index],done:index>=list.length-1,span:list[index+1]-list[index],scene:plan?.scenes[index]}
 }
 return {standings,frame,points,breaks,edit,victoryCue}
})();
if(typeof module!=='undefined')module.exports=FinaleDirector;
