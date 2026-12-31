'use strict';
const AlarmTrial=(()=>{
 const bank=typeof module==='undefined'?AlarmBank:require('./content.js');
 const cards=new Map(bank.map(c=>[c.index,c])),slots=[0,1,2,3,4];
 const check=(ok,message='Этот ход уже завершён.')=>{if(!ok)throw Error(message)};
 const key='gnh.alarm.deck.v1';
 let cache=null,store={
  read(){try{return JSON.parse(localStorage.getItem(key))??cache}catch{return cache}},
  write(ids){cache=ids;try{localStorage.setItem(key,JSON.stringify(ids))}catch{}}
 };
 function storage(adapter){store=adapter}
 const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
 function pick(a){
  const n=a.length,b=new Uint32Array(1);check(n);
  do crypto.getRandomValues(b);while(b[0]>=2**32-2**32%n);
  return a[b[0]%n];
 }
 function draw(){
  let rest=store.read();
  if(!Array.isArray(rest)||rest.some(n=>!cards.has(n))||new Set(rest).size!==rest.length)rest=[];
  const selected=rest.slice(0,15);rest=rest.slice(selected.length);
  if(selected.length<15){
   const pool=[...cards.keys()],shuffled=[];
   while(pool.length)shuffled.push(pool.splice(pool.indexOf(pick(pool)),1)[0]);
   rest=shuffled.filter(n=>!selected.includes(n)).concat(shuffled.filter(n=>selected.includes(n)));
   selected.push(...rest.splice(0,15-selected.length));
  }
  store.write(rest);return selected;
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  const ids=Array.from({length:n},(_,i)=>i);
  // Разные оценки свободных мест. Смещение повторяется для всех ходов одного бота.
  const bias=ids.map(()=>pick([-7,-4,0,4,7]));
  return {ids,bias,step:'prep',phase:1,round:1,stage:0,ready:[],past:[],totals:ids.map(()=>0)};
 }
 function grade(board,up,down){
  const sorted=board.map(x=>x.index).sort((a,b)=>b-a);
  const hits=board.map((x,j)=>x.manual&&x.index===sorted[j]);
  const base=Math.min(4,hits.filter(Boolean).length);
  const insurance=Number(up===3&&base<2&&board.every(x=>x.manual));
  const fee=Number(down===2&&[2,3].includes(base+insurance));
  return {board,hits,base,insurance,fee,score:base+insurance-fee};
 }
 function stage(s,step,now){s.phase++;s.step=step;s.ready=[];s.start=now}
 function begin(t,now){
  const s=t.alarm;
  s.deck??=draw();s.round_id=id();s.stage=0;s.active=s.pool.slice();
  s.sequence=s.deck.slice(5*s.round-5,5*s.round);
  s.seats=s.ids.map(i=>{
   const o=t.orders[i],a=t.incoming[i],live=s.round===2;
   const up=live&&o.type===0?o.card:-1,down=live&&a&&!a.blocked?a.card:-1;
   return {board:slots.map(()=>null),commands:[],bias:s.bias?.[i]??0,up,down,block:down===1?pick(slots):null};
  });
  stage(s,'place',now);
 }
 const placing=s=>s.step==='place'||s.step==='swap';
 const active=(s,i)=>s.active.includes(i)&&(s.step==='place'||s.seats[i].up===1);
 const free=(s,b)=>slots.filter(p=>!b.board[p]&&(s.stage>=2||p!==b.block));
 const pairs=b=>slots.filter(j=>b.board[j]&&b.board[j+1]);
 function choose(s,i,action,manual){
  const b=s.seats[i],board=b.board;
  if(s.step==='place')board[action]={index:s.sequence[s.stage],manual};
  else if(action!==null)[board[action],board[action+1]]=[board[action+1],board[action]];
  s.ready.push(i);
 }
 function botChoice(s,b){
  if(s.step==='swap')return pairs(b).find(j=>b.board[j].index<b.board[j+1].index)??null;
  // Бот знает только уже открытые индексы и свой диапазон.
  const n=s.sequence[s.stage],x=b.down===0&&s.stage<2&&!(b.up===0&&s.stage===1)?(n<=50?25:75):n;
  const cost=j=>Math.abs(100-(j+.5)*20-x-b.bias)+b.board.reduce((v,c,k)=>v+Number(c&&(c.index-x)*(k-j)>0)*150,0);
  // При равенстве оценок по-прежнему предпочитаем меньший индекс.
  return free(s,b).sort((j,k)=>cost(j)-cost(k)||k-j)[0];
 }
 function finish(s,now){
  const rows=s.seats.map((b,i)=>{
   const result=s.active.includes(i)?grade(b.board,b.up,b.down):{score:0,board:[]};
   s.totals[i]+=result.score;return result;
  });
  s.past.push({rows,sorted:s.sequence.slice().sort((x,y)=>y-x)});
  stage(s,'reveal',now);
 }
 function update(t,ps,now,bot,present){
  const s=t.alarm;
  while(placing(s)){
   for(const i of s.active){
    if(!active(s,i)||s.ready.includes(i))continue;
    const b=s.seats[i];
    if(bot(i))choose(s,i,botChoice(s,b),true);
    else if(!present(i))choose(s,i,s.step==='swap'?null:pick(free(s,b)),false);
   }
   if(s.active.some(i=>active(s,i)&&!s.ready.includes(i)))return;
   if(s.step==='swap')stage(s,'place',now);
   else if(++s.stage===5)finish(s,now);
   else stage(s,s.stage===4&&s.active.some(i=>s.seats[i].up===1)?'swap':'place',now);
  }
  s.pool=s.ids.filter(present);
  s.ready=s.ready.filter(i=>s.pool.includes(i));
  for(const i of s.pool)if(bot(i)&&!s.ready.includes(i))s.ready.push(i);
  if(s.step==='prep'&&s.pool.length<3)short(t,ps,now);
 }
 function short(t,ps,now){
  const s=t.alarm;
  if(s.past.length<2){
   t.orders.forEach((o,j)=>{if(o.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
   t.orders.fill({type:-1});t.incoming.fill(null);
  }
  s.short=true;stage(s,'result',now);
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.alarm;
  check(s.ids.includes(i)&&present(i)&&d.phase===s.phase);
  if(placing(s)){
   if(d.op==='force'){
    check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
    for(const j of s.active)if(active(s,j)&&!s.ready.includes(j))
     choose(s,j,s.step==='swap'?null:pick(free(s,s.seats[j])),false);
    update(t,ps,now,bot,present);return false;
   }
   const b=s.seats[i],cmd=d.command_id;
   check(d.op===s.step&&active(s,i)&&!s.ready.includes(i)&&now>=s.start);
   check(d.round_id===s.round_id&&d.stage===s.stage&&d.mode===s.step);
   check(typeof cmd==='string'&&cmd.trim()&&cmd.length<=128&&!b.commands.includes(cmd));
   let action=d.pos;
   if(s.step==='place')check(free(s,b).includes(action),'Выбери свободное место.');
   else{
    const p=d.pair;
    check(p===null||Array.isArray(p)&&p.length===2&&p.every(x=>Number.isInteger(x)&&b.board[x])&&Math.abs(p[0]-p[1])===1,'Выбери соседние занятые места.');
    action=p===null?null:Math.min(...p);
   }
   b.commands.push(cmd);choose(s,i,action,true);
  }else{
   if(d.op==='force')check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
   else{
    check(d.op==='ready'&&s.pool.includes(i)&&!s.ready.includes(i));
    if(s.pool.some(j=>j!==i&&!s.ready.includes(j))){s.ready.push(i);return false}
   }
   if(s.step==='result')return true;
   if(s.round===3&&s.step==='reveal')stage(s,'result',now);
   else if(s.pool.length<3)short(t,ps,now);
   else{if(s.step==='reveal')s.round++;begin(t,now)}
  }
  update(t,ps,now,bot,present);return false;
 }
 function view(t,i,ps,bot){
  const s=t.alarm,{step,phase,round}=s;
  const v={kind:'alarm',phase,step,round,self:i,players:ps.map(({name,avatar,score})=>({name,avatar,score})),
   resolved:true,balance:ps[i].influence,order:t.orders[i],incoming:t.incoming[i],training:s.ids.some(bot)};
  if(placing(s)){
   const b=s.seats[i],j=s.stage,n=s.sequence[j],swap=step==='swap',done=s.ready.includes(i);
   const blur=!swap&&b.down===0&&j<2&&!(b.up===0&&j===1);
   const mask=x=>blur&&x===n?(x<=50?'1–50':'51–100'):x;
   const visible=x=>({index:mask(x),text:cards.get(x).text,category:cards.get(x).category});
   Object.assign(v,{stage:j,mode:step,round_id:s.round_id,can:active(s,i)&&!done,done,
    board:b.board.map(c=>c?{...visible(c.index),manual:c.manual}:null)});
   if(!swap){
    v.card=visible(n);v.block=j<2?b.block:null;
    if(b.up===0&&j<3)v.preview=s.sequence[j+1];
    if(b.up===2&&j===0){const k=s.sequence.filter(x=>x>n).length;v.anchor=k<2?'1–2':k===2?'3':'4–5'}
   }
  }else{
   v.pool=s.pool;v.ready=s.ready;
   if(step==='reveal'||step==='result'){
    const project=h=>({sorted:h.sorted.map(n=>cards.get(n)),own:h.rows[i],scores:h.rows.map(r=>r.score)});
    if(step==='reveal')v.outcome=project(s.past.at(-1));
    else{
     v.past=s.past.map(project);v.totals=s.totals;v.short=!!s.short;
     v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
    }
   }
  }
  return v;
 }
 return {create,view,act,update,grade,draw,storage};
})();
if(typeof module!=='undefined')module.exports=AlarmTrial;
