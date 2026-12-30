'use strict';
window.EstateStage=(()=>{
const solo=()=>window.EstateSolo;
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
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.totals[v.self]:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done&&!v.short)),'meter')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o&&o.type>=0){
  const [name,desc]=ShowCards[18][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель уже купили саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[18][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('С третьей взятки')+parts.join('')+'<small>Финальная переоценка учитывает все шесть взяток.</small>'+'</div>':'';
}
const art=k=>'<div class="art">'+img('estate'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';

const waiting=()=>v.ready.includes(v.self);
function init(r){
 r.innerHTML='<style>'+window.EstateStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('main').style.setProperty('--suits','url("'+window.CrisisImages.estateSuits+'")');
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.estateHero+'")';
}

let panel,part=0;
const suits=['Недвижимость','Бизнес','Роскошь','Личные дела'];
const suit=c=>suits.indexOf(c.suit);
const jewel=c=>'<i aria-hidden="true" class="jewel s'+suit(c)+'"></i>';
const signed=n=>n>0?'+'+n:n<0?'−'+(-n):'0';
const price=n=>'<strong class="cost '+(n>0?'plus':n<0?'minus':'')+'">'+signed(n)+'</strong>';
const guide=()=>'<div class="rules">'+list([
 ['Первый задаёт масть','У каждого по шесть карт. Выложи одну той же масти, что и первая на столе. Если такой нет, играй любую.'],
 ['Сильнейший забирает всё','Сравниваем силу только в первой масти. Победитель забирает все карты со стола, даже долги, и ходит первым.'],
 ['Следи за стоимостью','Зелёный плюс приносит прибыль, красный минус — долг. После шести взяток стоимость наследства превращается в очки шоу.']
],([name,text],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+name+'</strong><p>'+text+'</p></div></div>')+'</div>';
function ready(){
 const hold=waiting()||!v.pool.includes(v.self);
 const label=hold?'Готовы '+v.ready.length+' из '+v.pool.length:v.step==='rules'?'Получить карты':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===6?'Подвести итоги':'Следующая взятка';
 return btn('ready',label+(hold?'':' '+ico('arrow')),'cta',hold);
}
function rules(){
 if(!part)return sec(art('Hero')+head('Кабинет нотариуса','Грязное наследство')+line+
 '<p class="lead">Миллиардер оставил вам особняки, бизнес и коллекцию роскоши. А ещё судебные иски и счета, которые он не открывал десять лет.</p>'+
 '<p class="lead">Нотариус уже разложил бумаги. Осталось выяснить, кому достанутся миллионы, а кому — их обслуживание.</p>',btn('next','Вскрыть завещание '+ico('arrow')));
 return sec(head('Раздел имущества','Как играть')+guide()+
 '<div class="samples">'+list(suits,s=>'<div>'+jewel({suit:s})+'<small>'+s+'</small></div>')+'</div>'+
 (effects()?'<small>Модификаторы действуют с третьей взятки.</small>':'<small>Шесть взяток без таймера</small>'),ready()+btn('prev',ico('back')+' Назад','link'));
}
function bar(){
 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>'+(v.step==='rules'?'Нотариус':'Взятка '+pad(v.round)+' / 06')+'</b>'+
 (v.step==='rules'&&effects()?btn('cards','Модификаторы','plain'):btn('assets','Имущество','plain'))+'</div>';
}
const active=()=>v.step==='turn'||v.step==='refusal';
const pastCards=i=>v.past.flatMap(h=>h.plays.filter(x=>x.owner===i).map(x=>x.card));
function ledger(){
 return '<div class="ranking">'+list(v.players,(p,i)=>btn('ledger'+i,person(i)+'<small>'+pastCards(i).length+' шт.</small>'+price(p.value)+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>';
}
function paper(c){
 return '<article class="paper">'+jewel(c)+over(esc(c.suit))+'<h2>'+esc(c.title)+'</h2><p>'+esc(c.description)+'</p><div class="pair"><b>Сила '+c.strength+'</b><b>Стоимость '+price(c.value)+'</b></div></article>';
}
function handCard(c,j){
 const block=c.id===v.block,special=v.special?.includes(c.id);
 const locked=v.allowed&&!v.allowed.includes(c.id)&&!special;
 return btn('pick'+j,'<span class="corners"><b>'+c.strength+'</b>'+price(c.value)+'</span>'+jewel(c)+'<span class="suit">'+(block?'Арест':special?'Завещание':esc(c.suit))+'</span>',
 'playing tint'+suit(c)+(locked?' locked':'')+(block?' seized':'')+(special?' magic':''));
}
function pile(plays,compact=false){
 const first=plays[0]?.card.suit;
 const best=Math.max(...plays.filter(x=>x.card.suit===first).map(x=>x.card.strength));
 return '<div class="pile '+(compact?'compact':'')+'">'+list(plays,(x,j)=>{
  const c=x.card,high=c.suit===first&&c.strength===best;
  return btn((compact?'on':'shown')+j,jewel(c)+'<span>'+who(x.i)+'</span><b>'+c.strength+'</b>'+price(c.value),'laid'+(high?' high':''));
 })+'</div>';
}
function turn(){
 const top=v.table[0]?.card;
 const hint=v.can?(v.block?'Арестованная карта недоступна':v.special.length?'Можно применить «Тайное завещание»':top?v.hand.some(c=>c.suit===top.suit)?'Ходи в масть':'Нет масти — можно сбросить любую':'Задай масть любой картой'):'Можешь изучить свои карты';
 return sec('<div class="whoTurn">'+(v.can?'Твой ход':'Ходит '+who(v.actor))+'</div>'+
 '<div class="felt">'+(top?'<div class="pair">'+over('Масть · '+esc(top.suit))+'<b>На столе '+price(v.table.reduce((n,x)=>n+x.card.value,0))+'</b></div>'+pile(v.table,true):
 '<div class="vacant">'+line+'<b>Стол свободен</b><p>Первая карта задаст масть</p></div>')+'</div>'+
 '<div class="pair">'+over('Твои карты')+'<small>Сила слева · цена справа</small></div>'+
 '<div class="hand">'+list(v.hand,handCard)+'</div><p class="hint">'+hint+'</p>'+
 '<div class="footnote">'+btn('assets','Твой баланс '+price(v.players[v.self].value),'plain')+
 (effects()?btn('cards','Модификаторы','plain'):btn('help','Как играть','plain'))+'</div>');
}
function refusal(){
 const h=v.out;
 return sec(head('Право отказа',v.can?'Забрать долги?':'Решение победителя')+
 '<div class="sum">На столе '+price(h.total)+'</div>'+pile(v.table,true)+
 '<p class="lead">'+(v.can?'Передай всю взятку второму по силе игроку или сохрани право на потом. Следующий ход всё равно твой.':'Решает '+who(h.winner)+'. Следующий ход останется за победителем.')+'</p>'+
 '<div class="pair">'+over('Второе место')+person(h.second)+'</div>',v.can?btn('pass','Передать взятку')+btn('keep','Забрать себе','outline'):'<p>Ждём решения</p>');
}
function record(h){
 return '<div class="count"><span>Стоимость взятки</span>'+price(h.total)+'</div>'+pile(h.plays)+
 (h.refuse?'<p>Отказ от взятки. Получатель — '+who(h.receiver)+'. Первый ход остаётся за '+who(h.winner)+'.</p>':'')+
 list(h.transfers,x=>'<article><b>Обязательство · '+who(x.i)+'</b><p>'+esc(x.card.title)+' '+price(x.card.value)+'</p></article>');
}
function reveal(){
 const h=v.past.at(-1);
 return sec(head('Сильнейшая карта · '+esc(h.plays[0].card.suit),h.winner===v.self?'Ты выиграл взятку':'Победа · '+who(h.winner))+
 record(h)+'<small>Нажми на карту для подробностей.</small>'+
 btn('assets','Твоё имущество '+price(v.players[v.self].value),'outline'),ready());
}
function result(){
 if(v.short)return sec(art('End')+head('Меньше трёх игроков','Раздел отменён'),ready());
 const order=v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]||v.rows[b].value-v.rows[a].value);
 return sec(art('End')+head('Грязное наследство','Наследство разделено')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div>'+
 '<div class="ranking">'+list(order,i=>btn('detail'+i,person(i)+price(v.rows[i].value)+'<b>+'+v.totals[i]+'</b>'+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>'+
 '<small>Нажми на имя, чтобы проверить расчёт.</small>'+btn('awards','Титулы наследников','outline')+btn('attacks','Кто купил саботаж','link'),ready());
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Грязное наследство',btn('help','Как играть','outline')+btn('scale','Шкала очков','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('size','Состав стола','outline'):'')+
 (isHost()&&!solo()?(active()?v.can?'':btn('auto','Автоход за игрока','outline'):btn('force','Продолжить за всех','outline')):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+bar()+({rules,turn,refusal,reveal,result})[v.step]();
 $('section').scrollTop=y;
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');panel=$('dialog');root.addEventListener('click',click);
  panel.style.setProperty('--suits','url("'+window.CrisisImages.estateSuits+'")');
 }
 v=x;q=round;send=post;pending=busy;
 const changed=v.phase!==old?.phase;
 if(changed){if(panel.open)panel.close();part=0}
 const sig=JSON.stringify([v.phase,v.ready,v.pool]);
 if(last!==sig){last=sig;draw(!changed)}
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last=''}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='cash')return popup('Влияние','<p>Влияние можно потратить в магазине перед испытанием.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Если первая карта — «Бизнес» с силой 7, то «Бизнес» с силой 8 её побьёт. «Роскошь» с силой 15 не побьёт. Козырей нет.</p><p>Нажми на карту, чтобы прочитать её историю и подтвердить ход. Золотой контур на столе отмечает сильнейшую карту ведущей масти.</p>'+btn('scale','Шкала очков','outline'));
 if(k==='scale')return popup('Шкала очков','<p>При нулевой стоимости получишь 6 очков. Каждые начатые 3 единицы прибыли добавляют 1 очко, долга — снимают 1. Без единого ручного хода — 0.</p>'+list(['−16 и ниже','−15…−13','−12…−10','−9…−7','−6…−4','−3…−1','0','+1…+3','+4…+6','+7…+9','+10…+12','+13…+15','+16 и выше'],(label,i)=>'<div class="pair"><b>'+label+'</b><span>'+crest+' '+i+'</span></div>'));
 if(k==='cards')return popup('Модификаторы',effects()+(v.used?'<p>Твоё разовое право уже использовано.</p>':''));
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Действие ведущего','<p>Перейти дальше за всех участников?</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='auto')return popup('Автоход · '+who(v.actor),'<p>'+(v.step==='turn'?'Сыграть случайную разрешённую карту? Ход не засчитается как ручной.':'Оставить взятку победителю без расхода его права отказа?')+'</p>'+btn('confirmAuto','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmAuto'&&!pending()){panel.close();return send('auto',{actor:v.actor,confirm:true})}
 if(k==='confirmForce'&&!pending()){panel.close();return send('force',{confirm:true})}
 if(k==='next'||k==='prev'){part=Number(k==='next');return draw()}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='assets')return popup('Имущество',ledger()+'<p>Стоимость полученных карт до финальной переоценки.</p>'+list(v.past,(_,j)=>btn('round'+j,'Взятка '+(j+1)+' · '+who(v.past[j].receiver),'outline')));
 if(k.startsWith('round')){
  const h=v.past[num];
  return popup('Взятка '+(num+1),record(h).replaceAll('data-a="shown','data-a="log'+num+'item')+btn('assets','Назад','link'));
 }
 if(k.startsWith('ledger')||k.startsWith('detail')){
  const h=v.rows?.[num];
  return popup(who(num),(h?'<article><div class="pair"><b>Карты</b>'+price(h.raw)+'</div>'+list(h.changes,x=>'<div class="pair"><span>'+x.name+'</span>'+price(x.delta)+'</div>')+'<div class="pair"><b>Итого</b>'+price(h.value)+'</div><b>Очки шоу · +'+h.score+'</b>'+(h.moves?'':'<p>Все ходы автоматические</p>')+'</article>':'')+
   (pastCards(num).map(paper).join('')||'<p>Нет имущества.</p>')+btn('assets','К имуществу','link'));
 }
 if(k==='awards')return popup('Титулы наследников',list(v.rows,(r,i)=>r.titles.length?'<article>'+person(i)+list(r.titles,t=>'<b>✦ '+t+'</b>')+'</article>':'')||'<p>В этот раз без титулов.</p>');
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[18][1][x.card][0]+(x.blocked?' · Защита':'')+'</p>')||'<p>Саботажей не было.</p>');
 if(/^on|^shown|^log/.test(k)){
  const r=k.startsWith('log')?Number(k[3]):v.past.length-1;
  const x=k.startsWith('on')?v.table[num]:v.past[r].plays[num];
  return popup(who(x.i),paper(x.card)+(x.manual?'':'<p>Автоматический ход</p>')+(x.waiver?'<p>Тайное завещание</p>':'')+(x.owner!=null?'<p>Получатель · '+who(x.owner)+'</p>':'')+(k.startsWith('log')?btn('round'+r,'Назад','link'):''));
 }
 if(k.startsWith('pick')){
  const c=v.hand[num],special=v.special?.includes(c.id),ok=v.allowed?.includes(c.id)||special;
  const hint=special?'Играешь вне масти. Право сгорит, и эта карта не выиграет взятку.':v.block===c.id?'Карта под арестом.':!v.can?'Дождись своего хода.':!ok?'У тебя есть карта ведущей масти.':'';
  return popup('Твой выбор',paper(c)+(hint?'<p>'+hint+'</p>':'')+(ok?btn('play'+num,special?'Использовать завещание':'Сыграть карту'):'')+btn('close',ico('back')+' Назад','link'));
 }
 if(k.startsWith('play')&&v.can&&!pending()){
  panel.close();const card=v.hand[num].id;return send('card',{card,waiver:v.special.includes(card)});
 }
 if(k==='pass'||k==='keep')return popup('Твоё решение','<p>'+(k==='pass'?'Передать взятку игроку '+who(v.out.second)+'? Право отказа будет использовано.':'Оставить всю взятку себе?')+'</p>'+btn(k==='pass'?'decline':'accept','Подтвердить')+btn('close','Назад','link'));
 if((k==='decline'||k==='accept')&&!pending()){panel.close();return send('decide',{refuse:k==='decline'})}
}
return {stop,tick};
})();
