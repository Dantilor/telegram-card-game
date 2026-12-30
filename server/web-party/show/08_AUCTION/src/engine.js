'use strict';
// Секреты хранятся на стороне комнаты. Клиенту отдаётся только view().
const Auction=(()=>{
 const lots=typeof module==='undefined'?AuctionLots:require('./catalog.js');
 function rnd(n){
  let x;do{x=crypto.getRandomValues(new Uint32Array(1))[0]}while(x>=4294967296-4294967296%n);
  return x%n;
 }
 const choose=a=>a[rnd(a.length)];
 function create(t){
  const n=t.orders.length,budget=6+Math.ceil(n/2),ids=lots.map(x=>x.id);
  const deck=Array.from({length:n+1},(_,i)=>{
   const value=i===n?4+rnd(7):1+rnd(8),lo=Math.max(1,value-2),hi=Math.min(value,6);
   return {id:ids.splice(rnd(ids.length),1)[0],value,hints:i===n?null:Array.from({length:n},()=>lo+rnd(hi-lo+1))};
  });
  const seats=t.orders.map((o,i)=>{
   const buff=o.type===0?o.card:-1,attack=t.incoming[i],debuff=attack&&!attack.blocked?attack.card:-1;
   const reserve=+(debuff===3&&buff!==3),frozen=debuff===0?2:0;
   return {buff,debuff,reserve,frozen,cash:budget+(buff===0?2:0)-reserve-frozen,priority:buff===2,discount:buff===3&&debuff!==3,active:false,purchases:[]};
  });
  return {seats,deck,step:'rules',phase:0,index:0,ready:[],until:null,history:[]};
 }
 function limit(a,p){
  return p.debuff===2?Math.min(p.cash,3):p.cash;
 }
 function hint(a,p,i){
  const lot=a.deck[a.index];
  if(!lot.hints||p.debuff===1&&a.index<2)return null;
  if(p.buff===1)return [lot.value];
  return [lot.hints[i],lot.hints[i]+2];
 }
 function bidBot(a,i){
  const p=a.seats[i],cap=limit(a,p),h=hint(a,p,i);
  if(!cap)return 0;
  if(a.index===a.seats.length)return Math.min(cap,Math.round(p.cash*choose([.6,.8,1])));
  const valuation=h?(h[0]+h.at(-1))/2:4;
  const budget=p.cash/(a.seats.length+1-a.index);
  return Math.max(0,Math.min(cap,Math.round(valuation*.51+budget*.35+rnd(3)-2.4)));
 }
 function open(a,now,isBot){
  a.phase++;a.step='bid';a.ready=[];
  a.until=now+(a.index===a.seats.length?20000:25000);
  a.bids=a.seats.map(()=>null);
  a.seats.forEach((p,i)=>{if(isBot(i)){a.bids[i]=bidBot(a,i);p.active=true}});
 }
 function reveal(a){
  const lot=a.deck[a.index],high=Math.max(0,...a.bids);
  const tied=a.bids.flatMap((b,i)=>b===high&&high>0?[i]:[]);
  const rights=tied.length>1?tied.filter(i=>a.seats[i].priority):[];
  const winner=tied.length?choose(rights.length?rights:tied):-1;
  let cost=0;
  if(winner>=0){
   const p=a.seats[winner];
   cost=high-Number(p.discount)+p.reserve;
   p.cash-=cost-p.reserve;p.reserve=0;p.discount=false;
   if(rights.length)p.priority=false;
   p.purchases.push({id:lot.id,value:lot.value,cost,secret:!lot.hints});
  }
  a.history.push({winner,high,cost,tie:tied.length>1,right:rights.length>0,bids:a.bids.slice(),id:lot.id,value:lot.value});
  a.step='reveal';a.phase++;a.until=null;a.ready=[];
 }
 function settle(a){
  a.phase++;a.step='total';a.ready=[];
  for(const p of a.seats){
   p.cash+=p.reserve;p.reserve=0;
   const main=p.purchases.some(t=>!t.secret);
   p.adjust=main?Number(p.buff===1)-Number(p.debuff===1):0;
   p.value=p.purchases.reduce((s,t)=>s+t.value,0);
   p.bonus=Math.floor(p.cash/3);
   p.gain=p.active?Math.max(0,Math.min(12,p.value+p.bonus+p.adjust)):0;
  }
 }
 function update(a,now,auto){
  if(a.step==='bid'){
   if(now>=a.until||a.bids.every(b=>b!==null))reveal(a);
  }
  if(a.step!=='bid')a.seats.forEach((_,i)=>{if(auto(i)&&!a.ready.includes(i))a.ready.push(i)});
 }
 function act(a,i,d,now,host,auto,bot){
  if(d.phase!==a.phase)throw Error('Эти торги уже закрыты.');
  if(a.step==='bid'){
   const p=a.seats[i];
   if(d.op!=='bid'||now>=a.until||a.bids[i]!==null||!Number.isInteger(d.bid)||d.bid<0||d.bid>limit(a,p))throw Error('Проверь ставку.');
   a.bids[i]=d.bid;p.active=true;
  }else{
   if(d.op==='force'&&host&&d.confirm===true)a.ready=a.seats.map((_,j)=>j);
   else if(d.op==='ready'){if(!a.ready.includes(i))a.ready.push(i)}
   else throw Error('Дождись готовности игроков.');
   if(a.ready.length===a.seats.length){
    if(a.step==='total')return true;
    if(a.step==='rules')open(a,now,bot);
    else if(a.index===a.seats.length)settle(a);
    else {a.index++;open(a,now,bot)}
   }
  }
  update(a,now,auto);return false;
 }
 function view(t,i,ps){
  const a=t.auction,p=a.seats[i],last=a.step==='total',secret=a.index===ps.length;
  const v={kind:'auction',resolved:true,order:t.orders[i],incoming:t.incoming[i],self:i,phase:a.phase,step:a.step,
   index:a.index,secret,until:a.until,ready:a.ready.slice(),history:a.history.slice(),me:{...p},balance:Math.min(8,ps[i].influence+Number(last)),
   players:ps.map(({name,avatar,score},id)=>({id,name,avatar,score:score+(last?a.seats[id].gain:0),...(last?{gain:a.seats[id].gain}:{})}))};
  if(a.step==='bid'){
   v.bid=a.bids[i];v.count=a.bids.filter(x=>x!==null).length;
   v.limit=limit(a,p);v.hint=hint(a,p,i);if(!secret)v.lot=a.deck[a.index].id;
  }
  return v;
 }
 return {create,view,act,update,limit,hint};
})();
if(typeof module!=='undefined')module.exports=Auction;
