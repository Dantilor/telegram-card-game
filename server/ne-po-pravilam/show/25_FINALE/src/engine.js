// Серверная модель. Состояние хранится в комнате. Клиенту отдаётся только view.
const Finale=(()=>{
 const steps=['intro','first','swap','changes','bet','last','glory','power','throne','bets','crown'];
 const prizes=[[4,2,1],[6,4,2],[8,5,2]];
 const trio=prizes.map(([first,second])=>[first,second,0]);
 const podium=n=>n===3?trio:prizes;
 const safeBonus=n=>n>=7?4:n===6?3:2;
 const requireOk=(ok,msg='Проверь свой выбор.')=>{if(!ok)throw Error(msg)};
 function create(ps){
   requireOk(ps.length>=3&&ps.length<=8);
   return {step:'intro',base:ps.map(p=>p.score),hands:ps.map(()=>({active:true})),locked:ps.map(()=>false)}
 }
 function ranking(totals,j){
   return totals.map(total=>{
     const rank=1+totals.filter(t=>t>total).length,tied=totals.filter(t=>t===total).length;
     const gain=Math.floor(podium(totals.length)[j].slice(rank-1,rank-1+tied).reduce((a,b)=>a+b,0)/tied);
     return {total,rank,tied,gain}
   })
 }
 function payoff(ranks,bet,n,active=true){
   const sum=ranks.reduce((a,b)=>a+b.gain,0);
   let ok,delta;
   if(!bet.length){ok=active;delta=ok?safeBonus(n):0}
   else if(bet.length===1){const a=ranks[bet[0]];ok=a.rank===1&&a.tied===1;delta=ok?7:-5}
   else{
     const [a,b]=bet.map(j=>ranks[j]);
     const wins=(x,y)=>x.rank===1&&(n>=5||x.tied===1)&&y.rank<=(n>=7?3:2)&&(n>=4||y.tied===1);
     ok=wins(a,b)||wins(b,a);delta=ok?12:-sum
   }
   return {sum,delta,ok,bonus:Math.min(24,Math.max(0,sum+delta))}
 }
 function advance(s,ps){
   if(s.step==='swap')s.hands.forEach((h,i)=>{
     if(!h.swap.length)return;
     const [a,b]=h.swap;
     [h.first[a],h.first[b]]=[h.first[b],h.first[a]];ps[i].influence-=2
   });
   if(s.step==='last'){
     s.results=prizes.map((_,j)=>ranking(s.hands.map(h=>h.first[j]+h.last[j]),j))
   }
   if(s.step==='throne'){
     s.rewards=s.hands.map((h,i)=>payoff(s.results.map(row=>row[i]),h.bet,ps.length,h.active))
   }
   if(s.step==='bets')s.crownTime=Date.now();
   if(s.step==='bets')ps.forEach((p,i)=>{p.score=s.base[i]+s.rewards[i].bonus});
   s.locked.fill(false);s.step=steps[steps.indexOf(s.step)+1]
 }
 const available=h=>[1,2,3,4,5,6].filter(c=>!h.first?.includes(c));
 function submit(s,ps,i,c){
   const h=s.hands[i],k=s.step;
   requireOk(Array.isArray(c)&&c.length<=3&&new Set(c).size===c.length&&c.every(Number.isInteger));
   if(k==='first'||k==='last')requireOk(c.length===3&&c.every(x=>available(h).includes(x)),'Выбери три разные карты.');
   else if(k==='swap'||k==='bet'){
     requireOk(c.length<=2&&c.every(x=>x>=0&&x<=2));
     if(k==='swap'&&c.length)requireOk(c.length===2&&ps[i].influence>=2,'Для обмена нужны две карты и 2 влияния.')
   }else requireOk(c.length===0);
   if(['first','swap','bet','last'].includes(k))h[k]=c.slice();
   s.locked[i]=true
 }
 function shuffle(list){
   for(let j=list.length-1;j>0;j--){
     const i=Math.floor(Math.random()*(j+1));[list[i],list[j]]=[list[j],list[i]]
   }
   return list
 }
 function auto(s,ps,i,bot){
   const h=s.hands[i],k=s.step;
   if(!bot&&['first','swap','last','bet'].includes(k))h.active=false;
   let c=[];
   if(k==='first'||k==='last')c=shuffle(available(h)).slice(0,3);
   if(bot&&k==='swap'&&ps[i].influence>=2&&h.first[0]>h.first[2]&&Math.random()<.7)c=[0,2];
   if(bot&&k==='bet'){
     const order=[0,1,2].sort((a,b)=>h.first[b]-h.first[a]),r=Math.random();
     c=order.slice(0,r<.4?0:r<.85?1:2)
   }
   submit(s,ps,i,c)
 }
 // kind(i) соответствует human, bot или gone. Выбывших не удаляем из расклада.
 function update(s,ps,kind){
   if(s.step==='crown')return;
   ps.forEach((p,i)=>{if(!s.locked[i]&&kind(i)!=='human')auto(s,ps,i,kind(i)==='bot')});
   if(s.locked.every(Boolean))advance(s,ps)
 }
 function act(s,ps,i,d,host,kind){
   requireOk(s.hands[i]&&kind(i)==='human'&&s.step!=='crown'&&s.step===d.step,'Этап уже завершён.');
   if(d.force){
     requireOk(s.step!=='intro','Дай всем прочитать правила.');
     requireOk(host&&s.locked[i]&&d.confirm===true,'Нужно подтверждение ведущего.');
     ps.forEach((p,j)=>{if(!s.locked[j])auto(s,ps,j,kind(j)==='bot')})
   }else{
     requireOk(!s.locked[i],'Ход уже принят.');
     submit(s,ps,i,d.choice)
   }
   update(s,ps,kind)
 }
 function view(s,ps,self){
   const n=steps.indexOf(s.step);
   requireOk(s.hands[self],'Нет такого игрока.');
   const players=ps.map(({name,avatar,score,influence},i)=>{
     const h=s.hands[i],p={name,avatar,score,influence,base:s.base[i],ready:s.locked[i]};
     if(n>=2)p.first=h.first;
     if(n>=3)p.swap=h.swap;
     if(n>=10||i===self&&n>=5)p.bet=h.bet;
     if(n>=6){p.last=h.last.slice(0,n-5);p.results=s.results.slice(0,n-5).map(x=>x[i])}
     if(n>=10)p.reward=s.rewards[i];
     return p
   });
   return {step:s.step,crownTime:s.crownTime,self,players,prizes:podium(ps.length),safeBonus:safeBonus(ps.length),locked:s.locked[self],submitted:s.locked[self]?s.hands[self][s.step]:undefined,available:available(s.hands[self])}
 }
 return {create,act,update,view,ranking,payoff,steps}
})();
if(typeof module!=='undefined')module.exports=Finale;
