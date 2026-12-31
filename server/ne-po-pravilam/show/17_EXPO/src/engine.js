'use strict';
// В сетевой игре только сервер хранит проекты, назначения и бюллетени.
const ExpoTrial=(()=>{
 const B=typeof module==='undefined'?ExpoBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 function random(n){
  check(n>0,'В банке закончились варианты.');
  const uint=new Uint32Array(1),limit=2**32-2**32%n;
  do crypto.getRandomValues(uint);while(uint[0]>=limit);
  return uint[0]%n;
 }
 function mix(a){a=[...a];for(let j=a.length-1;j>0;j--){const k=random(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 function deal(n){
  const pool=mix(B.products),aud=mix(B.audiences),fn=mix(B.features),ex=B.excluded_pairs;
  return Array.from({length:n},()=>{
   const p=pool.pop();
   const a=aud.splice(aud.findIndex(x=>!ex.product_audience.some(y=>y.product===p.id&&y.audience===x.id)),1)[0];
   const f=fn.splice(fn.findIndex(x=>!ex.product_feature.some(y=>y.product===p.id&&y.feature===x.id)),1)[0];
   return {product:p.text,audience:a.text,feature:f.text};
  });
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'rules',phase:0,ready:[],until:null,skips:[]};
 }
 function stage(s,step,until=null){s.phase++;s.step=step;s.ready=[];s.until=until}
 function settle(t,ps){
  for(const j of t.expo.ids){
   const bids=mix(t.expo.ids.filter(i=>t.orders[i].type===1&&t.orders[i].target===j));
   for(const i of bids.slice(1)){
    t.orders[i].refund=true;ps[i].influence+=t.orders[i].price;
   }
  }
 }
 function prepare(t,bot){
  const s=t.expo;
  const pool=deal(s.ids.length+t.orders.filter(o=>o.type===0&&o.card===0).length);
  s.order=mix(s.ids);s.index=-1;
  const cycle=mix(s.ids),flaws=mix(B.flaws),audits=mix(B.audit_questions);
  s.seats=s.ids.map(i=>{
   const o=t.orders[i],a=t.incoming[i],boost=o.type===0?o.card:-1,attack=a&&!a.blocked?a.card:-1;
   const projects=pool.splice(0,boost===0?2:1);
   const questions=boost===3?mix(attack===2?B.audit_questions:B.press_questions).slice(0,3):attack===2?[audits.pop()]:[];
   return {i,boost,attack,projects,questions,flaw:attack===1?flaws.pop():null,
    ask:cycle[(cycle.indexOf(i)+1)%cycle.length],
    choice:projects.length===1?0:bot(i)?random(2):null,
    press:questions.length<=1?0:bot(i)?random(3):null,
    draft:s.ids.map(()=>0),ballot:null};
  });
  stage(s,'prep');
 }
 const project=p=>p.projects[p.choice??0];
 const question=p=>p.questions[p.press??0]||null;
 const allowed=(s,i)=>s.ids.filter(j=>j!==i&&!s.skips.includes(j));
 function valid(s,i,b){
  const targets=allowed(s,i);
  if(!Array.isArray(b)||b.length!==s.ids.length||!s.ids.every(j=>Number.isInteger(b[j])&&b[j]>=0&&b[j]<=3&&(!b[j]||targets.includes(j))))return false;
  const spent=b.filter(Boolean);
  return !spent.length||spent.length===Math.min(targets.length,2)&&spent.reduce((a,n)=>a+n,0)===(targets.length===1?3:4);
 }
 const pitchSeconds=seat=>90+(seat.boost===2?10:0);
 const questionSeconds=60;
 function next(s,now,bot){
  do s.index++;while(s.index<s.order.length&&s.skips.includes(s.order[s.index]));
  if(s.index===s.order.length){
   stage(s,'invest');
   for(const p of s.seats)if(bot(p.i)){
    const [a,b]=mix(allowed(s,p.i)),votes=p.draft.slice();
    if(a!=null)votes[a]=b==null?3:random(2)+2;
    if(b!=null)votes[b]=4-votes[a];
    p.ballot=votes;
   }
   return;
  }
  s.speaker=s.order[s.index];
  stage(s,'pitch',now+pitchSeconds(s.seats[s.speaker])*1000);
 }
 function update(s,now,auto,bot){
  // Считаем от последнего дедлайна даже после сна вкладки или переподключения.
  while(s.until!=null&&now>=s.until){
   if(s.step==='pitch')stage(s,'question',s.until+questionSeconds*1000);
   else next(s,s.until,bot);
  }
  if(!s.until&&s.step!=='purchase')for(const i of s.ids){
   if(auto(i)&&!s.ready.includes(i))s.ready.push(i);
  }
 }
 function results(s){
  const raw=s.ids.map(j=>s.seats.reduce((n,p)=>n+(p.ballot?.[j]||0),0)),best=Math.max(...raw);
  s.results=s.seats.map(p=>{
   const i=p.i,skip=s.skips.includes(i),n=skip?0:raw[i];
   const tax=Number(n>0&&p.attack===3),bonus=Number(n>0&&p.boost===1)*2;
   return {i,skip,raw:n,tax,bonus,gain:Math.min(12,(n-tax)*2+bonus),favorite:best>0&&n===best};
  });
  stage(s,'result');
 }
 function act(t,i,d,now,host,auto,bot,absent){
  const s=t.expo;
  update(s,now,auto,bot);
  check(s.phase===d.phase&&s.ids.includes(i)&&s.step!=='purchase');
  if(d.op==='skip'){
   check(host&&d.confirm===true&&['prep','pitch','question'].includes(s.step)&&s.ids.includes(d.target)&&absent(d.target)&&s.order.indexOf(d.target)>s.index&&!s.skips.includes(d.target),'Пропустить можно только отсутствующего до его выхода.');
   s.skips.push(d.target);return false;
  }
  check(!s.until,'Выступление уже началось.');
  const p=s.seats?.[i];
  if(d.op==='force')check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
  else{
   if(s.ready.includes(i)&&d.op==='ready')return false;
   check(!s.ready.includes(i),'Решение уже принято.');
   if(s.step==='prep'&&d.op==='choose'){
    check(['choice','press'].includes(d.field)&&Number.isInteger(d.index));
    const a=d.field==='choice'?p.projects:p.questions;
    check(a.length>=2&&a[d.index]);p[d.field]=d.index;return false;
   }
   if(s.step==='invest'){
    check(!p.ballot&&d.op==='vote'&&valid(s,i,d.ballot),'Выбери 3 + 1, 2 + 2 или воздержись.');
    p.ballot=d.ballot.slice();
   }else{
    check(d.op==='ready');
    if(s.step==='prep')check(p.choice!==null&&p.press!==null,'Заверши выбор.');
   }
   s.ready.push(i);
   if(s.ready.length<s.ids.length)return false;
  }
  switch(s.step){
   case 'rules':stage(s,'purchase');break;
   case 'prep':next(s,now,bot);break;
   case 'invest':results(s);break;
   case 'result':return true;
   default:check(false);
  }
  return false;
 }
 function view(t,i,ps,bot,absent){
  const s=t.expo,p=s.seats?.[i],{phase,step,until,ready}=s;
  const v={kind:'expo',self:i,phase,step,until,ready:ready.slice(),training:s.ids.some(bot),
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,
   order:t.orders[i],incoming:t.incoming?.[i],resolved:t.resolved};
  if(step==='rules')return v;
  v.sequence=s.order;v.skips=s.skips.slice();
  v.absent=s.order.filter((j,k)=>k>s.index&&absent(j)&&!s.skips.includes(j));
  if(step==='prep'){
   Object.assign(v,{projects:p.projects,questions:p.questions,choice:p.choice,press:p.press,flaw:p.flaw,
     askFor:s.seats.find(x=>x.ask===i).i});
  }else if(until){
   const j=s.speaker,x=s.seats[j];
   Object.assign(v,{slot:s.index,speaker:j,ask:x.ask,missing:absent(x.ask),project:project(x),seconds:step==='question'?questionSeconds:pitchSeconds(x)});
   if(i===j||i===x.ask||step==='question')v.question=question(x);
   if(i===j){v.flaw=x.flaw;v.tv=x.attack===0}
  }else{
   v.projects=s.seats.map(x=>s.skips.includes(x.i)?null:project(x));
   if(step==='invest')v.ballot=p.ballot?.slice()||null;
   if(step==='result'){
    v.results=s.results;
    v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   }
  }
  return v;
 }
 return {create,settle,prepare,update,act,view,deal,valid};
})();
if(typeof module!=='undefined')module.exports=ExpoTrial;
