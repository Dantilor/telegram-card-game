'use strict';
// В сетевой игре только сервер хранит истории, черновики и голоса.
const PressTrial=(()=>{
 const B=typeof module==='undefined'?PressBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 function random(n){
  check(n>0,'В банке закончились варианты.');
  const uint=new Uint32Array(1),limit=2**32-2**32%n;
  do crypto.getRandomValues(uint);while(uint[0]>=limit);
  return uint[0]%n;
 }
 function mix(a){a=[...a];for(let j=a.length-1;j>0;j--){const k=random(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 const stories=B.stories;
 function norm(text){
  return Array.from(text.normalize('NFKC'),c=>B.fold[c]??c.toLowerCase()).join('')
   .replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 }
 function syntax(text){
  return typeof text==='string'&&Array.from(text).length<=150&&!/[\p{Cs}\u202A-\u202E\u2066-\u2069]/u.test(text)&&!!norm(text);
 }
 function deck(){
  const categories=mix(new Set(stories.map(s=>s.category)));
  const lists=categories.map(c=>mix(stories.filter(s=>s.category===c).map(s=>s.id)));
  const batches=[];
  for(let n=0;n<4;n++)for(const start of [0,3])batches.push(mix(lists.slice(start,start+3).map(a=>a.pop())));
  return mix(batches).flat();
 }
 // Сохраняется каждый показ, даже если остальные два выпуска не доиграли.
 function draw(db,used){
  const people=db.game.team.map(k=>db.players[k]);
  const records=people.map(p=>p.press??{seen:[],deck:[]});
  const base=records.find(p=>p.deck?.length===stories.length&&p.seen.length<stories.length)?.deck||deck();
  const pools=records.map(p=>p.seen.length>=stories.length?[]:p.seen);
  const cats=used.map(id=>stories.find(s=>s.id===id).category);
  const candidates=base.filter(id=>!used.includes(id)).map(id=>{
   const category=stories.find(s=>s.id===id).category;
   const repeats=pools.filter(a=>a.includes(id)).length;
   return {id,rank:repeats*2+Number(cats.includes(category))};
  });
  const {id}=candidates.sort((a,b)=>a.rank-b.rank)[0];
  people.forEach((p,i)=>{p.press={deck:base,seen:[...new Set([...pools[i],id])]}});
  used.push(id);
  return stories.find(s=>s.id===id);
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'rules',phase:0,round:0,ready:[],until:null,used:[],totals:ids.map(()=>0),caught:ids.map(()=>0),past:[]};
 }
 function stage(s,step,until=null){s.phase++;s.step=step;s.ready=[];s.until=until}
 function settle(t,ps){
  for(const j of t.press.ids){
   const bids=mix(t.press.ids.filter(i=>t.orders[i].type===1&&t.orders[i].target===j));
   for(const i of bids.slice(1)){
    t.orders[i].refund=true;ps[i].influence=Math.min(8,ps[i].influence+t.orders[i].price);
   }
  }
 }
 const writeMs=90000, rushPenaltyMs=15000;
 function begin(t,db,now,bot){
  const s=t.press;
  s.story=draw(db,s.used);s.round++;
  s.writeStart=now;
  stage(s,'write',now+writeMs);
  const special=s.round===2,reserve=mix(s.story.reserve);
  s.seats=s.ids.map(i=>{
   const o=t.orders[i],a=t.incoming[i];
   const up=special&&o.type===0?o.card:-1,down=special&&a&&!a.blocked?a.card:-1;
   return {up,down,deadline:s.until-(down===0?rushPenaltyMs:0),draft:bot(i)?reserve.pop()||'':'',
    leak:[],vote:null,rev:0};
  });
  s.opts=null;s.results=null;
 }
 function choices(story,drafts){
  const aliases=new Set([story.truth,...story.aliases].map(norm));
  const map=new Map(),add=(text,i)=>{
   const key=norm(text);if(!key||aliases.has(key))return;
   if(!map.has(key))map.set(key,{text:text.trim(),authors:[],truth:false});
   if(i!=null)map.get(key).authors.push(i);
  };
  drafts.forEach((text,i)=>{if(syntax(text))add(text,i)});
  const need=map.size?3:2;
  for(const text of mix(story.reserve)){
   if(map.size>=need)break;
   add(text,null);
  }
  return mix([{text:story.truth,authors:[],truth:true},...map.values()]);
 }
 function openVote(t,ps,bot){
  const s=t.press;stage(s,'vote');
  s.opts=choices(s.story,s.seats.map(p=>p.draft));
  for(const i of s.ids){
   const p=s.seats[i];
   if(p.down===1){
    const j=s.opts.findIndex(x=>x.authors.includes(i));
    const pool=j<0?[]:s.ids.filter(k=>!s.opts[j].authors.includes(k));
    if(pool.length)s.seats[pool[random(pool.length)]].leak.push(j);
    else{
     const buyer=t.orders.findIndex(o=>o.type===1&&!o.refund&&o.target===i);
     const o=t.orders[buyer];
     if(o){ps[buyer].influence=Math.min(8,ps[buyer].influence+o.price);o.refund=true;o.failed=true}
    }
   }
   if(bot(i)){
    const [main,backup]=mix(s.opts.map((_,k)=>k).filter(k=>!s.opts[k].authors.includes(i)));
    p.vote={main,backup:p.up===1?backup:null};
   }
  }
 }
 function points(hit,n,up,down){
  const truth=hit?(down===3?1:2):0;
  const bluff=n?n+1+Number(up===2)-Number(down===2):0;
  return {truth,bluff,gain:Math.min(4,truth+bluff)};
 }
 function reveal(s){
  const correct=s.opts.findIndex(x=>x.truth);
  s.results=s.ids.map(i=>{
   const p=s.seats[i],hit=p.vote?.main===correct||p.vote?.backup===correct;
   const own=s.opts.findIndex(x=>x.authors.includes(i));
   const caught=own<0?0:s.seats.filter(x=>x.vote?.main===own).length;
   const pts=points(hit,caught,p.up,p.down);
   s.totals[i]+=pts.gain;s.caught[i]+=caught;
   return {i,...pts,caught,total:s.totals[i],fooled:s.caught[i]};
  });
  s.past.push(s.results.map(x=>x.gain));
  stage(s,'reveal');
 }
 function update(t,ps,now,auto,bot){
  const s=t.press;
  const syncReady=()=>{for(const i of s.ids)if(!s.ready.includes(i)&&(auto(i)||s.step==='write'&&now>=s.seats[i].deadline))s.ready.push(i)};
  if(s.step==='purchase')return;
  syncReady();
  if(s.step==='write'&&(now>=s.until||s.ready.length===s.ids.length)){openVote(t,ps,bot);syncReady()}
 }
 function act(t,i,d,now,host,auto,bot,ps,db){
  const s=t.press;
  update(t,ps,now,auto,bot);
  check(s.phase===d.phase&&s.ids.includes(i)&&s.step!=='purchase');
  const p=s.seats?.[i];
  if(d.op==='force'){
   check(host&&d.confirm===true&&s.step!=='write','Дождись завершения приёма текстов.');
  }else{
   if(s.ready.includes(i)&&d.op==='ready')return false;
   check(!s.ready.includes(i),'Решение уже зафиксировано.');
   if(s.step==='write'){
    check(now<p.deadline&&now>=s.writeStart,'Приём текстов завершён.');
    check(d.op==='draft'||d.op==='publish');
    check(Number.isSafeInteger(d.rev)&&d.rev>p.rev,'Черновик уже обновлён.');
    check(syntax(d.text)||d.text===''&&d.op==='publish','Нужен текст до 150 символов.');
    p.draft=d.text.trim();p.rev=d.rev;
    if(d.op==='draft')return false;
   }else if(s.step==='vote'){
    const {main,backup=null}=d;
    const valid=j=>Number.isInteger(j)&&!!s.opts[j]&&!s.opts[j].authors.includes(i);
    check(d.op==='vote'&&(main===null?backup===null:valid(main)&&(backup===null||p.up===1&&backup!==main&&valid(backup))),'Проверь свой выбор.');
    p.vote={main,backup};
   }else check(d.op==='ready');
   s.ready.push(i);
   if(s.ready.length<s.ids.length)return false;
  }
  switch(s.step){
   case 'rules':stage(s,'purchase');break;
   case 'write':openVote(t,ps,bot);break;
   case 'vote':reveal(s);break;
   case 'reveal':if(s.round<3)begin(t,db,now,bot);else stage(s,'result');break;
   case 'result':return true;
   default:check(false);
  }
  return false;
 }
 function view(t,i,ps,bot){
  const s=t.press,p=s.seats?.[i],{phase,step,until,ready,round}=s;
  const v={kind:'press',self:i,phase,step,round,until,ready:ready.slice(),training:s.ids.some(bot),
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,
   order:t.orders[i],incoming:t.incoming?.[i],resolved:t.resolved};
  if(step==='rules')return v;
  const x=s.story;v.question=x.question;
  if(step==='write'){
   Object.assign(v,{writeStart:s.writeStart,deadline:p.deadline,draft:p.draft,rev:p.rev});
   if(p.up===0)v.suggestions=x.reserve;
   if(p.up===3)v.hint=x.hint;
  }
  if(step==='vote'){
   v.options=s.opts.map((o,j)=>({text:o.text,own:o.authors.includes(i),leak:p.leak.includes(j)}));
   v.alternate=p.up===1;v.vote=p.vote;
  }
  if(step==='reveal'){
   const {title,category,truth,explanation,source_url}=x;
   v.story={title,category,truth,explanation,source_url};
   v.options=s.opts.map((o,j)=>({...o,count:s.seats.filter(y=>y.vote?.main===j).length}));
   v.vote=p.vote;v.match=!!p.draft&&!v.options.some(o=>o.authors.includes(i));
   v.results=s.results;
  }
  if(step==='result'){
   v.results=s.results;v.past=s.past;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&(!o.refund||o.failed)?[{i,target:o.target,card:o.card,blocked:o.blocked,failed:o.failed}]:[]);
  }
  return v;
 }
 return {create,settle,begin,update,act,view,deck,draw,choices,norm,syntax,points};
})();
if(typeof module!=='undefined')module.exports=PressTrial;
