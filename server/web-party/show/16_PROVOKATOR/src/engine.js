'use strict';
// В сетевой игре этот модуль работает только на сервере.
const ProvTrial=(()=>{
 const {config:C,topics,reserves,cards}=typeof module==='undefined'?ProvBank:require('./content.js');
 const switchAt=cards[6].parameters.at_second,blockEnd=switchAt+cards[6].parameters.new_claim_block_seconds;
 const rushEnd=cards[7].parameters.claim_deadline,seconds=C.seconds.talk;
 const check=(x,m='Этот этап уже завершён.')=>{if(!x)throw Error(m)};
 const random=n=>{
  const a=new Uint32Array(1),lim=4294967296-4294967296%n;
  do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n;
 };
 function mix(items){const a=[...items];for(let j=a.length-1;j>0;j--){const k=random(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 const pick=a=>a[random(a.length)];
 const others=(s,i)=>s.ids.filter(j=>j!==i);
 const other=(s,i,j)=>s.ids.includes(j)&&j!==i;
 function create(n){
  check(C.players.includes(n));
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'rules',phase:0,round:0,ready:[],until:null,totals:ids.map(()=>0),past:[],usedTopics:[]};
 }
 function stage(s,k){
  s.step=k;s.phase++;s.until=null;s.ready=[];
 }
 function settle(t,players){
  // В этом испытании конфликт целей разрешается жребием после всех покупок.
  players.forEach((p,target)=>{
   const bids=t.orders.map((o,i)=>o.type===1&&o.target===target?i:-1).filter(i=>i>=0);
   if(bids.length<2)return;
   const winner=pick(bids);
   for(const i of bids)if(i!==winner){t.orders[i].refund=true;players[i].influence+=t.orders[i].price}
  });
 }
 function prepare(t,deck,bot){
  const s=t.prov;
  stage(s,'prep');s.round++;
  if(!deck.length)deck.push(...mix(topics.map(x=>x.id)));
  const at=deck.findIndex(id=>!s.usedTopics.includes(id));
  check(at>=0);
  const id=deck.splice(at,1)[0];s.usedTopics.push(id);
  const topic=topics.find(x=>x.id===id);
  s.topic={id,title:topic.title,prompt:topic.prompt};
  const base=mix(topic.words),spare=mix(reserves.find(x=>x.topic_id===id).words);
  const special=s.round===C.modifier_round;
  s.seats=s.ids.map(i=>{
   const o=t.orders[i],a=t.incoming[i];
   const boost=special&&o.type===0?o.card:-1,attack=special&&a&&!a.blocked?a.card:-1;
   const p={boost,attack,base:base[i],plan:boost===0?spare.pop():null,change:attack===2?spare.pop():null,
    dead:attack===1?pick(others(s,i)):null,choice:null,priority:null,switched:false,frozen:false,
    leaked:[],intel:null,marks:[],requests:[],answers:{},challenges:[],withdrawn:[],reports:[],votes:{}};
   if(bot(i)){if(boost===0)p.choice=random(2);if(boost===1)p.priority=pick(others(s,i))}
   return p;
  });
  s.spare=spare;s.claims=[];s.disputes=[];s.results=null;
 }
 function startTalk(s,now){
  // Сначала зафиксировать все слова. Подсказки никогда не используют будущие замены.
  s.seats.forEach((p,i)=>{
   p.initial=p.choice===1?p.plan:p.base;
   if(p.boost===1&&p.priority===null)p.priority=pick(others(s,i));
  });
  s.seats.forEach((p,i)=>{
   if(p.attack===0)s.seats[pick(others(s,i))].leaked.push({i,word:p.initial.lemma});
   if(p.boost===3){
    const target=pick(others(s,i));
    const words=mix([s.seats[target].initial,...mix(s.spare).slice(0,2)]).map(w=>w.lemma);
    p.intel={target,words};
   }
  });
  stage(s,'talk');s.start=now;s.until=now+seconds*1000;
 }
 const current=p=>p.switched?p.change:p.initial;
 function intervals(p){
  const split=p.switched?switchAt:seconds;
  return [{word:p.initial.lemma,from:0,to:split},...(p.switched?[{word:p.change.lemma,from:split,to:seconds}]:[])];
 }
 function mark(s,p,d,now,i){
  check(other(s,i,d.target),'Выбери соперника.');
  check(typeof d.requestId==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(d.requestId),'Повтори выбор.');
  if(p.requests.includes(d.requestId))return;
  const elapsed=now-s.start;
  check(elapsed>=0&&now<s.until&&!p.frozen&&!(p.attack===3&&elapsed>=rushEnd*1000),'Отметки уже закрыты.');
  const j=p.marks.findIndex(m=>m.target===d.target);
  if(j>=0)p.marks.splice(j,1);
  else{
   check(!p.switched||elapsed>=blockEnd*1000,'Дождись открытия новых ловушек.');
   check(p.marks.length<C.claim_cap,'Можно отметить только двоих.');
   const w=current(p);
   p.marks.push({target:d.target,word:w.lemma,wordId:w.id,at:elapsed});
  }
  p.requests.push(d.requestId);
 }
 function review(s,bot){
  stage(s,'review');
  for(const [i,p] of s.seats.entries()){
   // В тренировке генерируются только демонстрационные отметки.
   if(bot(i)&&!p.marks.length){
    const j=pick(others(s,i));
    p.marks.push({target:j,word:p.initial.lemma,wordId:p.initial.id,at:30000});
   }
   for(const m of p.marks){
    const w=intervals(p).find(x=>x.word===m.word);
    s.claims.push({id:s.claims.length,author:i,target:m.target,...w});
   }
  }
  for(const c of s.claims)if(bot(c.target))s.seats[c.target].answers[c.id]='yes';
 }
 const eligible=(d,i)=>d.owner!=null?i!==d.owner:i!==d.author&&i!==d.target;
 const withdrawn=(s,c)=>s.seats[c.author].withdrawn.includes(c.id);
 function disputes(s,bot){
  for(const c of s.claims){
   if(withdrawn(s,c))continue;
   if(s.seats[c.target].answers[c.id]!=='yes'||s.seats.some(p=>p.challenges.includes(c.id)))
    s.disputes.push({...c,claim:c.id,id:s.disputes.length});
  }
  for(const owner of s.ids){
   if(!s.seats[owner].reports.includes(owner)&&s.seats.some(p=>p.reports.includes(owner)))
    s.disputes.push({id:s.disputes.length,owner});
  }
  if(!s.disputes.length)return score(s);
  stage(s,'dispute');
  for(const d of s.disputes)for(const i of s.ids)
   if(bot(i)&&eligible(d,i))s.seats[i].votes[d.id]='unsure';
 }
 function majority(s,d){
  const voters=s.ids.filter(i=>eligible(d,i));
  const yes=voters.filter(i=>s.seats[i].votes[d.id]==='yes').length;
  return {yes,total:voters.length,passed:yes>voters.length/2};
 }
 function score(s){
  const settled=s.claims.map(c=>{
   const vote=s.disputes.find(d=>d.claim===c.id);
   const tally=vote?majority(s,vote):null;
   const dropped=withdrawn(s,c),valid=!dropped&&(!tally||tally.passed);
   const p=s.seats[c.author];
   const points=valid?((p.priority===c.target?4:C.points_per_valid_claim)-Number(p.dead===c.target)):0;
   return {...c,dropped,valid,tally,points};
  });
  s.results=s.seats.map((p,i)=>{
   const mine=settled.filter(c=>c.author===i),hits=mine.filter(c=>c.valid);
   const incoming=settled.filter(c=>c.valid&&c.target===i).length;
   const d=s.disputes.find(d=>d.owner===i),tally=d?majority(s,d):null;
   const fault=p.reports.includes(i)||!!tally?.passed;
   const bonus=Number(p.boost===2&&hits.length===1&&incoming<=1||p.boost===3&&hits.some(c=>c.target===p.intel.target));
   const gain=fault?0:Math.min(C.round_cap,bonus+hits.reduce((a,b)=>a+b.points,0));
   s.totals[i]+=gain;
   return {i,gain,bonus,bonusType:bonus?p.boost:null,fault,tally,claims:mine,total:s.totals[i]};
  });
  s.past.push(s.results.map(r=>r.gain));stage(s,'result');
 }
 function update(s,now,auto,bot){
  if(s.step==='talk'){
   if(now>=s.start+switchAt*1000)for(const p of s.seats)if(p.attack===2&&!p.switched&&!p.frozen){
    if(p.marks.length===2)p.frozen=true;else p.switched=true;
   }
   if(now>=s.until)review(s,bot);
  }
  if(!['talk','purchase'].includes(s.step))for(const i of s.ids)if(auto(i)&&!s.ready.includes(i))s.ready.push(i);
 }
 function advance(t,now,bot,deck){
  const s=t.prov;
  switch(s.step){
   case 'skipped':return true;
   case 'rules':stage(s,'purchase');break;
   case 'prep':startTalk(s,now);break;
   case 'review':disputes(s,bot);break;
   case 'dispute':score(s);break;
   case 'result':if(s.round===C.rounds)return true;prepare(t,deck,bot);break;
   default:throw Error('Сейчас идёт разговор.');
  }
  return false;
 }
 const answers=['yes','no','unsure'];
 function toggle(a,x){const i=a.indexOf(x);if(i===-1)a.push(x);else a.splice(i,1)}
 function complete(s,p,i){
  if(s.step==='prep')return !(p.boost===0&&p.choice===null||p.boost===1&&p.priority===null);
  if(s.step==='review')return s.claims.every(c=>c.target!==i||p.answers[c.id]);
  if(s.step==='dispute')return s.disputes.every(d=>!eligible(d,i)||p.votes[d.id]);
  return true;
 }
 function act(t,i,d,now,host,auto,bot,deck){
  const s=t.prov;
  update(s,now,auto,bot);check(s.phase===d.phase);
  const p=s.seats?.[i];
  if(s.step==='talk'){
   check(d.op==='mark','Дождись конца разговора.');mark(s,p,d,now,i);return false;
  }
  check(s.step!=='purchase');
  if(d.op==='force'){
   check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
   if(s.step==='prep')for(const [j,x] of s.seats.entries())if(!s.ready.includes(j)){x.priority=null;x.choice=null}
   return advance(t,now,bot,deck);
  }
  if(d.op==='ready'){
   if(s.ready.includes(i))return false;
   check(complete(s,p,i),'Сначала ответь на все вопросы.');
   s.ready.push(i);
   return s.ready.length===s.ids.length?advance(t,now,bot,deck):false;
  }
  check(!s.ready.includes(i),'Выбор уже подтверждён.');
  if(s.step==='prep'){
   if(d.op==='plan'){check(p.boost===0&&[0,1].includes(d.choice));p.choice=d.choice}
   else{check(d.op==='priority'&&p.boost===1&&other(s,i,d.target));p.priority=d.target}
  }else if(s.step==='review'){
   if(d.op==='report'){check(s.ids.includes(d.owner));toggle(p.reports,d.owner)}
   else{
    const c=s.claims[d.claim];check(Number.isInteger(d.claim)&&c);
    if(d.op==='answer'){check(i===c.target&&answers.includes(d.value));p.answers[c.id]=d.value}
    else if(d.op==='challenge')toggle(p.challenges,c.id);
    else if(d.op==='withdraw'){
     check(i===c.author);if(!p.withdrawn.includes(c.id))p.withdrawn.push(c.id);
    }else check(false);
   }
  }else if(s.step==='dispute'){
   const x=s.disputes[d.item];
   check(d.op==='vote'&&Number.isInteger(d.item)&&x&&eligible(x,i)&&answers.includes(d.value));
   p.votes[x.id]=d.value;
  }else check(false);
  return false;
 }
 function view(t,i,ps,bot){
  const s=t.prov,p=s.seats?.[i],{round,phase,step,topic,until}=s;
  const v={kind:'prov',self:i,phase,step,round,topic,until,ready:s.ready.slice(),training:s.ids.some(bot),
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,
   order:t.orders[i],incoming:t.incoming?.[i],resolved:t.resolved};
  if(step==='skipped')return {...v,completed:s.past.length,total:s.totals[i]};
  if(step==='rules')return v;
  v.complete=complete(s,p,i);
  if(step==='prep'){
   v.word=p.base.lemma;v.alt=p.plan?.lemma;v.choice=p.choice;v.priority=p.priority;v.dead=p.dead;
  }
  if(step==='talk'){
   v.start=s.start;v.word=current(p).lemma;v.marks=p.marks.map(({target,word})=>({target,word}));
   v.frozen=p.frozen;v.switched=p.switched;v.dead=p.dead;v.intel=p.intel;v.leaked=p.leaked;v.priority=p.priority;
   v.markUntil=s.start+(p.attack===3?rushEnd:seconds)*1000;
   v.resume=p.switched?s.start+blockEnd*1000:null;v.switchAt=p.attack===2&&!p.switched&&!p.frozen?s.start+switchAt*1000:null;
  }
  if(['review','dispute','result'].includes(step)){
   v.words=s.seats.map(intervals);v.claims=s.claims;
   if(step==='review')Object.assign(v,{answers:p.answers,challenges:p.challenges,reports:p.reports,withdrawn:p.withdrawn});
   if(step==='dispute'){v.items=s.disputes.filter(d=>eligible(d,i));v.votes=p.votes}
   if(step==='result'){
    v.results=s.results;v.past=s.past;
    if(round===3)v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   }
  }
  return v;
 }
 return {create,settle,prepare,update,act,view};
})();
if(typeof module!=='undefined')module.exports=ProvTrial;
