// Одна жеребьёвка на раунд для всей комнаты. В сетевом режиме этот модуль работает только на сервере.
const ShowRounds=(()=>{
 const E=typeof module==='undefined'?DrawEngine:require('../04_DRAW/engine/selection.js');
 const T=typeof module==='undefined'?TurningPoint:require('../26_EVENTS/src/engine.js');
 function ready(r){
  const q=r._round,e=q.event;
  q.roster.forEach((p,i)=>{
   if(!r.players.some(x=>x.id===p.id&&!x.bot)&&!e.ready.includes(i)){
    if(e.id===12&&e.contracts[i]===null)e.contracts[i]=T.rand(3);
    e.ready.push(i)
   }
  });
  return e.ready.length===q.roster.length
 }
 function advanceEvent(r,now){
  if(!ready(r))return;
  const q=r._round;
  if(q.event.closed){q.db.game.phase='final';q.at=now}
  else {E.phase(q.db,'event','spin');q.at=now+delay}
 }
 function openEvent(r,now,id){
  const q=r._round;
  q.event=T.create(id||T.draw(q.db),q.roster);
  ready(r);q.at=now
 }
 const Play=typeof module==='undefined'?ShowGame:require('./game.js');
 const P=typeof module==='undefined'?ShowProgress:require('../27_PROGRESS/engine.js');
 function award(r,store){
  const q=r._round;
  if(q.finale?.step==='crown'&&!q.earned&&store?.record)q.earned=store.record(q.db.game.run,P.results(r))
 }
 const finale=()=>typeof module==='undefined'?Finale:require('../25_FINALE/src/engine.js');
 function finalRoom(r,actor){
   const q=r._round,F=finale(),ps=q.roster;
   const kind=i=>{const p=r.players.find(p=>p.id===ps[i].id);return !p?'gone':p.bot?'bot':'human'};
   const state=q.finale??=F.create(ps);
   F.update(state,ps,kind);
   return {F,ps,state,kind,self:ps.findIndex(p=>p.id===actor)}
 }
 const delay=1050,revealAt=7500,trialAt=12350;
 function register(r,id,key){
  const entries=r._seats??={};
  if(entries[id])return;
  const preferred=typeof key==='string'&&/^[a-zA-Z0-9_-]{10,90}$/.test(key)?'demo-'+key:'seat-'+id;
  entries[id]=Object.values(entries).includes(preferred)?'seat-'+id:preferred;
 }
 function init(r,store,now){
  if(r._round||!r.startAt||!r.showCast?.length||r.showCast.length<3||!r.players.length||
    !r.players.every(p=>p.bot||p.rulesReady)||now<r.startAt)return;
  const team=r.showCast.map(p=>r._seats?.[p.id]||'bot-'+p.id),db=E.fresh();
  db.players=Object.fromEntries(team.map(k=>[k,store.read(k)||{seen:[],cycle:1}]));
  E.start(db,team);
  r._round={db,at:now+delay,roster:Play.roster(r)};
  if(store.eventFirst){
    const q=r._round,g=db.game;q.preview=true;
    for(let i=1;i<=3;i++){E.phase(db,'spin','sealed');E.phase(db,'sealed','open');E.complete(db,g.run,i,g.plan[i-1])}
    q.roster.forEach((p,i)=>{p.score=[16,22,12,19,17,20,23,11][i]});
    openEvent(r,now)
  }else if(store.finaleFirst){
    db.game.phase='final';db.game.done=6;r._round.preview=true;
    r._round.roster.forEach((p,i)=>{p.score=[42,44,41,38,39,45,43,37][i]})
  }else if(store.estateFirst){db.game.plan=[18];r._round.preview=true}
  else if(store.alarmFirst){db.game.plan=[17];r._round.preview=true}
  else if(store.priceFirst){db.game.plan=[16];r._round.preview=true}
  else if(store.dominoFirst){db.game.plan=[15];r._round.preview=true}
  else if(store.vaultFirst){db.game.plan=[14];r._round.preview=true}
  else if(store.redFirst){db.game.plan=[13];r._round.preview=true}
  else if(store.pressFirst){db.game.plan=[12];r._round.preview=true}
  else if(store.expoFirst){db.game.plan=[11];r._round.preview=true}
  else if(store.provFirst){db.game.plan=[10];r._round.preview=true}
  else if(store.veilFirst){db.game.plan=[9];r._round.preview=true}
  else if(store.pactFirst){db.game.plan=[8];r._round.preview=true}
  else if(store.coreFirst){db.game.plan=[7];r._round.preview=true}
  else if(store.riskFirst){db.game.plan=[6];r._round.preview=true}
  else if(store.logicFirst){db.game.plan=[5];r._round.preview=true}
  else if(store.dossierFirst){db.game.plan=[4];r._round.preview=true}
  else if(store.improvFirst){db.game.plan=[3];r._round.preview=true}
  else if(store.auctionFirst){db.game.plan=[2];r._round.preview=true}
 }
 function snapshot(r,now=Date.now(),actor,store){
  const {_round:q,_seats,_provTopics,...result}=r;
  if(!q)return result;
  const g=q.db.game,i=g.done;
  const state=g.phase==='event'?'event':g.phase==='final'?'final':'spin';
  const position=state==='spin'?i+1:i;
  result.round={run:g.run,position,at:q.at,state};
  if(q.event&&state!=='final'){
    const j=q.roster.findIndex(p=>p.id===actor);
    if(j>=0&&(state==='spin'||q.event.closed||now>=q.at+T.reveal))result.turn= T.view(q.event,q.roster,j);
  }
  if(state==='spin'&&now>=q.at+revealAt)result.round.id=g.plan[i];
  if(state==='spin'&&now>=q.at+trialAt&&actor)result.trial=Play.view(r,actor,now);
  if(state==='final'&&actor){
    const {F,state:s,ps,self}=finalRoom(r,actor);
    award(r,store);
    if(self!==-1){
      result.finale=F.view(s,ps,self);
      if(s.step==='crown')result.finale.unlocked=q.earned?.[self]||[]
    }
  }
  if(state!=="spin"&&(state!=='event'||result.turn))result.standings=(q.roster??=Play.roster(r)).map(({name,avatar,score,influence})=>({name,avatar,score,influence}));
  return result
 }
 function act(r,actor,action,d,store,now=Date.now()){
  if(!r._round||(action!=='play'&&actor!==r.players[0]?.id))throw Error('Только ведущий завершает этап.');
  const q=r._round,g=q.db.game;
  if(d.run!==g.run)throw Error('Эта партия уже закончилась.');
  if(action==='play'&&d.event===true){
    const e=q.event,i=q.roster.findIndex(p=>p.id===actor);
    if(!e||g.phase!=='event'||i<0||d.position!==g.done||(!e.closed&&now<q.at+T.reveal))throw Error('Событие недоступно.');
    if(!e.ready.includes(i)){
      if(e.id===12&&!e.closed){
       if(![0,1,2].includes(d.choice))throw Error('Выбери контракт.');
       e.contracts[i]=d.choice
      }
      e.ready.push(i)
    }
    advanceEvent(r,now);return
  }
  if(action==='play'&&d.finale===true){
    if(g.phase!=='final')throw Error('Финал ещё не открыт.');
    const {F,ps,state,kind,self}=finalRoom(r,actor);
    F.act(state,ps,self,d,actor===r.players[0]?.id,kind);
    award(r,store);return
  }
  if(action==='play'||action==='finishTrial'){
   if(!Number.isInteger(d.position)||d.position<1||d.position>6||!E.ids.includes(d.id)||d.id!==g.plan[d.position-1])throw Error('Проверь номер испытания.');
   if(d.position<=g.done)return;
   if(g.phase!=='spin'||g.done+1!==d.position||now<q.at+trialAt)throw Error('Испытание ещё не открыто.');
   if(action==='finishTrial')throw Error('Сначала завершите испытание.');
   const lastPress=q.play?.press?.round||0;
   const before=q.roster.map(p=>p.score);
   const finished=Play.act(r,actor,d,now);
   if(q.play&&!['buy','closeShop','force','ready','finish','auto','expire','absent','skip','talkReady'].includes(d.op)){
     (q.play.participated??={})[actor]=true
   }
   if(!finished){
    if(!q.preview&&q.play?.press?.round>lastPress)store.write(q.db.players);
    return;
   }
   {
    const t=q.play,gain=q.roster.map((p,i)=>p.score-before[i]);
    const skip=t.prov?.step==='skipped'||Object.values(t).some(x=>x?.short===true)&&gain.every(x=>!x);
    const active=q.roster.map((p,i)=>{
      if(t.hq)return !t.hq.players[i].idle;
      if(t.improv)return t.improv.seats[i].performed;
      if(t.auction)return t.auction.seats[i].active;
      if(t.dossier)return !!t.dossier.seats[i].answer;
      if(t.core)return t.core.rounds.some(r=>r.rows[i].active);
      if(t.veil)return t.veil.seats[i].manual>=(typeof module==='undefined'?VeilBank:require('../15_VEIL/src/content.js')).config.activity_min_total;
      const bot=r.players.some(x=>x.id===p.id&&x.bot);
      if(t.red)return t.red.past.some(round=>round.rows[i]?.pressed!=null);
      if(t.pact)return bot||t.pact.seats[i].present;
      if(t.expo)return !t.expo.skips.includes(i)&&r.players.some(x=>x.id===p.id);
      return bot||!!t.participated?.[p.id]
    });
    P.capture(q,d.position,d.id,gain,active,t.orders,skip);
    if(q.event)T.settle(q.event,q.roster,d.position,d.id,gain,active,t.orders,skip)
   }
   delete q.play;
   E.phase(q.db,'spin','sealed');E.phase(q.db,'sealed','open');
   E.complete(q.db,g.run,d.position,d.id);
   if(g.done===3)openEvent(r,now);
   if(g.done===6&&q.event){g.phase='event';ready(r)}
   if(!q.preview)store.write(q.db.players);
  }else throw Error('Нет такого перехода.');
  q.at=now+(g.phase==='spin'?delay:0)
 }
 function update(r,action,id,key,store,now=Date.now()){
  if(['create','join','demo'].includes(action))register(r,id,key);
  if(!r.startAt)delete r._round;
  else if(action==='rulesReady'||action==='leave'||action==='demo')init(r,store,now);
  if(action==='leave'&&r._round?.db.game.phase==='event'&&r._round.event)advanceEvent(r,now);
  if(action==='leave')delete (r._seats||{})[id]
 }
 return {update,act,snapshot,trialAt,revealAt,delay};
})();
if(typeof module!=='undefined')module.exports=ShowRounds;
