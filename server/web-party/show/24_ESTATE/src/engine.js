'use strict';
const EstateTrial=(()=>{
 const deck=typeof module==='undefined'?EstateBank:require('./content.js');
 const cards=new Map(deck.map(c=>[c.id,c]));
 const card=id=>cards.get(id);
 const check=(ok,message='Этот ход уже завершён.')=>{if(!ok)throw Error(message)};
 const sum=ids=>ids.reduce((v,id)=>v+card(id).value,0);
 function pick(a){
  const n=a.length,b=new Uint32Array(1);check(n);
  do crypto.getRandomValues(b);while(b[0]>=2**32-2**32%n);
  return a[b[0]%n];
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'rules',phase:1,ready:[],round:1,table:[],past:[],totals:ids.map(()=>0),
   seats:ids.map(()=>({hand:[],owned:[],moves:0,wins:0,sent:0,up:-1,down:-1,used:false,arrest:false,debt:false}))};
 }
 function stage(s,step){s.phase++;s.step=step;s.ready=[]}
 function deal(s){
  const pool=deck.map(c=>c.id);
  for(const seat of s.seats){
   for(let j=0;j<6;j++)seat.hand.push(pool.splice(pool.indexOf(pick(pool)),1)[0]);
   seat.hand.sort();
  }
  s.lead=pick(s.ids);startTurn(s);
 }
 function options(hand,suit,waiver){
  const matches=hand.filter(id=>card(id).suit===suit);
  return {normal:matches.length?matches:hand.slice(),special:waiver&&matches.length?hand.filter(id=>!matches.includes(id)):[]};
 }
 function startTurn(s){
  stage(s,'turn');
  s.actor=(s.lead+s.table.length)%s.ids.length;
  const b=s.seats[s.actor],suit=s.table[0]?.card.suit;
  const {normal,special}=options(b.hand,suit,b.up===0&&!b.used);
  s.block=b.down===1&&[3,4].includes(s.round)&&normal.length>1?pick(normal):null;
  if(s.block)b.arrest=true;
  s.allowed=normal.filter(id=>id!==s.block);s.special=special;
 }
 function winners(table){
  const top=table.filter(x=>x.card.suit===table[0].card.suit).sort((a,b)=>b.card.strength-a.card.strength);
  return {winner:top[0].i,second:top[1]?.i??null,total:table.reduce((v,x)=>v+x.card.value,0)};
 }
 function play(s,id,manual){
  const i=s.actor,b=s.seats[i],waiver=s.special.includes(id);
  check(b.hand.includes(id)&&(s.allowed.includes(id)||waiver),'Выбери доступную карту.');
  if(waiver)b.used=true;
  b.hand.splice(b.hand.indexOf(id),1);if(manual)b.moves++;
  s.table.push({i,card:card(id),manual,waiver});
  if(s.table.length<s.ids.length)return startTurn(s);
  const h=winners(s.table),w=s.seats[h.winner];
  s.out=h;
  if(w.up===3&&!w.used&&h.second!==null&&h.total>=-9&&h.total<0){
   s.actor=h.winner;stage(s,'refusal');
  }else settle(s,false);
 }
 function settle(s,refuse){
  const {winner,second,total}=s.out;
  const receiver=refuse?second:winner;
  if(refuse)s.seats[winner].used=true;
  s.seats[winner].wins++;
  const pending=s.table.map(x=>x.card).filter(c=>c.value<0&&c.value>=-4)
   .sort((a,b)=>a.value-b.value||a.id.localeCompare(b.id));
  const transfers=[];
  for(const {i} of s.table){
   const b=s.seats[i];
   if(i===receiver||b.down!==3||b.debt||!pending.length)continue;
   transfers.push({i,card:pending.shift()});b.debt=true;
  }
  const plays=s.table.map(x=>{
   const owner=transfers.find(y=>y.card.id===x.card.id)?.i??receiver;
   s.seats[owner].owned.push(x.card.id);
   if(x.card.value<0&&owner!==x.i)s.seats[x.i].sent++;
   return {...x,owner};
  });
  s.past.push({winner,second,total,receiver,refuse,plays,transfers});
  s.lead=winner;s.table=[];s.out=null;stage(s,'reveal');
 }
 const score=value=>6+Math.sign(value)*Math.min(6,Math.ceil(Math.abs(value)/3));
 function assess(b){
  const raw=sum(b.owned),values=b.owned.map(id=>card(id).value);
  const best=Math.max(0,...values),worst=Math.min(0,...values);
  const changes=[];
  const add=(name,delta)=>{if(delta)changes.push({name,delta})};
  if(b.up===1)add('Семейный адвокат',Math.min(4,-worst));
  if(b.up===2)add('Скрытый актив',Math.min(4,best));
  if(b.down===2)add('Сомнительное завещание',-Math.ceil(best/2));
  if(b.down===0)add('Налоговая проверка',-3);
  if(b.arrest)add('Снятие ареста',-2);
  if(!b.used&&(b.up===0||b.up===3))add('Неиспользованное право',1);
  const value=changes.reduce((v,x)=>v+x.delta,raw);
  return {raw,changes,value,score:b.moves?score(value):0,moves:b.moves,wins:b.wins,sent:b.sent,titles:[]};
 }
 function finish(s){
  const rows=s.seats.map(assess),live=rows.filter(x=>x.moves);
  const high=k=>Math.max(...live.map(x=>x[k])),low=Math.min(...live.map(x=>x.value));
  for(const x of live){
   if(x.value>0&&x.value===high('value'))x.titles.push('Любимчик покойного');
   if(x.value<0&&x.value===low)x.titles.push('Ходячее банкротство');
   if(x.wins&&x.wins===high('wins'))x.titles.push('Жадность без границ');
   if(x.sent&&x.sent===high('sent'))x.titles.push('Ничего личного');
   if(!x.wins)x.titles.push('Вовремя отказался');
   if(x.score===12)x.titles.push('Финансовый гений');
  }
  s.rows=rows;s.totals=rows.map(x=>x.score);stage(s,'result');
 }
 function botPlay(s){
  const moves=s.allowed.concat(s.special);
  // Only public plays and this seat's hand are used.
  const rate=id=>{
   const h=winners([...s.table,{card:card(id),i:s.actor}]);
   return (h.winner===s.actor?h.total:-card(id).value)-Number(s.special.includes(id))*1.5;
  };
  return moves.sort((a,b)=>rate(b)-rate(a))[0];
 }
 function update(t,ps,bot,present){
  const s=t.estate;
  while(s.step==='turn'||s.step==='refusal'){
   const i=s.actor;
   if(present(i)&&!bot(i))return;
   if(s.step==='refusal')settle(s,bot(i));
   else play(s,bot(i)?botPlay(s):pick(s.allowed),bot(i));
  }
  s.pool=s.ids.filter(present);
  if(s.step==='rules'&&s.pool.length<3){
   // Если до раздачи не осталось трёх участников, возвращаем списанное влияние один раз.
   t.orders.forEach((o,j)=>{if(o?.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
   t.orders.fill({type:-1});t.incoming?.fill(null);
   s.short=true;stage(s,'result');
  }
  s.ready=s.ready.filter(i=>s.pool.includes(i));
  for(const i of s.pool)if(bot(i)&&!s.ready.includes(i))s.ready.push(i);
 }
 function activate(t){
  const s=t.estate;
  s.seats.forEach((b,i)=>{
   const o=t.orders[i],hit=t.incoming[i];
   b.up=o.type===0?o.card:-1;b.down=hit&&!hit.blocked?hit.card:-1;
  });
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.estate;
  check(s.ids.includes(i)&&present(i)&&s.phase===d.phase&&t.resolved);
  if(s.step==='turn'||s.step==='refusal'){
   if(d.op==='auto'){
    check(host&&d.confirm===true&&i!==s.actor&&d.actor===s.actor,'Подтверди автоход за соперника.');
    if(s.step==='turn')play(s,pick(s.allowed),false);else settle(s,false);
   }else{
    check(i===s.actor,'Сейчас ход другого игрока.');
    if(s.step==='turn'){
     check(d.op==='card'&&typeof d.card==='string');
     check(!s.special.includes(d.card)||d.waiver===true,'Подтверди использование завещания.');
     play(s,d.card,true);
    }else{
     check(d.op==='decide'&&typeof d.refuse==='boolean');settle(s,d.refuse);
    }
   }
  }else{
   if(d.op==='force')check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
   else{
    check(d.op==='ready'&&s.pool.includes(i)&&!s.ready.includes(i));
    if(s.pool.some(j=>j!==i&&!s.ready.includes(j))){s.ready.push(i);return false}
   }
   if(s.step==='result')return true;
   if(s.step==='rules')deal(s);
   else if(s.step==='reveal'){
    if(s.round===6)finish(s);
    else{
     // Покупка до правил. В первых двух взятках ещё нет игровых эффектов.
     s.round++;
     if(s.round===3)activate(t);
     startTurn(s);
    }
   }
  }
  update(t,ps,bot,present);return false;
 }
 function view(t,i,ps,bot){
  const s=t.estate,b=s.seats[i],{phase,step,round}=s;
  const v={kind:'estate',phase,step,round,self:i,training:s.ids.some(bot),balance:ps[i].influence,
   players:ps.map(({name,avatar,score},j)=>({name,avatar,score,value:sum(s.seats[j].owned),wins:s.seats[j].wins})),
   resolved:t.resolved,order:t.orders[i],incoming:t.incoming?.[i],past:s.past,hand:b.hand.map(card),used:b.used,table:s.table};
  if(step==='turn'||step==='refusal'){
   v.actor=s.actor;v.can=i===s.actor;
   if(step==='turn'&&v.can)Object.assign(v,{allowed:s.allowed,special:s.special,block:s.block});
   if(step==='refusal')v.out=s.out;
  }else{
   v.ready=s.ready;v.pool=s.pool;
   if(step==='result'){
    v.short=!!s.short;v.rows=s.rows;v.totals=s.totals;
    v.attacks=t.orders.flatMap((o,i)=>o?.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   }
  }
  return v;
 }
 return {create,update,act,view,options,winners,score,assess};
})();
if(typeof module!=='undefined')module.exports=EstateTrial;
