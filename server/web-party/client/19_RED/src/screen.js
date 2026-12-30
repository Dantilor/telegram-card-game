'use strict';
window.RedStage=(()=>{
const music=window.RedAudio,solo=()=>window.RedSolo;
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
  const [name,desc]=ShowCards[13][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель выпал другой саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[13][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй такт')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('red'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';
const now=()=>solo()?.now()??Date.now()+offset;
const waiting=()=>v.ready.includes(v.self);
const names=['','Искушение','Неизвестность','Раскол','Цена доверия'];
const sub=()=> 'Такт '+pad(v.round)+' / 04';
const pre=()=>v.step==='prep'||v.step==='check';
let panel,previous=0,syncAfter=0,mode='';
function init(r){
 r.innerHTML='<style>'+window.RedStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.redHall+'")';
}

function ready(){
 const hold=waiting(),out=!v.pool.includes(v.self);
 let label=out?'Ты пропускаешь такт':hold?'Готовы '+v.ready.length+' из '+v.pool.length:
  pre()?'Я готов':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===4?'К итогам':'Следующий такт';
 return btn('ready',label+(hold||out?'':' '+ico('arrow')),'cta',hold||out);
}
const guide=()=>'<div class="rules">'+list([
 ['Нажми или выжди','У тебя 20 секунд. Чтобы выждать, ничего не делай. Чужие решения скрыты.'],
 ['Попади в меньшинство','Меньшая группа получает по 3 очка. Большая — 0. При равенстве всем по 2.'],
 ['Договорись с остальными','Если никто не нажмёт, все получат по 2 очка. Если нажмут все — по 0.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
function history(){
 return '<div class="ledger"><div class="legend"><span>Игрок</span>'+list(v.past,(_,j)=>'<b>'+pad(j+1)+'</b>')+'<b>Σ</b></div>'+
 list(v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]),i=>btn('detail'+i,person(i)+list(v.past,h=>{
  const x=h.rows[i];return '<i class="'+(x.pressed===null?'skip':x.pressed?'hit':'held')+'" aria-label="'+
   (x.pressed===null?'Пропуск':x.pressed?'Нажатие':'Ожидание')+'">'+(x.pressed===null?'–':x.pressed?'●':'○')+'</i>';
 })+'<b>'+v.totals[i]+'</b>','record'+(i===v.self?' mine':'')))+
 '<div class="keys"><span>● Нажатие</span><span>○ Ожидание</span></div></div>';
}
function prediction(){
 if(!v.predict||!v.pool.includes(v.self))return '';
 return '<article>'+over('Точный прогноз')+'<p>Сколько человек нажмут? Учитывай и себя.</p><div class="forecast">'+
 list(Array.from({length:v.pool.length+1},(_,j)=>j),j=>btn('guess'+j,j,'num'+(j===v.prediction?' chosen':''),waiting()))+
 '</div><small>'+(v.prediction==null?'Без прогноза бонуса не будет.':'Твой прогноз · '+v.prediction+' из '+v.pool.length)+'</small></article>';
}
function prep(){
 if(v.round===1)return sec(art('Key')+head('Искушение · 01 / 04','Красная кнопка')+guide()+(effects()?btn('cards',ico('bolt')+' Мои карты','link'):''),ready());
 const data={
  2:['Alarm','Момент остановки скрыт. Кнопка отключится между 15-й и 20-й секундами. На экране увидишь, сколько времени прошло.'],
  3:['Hall','Теперь у всех снова 20 секунд. Карты уже сыграны. Скажи остальным, как поступишь. Сдержишь слово?'],
  4:['Key','Посмотри, кто нажимал раньше. Последние 20 секунд могут изменить итог.']
 }[v.round];
 return sec(art(data[0])+head(sub(),names[v.round])+'<p class="lead">'+data[1]+'</p>'+
 (v.step==='check'?'<p class="notice">Состав изменился. Участвуют '+v.pool.length+'. Подтверди готовность ещё раз.</p>':'')+
 (v.round===2?prediction()+effects():v.round===4?history():line+'<p class="muted">За решение в меньшинстве — 3 очка. За большинство — 0.</p>'),ready());
}
function mechanism(){
 const bolts=Array.from({length:8},(_,i)=>'<i style="--i:'+i+'"></i>').join('');
 return '<div class="housing"><div class="track"></div><div class="steel">'+bolts+'</div>'+
 btn('press','<span class="cap"><span class="gloss"></span><strong>'+(v.pressed?'Принято':'Нажать')+'</strong></span>',
 'trigger'+(v.pressed?' down':''),v.pressed||!v.active.includes(v.self))+'</div>';
}
function live(){
 const hidden=v.round===2;
 return sec('<div class="strip">'+head(sub(),names[v.round])+
 '<div class="readout"><time></time><span>'+(hidden?'прошло':'осталось')+'</span></div></div>'+
 '<div class="console">'+mechanism()+'</div><div class="signals"><div class="state" aria-live="polite"></div>'+
 (v.prediction!=null?'<small>Прогноз · '+v.prediction+' из '+v.active.length+'</small>':'')+
 (v.pressed&&v.undo?btn('undo',ico('back')+' Отменить нажатие','outline'):'')+
 '<p class="hint"></p></div>');
}
function why(h){
 const {n,k}=h;
 return k===0?['Никто не нажал','Базовая награда каждому — 2 очка.']:k===n?['Нажали все','В этом такте все получают 0.']:
  2*k===n?['Поровну','Базовая награда каждому — 2 очка.']:
  2*k<n?['Ставка сыграла','Нажавшие в меньшинстве получают по 3 очка.']:['Выдержка решает','Выждавшие в меньшинстве получают по 3 очка.'];
}
const decision=x=>x.pressed===null?'Пропуск':x.pressed?'Нажатие':'Ожидание';
function reveal(){
 const h=v.outcome,x=h.rows[v.self],[label,desc]=why(h);
 return sec(art('Alarm')+head(sub(),label)+
 '<div class="split"><div><b>'+h.k+'</b>Нажали</div><div><b>'+(h.n-h.k)+'</b>Выждали</div></div>'+
 '<p>'+desc+'</p><div class="reward">'+crest+' +'+x.gain+'</div>'+
 '<div class="ranking">'+list(h.rows,row=>btn('row'+row.i,person(row.i)+'<span class="'+(row.pressed?'hit':'held')+'">'+decision(row)+'</span><b>+'+row.gain+'</b>'+ico('next'),'rank'+(row.i===v.self?' mine':'')))+'</div>'+
 '<p class="muted">Нажми на имя, чтобы увидеть расчёт.</p>',ready());
}
function result(){
 const high=Math.max(...v.totals),winners=v.players.flatMap((p,i)=>high===v.totals[i]?[who(i)]:[]);
 return sec(art('Cup')+head('Красная кнопка',v.short?'Остановка':'Игра нервов')+
 (v.short?'<p>Осталось меньше троих. Сохраняем очки за завершённые такты.</p>':'')+
 (high?over(winners.length===1?'Лидер испытания':'Лидеры испытания')+'<strong class="best">'+winners.join(' · ')+'</strong>':'')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div>'+
 (v.past.length?history():'')+btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 const label=v.step==='live'?'Решение':pre()?'Подготовка':v.step==='result'?'Итоги':'Раскрытие';
 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>'+label+'</b><span>'+(v.step==='live'?v.active.length+' в игре':v.training?'Тренировка':'')+'</span></div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Красная кнопка',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×4':'Обычная скорость','outline')+btn('size','Состав стола','outline'):'')+
 (isHost()&&v.step!=='live'&&!solo()?btn('force',pre()?'Начать с готовыми':'Продолжить за всех','outline',pre()&&v.ready.length<3):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.style.setProperty('--cols',v.past?.length||1);
 frame.innerHTML=header()+bar()+({prep,check:prep,live,reveal,result})[v.step]();
 $('section').scrollTop=y;mode='';
}
function clock(){
 if(v.step!=='live')return;
 const t=Math.max(0,now()-v.start),hidden=v.round===2,cut=v.lock?10000:20000;
 const n=hidden?Math.min(20,Math.floor(t/1000)):Math.max(0,Math.ceil((20000-t)/1000));
 $('time').textContent='00:'+pad(n);
 $('.track').style.setProperty('--turn',Math.min(1,hidden?t/20000:Math.max(0,1-t/20000))*360+'deg');
 const urgent=hidden?t>=15000:n<=5;
 frame.classList.toggle('urgent',urgent);
 if(!hidden&&previous!==n&&n<=3&&n>0)music.cue('tick');previous=n;
 const k=!v.active.includes(v.self)?'out':t>=20000?'done':t>=cut?'locked':v.pressed?'pressed':v.lock?'lock':v.undone?'again':'free';
 if(mode!==k){
  mode=k;
  $('.trigger').disabled=!['lock','free','again'].includes(k);
  if(v.pressed&&v.undo)$('[data-a="undo"]').disabled=t>=cut;
  $('.state').textContent=({out:'Ты наблюдаешь',done:'Решения приняты',locked:'Сделка закрыта',pressed:'Нажатие принято',lock:'Закрытая сделка',again:'Остался один шанс',free:'Решай сам'})[k];
  $('.hint').textContent=k==='out'?'В этом такте ты не участвуешь.':k==='done'?'Сверяем решения…':k==='locked'?(v.pressed?'Твой выбор — нажать.':'Твой выбор — выждать.'):
  k==='pressed'?(v.lock&&v.undo?'После 10-й секунды отмена невозможна.':'Остальные не видят твой выбор.'):k==='lock'?'После 10-й секунды выбор изменить нельзя.':
  k==='again'?'Повторное нажатие окончательное.':hidden?'Кнопка отключится между 15-й и 20-й секундами.':'Чтобы выждать, не нажимай кнопку.';
  if(['locked','out','done'].includes(k)&&!v.pressed)$('.cap strong').textContent=k==='out'?'Пауза':'Закрыто';
 }
 if((t>=20000||hidden&&t>=15000)&&Date.now()>syncAfter&&!pending()&&!solo()){syncAfter=Date.now()+240;sync()}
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
  previous=0;syncAfter=0;
  music.cue(v.step);
 }
 const sig=JSON.stringify([v.phase,v.ready,v.prediction,v.pressed,v.undone,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 clock();
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function breakdown(row){
 if(row.pressed===null)return '<p>Пропуск · 0 очков</p>';
 return '<div class="pair"><b>'+decision(row)+'</b><b>+'+row.base+'</b></div>'+
 (row.forecast!=null?'<p>Прогноз · '+row.forecast+'</p>':'')+
 (row.delta?'<p>Изменение от карт · '+(row.delta>0?'+':'')+row.delta+'</p>':'')+
 '<b>За такт · +'+row.gain+'</b>';
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound'&&v.step!=='live')music.cue(k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);clock();return}
 if(k==='cash')return popup('Влияние','<p>Нажатие не стоит влияния. Награда за решения начисляется в очках шоу.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Четыре такта. Потолок за каждый — 3 очка, за всё испытание — 12. Карты работают во втором такте. В нём кнопка отключится в случайный момент между 15-й и 20-й секундами.</p><p>Можешь договариваться и блефовать. Обычно нажатие окончательное. Скорость не влияет на очки.</p>');
 if(k==='cards')return popup('Модификаторы',effects());
 if(k==='speed'){solo().toggle();return panel.close()}
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup(pre()?'Начать с готовыми?':'Продолжить за всех?','<p>Готовы '+v.ready.length+' из '+v.pool.length+'. '+(pre()?'Остальные пропустят такт и получат 0.':'Все перейдут дальше.')+'</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmForce'){panel.close();return send('force',{confirm:true})}
 if(k==='ready')return send('ready');
 if(k.startsWith('guess'))return send('forecast',{value:num});
 if(k==='press'||k==='undo'){
  if(pending())return;
  b.disabled=true;
  const phase=v.phase;
  return send(k,{requestId:crypto.getRandomValues(new Uint32Array(4)).join('-')}).finally(()=>{if(v?.phase===phase){mode='';clock()}});
 }
 if(k.startsWith('row'))return popup(who(num),breakdown(v.outcome.rows[num]));
 if(k.startsWith('detail'))return popup(who(num),list(v.past,(h,i)=>'<article>'+over(names[i+1])+breakdown(h.rows[num])+'</article>')+'<b>Всего · '+v.totals[num]+' из 12</b>');
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[13][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
