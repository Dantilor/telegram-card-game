'use strict';
// Единственные часы раунда передаёт сервер. Состояние можно сериализовать посреди речи.
const Improv=(()=>{
 const bank=typeof module==='undefined'?ImprovBank:require('./content.js');
 const phrases=['Вообще-то это была идея моего стоматолога.','Сначала я тоже думал, что это сыр.','И тут бухгалтер достал укулеле.','У меня есть разрешение от голубей.','Так мы и потеряли второй диван.','Моя бабушка может подтвердить каждое слово.','С тех пор я не доверяю круглым столам.','Но есть нюанс. Я был в ластах.'];
 const roles=['Веди репортаж как спортивный комментатор.','Говори как ведущий прогноза погоды.','Оправдывайся как звезда на церемонии вручения наград.','Говори как экскурсовод в музее.','Веди себя как восторженный продавец телемагазина.','Говори как диктор документального фильма о природе.'];
 const ensure=(ok,msg='Этот этап уже завершён.')=>{if(!ok)throw Error(msg)};
 function rnd(n){
  let x;do{x=crypto.getRandomValues(new Uint32Array(1))[0]}while(x>=4294967296-4294967296%n);
  return x%n;
 }
 const pick=a=>a.length?a[rnd(a.length)]:undefined;
 function mix(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const indices=a=>a.map((_,i)=>i);
 function create(t){
  const ids=indices(t.orders),pool=mix(indices(bank)),ring=mix(ids);
  ensure(ids.length>=3&&ids.length<=8);
  const seats=t.orders.map((o,i)=>{
   const boost=o.type===0?o.card:-1,hit=t.incoming[i],attack=hit&&!hit.blocked?hit.card:-1;
   const options=pool.splice(0,boost===0?2:1);
   return {options,chosen:boost===0?null:options[0],boost,attack,slot:null,
    sender:ring[(ring.indexOf(i)+1)%ids.length],extra:attack===1?'Скажи во время речи «'+pick(phrases)+'»':attack===2?pick(roles):'',
    performed:false,ballot:null};
  });
  return {seats,phase:0,step:'rules',ready:[],until:null,index:0,order:[],speaker:null,twist:null};
 }
 function lineUp(s){
  const ids=indices(s.seats);
  const win=slot=>pick(ids.filter(i=>s.seats[i].slot===slot));
  const first=win('first'),last=win('last');
  s.order=mix(ids.filter(i=>i!==first&&i!==last));
  if(first!=null)s.order.unshift(first);
  if(last!=null)s.order.push(last);
 }
 function enter(s,step,now,len=0){
  s.phase++;s.step=step;s.ready=[];s.until=len?now+len*1000:null;
 }
 function speak(s,now,bot){
  const p=s.seats[s.speaker];
  enter(s,'talk',now,120);s.openAt=now+(p.attack===3?55:20)*1000;s.autoAt=now+65000;
  s.botAt=bot(p.sender)?s.openAt+rnd(s.autoAt-s.openAt):null;
  s.selected=rnd(3);s.sentAt=null;s.twist=null;
 }
 function prepare(s,now,bot){
  const p=s.seats[s.speaker];
  if(p.attack===0)speak(s,now,bot);
  else enter(s,'prep',now,p.boost===2?50:30);
 }
 function start(s,now,auto,bot){
  s.speaker=s.order[s.index];s.twist=null;
  const p=s.seats[s.speaker];
  if(p.chosen==null&&!auto(s.speaker))return enter(s,'pick',now,p.attack===0?10:0);
  p.chosen??=pick(p.options);prepare(s,now,bot);
 }
 function fire(s,at){
  if(s.twist!==null)return;
  s.sentAt=at;s.twist=s.selected;
 }
 function rank(seats){
  const votes=seats.map((p,i)=>seats.filter(x=>x.ballot===i).length);
  return seats.map((p,i)=>{
   const count=votes[i],place=p.performed?1+seats.filter((a,j)=>a.performed&&votes[j]>count).length:null;
   const gain=!p.performed?0:!count?2:([10,7,5][place-1]??2);
   return {i,count,place,gain};
  }).sort((a,b)=>(a.place??99)-(b.place??99));
 }
 function advance(s,now,auto,bot){
  switch(s.step){
   case 'rules':lineUp(s);enter(s,'queue',now);break;
   case 'queue':start(s,now,auto,bot);break;
   case 'pick':s.seats[s.speaker].chosen??=s.seats[s.speaker].options[0];prepare(s,now,bot);break;
   case 'recap':
    if(++s.index<s.order.length)start(s,now,auto,bot);
    else {s.speaker=null;enter(s,'vote',now)}
    break;
   case 'vote':
    for(const seat of s.seats)seat.ballot??=-1;
    s.result=rank(s.seats);enter(s,'results',now);break;
   case 'results':return true;
  }
  update(s,now,auto,bot);return false;
 }
 function update(s,now,auto,bot){
  if(s.step==='pick'&&(auto(s.speaker)||s.until!==null&&now>=s.until)){
   s.seats[s.speaker].chosen=s.seats[s.speaker].options[0];
   prepare(s,s.until===null?now:Math.min(now,s.until),bot);
  }
  if(s.step==='prep'&&now>=s.until)speak(s,s.until,bot);
  if(s.step==='talk'){
   const at=s.botAt??s.autoAt;
   if(now>=at)fire(s,at);
   if(now>=s.until){
    const i=s.speaker;s.seats[i].performed=!auto(i)||bot(i);
    enter(s,'recap',s.until);
   }
  }
  if(s.step==='pick'||s.until!==null)return;
  s.seats.forEach((p,i)=>{
   if(!auto(i)||s.ready.includes(i))return;
   if(s.step==='rules'&&p.boost===3)p.slot=pick(['first','last']);
   if(s.step==='vote'&&p.ballot===null){
    const options=indices(s.seats).filter(j=>i!==j&&s.seats[j].performed);
    p.ballot=bot(i)&&options.length?pick(options):-1;
   }
   s.ready.push(i);
  });
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);
  ensure(d.phase===s.phase);
  const seat=s.seats[i],p=s.seats[s.speaker];
  if(d.op==='force'){
   ensure(host&&d.confirm===true&&s.until===null,'Во время таймера переход недоступен.');
   return advance(s,now,auto,bot);
  }
  if(s.step==='pick'){
   ensure(i===s.speaker&&d.op==='choose'&&[0,1].includes(d.choice));
   seat.chosen=seat.options[d.choice];return advance(s,now,auto,bot);
  }
  if(s.step==='talk'){
   ensure(p.sender===i&&s.twist===null&&['arm','fire'].includes(d.op)&&[0,1,2].includes(d.choice),'Подстава недоступна.');
   if(d.op==='fire')ensure(now>=s.openAt&&now<s.autoAt,'Сейчас подставу отправить нельзя.');
   s.selected=d.choice;if(d.op==='fire')fire(s,now);return false;
  }
  ensure(s.until===null);
  if(s.step==='recap'&&d.op==='absent'){
   ensure((host||i===s.speaker)&&d.confirm===true);
   p.performed=false;return false;
  }
  if(s.ready.includes(i))return false;
  if(s.step==='vote'){
   ensure(d.op==='vote'&&Number.isInteger(d.choice)&&(d.choice===-1||d.choice!==i&&s.seats[d.choice]?.performed),'Выбери другого выступившего игрока или воздержись.');
   seat.ballot=d.choice;
  }else{
   ensure(d.op==='ready');
   if(s.step==='rules'&&seat.boost===3){
    ensure(['first','last'].includes(d.slot),'Выбери время выхода.');seat.slot=d.slot;
   }
  }
  s.ready.push(i);
  return s.ready.length===s.seats.length?advance(s,now,auto,bot):false;
 }
 function view(t,i,ps,bot){
  const s=t.improv,me=s.seats[i],a=s.speaker,p=s.seats[a],live=s.step==='talk',speaking=a===i;
  const v={kind:'improv',self:i,phase:s.phase,step:s.step,until:s.until,ready:s.ready.slice(),resolved:true,
   players:ps.map(({name,avatar,score},j)=>({name,avatar,score,bot:bot(j)})),balance:ps[i].influence,
   order:t.orders[i],incoming:t.incoming[i],extra:me.extra,boost:me.boost,attack:me.attack,
   line:s.order.slice(),index:s.index,speaker:a};
  if(s.step==='pick'&&speaking)v.options=p.options.map(j=>({title:bank[j].title,situation:bank[j].situation,task:bank[j].task}));
  if(p&&p.chosen!==null){
   const b=bank[p.chosen],sender=p.sender===i;
   if((speaking&&s.step==='prep')||live||s.step==='recap'){
    v.title=b.title;
    if(speaking||live&&bot(a)){v.story=b.situation;v.task=b.task}
    if((speaking&&me.boost===1&&s.step!=='recap')||live&&sender&&s.twist===null)v.twists=b.twists;
   }
   if(live){
    if(sender){v.sender=true;v.openAt=s.openAt;v.autoAt=s.autoAt;v.selected=s.selected}
    if(s.twist!==null){v.sentAt=s.sentAt;v.hit=b.twists[s.twist];v.selectedArt=s.twist;v.art=p.chosen===0?'twist'+s.twist:'flash'}
   }
   if(s.step==='recap'){v.performed=p.performed;v.hit=b.twists[s.twist]}
  }
  if(['vote','results'].includes(s.step)){
   v.titles=s.seats.map(p=>p.performed?bank[p.chosen].title:null);
   if(s.step==='results')v.result=s.result;
  }
  return v;
 }
 return {create,update,view,act,rank};
})();
if(typeof module!=='undefined')module.exports=Improv;
