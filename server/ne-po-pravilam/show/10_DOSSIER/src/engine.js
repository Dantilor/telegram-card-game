// Сервер и тренировка с ботами используют одни сроки и одну таблицу очков.
const Dossier=(()=>{
 const db=typeof module==='undefined'?DossierPrivate:require('./private.js');
 const data=typeof module==='undefined'?DossierCase:require('./content.js');
 const seconds=[0,45,90,75,75,60];
 // После расследования комната остаётся в фазе 6. У каждого читателя свой экран.
 const resultPhase=6+db.film.length;
 const personalPhase=(s,p)=>s.phase===6?6+(p.slide??0):s.phase;
 const allRead=s=>s.seats.every(p=>personalPhase(s,p)===resultPhase);
 const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
 const check=(v,s='Этап уже завершён.')=>{if(!v)throw Error(s)};
 function create(t){
  return {phase:0,ready:[],until:null,seats:t.orders.map((o,i)=>{
   const boost=o.type===0?o.card:-1,att=t.incoming[i],attack=att&&!att.blocked?att.card:-1;
   const safe=data.people.map((_,j)=>j).filter(j=>j!==db.key[0]);
   return {boost,attack,excluded:boost===2?safe[rand(safe.length)]:-1,answer:null,botPack:1+rand(4),botDelay:21000+rand(21000)};
  })};
 }
 function points(a,pack){
  if(!a||a[0]!==db.key[0])return 0;
  return data.points[pack-1][Number(a[1]===db.key[1])+Number(a[2]===db.key[2])];
 }
 function enter(s,n,time){
  s.phase=n;s.start=time;s.until=seconds[n]?time+seconds[n]*1000:null;s.ready=[];
  if(n===6)s.result=s.seats.map(({answer},i)=>({i,pack:answer?.pack||0,gain:answer?points(answer.ids,answer.pack):0})).sort((a,b)=>b.gain-a.gain);
 }
 function access(s,p,now){
  const n=s.phase,first=s.start+(n===1?45000:0)+(Number(p.attack===0)-Number(p.boost===0))*20000;
  const pack=n<1||n>5?0:n<=2?Number(now>=first):n-1;
  const archive=pack===2&&p.attack===1&&now<s.start+25000?s.start+25000:null;
  const close=s.until-(p.attack===2&&(n===3||n===4)?15000:0);
  return {pack,archive,notes:p.attack!==3||pack>=3,first:n>0&&n<=2&&!pack?first:null,
   deadline:n===1?s.until+90000:close,canSign:!!pack&&!p.answer&&now<(n===1?s.until+90000:close)};
 }
 function botAnswer(p,pack){
  const ids=data.options.map((arr,i)=>rand(100)<[0,28,47,70,88][pack]?db.key[i]:rand(arr.length));
  if(ids[0]===p.excluded)ids[0]=db.key[0];
  p.answer={ids,pack};
 }
 function update(s,now,auto,bot){
  while(s.until!=null){
   const n=s.phase;
   if(n>=2&&n<=5){
    s.seats.forEach((p,i)=>{
     if(!p.answer&&bot(i)&&n-1>=p.botPack&&now>=s.start+p.botDelay)botAnswer(p,n-1);
    });
    if(s.seats.every((p,i)=>p.answer||auto(i))&&s.seats.some(p=>p.answer)){
     s.seats.forEach((p,i)=>{if(!p.answer&&bot(i))botAnswer(p,n-1)});
     enter(s,6,Math.min(now,s.until));continue;
    }
   }
   if(now<s.until)break;
   enter(s,n+1,s.until);
  }
  if(s.phase===0||s.phase===6)s.seats.forEach((p,i)=>{
   if(!auto(i))return;
   if(s.phase===6)p.slide=db.film.length;
   if(!s.ready.includes(i))s.ready.push(i);
  });
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);
  const p=s.seats[i],a=access(s,p,now);
  const phase=personalPhase(s,p);
  check(d.phase===phase||d.op==='sign'&&d.phase===1&&phase===2);
  if(d.op==='nextSlide'||d.op==='prevSlide'){
   const delta=d.op==='nextSlide'?1:-1;
   check(phase>=6&&phase<resultPhase&&phase+delta>=6);
   p.slide=phase-6+delta;
   return false;
  }
  if(d.op==='sign'){
   check(a.canSign&&d.pack===a.pack,'Срок приёма вердикта на этом этапе истёк.');
   const ids=d.answers;
   check(Array.isArray(ids)&&ids.length===3&&data.options.every((opts,j)=>Number.isInteger(ids[j])&&ids[j]>=0&&ids[j]<opts.length)&&ids[0]!==p.excluded,'Проверь три ответа.');
   p.answer={ids:ids.slice(),pack:a.pack};
   if(s.phase===1&&s.seats.every(p=>p.answer))enter(s,6,now);
   update(s,now,auto,bot);return false;
  }
  check(phase===0||phase===resultPhase);
  if(d.op==='force')check(host&&d.confirm===true&&(phase===0||allRead(s)),'Дождись, пока все дочитают разгадку.');
  else{check(d.op==='ready');if(!s.ready.includes(i))s.ready.push(i);if(s.ready.length<s.seats.length)return false}
  if(phase===resultPhase)return true;
  enter(s,1,now);return false;
 }
 function view(t,i,ps,now){
  const s=t.dossier,p=s.seats[i],n=personalPhase(s,p),a=access(s,p,now);
  const v={kind:'dossier',resolved:true,phase:n,self:i,order:t.orders[i],incoming:t.incoming[i],players:ps.map(({name,avatar,score})=>({name,avatar,score})),
   balance:ps[i].influence,ready:s.ready.slice(),until:s.until,start:s.start,boost:p.boost,attack:p.attack,
   count:s.seats.filter(x=>x.answer).length,signed:p.answer?.pack||0,...a};
  if(a.pack){
   v.clues=db.clues.slice(0,a.pack*4).map((text,j)=>a.archive&&j<4?null:text);
   v.extra=p.boost===1?db.tip:p.boost===3&&a.pack>=2?db.report:null;
   v.excluded=p.excluded;
  }
  if(n>=6&&n<resultPhase){v.scene=db.film[n-6];v.ready=[]}
  if(n===resultPhase){v.allRead=allRead(s);v.result=s.result;v.correct=db.key;v.mine=p.answer?.ids||null}
  return v;
 }
 return {create,view,act,update,points};
})();
if(typeof module!=='undefined')module.exports=Dossier;
