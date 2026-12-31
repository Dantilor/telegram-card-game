'use strict';
const LogicTrial=(()=>{
 const bank=typeof module==='undefined'?LogicBank:require('./content.js');
 const check=(ok,message='Этап уже завершён.')=>{if(!ok)throw Error(message)};
 const valid=i=>Number.isInteger(i)&&i>=0&&i<3;
 function random(n){
  const lim=4294967296-4294967296%n,x=new Uint32Array(1);
  do crypto.getRandomValues(x);while(x[0]>=lim);
  return x[0]%n;
 }
 function shuffled(items){
  const a=items.slice();
  for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a;
 }
 // Больше свободных карточек в категории — выше её приоритет.
 // Так для постоянной компании хватает ровно восьми игр без повторов.
 function draw(histories){
  const categories=[...new Set(bank.map(d=>d.category))];
  const groups=shuffled(categories).map(c=>{
   const pool=shuffled(bank.filter(d=>d.category===c)).map(({id})=>({id,cost:histories.filter(h=>h.includes(id)).length}));
   pool.sort((a,b)=>a.cost-b.cost);
   return {...pool[0],left:pool.filter(x=>x.cost===0).length};
  });
  return groups.sort((a,b)=>a.cost-b.cost||b.left-a.left).slice(0,3).map(x=>x.id);
 }
 function remember(history,ids){
  let h=history.slice();
  for(const id of ids){if(!h.includes(id))h.push(id);if(h.length===bank.length)h=[]}
  return h;
 }
 // Динамическое программирование по маске занятых мест. Выбираем один
 // равновероятный номер среди всех назначений минимальной стоимости.
 function assign(ids,history,rng=random){
  if(ids.length<3)return {};
  const memo=new Map();
  function solve(i,mask){
   if(i===ids.length)return {cost:0,ways:1};
   if(memo.has(mask))return memo.get(mask);
   const from=ids[i],r={cost:Infinity,ways:0,edges:[]};
   for(let j=0;j<ids.length;j++){
    const to=ids[j],bit=1<<j;
    if((mask&bit)||to===from)continue;
    const tail=solve(i+1,mask|bit);
    const cost=tail.cost+Number(history.some(round=>round[from]===to));
    if(!tail.ways||cost>r.cost)continue;
    if(cost<r.cost){r.cost=cost;r.ways=0;r.edges=[]}
    r.ways+=tail.ways;r.edges.push({to,bit,ways:tail.ways});
   }
   memo.set(mask,r);return r;
  }
  let ticket=rng(solve(0,0).ways),mask=0;
  const result={};
  for(let i=0;i<ids.length;i++){
   for(const e of solve(i,mask).edges){
    if(ticket<e.ways){result[ids[i]]=e.to;mask|=e.bit;break}
    ticket-=e.ways;
   }
  }
  return result;
 }
 function create(t,histories=[]){
  const seats=t.orders.map((o,i)=>{
   const attack=t.incoming[i];
   return {boost:o.type===0?o.card:-1,attack:attack&&!attack.blocked?attack.card:-1,gain:0};
  });
  return {phase:0,step:'rules',round:0,until:null,start:null,ready:[],deck:draw(histories),history:[],seats,turns:[]};
 }
 function begin(s,step,time,duration){
  s.phase++;s.step=step;s.start=time;s.until=duration?time+duration:null;s.ready=[];
 }
 function choose(s,time){
  s.round++;
  begin(s,'choose',time,30000);
  s.seats.forEach(p=>{
   const boost=s.round===2?p.boost:-1,attack=s.round===2?p.attack:-1;
   p.turn={own:null,confirmed:false,target:null,tries:[],locked:false,boost,attack,
    seconds:(attack===0?15:35)+(boost===2?20:0),botAt:time+3500+random(13000)};
  });
 }
 function match(s,time,auto,bot){
  const ids=s.seats.flatMap(({turn:p},j)=>valid(p.own)&&(!auto(j)||bot(j))?[j]:[]);
  if(ids.length<3){reveal(s,time,true);return}
  const pairs=assign(ids,s.history);s.history.push(pairs);
  for(const j of ids)s.seats[j].turn.target=pairs[j];
  begin(s,'pair',time,5000);
 }
 function guess(s,time){
  let end=0;
  for(const {turn:p} of s.seats){
   if(p.target===null)continue;
   p.end=time+p.seconds*1000;p.open=p.attack===2?p.end-10000:time;
   p.botAt=time+3000+random(Math.min(p.seconds*1000-4000,16000));
   end=Math.max(end,p.end);
  }
  begin(s,'guess',time,end-time);
 }
 function tap(p,k,truth){
  check(!p.locked&&valid(k),'Выбери доступный ответ.');
  if(p.boost===0||p.boost===1){
   check(!p.tries.includes(k)&&p.tries.length<2,'Выбери другой вариант.');
   p.tries.push(k);
   p.locked=p.boost===1?(k===truth||p.tries.length===2):p.attack===1&&p.tries.length===2;
  }else{
   p.tries=[k];p.locked=p.attack===1;
  }
 }
 function reveal(s,time,skip=false){
  const rows=s.seats.map(({turn:p},i)=>{
   const hit=!skip&&p.target!==null&&p.tries.includes(s.seats[p.target].turn.own);
   const gain=hit?4:0;
   s.seats[i].gain+=gain;
   return {i,own:p.own,target:p.target,tries:p.tries.slice(),gain};
  });
  s.turns.push({id:s.deck[s.round-1],skip,rows});
  begin(s,'reveal',time,skip?5000:40000);
 }
 function advance(s,time){
  switch(s.step){
   case 'rules':choose(s,time);break;
   case 'pair':guess(s,time);break;
   case 'guess':reveal(s,time);break;
   case 'reveal':
    if(s.round<3)choose(s,time);
    else begin(s,'results',time,null);
    break;
  }
 }
 function update(s,now,auto,bot){
  for(;;){
   if(s.step==='choose'||s.step==='guess'){
    const guessing=s.step==='guess';
    s.seats.forEach(({turn:p},i)=>{
     if(bot(i)&&now>=p.botAt){
      if(!guessing&&!p.confirmed){p.own=random(3);p.confirmed=true}
      if(guessing&&p.target!==null&&!p.locked){
       const truth=s.seats[p.target].turn.own;
       for(const k of shuffled([0,1,2])){
        tap(p,k,truth);
        if(p.locked||p.boost!==0&&p.boost!==1||p.tries.length===2)break;
       }
       p.locked=true;
      }
     }
     if(guessing&&p.target!==null&&now>=p.end)p.locked=true;
    });
    const done=s.seats.every(({turn:p},i)=>auto(i)&&!bot(i)||(guessing?p.target===null||p.locked:p.confirmed));
    if(done||now>=s.until){
     const time=Math.min(now,s.until);
     if(guessing)reveal(s,time);else match(s,time,auto,bot);
     continue;
    }
   }
   if(s.until!==null&&now>=s.until){advance(s,s.until);continue}
   if(['rules','results','reveal'].includes(s.step))s.seats.forEach((_,i)=>{if(auto(i)&&!s.ready.includes(i))s.ready.push(i)});
   return;
  }
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);check(d.phase===s.phase);
  const p=s.seats[i].turn;
  if(d.op==='force'||d.op==='ready'){
   check(['rules','results','reveal'].includes(s.step));
   if(d.op==='force')check(host&&d.confirm===true&&s.until===null);
   else{
    if(!s.ready.includes(i))s.ready.push(i);
    if(s.ready.length!==s.seats.length)return false;
   }
   if(s.step==='results')return true;
   advance(s,now);
  }else if(s.step==='choose'){
   check(!p.confirmed);
   if(d.op==='pick'){check(valid(d.choice));p.own=d.choice}
   else{check(d.op==='lock'&&valid(p.own),'Сначала выбери вариант.');p.confirmed=true}
  }else if(s.step==='guess'){
   check(p.target!==null&&!p.locked&&now<p.end,'Время прогноза вышло.');
   if(d.op==='pick')tap(p,d.choice,s.seats[p.target].turn.own);
   else if(d.op==='remove'){
    check(p.boost===0&&p.attack!==1&&p.tries.includes(d.choice));
    p.tries=p.tries.filter(n=>n!==d.choice);
   }else{
    check(d.op==='lock'&&p.boost!==1&&p.tries.length===(p.boost===0?2:1),'Заверши выбор.');
    p.locked=true;
   }
  }else throw Error('Сейчас выбор закрыт.');
  update(s,now,auto,bot);return false;
 }
 function view(t,i,ps,now){
  const s=t.logic,p=s.seats[i].turn;
  const v={kind:'logic',self:i,phase:s.phase,step:s.step,round:s.round,until:s.until,start:s.start,ready:s.ready.slice(),resolved:true,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,order:t.orders[i],incoming:t.incoming[i]};
  if(s.step==='rules')return v;
  if(s.step==='results'){
   v.turns=s.turns;v.result=s.seats.map((p,i)=>({i,gain:p.gain})).sort((a,b)=>b.gain-a.gain);
   return v;
  }
  v.id=s.deck[s.round-1];v.boost=p.boost;v.attack=p.attack;
  if(s.step==='choose'){v.own=p.own;v.locked=p.confirmed}
  if(s.step==='pair'||s.step==='guess'){
   v.active=p.target!==null;
   if(v.active){
    const hidden=p.attack===2&&(s.step==='pair'||now<p.open);
    if(!hidden)v.target=p.target;
    if(s.step==='guess'){
     v.deadline=p.end;v.seconds=p.seconds;v.tries=p.tries.slice();v.locked=p.locked;
     if(hidden)v.opens=p.open;
     if(p.boost===1&&p.tries.length)v.retryHit=p.tries.includes(s.seats[p.target].turn.own);
    }
   }
  }
  if(s.step==='reveal')v.reveal=s.turns.at(-1);
  return v;
 }
 return {draw,remember,assign,create,update,view,act};
})();
if(typeof module!=='undefined')module.exports=LogicTrial;
