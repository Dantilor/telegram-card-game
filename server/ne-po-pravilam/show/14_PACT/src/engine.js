'use strict';
const PactTrial=(()=>{
 const bank=typeof module==='undefined'?PactBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 const index=n=>Array.from({length:n},(_,i)=>i);
 function random(n){
  const limit=4294967296-4294967296%n,a=new Uint32Array(1);
  do crypto.getRandomValues(a);while(a[0]>=limit);return a[0]%n;
 }
 function shuffle(a){
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=random(i+1);[b[i],b[j]]=[b[j],b[i]]}
  return b;
 }
 function schedule(n){
  check(bank.cycles_zero_based[n],'За столом должно быть от 3 до 8 игроков.');
  const ids=shuffle(index(n));
  return bank.cycles_zero_based[n].map(row=>{
   const adj=[];
   row.forEach((v,k)=>adj[ids[v]]=[ids[row[(k+n-1)%n]],ids[row[(k+1)%n]]]);
   return adj;
  });
 }
 const score=(c,active=true)=>active?bank.score_brackets.find(([lo,hi])=>c>=lo&&(hi===null||c<=hi))[2]:bank.absent_score;
 function create(t,now){
  const seats=t.orders.map((o,i)=>{
   const a=t.incoming[i];
   return {capital:bank.initial_capital,tokens:bank.betrayal_tokens,present:false,boost:o.type===0?o.card:-1,attack:a&&!a.blocked?a.card:-1};
  });
  return {phase:0,round:0,step:'rules',start:now,until:now+25000,ready:[],plan:schedule(seats.length),seats,history:[]};
 }
 function stage(s,step,start,time){
  s.phase++;s.step=step;s.start=start;s.until=start+time;s.ready=[];
 }
 function pair(s,time){
  s.round++;
  s.players=s.seats.map((seat,i)=>{
   const boost=s.round===2?seat.boost:-1,attack=s.round===2?seat.attack:-1;
   const fee=attack===0&&seat.tokens===0;
   if(attack===0&&!fee)seat.tokens--;
   const extra=Number(boost===0),intel=boost===3?random(2):null,pressure=attack===3?random(2):null;
   const deals=s.plan[s.round-1][i].map((other,k)=>({other,choice:null,early:k===pressure,read:false,locked:false,log:[],replyAt:null}));
   return {boost,attack,fee,extra,intel,deals};
  });
  for(const p of s.players)if(p.intel!==null){
   const d=p.deals[p.intel];s.players[d.other].deals[1-p.intel].early=true;
  }
  for(const p of s.players)p.deals.forEach((d,k)=>{d.read=s.players[d.other].deals[1-k].early});
  stage(s,'pair',time,10000);
 }
 function talk(s,time){
  stage(s,'talk',time,60000);
  for(const p of s.players)for(const d of p.deals)d.replyAt=time+1400+random(5200);
 }
 function message(s,i,k,text){
  const d=s.players[i].deals[k],peer=s.players[d.other].deals[1-k];
  const msg={i,text};d.log.push(msg);peer.log.push(msg);
  if(d.log.length>60){d.log.shift();peer.log.shift()}
 }
 function decide(s,time){
  stage(s,'decide',time,20000);
  for(const p of s.players)p.deals.forEach(d=>d.botAt=time+1250+random(4100));
 }
 const count=p=>p.deals.filter(x=>x.choice===1).length;
 function setChoice(s,i,k,choice){
  const p=s.players[i],d=p.deals[k];
  check(!d.locked,'Решение уже зафиксировано.');
  check(choice===1||choice===0,'Выбери действие.');
  if(choice===1)check((p.deals[1-k].choice===1?1:0)<s.seats[i].tokens+p.extra,'Жетоны закончились.');
  d.choice=choice;
 }
 function freeze(d){d.choice??=0;d.locked=true}
 function lockDue(s,now,bot){
  // Сначала закрываем всю группу ранних сделок, затем открываем данные.
  for(const [i,p] of s.players.entries()){
   if(bot(i))for(const [k,d] of p.deals.entries()){
    if(d.choice!==null||now<d.botAt)continue;
    const previous=s.history.at(-1)?.rows[d.other].deals.some(x=>x.other===i&&x.choice===1);
    const betray=count(p)<s.seats[i].tokens+p.extra&&random(100)<(previous?70:10+11*s.round+20*p.extra);
    setChoice(s,i,k,Number(betray));
   }
  }
  for(const p of s.players)for(const d of p.deals){
   if(now>=s.start+(d.early?8000:20000))freeze(d);
  }
 }
 function payout(choices,others,boost,attack,fee,intel){
  const values=choices.map((v,k)=>bank.payoff[(v?'betray':'honest')+'_'+(others[k]?'betray':'honest')][0]);
  const first=(x,y)=>choices.findIndex((v,k)=>v===x&&others[k]===y);
  const fair=first(0,0),loss=first(0,1),win=first(1,0);
  let charge=Number(fee||attack===1),bonus=0;
  if(boost===1&&fair!==-1)values[fair]++;
  if(boost===2&&loss!==-1)values[loss]+=3;
  if(attack===2){if(win===-1)charge=1;else values[win]=4}
  if(boost===0&&!choices.includes(1))bonus=1;
  if(boost===3&&choices[intel]===0&&others[intel]===0)bonus=1;
  const gross=values[0]+values[1];charge=Math.min(charge,gross);
  return {values,income:gross-charge+bonus,charge,bonus};
 }
 function reveal(s,time){
  const rows=s.players.map((p,i)=>{
   const seat=s.seats[i],choices=p.deals.map(d=>d.choice);
   const other=p.deals.map((d,k)=>s.players[d.other].deals[1-k].choice);
   const {values,income,charge,bonus}=payout(choices,other,p.boost,p.attack,p.fee,p.intel);
   seat.tokens-=Math.max(0,count(p)-p.extra);
   seat.capital+=income;
   const deals=p.deals.map((d,k)=>({other:d.other,choice:d.choice,answer:other[k],amount:values[k]}));
   return {i,capital:seat.capital,income,charge,bonus,deals};
  });
  s.history.push({round:s.round,rows});
  stage(s,'reveal',time,25000);
 }
 function advance(s,time){
  if(s.step==='rules')pair(s,time);
  else if(s.step==='pair')talk(s,time);
  else if(s.step==='talk')decide(s,time);
  else if(s.step==='decide')reveal(s,time);
  else if(s.step==='reveal'){
   if(s.round<3)pair(s,time);else stage(s,'results',time,15000);
  }
 }
 const canReady=step=>['rules','talk','reveal','results'].includes(step);
 function update(s,now,auto,bot){
  for(;;){
   if(s.step==='talk'){
    const lines=['Предлагаю честную сделку. По четыре каждому.','Давай без сюрпризов.','Я сдержу слово. А ты?','Побережём жетоны?'];
    s.players.forEach((p,i)=>{
     if(!bot(i))return;
     p.deals.forEach((d,k)=>{
      if(d.replyAt!==null&&d.replyAt<=Math.min(now,s.until)){
       const replies=['Согласен. Посмотрим, кто держит слово.','Хочу тебе верить.','Тогда договорились?','Запомню это обещание.'];
       message(s,i,k,(d.log.length?replies:lines)[random(4)]);d.replyAt=null;
      }
     });
    });
   }
   if(s.step==='decide')lockDue(s,now,bot);
   if(s.step==='results'||now<s.until){
    if(canReady(s.step))s.seats.forEach((_,i)=>{if(auto(i)&&!s.ready.includes(i))s.ready.push(i)});
    return;
   }
   advance(s,s.until);
  }
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);check(d.phase===s.phase);
  if(d.op==='expire'){check(s.step==='results'&&now>=s.until);return true}
  if(d.op==='ready'){
   check(canReady(s.step));
   if(!s.ready.includes(i))s.ready.push(i);
   if(s.ready.length===s.seats.length){
    if(s.step==='results')return true;
    advance(s,now);update(s,now,auto,bot);
   }
   return false;
  }
  const k=d.slot;
  if(d.op==='say'){
   check(s.step==='talk'&&(k===0||k===1));
   const text=typeof d.text==='string'?d.text.trim():'';
   check(text.length>0&&text.length<=160,'Сообщение должно содержать от 1 до 160 символов.');
   const p=s.players[i];check(!p.last||now-p.last>=350,'Слишком быстро.');p.last=now;
   message(s,i,k,text);const j=p.deals[k].other;
   if(bot(j))s.players[j].deals[1-k].replyAt=now+1200+random(2200);
  }else{
   check(s.step==='decide');
   if(d.op==='pick'){check(k===0||k===1);setChoice(s,i,k,d.choice)}
   else if(d.op==='lock'){
    const p=s.players[i];check(p.deals.every(x=>x.choice!==null),'Выбери оба решения.');
    p.deals.forEach(freeze);
   }else throw Error('Нет такого действия.');
  }
  s.seats[i].present=true;return false;
 }
 function view(t,i,ps,now,bot){
  const s=t.pact,seat=s.seats[i],p=s.players?.[i];
  if(['pair','talk','decide'].includes(s.step))seat.present=true;
  const v={kind:'pact',self:i,phase:s.phase,step:s.step,round:s.round,until:s.until,start:s.start,ready:s.ready.slice(),resolved:true,
   players:ps.map(({name,avatar,score},j)=>({name,avatar,score,capital:s.seats[j].capital})),balance:ps[i].influence,
   order:t.orders[i],incoming:t.incoming[i],history:s.history,tokens:seat.tokens};
  if(s.step==='rules')return v;
  if(s.step==='results'){
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   v.result=s.seats.map(({capital,present},j)=>({i:j,capital,gain:score(capital,present||bot(j))})).sort((a,b)=>b.gain-a.gain||b.capital-a.capital);
   return v;
  }
  if(s.step==='reveal')return v;
  v.extra=p.extra;v.fee=p.fee;
  v.deals=p.deals.map((d,k)=>{
   const info={other:d.other};
   if(s.step==='talk'||s.step==='decide')info.log=d.log.slice();
   if(s.step==='decide'){
    Object.assign(info,{early:d.early,read:d.read,choice:d.choice,locked:d.locked});
    if(d.read&&now>=s.start+8000)info.hint=s.players[d.other].deals[1-k].choice;
   }
   return info;
  });
  return v;
 }
 return {create,update,act,view,score,payout,schedule};
})();
if(typeof module!=='undefined')module.exports=PactTrial;
