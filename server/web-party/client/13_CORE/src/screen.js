'use strict';
window.CoreStage=(()=>{
const music=window.CoreAudio,solo=()=>window.CoreSolo,now=()=>solo()?.now()??Date.now()+offset;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,pop,v,q,send,pending,last='',refreshAt=0,previous=-1;
const glyph={
 mic:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7z',check:'m4 12 5 5 11-11',close:'m5 5 14 14m-14 0L19 5',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
 menu:'M4 6h16M4 12h16M4 18h16',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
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
const pic=i=>'<div class="art">'+img('orbit'+i)+'</div>';
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
const left=t=>Math.max(0,Math.ceil((t-now())/1000));
function init(r){
 r.innerHTML='<style>'+window.CoreStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.orbit1+'")';
}

function header(){
 const me=v.players[v.self],done=v.step==='results';
 return '<header>'+btn('list',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.result.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
const deadline=()=>v.step==='choose'&&!v.locked?v.deadline:v.until;
function timer(){
 if(v.until==null)return '';
 const label=({rules:'Инструктаж',inspect:'Осмотр',choose:'Ход '+v.turn+' из 6',move:'Импульс',tally:'Результат',results:'Итоги'})[v.step];
 return '<div class="timer">'+btn('rules',ico('info')+(v.step==='rules'||v.step==='results'?'Правила':'0'+v.round+' / 03'),'plain')+'<b>'+label+'</b><time></time><i></i></div>';
}
function ready(){
 const done=v.ready.includes(v.self);
 const label=({rules:'Я готов',inspect:'Начать ходы',tally:v.round===3?'К итогам':'Следующая арена',results:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',done);
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o.type>=0){
  const [name,desc]=ShowCards[7][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок выбрал эту цель раньше.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[7][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй раунд')+parts.join('')+'</div>':'';
}
function guide(){
 return '<div class="rules">'+list([
 ['Найди золотую базу','Она твоя. Приведи на неё светящееся ядро.'],
 ['Выбери стрелку','Все толкают ядро одновременно. Стрелки в одну сторону усиливают друг друга, встречные мешают.'],
 ['Заработай до 12 очков','Всего 3 раунда по 6 ходов. Если ядро хотя бы раз остановится на твоей базе, ты получишь 4 очка за раунд, даже если соперники потом его сдвинут. Если захватить ядро не удалось, очки распределяются по расстоянию до него в конце раунда.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
function rates(){
 return '<article><b>Очки за раунд</b><p>Захват даёт 4 очка, даже если ядро потом уйдёт. Без захвата ближайшая база даёт 3, вторая — 2, остальные — 1. При одинаковом расстоянии делите место. Если все равноудалены, без захвата получишь 1.</p><p>Для награды нужен хотя бы один импульс за раунд. Сигнал, который погасил саботаж, тоже учитывается.</p><b>Движение ядра</b><p>По каждой оси ядро сдвигается на одну клетку. Если диагональ закрыта, побеждает сильнейшая доступная ось. При полном гашении случайно срабатывает один из импульсов с учётом его силы. Без сигналов ядро остаётся на месте.</p></article>';
}
function rules(){return sec(pic(0)+head('Орбитальная арена','Перехват управления')+guide()+(effects()?btn('effects',ico('bolt')+'Мои модификаторы','outline'):'')+btn('more','Движение и очки','link'),ready())}
const words=['Вверх','Вправо вверх','Вправо','Вправо вниз','Вниз','Влево вниз','Влево','Влево вверх'];
const arrow=d=>'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" style="transform:rotate('+d*45+'deg)" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V3M4 11l8-8 8 8"/></svg>';
const badge=(cls,inner='')=>'<i class="symbol '+cls+'">'+inner+'</i>';
const station=(cls,label)=>'<i class="dock '+cls+'"><b>'+label+'</b></i>';
const orb='<i class="orb"></i>';
function legend(){
 return '<div class="legend">'+list([
  [orb,'Ядро','Его двигают все игроки.'],
  [station('home',v.mine&&v.map?homeNum():'★'),'Твоя база','Останови здесь ядро хотя бы раз.'],
  [station('',v.mine&&v.map&&homeNum()===2?'1':'2'),'Чужая база','Владелец пока скрыт.'],
  [badge('gate A','A'),'Портал','Переносит к той же букве.'],
  [badge('jet',arrow(2)),'Ускоритель','Сдвигает ещё на клетку.'],
  [badge('wall'),'Барьер','Сквозь него пройти нельзя.']
 ],([symbol,label,body])=>'<div><div class="sample">'+symbol+'</div><div><strong>'+label+'</strong><p>'+body+'</p></div></div>')+'</div>';
}
function board(){
 const {n,bases,portal,boost,cells,walls}=v.map,m=v.motion;
 const x=k=>(k%n)*100/n,y=k=>Math.floor(k/n)*100/n;
 const style=k=>'left:'+x(k)+'%;top:'+y(k)+'%;';
 const offset=(k,ref,hor)=>((hor?x(k)-x(ref):y(k)-y(ref))*n)+'%';
 const fast=solo()?.speed()===10;
 const path=m?'--fx:'+offset(m.from,m.to,true)+';--fy:'+offset(m.from,m.to,false)+';--vx:'+offset(m.via,m.to,true)+';--vy:'+offset(m.via,m.to,false)+';--lag:-'+Math.max(0,now()-v.start)/(fast?10:1)+'ms;--duration:'+(fast?200:1630)+'ms;':'';
 const nodes=Array.from({length:n*n},(_,k)=>{
  if(walls.includes(k))return '<div class="cell barrier">'+badge('wall')+'</div>';
  if(!cells.includes(k))return '<div></div>';
  const i=bases.indexOf(k),mine=k===v.mine.base,known=k===v.intel?.base;
  const item=i>=0?station(mine?'home':known?'spy':'',i+1):
   portal[k]?badge('gate '+portal[k].label,portal[k].label):
   boost[k]?badge('jet',arrow(boost[k].dir)):'';
  const cls=(mine?' my':'')+(known?' known':'')+(m&&k===m.via?' trace':'')+(k===v.pos?' here':'');
  return '<div class="cell'+cls+'">'+item+'</div>';
 }).join('');
 const effect=m?.effect||'normal';
 return '<div class="arena" style="--n:'+n+'"><div class="grid">'+nodes+
 '<div class="core '+effect+'" style="'+style(v.pos)+path+'">'+orb+'</div></div></div>';
}
const homeNum=()=>v.map.bases.indexOf(v.mine.base)+1;
function status(){
 const me=v.mine;
 return '<div class="metrics">'+list([['База','№ '+homeNum()],['До базы',me.dist],['Место',me.rank],[me.captured?'Захват':'Сейчас','+'+me.gain]],([k,val])=>'<div><span>'+k+'</span><b>'+val+'</b></div>')+'</div>';
}
function message(){
 if(v.step==='tally')return v.mine.captured?'Захват · +4':v.mine.active?'До базы · '+v.mine.dist:'Не было импульсов';
 if(v.step==='move'){
  const m=v.motion;
  const action=m.dir===null?'Нет сигнала':m.effect==='portal'?'Портал '+v.map.portal[m.via].label:m.effect==='boost'?'Ускорение':m.draw?'Равенство сил':'Общий импульс';
  return '<div class="verdict">'+(m.dir===null?'':arrow(m.dir))+action+'</div><span>'+(v.notice||(v.mine.captured?'Захват сохранён · +4':'До базы · '+v.mine.dist))+'</span>';
 }
 if(v.step==='inspect')return 'Твоя база № '+homeNum()+' отмечена золотом';
 if(v.signal)return 'Сигнал · '+who(v.signal.i)+' · '+(words[v.signal.dir]||'нет импульса');
 if(v.early)return v.locked?'Сигнал раскрыт':'Открытый сигнал · на выбор 5 секунд';
 if(v.block)return 'Блокировка · доступна одна ось';
 if(v.locked)return 'Импульс принят · '+words[v.dir];
 if(v.boost===1&&!v.used)return 'Диагональ доступна один раз';
 if(v.boost===3&&!v.used)return 'При равенстве сработает приоритет';
 return v.dir===null?'Задай импульс':words[v.dir]+(v.double?' · двойная сила':'')+' · можно изменить';
}
function controls(){
 const pad=dirs=>'<div class="pad">'+list(dirs,d=>btn('dir'+d,arrow(d)+'<span class="sr">'+words[d]+'</span>','key'+(v.dir===d?' on':''),v.locked||!v.dirs.includes(d)))+'</div>';
 const dbl=v.boost===0&&!v.used;
 return '<div class="steer">'+(v.dirs.some(d=>d%2)?pad([7,1,5,3]):'')+pad([6,0,4,2])+
 '<div class="actions">'+(dbl?btn('double','×2','outline'+(v.double?' on':''),v.locked):'')+
 btn('lock',v.locked?ico('check')+'Зафиксировано':ico('lock')+'Зафиксировать','cta',v.locked||v.dir===null)+'</div></div>';
}
function field(){
 const intel=v.intel?' · № '+(v.map.bases.indexOf(v.intel.base)+1)+' — '+who(v.intel.i):'';
 const hint=v.step==='inspect'?'':btn('legend',ico('info')+'Обозначения','mobileLegend link');
 const inspect=v.step==='inspect';
 const info=inspect?'<p class="brief">Запомни номер своей базы. Портал и ускоритель срабатывают только один раз за ход.</p>':'';
 const leftPane='<div class="field">'+status()+board()+hint+'</div>';
 const rightPane='<aside>'+over('Обозначения')+legend()+'</aside>';
 const msg='<div class="signal'+(v.signal?' signalOn':'')+'">'+message()+intel+'</div>';
 if(inspect)return '<section class="live">'+leftPane+'<div class="panel">'+msg+rightPane+info+'</div></section><footer>'+ready()+'</footer>';
 return '<section class="live'+(v.boost===1&&!v.used?' diag':'')+'">'+leftPane+'<div class="panel">'+rightPane+info+msg+(v.step==='choose'?controls():'')+'</div></section>';
}
function ranking(rows,total=false){
 return '<div class="pairs">'+list(rows,row=>'<div class="pairRow '+(row.i===v.self?'yes':'')+'">'+mask(row.i)+'<span>'+who(row.i)+
 (total?'':'<small>База № '+(v.map.bases.indexOf(row.base)+1)+' · '+(row.captured?'Захват':!row.active?'Нет сигнала':'Дистанция '+row.dist)+'</small>')+
 '</span>'+(total?list(v.rounds,r=>'<small>'+r.rows[row.i].gain+'</small>'):'')+crest+'<b>+'+row.gain+'</b></div>')+'</div>';
}
function tally(){
 return sec(head('Раунд 0'+v.round+' / 03',message())+ranking(v.rows.slice().sort((a,b)=>b.gain-a.gain))+btn('arena','Финальная позиция '+ico('eye'),'outline'),ready());
}
function results(){
 const mine=v.result.find(x=>x.i===v.self);
 return sec(pic(2)+head('Перехват управления','Итоги')+'<div class="reward">'+crest+' +'+mine.gain+'</div>'+
 over('Три раунда и общий счёт')+ranking(v.result,true)+
 (v.attacks.length?btn('authors','Кто устроил саботаж?','outline'):'')+'<p>+1 к влиянию до лимита 8</p>',ready());
}
function popup(t,s){
 pop.innerHTML='<div class="toolbar"><h2>'+t+'</h2>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!pop.open)pop.showModal();
 pop.scrollTop=0;
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function draw(keep=false){
 const old=$('section'),y=keep&&old?old.scrollTop:0;
 frame.className='is-'+v.step+(['choose','inspect','move'].includes(v.step)?' game':'');
 frame.innerHTML=header()+timer()+({rules,inspect:field,choose:field,move:field,tally,results})[v.step]();
 $('section').scrollTop=y;
 updateTime();
}
function updateTime(){
 if(v.until==null)return;
 const t=deadline(),remaining=left(t),el=$('time');
 if(el){
  const label=pad(Math.floor(remaining/60))+':'+pad(remaining%60);
  if(label!==el.textContent)el.textContent=label;
  const bar=$('.timer i');
  if(bar)bar.style.width=Math.max(0,Math.min(100,(t-now())*100/(t-v.start)))+'%';
  $('.timer').classList.toggle('urgent',remaining<=3);
  if(remaining&&previous!==remaining&&remaining<=3&&v.step==='choose')music.cue('tick');
  previous=remaining;
 }
 if((!remaining||v.readAt&&!v.signal&&now()>=v.readAt)&&!pending()&&Date.now()>refreshAt){
  refreshAt=Date.now()+250;
  sync();
 }
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');pop=$('dialog');root.addEventListener('click',click);
 }
 v=x;q=round;send=post;pending=busy;
 const changed=v.phase!==old?.phase;
 music.scene(v.step,sound);
 if(changed){
  if(pop.open)pop.close();previous=-1;
  if(v.step==='move')music.flight(v.motion.effect,v.mine.captured&&!old?.mine?.captured,solo()?.speed()===10);
  else music.cue(v.step);
 }
 const sig=[v.phase,v.ready.join(','),v.locked,v.dir,v.double,v.signal?.i].join('|');
 if(sig!==last){
  last=sig;draw(!changed);
 }else updateTime();
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k.startsWith('dir')?'pulse':k==='lock'?'confirm':'tap');
 if(k==='close')return pop.close();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='list')return popup('Раунд '+q.position,btn('rules','Правила и карты','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('tableSize','Состав стола','outline'):'')+
 (isHost()&&v.until==null&&!solo()?btn('force','Продолжить за всех','outline'):'')+btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
 if(k==='rules')return popup('Перехват управления',guide()+legend()+rates()+effects());
 if(k==='effects')return popup('Модификаторы',effects());
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="stats">'+mask(i)+'<b>'+esc(p.name)+'</b><span>'+ (p.score+(v.result?.find(x=>x.i===i)?.gain||0))+'</span></div>'));
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние до лимита 8.</p>');
 if(k==='speed'){solo().toggle();return pop.close()}
 if(k==='leave'){pop.close();return actions.leave()}
 if(k==='force')return popup('Перейти дальше?','<p>Подтверди переход за всех участников.</p>'+btn('forceOk','Продолжить за всех'));
 if(k==='forceOk'&&!pending()){pop.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='arena')return popup('Финальная позиция',board()+ranking(v.rows));
 if(k==='legend')return popup('Обозначения',legend()+btn('more','Движение и очки','outline'));
 if(k==='more')return popup('Как играть',rates());
 if(k==='authors')return popup('Саботажи',list(v.attacks,x=>'<article><b>'+who(x.i)+' → '+who(x.target)+'</b><p>'+ShowCards[7][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p></article>'));
 if(k==='lock'||k==='double')return send(k);
 if(k.startsWith('dir'))return send('pick',{dir:num});
}
return {stop,tick};
})();
