// Логика одного испытания. Режим комнаты и автономный показ используют один код.
const ShowGame=(()=>{
 const HQ=typeof module==='undefined'?Crisis:require('../07_CRISIS/src/engine.js');
 const cards=typeof module==='undefined'?ShowCards:require('../05_SHOP/scene/bank.js');
 const AU=typeof module==='undefined'?Auction:require('../08_AUCTION/src/engine.js');
 const improv=()=>typeof module==='undefined'?Improv:require('../09_IMPROV/src/engine.js');
 const dossier=()=>typeof module==='undefined'?Dossier:require('../10_DOSSIER/src/engine.js');
 const pact=()=>typeof module==='undefined'?PactTrial:require('../14_PACT/src/engine.js');
 const veil=()=>typeof module==='undefined'?VeilTrial:require('../15_VEIL/src/engine.js');
 const estate=()=>typeof module==='undefined'?EstateTrial:require('../24_ESTATE/src/engine.js');
 const alarm=()=>typeof module==='undefined'?AlarmTrial:require('../23_ALARM/src/engine.js');
 const price=()=>typeof module==='undefined'?PriceTrial:require('../22_PRICE/src/engine.js');
 const domino=()=>typeof module==='undefined'?DominoTrial:require('../21_DOMINO/src/engine.js');
 const vault=()=>typeof module==='undefined'?VaultTrial:require('../20_VAULT/src/engine.js');
 const red=()=>typeof module==='undefined'?RedTrial:require('../19_RED/src/engine.js');
 const press=()=>typeof module==='undefined'?PressTrial:require('../18_PRESS/src/engine.js');
 const expo=()=>typeof module==='undefined'?ExpoTrial:require('../17_EXPO/src/engine.js');
 const prov=()=>typeof module==='undefined'?ProvTrial:require('../16_PROVOKATOR/src/engine.js');
 const core=()=>typeof module==='undefined'?CoreTrial:require('../13_CORE/src/engine.js');
 const risk=()=>typeof module==='undefined'?RiskTrial:require('../12_RISK/src/engine.js');
 const logic=()=>typeof module==='undefined'?LogicTrial:require('../11_LOGIC/src/engine.js');
 const prices=[2,3,2];
 const check=(v,t='Этап уже завершён.')=>{if(!v)throw Error(t)};
 const random=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
 // Бесплатная передышка не расходует слот покупки. Не продаём уже действующий щит.
 function options(t,ps,i){
  const balance=ps[i].influence,cost=t.market?.prices||prices;
  const protectedNow=ps[i].streak>=2;
  const unavailable=ps.map((p,j)=>p.streak>=2||!!(t.retry?.[i]&&t.orders.some(o=>o?.type===1&&o.target===j&&!o.refund)));
  const targets=ps.map((p,j)=>j).filter(j=>j!==i&&!unavailable[j]);
  const pricesNow=cost.slice();
  if(targets.length)pricesNow[1]=Math.min(...targets.map(j=>t.market?.attack[j]??cost[1]));
  const kinds=[0,1,2].filter(k=>!t.market?.closed&&balance>=pricesNow[k]&&(k!==2||!protectedNow)&&(k!==1||targets.length));
  return {protectedNow,unavailable,targets,pricesNow,kinds}
 }
 function interrupted(ps){
  ps.forEach(p=>{p.streak=0});
  return true
 }
 function roundEnd(ps,t){
  const hit=new Set(t.orders.filter(o=>o?.type===1&&!o.refund&&!o.failed&&!o.blocked).map(o=>o.target));
  ps.forEach((p,j)=>{
   p.influence=Math.min(8,p.influence+1);
   p.streak=hit.has(j)?p.streak+1:0;
  });
 }
 function roster(r){
  return r.showCast.map(({id,name,avatar})=>({id,name,avatar,score:0,influence:4,streak:0}));
 }
 function refresh(r,now){
  const q=r._round,g=q.db.game,id=g.plan[g.done];
  const ps=q.roster??=roster(r);
  const auto=i=>!r.players.some(p=>p.id===ps[i].id&&!p.bot);
  const t=q.play??=(id===1?{id,hq:HQ.create(ps,now)}:{id,orders:ps.map(()=>null),resolved:false});
  if(q.event&&t.orders&&!t.market){
   const E=typeof module==='undefined'?TurningPoint:require('../26_EVENTS/src/engine.js');
   t.market=E.shop(q.event,ps)
  }
  if(id===12){
   t.press??=press().create(ps.length);
   if(t.press.step==='rules'){press().update(t,ps,now,auto,()=>false);return t}
  }
  if(id===11){
   t.expo??=expo().create(ps.length);
   if(t.expo.step==='rules'){expo().update(t.expo,now,auto,()=>false);return t}
  }
  if(id===10){
   t.prov??=prov().create(ps.length);
   // Выход через меню меняет число участников. Обрыв соединения не меняет состав.
   if(r.players.length<3&&['rules','purchase','prep'].includes(t.prov.step)){
    const state=t.prov;
    if(state.round<2){
     t.orders.forEach((o,j)=>{if(o?.price&&!o.refund)ps[j].influence+=o.price});
     t.orders.fill(null);
    }
    state.phase++;state.step='skipped';state.ready=[];state.topic=null;
   }
   if(t.prov.step==='skipped'){prov().update(t.prov,now,auto,()=>false);return t}
   if(t.prov.step==='rules'){prov().update(t.prov,now,auto,()=>false);return t}
  }
  if(t.hq){
   const h=t.hq;
   // Воспроизводим переход на бюджет даже при долгом отсутствии клиента.
   if(h.phase===3&&now>=h.until)HQ.advance(h,h.until);
   if(h.phase===4){
    for(let i=0;i<ps.length;i++)if(auto(i)&&!h.players[i].locked){
     const cash=h.players[i].cash.slice();
     while(HQ.sum(cash)<2)cash[random(3)]++;
     HQ.allocate(h,i,cash,true);
    }
    HQ.advance(h,now);
   }
   if(h.until===null&&h.phase<9)for(let i=0;i<ps.length;i++)
    if(auto(i)&&!h.ready.includes(i))h.ready.push(i);
  }else if(!t.resolved){
   ps.forEach((p,i)=>{
    if(t.orders[i])return;
    if(t.market?.closed){buy(t,ps,i,{type:-1});return}
    if(!auto(i))return;
    const {targets,kinds}=options(t,ps,i);
    const possible=targets.filter(j=>p.influence>=(t.market?.attack[j]??3));
    if(r.players.some(x=>x.id===p.id&&x.bot)&&kinds.length&&(t.market?.sponsor||random(4)!==0)){
      const type=kinds[random(kinds.length)];
      buy(t,ps,i,{type,card:random(cards[id][type].length),target:type===1?possible[random(possible.length)]:null});
    }else buy(t,ps,i,{type:-1});
   });
   if(t.orders.every(Boolean))resolve(t,ps,auto);
  }
  if(id===2&&t.resolved){
   t.auction??=AU.create(t);
   AU.update(t.auction,now,auto);
  }
  if(id===3&&t.resolved){
   const engine=improv(),bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.improv??=engine.create(t);
   engine.update(t.improv,now,auto,bot);
  }
  if(id===4&&t.resolved){
   t.dossier??=dossier().create(t);
   dossier().update(t.dossier,now,auto,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  }
  if(id===18&&t.resolved){
   t.estate??=estate().create(ps.length);
   estate().update(t,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===17&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.alarm??=alarm().create(ps.length);
   alarm().update(t,ps,now,bot,j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===16&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.price??=price().create(ps.length);
   price().update(t,ps,now,bot,j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===15&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.domino??=domino().create(ps.length);
   domino().update(t,ps,now,bot,j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===14&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.vault??=vault().create(ps.length);
   vault().update(t,ps,now,bot,j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===13&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   t.red??=red().create(ps.length);
   red().update(t,ps,now,bot,j=>r.players.some(p=>p.id===ps[j].id));
  }
  if(id===12&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(t.press.step==='purchase')press().begin(t,q.db,now,bot);
   press().update(t,ps,now,auto,bot);
  }
  if(id===11&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(t.expo.step==='purchase')expo().prepare(t,bot);
   expo().update(t.expo,now,auto,bot);
  }
  if(id===10&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(t.prov.step==='purchase')prov().prepare(t,r._provTopics??=[],bot);
   prov().update(t.prov,now,auto,bot);
  }
  if(id===9&&t.resolved){
   t.veil??=veil().create(t);
   veil().update(t.veil,auto);
  }
  if(id===8&&t.resolved){
   t.pact??=pact().create(t,now);
   pact().update(t.pact,now,auto,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  }
  if(id===7&&t.resolved){
   t.core??=core().create(t,now);
   core().update(t.core,now,auto,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  }
  if(id===6&&t.resolved){
   t.risk??=risk().create(t);
   risk().update(t.risk,now,auto,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  }
  if(id===5&&t.resolved){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!t.logic){
    const history=(g.team||[]).flatMap((key,i)=>bot(i)?[]:[q.db.players[key]?.logic||[]]);
    t.logic=logic().create(t,history);
   }
   logic().update(t.logic,now,auto,bot);
  }
  return t;
 }
 function buy(t,ps,i,d){
  if(t.orders[i])return;
  const type=d.type,p=ps[i];
  if(type===-1){t.orders[i]={type,conflict:!!(t.retry?.[i]&&d.forced)};return}
  check(Number.isInteger(type)&&type>=0&&type<=2&&Number.isInteger(d.card)&&cards[t.id][type][d.card],'Выбери карту.');
  check(!t.market?.closed,'Магазин закрыт.');
  check(type!==2||p.streak<2,'В этом раунде у тебя уже есть бесплатная защита.');
  const price=(type===1?t.market?.attack[d.target]:null)??t.market?.prices[type]??prices[type];
  check(p.influence>=price,'Не хватает влияния.');
  const target=type===1?d.target:null;
  if(type===1)check(Number.isInteger(target)&&ps[target]&&target!==i&&ps[target].streak<2,'Выбери доступного соперника.');
  if(type===1&&t.retry?.[i])check(!t.orders.some(o=>o?.type===1&&o.target===target&&!o.refund),'Цель уже занята. Выбери другую.');
  const refund=t.id!==10&&t.id!==11&&t.id!==12&&t.id!==13&&t.id!==14&&t.id!==16&&type===1&&t.orders.some(o=>o?.type===1&&o.target===target);
  if(!refund)p.influence-=price;
  t.orders[i]={type,card:d.card,target,price,refund};
 }
 function resolve(t,ps,auto){
  if(t.resolved)return;
  if(t.id===16)price().settle(t,ps);
  if(t.id===14)vault().settle(t,ps);
  if(t.id===13)red().settle(t,ps);
  if(t.id===12)press().settle(t,ps);
  if(t.id===11)expo().settle(t,ps);
  if(t.id===10)prov().settle(t,ps);
  if(t.market?.sponsor&&auto){
   t.orders.forEach((o,j)=>{
    if(!o.refund||o.type!==1)return;
    if(auto(j)){
      if(ps[j].influence>=2){ps[j].influence-=2;t.orders[j]={type:0,card:0,price:2,target:null,refund:false}}
      return
    }
    (t.retry??={})[j]=true;t.orders[j]=null
   });
   if(t.orders.some(o=>!o))return
  }
  t.resolved=true;
  t.incoming=ps.map(()=>null);
  for(const order of t.orders){
   if(order.type!==1||order.refund)continue;
   order.blocked=t.orders[order.target].type===2;
   t.incoming[order.target]={card:order.card,blocked:order.blocked};
  }
 }
 function view(r,actor,now){
  const q=r._round,t=refresh(r,now),ps=q.roster,i=ps.findIndex(p=>p.id===actor);
  if(i<0)return null;
  if(t.estate)return estate().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  if(t.alarm)return alarm().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  if(t.price)return price().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  if(t.domino)return domino().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  if(t.vault)return vault().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  if(t.red)return red().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>r.players.some(p=>p.id===ps[j].id));
  if(t.press&&t.press.step!=='purchase')return press().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  if(t.expo&&t.expo.step!=='purchase')return expo().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot),j=>!r.players.some(p=>p.id===ps[j].id));
  if(t.prov&&t.prov.step!=='purchase')return prov().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  if(t.veil)return veil().view(t,i,ps);
  if(t.pact)return pact().view(t,i,ps,now,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  if(t.core)return core().view(t,i,ps,now);
  if(t.risk)return risk().view(t,i,ps);
  if(t.logic)return logic().view(t,i,ps,now);
  if(t.dossier)return dossier().view(t,i,ps,now);
  if(t.improv)return improv().view(t,i,ps,j=>r.players.some(p=>p.id===ps[j].id&&p.bot));
  if(t.auction)return AU.view(t,i,ps);
  if(t.hq)return {kind:'hq',...HQ.view(t.hq,i)};
  const {unavailable,pricesNow,kinds,protectedNow,targets}=options(t,ps,i);
  return {kind:'shop',prices:pricesNow,shield:protectedNow,kinds,noTargets:!targets.length,retry:!!t.retry?.[i],...(t.press?{phase:t.press.phase}:{}),...(t.expo?{phase:t.expo.phase}:{}),...(t.prov?{phase:t.prov.phase}:{}),self:i,players:ps.map((p,j)=>({id:j,name:p.name,avatar:p.avatar,score:p.score,shield:unavailable[j],price:t.market?.attack[j]??3})),
    balance:ps[i].influence,order:t.orders[i],resolved:t.resolved,count:t.orders.filter(Boolean).length,
    incoming:t.resolved?t.incoming[i]:null};
 }
 function act(r,actor,d,now){
  const q=r._round,t=refresh(r,now),ps=q.roster,i=ps.findIndex(p=>p.id===actor);
  const host=r.players[0]?.id===actor;
  check(i>=0);
  if(t.hq){
   const h=t.hq;
   check(d.phase===h.phase);
   if(d.op==='ready'){
     check(HQ.ready(h,i,d.phase,now),'Сейчас действует таймер.');
   }else if(d.op==='force'){
     check(host&&d.confirm===true&&h.until===null,'Только ведущий может подтвердить переход без таймера.');
     HQ.next(h,now);
   }else if(d.op==='budget')HQ.allocate(h,i,d.cash,d.lock===true);
   else throw Error('Неизвестное действие штаба.');
   if(h.phase!==9){refresh(r,now);return false}
   h.players.forEach((p,j)=>Object.assign(ps[j],{score:p.score,influence:p.influence,streak:0}));
   return true;
  }
  if(t.estate&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.alarm&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.price&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.domino&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.vault&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.red&&(d.op==='buy'||d.op==='closeShop'))throw Error('Магазин закрыт.');
  if(t.press&&(d.op==='buy'||d.op==='closeShop'))check(t.press.step==='purchase'&&d.phase===t.press.phase);
  if(t.expo&&(d.op==='buy'||d.op==='closeShop'))check(t.expo.step==='purchase'&&d.phase===t.expo.phase);
  if(t.prov&&(d.op==='buy'||d.op==='closeShop'))check(t.prov.step==='purchase'&&d.phase===t.prov.phase);
  if(d.op==='buy'){
   if(!t.resolved){buy(t,ps,i,d);refresh(r,now)}
   return false;
  }
  if(d.op==='closeShop'){
   check(host&&d.confirm===true&&!t.resolved);
   ps.forEach((_,j)=>buy(t,ps,j,{type:-1,forced:true}));resolve(t,ps);refresh(r,now);return false;
  }
  if(t.id===18){
   check(t.estate,'Дождись завершения покупок.');
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!estate().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.estate.totals[j]);
   if(t.estate.short)return interrupted(ps);
  }else  if(t.id===17){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!alarm().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.alarm.totals[j]);
   if(t.alarm.short)return interrupted(ps);
  }else  if(t.id===16){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!price().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.price.totals[j]);
   if(t.price.short)return interrupted(ps);
  }else  if(t.id===15){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!domino().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.domino.totals[j]);
   if(t.domino.short)return interrupted(ps);
  }else  if(t.id===14){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!vault().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.vault.totals[j]);
   if(t.vault.short)return interrupted(ps);
  }else  if(t.id===13){
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!red().act(t,i,d,now,host,bot,j=>r.players.some(p=>p.id===ps[j].id),ps))return false;
   ps.forEach((p,j)=>p.score+=t.red.totals[j]);
   if(t.red.short)return interrupted(ps);
  }else  if(t.id===12){
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!press().act(t,i,d,now,host,auto,bot,ps,q.db))return false;
   ps.forEach((p,j)=>p.score+=t.press.totals[j]);
  }else  if(t.id===11){
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!expo().act(t,i,d,now,host,auto,bot,j=>!r.players.some(p=>p.id===ps[j].id)))return false;
   ps.forEach((p,j)=>p.score+=t.expo.results[j].gain);
  }else  if(t.id===10){
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!prov().act(t,i,d,now,host,auto,bot,r._provTopics??=[]))return false;
   ps.forEach((p,j)=>p.score+=t.prov.totals[j]);
   if(t.prov.step==='skipped')return interrupted(ps);
  }else if(t.id===9){
   check(t.veil,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!veil().act(t.veil,i,d,auto,bot,host))return false;
   ps.forEach((p,j)=>p.score+=t.veil.results[j].gain);
  }else if(t.id===8){
   check(t.pact,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!pact().act(t.pact,i,d,now,host,auto,bot))return false;
   ps.forEach((p,j)=>{
    const seat=t.pact.seats[j];
    p.score+=pact().score(seat.capital,seat.present||bot(j));
   });
  }else if(t.id===7){
   check(t.core,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!core().act(t.core,i,d,now,host,auto,bot))return false;
   ps.forEach((p,j)=>p.score+=t.core.seats[j].gain);
  }else if(t.id===6){
   check(t.risk,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!risk().act(t.risk,i,d,now,host,auto,bot))return false;
   ps.forEach((p,j)=>p.score+=t.risk.seats[j].gain);
  }else if(t.id===5){
   check(t.logic,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!logic().act(t.logic,i,d,now,host,auto,bot))return false;
   ps.forEach((p,j)=>{
    p.score+=t.logic.seats[j].gain;
    const profile=q.db.players[q.db.game.team[j]];
    if(profile&&!bot(j))profile.logic=logic().remember(profile.logic||[],t.logic.deck);
   });
  }else if(t.id===4){
   check(t.dossier,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!dossier().act(t.dossier,i,d,now,host,auto,bot))return false;
   for(const {i:seat,gain} of t.dossier.result)ps[seat].score+=gain;
  }else if(t.id===3){
   check(t.improv,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!improv().act(t.improv,i,d,now,host,auto,bot))return false;
   for(const {i:seat,gain} of t.improv.result)ps[seat].score+=gain;
  }else if(t.id===2){
   check(t.auction,'Дождись завершения покупок.');
   const auto=j=>!r.players.some(p=>p.id===ps[j].id&&!p.bot);
   const bot=j=>r.players.some(p=>p.id===ps[j].id&&p.bot);
   if(!AU.act(t.auction,i,d,now,host,auto,bot))return false;
   ps.forEach((p,j)=>p.score+=t.auction.seats[j].gain);
  }else throw Error('Неизвестное испытание.');
  roundEnd(ps,t);
  return true;
 }
 return {roster,view,act,prices,options,roundEnd};
})();
if(typeof module!=='undefined')module.exports=ShowGame;
