'use strict';
const DominoTrial=(()=>{
 const B=typeof module==='undefined'?DominoBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 const targets=['rob','redirect','sabotage'],guard=['safe','mirror','redirect'],pass=['pass',null];
 function pick(items){
  check(items.length,'Пустая выборка.');
  const a=new Uint32Array(1),lim=2**32-2**32%items.length;
  do crypto.getRandomValues(a);while(a[0]>=lim);
  return items[a[0]%items.length];
 }
 function shuffle(ids){const left=ids.slice(),out=[];while(left.length)out.push(left.splice(left.indexOf(pick(left)),1)[0]);return out}
 const same=(a,b)=>a===b||!!(a&&b&&a[0]===b[0]&&a[1]===b[1]);
 function valid(x,i,active){
  return Array.isArray(x)&&x.length===2&&B.actions.includes(x[0])&&
   (targets.includes(x[0])?active.includes(x[1])&&x[1]!==i:x[1]===null);
 }
 const points=x=>x<=1?0:x<=3?1:x===4?2:x===5?3:4;
 // Все маршруты вычисляются до первого списания. Входящие переводы нельзя украсть повторно.
 function resolve(choices,priority,orders=[],backups=[],draw=pick){
  const n=choices.length,A=priority,zeros=()=>Array(n).fill(0);
  check(A.length>=3&&new Set(A).size===A.length&&A.every(i=>Number.isInteger(i)&&i>=0&&i<n));
  const up=Array(n).fill(-1),down=Array(n).fill(-1),owner=Array(n).fill(null),rewired=[];
  for(const i of A){
   const o=orders[i];
   if(o?.type===0)up[i]=o.card;
   if(o?.type===1&&!o.refund&&!o.blocked&&A.includes(o.target)&&orders[o.target]?.type!==2){
    check(down[o.target]===-1&&o.target!==i);
    down[o.target]=o.card;owner[o.target]=i;
   }
  }
  function rewire(i,c,phase){
   if(down[i]!==3||!targets.includes(c[0]))return c;
   const dest=draw(A.filter(j=>j!==i&&j!==c[1]));
   rewired.push([i,phase,c[1],dest]);return [c[0],dest];
  }
  const primary=choices.map(c=>c||pass);
  for(const i of A){
   const c=primary[i],b=backups[i];
   check(valid(c,i,A)||same(c,pass));
   if(up[i]===3&&c[0]!=='pass')check(valid(b,i,A)&&b[0]!=='sabotage'&&!same(c,b),'Проверь запасной ход.');
   else check(b==null);
   primary[i]=rewire(i,c,'primary');
  }
  // Диверсии происходят одновременно. Отключение автора не отменяет выпущенный эффект.
  const canceled=new Set(A.filter(i=>primary[i][0]==='sabotage').map(i=>primary[i][1]));
  const effective=primary.slice();
  for(const i of A)if(canceled.has(i))effective[i]=backups[i]?rewire(i,backups[i],'backup'):pass;
  const attempted=new Set(),defended=new Set(),bypassed=new Set(),paths=[],claims=[];
  for(const author of A){
   if(effective[author][0]!=='rob')continue;
   const route=[];let dest=effective[author][1],reason;
   while(true){
    if(route.includes(dest)){reason='cycle';break}
    route.push(dest);attempted.add(dest);
    if(dest===author){reason='self';break}
    const [a,t]=effective[dest];
    if(guard.includes(a)&&down[dest]===1&&!bypassed.has(dest)){
     bypassed.add(dest);claims.push([dest,author,author]);reason='cracked';break;
    }
    if(guard.includes(a))defended.add(dest);
    if(a==='safe'){reason='safe';break}
    if(a==='redirect'){dest=t;continue}
    if(a==='mirror'){
     route.push(author);attempted.add(author);claims.push([author,dest,author]);reason='mirror';break;
    }
    claims.push([dest,author,author]);reason='rob';break;
   }
   paths.push([author,route,reason]);
  }
  const start=zeros(),protectedTokens=zeros(),action_bonus=zeros(),bonus_transfer=zeros();
  const incoming=zeros(),outgoing=zeros(),card_bonus=zeros(),recovery=zeros(),score_bonus=zeros(),scores=zeros(),balances=zeros();
  for(const i of A){
   const [a,t]=effective[i];
   start[i]=B.starting_tokens-Number(down[i]===2);
   protectedTokens[i]=up[i]===2?B.protected_start_tokens:0;
   if(a==='jackpot'&&!attempted.has(i))action_bonus[i]=B.jackpot_tokens;
   if(a==='safe'&&defended.has(i))action_bonus[i]=B.proposed_safe_bonus_if_attacked;
   if(a==='redirect'&&defended.has(i))action_bonus[i]=B.proposed_redirect_bonus_if_attacked;
   if(a==='sabotage'&&primary[t][0]!=='pass')action_bonus[i]=B.proposed_active_sabotage_bonus;
   if(down[i]===0&&action_bonus[i]>0){bonus_transfer[i]--;bonus_transfer[owner[i]]++}
  }
  // Порядок заявок уже совпадает со скрытым жребием. Сначала по одному каждому.
  const paid=claims.map(x=>[...x,0]);
  for(let k=0;k<B.rob_tokens;k++)for(const c of paid){
   const [v,j]=c;
   if(outgoing[v]<start[v]-protectedTokens[v]){outgoing[v]++;incoming[j]++;c[3]++}
  }
  const success=Array(n).fill(false);
  for(const i of A){
   const a=effective[i][0],skip=primary[i][0]==='pass';
   success[i]=a==='rob'?paid.some(c=>c[1]===i&&c[2]===i&&c[3]>0):a==='mirror'?incoming[i]>0:
    ['safe','redirect'].includes(a)?defended.has(i):action_bonus[i]>0;
   if(up[i]===0&&canceled.has(i)&&!skip)card_bonus[i]=2;
   if(down[i]===2&&success[i])recovery[i]=1;
   if(up[i]===1&&['rob','mirror'].includes(a))score_bonus[i]=B.big_score_bonus_points;
   balances[i]=start[i]+action_bonus[i]+bonus_transfer[i]+card_bonus[i]+incoming[i]-outgoing[i]+recovery[i];
   scores[i]=skip?0:Math.min(B.max_round_points,points(balances[i])+score_bonus[i]);
  }
  const sorted=set=>[...set].sort((a,b)=>a-b);
  return {priority:A,choices,backups,primary,effective,rewired,canceled:sorted(canceled),paths,claims:paid,
   attempted:sorted(attempted),defended:sorted(defended),bypassed:sorted(bypassed),start,protected:protectedTokens,
   action_bonus,bonus_transfer,incoming,outgoing,card_bonus,recovery,score_bonus,success,scores,balances,up,down};
 }
 function create(n){
  check(Number.isInteger(n)&&n>=B.players[0]&&n<=B.players[1]);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'prep',phase:1,ready:[],round:1,active:[],totals:ids.map(()=>0),past:[],last:0,receipts:[]};
 }
 function stage(s,step){s.phase++;s.step=step;s.ready=[]}
 const double=(t,i)=>t.domino.round===B.modifier_round&&t.orders[i].type===0&&t.orders[i].card===3;
 function begin(t,bot){
  const s=t.domino;
  s.active=s.pool.slice();s.priority=shuffle(s.active);
  s.choices=s.ids.map(()=>null);s.backups=s.ids.map(()=>null);
  stage(s,'talk');
  // Бот выбирает до открытия хода, без доступа к человеческим решениям.
  for(const i of s.active.filter(bot)){
   const decide=backup=>{
    const a=pick(B.actions.filter(k=>!backup||(k!=='sabotage'&&k!==s.choices[i][0])));
    return [a,targets.includes(a)?pick(s.active.filter(j=>j!==i)):null];
   };
   s.choices[i]=decide(false);if(double(t,i))s.backups[i]=decide(true);
  }
 }
 function close(t){
  const s=t.domino;
  const out=resolve(s.choices.map(x=>x||pass),s.priority,s.round===B.modifier_round?t.orders:[],s.backups);
  s.active.forEach(i=>s.totals[i]+=out.scores[i]);
  s.past.push(out);stage(s,'reveal');
 }
 function update(t,ps,now,bot,present){
  const s=t.domino;s.last=Math.max(s.last,Math.floor(now));

  if(s.step==='choose'&&s.active.every(i=>s.choices[i]))close(t);
  if(s.step==='choose')return;
  s.pool=(s.step==='talk'?s.active:s.ids).filter(present);
  if(s.step==='prep'&&s.pool.length<3){
   if(s.round<=B.modifier_round){
    t.orders.forEach((o,j)=>{if(o.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
    t.orders.fill({type:-1});t.incoming.fill(null);
   }
   s.short=true;stage(s,'result');
  }
  s.ready=s.ready.filter(i=>s.pool.includes(i));
  for(const j of s.pool)if(bot(j)&&!s.ready.includes(j))s.ready.push(j);
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.domino;update(t,ps,now,bot,present);
  check(present(i));
  if(d.op==='choose'){
   const c=d.choice,b=d.backup??null;
   const old=s.receipts.find(r=>r.phase===d.phase&&r.i===i);
   if(old){check(valid(c,i,old.active)&&same(c,old.c)&&same(b,old.b)&&(b===null||valid(b,i,old.active)),'Ход уже принят.');return false}
   check(s.step==='choose'&&s.phase===d.phase&&s.active.includes(i));
   check(valid(c,i,s.active),'Проверь действие и цель.');
   check(double(t,i)?valid(b,i,s.active)&&b[0]!=='sabotage'&&!same(c,b):b===null,'Проверь запасной ход.');
   s.receipts.push({i,phase:d.phase,c,b,active:s.active});
   s.choices[i]=c;s.backups[i]=b;update(t,ps,now,bot,present);return false;
  }
  check(s.phase===d.phase);
  if(d.op==='force')check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
  else{
   check(s.step!=='choose'&&d.op==='ready'&&s.pool.includes(i));
   if(!s.ready.includes(i))s.ready.push(i);
   if(s.ready.length<s.pool.length)return false;
  }
  if(s.step==='prep')begin(t,bot);
  else if(s.step==='talk')stage(s,'choose');
  else if(s.step==='choose')close(t);
  else if(s.step==='reveal'){
   if(s.round===B.rounds)stage(s,'result');
   else{s.round++;stage(s,'prep')}
  }else{check(s.step==='result');return true}
  update(t,ps,now,bot,present);return false;
 }
 function view(t,i,ps,bot){
  const s=t.domino,{round,phase,step}=s;
  const v={kind:'domino',step,round,phase,self:i,training:s.ids.some(bot),balance:ps[i].influence,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),order:t.orders[i],incoming:t.incoming[i],resolved:true};
  if(['talk','choose'].includes(step)){
   v.active=s.active;v.double=double(t,i);
   if(step==='talk'){v.ready=s.ready;v.pool=s.pool}
   else{v.choice=s.choices[i];v.backup=s.backups[i]}
  }else{
   v.ready=s.ready;v.pool=s.pool;
   if(step==='reveal')v.outcome=s.past.at(-1);
   if(step==='result'){
    v.short=!!s.short;v.past=s.past;v.totals=s.totals;
    v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   }
  }
  return v;
 }
 return {create,update,act,view,resolve,points};
})();
if(typeof module!=='undefined')module.exports=DominoTrial;
