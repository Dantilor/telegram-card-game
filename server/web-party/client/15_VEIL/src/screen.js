'use strict';
window.VeilStage=(()=>{
const music=window.VeilAudio,solo=()=>window.VeilSolo;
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
function coverStatus(){return btn('mission',portrait(v.id)+'<span>'+C[v.id].name+'<small>Цель · '+who(v.target)+'</small></span><b>'+Math.min(5,v.manual)+'/5</b>','status');}
function header(){
 const me=v.players[v.self],done=v.step==='results';
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+(op()?coverStatus():'')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.results.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o.type>=0){
  const [name,desc]=ShowCards[9][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок выбрал эту цель раньше.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[9][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Модификаторы')+parts.join('')+'</div>':'';
}
const {rooms:R,actions:A,missions:M}=VeilBank;
let C=VeilBank.covers,all=[];
const countGuests=n=>n+' '+(n>10&&n<20?'гостей':n%10===1?'гость':n%10>1&&n%10<5?'гостя':'гостей');
const groupName=n=>n+' '+(n<5?'игрока':'игроков')+' · '+countGuests(n*VeilBank.config.guests_per_player);
const waiting=()=>v.step==='choice'?v.locked:v.step==='accuse'?v.voted:v.ready.includes(v.self);
const verbs={talk:'Поговорить',phone:'Проверить телефон',idle:'Осмотреться',drink:'Заказать напиток',take_envelope:'Получить конверт',pass_envelope:'Передать конверт',view_art:'Изучить экспонат',read_document:'Изучить документ',take_card:'Получить карточку',pass_card:'Передать карточку',view_table:'Наблюдать за столом',play_table:'Сыграть за столом',view_city:'Полюбоваться городом',view_guestbook:'Изучить книгу гостей',read_book:'Полистать книгу',view_catalog:'Изучить каталог',take_folder:'Получить папку',pass_folder:'Передать папку'};
const place=id=>R.find(r=>r.id===id),portrait=(id,c='face')=>img('veil'+C[id].id,c);
const art=(room,caption='')=>'<div class="art">'+img('veil'+room)+caption+'</div>';
const duo=(a,b)=>'<div class="duo">'+a+b+'</div>';
let roomId,modal='',stack=[],chosen=[],armed=null,when=1,field='room',selected=0,sortBy='tick',filter='all',report=0;
const op=()=>['choice','snapshot'].includes(v.step),active=()=>v.step==='choice'&&!v.locked;
const profiles=()=>'<div class="trio">'+art('hall')+portrait(2)+portrait(0)+portrait(3)+'</div>';
function init(r){
 r.innerHTML='<style>'+window.VeilStyle+'</style><div class="studio"></div><div class="dust"></div><main></main>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.veilterrace+'")';
}

function stageBar(){
 const label=({rules:'Правила',dossier:'Личное дело',choice:v.tick===6?'Полночь':'Твой ход',snapshot:'Снимок',accuse:'Обвинение',results:'Развязка'})[v.step];
 return '<div class="stageBar">'+btn('rules',ico('info')+(op()?'Такт '+pad(v.tick)+'/10':v.step==='rules'?'Помощь':'Правила'),'plain')+'<b>'+label+'</b><span>'+countGuests(C.length)+'</span></div>';
}
function ready(){
 const done=v.ready.includes(v.self);
 const label=({rules:'Открыть досье',dossier:'Войти в зал',snapshot:v.tick===10?'К обвинению':'Следующий такт',results:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',done);
}
function guide(){
 return '<div class="rules">'+list([
 ['Войди в роль','На балу '+countGuests(C.length)+'. Твоя маска и имя цели появятся в личном досье.'],
 ['Выполни миссию','За 10 тактов пройди два этапа по порядку. Каждый ход выбирай зал и одно действие.'],
 ['Вычисли цель','Сверяй сигналы с журналом. В конце укажи маску цели. Для охоты и прикрытия сделай хотя бы 5 ходов.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
function rules(){return sec(art('hall')+head('Закрытый приём','Под прикрытием')+guide()+btn('rules','Очки и разведка '+ico('info'),'link'),ready())}
function stages(){
 const m=M[v.mission];
 return '<div class="brief">'+over('Операция «'+m.name+'»')+'<p>'+m.brief+'</p>'+list(m.stages,(t,i)=>
 '<div class="task '+(v.done[i]?'pass':'')+'"><b>'+(v.done[i]?'✓':'0'+(i+1))+'</b><div>'+t.text+(i===0&&v.attack===3&&!v.done.length?'<small>'+(v.delayed?'Повтори действие для подтверждения.':'Действие нужно выполнить в двух тактах.')+'</small>':'')+'</div></div>')+'</div>';
}
function identity(id){const c=C[id];return '<div class="identity">'+portrait(id)+'<div>'+over('Маска '+pad(id+1))+'<h2>'+c.name+'</h2><p>'+c.legend+', '+c.age+'</p><small>'+c.mask_color+' · '+c.mask_shape+'</small></div></div>'}
function dossier(){
 return sec(over('Совершенно секретно')+identity(v.id)+
 '<div class="prey">'+ico('eye')+' Твоя цель <b>'+who(v.target)+'</b></div>'+stages()+effects(),ready());
}
const names={auto:'Сигнал',intercept:'Перехват',leak:'Компромат',list:'Короткий список',here:'Наблюдение',archive:'Архив',hidden:'Камера'};
function row(id,sub='',key='person'+id){
 return btn(key,portrait(id)+'<span><b>'+C[id].name+'</b><small>'+sub+'</small></span>'+(v.stars.includes(id)?'★':v.out.includes(id)?'×':ico('next')),'row');
}
function photos(ids,key='person',checks=[]){
 return '<div class="photos">'+list(ids,id=>btn(key+id,portrait(id)+'<b>'+pad(id+1)+' '+C[id].name.split(' ')[0]+'</b>'+
 (v.stars.includes(id)?'<i>★</i>':v.out.includes(id)?'<i>×</i>':''),'photo'+(checks.includes(id)?' picked':'')+(v.out.includes(id)?' fade':'')))+'</div>';
}
function intel(c){
 let content;
 if(c.ids)content=photos(c.ids);
 else{
  const noun=({room:'Зал',action:'Действие',mask_color:'Цвет маски',mask_shape:'Форма маски'})[c.key];
  const value=c.key==='room'?place(c.value).name:c.key==='action'?A[c.value]:c.value;
  content='<b>'+noun+' · '+(c.neg?'исключи вариант «'+value+'»':value)+'</b>';
 }
 return '<div class="signal">'+over(names[c.kind]+'  ·  Такт '+pad(c.tick))+content+'</div>';
}
function facts(){
 return list([...v.signals].reverse(),intel)||'<p>Первый сигнал придёт после второго такта. Ищи цель по залам, поступкам и приметам маски.</p>';
}
function notebook(){
 const lines=v.notes.slice().reverse();
 const picks=duo(...['tick','room'].map((k,i)=>btn('sort'+i,i?'По залам':'По тактам','chip'+(sortBy===k?' on':''))));
 if(sortBy==='room')lines.sort((a,b)=>place(a.room).name.localeCompare(place(b.room).name,'ru'));
 return picks+btn('sort2','По гостям','chip'+(sortBy==='id'?' on':''))+
 (sortBy==='id'?catalog():list(lines,n=>'<div class="signal">'+over(names[n.source]+' · Снимок '+pad(n.tick))+'<h3>'+place(n.room).name+'</h3>'+
 (list(n.guests,g=>row(g.id,A[g.action]))||'<p>Зал пуст</p>')+'</div>')||'<p>Здесь появятся снимки после первого хода.</p>');
}
function catalog(){
 const tabs=['Все','★ Избранные','Исключены'];
 const ids=filter==='all'?all:v[filter];
 return '<div class="tri">'+list(['all','stars','out'],(k,i)=>btn('filter'+i,tabs[i],'chip'+(k===filter?' on':'')))+'</div>'+
 (photos(ids.filter(id=>id!==v.id),'person',[v.answer])||'<p>Открой портрет гостя, чтобы поставить отметку.</p>');
}
function track(id){
 const path=v.route.find(r=>r.id===id)?.path;
 const lines=[];
 for(let k=1;k<=v.completed;k++){
  const n=v.notes.find(n=>n.tick===k&&n.guests.some(g=>g.id===id));
  const g=path?.[k-1]??(n&&{room:n.room,action:n.guests.find(g=>g.id===id).action});
  if(g)lines.push(footstep(g,k));
 }
 return lines.join('')||'<p>В журнале пока нет записей об этом госте.</p>';
}
function footstep(g,k){return '<div class="step"><b>'+pad(k)+'</b><div>'+place(g.room).name+'<small>'+A[g.action]+'</small></div></div>'}
function person(){
 const id=selected,c=C[id];
 return identity(id)+(v.step==='accuse'&&id!==v.id?btn('vote'+id,'Выбрать эту маску','cta',v.voted):'')+
 (id!==v.id&&v.step!=='results'?duo(btn('star',v.stars.includes(id)?'Убрать ★':'★ Подозреваю','chip'),btn('exclude',v.out.includes(id)?'Вернуть':'Исключить','chip')):'')+
 '<p>'+c.public_legend+'</p>'+over('Снимки и маршрут')+track(id)+
 (v.step==='results'?over('Полная хронология')+list(v.timeline,(f,i)=>footstep(f[id],i+1)):'');
}
function movePanel(){
 const t=M[v.mission].stages[v.done.length],r=place(roomId),req=v.draft?.req;
 const detail=req?(req.type==='archive'?'Архив · '+place(req.room).name:'Перехват · '+({both:'Зал и действие',room:'Зал',action:'Действие'})[req.key])+' · Такт '+pad(req.tick):'';
 return '<div class="posterRoom">'+art(roomId,'<div>'+over(detail||(roomId===v.here?'Ты здесь':'Следующий зал'))+'<h2>'+r.name+'</h2></div>')+'</div>'+
 btn('mission','<b>'+v.done.length+'/2</b><span>'+(t?((v.delayed&&!v.done.length?'Повтори · ':'')+t.text):'Миссия выполнена')+'</span>'+ico('next'),'mission')+
 (v.draft&&v.draft.room!==roomId?'<small>Пока сохранён ход в другом зале · '+place(v.draft.room).name+'</small>':'')+
 '<div class="acts">'+list(r.actions,(a,i)=>btn('act'+i,verbs[a],'chip'+(v.draft?.room===roomId&&v.draft.action===a&&!v.draft.req?' on':''),v.locked))+
 btn('phone',ico('eye')+'Разведка','chip spy'+(v.draft?.req?' on':''),v.locked)+'</div>';
}
function snapshot(){
 const note=v.notes.find(n=>n.tick===v.tick&&n.room===v.here);
 return '<div class="posterRoom">'+art(v.here,'<div>'+over('Снимок · Такт '+pad(v.tick))+'<h2>'+place(v.here).name+'</h2></div>')+'</div>'+
 (v.done.includes(v.tick)?'<b class="success">Этап выполнен · +2</b>':'')+
 (note?'<div class="snapshot">'+list(note.guests,g=>row(g.id,A[g.action]))+'</div>':'<p>Слепая зона. Восстанови снимок через архив камер.</p>');
}
function nav(){
 return '<nav>'+list(['mission','intel','journal','guests'],(k,i)=>btn(k,['Миссия','Сигналы','Журнал','Маски'][i]+(i===1&&v.signals.length?' · '+v.signals.length:''),'navBtn'+(i===1&&v.signals.length?' lit':'')))+'</nav>';
}
function hall(){
 const d=v.draft;
 const map='<div class="map">'+list(R,(r,i)=>btn('room'+i,img('veil'+r.id)+'<b>'+r.name+'</b><small>'+v.counts[i]+'</small>','tile'+(roomId===r.id?' on':'')+(v.here===r.id?' here':''),!active()))+'</div>';

 const info='<aside>'+btn('intel',ico('eye')+' Сигналы · '+v.signals.length,'link')+(v.signals.length?intel(v.signals.at(-1)):facts())+btn('journal','Журнал наблюдений','outline')+btn('guests','Все маски','outline')+over('Подозреваемые')+photos(v.stars)+'</aside>';
 const tail=v.step==='snapshot'?ready():
  btn('lock',ico(v.locked?'check':'lock')+(v.locked?'Ждём остальных':d&&d.room===roomId?'Зафиксировать ход':'Выбери действие'),'cta',v.locked||!d||d.room!==roomId);
 const tool=v.step==='snapshot'&&v.tick%2===0?btn('intel',ico('eye')+'Новый сигнал','tool'):
  v.boost>=0?btn('power',ico('bolt')+ShowCards[9][0][v.boost][0]+(armed||v.used?' ✓':''),'tool'):'';
 return '<div class="game"><div class="location">'+coverStatus()+map+'</div><section class="center">'+(v.step==='snapshot'?snapshot():movePanel())+'</section>'+info+'</div>'+
 '<footer>'+nav()+'<div class="controls">'+tool+tail+'</div></footer>';
}
function accuse(){
 const short=v.signals.find(c=>c.kind==='list');
 return sec(head('Цель · '+who(v.target),'Кто под маской?')+(v.voted?'<b>Ответ принят</b>':'')+
 (v.answer!=null?row(v.answer,'Твой выбор'):'')+intel(v.signals.at(-1))+
 (short?over('Список после 8-го такта')+photos(short.ids,'person',[v.answer]):'')+
 btn('guests','Все маски '+ico('next'),'outline')+(v.manual<5?'<p>Меньше 5 ходов. Обвинение не принесёт очков.</p>':''),
 nav()+btn('confirmVote',v.voted?'Ждём остальных':v.answer==null?'Пропустить обвинение':'Подтвердить выбор','cta',v.voted)+
 (!v.voted&&v.answer!=null?btn('skip','Снять выбор','link'):''));
}
function results(){
 const r=v.results[report],mine=v.results[v.self];
 return sec(over('Операция завершена · Твои очки +'+mine.gain)+
 '<div class="reveal">'+portrait(r.id)+'<div>'+over(C[r.id].name)+title(who(r.i))+'<p>'+M[r.mission].name+'</p></div></div>'+
 '<div class="pages">'+btn('prev',ico('back'),'plain')+'<b>Досье '+(report+1)+' из '+v.results.length+'</b>'+btn('next',ico('arrow'),'plain')+'</div>'+
 '<div class="brief"><b>Цель · '+who(r.target)+'</b><p>Под маской «'+C[v.results[r.target].id].name+'»</p><p>Обвинение · '+(r.answer==null?'Пропуск':C[r.answer].name)+'</p>'+
 '<p>Преследователь · '+who(r.hunter)+'</p><p>Ходов · '+r.manual+' из 10'+(r.manual<5?' · Для охоты и прикрытия нужно 5':'')+'</p></div>'+
 '<div class="tri">'+list(['Миссия','Охота',r.cover===1?'Двойник':'Прикрытие'],(k,i)=>'<div class="score">'+k+'<b>+'+[2*r.done.length,r.hunt,r.cover][i]+'</b></div>')+'</div>'+
 btn('summary','Все результаты '+ico('next'),'outline')+btn('timeline','Маршруты агентов','link')+btn('journal','Мои наблюдения','link'),ready());
}
const hints=['Выбери «Разведка» и запроси зал и действие за один заряд.','Выбери два разных зала до конца 8-го такта. Камеры работают три такта.','Активируй в 6-м такте. Гость повторит твои ходы в тактах 6, 8 и 10.','На 9-м или 10-м такте выбери одну или две чужие маски.'];
function power(){
 const b=v.boost;
 let content='<p>'+hints[b]+'</p>';
 if(v.used)return content+'<b>Карта активирована</b>'+list(v.route,r=>row(r.id,'Посмотреть маршрут'))+(v.camera?'<p>'+v.camera.rooms.map(x=>place(x).name).join(' · ')+' · такты '+v.camera.start+'–'+(v.camera.start+2)+'</p>':'');
 if(!active())return content;
 if(b===0)return content+btn('phone','К разведке');
 if(b===1&&v.tick<=8)content+='<div class="acts">'+list(R,(r,i)=>btn('select'+i,r.name,'chip'+(chosen.includes(r.id)?' on':'')))+'</div>';
 else if(b===3&&v.tick>=9)content+=photos(all.filter(id=>id!==v.id),'select',chosen);
 else if(b!==2||v.tick!==6)return content;
 return content+btn('arm','Применить с ходом','cta',b===1?chosen.length!==2:b===3&&!chosen.length)+
 (armed?btn('unarm','Снять карту с хода','link'):'')+'<p>Выбери также обычное действие.</p>';
}
function phone(){
 if(v.tick===1)return '<p>После первого хода откроются архив камер и точный перехват. Пока можно просто проверить телефон.</p>'+btn('intel','Твои сигналы','outline');
 const archive=field==='archive',keys=['room','action',...(v.boost===0&&!v.used?['both']:[])];
 return '<p>Гости увидят, как ты смотришь телефон. Ответ придёт в конце хода.</p>'+
 duo(btn('mode0','Перехват · '+v.charges,'chip'+(!archive?' on':''),!v.charges),btn('mode1','Архив камер','chip'+(archive?' on':'')))+
 over('Завершённый такт')+'<div class="ticks">'+list(Array.from({length:archive?Math.min(3,v.tick-1):v.tick-1},(_,i)=>v.tick-i-1),k=>btn('when'+k,pad(k),'chip'+(when===k?' on':'')))+'</div>'+
 (archive?over('Запросить снимок зала')+'<div class="acts">'+list(R,(r,i)=>btn('archive'+i,r.name,'chip'))+'</div>':
 over('Узнать о цели')+list(keys,(key,i)=>btn('scan'+i,['Точный зал','Публичное действие','Зал и действие'][i],'outline',!v.charges)));
}
const labels={force:'Завершить этап?',passVote:'Пропустить?',rules:'Правила',points:'Очки шоу',cash:'Влияние',list:'Меню',tableSize:'Состав стола',mission:'Личное дело',phone:'Разведка',power:'Карта',intel:'Сигналы',person:'Досье гостя',guests:'Маски',journal:'Журнал',timeline:'Хронология',summary:'Очки за операцию',author:'Саботажи'};
function sheet(){
 switch(modal){
 case 'force':return '<p>Перейти дальше за всех участников? Неподтверждённые решения будут пропущены.</p>'+btn('confirmForce','Продолжить за всех')+btn('close','Отмена','outline');
 case 'passVote':return '<p>Ответа не будет, и очки за охоту получить не удастся.</p>'+btn('acceptSkip','Пропустить обвинение')+btn('close','Вернуться к маскам','outline');
 case 'rules':return guide()+'<p>Каждый этап миссии даёт 2 очка. За верное обвинение получишь 4. Если тебя не раскроют и ты выполнишь первый этап, получишь ещё 4. Для двух последних наград требуется 5 ходов.</p><p>Выбери зал и действие, затем зафиксируй ход. Когда все подтвердят выбор, откроется снимок. Изучи его и нажми кнопку продолжения. Времени на размышление сколько угодно.</p><p>«Разведка» занимает ход. Запроси одно наблюдение за целью или восстанови снимок зала за один из трёх последних тактов. Два обычных перехвата на всю игру.</p>'+effects();
 case 'points':return list(v.players,(p,i)=>'<div class="stats">'+mask(i)+'<b>'+who(i)+'</b><span>'+ (p.score+(v.results?.[i].gain||0))+'</span></div>');
 case 'cash':return '<p>После испытания каждый получает 1 влияние до лимита 8.</p>';
 case 'list':return btn('rules','Правила и карты','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('tableSize','Состав стола','outline'):isHost()&&waiting()?btn('force','Продолжить за всех','outline'):'')+btn('leave',solo()?'Начать заново':'Выйти из комнаты','link');
 case 'tableSize':return list([3,4,5,6,7,8],i=>btn('size'+i,groupName(i),'outline'));
 case 'mission':return identity(v.id)+'<b>Твоя цель · '+who(v.target)+'</b>'+stages()+'<p>Ходов сделано · '+v.manual+' из 10. Для охоты и прикрытия нужно 5.</p>'+effects();
 case 'guests':return catalog();
 case 'journal':return notebook();
 case 'person':return person();
 case 'intel':return '<b>Цель · '+who(v.target)+'</b>'+btn('journal','Сверить с журналом','outline')+facts()+list(v.route,r=>row(r.id,'Чужой маршрут'));
 case 'phone':return phone();
 case 'power':return power();
 case 'timeline':return '<div class="pages">'+btn('prev',ico('back'),'plain')+'<b>'+who(report)+'</b>'+btn('next',ico('arrow'),'plain')+'</div>'+
 list(v.timeline,(frame,i)=>footstep(frame[v.results[report].id],i+1))+
 (v.results[report].copy!=null?'<p>Двойник · '+C[v.results[report].copy].name+'</p>':'')+btn('guests','Маршруты всех гостей','outline');
 case 'summary':return list(v.results.slice().sort((a,b)=>b.gain-a.gain),r=>row(r.id,who(r.i)+' · +'+r.gain,'result'+r.i))+btn('author','Кто купил саботаж','link');
 case 'author':return list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[9][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>';
 }
}
function panel(keep=false){
 const el=$('.drawer'),y=keep?el.scrollTop:0;
  root.querySelectorAll('main>.game,main>section,main>footer').forEach(node=>node.inert=!!modal);
 el.hidden=!modal;
 el.innerHTML=modal?'<div class="toolbar">'+btn('back',ico('back')+'Назад','plain')+'<h3>'+labels[modal]+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+sheet():'';
 el.scrollTop=y;
}
function open(key){
 if(modal)stack.push({modal,y:$('.drawer').scrollTop});
 modal=key;
 if(key==='phone'){when=v.tick-1;field=v.charges?'room':'archive'}
 if(key==='power')chosen=Array.isArray(armed)?armed.slice():[];
 if(key==='guests')filter='all';
 panel();
}
function reset(){stack=[];modal=''}
function close(){reset();panel()}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step+(op()?' operation':'')+(op()&&v.tick>=6?' midnight':'');
 frame.innerHTML=header()+stageBar()+(op()?hall():({rules,dossier,accuse,results})[v.step]())+
 '<div class="shade" data-a="close"></div><div class="drawer" hidden></div>';
 $('section').scrollTop=y;panel();
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop();reset()}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){root=r;init(r);frame=$('main');root.addEventListener('click',click)}
 v=x;q=round;send=post;pending=busy;
 const changed=v.phase!==old?.phase;
 music.scene(v.step,sound);
 if(changed){
  reset();C=v.catalog.map(i=>VeilBank.covers[i]);all=C.map((_,i)=>i);roomId=v.draft?.room||v.here;armed=v.boost!==0?v.draft?.use:null;filter='all';sortBy='tick';
  if(v.step==='results')report=v.self;
  music.cue(v.step==='snapshot'&&v.tick%2===0?'letter':v.step==='choice'&&v.tick===6?'midnight':v.step);
 }
 // Чужая готовность не закрывает журнал и не сбрасывает прокрутку досье.
 const sig=JSON.stringify([v.phase,v.ready.includes(v.self),v.draft,v.locked,v.answer,v.voted,v.stars,v.out,sound]);
 if(last!==sig){
  last=sig;
  if(!changed&&modal==='person'){panel(true)}
  else draw(!changed);
 }else if(v.ready.includes(v.self)&&old.ready.length!==v.ready.length){
  const button=$('[data-a="ready"]');
  if(button)button.textContent='Готовы '+v.ready.length+' из '+v.players.length;
 }
}
function submit(action,req,lock=false){
 const data={room:roomId,action,req,lock};
 if(armed&&v.boost!==0)data.use=armed;
 return send('plan',data);
}
function click(e){
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k==='lock'||k==='confirmVote'?'confirm':'tap');
 if(k==='close'){if(modal==='person'){reset();return draw(true)}return close()}
 if(k==='back'){
  const prev=stack.pop();modal=prev?.modal||'';if(!modal)return draw(true);panel();if(prev)$('.drawer').scrollTop=prev.y;return;
 }
 if(k==='sound'){actions.sound();music.scene(v.step,sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='confirmForce'){close();return send('force',{confirm:true})}
 if(k==='leave'){close();return actions.leave()}
 if(k==='ready'&&!pending())return send('ready');
 if(k in labels)return open(k);
 if(k==='next'||k==='prev'){report=(report+v.results.length+(k==='next'?1:-1))%v.results.length;return draw()}
 if(k.startsWith('result')){report=num;reset();return draw()}
 if(k.startsWith('room')&&active()){
  roomId=R[num].id;
  if(v.draft&&place(roomId).actions.includes(v.draft.action))return submit(v.draft.action,v.draft.req);
  return draw(true);
 }
 if(k.startsWith('act')&&active())return submit(place(roomId).actions[num]);
 if(k==='lock'&&active()&&v.draft&&v.draft.room===roomId)return submit(v.draft.action,v.draft.req,true);
 if(k.startsWith('person')){selected=num;return open('person')}
 if(k==='star'||k==='exclude')return send('mark',{idMask:selected,mark:k==='star'?'stars':'out'});
 if(k.startsWith('filter')){filter=['all','stars','out'][num];return panel()}
 if(k.startsWith('sort')){sortBy=['tick','room','id'][num];return panel()}
 if(k.startsWith('mode')){field=num?'archive':'room';when=v.tick-1;return panel()}
 if(k.startsWith('when')){when=num;return panel()}
 if(k.startsWith('scan')||k.startsWith('archive')){
  const req=k.startsWith('scan')?{type:'intercept',tick:when,key:['room','action','both'][num]}:{type:'archive',tick:when,room:R[num].id};
  close();return submit('phone',req);
 }
 if(k.startsWith('select')){
  const x=v.boost===1?R[num].id:num;
  if(chosen.includes(x))chosen=chosen.filter(a=>a!==x);else{if(chosen.length>=2)chosen.shift();chosen.push(x)}
  return panel(true);
 }
 if(k==='arm'||k==='unarm'){
  armed=k==='unarm'?null:v.boost===2?true:chosen.slice();close();
  if(v.draft&&roomId===v.draft.room)return submit(v.draft.action,v.draft.req);
  return draw(true);
 }
 if(k.startsWith('vote')){close();return send('vote',{mask:num})}
 if(k==='skip')return send('vote',{mask:null});
 if(k==='acceptSkip'){close();return send('vote',{mask:null,lock:true})}
 if(k==='confirmVote'&&v.answer==null)return open('passVote');
 if(k==='confirmVote')return send('vote',{mask:v.answer,lock:true});
}
return {stop,tick};
})();
