'use strict';
const VaultTrial=(()=>{
 const {rules}=typeof module==='undefined'?VaultBank:require('./content.js');
 const check=(v,msg='Этап уже завершён.')=>{if(!v)throw Error(msg)};
 const nums=[1,2,3,4,5,6],layouts=[];
 function permute(path,rest){
  if(!rest.length)layouts.push(path);
  for(const x of new Set(rest)){const copy=rest.slice();copy.splice(copy.indexOf(x),1);permute([...path,x],copy)}
 }
 permute([],[1,1,2,3,3,3]);
 function pick(items){
  check(items.length,'Пустая выборка.');
  const a=new Uint32Array(1),lim=2**32-2**32%items.length;
  do crypto.getRandomValues(a);while(a[0]>=lim);
  return items[a[0]%items.length];
 }
 function shuffle(ids){const left=ids.slice(),out=[];while(left.length)out.push(left.splice(left.indexOf(pick(left)),1)[0]);return out}
 const targets={target_even:[2,4,6],target_low:[1,2,3],target6:[6],target1:[1],target34:[3,4],target16:[1,6],target56:[5,6],target2:[2],target3:[3],target4:[4],target5:[5],target12:[1,2]};
 const count=(arr,f)=>arr.filter(f).length;
 function branch(k,o,t,l){
  if(k==='always')return true;
  if(targets[k])return targets[k].includes(t);
  const a=o.map(x=>l[x-1]),n=o.length,sum=a.reduce((s,x)=>s+x,0),low=count(a,x=>x===1),high=count(a,x=>x===3);
  switch(k){
   case 'any6':return o.includes(6);
   case 'duplicate':return [2,4,6].some(y=>count(o,x=>y===x)>=2);
   case 'adjacent':return o.some(y=>o.includes(y+1));
   case 'even_majority':return count(o,y=>y%2===0)*2>n;
   case 'any1':return o.includes(1);
   case 'no3':return !o.includes(3);
   case 'max4':return Math.max(...o)<=4;
   case 'two5':return count(o,x=>x===5)>=2;
   case 'spread3':return Math.max(...o)-Math.min(...o)>=3;
   case 'both34':return o.includes(3)&&o.includes(4);
   case 'anyodd':return o.some(y=>y%2===1);
   case 'min2':return Math.min(...o)<=2;
   case 'budget_gt2':return sum>2*n;
   case 'budget_lt2':return sum<2*n;
   case 'budget_even':return sum%2===0;
   case 'any_high':return high>0;
   case 'low_majority':return low*2>n;
   case 'two_high':return high>=2;
   case 'no_low':return !low;
   case 'equal_pay':return new Set(a).size===1;
   case 'all_pay':return new Set(a).size===3;
   case 'budget_eq2':return sum===2*n;
   case 'low_gt_high':return low>high;
   case 'no_mid':return !a.includes(2);
   default:throw Error('Неизвестное условие');
  }
 }
 const bans=r=>[r.forbidden_true,r.forbidden_false],common=r=>r.forbidden_true.filter(x=>r.forbidden_false.includes(x));
 const expensive=(l,b,x)=>l[x-1]===3&&!b.includes(x);
 const compatible=(r,l,n)=>r.min_players<=n&&bans(r).every(b=>[1,2].includes(count(nums,x=>expensive(l,b,x))));
 function seals(r,l){
  const options=nums.filter(x=>bans(r).every(b=>nums.some(y=>x!==y&&expensive(l,b,y))));
  const gold=options.filter(x=>l[x-1]===3);return gold.length?gold:options;
 }
 function evaluate(r,x,y,o,t,l,up,down,manual){
  const yes=branch(r.condition_key,o,t,l),forbidden=yes?r.forbidden_true:r.forbidden_false;
  const legal=!forbidden.includes(x);
  const opened=!manual?null:legal?x:up===1&&nums.includes(y)&&x!==y&&!forbidden.includes(y)?y:null;
  const base=opened?l[opened-1]:Number(manual&&up===3);
  const bonus=Number(opened===x&&base===3&&!o.includes(x)&&down!==3);
  const penalty=Number(!!opened&&down===0);
  return {yes,forbidden,legal,opened,base,bonus,penalty,gain:base+bonus-penalty};
 }
 function create(n){
  check(Number.isInteger(n)&&n>=3&&n<=8);
  const ids=Array.from({length:n},(_,i)=>i);
  return {ids,step:'prep',phase:1,ready:[],round:1,active:[],totals:ids.map(()=>0),past:[],used:[],shown:[]};
 }
 function stage(s,step){s.phase++;s.step=step;s.ready=[]}
 function settle(t,ps){
  for(const j of t.orders.keys()){
   const bids=t.orders.flatMap((o,i)=>o.type===1&&o.target===j?[i]:[]);
   for(const i of shuffle(bids).slice(1)){
    t.orders[i].refund=true;ps[i].influence=Math.min(8,ps[i].influence+t.orders[i].price);
   }
  }
 }
 function deal(t,bot){
  const s=t.vault,A=s.active,cycle=shuffle(A),second=s.round===2;
  const index=pick(layouts.flatMap((_,i)=>s.shown.includes(i)?[]:[i]));
  s.shown.push(index);const l=s.layout=layouts[index];
  s.seats=s.ids.map(i=>{
   const o=t.orders[i],a=t.incoming[i],attacker=t.orders.findIndex(h=>h.type===1&&!h.refund&&h.target===i);
   const up=second&&o.type===0?o.card:-1,down=second&&a&&!a.blocked&&A.includes(attacker)?a.card:-1;
   const dep=second&&o.type===1&&o.card===2&&!o.refund&&!o.blocked&&A.includes(o.target)?o.target:null;
   return {up,down,dep,target:cycle[(cycle.indexOf(i)+1)%cycle.length],choice:null,backup:null,seal:null,hint:null};
  });
  const priority=i=>({0:0,2:1})[s.seats[i].up]??2;
  const pool=rules.filter(r=>!s.used.includes(r.id)&&compatible(r,l,A.length));
  for(const i of shuffle(A).sort((a,b)=>priority(a)-priority(b))){
   const p=s.seats[i],r=pick(pool.filter(r=>(p.up!==0||common(r).length)&&(p.up!==2||r.condition_key!=='always')));
   p.rule=r;pool.splice(pool.indexOf(r),1);s.used.push(r.id);
   if(p.up===0)p.hint=pick(common(r));
   if(p.down===1)p.seal=pick(seals(r,l));
   p.fallback=pick(nums.filter(x=>x!==p.seal));
   const path=[];let j=i;
   while(j!=null&&!path.includes(j)){path.push(j);j=s.seats[j].dep}
   p.ring=j===i?path:null;
   // В тренировке бот может соврать. Это совет, без признака его достоверности.
   const publicOptions=nums.filter(x=>x!==p.seal);
   p.advice=A.filter(j=>bot(j)&&j!==i).map(j=>{
    const candidates=publicOptions.filter(x=>!r.forbidden_true.includes(x)&&!r.forbidden_false.includes(x));
    return {i:j,num:pick(candidates.length&&pick([true,true,false])?candidates:publicOptions)};
   });
  }
 }
 function leak(s,p){
  if(p.dep==null||p.ring?.some(j=>s.seats[j].choice===null))return null;
  return s.seats[p.dep].choice;
 }
 const can=(s,p)=>!p.choice&&(p.dep==null||p.ring||leak(s,p))?true:false;
 function finish(s){
  const chosen=j=>s.seats[j].choice??s.seats[j].fallback;
  const rows=s.ids.map(i=>{
   if(!s.active.includes(i))return {i,skip:true,gain:0,total:s.totals[i]};
   const p=s.seats[i],others=s.active.filter(j=>j!==i).map(chosen),x=chosen(i),manual=!!p.choice;
   const score=evaluate(p.rule,x,p.backup,others,chosen(p.target),s.layout,p.up,p.down,manual);
   s.totals[i]+=score.gain;
   return {i,choice:x,backup:p.backup,manual,...ruleFor(p),...score,total:s.totals[i],up:p.up,down:p.down};
  });
  s.past.push({layout:s.layout??null,rows});stage(s,'reveal');
 }
 const ruleFor=p=>({rule:p.rule,target:targets[p.rule.condition_key]?p.target:null});
 function talk(s){stage(s,'talk')}
 function update(t,ps,now,bot,present){
  const s=t.vault;
  if(s.step==='choose'){
   for(let pass=0;pass<s.active.length;pass++){
    let changed=false;
    for(const i of s.active){
     const p=s.seats[i];if(!bot(i)||!can(s,p))continue;
     const a=nums.filter(x=>x!==p.seal&&x!==p.hint);
     const preferred=a.filter(x=>s.layout[x-1]===3&&x!==leak(s,p));
     p.choice=pick(preferred.length&&pick([true,false])?preferred:a);
     if(p.up===1)p.backup=pick(a.filter(x=>x!==p.choice));changed=true;
    }
    if(!changed)break;
   }
   if(s.active.every(i=>s.seats[i].choice))finish(s);
  }
  if(s.step==='choose')return;
  const pool=s.pool=(['brief','talk'].includes(s.step)?s.active:s.ids).filter(present);
  s.ready=s.ready.filter(i=>pool.includes(i));
  for(const j of pool)if(bot(j)&&!s.ready.includes(j))s.ready.push(j);
  if(s.step==='prep'&&pool.length<3){
   if(s.round<=2){
    t.orders.forEach((o,j)=>{if(o.price&&!o.refund)ps[j].influence=Math.min(8,ps[j].influence+o.price)});
    t.orders.fill({type:-1});t.incoming.fill(null);
   }
   s.short=true;stage(s,'result');
  }
 }
 function act(t,i,d,now,host,bot,present,ps){
  const s=t.vault;update(t,ps,now,bot,present);
  check(present(i)&&s.phase===d.phase);
  const force=d.op==='force';
  if(force)check(host&&d.confirm===true,'Нужно подтверждение ведущего.');
  if(s.step==='choose'){
   if(force){finish(s);return false}
   check(s.active.includes(i)&&d.op==='choose');
   const p=s.seats[i],x=d.choice,y=d.backup??null;
   if(p.choice){check(p.choice===x&&p.backup===y,'Выбор уже принят.');return false}
   check(can(s,p),'Дождись решения соперника.');
   check(nums.includes(x)&&x!==p.seal,'Выбери доступный сейф.');
   check(p.up===1?nums.includes(y)&&y!==x&&y!==p.seal:y===null,'Проверь запасной ключ.');
   p.choice=x;p.backup=y;update(t,ps,now,bot,present);return false;
  }
  if(!force){
   check(d.op==='ready'&&s.pool.includes(i));
   if(!s.ready.includes(i))s.ready.push(i);
   if(s.ready.length<s.pool.length)return false;
  }
  if(s.step==='prep'){
   s.active=s.pool.filter(i=>s.ready.includes(i));
   if(s.active.length<3){s.active=[];s.layout=null;finish(s)}
   else{deal(t,bot);if(s.round===2)stage(s,'brief');else talk(s)}
  }else if(s.step==='brief')talk(s);
  else if(s.step==='talk')stage(s,'choose');
  else if(s.step==='reveal'){
   if(s.round===3)stage(s,'result');
   else{s.round++;stage(s,'prep')}
  }else{check(s.step==='result');return true}
  update(t,ps,now,bot,present);return false;
 }
 function view(t,i,ps,bot,present){
  const s=t.vault,{round,phase,step}=s;
  const v={kind:'vault',step,round,phase,self:i,training:s.ids.some(bot),balance:ps[i].influence,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),order:t.orders[i],incoming:t.incoming[i],resolved:true};
  if(step!=='choose'){v.ready=s.ready;v.pool=s.pool}
  if(['talk','brief','choose'].includes(step)){
   v.active=s.active;v.layout=s.layout;
   if(!s.active.includes(i))return v;
   const p=s.seats[i];
   v.hint=p.hint;v.seal=p.seal;v.double=p.up===1;
   if(p.up===2){
    const {category,condition}=p.rule;
    v.informant={category,condition,target:ruleFor(p).target};
   }
   if(step==='brief')return v;
   v.others=s.active.filter(j=>j!==i).map(j=>({i:j,...ruleFor(s.seats[j])}));
   if(p.advice.length)v.advice=p.advice;
   if(step==='choose'){
    v.choice=p.choice;v.backup=p.backup;v.can=can(s,p);
    if(p.dep!=null)v.leak={i:p.dep,cycle:!!p.ring,num:leak(s,p)};
   }
  }
  if(step==='reveal')v.outcome=s.past.at(-1);
  if(step==='result'){
   v.short=!!s.short;v.past=s.past;v.totals=s.totals;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
  }
  return v;
 }
 return {create,settle,update,act,view,layouts,compatible,branch,common,seals,evaluate};
})();
if(typeof module!=='undefined')module.exports=VaultTrial;
