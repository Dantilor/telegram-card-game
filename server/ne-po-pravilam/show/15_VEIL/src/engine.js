'use strict';
const VeilTrial=(()=>{
 const B=typeof module==='undefined'?VeilBank:require('./content.js');
 const {covers,missions,rooms,config:C}=B,P=B.parameters;
 const library=covers.map((_,i)=>i),places=rooms.map(r=>r.id);
 const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n,pick=a=>a[rand(a.length)];
 function mix(a){a=[...a];for(let j=a.length-1;j>0;j--){let k=rand(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 const check=(v,m='Действие уже недоступно.')=>{if(!v)throw Error(m)};
 const options=r=>rooms.find(x=>x.id===r)?.actions;
 const range=(n,start=1)=>Array.from({length:n},(_,i)=>i+start);
 function phase(s,step){
  Object.assign(s,{phase:s.phase+1,step,ready:[]});
 }
 function create(t){
  const n=t.orders.length;check(n>=C.players_min&&n<=C.players_max);
  // Нумерация на балу непрерывная. Порядок портретов независим от распределения ролей.
  const catalog=mix(library).slice(0,n*C.guests_per_player),ids=range(catalog.length,0);
  const ring=mix(range(n,0)),faces=mix(ids),tasks=mix(missions.map((_,i)=>i));
  const order=mix(places),start=mix(ids.map(id=>order[id%order.length]));
  const map=start.map((room,id)=>({id,room,action:null}));
  const seats=t.orders.map((o,i)=>{
   const a=t.incoming[i],attack=a&&!a.blocked?a.card:-1,k=ring.indexOf(i);
   return {id:faces[i],target:ring[(k+1)%n],mission:tasks[i],done:[],delayed:false,manual:0,
    boost:o.type===0?o.card:-1,attack,charges:attack===0?P.jammer_charges:C.precise_intercepts_total,
    signals:[],pool:ids.filter(x=>x!==faces[i]),notes:[],stars:[],out:[],route:[],camera:null,copy:null,copied:0,
    used:false,draft:null,locked:false,answer:null,voted:false};
  });
  const extras=mix(faces.slice(n)).map((id,j)=>{
   const window=rand(100)<45?5:10;
   return {id,mission:j<n?tasks[j]:pick(tasks),due:mix(range(window)).slice(0,2).sort((a,b)=>a-b),prefs:mix(places).slice(0,2),done:0};
  });
  const s={phase:-1,tick:0,catalog,seats,extras,frames:[map]};
  phase(s,'rules');return s;
 }
 const target=(s,p)=>s.seats[p.target].id;
 const by=(s,id,tick,key)=>covers[s.catalog[id]][key]??s.frames[tick][id][key];
 function signal(s,p){
  const tick=s.tick,goal=target(s,p),[lo,hi]=C.candidate_bands[s.seats.length][C.auto_clue_ticks.indexOf(tick)];
  const must=[goal],copy=s.seats[p.target].copy;
  if(copy!=null&&p.pool.includes(copy))must.push(copy);
  // Ищем правдивое равенство или исключение и сохраняем пересечение на сервере.
  if(tick!==C.shortlist_tick){
   for(const key of [...mix(['room','action']),...mix(C.visual_clue_fields)]){
    const value=id=>by(s,id,tick,key),all=[...new Set(p.pool.map(value))];
    for(const x of mix(all)){
     const neg=value(goal)!==x,keep=p.pool.filter(id=>(value(id)===x)!==neg);
     if(keep.length<lo||keep.length>hi||!must.every(id=>keep.includes(id)))continue;
     p.pool=keep;p.signals.push({kind:'auto',tick,key,neg,value:x});return;
    }
   }
  }
  const size=lo+rand(hi-lo+1);
  p.pool=mix([...must,...mix(p.pool.filter(id=>!must.includes(id))).slice(0,size-must.length)]);
  p.signals.push({kind:tick===8?'list':'auto',tick,ids:p.pool.slice()});
 }
 function leak(s,p){
  const goal=target(s,p);
  for(const tick of mix([7,8]))for(const key of mix(['room','action'])){
   const value=by(s,goal,tick,key),n=p.pool.filter(id=>by(s,id,tick,key)===value).length;
   if(n>=2&&n<p.pool.length){p.signals.push({kind:'leak',tick,key,value});return}
  }
  p.signals.push({kind:'leak',tick:8,ids:mix([goal,pick(p.pool.filter(id=>id!==goal))])});
 }
 // Несколько двойников могут претендовать на одних и тех же гостей.
 function reserve(s){
  const owners=mix(s.seats.filter(p=>p.boost===2&&p.draft?.use));
  const matches=new Map(),free=mix(s.extras.map(g=>g.id));
  function assign(p,visited){
   const hunter=s.seats.find(x=>s.seats[x.target]===p);
   for(const id of free)if(hunter.pool.includes(id)&&!visited.has(id)){
    visited.add(id);
    if(!matches.has(id)||assign(matches.get(id),visited)){matches.set(id,p);return true}
   }
   return false;
  }
  for(const p of owners)assign(p,new Set());
  for(const [id,p] of matches)p.copy=id;
  const rest=free.filter(id=>!matches.has(id));
  for(const p of owners)if(p.copy==null)p.copy=rest.pop();
 }
 function record(s,p,room,tick,source){
  if(!p.notes.some(x=>x.room===room&&x.tick===tick))
   p.notes.push({tick,room,source,guests:s.frames[tick].filter(x=>x.room===room).map(({id,action})=>({id,action}))});
 }
 function guest(s,g){
  if(g.done<2&&s.tick>=g.due[g.done]){
   const {room,action}=missions[g.mission].stages[g.done++];return {id:g.id,room,action};
  }
  const r=rand(100),room=r<45?s.frames.at(-1)[g.id].room:r<80?pick(g.prefs):pick(places);
  return {id:g.id,room,action:rand(100)<30?'phone':pick(options(room))};
 }
 function activate(s,p){
  const d=p.draft;
  if(!d?.use||p.used)return;
  p.used=true;
  if(p.boost===1)p.camera={rooms:d.use,start:s.tick};
  if(p.boost===3)p.route=d.use.map(id=>({id,path:s.frames.slice(1,s.tick).map(frame=>frame[id])}));
 }
 function resolve(s){
  const k=s.tick,frame=[];
  if(k===6)reserve(s);
  for(const p of s.seats){
   const id=p.id,d=p.draft;
   p.locked=true;
   if(!d){frame[id]={id,room:s.frames.at(-1)[id].room,action:'idle'};continue}
   activate(s,p);p.manual++;
   frame[id]={id,room:d.room,action:d.action};
   const task=missions[p.mission].stages[p.done.length];
   if(task&&d.room===task.room&&d.action===task.action){
    if(p.attack===3&&!p.delayed){p.delayed=true}else p.done.push(k);
   }
   const req=d.req;
   if(req?.type==='archive')record(s,p,req.room,req.tick,'archive');
   if(req?.type==='intercept'){
    p.charges--;
    for(const key of req.key==='both'?['room','action']:[req.key])
     p.signals.push({kind:'intercept',tick:req.tick,key,value:by(s,target(s,p),req.tick,key)});
   }
  }
  for(const g of s.extras){
   const owner=P.double_ticks.includes(k)&&s.seats.find(p=>p.copy===g.id);
   if(owner){frame[g.id]={...frame[owner.id],id:g.id};owner.copied++}else frame[g.id]=guest(s,g);
  }
  s.frames.push(frame);
  for(const p of s.seats){
   if(!(p.attack===1&&P.blind_ticks.includes(k)))record(s,p,frame[p.id].room,k,'here');
   if(p.camera&&k-p.camera.start<P.camera_duration)for(const r of p.camera.rooms)record(s,p,r,k,'hidden');
   if(C.auto_clue_ticks.includes(k))signal(s,p);
   if(k===8&&s.seats[p.target].attack===2)leak(s,p);
  }
  phase(s,'snapshot');
 }
 function finish(s){
  const active=p=>p.manual>=C.activity_min_total,hit=p=>active(p)&&p.answer===target(s,p);
  s.results=s.seats.map((p,i)=>{
   const hunter=s.seats.findIndex(x=>x.target===i),caught=hit(s.seats[hunter]);
   const cover=active(p)&&p.done.length?(!caught?4:p.copied===3?1:0):0;
   const hunt=hit(p)?4:0,gain=2*p.done.length+cover+hunt;
   const {id,target,mission,answer,done,manual,copy}=p;
   return {i,id,target,mission,answer,done,manual,copy,hunter,cover,hunt,gain};
  });
  phase(s,'results');
 }
 function advance(s,bot){
  if(s.step==='rules')return phase(s,'dossier');
  if(s.step==='choice')return resolve(s);
  if(s.step==='accuse')return finish(s);
  if(s.tick===C.ticks){
   phase(s,'accuse');
   s.seats.forEach((p,i)=>{if(bot(i))p.answer=pick(p.pool)});
   return;
  }
  s.tick++;phase(s,'choice');
  s.seats.forEach((p,i)=>{
   p.draft=null;p.locked=false;
   if(!bot(i))return;
   const task=missions[p.mission].stages[p.done.length];
   const room=pick(places);
   p.draft=task&&(s.tick>=7||rand(3)===0)?{room:task.room,action:task.action}:{room,action:pick(options(room))};
   if(p.boost===2&&s.tick===6)p.draft.use=true;
   if(p.boost===1&&s.tick===4)p.draft.use=mix(places).slice(0,2);
  });
 }
 const canReady=step=>['rules','dossier','snapshot','results'].includes(step);
 function update(s,auto){
  if(canReady(s.step))s.seats.forEach((p,i)=>{if(auto(i)&&!s.ready.includes(i))s.ready.push(i)});
 }
 const committed=(s,p,i)=>s.step==='choice'?p.locked:s.step==='accuse'?p.voted:s.ready.includes(i);
 const validId=(s,id)=>Number.isInteger(id)&&id>=0&&id<s.catalog.length;
 function draft(s,p,d){
  const {room,action}=d;check(places.includes(room)&&options(room).includes(action));
  const out={room,action},r=d.req;
  if(r){
   check(action==='phone'&&Number.isInteger(r.tick)&&r.tick>=1&&r.tick<s.tick);
   if(r.type==='archive'){
    check(places.includes(r.room)&&s.tick-r.tick<=C.camera_lookback);
    out.req={type:r.type,tick:r.tick,room:r.room};
   }else{
    check(r.type==='intercept'&&p.charges>0&&(['room','action'].includes(r.key)||(r.key==='both'&&p.boost===0&&!p.used)));
    out.req={type:r.type,tick:r.tick,key:r.key};
    if(r.key==='both')out.use=true;
   }
  }
  if(d.use){
   check(!p.used);
   const pair=Array.isArray(d.use)&&d.use.length===new Set(d.use).size;
   if(p.boost===0)check(out.req?.key==='both'&&d.use===true);
   else if(p.boost===1)check(s.tick<=8&&pair&&d.use.length===2&&d.use.every(r=>places.includes(r)));
   else if(p.boost===2)check(s.tick===6&&d.use===true);
   else if(p.boost===3)check(s.tick>=9&&pair&&d.use.length>=1&&d.use.length<=2&&d.use.every(id=>validId(s,id)&&id!==p.id));
   else check(false);
   out.use=pair?d.use.slice():true;
  }
  return out;
 }
 function act(s,i,d,auto,bot,host=false){
  update(s,auto);check(d.phase===s.phase);
  const p=s.seats[i],force=d.op==='force';
  if(force){
   check(host&&d.confirm===true&&committed(s,p,i),'Сначала подтверди свой выбор.');
   // Неподтверждённые решения не принимаются даже по команде ведущего.
   s.seats.forEach((x,j)=>{
    if(bot(j))return;
    if(s.step==='choice'&&!x.locked)x.draft=null;
    if(s.step==='accuse'&&!x.voted)x.answer=null;
   });
  }else if(d.op==='ready'){
   check(canReady(s.step));if(!s.ready.includes(i))s.ready.push(i);
  }else if(d.op==='mark'){
   check(['choice','snapshot','accuse'].includes(s.step)&&validId(s,d.idMask)&&d.idMask!==p.id);
   const key=d.mark;check(['stars','out'].includes(key));
   const remove=p[key].includes(d.idMask);
   for(const name of ['stars','out'])p[name]=p[name].filter(x=>x!==d.idMask);
   if(!remove)p[key].push(d.idMask);
  }else if(d.op==='plan'){
   check(s.step==='choice'&&!p.locked);
   p.draft=draft(s,p,d);p.locked=d.lock===true;if(p.locked)activate(s,p);
  }else if(d.op==='vote'){
   check(s.step==='accuse'&&!p.voted&&(d.mask===null||validId(s,d.mask)&&d.mask!==p.id));
   p.answer=d.mask;p.voted=d.lock===true;
  }else check(false);
  if(force||s.seats.every((x,j)=>auto(j)||committed(s,x,j))){
   if(s.step==='results')return true;
   advance(s,bot);update(s,auto);
  }
  return false;
 }
 function view(t,i,ps){
  const s=t.veil,p=s.seats[i],{phase,step,tick,catalog,ready}=s;
  const v={kind:'veil',self:i,phase,step,tick,catalog:catalog.slice(),ready:[...ready],resolved:true,order:t.orders[i],incoming:t.incoming[i],
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence};
  if(step==='rules')return v;
  const {id,target,mission,done,manual,delayed,charges,notes,signals,stars,out,route,used,camera,copied,boost,attack,draft,locked,answer,voted}=p;
  const f=s.frames.at(-1);
  Object.assign(v,{id,target,mission,done,manual,delayed,charges,notes,signals,stars,out,route,used,camera,copied,boost,attack,draft,locked,answer,voted,
   here:f[id].room,counts:places.map(room=>f.filter(x=>x.room===room).length),completed:s.frames.length-1});
  if(step==='results'){
   v.results=s.results;v.timeline=s.frames.slice(1);
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
  }
  return v;
 }
 return {create,view,act,update};
})();
if(typeof module!=='undefined')module.exports=VeilTrial;
