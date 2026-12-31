'use strict';
const RiskTrial=(()=>{
 const bank=typeof module==='undefined'?RiskBank:require('./content.js');
 const check=(ok,message='Этап уже завершён.')=>{if(!ok)throw Error(message)};
 const range=n=>Array.from({length:n},(_,i)=>i);
 const random=n=>{
  const bound=4294967296-4294967296%n,x=new Uint32Array(1);
  do crypto.getRandomValues(x);while(x[0]>=bound);
  return x[0]%n;
 };
 function shuffle(numbers){
  const a=numbers.slice();
  for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 const points=sum=>Math.min(4,Math.ceil(sum/2));
 function create(t){
  const config=bank.boards.find(b=>b.players.includes(t.orders.length));
  check(config,'Для испытания нужно от 3 до 8 игроков.');
  const seats=t.orders.map((o,i)=>{
   const a=t.incoming[i];
   return {boost:o.type===0?o.card:-1,attack:a&&!a.blocked?a.card:-1,gain:0,total:0};
  });
  return {phase:0,round:0,step:'rules',start:null,until:null,ready:[],config,seats,rounds:[]};
 }
 function stage(s,step,time,duration){
  s.phase++;s.step=step;s.start=time;s.until=duration?time+duration:null;s.ready=[];
 }
 function prepare(board,boost,attack){
  const cells=range(board.length);
  let blocked=[],seen=[];
  if(attack===1){
   const count=Math.floor(cells.length/4),precious=Math.ceil(count*.75);
   const take=(high,n)=>shuffle(cells.filter(c=>(board[c]>=2)===high)).slice(0,n);
   blocked=shuffle([...take(true,precious),...take(false,count-precious)]);
  }
  const available=shuffle(cells.filter(c=>!blocked.includes(c)));
  if(boost===0)seen=available.slice(0,4);
  if(boost===3)seen=available.filter(c=>board[c]>=2).slice(0,1);
  const known=Object.fromEntries(seen.map(c=>[c,board[c]]));
  return {boost,attack,blocked,known,limit:bank.picks+(boost===1?1:0)-(attack===0?1:0),
   picks:[],armor:[],locked:false,deadline:null};
 }
 function inspect(s,time){
  s.round++;
  const raw=Object.entries(bank.values).flatMap(([k,val])=>Array(s.config[k]).fill(val));
  do s.board=shuffle(raw);while(s.rounds.some(r=>r.board.every((n,i)=>n===s.board[i])));
  for(const seat of s.seats)seat.turn=prepare(s.board,s.round===2?seat.boost:-1,s.round===2?seat.attack:-1);
  stage(s,'inspect',time);
 }
 function choose(s,time){
  stage(s,'choose',time,40000);
  for(const {turn:p} of s.seats){
   p.deadline=time+(p.attack===2?20000:40000);
   p.botAt=time+2200+random(5000);
  }
  s.until=Math.max(...s.seats.map(a=>a.turn.deadline));
 }
 function edit(p,cell,armor,size){
  check(!p.locked,'Выбор уже принят.');
  check(Number.isInteger(cell)&&cell>=0&&cell<size&&!p.blocked.includes(cell),'Эта клетка недоступна.');
  if(armor){
   check(p.boost===2&&p.picks.includes(cell),'Сначала выбери клетку.');
   if(p.armor.includes(cell))p.armor=p.armor.filter(c=>c!==cell);
   else{check(p.armor.length<2,'Броня защищает две клетки.');p.armor.push(cell)}
  }else if(p.picks.includes(cell)){
   p.picks=p.picks.filter(c=>c!==cell);p.armor=p.armor.filter(c=>c!==cell);
  }else{
   check(p.picks.length<p.limit,'Сначала сними одну отметку.');p.picks.push(cell);
  }
 }
 // Бот использует только доступные ему подсказки.
 function robot(p,size,now){
  if(p.locked||p.botAt>Math.min(now,p.deadline))return;
  const pool=shuffle(range(size).filter(c=>!p.blocked.includes(c)));
  pool.sort((a,b)=>(p.known[b]??1)-(p.known[a]??1));
  p.picks=pool.slice(0,p.limit);
  if(p.boost===2)p.armor=p.picks.slice(0,2);
  p.locked=true;
 }
 function settle(board,turns){
  const rows=turns.map(({picks,armor},i)=>({i,picks:picks.slice(),armor:armor.slice(),won:[],broken:[],fragile:null,loot:0,gain:0}));
  const cells=board.map((value,c)=>{
   const ids=rows.filter(p=>p.picks.includes(c)).map(p=>p.i);
   const guards=ids.filter(i=>rows[i].armor.includes(c));
   const winner=!value?null:ids.length===1?ids[0]:guards.length===1?guards[0]:null;
   if(winner!==null){rows[winner].won.push(c);rows[winner].loot+=value}
   if(value&&ids.length>1)for(const i of ids)if(i!==winner)rows[i].broken.push(c);
   return {ids,winner};
  });
  for(const row of rows){
   if(turns[row.i].attack===3&&row.won.length){
    row.fragile=row.won.reduce((best,c)=>board[c]>board[best]?c:best);
    row.loot--;
   }
   row.gain=points(row.loot);
  }
  return {board:board.slice(),rows,cells};
 }
 function freeze(s,time,auto,bot){
  for(const [i,{turn:p}] of s.seats.entries()){
   if(auto(i)&&!bot(i)){p.picks=[];p.armor=[]}
   p.locked=true;
  }
  stage(s,'freeze',time,5000);
 }
 function advance(s,time){
  switch(s.step){
   case 'rules':inspect(s,time);break;
   case 'inspect':choose(s,time);break;
   case 'freeze':{
    const out=settle(s.board,s.seats.map(x=>x.turn));
    for(const row of out.rows){s.seats[row.i].gain+=row.gain;s.seats[row.i].total+=row.loot}
    s.rounds.push(out);stage(s,'reveal',time,15000);break;
   }
   case 'reveal':stage(s,'tally',time,20000);break;
   case 'tally':if(s.round<bank.rounds)inspect(s,time);else stage(s,'results',time);break;
  }
 }
 function update(s,now,auto,bot){
  for(;;){
   if(s.step==='choose'){
    s.seats.forEach(({turn:p},i)=>{
     if(bot(i))robot(p,s.board.length,now);
     if(now>=p.deadline)p.locked=true;
    });
    if(s.seats.every(({turn:p})=>p.locked)){
     freeze(s,Math.min(now,s.until),auto,bot);continue;
    }
   }
   if(s.until!==null&&now>=s.until){advance(s,s.until);continue}
   if(['rules','inspect','tally','results'].includes(s.step))s.seats.forEach((_,i)=>{
    if(auto(i)&&!s.ready.includes(i))s.ready.push(i);
   });
   return;
  }
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);check(d.phase===s.phase);
  if(d.op==='force'||d.op==='ready'){
   check(['rules','inspect','tally','results'].includes(s.step));
   if(d.op==='force')check(host&&d.confirm===true&&s.until===null);
   else{
    if(!s.ready.includes(i))s.ready.push(i);
    if(s.ready.length!==s.seats.length)return false;
   }
   if(s.step==='results')return true;
   advance(s,now);
  }else{
   check(s.step==='choose');
   const p=s.seats[i].turn;
   check(!p.locked&&now<p.deadline,'Выбор уже принят.');
   if(d.op==='lock'){check(p.picks.length===p.limit,'Отметь все клетки.');p.locked=true}
   else{check(d.op==='pick'||d.op==='armor');edit(p,d.cell,d.op==='armor',s.board.length)}
  }
  update(s,now,auto,bot);return false;
 }
 function view(t,i,ps){
  const s=t.risk;
  const v={kind:'risk',self:i,phase:s.phase,step:s.step,round:s.round,until:s.until,start:s.start,ready:s.ready.slice(),resolved:true,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,order:t.orders[i],incoming:t.incoming[i],config:s.config};
  if(s.step==='rules')return v;
  if(s.step==='results'){
   v.rounds=s.rounds;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   v.result=s.seats.map(({gain,total},i)=>({i,gain,total})).sort((a,b)=>b.gain-a.gain||b.total-a.total);
   return v;
  }
  const {picks,armor,blocked,known,limit,locked,deadline,attack,boost}=s.seats[i].turn;
  Object.assign(v,{picks:picks.slice(),armor:armor.slice(),blocked,known,limit,locked,deadline,attack,boost});
  if(s.step==='reveal'||s.step==='tally')v.out=s.rounds.at(-1);
  return v;
 }
 return {points,create,prepare,settle,update,act,view};
})();
if(typeof module!=='undefined')module.exports=RiskTrial;
