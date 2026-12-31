'use strict';
const CoreTrial=(()=>{
 const bank=typeof module==='undefined'?CoreBank:require('./content.js');
 const D=[[-1,0],[-1,1],[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1]];
 const check=(ok,message='Этап уже завершён.')=>{if(!ok)throw Error(message)};
 const index=n=>Array.from({length:n},(_,i)=>i);
 function random(n){
  check(n>0);const a=new Uint32Array(1),m=4294967296-4294967296%n;
  do crypto.getRandomValues(a);while(a[0]>=m);return a[0]%n;
 }
 const pick=a=>a[random(a.length)];
 function shuffle(a){
  const b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=random(i+1);[b[i],b[j]]=[b[j],b[i]]}
  return b;
 }
 function arena(a){
  const n=a.grid_size,h=n>>1,lim=a.shape_limit;
  const id=([r,c])=>(r+h)*n+c+h;
  const walls=a.barriers.map(id),bases=a.bases.map(id),portal={},boost={};
  const cells=index(n*n).filter(k=>{
   const y=Math.abs(Math.floor(k/n)-h),x=Math.abs(k%n-h);
   return (a.shape==='cross'?Math.min(x,y):x+y)<=lim&&!walls.includes(k);
  });
  const neighbor=(k,r,c)=>{
   const y=Math.floor(k/n)+r,x=k%n+c,j=y*n+x;
   return x>=0&&x<n&&y>=0&&y<n&&cells.includes(j)?j:null;
  };
  for(const [label,pair] of Object.entries(a.portals)){
   const [u,v]=pair.map(id);portal[u]={to:v,label};portal[v]={to:u,label};
  }
  for(const b of a.boosts){
   const dir={up:0,right:2,down:4,left:6}[b.direction],k=id(b.cell);
   boost[k]={to:neighbor(k,...D[dir]),dir};
  }
  const edges={},rev=index(n*n).map(()=>[]);
  for(const k of cells){
   edges[k]=D.map(([r,c],dir)=>{
    const via=neighbor(k,r,c);
    if(via===null||r&&c&&(neighbor(k,r,0)===null||neighbor(k,0,c)===null))return null;
    const to=portal[via]?.to??boost[via]?.to??via;
    rev[to].push(k);
    return {from:k,via,to,dir,effect:portal[via]?'portal':boost[via]?'boost':null};
   });
  }
  // Расстояние считаем обратным обходом от каждой базы после переноса.
  const distances={};
  for(const base of bases){
   const d=distances[base]={[base]:0},queue=[base];
   for(const k of queue)for(const j of rev[k])if(d[j]===undefined){d[j]=d[k]+1;queue.push(j)}
  }
  return {map:{n,walls,bases,portal,boost,cells,center:id(a.center),variant:a.variant},edges,distances};
 }
 const maps=bank.arenas.map(arena);
 function assign(bases,prior){
  for(;;){
   const order=shuffle(bases);
   if(order.every((b,i)=>prior.every(row=>row[i]!==b)))return order;
  }
 }
 function grade(b,pos,players){
  const d=players.map(p=>b.distances[p.base][pos]),equal=d.every(x=>x===d[0]);
  return players.map(({base,captured,active},i)=>{
   const rank=1+d.filter(x=>x<d[i]).length;
   const possible=captured?4:equal?1:Math.max(1,4-rank);
   return {i,base,dist:d[i],rank,captured:active&&captured,active,gain:active?possible:0};
  });
 }
 function aggregate(edges,from,signals){
  const valid=signals.filter(x=>x.weight>0&&edges[x.dir]);
  const sum=[0,0];
  for(const {dir,weight} of valid)D[dir].forEach((v,k)=>sum[k]+=v*weight);
  const contenders=valid.filter(s=>s.priority&&D[s.dir].some((v,k)=>v&&sum[k]===0));
  const owner=contenders.length?pick(contenders):null;
  if(owner){const k=D[owner.dir][0]?0:1;sum[k]=D[owner.dir][k]}
  const [y,x]=sum;let move=null,draw=false;
  if(!x&&!y&&valid.length){
   draw=true;
   move=edges[pick(valid.flatMap(s=>Array(s.weight).fill(s.dir)))];
  }else if(x||y){
   move=edges[D.findIndex(([r,c])=>r===Math.sign(y)&&c===Math.sign(x))];
   if(!move){
    const axes=[y&&edges[y<0?0:4],x&&edges[x<0?6:2]].filter(Boolean);
    if(axes.length===2&&Math.abs(y)!==Math.abs(x))move=axes[Number(Math.abs(x)>Math.abs(y))];
    else if(axes.length)move=pick(axes);
   }
  }
  return {...(move||{from,via:from,to:from,dir:null,effect:null}),sum,draw,priority:owner?.i??null};
 }
 function create(t,now){
  const deck=shuffle(maps.filter(b=>b.map.bases.length===t.orders.length));check(deck.length===3);
  const seats=t.orders.map((o,i)=>{
   const hit=t.incoming[i],attack=hit&&!hit.blocked?hit.card:-1;
   return {gain:0,boost:o.type===0?o.card:-1,attack,open:o.type===1&&o.card===3&&!o.blocked&&!o.refund?o.target:null};
  });
  return {step:'rules',phase:0,round:0,turn:0,start:now,until:now+40000,deck,seats,rounds:[],prior:[],ready:[]};
 }
 function stage(s,step,start,ms){
  s.step=step;s.phase++;s.start=start;s.until=ms?start+ms:null;s.ready=[];
 }
 function inspect(s,time){
  const b=s.b=s.deck[s.round++];s.turn=0;s.pos=b.map.center;
  const bases=assign(b.map.bases,s.prior);s.prior.push(bases);
  s.players=s.seats.map((seat,i)=>{
   const attack=s.round===2?seat.attack:-1,boost=s.round===2?seat.boost:-1;
   const intel=boost===2?pick(index(bases.length).filter(j=>j!==i)):null;
   return {base:bases[i],captured:false,active:false,boost,attack,used:false,
    open:s.round===2?seat.open:null,when:[0,1].includes(attack)?2+random(4):null,
    intel:intel===null?null:{i:intel,base:bases[intel]}};
  });
  stage(s,'inspect',time);
 }
 function choose(s,time){
  stage(s,'choose',time,10000);s.turn++;
  const legal=index(8).filter(j=>s.b.edges[s.pos][j]),straight=legal.filter(j=>!(j%2));
  s.players.forEach(p=>{
   const block=p.attack===2&&[3,4].includes(s.turn),axis=2*random(2);
   const limited=straight.filter(j=>j%4===axis);
   const dirs=block?(limited.length?limited:straight):p.boost===1&&!p.used?legal:straight;
   const early=p.attack===3&&s.turn>=5;
   p.input={dirs,block,early,deadline:time+(early?5000:10000),dir:null,double:false,locked:false,notice:'',botAt:time+800+random(3200)};
  });
 }
 function robot(s,p){
  const a=p.input,d=s.b.distances[p.base],edges=s.b.edges[s.pos];
  const order=shuffle(a.dirs);if(!order.length)return;
  if(random(5))order.sort((x,y)=>d[edges[x].to]-d[edges[y].to]||x%2-y%2);
  a.dir=order[0];
  a.double=p.boost===0&&!p.used&&(d[edges[a.dir].to]===0||s.turn>=4);
  a.locked=true;
 }
 function impulse(s,p,i){
  const a=p.input;
  if(a.dir===null)return {i,dir:null,weight:0};
  p.active=true;
  const weight=a.double?2:1;
  let dir=a.dir;
  if(a.double||dir%2)p.used=true;
  if(p.when===s.turn){
   if(p.attack===0){a.notice='Потеря сигнала · импульс погашен';return {i,dir:null,weight:0}}
   const opposite=(dir+4)%8;
   if(s.b.edges[s.pos][opposite]){dir=opposite;a.notice='Инверсия · сигнал развёрнут'}
   else a.notice='Инверсия · обратный путь закрыт';
  }
  return {i,dir,weight,priority:p.boost===3&&!p.used};
 }
 function resolve(s,time){
  const all=s.players.map((p,i)=>impulse(s,p,i));
  const step=aggregate(s.b.edges[s.pos],s.pos,all);
  if(step.priority!==null){
   const p=s.players[step.priority];p.used=true;p.input.notice='Приоритет сработал';
  }
  s.pos=step.to;
  for(const p of s.players)if(p.base===s.pos)p.captured=true;
  const {priority,...visible}=step;s.motion=visible;
  stage(s,'move',time,3000);
 }
 function tally(s,time){
  const rows=grade(s.b,s.pos,s.players);
  for(const {i,gain} of rows)s.seats[i].gain+=gain;
  s.rounds.push({variant:s.b.map.variant,rows,pos:s.pos});
  stage(s,'tally',time);
 }
 function update(s,now,auto,bot){
  for(;;){
   if(s.step==='choose')s.players.forEach((p,i)=>{
    const a=p.input;
    if(!a.locked&&bot(i)&&now>=a.botAt)robot(s,p);
    if(now>=a.deadline)a.locked=true;
   });
   if(s.until===null||now<s.until){
    if(['rules','inspect','tally','results'].includes(s.step))s.seats.forEach((_,i)=>{if(auto(i)&&!s.ready.includes(i))s.ready.push(i)});
    return;
   }
   const t=s.until;
   switch(s.step){
    case 'rules':inspect(s,t);break;
    case 'choose':resolve(s,t);break;
    case 'move':if(s.turn===6)tally(s,t);else choose(s,t);break;
   }
  }
 }
 function act(s,i,d,now,host,auto,bot){
  update(s,now,auto,bot);check(d.phase===s.phase);
  if(d.op==='ready'||d.op==='force'){
   check(['rules','inspect','tally','results'].includes(s.step));
   const force=d.op==='force';
   if(force)check(host&&d.confirm===true&&s.until===null);
   else if(!s.ready.includes(i))s.ready.push(i);
   if(force||s.ready.length===s.seats.length){
    if(s.step==='results')return true;
    if(s.step==='inspect')choose(s,now);
    else if(s.step==='rules'||s.round<3)inspect(s,now);
    else stage(s,'results',now);
    update(s,now,auto,bot);
   }
   return false;
  }
  check(s.step==='choose','Дождись выбора импульса.');
  const p=s.players[i],a=p.input;
  check(!a.locked&&now<a.deadline,'Импульс уже зафиксирован.');
  if(d.op==='pick'){
   check(Number.isInteger(d.dir)&&a.dirs.includes(d.dir),'Направление недоступно.');
   a.dir=d.dir;
  }else if(d.op==='double'){
   check(p.boost===0&&!p.used,'Карта недоступна.');a.double=!a.double;
  }else if(d.op==='lock'){check(a.dir!==null,'Задай направление.');a.locked=true}
  else throw Error('Неизвестный сигнал.');
  return false;
 }
 function view(t,i,ps,now){
  const s=t.core;
  const v={kind:'core',self:i,phase:s.phase,step:s.step,round:s.round,turn:s.turn,until:s.until,start:s.start,ready:s.ready.slice(),resolved:true,
   players:ps.map(({name,avatar,score})=>({name,avatar,score})),balance:ps[i].influence,order:t.orders[i],incoming:t.incoming[i]};
  if(s.step==='rules')return v;
  if(s.step==='results'){
   v.rounds=s.rounds;
   v.attacks=t.orders.flatMap((o,i)=>o.type===1&&!o.refund?[{i,target:o.target,card:o.card,blocked:o.blocked}]:[]);
   v.result=s.seats.map(({gain},i)=>({i,gain})).sort((a,b)=>b.gain-a.gain);
   return v;
  }
  const p=s.players[i];
  v.map=s.b.map;v.pos=s.pos;v.mine=grade(s.b,s.pos,s.players)[i];
  if(s.step==='tally'){v.rows=s.rounds.at(-1).rows;return v}
  v.boost=p.boost;v.used=p.used;v.intel=p.intel;
  if(s.step==='choose'){
   const {dirs,early,block,deadline,dir,locked,double}=p.input;
   Object.assign(v,{dirs,early,block,deadline,dir,locked,double});
   if(p.open!==null&&s.turn>=5){
    v.readAt=s.start+5000;
    if(now>=v.readAt)v.signal={i:p.open,dir:s.players[p.open].input.dir};
   }
  }
  if(s.step==='move'){
   v.motion=s.motion;v.notice=p.input.notice;v.dir=p.input.dir;
  }
  return v;
 }
 return {maps,assign,grade,aggregate,create,update,act,view};
})();
if(typeof module!=='undefined')module.exports=CoreTrial;
