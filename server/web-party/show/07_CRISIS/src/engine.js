'use strict';
const Crisis = ((C) => {
  const sum = a => a.reduce((x,y)=>x+y,0);
  const number = n => {
    const a = new Uint32Array(1);
    do crypto.getRandomValues(a); while(a[0]>=Math.floor(2**32/n)*n);
    return a[0]%n;
  };
  function shuffle(items) {
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=number(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  function wins(g,t,n) {
    const v=t[g.sector], rest=t.filter((_,i)=>i!==g.sector);
    switch(g.type){
      case 'leader':return v>Math.max(...rest);
      case 'low':return v<Math.min(...rest);
      case 'pair':return v>=t[g.other]+2;
      case 'threshold':return v>=g.threshold_by_players[n];
      case 'safe':return Math.min(...t)>=Math.floor(n/2)&&Math.max(...t)<=n;
      default:throw Error('Неизвестная цель');
    }
  }
  // Для каждого размера штаба перебираем все достижимые распределения 2N.
  // Совместимость двух целей означает хотя бы один общий выигрышный исход.
  const possible=new Map();
  function compatible(n){
    if(!possible.has(n)){
      const pairs=new Set();
      for(let a=0;a<=2*n;a++) for(let b=0;b<=2*n-a;b++){
        const ok=C.goals.filter(g=>wins(g,[a,b,2*n-a-b],n));
        for(const x of ok)for(const y of ok)pairs.add(x.id+'/'+y.id);
      }
      possible.set(n,pairs);
    }
    return possible.get(n);
  }
  function conflict(hand){
    const pairs=compatible(hand.length);
    return hand.some(a=>hand.some(b=>a!==b&&!pairs.has(a.id+'/'+b.id)));
  }
  function deal(n){
    if(!Number.isInteger(n)||n<3||n>8)throw Error('В штабе должно быть от 3 до 8 человек');
    let hand;
    do hand=shuffle(C.goals).slice(0,n); while(!conflict(hand));
    return hand;
  }
  function create(roster,now=Date.now()){
    const n=roster.length, goals=deal(n), roles=shuffle(C.roles.slice(0,n));
    const players=roster.map((p,id)=>({
      id,name:p.name,avatar:p.avatar??[0,1,2,4,3,5,6,7][id],
      score:p.score??0,influence:p.influence??4,role:roles[id],goal:goals[id],
      cash:[0,0,0],locked:false,idle:false
    }));
    return {players,phase:0,until:null,ready:[]};
  }
  function allocate(s,id,cash,lock=false){
    const p=s.players[id];
    if(!p||s.phase!==4||p.locked)throw Error('Решение уже нельзя изменить');
    if(!Array.isArray(cash)||cash.length!==3||!cash.every(x=>Number.isInteger(x)&&x>=0)||sum(cash)>2)
      throw Error('Проверь бюджет');
    if(lock&&sum(cash)!==2)throw Error('Распредели обе единицы');
    p.cash=cash.slice();
    p.locked=!!lock;
  }
  function evaluate(t,n){
    const levels=t.map(x=>x>=n?2:x>=Math.floor(n/2)?1:0);
    return {totals:t,levels,team:levels.includes(0)?sum(levels):4};
  }
  function finishBudget(s){
    const n=s.players.length;
    for(const p of s.players){
      p.idle=sum(p.cash)===0;
      p.auto=2-sum(p.cash);
      while(sum(p.cash)<2)p.cash[number(3)]++;
      p.locked=true;
    }
    const totals=[0,1,2].map(i=>sum(s.players.map(p=>p.cash[i])));
    s.result=evaluate(totals,n);
    for(const p of s.players){
      p.won=!p.idle&&wins(p.goal,totals,n);
      p.gain=p.idle?0:s.result.team+(p.won?4:0);
    }
  }
  // Только два этапа имеют дедлайн. Остальные ждут явного решения.
  function next(s,now){
    if(s.phase>=9)return;
    ++s.phase;
    s.ready=[];
    if(s.phase===5)finishBudget(s);
    if(s.phase===8)for(const p of s.players){
      p.score+=p.gain;
      p.inc=p.influence<8?1:0;
      p.influence+=p.inc;
    }
    const seconds=C.seconds[s.phase];
    s.until=seconds?now+seconds*1000:null;
  }
  function advance(s,now=Date.now()){
    while(s.until!==null&&now>=s.until)next(s,s.until);
    return s;
  }
  function ready(s,id,phase,now=Date.now()){
    if(!s.players[id]||s.phase!==phase||s.until!==null||phase>=9)return false;
    if(!s.ready.includes(id))s.ready.push(id);
    if(s.ready.length===s.players.length)next(s,now);
    return true;
  }
  // Единственное представление, которое можно отдать конкретному клиенту.
  function view(s,self){
    const {phase,until}=s;
    const players=s.players.map((p,i)=>{
      const row={id:i,name:p.name,avatar:p.avatar,score:p.score,influence:p.influence};
      if(phase>=2)row.role=p.role;
      if((i===self&&phase>=2)||phase>=7)row.goal=p.goal;
      if((i===self&&phase>=4)||phase>=5)Object.assign(row,{cash:p.cash.slice(),locked:p.locked});
      if(phase>=5)Object.assign(row,{idle:p.idle,auto:p.auto});
      if(phase>=7)Object.assign(row,{won:p.won,gain:p.gain});
      if(phase>=8)row.inc=p.inc;
      return row;
    });
    const data={self,players,phase,until,ready:s.ready.slice()};
    if(phase>=5)data.totals=s.result.totals;
    if(phase>=6)data.result=s.result;
    return data;
  }
  function bots(s){
    const n=s.players.length;
    const options=[[2,0,0],[0,2,0],[0,0,2],[1,1,0],[1,0,1],[0,1,1]];
    for(const p of s.players.slice(1)){
      if(p.locked)continue;
      // Оцениваем выбор по случайным прогнозам. Бот не видит чужих ставок.
      let best=-1,pick;
      for(const cash of shuffle(options)){
        let points=0;
        for(let i=0;i<32;i++){
          const t=cash.slice();
          for(let k=0;k<2*(n-1);k++)t[number(3)]++;
          points+=evaluate(t,n).team+(wins(p.goal,t,n)?4:0);
        }
        if(points>best){best=points;pick=cash}
      }
      allocate(s,p.id,pick,true);
    }
  }
  return {create,allocate,advance,ready,next,view,wins,conflict,deal,evaluate,bots,sum};
})(typeof module!=='undefined'?require('./content.js'):Content);
if(typeof module!=='undefined')module.exports=Crisis;
