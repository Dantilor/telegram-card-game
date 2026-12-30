'use strict';
window.AlarmStage=(()=>{
const music=window.AlarmAudio,solo=()=>window.AlarmSolo;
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
  const [name,desc]=ShowCards[17][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель уже купили саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[17][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй заход')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('alarm'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';

const waiting=()=>v.ready.includes(v.self);
function init(r){
 r.innerHTML='<style>'+window.AlarmStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.alarmHero+'")';
}

let panel,draft=null;
const command=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
const guide=()=>'<div class="rules">'+list([
 ['Оцени масштаб','На каждой карте есть индекс от 1 до 100. Чем он выше, тем хуже ситуация.'],
 ['Оставь место','На 1-м месте самый большой индекс, на 5-м — самый маленький. Карты выходят по одной. Оставляй места для следующих.'],
 ['Попади в порядок','За каждое точное место получишь 1 очко. Максимум за заход — 4. Автоматический ход очков не даёт.']
],([name,text],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+name+'</strong><p>'+text+'</p></div></div>')+'</div>';
function ready(){
 const hold=waiting()||!v.pool.includes(v.self);
 const label=hold?'Готовы '+v.ready.length+' из '+v.pool.length:v.step==='prep'?'Я готов':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===3?'К итогам':'Следующий заход';
 return btn('ready',label+(hold?'':' '+ico('arrow')),'cta',hold);
}
function prep(){
 return sec(art('Hero')+head('Индекс катастрофы','Хуже уже не будет')+guide()+
 (effects()?btn('cards','Модификаторы второго захода','link'):'')+'<small>Три захода. Не подсказывай индексы вслух.</small>',ready());
}
function bar(){

 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>Заход '+pad(v.round)+' / 03</b>'+
 ('<span>'+(v.training?'Тренировка':'Шкала бедствий')+'</span>')+'</div>';
}
const tag=(t,c='')=>'<span class="tag '+c+'">'+t+'</span>';
function place(){
 const n=v.card.index;
 const card='<article class="card"><div class="pair">'+over('Ситуация '+pad(v.stage+1)+' / 05')+tag(esc(v.card.category))+'</div>'+
 '<div class="incident"><div class="index '+(typeof n==='string'?'blur':'')+'"><strong>'+n+'</strong>ИНДЕКС</div><b>'+esc(v.card.text)+'</b></div></article>';
 let hint=v.preview?'Спойлер · дальше индекс '+v.preview:v.anchor?'Ориентир · место '+v.anchor:
 v.block!=null?'Место '+(v.block+1)+' закрыто до третьей карты':typeof n==='string'?'Точный индекс откроется после хода':'Худшая ситуация — на первом месте';
 const board='<div class="track">'+list(v.board,(x,j)=>{
  const blocked=v.block===j,on=draft===j&&!x;
  const body=x?'<strong>'+x.index+'</strong><span>'+esc(x.text)+'</span>'+(x.manual?'':tag('Авто')):blocked?ico('lock')+'Закрыто':on?'<strong>'+n+'</strong>Сюда':ico('plus')+'Свободно';
  return btn((x?'past':'slot')+j,'<i>'+pad(j+1)+'</i>'+body,'slot '+(x?'filled':blocked?'blocked':on?'chosen':'empty'),!x&&(!v.can||blocked));
 })+'</div>';
 const chosen=v.board.find(c=>c&&c.text===v.card.text);
 return sec(card+over(hint)+board+'<div class="scale"><span>01 · Катастрофа</span><span>05 · Мелочь</span></div>',
 v.can?btn('commit',draft===null?'Выбери место':'Занять место '+(draft+1)+' '+ico('lock'),'cta',draft===null):
 '<div class="waiting">'+(chosen&&!chosen.manual?'Автоход · без очка':'Место занято')+' · Ждём остальных</div>');
}
glyph.plus='M5 12h14M12 5v14';
function swap(){
 const pairs=v.board.flatMap((x,i)=>x&&v.board[i+1]?[i]:[]);
 const active=v.can;
 return sec(head('До пятой карты','Перестановка')+
 '<p>'+(active?'Поменяй местами две соседние карты или оставь всё как есть.':'Владельцы карты могут поменять местами две соседние ситуации.')+'</p>'+
 '<div class="strip">'+list(v.board,(x,j)=>'<div class="'+(draft!=null&&(draft===j||draft+1===j)?'lit':'')+'">'+pad(j+1)+'<b>'+(x?x.index:'—')+'</b></div>')+'</div>'+
 (active?list(pairs,j=>btn('swap'+j,'Места '+(j+1)+' и '+(j+2)+'　 '+v.board[j].index+' ⇄ '+v.board[j+1].index,'outline'+(draft===j?' lit':''))):''),
 active?btn('commit','Поменять местами','cta',draft===null)+btn('skip','Оставить как есть','link'):'<p>Пятая карта пока скрыта</p>');
}
function summary(h){
 const r=h.own;
 if(!r.board.length)return '<p>Ты не участвовал в этом заходе.</p>';
 return '<div class="count">'+over('Очки за заход')+'<b>+'+r.score+' / 4</b></div>'+
 '<div class="compare"><div class="labels"><b>Место</b><b>Верно</b><b>У тебя</b><b>Итог</b></div>'+
 list(h.sorted,(c,j)=>btn('inspect'+j,'<span>'+pad(j+1)+'</span><b>'+c.index+'</b><b>'+r.board[j].index+'</b><strong>'+
 (!r.board[j].manual?'Авто':r.hits[j]?'+1':'—')+'</strong>','labels '+(!r.board[j].manual?'auto':r.hits[j]?'hit':'miss')))+'</div>'+
 '<small>Нажми на строку, чтобы сравнить ситуации.</small>'+
 (r.base===4?'<p>За заход можно получить до 4 очков.</p>':'')+
 (r.insurance?'<p>Страховка от катастрофы · +1</p>':'')+
 (r.fee?'<p>Цена ошибки · −1</p>':'')+
 (r.board.some(x=>!x.manual)?'<p>Автоматические ходы не дают очков.</p>':'');
}
function reveal(){
 return sec(head('Разбор · '+pad(v.round)+' / 03','Как всё вышло')+summary(v.outcome)+btn('scores','Очки за столом','outline'),ready());
}
function result(){
 const order=v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]);
 return sec(art('Cup')+head('Хуже уже не будет',v.short?'Игра завершена':'Сигнал отбоя')+
 (v.short?'<p>Осталось меньше троих. Сохраняем набранные очки.</p>':'')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div><div class="ranking">'+
 list(order,i=>'<div class="rank '+(i===v.self?'mine':'')+'">'+person(i)+'<small>'+v.past.map(h=>h.scores[i]).join(' · ')+'</small><b>'+v.totals[i]+'</b></div>')+'</div>'+
 (v.past.length?btn('review','Мои раскладки','outline'):'')+btn('attacks','Кто купил саботаж','link'),ready());
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Хуже уже не будет',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('size','Состав стола','outline'):'')+
 (isHost()&&!solo()?btn('force','Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+bar()+({prep,place,swap,reveal,result})[v.step]();
 $('section').scrollTop=y;
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');panel=$('dialog');root.addEventListener('click',click);
 }
 v=x;q=round;send=post;pending=busy;music.scene(v.step,sound);
 const changed=v.phase!==old?.phase;
 if(changed){
  if(panel.open)panel.close();
  draft=null;music.cue(v.step);
 }
 const sig=JSON.stringify([v.phase,v.ready,v.pool,v.done,v.can,sound]);
 if(last!==sig){last=sig;draw(!changed)}
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
const describe=c=>'<article><b>Индекс '+c.index+'</b><p>'+esc(c.text)+'</p></article>';
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k==='commit'?'seal':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);return}
 if(k==='cash')return popup('Влияние','<p>Влияние тратится в магазине перед испытанием.</p>');
 if(k==='points'||k==='scores')return popup(k==='scores'?'Очки за заход':'Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (k==='scores'?v.outcome.scores[i]:p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Пример. Если вышли 42, 18, 83, 55 и 9, верный порядок — 83, 55, 42, 18, 9. У мест нет фиксированных диапазонов. Индексы условны.</p><p>Чтобы изменить выбор до подтверждения, нажми на другое свободное место. Последнюю карту тоже нужно подтвердить.</p>');
 if(k==='cards')return popup('Модификаторы',effects());
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Действие ведущего','<p>'+(v.step==='place'?'Завершить ход? Кто ещё не подтвердил место, получит случайное без очка.':v.step==='swap'?'Пропустить оставшиеся перестановки?':'Перейти дальше за всех участников?')+'</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmForce'&&!pending()){panel.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='review')return popup('Мои раскладки',list(v.past,(h,i)=>'<article><b>Заход '+(i+1)+' · +'+h.own.score+'</b><p>Верно　'+h.sorted.map(c=>c.index).join(' · ')+'</p><p>У тебя　'+h.own.board.map(c=>c.index+(c.manual?'':'*')).join(' · ')+'</p></article>')+'<p>* Автоматический ход</p>');
 if(k.startsWith('inspect')){
  const h=v.outcome,c=h.sorted[num],mine=h.own.board[num];
  return popup('Место '+(num+1),over('Верно')+describe(c)+(mine.index!==c.index?over('У тебя')+describe(h.sorted.find(x=>x.index===mine.index)):'')+'<p>'+(!mine.manual?'Автоматический ход · 0 очков':h.own.hits[num]?'Точное попадание':'Другая позиция')+'</p>');
 }
 if(k.startsWith('past'))return popup('Место '+(num+1),describe(v.board[num]));
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[17][1][x.card][0]+(x.blocked?' · Защита':'')+'</p>')||'<p>Саботажей не было.</p>');
 if(!v.can||pending())return;
 if(k.startsWith('slot')||k.startsWith('swap')){draft=num;return draw(true)}
 if(k==='commit'||k==='skip'){
  if(k==='commit'&&draft===null)return;
  const move=v.step==='place'?{pos:draft}:{pair:k==='skip'?null:[draft,draft+1]};
  return send(v.step,{...move,round_id:v.round_id,stage:v.stage,mode:v.mode,command_id:command()});
 }
}
return {stop,tick};
})();
