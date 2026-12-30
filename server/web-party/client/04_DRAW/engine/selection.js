// V53. Автономная модель для просмотра. В общей игре карту выбирает сервер перед каждым прокрутом.
const DrawEngine=(()=>{
 const ids=Array.from({length:18},(_,i)=>i+1),full=(1<<18)-1,bit=id=>1<<(id-1);
 function random(n){
  if(!Number.isSafeInteger(n)||n<1||n>2**32)throw Error('Недопустимый диапазон');
  const bound=Math.floor(2**32/n)*n,buf=new Uint32Array(1);
  do{globalThis.crypto.getRandomValues(buf)}while(buf[0]>=bound);
  return buf[0]%n
 }
 function mask(list){
  let x=0;
  for(const id of list){if(!ids.includes(id))throw Error('Неизвестное испытание');x|=bit(id)}
  return x===full?0:x
 }
 function roster(keys){
  if(!Array.isArray(keys)||keys.length<3||keys.length>8||new Set(keys).size!==keys.length||
    keys.some(p=>typeof p!=='string'||!p.trim()))throw Error('Нужно от 3 до 8 разных игроков')
 }
 function advance(seen,id){
  const next=mask([...seen,id]);return {seen:ids.filter(x=>next&bit(x)),rollover:next===0}
 }
 // В игре вызывается один раз при запуске каждого прокрута.
 // Исключаем ранее сыгранные в партии карты даже при смене личного цикла.
 function pick(history,played,rnd=random){
  const used=played.reduce((bits,id)=>bits|bit(id),0),left=6-played.length;
  if(left<=0)throw Error('Все шесть испытаний уже выбраны.');
  const keys=Object.keys(history);roster(keys);
  const old=keys.map(k=>mask(history[k]));
  const pool=ids.filter(x=>!(used&bit(x))&&!old.some(m=>m&bit(x)));
  if(pool.length>=left)return pool[rnd(pool.length)];
  // Число продолжений для каждой маски. Пока есть общее новое, берём только его.
  // После сброса личного цикла повторов у этого игрока в текущей партии уже не будет.
  const memo=new Map();
  function solve(picked,remaining){
   if(!remaining)return {cost:0,ways:1};
   if(memo.has(picked))return memo.get(picked);
   const active=old.filter(m=>(m|picked)!==full);
   const options=[];let zero=false;
   for(const id of ids)if(!(bit(id)&picked)){
    let cost=0;for(const m of active)if(m&bit(id))cost++;
    if(!cost)zero=true;
    options.push({id,cost})
   }
   const result={cost:Infinity,ways:0,choices:[]};
   for(const {id,cost} of options){
    if(zero&&cost)continue;
    const tail=solve(picked|bit(id),remaining-1),total=cost+tail.cost;
    if(total<result.cost){result.cost=total;result.ways=0;result.choices=[]}
    if(total===result.cost){result.ways+=tail.ways;result.choices.push([id,tail.ways])}
   }
   memo.set(picked,result);return result
  }
  const node=solve(used,left);let ticket=rnd(node.ways);
  for(const [id,n] of node.choices){
   if(ticket<n)return id;
   ticket-=n
  }
  throw Error('Нет подходящей карты.')
 }
 // Пакетный расчёт нужен только для тестов и анализа смешанных составов.
 function choose(history,rnd=random){
  const choices=[];
  while(choices.length<6)choices.push(pick(history,choices,rnd));
  return choices
 }
 function next(db){
  const g=db.game;
  if(g.phase!=='spin'||g.done>=6)throw Error('Жеребьёвка сейчас недоступна.');
  if(g.plan.length>g.done)return;
  const history=Object.fromEntries(g.team.map(k=>[k,db.players[k]?.seen||[]]));
  g.plan.push(pick(history,g.plan))
 }
 const fresh=()=>({version:1,players:{},games:0,game:null});
 function start(db,team){
  if(db.game)throw Error('Партия уже идёт');
  roster(team);
  db.game={team:[...team],plan:[],done:0,phase:'spin',run:Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')};
  next(db);return current(db)
 }
 function current(db){
  const g=db.game;
  if(!g)return null;
  const phase=g.phase,position=Math.min(g.done+1,6);
  return {run:g.run,position,phase,...(phase==='open'?{id:g.plan[g.done]}:{})}
 }
 function phase(db,from,to){
  if(!db.game||db.game.phase!==from||!['spin:sealed','sealed:open','event:spin'].includes(from+':'+to))throw Error('Неверный переход');
  db.game.phase=to;if(to==='spin')next(db);return current(db)
 }
 function complete(db,run,position,id){
  const g=db.game;
  if(!g||g.run!==run||!Number.isInteger(position)||position<1||position>6||!ids.includes(id)||g.plan[position-1]!==id)throw Error('Результат не совпадает с жеребьёвкой');
  if(position<=g.done)return current(db);
  if(g.phase!=='open'||position!==g.done+1)throw Error('Сначала открой карту');
  const updates=g.team.map(key=>{
   const player=db.players[key]||{cycle:1,seen:[]};
   const a=advance(player.seen,id);
   return [key,{...player,cycle:player.cycle+Number(a.rollover),seen:a.seen}]
  });
  for(const [key,p] of updates)db.players[key]=p;
  g.done++;g.phase=g.done===6?'final':g.done===3?'event':'spin';
  if(g.phase==='spin')next(db);
  if(g.done===6)db.games++;
  return current(db)
 }
 return {ids,pick,choose,advance,current,phase,complete,start,fresh,close(db){db.game=null}}
})();
if(typeof module!=='undefined')module.exports=DrawEngine;
