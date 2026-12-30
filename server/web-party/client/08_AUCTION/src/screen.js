'use strict';
const AuctionScreen=(()=>{
 const {btn,icon,esc,person}=CrisisScreen;
 const img=id=>'<img alt="" src="'+window.CrisisImages[id]+'">';
 const art=id=>'<div class="auArt">'+img('au'+id)+'</div>';
 const stripe='<div class="divider"></div>';
 const price=n=>'<span class="auVal">'+img('crown')+n+'</span>';
 const coin='<i class="auCoin" aria-hidden="true"></i>';
 const pad=n=>String(n).padStart(2,'0');
 const token=n=>n+' '+(n===1?'жетон':n>1&&n<5?'жетона':'жетонов');
 const find=id=>AuctionLots[id-1];
 function header(v,q){
  const step=v.step,round=step==='rules'?'ПЕРЕД ТОРГАМИ':step==='total'?'ИТОГИ ТОРГОВ':v.secret?'СЕКРЕТНЫЙ ЛОТ':'ЛОТ  '+pad(v.index+1)+' / '+pad(v.players.length);
  return '<header><div class="line">'+btn('menu',icon('menu')+'РАУНД '+pad(q.position)+' / 06','round')+
  '<div class="meters">'+btn('rank',price(v.players[v.self].score),'meter','aria-label="Очки шоу"')+btn('energy',img('token0')+v.balance,'meter','aria-label="Влияние"')+'</div></div>'+
  '<div class="line sub"><b>'+round+'</b>'+btn('audio',icon(sound?'sound':'muted'),'sound','aria-label="Звук"')+
  (step==='bid'?'<span class="clock">'+icon('clock')+'<time></time></span>':btn('ledger','Журнал','auJournal'))+'</div></header>';
 }
 function effect(v){
  const o=v.order,atk=v.incoming;
  const block=(k,a,msg)=>'<div class="auEffect t'+k+'">'+img('ticket'+k)+'<div><b>'+a+'</b><p>'+msg+'</p></div></div>';
  let s='';
  if(o.type>=0){
   const [label,info]=ShowCards[2][o.type][o.card];
   s+=block(o.type,label,o.refund?'На эту цель уже подали заявку. Влияние возвращено.':o.blocked?'Защита соперника отразила саботаж.':(o.type===1?'Цель — '+esc(v.players[o.target].name)+'. ':'')+info);
  }
  if(atk){
   const [label,info]=ShowCards[2][1][atk.card];
   s+=block(1,label,atk.blocked?'Иммунитет отразил саботаж.':v.me.buff===3&&atk.card===3?'Комиссия и скидка отменяют друг друга.':info);
  }
  return s||'<p class="auSoft">Влияние сохранено. Ты участвуешь в торгах без модификаторов.</p>';
 }
 function ready(v,label){
  const wait=v.ready.includes(v.self);
  return btn('ready',wait?'Готовы '+v.ready.length+' из '+v.players.length:label,'primary',wait?'disabled':'');
 }
 function rules(v,d){
  if(!d.seen)return art('Gavel')+'<div class="auName"><small>ЗАКРЫТЫЕ ТОРГИ</small><h1>Теневой аукцион</h1></div>'+stripe+
   '<p class="auStory">Ровно в полночь коллекционер исчез. На столе остались конверты с разными оценками одних и тех же вещей.</p><p class="auStory">Каждая оценка верна. А вот кто из гостей говорит правду, решать тебе.</p>'+
   '<div class="auSeal"><span>'+coin+'<b>'+v.me.cash+'</b> в запасе</span><span>'+v.players.length+' + 1 секретный</span></div>'+btn('auRules','Вскрыть конверт','primary');
  return '<div class="auName"><small>ТВОЙ КОНВЕРТ</small><h1>Правила торгов</h1></div>'+effect(v)+
   '<div class="auSteps">'+[
    ['Смотри свою оценку','Обычный лот стоит 1–8 очков. Можно блефовать. Последний лот играем вслепую за 4–10 очков.'],
    ['Сделай скрытую ставку','Кто поставит больше, заберёт лот и заплатит. При ничьей решает жребий или приоритет. Ноль означает пас.'],
    ['Сбереги часть жетонов','К сумме ценностей добавим по очку за каждые три оставшихся жетона. Максимум за торги — 12 очков.']
   ].map(([h,t],i)=>'<div><i>'+pad(i+1)+'</i><div><b>'+h+'</b><p>'+t+'</p></div></div>').join('')+'</div>'+ready(v,'Начать торги');
 }
 function title(name){
  return '<h1 class="auLotName '+(name.length>21?'auLong':'')+'">'+esc(name)+'</h1>';
 }
 function bid(v,d){
  const p=v.me,n=d.bid??Math.min(1,v.limit),lot=v.secret?null:find(v.lot);
  const marker=v.hint?'<div class="auHint"><span>'+icon('lock')+(v.hint.length===1?'Инсайдер':'Личная оценка')+'</span>'+price(v.hint.join('–'))+'</div>':
    '<div class="auHint blind">'+icon('lock')+(v.secret?'Цена и предмет скрыты':'Подсказка заблокирована')+'</div>';
  const stack=Array.from({length:p.cash},(_,i)=>'<i class="auCoin '+(i<n?'':'off')+'"></i>').join('');
  const head=art(lot?lot.id:'Secret')+title(lot?lot.title:'Секретный лот')+'<p class="auDesc">'+(lot?esc(lot.description):'Что под бархатом? Узнаем после удара молотка.')+'</p>'+marker;
  if(v.bid!==null)return head+'<div class="auWait">'+icon('lock')+'<h2>'+(v.bid?'Ставка принята':'Пас принят')+'</h2><p>'+token(v.bid)+' · Готовы '+v.count+' из '+v.players.length+'</p></div>'+btn('ledger','Журнал торгов','link');
  const extra=p.reserve?'1 жетон в резерве на комиссию':p.frozen?'2 жетона заморожены':p.debuff===2?'Лимит ставки — '+v.limit:p.discount?'Первая покупка со скидкой в 1 жетон':p.priority?'Приоритет при равной ставке':'';
  return head+'<div class="auControls"><div class="auRow"><b>Твоя ставка</b><span>'+coin+'В запасе '+p.cash+'</span></div>'+
   '<div class="auAdjust">'+btn('auMinus',icon('minus'),'auCircle','aria-label="Уменьшить" '+(!n?'disabled':''))+
   '<div><output>'+n+'</output><div class="auStack">'+stack+'</div></div>'+
   btn('auPlus',icon('plus'),'auCircle','aria-label="Увеличить" '+(n>=v.limit?'disabled':''))+'</div>'+
   '<p class="auCost">'+(n?'При победе останется '+token(p.cash-n+Number(p.discount)):p.cash?'Жетоны останутся у тебя':'Жетоны закончились')+'</p>'+
   (extra?'<small>'+extra+'</small>':'')+'</div>'+
   '<div class="auBtns">'+btn('auBid',n?'Поставить '+token(n):'Подтвердить пас','primary')+
   (n?btn('auPass','Пропустить лот','link'):btn('ledger','Журнал торгов','link'))+'</div>';
 }
 function reveal(v){
  const r=v.history.at(-1),winner=r.winner,you=winner===v.self;
  return art(r.id)+title(find(r.id).title)+
   '<div class="auVerdict"><small>'+(winner<0?'НЕ ПРОДАНО':you?'ЛОТ ТВОЙ':'ПРОДАНО')+'</small><h2>'+(winner<0?'Никто не сделал ставку':you?'Твоя покупка · '+token(r.cost):esc(v.players[winner].name)+' · '+token(r.cost))+'</h2>'+
   (r.tie?'<p>'+(r.right?'Ничью решило «Эксклюзивное право»':'Ничью решил жребий')+'</p>':'')+'</div>'+
   '<div class="auSheet"><div class="auRow"><b>Ценность лота</b>'+price('+'+r.value)+'</div>'+
   v.players.map((p,j)=>'<div class="auRow '+(j===winner?'auWinner':'')+'">'+person(p,v)+'<span>'+(r.bids[j]===null?'—':r.bids[j]===0?'Пас':coin+r.bids[j])+'</span></div>').join('')+'</div>'+
   '<p class="auSoft">Твой запас — '+token(v.me.cash)+'</p>'+ready(v,v.secret?'Подвести итоги':'Следующий лот');
 }
 function total(v){
  const p=v.me;
  return '<div class="auCrest">'+img('crown')+'</div><div class="auName"><small>ТЕНЕВОЙ АУКЦИОН</small><h1>Торги закрыты</h1></div>'+
  '<div class="auSheet">'+p.purchases.map(x=>'<div class="auRow"><b>'+esc(find(x.id).title)+'</b><span>+'+x.value+'</span></div>').join('')+
  '<div class="auRow"><b>Остаток · '+token(p.cash)+'</b><span>+'+p.bonus+'</span></div>'+
  (p.adjust?'<div class="auRow"><b>Модификаторы</b><span>'+(p.adjust>0?'+':'')+p.adjust+'</span></div>':'')+
  (!p.active?'<p>Без участия в торгах очки не начисляются.</p>':p.value+p.bonus+p.adjust>12?'<p>Достигнут предел в 12 очков.</p>':'')+
  '<div class="auRow auSum"><b>Очки шоу</b>'+price('+'+p.gain)+'</div></div>'+
  '<div class="auRanking">'+v.players.slice().sort((x,y)=>y.gain-x.gain).map(x=>'<div class="auRow">'+person(x,v)+'<b>+'+x.gain+'</b></div>').join('')+'</div>'+
  ready(v,window.AuctionSolo?'Сыграть ещё раз':'Дальше');
 }
 function ledger(v){
  return effect(v)+'<div class="auSheet">'+(v.history.length?v.history.map(r=>'<div class="auRow"><div><b>'+esc(find(r.id).title)+'</b><p>'+(r.winner<0?'Не продано':esc(v.players[r.winner].name)+' · '+token(r.cost))+'</p></div>'+price(r.value)+'</div>').join(''):'<p>Здесь появятся результаты торгов.</p>')+'</div>';
 }
 function render(v,q,d){
  const body=v.step==='rules'?rules(v,d):v.step==='bid'?bid(v,d):v.step==='reveal'?reveal(v):total(v);
  return header(v,q)+'<section class="page auPage au-'+v.step+(v.players.length>5?' auMany':'')+'">'+body+'</section>';
 }
 return {render,ledger};
})();
