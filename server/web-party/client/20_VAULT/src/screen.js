'use strict';
window.VaultStage=(()=>{
const music=window.VaultAudio,solo=()=>window.VaultSolo;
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
  const [name,desc]=ShowCards[14][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель выпал другой саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[14][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй заход')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('vault'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';
const waiting=()=>v.ready.includes(v.self);
function init(r){
 r.innerHTML='<style>'+window.VaultStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.vaultHall+'")';
}

let panel,draft=[],part=0;
const guide=()=>'<div class="rules">'+list([
 ['Узнай свой запрет','Ты видишь чужие запреты. Расспроси остальных о своём. Блеф разрешён.'],
 ['Выбери один из шести сейфов','Три номера под запретом. Откроешь разрешённый — получишь награду на дверце.'],
 ['Забери бонус','Открой сейф на 3 очка в одиночку и получи ещё 1. Учитываются все основные выборы.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
function ready(){
 const hold=waiting(),out=!v.pool.includes(v.self);
 const label=out?'Ожидаем остальных':hold?'Готовы '+v.ready.length+' из '+v.pool.length:
  v.step==='prep'?'Я готов':v.step==='brief'?'К переговорам':v.step==='talk'?'К выбору сейфа':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===3?'К итогам':'Следующий заход';
 return btn('ready',label+(hold||out?'':' '+ico('arrow')),'cta',hold||out);
}
const sub=()=> 'Заход '+pad(v.round)+' / 03';
function prep(){
 if(v.round===1)return sec(art('Door')+head('Ограбление века','Запретный ход')+guide()+(effects()?btn('cards','Модификаторы','link'):''),ready());
 return sec(art(v.round===2?'Key':'Hall')+head(sub(),v.round===2?'Второй ключ':'Последний сейф')+line+
 '<p class="lead">'+(v.round===2?'Сейчас сработают карты. Перед переговорами проверь подсказки и раскладку.':'Награды снова перемешаны. Все карты уже сыграны. Кому ты доверишь последний ход?')+'</p>'+
 (v.round===2?effects():'')+'<p>Новые запреты для каждого. Обсуждайте, пока все не будут готовы.</p>',ready());
}
function board(interactive=false){
 return '<div class="grid">'+list(v.layout,(reward,j)=>{
  const x=j+1,locked=x===v.seal,idx=draft.indexOf(x),tag=locked?'Печать':idx===1?'Запасной':idx===0?'Основной':'';
  return '<button data-a="safe'+x+'" class="safe '+(reward===3?'rich ':'')+(locked?'locked ':idx>=0?'picked ':'')+'" aria-label="Сейф '+x+', награда '+reward+' '+tag+'" aria-pressed="'+(idx>=0)+'" '+(locked||!interactive?'disabled':'')+'>'+
  '<span class="number">'+pad(x)+'</span><span class="wheel">'+(locked?ico('lock'):'<i></i>')+'</span><span class="prize">'+crest+' '+reward+'</span>'+
  (tag?'<em>'+tag+'</em>':'')+'</button>';
 })+'</div>';
}
const numbers=a=>a.join(' · ');
const condition=x=>x.target==null?esc(x.condition):'у игрока <strong>'+who(x.target)+'</strong> выбран '+esc(x.condition.replace('назначенный соперник выбрал ',''));
function clue(){
 return (v.hint?'<p class="clue">Точно под запретом · №'+v.hint+'</p>':'')+
 (v.seal?'<p class="clue">Сейф №'+v.seal+' опечатан</p>':'')+
 (v.informant?'<article>'+over('Информатор · '+esc(v.informant.category))+'<p>Твоё условие — '+condition(v.informant)+'</p></article>':'');
}
function brief(){
 return sec(head('Карты в игре','Перед переговорами')+board()+clue()+(effects()||'<p>У тебя обычный ключ. Изучи новые награды.</p>'),ready());
}
function dossier(x){
 const r=x.rule,conditional=r.condition_key!=='always';
 return '<article><div class="pair">'+person(x.i)+'<small>'+esc(r.name)+'</small></div>'+
 (conditional?'<p>Если '+condition({...r,target:x.target})+'</p>':'')+
 '<div class="bans"><span>'+(conditional?'Да':'Запрет')+' <b>'+numbers(r.forbidden_true)+'</b></span>'+
 (conditional?'<span>Нет <b>'+numbers(r.forbidden_false)+'</b></span>':'')+'</div></article>';
}
function secrets(){
 return over('Запреты соперников')+'<p class="muted">Цифры в красных полях — запрещённые номера. Условие проверяется с точки зрения владельца запрета.</p>'+list(v.others,dossier);
}
function talk(){
 return sec(head('Переговоры','Кому поверишь?')+board()+clue()+secrets()+
 btn('layout','Посмотреть награды сейфов','link'),ready());
}
function choose(){
 const fixed=!!v.choice,blocked=!v.can&&!fixed;
 const note=v.leak?'<div class="clue">'+(v.leak.num?who(v.leak.i)+' выбирает №'+v.leak.num:v.leak.cycle?'Утечка замкнулась. Подтверждай вслепую.':'Ждём основной выбор · '+who(v.leak.i))+'</div>':'';
 let label=fixed?'Выбор принят':blocked?'Ждём утечку':!draft.length?'Выбери сейф':v.double&&draft.length===1?'Выбери резервный':'Подтвердить выбор';
 return sec(head(sub(),fixed?'Ключ повёрнут':'Твой ход')+
 board(!fixed)+'<p class="muted">'+(fixed?'Решение зафиксировано. Ждём раскрытия.':v.double?'Сначала выбери основной сейф, затем резервный.':'Выбери сейф. Решение можно менять до подтверждения.')+'</p>'+
 note+clue()+
 (draft.length?'<div class="selected">'+(v.double?'Основной':'Твой сейф')+' <b>№'+draft[0]+'</b>'+(draft[1]?' · Запасной <b>№'+draft[1]+'</b>':'')+'</div>':'')+
 btn('rulesOfOthers',ico('eye')+' Советы и запреты','outline')+'<div class="desktopClues">'+secrets()+'</div>'+
 (effects()?btn('cards','Модификаторы','link'):''),
 btn('confirm',label,'cta',!v.can||draft.length!==(v.double?2:1)));
}
function breakdown(row){
 if(row.skip)return '<p>Пропуск · 0 очков</p>';
 const r=row.rule;
 return '<article>'+over(r.name)+(r.condition?'<p>Если '+condition({...r,target:row.target})+'</p><b>Условие '+(row.yes?'выполнено':'не выполнено')+'</b>':'')+
 '<p>Запрещено · '+numbers(row.forbidden)+'</p><b>Сейф №'+row.choice+(row.legal?' разрешён':' под запретом')+'</b>'+
 (row.backup?'<p>Запасной · №'+row.backup+'</p>':'')+
 (row.manual?row.opened?'<p>Открыт №'+row.opened+' · +'+row.base+'</p>':row.base?'<p>Страховка · +1</p>':'<p>Открыть не удалось</p>':'<p>Автовыбор · 0 очков</p>')+
 (row.bonus?'<p>Бонус за уникальность · +1</p>':'')+
 (row.penalty?'<p>Конфискация · −1</p>':'')+
 (row.up>=0?'<small>Усиление · '+ShowCards[14][0][row.up][0]+'</small>':'')+
 (row.down>=0?'<small>Саботаж · '+ShowCards[14][1][row.down][0]+'</small>':'')+
 '<b>За заход · +'+row.gain+'</b></article>';
}
function reveal(){
 const {layout,rows}=v.outcome,me=rows[v.self];
 if(!layout)return sec(art('Hall')+head(sub(),'Пропуск')+'<p>Готовы меньше трёх игроков. В этом заходе никто не получает очков.</p>',ready());
 const keys=x=>x.skip?'Пропуск':(x.manual?'':'Авто ')+'№'+x.choice+(x.backup?' / №'+x.backup:'');
 if(!part)return sec(art('Key')+head(sub(),'Кто что выбрал')+
 '<div class="ranking">'+list(rows,x=>'<div class="pair entry '+(x.i===v.self?'mine':'')+'">'+person(x.i)+'<b>'+keys(x)+'</b></div>')+'</div>'+
 '<p class="muted">Второй номер — запасной. Автовыбор не приносит очков.</p>',btn('open','Раскрыть запреты '+ico('arrow')));
 return sec(head(sub(),me.skip?'Пропуск':!me.manual?'Автовыбор':me.opened?'Сейф открыт':'Под запретом')+
 breakdown(me)+over('Нажми на имя для разбора')+
 '<div class="ranking">'+list(rows,x=>btn('row'+x.i,person(x.i)+'<small>'+keys(x)+'</small><b>+'+x.gain+'</b>'+ico('next'),'rank'+(x.i===v.self?' mine':'')))+'</div>'+
 btn('back','К выбору игроков','link'),ready());
}
function result(){
 const order=v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]);
 return sec(art('Cup')+head('Запретный ход',v.short?'Игра завершена':'Итоги ограбления')+
 (v.short?'<p>Осталось меньше троих. Сохраняем набранные очки.</p>':'')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div><div class="ranking">'+
 list(order,i=>btn('detail'+i,person(i)+'<small>'+v.past.map(h=>h.rows[i].gain).join(' · ')+'</small><b>'+v.totals[i]+'</b>'+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>'+
 btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>'+pad(v.round)+' / 03</b>'+
 ('<span>'+(v.training?'Тренировка':'Хранилище')+'</span>')+'</div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Запретный ход',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('size','Состав стола','outline'):'')+
 (isHost()&&!solo()?btn('force',v.step==='prep'?'Начать с готовыми':v.step==='choose'?'Закрыть выбор':'Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 const watching=v.active&&!v.active.includes(v.self);
 frame.innerHTML=header()+bar()+(watching?sec(head(sub(),'Ты наблюдаешь')+board()+'<p>Ты пропускаешь этот заход. В следующем снова сможешь сыграть.</p>'):({prep,brief,talk,choose,reveal,result})[v.step]());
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
  draft=[];part=0;music.cue(v.step);
 }
 if(v.choice)draft=[v.choice,v.backup].filter(Boolean);
 const sig=JSON.stringify([v.phase,v.ready,v.pool,v.choice,v.leak,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound'&&v.step!=='choose')music.cue(k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);return}
 if(k==='cash')return popup('Влияние','<p>Сейфы приносят очки шоу. Влияние тратится в магазине до испытания.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Три захода. Максимум за каждый — 4 очка, за всё испытание — 12. Карты работают во втором заходе.</p><p>Для условий и бонуса учитываются только основные номера, включая запрещённые и автоматические. Резервный сейф не даёт бонуса.</p>');
 if(k==='layout')return popup('Сейфы',board()+clue());
 if(k==='cards')return popup('Модификаторы',effects());

 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Действие ведущего','<p>'+(v.step==='choose'?'Закрыть выбор? Всем, кто ещё не подтвердил решение, достанутся случайные номера и 0 очков.':v.step==='prep'?v.ready.length<3?'Меньше трёх готовых. Весь заход будет пропущен.':'Начать с готовыми? Остальные пропустят заход.':'Продолжить за всех?')+'</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmForce'){panel.close();return send('force',{confirm:true})}
 if(k==='ready')return send('ready');
 if(k==='rulesOfOthers')return popup('Переговоры',secrets());
 if(k.startsWith('safe')&&!pending()){
  if(draft.includes(num))draft=draft.filter(x=>x!==num);
  else if(!v.double)draft=[num];
  else draft=draft.slice(0,1).concat(num);
  return draw(true);
 }
 if(k==='confirm')return popup('Повернуть ключ?','<p>Основной сейф №'+draft[0]+(draft[1]?', запасной №'+draft[1]:'')+'. После подтверждения изменить решение нельзя.</p>'+btn('commit','Подтвердить')+btn('close','Назад','link'));
 if(k==='commit'&&!pending()){panel.close();return send('choose',{choice:draft[0],backup:draft[1]??null})}
 if(k==='open'||k==='back'){part=Number(k==='open');if(part)music.cue('reveal');return draw()}
 if(k.startsWith('row'))return popup(who(num),breakdown(v.outcome.rows[num]));
 if(k.startsWith('detail'))return popup(who(num),list(v.past,(h,i)=>over('Заход '+(i+1))+breakdown(h.rows[num]))+'<b>Всего · '+v.totals[num]+' из 12</b>');
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[14][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
