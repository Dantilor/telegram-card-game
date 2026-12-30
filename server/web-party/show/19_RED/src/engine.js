'use strict';
// В сетевой игре только сервер хранит решения, прогнозы и момент остановки.
const RedTrial=(()=>{
 const B=typeof module==='undefined'?RedBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 function random(n){
  check(n>0,'Пустой диапазон.');
  const uint=new Uint32Array(1),limit=2**32-2**32%n;
  do crypto.getRandomValues(uint);while(uint[0]>=limit);
  return uint[0]%n;
 }
 function mix(a){a=[...a];for(let j=a.length-1;j>0;j--){const k=random(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 function create(n){
  check(Number.isInteger(n)&&n>=B.players[0]&&n<=B.players[1]);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'prep',phase:1,ready:[],round:1,active:[],totals:ids.map(()=>0),
   past:[],forecasts:ids.map(()=>null),last:-1,receipts:[]};
 }
 function stage(s,step){s.phase++;s.step=step;s.ready=[]}
 function settle(t,ps){
  for(let j=0;j<ps.length;j++){
   const bids=mix(t.orders.map((o,i)=>o.type===1&&o.target===j?i:-1).filter(i=>i>=0));
   for(const i of bids.slice(1)){
    t.orders[i].refund=true;ps[i].influence=Math.min(8,ps[i].influence+t.orders[i].price);
   }
  }
 }
 function effects(t,i){
  const special=t.red.round===B.modifiers_round,o=t.orders[i],a=t.incoming[i];
  return {up:special&&o.type===0?o.card:-1,down:special&&a&&!a.blocked?a.card:-1};
 }
 function points(n,k,pressed,up,down,prediction){
  const base=k===0?B.no_press_points:k===n?B.all_press_points:2*k===n?B.tie_points:
    pressed===(2*k<n)?B.minority_points:B.majority_points;
  let delta=0;
  if(up===0&&k>0&&k<n&&!base)delta++;
  if(up===1&&k<n&&prediction===k)delta++;
  if(!pressed&&base>0)delta+=Number(up===3)-Number(down===3);
  if(pressed&&base===3&&down===1)delta--;
  if(base===2&&down===0)delta--;
  const gain=Math.max(0,Math.min(B.max_round,base+delta));
  return {base,gain,delta:gain-base};
 }
 function start(t,now,bot){
  const s=t.red,hidden=s.round===2,[lo,hi]=B.round2_hidden_ms;
  check(s.active.length>=3,'Нужны хотя бы три готовых участника.');
  stage(s,'live');s.start=now;s.end=now+(hidden?lo+random(hi-lo+1):B.base_ms);
  s.seats=s.ids.map(i=>{
   const {up,down}=effects(t,i);
   const p={up,down,pressed:false,undone:false};
   if(bot(i)&&s.active.includes(i)){
    if(up===1)s.forecasts[i]=random(s.active.length+1);
    if(random(2))p.botAt=now+random(down===2?B.lock_round2_ms:B.base_ms);
   }
   return p;
  });
 }
 function reveal(t){
  const s=t.red,n=s.active.length,k=s.active.filter(i=>s.seats[i].pressed).length;
  const rows=s.ids.map(i=>{
   if(!s.active.includes(i))return {i,pressed:null,gain:0,total:s.totals[i]};
   const {pressed,up,down}=s.seats[i],forecast=s.forecasts[i];
   const score=points(n,k,pressed,up,down,forecast);
   s.totals[i]+=score.gain;
   return {i,pressed,...score,forecast,total:s.totals[i]};
  });
  s.past.push({n,k,rows});stage(s,'reveal');
 }
 const prep=s=>s.step==='prep'||s.step==='check';
 function update(t,ps,now,bot,present){
  const s=t.red;
  now=Math.max(s.last,Math.floor(now));s.last=now;
  if(s.step==='live'){
   for(const p of s.seats)if(p.botAt!=null&&now>=p.botAt&&p.botAt<s.end)p.pressed=true;
   if(now>=s.end)reveal(t);
  }
  if(s.step==='live')return;
  const roster=s.ids.filter(present);
  if(prep(s)){
   let list=s.step==='check'?s.active.filter(present):roster;
   if(list.length<3){
    if(s.past.length<2){
     t.orders.forEach((o,j)=>{if(o?.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
     t.orders.fill({type:-1});t.incoming.fill(null);
    }
    s.short=true;stage(s,'result');
   }else if(s.pool&&(s.pool.length!==list.length||s.pool.some((id,j)=>id!==list[j]))){
    s.forecasts.fill(null);s.ready=[];s.phase++;
    if(s.step==='check')s.active=list.slice();
   }
   s.pool=list;
  }
  const eligible=prep(s)?s.pool:roster;
  s.ready=s.ready.filter(i=>eligible.includes(i));
  for(const i of eligible)if(bot(i)&&!s.ready.includes(i))s.ready.push(i);
  if(prep(s)&&eligible.every(i=>s.ready.includes(i))&&eligible.some(i=>!bot(i))){
   s.active=eligible.slice();start(t,now,bot);
  }
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.red;
  update(t,ps,now,bot,present);now=s.last;
  if(d.op==='press'||d.op==='undo'){
   check(typeof d.requestId==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(d.requestId),'Повтори действие.');
   const old=s.receipts.find(x=>x.i===i&&x.id===d.requestId);
   if(old){check(old.op===d.op&&old.phase===d.phase);return false}
   check(s.step==='live'&&d.phase===s.phase&&s.active.includes(i)&&now>=s.start&&now<s.end,'Приём решений закрыт.');
   const p=s.seats[i];
   check(p.down!==2||now<s.start+B.lock_round2_ms,'Сделка закрыта.');
   if(d.op==='press'){check(!p.pressed,'Нажатие уже принято.');p.pressed=true}
   else{check(p.up===2&&p.pressed&&!p.undone,'Отмена недоступна.');p.pressed=false;p.undone=true}
   s.receipts.push({i,id:d.requestId,phase:d.phase,op:d.op});return false;
  }
  check(d.phase===s.phase&&present(i)&&s.step!=='live');
  const force=d.op==='force',eligible=prep(s)?s.pool:s.ids.filter(present);
  if(force)check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
  else{
   check(eligible.includes(i));
   if(d.op==='forecast'){
    check(!s.ready.includes(i)&&effects(t,i).up===1&&prep(s),'Прогноз закрыт.');
    check(Number.isInteger(d.value)&&d.value>=0&&d.value<=eligible.length,'Проверь число нажатий.');
    s.forecasts[i]=d.value;return false;
   }
   check(d.op==='ready');
   if(!s.ready.includes(i))s.ready.push(i);
   if(s.ready.length<eligible.length)return false;
  }
  if(prep(s)){
   check(s.ready.length>=3,'Нужны хотя бы три готовых участника.');
   s.active=eligible.filter(j=>s.ready.includes(j));
   if(s.round===2&&s.active.length!==eligible.length){
    stage(s,'check');s.pool=s.active.slice();s.forecasts.fill(null);return false;
   }
   start(t,s.last,bot);return false;
  }
  if(s.step==='reveal'){
   if(s.round===B.rounds)stage(s,'result');
   else{s.round++;s.pool=null;s.forecasts.fill(null);stage(s,'prep')}
   return false;
  }
  check(s.step==='result');return true;
 }
 function view(t,i,ps,bot,present){
  const s=t.red,{round,phase,step}=s;
  const v={kind:'red',step,round,phase,self:i,training:s.ids.some(bot),balance:ps[i].influence,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),order:t.orders[i],incoming:t.incoming[i],resolved:true};
  if(step==='live'){
   const p=s.seats[i];
   v.active=s.active.slice();v.start=s.start;
   if(round!==2)v.until=s.end;
   v.pressed=p.pressed;v.undone=p.undone;v.prediction=s.forecasts[i];
   v.undo=p.up===2&&!p.undone;v.lock=p.down===2;
   return v;
  }
  v.ready=s.ready.slice();v.pool=prep(s)?s.pool:s.ids.filter(present);
  if(prep(s)){
   v.predict=effects(t,i).up===1;v.prediction=s.forecasts[i];
   if(round===4){v.past=s.past;v.totals=s.totals}
  }else if(step==='reveal')v.outcome=s.past.at(-1);
  else{
   v.short=!!s.short;v.past=s.past;v.totals=s.totals;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
  }
  return v;
 }
 return {create,settle,update,act,view,points};
})();
if(typeof module!=='undefined')module.exports=RedTrial;
