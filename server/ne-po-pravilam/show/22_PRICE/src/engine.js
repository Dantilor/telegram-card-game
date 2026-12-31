'use strict';
const PriceTrial=(()=>{
 const B=typeof module==='undefined'?PriceBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 function pick(a){
  check(a.length,'Нет доступных вариантов.');
  const x=new Uint32Array(1),lim=2**32-2**32%a.length;
  do crypto.getRandomValues(x);while(x[0]>=lim);
  return a[x[0]%a.length];
 }
 const range=n=>Array.from({length:n},(_,i)=>i);
 function shuffle(a){const left=a.slice(),out=[];while(left.length)out.push(left.splice(left.indexOf(pick(left)),1)[0]);return out}
 const key='gnh.price.remaining.v1';
 let memory=null,store={
  read(){try{return JSON.parse(localStorage.getItem(key))??memory}catch{return memory}},
  write(ids){memory=ids;try{localStorage.setItem(key,JSON.stringify(ids))}catch{}}
 };
 function storage(adapter){store=adapter}
 const variants={
  min:['Он готов пересмотреть весь список ради лишнего рубля экономии.','Дешевле уже некуда — любимая фраза этого клиента.'],
  second_min:['Берёт недорогое, но самый дешёвый вариант для него слишком рискованный.','Ищет почти самую низкую цену. Первому ценнику не доверяет.'],
  q25:['Он смотрит в сторону недорогих предложений, чуть отступив от края.','Ему нравится нижняя четверть рынка. На дно опускаться не хочет.'],
  max:['Чем внушительнее ценник, тем охотнее он достаёт кошелёк.','Хочет, чтобы никто не смог похвастаться более дорогой покупкой.'],
  second_max:['Любит роскошь. Самый дорогой вариант оставит кому-нибудь другому.','Хочет почти самое дорогое, но за первое место доплачивать не готов.'],
  q75:['Он ищет премиум у границы верхней четверти рынка.','Ему нравятся суммы выше середины, с небольшим отступом от вершины.'],
  median:['Для него важнее порядок предложений, чем разрыв между соседями.','Он ставит все ценники в ряд и смотрит, что оказалось посередине.'],
  mean:['В его расчёте у каждой названной цены равный вес.','Сдвинь один ценник на шкале, и его ориентир сдвинется тоже.'],
  midrange:['Смотрит на два края шкалы предложений и ищет между ними компромисс.','Слушает самого скромного и самого смелого. Остальные его не убедят.'],
  rare:['Ему нравится выделяться. Чем меньше совпадений, тем лучше.','Ищет ценник, который редко встретишь за этим столом.'],
  popular:['Если многие назвали одинаковую цену, значит, ей можно доверять.','Убедить его легче всего хором.'],
  cap:['Хочет освоить выделенную сумму. Перерасход ему придётся объяснять.','Лучше оставить немного денег в кассе, чем превысить смету.']
 };
 function draw(){
  let rest=store.read(),bank=B.deals;
  if(!Array.isArray(rest)||rest.some(id=>!bank.some(d=>d.id===id))||new Set(rest).size!==rest.length)rest=[];
  const selected=[],used=new Set();
  for(const family of shuffle([...new Set(B.customers.map(c=>c.family))])){
   if(!rest.length)rest=bank.map(d=>d.id);
   const options=bank.filter(d=>rest.includes(d.id)&&!used.has(d.category));
   const count=d=>options.filter(x=>x.category===d.category).length;
   const max=Math.max(...options.map(count)),deal=pick(options.filter(d=>count(d)===max));
   used.add(deal.category);rest=rest.filter(id=>id!==deal.id);
   const customer=pick(B.customers.filter(c=>c.family===family));
   selected.push({deal,kind:customer.rule,hint:pick([customer.hint,...variants[customer.rule]]),budget:6+pick(range(10))});
  }
  store.write(rest);return selected;
 }
 const valid=x=>x===null||Number.isInteger(x)&&x>=0&&x<B.prices.length;
 const cmp=(a,b)=>a[0]-b[0]||a[1]-b[1];
 // Целочисленные расстояния в четвертях ступени. Для среднего множитель равен числу ставок.
 function resolve(bids,kind,budget,up=[],down=[],backup=[]){
  check(bids.length>=3&&bids.length<=8&&bids.every(valid)&&valid(budget)&&budget!==null&&Object.hasOwn(variants,kind),'Проверь рынок.');
  const adjusted=(x,i)=>x===null?null:Math.max(0,Math.min(20,x+(down[i]===0?2:down[i]===1?-2:0)));
  const market=bids.map(adjusted),xs=market.filter(x=>x!==null).sort((a,b)=>a-b),n=xs.length,u=[...new Set(xs)];
  const quarter=k=>{
   const p=(n-1)*k,a=Math.floor(p/4),r=p%4;
   return (4-r)*xs[a]+r*xs[Math.min(a+1,n-1)];
  };
  const med=n?quarter(2):0;
  const target=n?({min:xs[0]*4,max:xs.at(-1)*4,second_min:(u[1]??u[0])*4,second_max:(u.at(-2)??u[0])*4,
   q25:quarter(1),q75:quarter(3),median:med,mean:xs.reduce((a,b)=>a+b,0),midrange:2*(xs[0]+xs.at(-1))})[kind]:null;
  function merit(x,i){
   if(x===null)return null;
   if(kind==='cap')return [Number(x>budget),Math.abs(x-budget)];
   if(kind==='rare'||kind==='popular'){
    const freq=xs.filter(y=>y===x).length+Number(market[i]!==x);
    return [kind==='rare'?freq:-freq,Math.abs(4*x-med)];
   }
   return [Math.abs(x*(kind==='mean'?n:4)-target),0];
  }
  const keys=market.map(merit);
  function rank(k,i){
   if(!k)return {place:null,points:0};
   const rest=keys.filter((v,j)=>v!==null&&j!==i);
   const better=rest.filter(v=>cmp(v,k)<0).length,tied=1+rest.filter(v=>!cmp(v,k)).length;
   const mid=3*(2*better+tied);
   return {place:better+1,points:n===1||mid<2*n?3:mid>4*n?0:2};
  }
  const rows=market.map((x,i)=>{
   const alt=backup[i]??null;
   check(alt===null||up[i]===1&&x!==null&&valid(alt)&&alt!==bids[i],'Проверь запасную цену.');
   const reserve=adjusted(alt,i),main=rank(keys[i],i),second=rank(merit(reserve,i),i);
   const used=second.points>main.points,win=used?second:main;
   const gold=Number(up[i]===3&&win.points===2),fee=Number(down[i]===3&&win.points>0);
   return {i,bid:bids[i],market:x,base:main.points,alt,reserve,extra:second.points,used,place:main.place,finalPlace:win.place,
    gold,fee,score:win.points+gold-fee,up:up[i]??-1,down:down[i]??-1};
  });
  return {rows,order:rows.slice().sort((a,b)=>(a.place??99)-(b.place??99)).map(x=>x.i)};
 }
 function batches(ids,edges,frozen){
  const done=new Set(frozen),waves=frozen.length?[frozen.slice()]:[];
  while(done.size<ids.length){
   const open=ids.filter(i=>!done.has(i));
   let ready=open.filter(i=>edges[i]==null||done.has(edges[i]));
   if(!ready.length){
    const path=[];let i=open[0];
    while(!path.includes(i)){path.push(i);i=edges[i]}
    ready=path.slice(path.indexOf(i));
   }
   waves.push(ready);ready.forEach(i=>done.add(i));
  }
  return waves;
 }
 function settle(t,ps){
  for(const j of t.orders.keys()){
   const bids=t.orders.flatMap((o,i)=>o.type===1&&o.target===j?[i]:[]);
   for(const i of shuffle(bids).slice(1)){
    t.orders[i].refund=true;ps[i].influence=Math.min(8,ps[i].influence+t.orders[i].price);
   }
  }
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  return {ids:range(n),phase:1,step:'prep',round:1,ready:[],totals:range(n).map(()=>0),past:[],receipts:[]};
 }
 function stage(s,k){s.phase++;s.step=k;s.ready=[]}
 function begin(t){
  const s=t.price,A=s.active=s.pool.slice();
  s.deck??=draw();
  const second=s.round===2;
  s.up=s.ids.map(i=>second&&t.orders[i].type===0?t.orders[i].card:-1);
  s.down=s.ids.map(i=>{
   const hit=t.incoming[i];
   return second&&hit&&!hit.blocked&&A.some(j=>t.orders[j].type===1&&t.orders[j].target===i&&!t.orders[j].refund)?hit.card:-1;
  });
  s.edges=s.ids.map(i=>A.includes(i)&&s.up[i]===2?pick(A.filter(j=>j!==i)):null);
  const frozen=A.filter(i=>s.down[i]===2);
  s.waves=batches(A,s.edges,frozen);s.wave=0;
  s.sealed={};s.closed=[];
  stage(s,frozen.length?'freeze':'talk');
 }
 function reveal(s){
  const info=s.deck[s.round-1];
  const result=resolve(s.ids.map(i=>s.sealed[i]?.bid??null),info.kind,info.budget,s.up,s.down,s.ids.map(i=>s.sealed[i]?.alt??null));
  result.rows.forEach(x=>{s.totals[x.i]+=x.score});
  s.past.push({...info,...result});stage(s,'reveal');
 }
 const bidding=s=>s.step==='bid'||s.step==='freeze';
 function advance(s){
  const freeze=s.step==='freeze';
  s.closed.push(...s.waves[s.wave]);s.wave++;
  if(freeze)stage(s,'talk');
  else if(s.wave===s.waves.length)reveal(s);
  else stage(s,'bid');
 }
 function stopEarly(t,ps){
  const s=t.price;
  if(s.past.length<2){
   t.orders.forEach((o,j)=>{if(o.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
   t.orders.fill({type:-1});t.incoming.fill(null);
  }
  s.short=true;stage(s,'result');
 }
 function update(t,ps,now,bot,present){
  const s=t.price;
  while(bidding(s)){
   const current=s.waves[s.wave];
   for(const i of current)if(!s.sealed[i]&&bot(i)){
    const x=Math.max(0,Math.min(20,s.deck[s.round-1].budget+pick(range(15))-7));
    s.sealed[i]={bid:x,alt:s.up[i]===1?pick(range(21).filter(y=>y!==x)):null};
   }
   if(!current.every(i=>s.sealed[i]))return;
   advance(s);
  }
  s.pool=(s.step==='talk'?s.active:s.ids).filter(present);
  if(['prep','talk'].includes(s.step)&&s.pool.length<3){
   stopEarly(t,ps);
  }
  s.ready=s.ready.filter(i=>s.pool.includes(i));
  for(const i of s.pool)if(bot(i)&&!s.ready.includes(i))s.ready.push(i);
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.price;update(t,ps,now,bot,present);check(present(i));
  if(d.op==='bid'){
   const bid=d.bid,alt=d.alt??null,old=s.receipts.find(x=>x.phase===d.phase&&x.i===i);
   if(old){check(bid===old.bid&&alt===old.alt,'Решение принято.');return false}
   check(s.phase===d.phase&&bidding(s)&&s.waves[s.wave].includes(i)&&!s.sealed[i]);
   check(valid(bid)&&valid(alt)&&(alt===null||s.up[i]===1&&bid!==null&&bid!==alt),'Проверь предложенные цены.');
   s.sealed[i]={bid,alt};s.receipts.push({i,phase:s.phase,bid,alt});update(t,ps,now,bot,present);return false;
  }
  check(s.phase===d.phase);
  if(d.op==='force')check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
  else{
   check(!bidding(s)&&d.op==='ready'&&s.pool.includes(i));
   if(!s.ready.includes(i))s.ready.push(i);
   if(s.ready.length<s.pool.length)return false;
  }
  if(s.step==='prep')begin(t);
  else if(s.step==='talk'){
   if(s.wave===s.waves.length)reveal(s);
   else stage(s,'bid');
  }else if(bidding(s)){
   for(const j of s.waves[s.wave])s.sealed[j]??={bid:null,alt:null};
   advance(s);
  }else if(s.step==='reveal'){
   if(s.round===4)stage(s,'result');
   else if(s.pool.length<3)stopEarly(t,ps);
   else{s.round++;begin(t)}
  }else{check(s.step==='result');return true}
  update(t,ps,now,bot,present);return false;
 }
 function view(t,i,ps,bot){
  const s=t.price,{round,phase,step}=s;
  const v={kind:'price',step,round,phase,self:i,training:s.ids.some(bot),balance:ps[i].influence,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),order:t.orders[i],incoming:t.incoming[i],resolved:true};
  if(!bidding(s)){v.ready=s.ready;v.pool=s.pool}
  if(bidding(s)||step==='talk'){
   const {deal,hint,budget,kind}=s.deck[round-1];
   Object.assign(v,{deal,hint,budget,double:s.up[i]===1,locked:!!s.sealed[i],own:s.sealed[i]||null,
    can:bidding(s)&&s.waves[s.wave].includes(i)&&!s.sealed[i]});
   if(s.up[i]===0)v.rule=kind;
   const j=s.edges[i];
   if(j!=null&&s.closed.includes(j))v.observed={i:j,bid:s.sealed[j].bid};
  }
  if(step==='reveal'){
   v.outcome=s.past.at(-1);
   const j=s.edges[i];if(j!=null)v.observed={i:j,bid:s.sealed[j].bid};
  }
  if(step==='result'){
   v.short=!!s.short;v.past=s.past;v.totals=s.totals;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
  }
  return v;
 }
 return {create,settle,act,update,view,resolve,draw,storage,batches};
})();
if(typeof module!=='undefined')module.exports=PriceTrial;
