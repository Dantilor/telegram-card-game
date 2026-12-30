'use strict';
// Магазин общей сборки. Выбор карты всегда явный, данные игрока приходят из комнаты.
const ShowTickets=(()=>{
 const S=CrisisScreen,{esc,btn,icon}=S;
 const names=['Усиление','Саботаж','Защита'],sub=['Получи преимущество','Помешай сопернику','Отрази саботаж'];
 const img=k=>'<img alt="" src="'+window.CrisisImages[k]+'">';
 function header(q,v){
  return '<header class="marketTop"><div class="line">'+btn('menu',icon('menu')+'РАУНД 0'+q.position+' / 06','round')+
    btn('energy',img('token0')+'<span>Влияние</span>'+v.balance,'meter')+'</div><div class="line sub"><b>'+esc(DrawCatalog[q.id-1].name)+'</b>'+btn('audio',icon(sound?'sound':'muted'),'sound','aria-label="Звук"')+'</div></header>';
 }
 function intro(v,q){
  const allowed=i=>v.kinds?v.kinds.includes(i):v.balance>=(v.prices||ShowGame.prices)[i];
  const shield=i=>i===2&&v.shield;
  const caption=i=>shield(i)?'Уже действует':i===1&&v.noTargets?'Нет доступных целей':sub[i];
  return S.title('Модификаторы')+'<p>'+(v.retry?'Цель уже занята. Влияние вернулось. Выбери снова.':q.rule?btn('eventRule',icon('clock')+esc(q.rule),'ruleChip'):'Выбери одну категорию или<br>сохрани влияние.')+'</p><div class="ticketBook">'+
    names.map((name,i)=>btn('category',img('ticket'+i)+'<span><b>'+name+'</b><small>'+caption(i)+'</small></span><i>✦</i><em>'+(shield(i)?icon('tick'):img('token0')+(v.prices||ShowGame.prices)[i])+'</em>','ticket t'+i,'data-n="'+i+'" '+(allowed(i)?'':'disabled'))).join('')+
    '</div><div class="divider"></div><p class="hint">'+(v.shield?'После двух атак защита бесплатна.':![0,1,2].some(allowed)?'На покупку пока не хватает влияния.':'Эффект откроется после старта испытания.')+'</p>'+btn('save','Сохранить влияние');
 }
 function select(q,v,d){
  const k=d.type,price=(k===1?v.players[d.target]?.price:null)??(v.prices||ShowGame.prices)[k],bank=ShowCards[q.id][k];
  const selected=bank[d.card],target=v.players[d.target];
  let out='<div class="ticketLead t'+k+'">'+img('ticket'+k)+S.title(names[k])+'<b>'+img('token0')+price+'</b></div>';
  if(selected&&k===1){
    out+='<h2>'+esc(selected[0])+'</h2><p>Кому помешать?</p><div class="targets">'+v.players.filter(p=>p.id!==v.self).map(p=>btn('target',S.person(p,v)+(p.shield?'Недоступен':(p.id===d.target?icon('tick'):'')+(v.players.some(x=>x.price!==v.players[0].price)?' · '+p.price:'')),'pick t1 '+(p.id===d.target?'chosen':''),'data-n="'+p.id+'" '+(p.shield||p.price>v.balance?'disabled':''))).join('')+'</div>';
  }else{
    out+='<p>Выбери карту по названию</p><div class="pool">'+bank.map(([name],j)=>btn('card','<i>0'+(j+1)+'</i><span>'+esc(name)+'</span>'+(d.card===j?icon('tick'):'<i>✦</i>'),'pick t'+k+(j===d.card?' chosen':''),'data-n="'+j+'"')).join('')+'</div>';
  }
  const ok=selected&&(!v.kinds||v.kinds.includes(k))&&price<=v.balance&&(k!==1||target&&!target.shield);
  const back=btn('backShop',icon('arrow')+'Назад','outline shopBack',
   'aria-label="Назад '+(k===1&&selected?'к картам саботажа':'к категориям')+'"');
  out+='<div class="shopConfirm">'+(q.position===6&&v.balance-price+1<2?'<b class="warning">Лучше оставь 2 влияния</b>':'')+btn('buy','Купить за '+price+' '+img('token0'),'primary',ok?'':'disabled')+back+'</div>';
  return out;
 }
 function summary(q,v){
  const order=v.order,kind=order.type,selected=ShowCards[q.id][kind]?.[order.card];
  const forWhom=kind===1?'<p>Соперник — '+esc(v.players[order.target].name)+'</p>':'';
  if(!v.resolved)return S.title('Выбор принят')+(selected?'<div class="sealCard t'+kind+'">'+img('ticket'+kind)+'<h2>'+esc(selected[0])+'</h2>'+forWhom+'</div>':'<p>Влияние сохранено</p>')+
    '<p>Готовы '+v.count+' из '+v.players.length+'</p><p class="hint">Ждём решения остальных игроков.</p>'+(isHost()?btn('closeShop','Завершить выбор за всех','link'):'');
  return S.title('Выбор принят')+'<p>Все участники готовы.</p>';
 }
 function render(q,v,d){
  return header(q,v)+'<section class="page market">'+(v.order?summary(q,v):d.type==null?intro(v,q):select(q,v,d))+'</section>';
 }
 return {render};
})();
