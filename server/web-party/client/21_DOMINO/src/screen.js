'use strict';
window.DominoStage=(()=>{
const music=window.DominoAudio,solo=()=>window.DominoSolo;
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
  const [name,desc]=ShowCards[15][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель уже купили саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[15][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй заход')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('domino'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';

const waiting=()=>v.ready.includes(v.self);
function init(r){
 r.innerHTML='<style>'+window.DominoStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.dominoHall+'")';
}

let panel,draft=[],part=0;
function ready(){
 const hold=waiting(),out=!v.pool.includes(v.self);
 const label=out?'Ожидаем остальных':hold?'Готовы '+v.ready.length+' из '+v.pool.length:
  v.step==='talk'?'К тайному выбору':v.step==='prep'?'Я готов':v.step==='result'?solo()?'Ещё раз':'Дальше':v.round===3?'К итогам':'Следующий заход';
 return btn('ready',label+(hold||out?'':' '+ico('arrow')),'cta',hold||out);
}
const sub=()=> 'Заход '+pad(v.round)+' / 03';
const moves={
 rob:['Ограбление','Укради до 2 жетонов','Выбери соперника. Можешь забрать до двух его стартовых жетонов. При нескольких грабителях добычу делят по жребию.'],
 mirror:['Зеркало','Верни удар грабителю','Каждое ограбление, которое до тебя дойдёт, развернётся. Теперь ты забираешь до двух жетонов у того, кто начал цепочку.'],
 redirect:['Подстава','Смени цель · +2','Направь все ограбления на выбранного соперника. Получи 2 жетона один раз, если подстава сработает. При повторном визите или возврате к грабителю цепочка оборвётся.'],
 safe:['Сейф','Заблокируй удар · +2','Останови все ограбления. Если сейф остановит хотя бы одно, получи 2 жетона. Если никто не придёт, останешься при своих.'],
 jackpot:['Джекпот','Нет атаки · +2','Получи 2 жетона, если до тебя не дойдёт ни одно ограбление. Даже неудачная попытка лишает тебя бонуса.'],
 sabotage:['Диверсия','Отключи ход · +1','Отключи действие соперника. Если у него был ход, получи 1 жетон. Все диверсии срабатывают одновременно. Чужая диверсия лишит тебя бонуса, но цель ты всё равно отключишь.'],
 pass:['Пропуск','Нет хода','За пропуск начисляется 0 очков.']
};
const types=Object.keys(moves).slice(0,6),needs=a=>['rob','redirect','sabotage'].includes(a);
const token='<span class="chip" aria-hidden="true">◆</span>';
const symbol=(a,c='')=>a==='pass'?'':img('domino'+a,'symbol '+c);
const action=c=>moves[c[0]][0]+(c[1]==null?'':' → '+who(c[1]));
const guide=()=>'<div class="rules">'+list([
 ['Обсуди план','У каждого по 4 жетона. Обещай защиту, предлагай союз или блефуй.'],
 ['Сделай тайный ход','Выбери действие и, если нужно, цель. Все ходы сработают одновременно.'],
 ['Проследи за цепочкой','Нападение может вернуться к тебе. Собери 6 жетонов, чтобы получить 4 очка шоу.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
function scale(){
 return '<div class="scale"><span>Жетоны</span>'+list(['0–1','2–3','4','5','6+'],x=>'<b>'+x+'</b>')+
 '<span>Очки</span>'+list([0,1,2,3,4],x=>'<b>'+x+'</b>')+'</div>';
}
const start=()=>v.round===2&&v.incoming?.card===2&&!v.incoming.blocked?3:4;
const bank=()=>'<div class="bank">'+token.repeat(start())+'<b>'+start()+' на старте</b></div>';
function prep(){
 if(v.round===1)return sec(art('Hero')+head('Игра на доверие','Эффект домино')+guide()+
 btn('manual','Посмотреть все действия','link')+(effects()?btn('cards','Модификаторы','link'):''),ready());
 return sec(art('Chain')+head(sub(),v.round===2?'Карты в игре':'Последний ход')+line+bank()+
 (v.round===2?effects()||'<p>У тебя обычный набор действий. У других могут быть карты.</p>':'<p class="lead">У всех снова по 4 жетона. Карты сыграны. Предложишь мир или нарушишь договор?</p>')+
 scale()+btn('manual','Все действия','link'),ready());
}
function hand(interactive){
 const reserve=interactive&&draft.length===1;
 return '<div class="hand">'+list(types,(a,j)=>{
  const off=reserve&&(a==='sabotage'||(draft[0][0]===a&&!needs(a)));
  return btn((interactive?'act':'info')+j,symbol(a)+'<strong>'+moves[a][0]+'</strong><small>'+(off?'Недоступно':moves[a][1])+'</small>','tile '+a,off);
 })+'</div>';
}
function talk(){
 return sec(head(sub(),'Переговоры')+bank()+'<p class="muted">'+'Обсуди план вслух. Нажми на действие, чтобы узнать подробности.'+'</p>'+
 hand(false)+(v.round===2&&effects()?btn('cards','Модификаторы','link'):''),
 ready());
}
function pickCard(c,tag){
 return '<article class="picked">'+symbol(c[0])+'<div>'+over(tag)+'<strong>'+action(c)+'</strong></div></article>';
}
function cascade(){
 return '<div class="cascade" aria-hidden="true">'+list([1,2,3,4,5,6,3,2],(n,i)=>
  '<div class="bone" style="--j:'+i+';--angle:'+(i===7?90:i===6?80:70)+'deg"><div class="slab">'+
  list([n,7-n],k=>'<div class="pips p'+k+'">'+list([1,2,3,4,5,6,7,8,9],()=>'<i></i>')+'</div>')+'</div></div>')+'</div>';
}
function choose(){
 const fixed=!!v.choice,need=v.double?2:1,complete=draft.length===need;
 if(complete){
  return sec(head(sub(),fixed?'Ход принят':'Твоё решение')+
  (draft.length===1?'<div class="heroMove '+draft[0][0]+'">'+symbol(draft[0][0])+'<h2>'+action(draft[0])+'</h2><p>'+moves[draft[0][0]][2]+'</p></div>':list(draft,(c,i)=>pickCard(c,i?'План Б':'Основной ход')))+
  (v.double?'<p>Запасной ход сработает только при диверсии против тебя.</p>':'')+
  (fixed?'<p>Твой выбор скрыт. Ждём раскрытия.</p>':undoNote())+scale()+
  (v.round===2&&effects()?btn('cards','Модификаторы','link'):''),
  fixed?btn('hold',ico('lock')+' Решение принято','cta',true):btn('commit','Зафиксировать ход '+ico('check'))+btn('undo',ico('back')+' Назад','link'));
 }
 const reserve=draft.length===1;
 return sec(head(sub(),reserve?'План Б':'Твой ход')+
 (reserve?'<p class="muted">Основной ход · '+action(draft[0])+'</p>':bank())+
 '<p class="muted">'+(reserve?'Выбери другое действие или другую цель.':v.double?'Сначала выбери основной ход, затем запасной.':'Выбери действие. Подтверждение будет дальше.')+'</p>'+
 hand(true)+(v.round===2&&effects()?btn('cards','Модификаторы','link'):''),
 reserve?btn('undo',ico('back')+' Назад','outline'):btn('scale',token+' Как начисляются очки','link'));
}
const undoNote=()=>'<p class="muted">После подтверждения изменить ход нельзя.</p>';
function detail(a,select){
 const first=draft[0];
 const options=v.active?.filter(i=>i!==v.self&&!(first&&first[0]===a&&first[1]===i))||[];
 return popup(moves[a][0],symbol(a,'large')+'<p>'+moves[a][2]+'</p>'+
 (select?needs(a)?over('Выбери соперника')+'<div class="ranking">'+list(options,i=>btn('target'+i,person(i)+ico('next'),'pair entry'))+'</div>':btn('take','Выбрать действие'):'')+
 btn('close',ico('back')+' Назад','link'));
}
function breakdown(h,i){
 if(!h.priority.includes(i))return '<p>Вне захода</p>';
 const c=h.choices[i],used=h.effective[i],loss=h.outgoing[i],plus=h.incoming[i];
 const row=(name,n)=>'<div class="pair"><span>'+name+'</span><b>'+n+'</b></div>';
 const delta=(name,n)=>n?row(name,(n>0?'+':'')+n):'';
 return '<article>'+over(action(c))+
 (h.backups[i]?'<p>План Б · '+action(h.backups[i])+'</p>':'')+
 (h.canceled.includes(i)?'<p>Диверсия отключила основной ход.</p>':'')+
 (c[0]!=='pass'&&action(used)!==action(c)?'<p>Итоговый ход · '+(used[0]==='pass'?'отключён':action(used))+'</p>':'')+
 (h.up[i]>=0?'<p>'+ShowCards[15][0][h.up[i]][0]+'</p>':'')+(h.down[i]>=0?'<p>'+ShowCards[15][1][h.down[i]][0]+'</p>':'')+
 row('На старте',h.start[i])+(h.protected[i]?'<small>Из них под защитой · '+h.protected[i]+'</small>':'')+
 delta('Добыча',plus)+delta('Украдено у тебя',-loss)+delta('Бонус действия',h.action_bonus[i])+
 delta('Крыса в команде',h.bonus_transfer[i])+delta('Двойное дно',h.card_bonus[i])+delta('Возврат за успех',h.recovery[i])+
 row('Всего жетонов',h.balances[i])+delta('Гонорар за риск · очки',h.score_bonus[i])+
 row('Очки шоу','+'+h.scores[i])+(c[0]==='pass'?'<p>Пропуск не приносит очков.</p>':'')+'</article>';
}
function route(h,[author,route,why]){
 const paid=h.claims.find(x=>x[2]===author);
 const reason={safe:'Сейф остановил ограбление',mirror:'Зеркало вернуло удар',rob:'Ограбление',self:'Возврат к грабителю · отмена',cycle:'Замкнутый круг · отмена',cracked:'Треснувшее зеркало · защита пробита'}[why];
 const track=[author,...route];if(why==='cycle')track.push(h.effective[route.at(-1)][1]);
 return '<article class="trail">'+over(reason)+'<div class="track">'+list(track,(i,j)=>'<span style="--j:'+j+'">'+(j?ico('arrow'):'')+mask(i)+'<b>'+who(i)+'</b></span>')+'</div>'+
 (paid?'<p>'+who(paid[0])+' → '+who(paid[1])+' · '+token+' <b>'+paid[3]+'</b>'+(paid[3]?'':' · нет доступных жетонов')+'</p>':'<p>Без перевода</p>')+'</article>';
}
function chains(h){
 const attacks=h.priority.filter(i=>h.primary[i][0]==='sabotage');
 return head('Разбор · 02 / 03','Цепная реакция')+cascade()+
 (h.rewired.length?'<article>'+over('Перепутанные провода')+list(h.rewired,([i,k,t,j])=>'<p>'+who(i)+(k==='backup'?' · План Б':'')+' меняет цель с «'+who(t)+'» на «'+who(j)+'».</p>')+'</article>':'')+
 (attacks.length?'<article>'+over('Одновременные диверсии')+list(attacks,i=>{
  const t=h.primary[i][1];
  return '<p>'+who(i)+' → '+who(t)+' · '+(h.backups[t]?'сработал план Б':h.choices[t][0]==='pass'?'цель пропустила ход':'ход отключён')+'</p>';
 })+'</article>':'')+
 (h.paths.length?list(h.paths,x=>route(h,x)):'<p>В этом заходе обошлось без ограблений.</p>')+
 (h.priority.some(i=>h.action_bonus[i]>0)?'<article>'+over('Бонусы за действия')+list(h.priority.filter(i=>h.action_bonus[i]>0),i=>'<div class="pair"><span>'+who(i)+' · '+moves[h.effective[i][0]][0]+'</span><b>+'+h.action_bonus[i]+' '+token+'</b></div>')+'</article>':'')+
 '<p class="muted">Жребий определил порядок · '+h.priority.map(who).join(' → ')+'</p>';
}
function reveal(){
 const h=v.outcome;
 if(part===0)return sec(art('Chain')+head('Разбор · 01 / 03','Ходы открыты')+
 '<div class="ranking">'+list(v.players,(_,i)=>'<div class="pair entry '+(i===v.self?'mine':'')+'">'+person(i)+'<div class="plan">'+action(h.choices[i])+
 (h.backups[i]?'<small>План Б · '+action(h.backups[i])+'</small>':'')+'</div></div>')+'</div>',btn('next','Проследить цепочку '+ico('arrow')));
 if(part===1)return sec(chains(h),btn('next','К подсчёту '+ico('arrow'))+btn('back',ico('back')+' Назад','link'));
 return sec(head(sub(),'Расчёт жетонов')+scale()+
 '<div class="ranking">'+list(v.players,(_,i)=>btn('row'+i,person(i)+'<small>'+token+' '+h.balances[i]+'</small><b>+'+h.scores[i]+'</b>'+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>'+
 '<p class="muted">Нажми на имя, чтобы проверить расчёт.</p>'+breakdown(h,v.self),ready()+btn('back',ico('back')+' Назад','link'));
}
function result(){
 const order=v.players.map((_,i)=>i).sort((a,b)=>v.totals[b]-v.totals[a]);
 return sec(art('Cup')+head('Эффект домино',v.short?'Игра завершена':'Цепь замкнулась')+
 (v.short?'<p>Осталось меньше троих. Сохраняем набранные очки.</p>':'')+
 '<div class="reward">'+crest+' +'+v.totals[v.self]+'</div><div class="ranking">'+
 list(order,i=>btn('detail'+i,person(i)+'<small>'+v.past.map(h=>h.scores[i]).join(' · ')+'</small><b>'+v.totals[i]+'</b>'+ico('next'),'rank'+(i===v.self?' mine':'')))+'</div>'+
 btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 return '<div class="stageBar">'+btn('help',ico('info')+' Правила','plain')+'<b>'+pad(v.round)+' / 03</b>'+
 '<span>'+(v.training?'Тренировка':'Домино')+'</span>'+'</div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Эффект домино',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('size','Состав стола','outline'):'')+
 (isHost()&&!solo()?btn('force',v.step==='talk'?'Завершить переговоры':v.step==='prep'?'Начать переговоры':v.step==='choose'?'Закрыть выбор':'Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 const watching=v.active&&!v.active.includes(v.self);
 frame.innerHTML=header()+bar()+(watching?sec(head(sub(),'Ты наблюдаешь')+'<p>Ты пропускаешь этот заход. В следующем снова сможешь сыграть.</p>'):({prep,talk,choose,reveal,result})[v.step]());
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
 const sig=JSON.stringify([v.phase,v.ready,v.pool,v.choice,v.backup,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound'&&k!=='next'&&v.step!=='choose')music.cue(k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);return}
 if(k==='cash')return popup('Влияние','<p>Жетоны действуют один заход и превращаются в очки шоу. Влияние тратится в магазине до испытания.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.totals[i]:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Три захода. Максимум за каждый — 4 очка, за всё испытание — 12. Карты работают во втором заходе.</p><p>На каждом заходе можно выбрать любое из шести действий. При нехватке жетонов жребий определит порядок выплат. Сначала по одному каждому, затем по второму.</p>'+scale()+hand(false)+'');

 if(k==='cards')return popup('Модификаторы',effects());

 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Действие ведущего','<p>'+(v.step==='choose'?'Закрыть выбор? Кто не успел подтвердить ход, получит 0 очков. Его жетоны останутся в игре.':v.step==='talk'?'Перейти к тайному выбору для всех?':v.step==='prep'?'Начать переговоры для всех?':'Продолжить за всех?')+'</p>'+btn('confirmForce','Подтвердить')+btn('close','Отмена','link'));
 if(k==='confirmForce'&&!pending()){panel.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='manual')return popup('Действия',list(types,a=>'<article>'+symbol(a)+over(moves[a][0])+'<p>'+moves[a][2]+'</p></article>'));
 if(k==='scale')return popup('Очки шоу',scale()+'<p>Жетоны действуют один заход. Максимум за три захода — 12 очков. За пропуск — 0.</p>');
 if(k.startsWith('info'))return detail(types[num],false);
 if(k.startsWith('act')){panel.dataset.move=types[num];return detail(types[num],true)}
 if(k==='take'||k.startsWith('target')){
  panel.close();draft.push([panel.dataset.move,k==='take'?null:num]);return draw();
 }
 if(k==='undo'&&!pending()){draft.pop();return draw()}
 if(k==='commit'&&!pending()&&!v.choice)return send('choose',{choice:draft[0],backup:draft[1]??null});
 if(k==='next'||k==='back'){
  part=Math.max(0,Math.min(2,part+(k==='next'?1:-1)));
  if(k==='next')music.cue(part===1?'fall':'result');
  return draw();
 }
 if(k.startsWith('row'))return popup(who(num),breakdown(v.outcome,num));
 if(k.startsWith('detail'))return popup(who(num),list(v.past,(h,i)=>over('Заход '+(i+1))+breakdown(h,num))+'<b>Всего · '+v.totals[num]+' из 12</b>');
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[15][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
