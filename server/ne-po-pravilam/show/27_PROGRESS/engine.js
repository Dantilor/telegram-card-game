'use strict';
const ShowProgress=(()=>{
 const catalogue=typeof module==='undefined'?TITLES:require('../01_LOBBY/shared/catalogue.js');
 const awards=new Map(catalogue.filter(t=>t.trial).map(t=>[t.trial,t]));
 const owns=(stats,id)=>catalogue.some(t=>t.id===id&&(stats[t.metric]||0)>=t.goal);
 const keyFor=key=>typeof key==='string'&&/^[a-zA-Z0-9_-]{10,90}$/.test(key)?'demo-'+key:null;
 function capture(q,pos,id,gain,active,orders=[],skip=false){
  const stages=q.stages??=[];
  if(q.preview||stages.some(s=>s.pos===pos))return;
  const flags=active.map(x=>!skip&&!!x);
  const hits=[],blocks=[];
  orders.forEach((o,i)=>{
   const j=o?.target;
   if(o?.type!==1||o.refund||o.failed||!flags[i]||!flags[j]||i===j)return;
   if(o.blocked){if(orders[j]?.type===2&&!orders[j].refund)blocks.push(j)}
   else if(gain[i]>gain[j])hits.push(i)
  });
  stages.push({pos,id,gain,active:flags,hits,blocks})
 }
 function results(r){
  const q=r._round,g=q.db.game,s=q.finale,rows=q.stages||[];
  if(q.preview||r._training||s?.step!=='crown'||g.done!==6||rows.length!==6||
     new Set(rows.map(t=>t.id)).size!==6||rows.some((t,k)=>t.pos!==k+1||g.plan[k]!==t.id||!awards.has(t.id)))return [];
  const scores=s.base.map((x,i)=>x+s.rewards[i].bonus);
  const [lead,second]=scores.slice().sort((a,b)=>b-a);
  return q.roster.flatMap((p,i)=>{
    const key=g.team[i],active=rows.filter(t=>t.active[i]);
    if(!key?.startsWith('demo-')||!active.length||!r.players.some(x=>x.id===p.id&&!x.bot))return [];
    const diff={games:1,final_best:s.rewards[i].bonus,best:scores[i],points:scores[i]};
    const rank=1+scores.filter(n=>n>scores[i]).length;
    if(rank===1){
     if(lead===second)diff.shared=1;
     else{diff.wins=1;diff.comeback=Math.max(...s.base)-s.base[i];if(lead-second===1)diff.narrow=1}
    }
    const bet=s.hands[i].bet;
    if(s.rewards[i].ok&&bet.length)diff[bet.length===2?'double':'single']=1;
    for(const t of active){
     const rule=awards.get(t.id);
     if(t.gain[i]>=rule.minimum)diff[rule.metric]=1;
     if(t.hits.includes(i))diff.hits=(diff.hits||0)+1;
     if(t.blocks.includes(i))diff.blocks=(diff.blocks||0)+1
    }
    return [{key,i,diff,trials:active.map(t=>t.id),summary:{rank,players:scores.length,score:scores[i],bonus:diff.final_best,adjustment:q.event?.total?.[i]||0,event:q.event?.id,rounds:rows.map(t=>[t.id,t.gain[i]])}}]
  })
 }
 function add(previous,row,run){
  const {diff,trials,summary}=row,stats={...previous?.stats};
  if(previous?.receipts?.[run])return previous;
  for(const [metric,value] of Object.entries(diff)){
   const old=stats[metric]||0;
   stats[metric]=['best','comeback','final_best'].includes(metric)?Math.max(old,value):old+value
  }
  const played=[...new Set([...(previous?.played||[]),...trials])].sort((a,b)=>a-b);
  stats.unique=played.length;
  const unlocked=catalogue.filter(t=>!owns(previous?.stats||{},t.id)&&owns(stats,t.id)).map(t=>t.id);
  return {...previous,stats,played,receipts:{...previous?.receipts,[run]:unlocked},
    recent:[{...summary,unlocked},...(previous?.recent||[])].slice(0,5)}
 }
 function privateView(record,history){
  return {stats:record?.stats||{},recent:record?.recent||[],worn:record?.worn||'',cycle:history?.cycle||1,tried:history?.seen?.length||0,events:history?.events?.length||0}
 }
 return {capture,results,add,owns,keyFor,privateView}
})();
if(typeof module!=='undefined')module.exports=ShowProgress;
