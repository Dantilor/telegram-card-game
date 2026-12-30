'use strict';
window.PriceStage=(()=>{
const music=window.PriceAudio,solo=()=>window.PriceSolo;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,v,q,send,pending,last='';
const glyph={
 mic:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7z',check:'m4 12 5 5 11-11',close:'m5 5 14 14m-14 0L19 5',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
 menu:'M4 6h16M4 12h16M4 18h16',
};
const ico=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph[k]+'"/></svg>';
const btn=(a,t,c='cta',off=false)=>'<button type="button" data-a="'+a+'" class="'+c+'" '+(off?'disabled':'')+'>'+t+'</button>';
const over=t=>'<div class="over">'+t+'</div>';
const title=t=>'<h1>'+t+'</h1>';
Object.assign(glyph,{next:'m9 6 6 6-6 6',
 info:'M12 2a10 10 0 1 1-.01 0M12 11v5m0-9v.3'
});
const coin=img('token0','tiny'),crest=img('crown','tiny'),pad=n=>String(n).padStart(2,'0');
const esc=CrisisScreen.esc;
const list=(a,f)=>a.map(f).join('');
const who=i=>esc(v.players[i].name),mask=i=>img('mask'+v.players[i].avatar,'mask');
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
function header(){
 const me=v.players[v.self],done=v.step==='result';
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.totals[v.self]:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done&&!v.short)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o&&o.type>=0){
  const [name,desc]=ShowCards[16][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель уже купили саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[16][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только вторая сделка')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('price'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';

const waiting=()=>v.ready.includes(v.self);
function init(r){
 r.innerHTML='<style>'+window.PriceStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.priceHall+'")';
}

let panel,draft=[],part=0,field=0;
function ready(){
 const hold=waiting(),out=!v.pool.includes(v.self);
 const label=out?'Ожидаем остальных':hold?'Готовы '+v.ready.length+' из '+v.pool.length:
  v.step==='talk'?v.locked?'Я готов':'Назвать цену':v.step==='prep'?'Я готов':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===4?'К итогам':'Следующая сделка';
 return btn('ready',label+(hold||out?'':' '+ico('arrow')),'cta',hold||out);
}
const sub=()=> 'Сделка '+pad(v.round)+' / 04';
const prices=[1000, 2000, 5000, 10000, 20000, 50000, 100000, 150000, 200000, 300000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 10000000, 20000000, 50000000, 100000000];
const names={"min": "Душитель бюджета", "second_min": "Подозрительный экономист", "q25": "Бухгалтер с характером", "max": "Показной миллионер", "second_max": "Осторожный мажор", "q75": "Любитель премиума", "median": "Переговорщик", "mean": "Аналитик", "midrange": "Миротворец", "rare": "Охотник за оригинальностью", "popular": "Фанат массового рынка", "cap": "Сметчик"};
const rules={
 min:'Чем ближе к самой низкой цене, тем лучше.',
 second_min:'Ищет вторую снизу цену среди разных предложений. Если цена одна, выбирает её.',
 q25:'Ищет точку на четверти пути по упорядоченному списку цен. Между соседними ценами берёт долю расстояния на шкале.',
 max:'Чем ближе к самой высокой цене, тем лучше.',
 second_max:'Ищет вторую сверху цену среди разных предложений. Если цена одна, выбирает её.',
 q75:'Ищет точку на трёх четвертях пути по упорядоченному списку цен. Между соседними ценами берёт долю расстояния на шкале.',
 median:'Ищет середину списка ставок по возрастанию. При чётном числе ставок берёт середину между двумя центральными ступенями.',
 mean:'Ищет среднее арифметическое номеров ступеней всех принятых ставок.',
 midrange:'Ищет на шкале середину между крайними предложениями.',
 rare:'Любит самые редкие цены. При равной частоте выигрывает ближайшая к медиане.',
 popular:'Любит самые частые цены. При равной частоте выигрывает ближайшая к медиане.',
 cap:'Сначала выбирает предложения в бюджете, затем остальные. В каждой группе ценит близость к ориентиру.'
};
const money=x=>x==null?'Отказ':String(prices[x]).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽';
const bidding=()=>v.step==='freeze'||v.step==='bid';
const guide=()=>'<div class="rules">'+list([
 ['Прочитай сделку','Все ситуации вымышлены. Выполнять задания и платить деньги не нужно.'],
 ['Назови свою цену','Выбери минимальную сумму, за которую согласишься. Можно отказаться без объяснения.'],
 ['Угадай вкус заказчика','У каждого свой принцип. Чем лучше подходит твоя цена, тем больше очков. Максимум за сделку — 3.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
function prep(){
 return sec(art('Hero')+head('Закрытые переговоры','У каждого своя цена')+guide()+
 btn('clients','12 заказчиков','link')+(effects()?btn('cards','Модификаторы','link'):''),ready());
}
const statement=(h=v)=>'<article class="paper">'+over(h.deal.category)+'<h2>'+esc(h.deal.text)+'</h2><div class="estimate"><span>Ориентир бюджета</span><strong>'+money(h.budget)+'</strong></div></article>';
const client=k=>'<article class="rule">'+over('Принцип заказчика')+'<h2>'+names[k]+'</h2><p>'+rules[k]+'</p><small>Сравниваем расстояния в ступенях шкалы.</small></article>';
const dossier=()=>'<div class="profile">'+img('priceGuest','avatar')+'<div>'+over('Анонимный заказчик')+'<p>'+esc(v.hint)+'</p></div></div>';
const intel=()=>v.observed?'<article class="intel">'+over('Рыночная разведка')+'<b>'+who(v.observed.i)+' · '+money(v.observed.bid)+'</b><small>Исходное решение до применения карт</small></article>':'';
const cards=()=>v.round===2&&effects()?btn('cards','Модификаторы','link'):'';
const locked=()=>'<article class="locked">'+over('Твоё решение')+'<h2>'+money(v.own.bid)+'</h2>'+(v.own.alt!=null?'<p>Запасная цена · '+money(v.own.alt)+'</p>':'')+'</article>';
function talk(){
 return sec(head(sub(),'Переговоры')+statement()+dossier()+(v.rule?client(v.rule):'')+intel()+(v.locked?locked():'')+
 '<p class="muted">'+'Обсуди сделку вслух. Можно торговаться и блефовать.'+'</p>'+
 btn('clients','Кто может быть заказчиком?','outline')+cards(),ready());
}
function slider(){
 const val=draft[field];
 return '<div class="quote">'+(v.double?'<div class="tabs">'+btn('mainBid','Основная',field?'tab':'tab on')+
 btn('spare','Запасная',field?'tab on':'tab')+'</div>':over('Твоя цена'))+
 '<div class="stepper">'+btn('less','−','step',val===0)+btn('listPrices',money(val),'amount')+btn('more','+','step',val===20)+'</div>'+
 '<input aria-label="Ступень цены" aria-valuetext="'+money(val)+'" type="range" min="0" max="20" value="'+val+'" step="1" style="--pct:'+val*5+'%">'+
 '<div class="ticks"></div><div class="ends"><span>1 тыс.</span><span class="which">Ступень '+(val+1)+' из 21</span><span>100 млн</span></div>'+
 (v.double?'<p>Основная · '+money(draft[0])+'</p><p>Запасная · '+(draft[1]==null?'без резерва':money(draft[1]))+'</p>'+
 (draft[1]!=null?btn('clear','Убрать запасную','link'):''):'<small>Нажми на сумму, чтобы открыть весь список.</small>')+'</div>';
}
function bid(){
 const early=v.step==='freeze';
 if(!v.can)return sec(art('Hero')+head(sub(),v.locked?'Цена запечатана':early?'До переговоров':'Ждём решения')+
 (v.locked?locked():'')+intel()+statement()+'<p>'+(v.locked?'Твоё решение принято. Другие игроки ещё выбирают.':early?'Сначала игроки с заморозкой зафиксируют решение.':'Твой выбор откроется после завершения предыдущих ставок.')+'</p>'+cards());
 return sec(head(sub(),early?'Заморозка':'Твоя ставка')+(early?'<p class="warn">Зафиксируй решение до переговоров.</p>':'')+
 statement()+dossier()+intel()+(v.rule?client(v.rule):'')+slider()+cards()+
 btn('clients','Кто может быть заказчиком?','link'),
 btn('confirm','Запечатать цену '+ico('lock'))+btn('pass','Отказаться от сделки','link'));
}
function breakdown(h,i){
 const r=h.rows[i];
 const change=(x,y)=>money(x)+(x!==y?' → '+money(y):'');
 return '<article>'+over(h.deal.category)+'<p>'+esc(h.deal.text)+'</p><b>'+names[h.kind]+'</b>'+
 '<p>'+rules[h.kind]+'</p><div>Основная · '+change(r.bid,r.market)+'</div>'+
 (r.bid!==null?'<p>Место по основной цене · '+r.place+'<br>Оценка · '+r.base+'</p>':'')+
 (r.alt!==null?'<div>Запасная · '+change(r.alt,r.reserve)+'</div><p>Оценка · '+r.extra+(r.used?' · зачтена':'')+'</p>':'')+
 (r.up>=0?'<p>'+ShowCards[16][0][r.up][0]+(r.gold?' · +1':'')+'</p>':'')+
 (r.down>=0?'<p>'+ShowCards[16][1][r.down][0]+(r.fee?' · −1':'')+'</p>':'')+
 '<b>Очки шоу · +'+r.score+'</b></article>';
}
function reveal(){
 const h=v.outcome;
 if(!part)return sec(art('Guest')+head(sub(),'Конверты открыты')+intel()+
 '<div class="ranking">'+list(h.rows,x=>'<div class="pair entry '+(x.i===v.self?'mine':'')+'">'+person(x.i)+'<div class="plan">'+money(x.bid)+
 (x.alt!=null?'<small>Резерв · '+money(x.alt)+'</small>':'')+'</div></div>')+'</div><p class="muted">Исходные предложения до применения карт</p>',
 btn('next','Узнать заказчика '+ico('arrow')));
 return sec(dossierReveal(h)+client(h.kind)+over('Порядок по основным ценам')+
 '<div class="ranking">'+list(h.order,i=>{
  const x=h.rows[i];
  return btn('row'+i,person(i)+'<div class="plan">'+money(x.market)+(x.used?'<small>Зачтено · '+money(x.reserve)+'</small>':'')+'</div><b>+'+x.score+'</b>'+ico('next'),'rank'+(i===v.self?' mine':''));
 })+'</div><small>Нажми на имя для разбора. Запасная цена может улучшить результат без изменения рынка.</small>'+
 btn('score','Как начисляются очки','outline')+btn('back',ico('back')+' К конвертам','link'),ready());
}
function dossierReveal(h){return '<div class="profile">'+img('priceGuest','avatar')+'<div>'+over('Заказчик раскрыт')+'<p>'+esc(h.hint)+'</p></div></div>'}
function slide(e){
 if(!v.can||e.target.type!=='range')return;
 draft[field]=Number(e.target.value);
 const val=draft[field],el=e.target;
 $('.amount').textContent=money(val);$('.which').textContent='Ступень '+(val+1)+' из 21';
 el.style.setProperty('--pct',val*5+'%');el.setAttribute('aria-valuetext',money(val));
 $('[data-a="less"]').disabled=!val;$('[data-a="more"]').disabled=val===20;
 if(v.double)root.querySelectorAll('.quote p')[field].textContent=(field?'Запасная':'Основная')+' · '+money(val);
}
function result(){
 const order=v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]);
 return sec(art('Cup')+head('У каждого своя цена',v.short?'Игра завершена':'Сделки закрыты')+
 (v.short?'<p>Осталось меньше троих. Сохраняем набранные очки.</p>':'')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div><div class="ranking">'+
 list(order,i=>btn('detail'+i,person(i)+'<small>'+v.past.map(h=>h.rows[i].score).join(' · ')+'</small><b>'+v.totals[i]+'</b>'+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>'+
 btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>'+pad(v.round)+' / 04</b>'+
 '<span>'+(v.training?'Тренировка':'Сделки')+'</span>'+'</div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('У каждого своя цена',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('size','Состав стола','outline'):'')+
 (isHost()&&!solo()?btn('force',v.step==='talk'?'Завершить переговоры':v.step==='prep'?'Открыть сделку':bidding()?'Закрыть текущие ставки':'Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+bar()+({prep,talk,freeze:bid,bid,reveal,result})[v.step]();
 $('section').scrollTop=y;
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');panel=$('dialog');root.addEventListener('click',click);root.addEventListener('input',slide);
 }
 v=x;q=round;send=post;pending=busy;music.scene(v.step,sound);
 const changed=v.phase!==old?.phase;
 if(changed){
  if(panel.open)panel.close();
  draft=[v.budget??10,null];field=0;part=0;music.cue(v.step);
 }

 const sig=JSON.stringify([v.phase,v.ready,v.pool,v.locked,v.can,v.observed,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 
}
function stop(){if(root){root.removeEventListener('click',click);root.removeEventListener('input',slide)}root=null;v=null;last='';music.stop()}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound'&&k!=='next'&&!bidding())music.cue(k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);return}
 if(k==='cash')return popup('Влияние','<p>Все суммы вымышлены. Влияние тратится только в магазине.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Расстояния считаются по ступеням шкалы. Равноценные ставки делят позицию. Одна ставка получает 3 очка, одинаковые ставки всех участников — по 2. Отказ даёт 0 и не влияет на рынок.</p>'+btn('clients','12 заказчиков','outline'));
 if(k==='cards')return popup('Модификаторы',effects());

 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Действие ведущего','<p>'+(bidding()?'Закрыть текущую группу? Неподтверждённые ставки этой группы станут отказами.':v.step==='talk'?'Перейти к тайному выбору для всех?':v.step==='prep'?'Открыть первую сделку?':'Продолжить за всех?')+'</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmForce'&&!pending()){panel.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='clients')return popup('12 заказчиков','<p>Каждый оценивает предложения по-своему. Сравнения идут по ступеням шкалы.</p>'+list(Object.keys(names),key=>'<article><b>'+names[key]+'</b><p>'+rules[key]+'</p></article>')+btn('close','Назад','outline'));
 if(k==='score')return popup('Очки за сделку','<p>Отказ приносит 0 и не влияет на рынок. Если предложение одно, оно получает 3. При равных предложениях все получают по 2.</p><p>Для остальных берём число более подходящих цен и половину числа равноценных, включая твою. Делим на число принятых ставок. До трети — 3 очка, от трети до двух третей включительно — 2, выше — 0.</p><p>Резерв сравнивается с тем же рынком. Золотой контракт повышает 2 до 3, а комиссия снимается последней.</p>');
 if(k==='next'||k==='back'){part=Number(k==='next');if(part)music.cue('reveal');return draw()}
 if(k.startsWith('row'))return popup(who(num),breakdown(v.outcome,num));
 if(k.startsWith('detail'))return popup(who(num),list(v.past,(h,i)=>over('Сделка '+(i+1))+breakdown(h,num))+'<b>Всего · '+v.totals[num]+' из 12</b>');
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[16][1][x.card][0]+(x.blocked?' · Защита':'')+'</p>')||'<p>Саботажей не было.</p>');
 if(!v.can||pending())return;
 if(k==='mainBid'||k==='clear'||k==='spare'){
  field=Number(k==='spare');
  if(k==='clear')draft[1]=null;
  if(field&&draft[1]===null)draft[1]=draft[0]===20?19:draft[0]+1;
  return draw(true);
 }
 if(k==='less'||k==='more'){
  draft[field]=Math.min(20,Math.max(0,draft[field]+(k==='less'?-1:1)));return draw(true);
 }
 if(k==='listPrices')return popup('Выбери цену','<div class="priceList">'+list(prices,(_,i)=>btn('tier'+i,money(i),i===draft[field]?'outline current':'outline'))+'</div>');
 if(k.startsWith('tier')){draft[field]=num;panel.close();return draw(true)}
 if(k==='confirm'||k==='pass'){
  const refuse=k==='pass';
  if(!refuse&&draft[0]===draft[1])return popup('Цены совпадают','<p>Выбери другую запасную цену или убери резерв.</p>'+btn('close','Назад'));
  return popup(refuse?'Отказаться?':'Запечатать цену?',(refuse?'<p>За эту сделку ты получишь 0 очков. Объяснять причину не нужно.</p>':'<h2>'+money(draft[0])+'</h2>'+
   (draft[1]!==null?'<p>Запасная · '+money(draft[1])+'</p>':'')+'<p>Это игровая сумма. После подтверждения изменить её нельзя.</p>')+btn(refuse?'decline':'commit','Подтвердить')+btn('close','Назад','link'));
 }
 if(k==='commit'||k==='decline'){
  panel.close();return send('bid',k==='commit'?{bid:draft[0],alt:draft[1]}:{bid:null});
 }
}
return {stop,tick};
})();
