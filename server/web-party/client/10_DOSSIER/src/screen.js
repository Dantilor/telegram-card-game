'use strict';
window.DossierStage=(()=>{
const CASE=DossierCase, music=window.DossierAudio, solo=()=>window.DossierSolo;
const now=()=>solo()?.now()??Date.now()+offset;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,pop,v,q,send,pending,last='',refreshAt=0,prevSecond=0;
let page,person,clue,note,step,answers,read,pins,crossed,pack,pair,extraSeen;
function reset(){
 page=3;person=clue=step=0;pack=1;note='';read=new Set();pins=new Set();crossed=new Set();
 answers=[-1,-1,-1];pair=[];extraSeen=false;prevSecond=0;
}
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
Object.assign(glyph,{
 pin:'M6 3h12v18l-6-4-6 4z',file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h6',
 next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',
 people:'M4 20v-1a6 6 0 0 1 12 0v1M6 7a4 4 0 1 1 8 0 4 4 0 1 1-8 0M17 4q6 4 0 7m1 3q4 1 4 6',
 pen:'m4 15 13-13 5 5L9 20l-6 1zM14 5l5 5M4 15l5 5',folder:'M2 5h8l2 3h10v12H2zM2 11h20',
 key:'M3 16 13 6m-6 6 3 3m-7 1 3 3M13 6a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
 info:'M12 2a10 10 0 1 1-.01 0M12 11v5m0-9v.3'
});
const coin=img('token0','tiny'),crest=img('crown','tiny'),pad=n=>String(n).padStart(2,'0');
const face=i=>img('face'+i,'face'),scene=i=>'<div class="art">'+img('scene'+i)+'</div>';
const line='<div class="line"><i></i></div>';
const wrap=(body,buttons='')=>'<section>'+body+(buttons?'<footer>'+buttons+'</footer>':'')+'</section>';
const secret=s=>'<div class="secret">'+ico('lock')+s+'</div>';
const goText=s=>s+' '+ico('arrow');
const list=(a,f)=>a.map(f).join('');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function rules(){
 return wrap(scene(3)+'<div class="heading">'+over('Чужая подпись')+title('Закрытое досье')+'</div><div class="rules">'+list([
 ['Изучи улики','Четыре пакета по четыре улики. К открытым материалам можно возвращаться.'],
 ['Собери свою версию','Кто организовал исчезновение? Зачем? Как это произошло?'],
 ['Реши, когда отвечать','Чем раньше этап, тем больше очков. Вердикт тайный, изменить его нельзя.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>',readyButton());
}
const sub=(t,s)=>'<div class="heading">'+over(t)+title(s)+'</div>';
function formatText(s){
 return esc(s).replace(/\*\*(.*?)\*\*/g,'<b>$1</b>').split('\n\n').map(p=>p.startsWith('|')?'<table>'+p.split('\n').filter(l=>!l.includes('---')).map((l,i)=>'<tr>'+l.split('|').slice(1,-1).map(txt=>'<td>'+txt.trim()+'</td>').join('')+'</tr>').join('')+'</table>':'<p>'+p.replaceAll('\n','<br>')+'</p>').join('');
}
function profile(){
 const [name,age,role,bio,suspect,quote]=CASE.people[person];
 return wrap('<div class="toolbar">'+btn('go7',ico('back')+'Все пятеро','link')+over('№ '+pad(person+1)+' / 05')+'</div>'+
 '<div class="profile">'+face(person)+'<div>'+over(age)+'<h2>'+name+'</h2><p>'+role+'</p></div></div><article><p>'+bio+'</p><blockquote>'+quote+'</blockquote><div class="red">'+over('Вызывает вопросы')+'<p>'+suspect[0].toUpperCase()+suspect.slice(1)+'</p></div></article>',
 btn('cross',crossed.has(person)?'Вернуть в список':'Вычеркнуть из списка','outline',!v.notes||person===v.excluded)+btn('person'+((person+1)%5),goText('Следующее досье'),'link'));
}
const topics=['Кто','Зачем','Как'],questions=['Кто это устроил?','Какой был мотив?','Куда делась картина?'];
function verdict(){
 const ready=answers.every(i=>i>=0);
 return wrap('<div class="toolbar">'+btn('go5',ico('back')+'В архив','link')+secret('Только тебе')+'</div>'+
 sub('Пакет 0'+v.pack+' &nbsp; • &nbsp; до '+maxPoints()+'','Твой вердикт')+
 '<div class="steps">'+list(topics,(t,i)=>btn('step'+i,(answers[i]>=0?ico('check'):pad(i+1))+'<span>'+t+'</span>',i===step?'active':''))+'</div>'+
 '<h3>'+questions[step]+'</h3><div class="picks">'+list(CASE.options[step],(s,i)=>btn('pick'+i,(step===0?face(i):'<small>'+pad(i+1)+'</small>')+s+'<i>'+(answers[step]===i?ico('check'):'')+'</i>','pick '+(answers[step]===i?'on':''),step===0&&i===v.excluded))+'</div>',
 btn(ready?'review':'advance',ready?'Проверить вердикт':goText('Далее'),'cta',answers[step]<0)+btn('go9','Свериться с блокнотом','link'));
}
const maxPoints=()=>CASE.points[v.pack-1][2]+' '+['очков','очков','очков','очка'][v.pack-1];
const clock=t=>pad(Math.floor(t/60))+':'+pad(t%60);
const secs=t=>Math.max(0,Math.ceil((t-now())/1000));
function readyButton(){
 const done=v.ready.includes(v.self);
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:goText(!v.phase?'Я готов':solo()?'Ещё раз':'Дальше'),'cta',done);
}
function header(){
 const me=v.players[v.self],finished=v.phase===11;
 return '<header>'+btn('list',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+'<div class="meters">'+btn('points',crest+(me.score+(finished?v.result.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+(finished?Math.min(8,v.balance+1):v.balance),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
const count=()=>'<span data-count>'+v.count+' / '+v.players.length+'</span>';
function timer(){
 if(v.phase<1||v.phase>5)return '';
 const early=v.phase===1&&v.pack,deadline=early?v.deadline:v.until;
 return '<div class="timer">'+btn('info',ico('info')+(v.pack?'Пакет 0'+v.pack:'Вступление'),'plain')+'<time data-until="'+deadline+'"></time>'+btn('stats',ico('lock')+count(),'plain')+'<i></i></div>'+(v.attack===2&&[3,4].includes(v.phase)&&!v.signed?'<div class="cutoff">'+(v.canSign?'Подпиши за <b data-until="'+v.deadline+'"></b>':'Следующий пакет снова откроет вердикт')+'</div>':'');
}
function effects(){
 let o=v.order,html='';
 if(o.type>=0){
  const [name,desc]=ShowCards[4][o.type][o.card];
  html='<div class="effect"><b>'+name+(o.type===1?' · '+esc(v.players[o.target].name):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок уже выбрал эту цель.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p></div>';
 }
 if(v.incoming){
  const [name,desc]=ShowCards[4][1][v.incoming.card];
  html+='<div class="effect risk"><b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p></div>';
 }
 return html;
}
function intro(){
 return wrap(scene(1)+sub('18 октября 2026 &nbsp; • &nbsp; 18:00','Пустая рама')+'<article><p>Через час галерея «Вернисаж» откроет выставку памяти Виктора Громова. Главный экспонат уже исчез.</p><p>На месте «Тишины» стоимостью 180 миллионов рублей осталась пустая рама. Рядом нашли записку.</p><p>В здании пятеро. Каждый из них знал художника. У каждого есть мотив.</p></article>'+effects(),'<div class="waiting">'+ico('lock')+'Первый пакет через <b data-until="'+v.first+'"></b></div>');
}
const clueList=['Фото с места происшествия','Рукописная записка','Журнал перемещения экспонатов','Карточка произведения','Финансовый отчёт галереи','Личная переписка','Архивная фотография','Письмо бывшего помощника','Личный дневник Натальи','Независимая экспертиза','Переписка с организатором','Показания искусствоведа','Последнее письмо Виктора','Акт передачи экспоната','Протокол опроса сотрудника','Черновик вступительной речи'];
const photos={0:'scene1',3:'face5',6:'film0',9:'film1',12:'film2',14:'film3'};
const packs=['Место происшествия','Старые связи','Следы прошлого','Последние показания'];
function fileRow(i){
 const pic=photos[i],locked=!v.clues[i];
 return btn('clue'+i,'<span class="folio f'+i+'">'+(pic?img(pic):'<i></i>')+'</span><span class="meta"><small>№ '+pad(i+1)+(read.has(i)?' &nbsp; • &nbsp; Прочитано':'')+'</small><b>'+clueList[i]+'</b></span>'+(locked?ico('lock'):pins.has(i)?'<span class="marked">'+ico('pin')+'</span>':ico('next')),'fileRow',locked);
}
function verdictBtn(){
 if(v.signed)return btn('go11',ico('lock')+'Вердикт принят','outline');
 return v.canSign?btn('go10',ico('pen')+'Вынести вердикт'):btn('stats','Ответ откроется на следующем этапе','outline');
}
function archive(){
 const indexes=[0,1,2,3].map(i=>4*(pack-1)+i);
 return wrap(sub('Дело № 04 &nbsp; / &nbsp; Чужая подпись','Архив улик')+
 '<div class="packs">'+list([1,2,3,4],i=>btn('pack'+i,(pack===i?'Пакет 0'+i:(i>v.pack?ico('lock'):'')+'0'+i),pack===i?'active':'',i>v.pack))+'</div>'+
 '<div class="stats"><b>'+packs[pack-1]+'</b><span>'+indexes.filter(i=>read.has(i)).length+' / 4</span></div>'+
 (v.archive&&pack===1?'<div class="waiting">Архив откроется через <b data-until="'+v.archive+'"></b></div>':'<div class="files">'+list(indexes,fileRow)+'</div>')+
 (v.extra?btn('extra',ico('key')+ShowCards[4][0][v.boost][0]+(extraSeen?'':' •'),'outline gold'):'')+
 (v.excluded>=0?'<p>Исключён из вердикта · '+CASE.people[v.excluded][0]+'</p>':'')+
 (!v.signed?btn('points',crest+'До '+maxPoints()+' за ответ '+ico('info'),'hint'):''),verdictBtn());
}
function evidence(){
 const index=clue,base=4*Math.floor(index/4);
 const body=index===5||index===10?'<div class="letters">'+v.clues[index].split('\n').filter(Boolean).map((s,i)=>i%2===0?'<b>'+esc(s)+'</b>':'<p>'+esc(s)+'</p>').join('')+'</div>':formatText(v.clues[index]);
 return wrap('<div class="toolbar">'+btn('go5',ico('back')+'К уликам','link')+btn('pin',ico('pin')+(pins.has(index)?'В блокноте':'Отметить'),pins.has(index)?'link marked':'link',!v.notes)+'</div>'+
 '<div class="paper paper'+index+'"><div class="type"><b>ВЕРНИСАЖ</b><span>№ '+pad(index+1)+'</span></div><h2>'+clueList[index]+'</h2>'+
 (photos[index]?img(photos[index],'print'):'')+body+'<div class="stamp">В архив</div></div>',
 '<div class="pager">'+btn('clue'+(base+(index+3)%4),ico('prev')+'Назад','outline')+'<span>'+pad(index+1)+' / 16</span>'+btn('clue'+(base+(index+1)%4),'Далее'+ico('next'),'outline')+'</div>');
}
function suspects(){
 return wrap(sub('Галерея «Вернисаж»','Подозреваемые')+'<div class="faces">'+list(CASE.people,([name,age,role],i)=>btn('person'+i,face(i)+'<span><b>'+name+'</b><small>'+role+'</small></span>'+ico('next'),'person '+(crossed.has(i)||i===v.excluded?'crossed':'')))+'</div>',verdictBtn());
}
function available(){return [...pins].filter(i=>!!v.clues[i])}
function board(){
 const choices=available();
 if(choices.length<2)return notebook();
 for(let j=0;j<2;j++)if(!choices.includes(pair[j]))pair[j]=choices.find(i=>i!==pair[1-j]);
 return wrap('<div class="toolbar">'+btn('go9',ico('back')+'Блокнот','link')+over('Сопоставление')+'</div><div class="board">'+
 list(pair,(i,j)=>'<div class="sheet"><label><select aria-label="Материал '+(j+1)+'">'+list(choices,k=>'<option value="'+k+'" '+(k===i?'selected':'')+(pair[1-j]===k?' disabled':'')+'>№ '+pad(k+1)+' · '+clueList[k]+'</option>')+'</select>'+ico('next')+'</label><div class="scrap" tabindex="0">'+formatText(v.clues[i])+'</div></div>')+'</div>',verdictBtn());
}
function notebook(){
 return wrap(sub('Видно только тебе','Блокнот')+(v.notes?
 '<textarea aria-label="Заметки" placeholder="Кто мог снять картину без спешки?" maxlength="1000">'+esc(note)+'</textarea><div class="stats"><b>Важные улики</b><span>'+pins.size+'</span></div>'+
 (available().length>=2?btn('go14',ico('file')+'Сравнить улики','outline gold'):'')+
 (pins.size?list([...pins],fileRow):'<p>Нажми «Отметить» в карточке улики, чтобы сохранить её здесь.</p>')+
 (crossed.size?'<div class="stats"><b>Вычеркнуты</b></div>'+list([...crossed],i=>btn('person'+i,CASE.people[i][0]+ico('next'),'link')):''):
 scene(3)+'<p>Саботаж «Без записей». Блокнот и отметки откроются с третьего пакета.</p>'),verdictBtn());
}
function seal(){
 return wrap(scene(0)+sub('Дело № 04 &nbsp; / &nbsp; Пакет 0'+v.signed,'Вердикт принят')+line+
 '<div class="lead">Твоя версия под печатью.<br>Ответы откроются в финале.</div>'+
 '<div class="waiting">'+ico('lock')+' Вердикты '+count()+'</div>',btn('go5','Продолжить расследование','outline'));
}
function film(){
 const n=v.phase-6, [heading,body,quote]=v.scene,[year,name]=heading.split(' — ');
 return wrap('<div class="strips" aria-label="Слайд '+(n+1)+' из 5">'+list([0,1,2,3,4],i=>'<i class="'+(i<n?'done':i===n?'current':'')+'"></i>')+'</div>'+
 (n===4?'<div class="painting">'+face(5)+'</div><div class="plaque"><b>«Тишина» &nbsp; • &nbsp; 2019</b><span><i>Виктор Громов</i><i>Наталья Громова</i></span></div>'+sub('Дело раскрыто',name)+'<blockquote>'+quote.split('\n')[1]+'<small>Алиса Громова</small></blockquote><p>'+quote.split('\n')[3]+'</p>':
 '<div class="art">'+img('film'+n)+'</div>'+sub(year,name)+'<p class="lead">'+body+'</p>'+line+'<h2>'+quote+'</h2>'))+
 '<div class="filmNav">'+(n?btn('prevSlide',ico('prev')+'Назад','link'):'<span></span>')+
 '<span>'+pad(n+1)+' / 05</span>'+btn('nextSlide',(n===4?'К итогам':'Далее')+ico('next'),'link')+'</div>';
}
const rows=arr=>list(arr,(i,j)=>'<div class="answer"><small>'+topics[j]+'</small><b>'+CASE.options[j][i]+'</b></div>');
function results(){
 const mine=v.result.find(x=>x.i===v.self);
 return wrap(sub('Чужая подпись &nbsp; / &nbsp; Итоги','Дело закрыто')+'<div class="reward">'+crest+' +'+mine.gain+'</div><p>'+(v.mine?'Твой вердикт · пакет 0'+mine.pack:'Ты не отправил вердикт')+'</p>'+
 '<div class="ranking">'+list(v.result,({i,pack,gain})=>'<div class="person '+(i===v.self?'me':'')+'">'+img('mask'+v.players[i].avatar,'mask')+'<span>'+esc(v.players[i].name)+'</span><small>'+(pack?'Пакет 0'+pack:'Нет ответа')+'</small><b>+'+gain+'</b></div>')+'</div>'+btn('truth','Разобрать ответы '+ico('next'),'outline')+'<p>+1 к влиянию до лимита 8</p>',readyButton());
}
function nav(){
 return '<nav>'+list([[5,'folder','Улики'],[7,'people','Лица'],[9,'file','Блокнот'],[10,'pen',v.signed?'Печать':'Вердикт']],([i,g,s])=>btn('go'+(i===10&&v.signed?11:i),ico(g)+s,[page,page===6?5:page===8?7:page===11?10:page===14?9:page].includes(i)?'active':''))+'</nav>';
}
function shell(){
 return '<style>'+window.DossierStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
}
function init(r){
 r.innerHTML=shell();
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.scene2+'")';
}

function stop(){if(root)root.removeEventListener('click',click);root=null;last='';v=null;music.stop()}
function draw(keep=false){
 const old=$('section'),y=keep&&old?old.scrollTop:0;
 const views={3:rules,4:intro,5:archive,6:evidence,7:suspects,8:profile,9:notebook,10:verdict,11:seal,12:film,13:results,14:board};
 frame.className='p'+page;
 frame.innerHTML=header()+timer()+views[page]()+(v.pack?nav():'');
 $('section').scrollTop=y;
 if(page===14)root.querySelectorAll('select').forEach((el,j)=>el.onchange=()=>{pair[j]=Number(el.value);draw()});
 if($('textarea'))$('textarea').oninput=e=>{note=e.target.value};
 updateTimers();
}
function updateTimers(){
 root.querySelectorAll('[data-until]').forEach(el=>{
  const text=clock(secs(Number(el.dataset.until)));if(el.textContent!==text)el.textContent=text;
 });
 const hand=$('.timer i');
 if(hand){
  const remaining=secs(v.until);
  hand.style.width=Math.max(0,100*(v.until-now())/(v.until-v.start))+'%';
  $('.timer').classList.toggle('urgent',remaining<=10);
  if(prevSecond!==remaining&&remaining<=3&&remaining>0)music.cue('tick');
  prevSecond=remaining;
 }
 if(v.until&&[v.first,v.archive,v.until,v.canSign&&v.deadline].some(t=>t&&now()>=t)&&!pending()&&Date.now()>refreshAt){
  refreshAt=Date.now()+330;sync();
 }
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  reset();lastTurn=-Infinity;root=r;init(r);frame=$('main');pop=$('dialog');
  root.addEventListener('click',click);
 }
 v=x;q=round;send=post;pending=busy;
 const n=v.phase,change=old?.phase!==n,fresh=v.pack&&old?.pack!==v.pack;
 music.scene(n>=6?'film':v.pack?'investigate':'shop',sound);
 if(change||fresh||v.signed!==old?.signed||v.canSign!==old?.canSign){
  if(pop.open)pop.close();
  if(change)music.cue(n===11?'results':n>=6?'scene':'unlock');
  if(n===0)page=3;
  else if(n===11)page=13;
  else if(n>=6)page=12;
  else if(!v.pack)page=4;
  else if(v.signed&&!old?.signed)page=11;
  else if(!old?.pack||page<5){pack=v.pack;page=5}
  else if(fresh){
   music.cue('unlock');
   if(page===5)pack=v.pack;
   if(page===14&&available().length<2)page=9;
   if(page===6&&!v.clues[clue]){page=5;pack=v.pack}
   if(page===10&&!v.canSign)page=5;
   
  }
  if(page===10&&!v.canSign)page=5;
 }
 const sig=[n,v.pack,v.archive,!!v.canSign,v.ready.join(','),v.signed].join('|');
 if(sig!==last){
  last=sig;
  const writing=$('textarea')&&root.activeElement===$('textarea')&&page===9;
  const pos=writing?$('textarea').selectionStart:0;
  draw(!!old?.pack&&v.pack&&page!==5&&page!==11);
  if(fresh&&old?.pack&&page!==5&&page!==11)hint('Открыт пакет 0'+v.pack);
  if(writing){$('textarea').focus();$('textarea').setSelectionRange(pos,pos)}
 }else updateTimers();
 root.querySelectorAll('[data-count]').forEach(el=>{const s=v.count+' / '+v.players.length;if(el.textContent!==s)el.textContent=s});
}
function hint(message){
 const el=document.createElement('div');el.className='toast';el.setAttribute('role','status');
 el.textContent=message;frame.querySelector('.toast')?.remove();
 frame.appendChild(el);setTimeout(()=>el.remove(),2250);
}
function popup(t,s){
 pop.innerHTML='<div class="toolbar"><h2>'+t+'</h2>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!pop.open)pop.showModal();
}
function points(){
 popup('Очки за вердикт','<p>Столбцы показывают число верных ответов. Если ошибёшься в человеке или не ответишь, получишь 0.</p><table><tr><th>Пакет</th><th>1</th><th>2</th><th>3</th></tr>'+list(CASE.points,(row,i)=>'<tr><td>0'+(i+1)+'</td>'+list(row,n=>'<td>+'+n+'</td>')+'</tr>')+'</table><p>Внутри одного этапа скорость ответа не влияет на очки.</p>');
}
function info(){
 popup('Материалы дела','<p>«Тишина» исчезла перед выставкой в галерее «Вернисаж». Узнай, кто за этим стоит, зачем и как это сделали.</p>'+effects()+
 (v.attack===2?'<p>На этапах 2 и 3 ответь до последних 15 секунд.</p>':'')+btn('points','Начисление очков','outline'));
}
let lastTurn=-Infinity;
function click(e){
 const b=e.target.closest('button[data-a]');
 if(v.scene&&!pop.open&&(b?.dataset.a==='nextSlide'||b?.dataset.a==='prevSlide'||(!b&&e.target.closest('.p12 section')))){
  e.stopPropagation();
  const stamp=Date.now();
  if(pending()||stamp-lastTurn<280||e.detail>1)return;
  lastTurn=stamp;
  if(sound)music.unlock();
  return send(b?.dataset.a==='prevSlide'?'prevSlide':'nextSlide');
 }
 if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k==='confirm'?'seal':/^(clue|person|pack)/.test(k)?'paper':'tap');
 if(k==='close')return pop.close();
 if(k==='sound'){actions.sound();music.scene(v.phase>=6?'film':'investigate',sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='list')return popup('Раунд '+q.position,btn('info','Дело и модификаторы','outline')+btn('ranking','Рейтинг','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('tableSize','Состав стола','outline'):'')+
 (isHost()&&(v.phase===0||v.allRead)&&!solo()?btn('force','Продолжить за всех','outline'):'')+btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
 if(k==='info')return info();
 if(k==='ranking')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="stats"><b>'+esc(p.name)+'</b><span>'+(p.score+(v.result?.find(x=>x.i===i)?.gain||0))+'</span></div>'));
 if(k==='speed'){solo().toggle();return pop.close()}
 if(k==='leave'){pop.close();return actions.leave()}
 if(k==='force')return popup('Перейти дальше?','<p>Подтверди переход за всех участников.</p>'+btn('forceOk','Продолжить за всех'));
 if(k==='forceOk'){pop.close();return send('force',{confirm:true})}
 if(k==='points')return points();
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние, максимум 8. Остаток пригодится в финале.</p>');
 if(k==='stats')return popup('Вердикты','<p>Под печатью '+count()+'. Когда ответят все, сразу начнётся реконструкция.</p>'+(!v.canSign&&!v.signed&&v.pack?'<p>Приём закрыт до следующего этапа.</p>':''));
 if(k==='extra'){extraSeen=true;return popup(ShowCards[4][0][v.boost][0],secret('Только тебе')+'<p>'+esc(v.extra)+'</p>')}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='truth')return popup('Разгадка',rows(v.correct)+line+'<h3>Твоя версия</h3>'+(v.mine?rows(v.mine):'<p>Нет ответа</p>'));
 if(k==='review')return popup('Проверить вердикт','<div class="checksheet">'+rows(answers)+'</div>'+'<p>После печати изменить ответ нельзя. Сейчас доступно до '+maxPoints()+'.</p>'+btn('confirm',ico('lock')+'Поставить печать')+btn('close','Вернуться','outline'));
 if(k==='confirm'&&!pending()){
  pop.close();return send('sign',{answers:answers.slice(),pack:v.pack}).then(()=>{
   if(!root||!v?.signed)return;
   const overlay=document.createElement('div');overlay.className='imprint';
   overlay.innerHTML='<div>'+ico('key')+'<strong>Запечатано</strong></div>';
   frame.appendChild(overlay);setTimeout(()=>overlay.remove(),1100);
  });
 }
 if(k.startsWith('go')){
  if(num===10&&!v.canSign)return v.signed?null:popup('Срочное решение','<p>Приём ответов откроется со следующим пакетом.</p>');
  page=num;
 }else if(k.startsWith('clue')){clue=num;pack=Math.floor(num/4)+1;read.add(num);page=6}
 else if(k.startsWith('pack'))pack=num;
 else if(k.startsWith('person')){person=num;page=8}
 else if(k==='cross'&&v.notes){crossed.has(person)?crossed.delete(person):crossed.add(person);return draw(true)}
 else if(k==='pin'&&v.notes){
  pins.has(clue)?pins.delete(clue):pins.add(clue);
  pair=available().slice(-2);draw(true);
  if(pins.has(clue)&&available().length===2)hint('Сравнение доступно в блокноте');
  return;
 }
 else if(k.startsWith('step'))step=num;
 else if(k.startsWith('pick')){answers[step]=num;return draw(true)}
 else if(k==='advance'){step=answers.findIndex((a,i)=>i>step&&a<0);if(step<0)step=answers.indexOf(-1)}
 else return;
 draw();
}
return {stop,tick};
})();
