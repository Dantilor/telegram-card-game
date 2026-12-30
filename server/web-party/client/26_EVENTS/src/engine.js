'use strict';
const TurningPoint=(()=>{
 const bank=[
  ['Охота на лидера','Мишени назначены','Обгони всех отмеченных в одном испытании и получи +2 очка. Если метка у тебя, получишь +2 только за единоличную победу. Саботаж против отмеченных стоит 2 влияния.'],
  ['Война без правил','Защита стала роскошью','Саботаж стоит всего 1 влияние. Усиление обойдётся в 3, а защита в 4.'],
  ['Банкротство','Равный старт','У всех осталось ровно 2 влияния. Дальше за каждое испытание ты снова получаешь по 1. Очки шоу в сохранности.'],
  ['Двойной удар','Победа и расплата','Единственный победитель испытания получает ещё 2 очка. Каждый на последнем месте теряет 2. Если все равны, счёт не меняется.'],
  ['Личный враг','У каждого своя цель','Набери за три испытания больше очков, чем твоя цель, и получи +4. За ничью получишь 0, за поражение или полное бездействие потеряешь 2.'],
  ['Последний шанс','Время для рывка','Те, кто отстал в первой половине шоу, получили метку. Набери с меткой больше половины возможных очков в испытании и получи ещё 2.'],
  ['Дорогая безопасность','Щиты на вес золота','Защита теперь стоит 5 влияния. Саботаж и усиление стоят по 2.'],
  ['Долг спонсору','Спонсор требует отдачи','Получи 4 влияния сверх запаса, но всего не больше 8. Покупай по модификатору в каждом открытом магазине. Перед финалом каждый пропуск обойдётся в 2 очка.'],
  ['Грязные деньги','Удар должен окупиться','Получи +2 очка, если наберёшь больше своей жертвы в испытании. За заблокированную атаку или удар по неактивному сопернику бонуса нет.'],
  ['Вынужденный нейтралитет','Магазины закрыты','До финала никто не сможет купить модификатор. После каждого испытания все по-прежнему получают по 1 влиянию.'],
  ['Налог на успех','За отрыв придётся платить','После каждого испытания лидер общего зачёта теряет 2 очка. При отрыве в одно очко теряет одно. Если лидеров несколько, налог не платит никто.'],
  ['Сделка с судьбой','Выбери тайный контракт','Набери хотя бы выбранный процент от суммы максимальных очков за три испытания. Выполнишь контракт — получишь ставку, иначе потеряешь столько же. Выбор окончательный.']
 ].map(([name,hook,text],i)=>({id:i+1,name,hook,text}));
 const threshold=[40,55,70],reveal=11400;
 function rand(n){
  const u=new Uint32Array(1),max=Math.floor(2**32/n)*n;
  do{crypto.getRandomValues(u)}while(u[0]>=max);
  return u[0]%n
 }
 function draw(db){
  const profiles=db.game.team.map(k=>db.players[k]);
  const cost=bank.map(({id})=>profiles.filter(p=>p.events?.includes(id)).length);
  let group=bank.filter((_,i)=>cost[i]===Math.min(...cost));
  const fresh=group.filter(e=>profiles.every(p=>p.lastEvent!==e.id));
  if(fresh.length)group=fresh;
  const id=group[rand(group.length)].id;
  for(const p of profiles){
   p.events=[...new Set([...(p.events||[]),id])];
   if(p.events.length===bank.length)p.events=[];
   p.lastEvent=id
  }
  return id
 }
 function create(id,ps){
  const scores=ps.map(p=>p.score).sort((a,b)=>a-b),n=ps.length;
  const median=(scores[(n-1)>>1]+scores[n>>1])/2;
  const marked=ps.map(p=>id===1?p.score===scores.at(-1):id===6&&(p.score<median||median===scores[0]&&p.score===median));
  const ring=ps.map((_,i)=>i);
  for(let i=n-1;i>0;i--){const j=rand(i+1);[ring[i],ring[j]]=[ring[j],ring[i]]}
  const start=ps.map(p=>p.influence);
  for(const p of ps){
   if(id===3)p.influence=2;
   if(id===8)p.influence=Math.min(8,p.influence+4)
  }
  return {id,marked,start,targets:ps.map((_,i)=>ring[(ring.indexOf(i)+1)%n]),contracts:ps.map(()=>null),ready:[],ledger:[],total:ps.map(()=>0),sum:ps.map(()=>0),max:0}
 }
 function shop(e,ps){
  const prices=e?.id===2?[3,1,4]:e?.id===7?[2,2,5]:[2,3,2];
  return {prices,attack:ps.map((_,i)=>e?.id===1&&e.marked[i]?2:prices[1]),closed:e?.id===10,sponsor:e?.id===8}
 }
 function settle(e,ps,pos,id,gain,active,orders=[],skip=false){
  if(e.closed||e.ledger.some(row=>row.pos===pos))return;
  const max=skip?0:id===1?8:id===3?10:12;
  const top=Math.max(...gain),low=Math.min(...gain),unique=gain.filter(x=>x===top).length===1;
  const leader=Math.max(...gain.filter((_,i)=>e.marked[i]));
  const scores=ps.map(p=>p.score).sort((a,b)=>b-a);
  const delta=ps.map(()=>0);
  e.max+=max;
  e.sum=e.sum.map((s,i)=>s+(skip?0:gain[i]));
  const paid=ps.map((_,i)=>!skip&&id!==1&&(orders[i]?.type>=0||!!orders[i]?.conflict));
  if(!skip)ps.forEach((p,i)=>{
   const o=orders[i],x=gain[i];
   switch(e.id){
    case 1:if(e.marked[i]?unique&&top===x:x>leader)delta[i]=2;break;
    case 4:if(top!==low)delta[i]=unique&&top===x?2:x===low?-2:0;break;
    case 6:if(e.marked[i]&&2*x>max)delta[i]=2;break;
    case 9:if(o?.type===1&&!o.refund&&!o.blocked&&active[o.target]&&x>gain[o.target])delta[i]=2;break;
    case 11:if(p.score===scores[0])delta[i]=-Math.min(2,scores[0]-scores[1]);break;
   }
  });
  const row={pos,id,gain,active,delta,paid,skip,max};e.ledger.push(row);
  ps.forEach((p,i)=>{
   let d=delta[i],participated=active[i]&&!skip;
   if(pos===6){
    if(e.id===5||e.id===12)participated=e.ledger.some(r=>!r.skip&&r.active[i]);
    if(e.id===5){const diff=e.sum[i]-e.sum[e.targets[i]];d=!participated||diff<0?-2:diff>0?4:0}
    if(e.id===8)d=-2*e.ledger.filter(r=>!r.skip&&r.id!==1&&!r.paid[i]).length;
    if(e.id===12&&e.max){
     const c=e.contracts[i];d=(e.sum[i]*100>=threshold[c]*e.max?1:-1)*2*(c+1)
    }
   }
   if(!participated&&d>0)d=0;
   d=Math.max(-p.score,-6-e.total[i],Math.min(d,6-e.total[i]));
   p.score+=d;e.total[i]+=d;delta[i]=d||0
  });
  if(pos===6){e.closed=true;e.ready=[]}
 }
 function view(e,ps,i){
  const id=e.id;
  const info={...bank[id-1],ready:e.ready.includes(i),count:e.ready.length,size:ps.length,closed:!!e.closed,
   note:id===5?'Твоя цель · '+ps[e.targets[i]].name:id===1||id===6?'Метки · '+ps.filter((_,j)=>e.marked[j]).map(p=>p.name).join(', '):
     (id===3||id===8)&&!e.ledger.length?'Твоё влияние · '+e.start[i]+' → '+ps[i].influence:
     id===12&&e.contracts[i]!=null?'Твой контракт · '+threshold[e.contracts[i]]+'%':'',
   total:e.total[i],last:e.ledger.at(-1)?.delta[i],sum:e.sum[i],max:e.max};
  if(e.closed)info.rows=ps.map((p,j)=>({name:p.name,influence:p.influence,delta:e.total[j],self:i===j,
    detail:id===12?threshold[e.contracts[j]]+'% · '+e.sum[j]+' из '+e.max:id===8?'Покупки · '+e.ledger.filter(r=>r.paid[j]).length+' из '+e.ledger.filter(r=>r.id!==1&&!r.skip).length:
      id===5?(i===j?e.sum[j]+' против '+e.sum[e.targets[j]]:e.sum[j]+' за раунды'):
      e.ledger.map(r=>r.skip?'—':r.delta[j]>0?'+'+r.delta[j]:r.delta[j]).join('  ·  ')}));
  return info
 }
 return {bank,reveal,threshold,draw,create,view,shop,settle,rand}
})();
if(typeof module!=='undefined')module.exports=TurningPoint;
