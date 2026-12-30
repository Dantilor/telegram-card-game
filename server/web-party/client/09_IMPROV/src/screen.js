'use strict';
window.ImprovStage=(()=>{
const audio=window.ImprovAudio,esc=CrisisScreen.esc;
let root,frame,pop,v,q,send,pending,last='',phase='',choice=-1,slot='',dismissed=false,showHit=false,previousSec=-1,refreshAt=0;
const $=sel=>root.querySelector(sel);
const img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
const mask=i=>img('mask'+v.players[i].avatar,'mask'),name=i=>esc(v.players[i].name);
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
const pad=x=>String(x).padStart(2,'0'),clock=s=>pad(Math.floor(s/60))+':'+pad(s%60);
const crest=img('crown','tiny'),coin=img('token0','tiny');
const badge=(s,c='')=>'<div class="tag '+c+'">'+s+'</div>';
const over=t=>'<div class="over">'+t+'</div>';
const title=t=>'<h1>'+t+'</h1>';
const shot=(id,cl='')=>'<div class="shot '+cl+'">'+img(id)+'</div>';
const wave=()=>'<div class="wave">'+Array.from({length:49},(_,i)=>'<i style="height:'+(5+Math.round(Math.sin(i*.62)**2*(Math.sin(i*.37)**2+1)*20))+'px;animation-delay:-'+((i*37)%77)/100+'s"></i>').join('')+'</div>';
function dial(s){
 const angle=s/120*360;
 return '<div class="rig"><div class="circ" style="--angle:'+angle+'deg"><div class="ticks"></div><div class="core">'+mask(v.speaker)+'<time>'+clock(s)+'</time>'+wave()+'</div><div class="orbit"><i></i></div></div></div>';
}
const spotlight=()=>'<div class="visualStage">'+img('hall')+'</div>';
const now=()=>window.ImprovSolo?.now()??Date.now()+offset;
const secs=end=>Math.max(0,Math.ceil((end-now())/1000));
const mine=()=>v.speaker===v.self;
const locked=()=>v.ready.includes(v.self);
const ids=()=>v.players.map((_,i)=>i);
const balance=()=>v.step==='results'?Math.min(v.balance+1,8):v.balance;
const points=i=>v.players[i].score+(v.result?.find(r=>r.i===i)?.gain||0);
const duration=()=>'<time>'+clock(secs(v.until))+'</time>';
const shotTitle=()=>'<div class="broadcast">'+badge('<i></i>В эфире','air')+'<span>ВЫХОД '+pad(v.index+1)+' / '+pad(v.line.length)+'</span></div>';
const info=(t,body)=>'<div class="task">'+over(t)+'<p>'+body+'</p></div>';
const task=x=>info(ico('mic')+'Твоя задача',esc(x[0].toUpperCase()+x.slice(1)));
const story=x=>'<div class="story"><p>'+esc(x).replaceAll('\n\n','</p><p>')+'</p></div>';
const sub=()=>v.extra?info('Условие выступления',esc(v.extra)):'';
const ready=(txt,off=false)=>'<div class="bottom">'+btn('ready',locked()?'Готовы '+v.ready.length+' из '+v.players.length:txt,'cta',off||locked())+'</div>';
const mark=i=>i===v.self?' · ты':'';
const status=()=>'<p class="note">Готовы '+v.ready.length+' из '+v.players.length+'</p>';
function header(){
 return '<header>'+btn('menu',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+
 '<div class="meters">'+btn('rank',crest+points(v.self),'meter')+btn('cash',coin+balance(),'meter')+
 btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effect(){
 const o=v.order,c=ShowCards[3],card=c[o.type]?.[o.card];
 const desc=o.refund?'Игрока уже выбрали. Влияние возвращено.':o.blocked?'Защита соперника отразила саботаж.':o.type===2?'Отменяет купленный саботаж. Обычная подстава остаётся.':o.type===0&&o.card===3?'Выбери начало или конец очереди. Если место занято, решит жребий.':card?.[1];
 return (card?'<div class="effect">'+img('ticket'+o.type)+'<div><b>'+card[0]+'</b><p>'+(o.type===1?'Цель — '+name(o.target)+'. ':'')+esc(desc)+'</p></div></div>':'')+
 (v.incoming?info(v.incoming.blocked?'Сработал иммунитет':'Против тебя · '+c[1][v.attack][0],v.incoming.blocked?'Саботаж отражён.':esc(v.extra||c[1][v.attack][1])+(v.attack===0&&v.boost===2?' «Фора» отменена.':'')):'');
}
function rules(){
 return shot('mic','medium')+'<div class="heading">'+over('Прямой эфир')+title('Выкручивайся!')+'</div>'+
 (sound?'<div class="audioTip">'+ico('sound')+'Оставь звук включённым, чтобы услышать подставу.</div>':btn('sound',ico('mute')+'Включи звук, чтобы услышать подставу','audioTip'))+
 '<div class="rules">'+[
 ['Войди в роль','Обычно на подготовку есть 30 секунд. Затем у тебя 2 минуты на оправдание.'],
 ['Подстрой сюрприз','У каждого свой соперник. Отправь ему одну из трёх подстав с 20-й по 65-ю секунду. Опоздаешь — она уйдёт сама.'],
 ['Реши, кому веришь','Тайно выбери лучшую импровизацию. За себя голосовать нельзя.']
 ].map(([h,p],i)=>'<div><i>'+pad(i+1)+'</i><div><b>'+h+'</b><p>'+p+'</p></div></div>').join('')+'</div>'+effect()+
 (v.boost===3&&!locked()?'<div class="slots">'+['first','last'].map((k,i)=>btn(k,i?'В конце':'В начале','option '+(slot===k?'on':''))).join('')+'</div>':'')+ready('Я готов '+ico('arrow'),v.boost===3&&!slot);
}
function lineup(){
 return '<div class="heading">'+over('Студия готова')+title('Порядок выхода')+'</div><div class="lineup">'+v.line.map((i,n)=>'<div class="row '+(!n?'lead':'')+'"><i>'+pad(n+1)+'</i>'+mask(i)+'<b>'+name(i)+mark(i)+'</b>'+(!n?ico('mic'):'')+'</div>').join('')+'</div>'+
 (v.boost===3?'<p>Твой выход — '+(v.line.indexOf(v.self)+1)+' из '+v.line.length+'. При совпадении заявок место определяет жребий.</p>':'')+
 (v.players.some(p=>p.bot)?'<p class="note">За тестовых игроков можно выступать по очереди вслух. Они сами выбирают подставы и голосуют.</p>':'')+ready('Начать эфир');
}
function idle(){
 const n=v.speaker;
 return spotlight()+over('Выход '+(v.index+1)+' из '+v.line.length)+'<div class="waiting">'+mask(n)+title(name(n))+'<p>'+(v.step==='pick'?'Выбирает одну из двух ситуаций':'Готовится к выступлению')+'</p>'+(v.until?duration():'')+'</div>'+info('Зрительный зал','Слушай внимательно. В конце эфира ты выберешь лучшую импровизацию.');
}
function choose(){
 if(!mine())return idle();
 return '<div class="heading">'+over('Второй шанс')+title('Выбери ситуацию')+'</div>'+
 v.options.map((o,i)=>'<div class="storyPick"><b>'+esc(o.title)+'</b><span>'+esc(o.task)+'</span><details><summary class="impDetails">Предыстория</summary>'+story(o.situation)+'</details>'+btn('pick'+i,'Выбрать','outline')+'</div>').join('')+
 (v.until?'<p>Когда время истечёт, откроется первая ситуация. Сразу начинай говорить.</p>':'<p>После выбора начнётся подготовка.</p>');
}
function insider(){return v.twists.map(t=>info(esc(t.title),esc(t.text))).join('')}
function prep(){
 if(!mine())return idle();
 return shot(v.title===ImprovBank[0].title?'room':'mic','medium')+'<div class="heading">'+over('Только на твоём экране')+title(esc(v.title))+'</div>'+(v.twists?btn('insider',ico('eye')+' Посмотреть три подставы','impDetails'):'')+story(v.story)+task(v.task)+sub()+'<div class="personal">'+ico('mic')+'После отсчёта говори вслух</div>';
}
function control(){
 return '<div class="hostLine">'+mask(v.speaker)+'<div>'+over('В эфире')+'<b>'+name(v.speaker)+'</b></div>'+duration()+'</div>'+
 '<div class="twistPanel"><div class="heading redzone">'+shot('red','mini')+title('Твоя подстава')+(v.story?btn('story',esc(v.title)+ico('arrow'),'read'):'<p>'+esc(v.title)+'</p>')+'</div>'+
 '<div class="switches">'+v.twists.map((x,i)=>btn('tw'+i,'<i>'+pad(i+1)+'</i><span>'+esc(x.title)+'</span>'+ico(i===v.selected?'check':'bolt'),'sw '+(i===v.selected?'picked':''))).join('')+'</div>'+
 '<div class="twText">'+esc(v.twists[v.selected].text)+'</div></div><div class="bottom">'+btn('fire','Отправить подставу','cta hot',true)+'<p class="note auto"></p></div>';
}
// Разряд в прямом эфире. Три световые схемы соответствуют вариантам подставы.
function strike(){
 if(v.art.startsWith('twist'))return shot(v.art,'big');
 const bg=['studio','hall','red'][v.selectedArt];
 const rays=Array.from({length:44},(_,i)=>{
  const w=(i*17)%6+1,r=65+((i*73)%106);
  return '<path transform="rotate('+i*137.5+')" d="M'+r+' 0 l'+(24+i%11*6)+' '+w+' -'+(8+(i%7)*3)+' '+(-w*2)+'Z" fill="'+['#ff278d','#ffd7b1','#ff87c0','#ffe491'][i%4]+'" opacity="'+(.25+i%5*.14)+'"/>';
 }).join('');
 const bolt='M-10 -87 60 -87 10 -16 55 -16 -37 85 -12 12 -52 12Z';
 return '<div class="shot big flash art'+v.selectedArt+'">'+img(bg)+
 '<svg aria-hidden="true" viewBox="-200 -110 400 220"><defs>'+
 '<linearGradient id="goldBolt" x1="0%" y1="0%" x2="46%" y2="100%"><stop stop-color="#fff5a8"/><stop offset=".24" stop-color="#ffbe30"/><stop offset=".34" stop-color="#fffadb"/><stop offset=".52" stop-color="#ffcb4b"/><stop offset=".67" stop-color="#f46520"/><stop offset="1" stop-color="#fff3a7"/></linearGradient>'+
 '<radialGradient id="flare"><stop stop-color="#fff7a2"/><stop offset=".25" stop-color="#ff4c53"/><stop offset=".55" stop-color="#ff076d" stop-opacity=".73"/><stop offset="1" stop-color="#f1007d" stop-opacity="0"/></radialGradient></defs>'+
 '<ellipse rx="196" ry="123" fill="url(#flare)"/><ellipse rx="200" ry="6" fill="url(#flare)"/>'+rays+
 '<g transform="translate(-4 -10) rotate(4)"><path d="'+bolt+'" fill="#aa2b29" transform="translate(6 6)" stroke="#ff8d38" stroke-width="2"/><path d="'+bolt+'" fill="url(#goldBolt)" stroke="#fff4b6" stroke-width="2.5"/><path d="M-10 -87 -1 -72 -39 3 -52 12Z M-12 12 -1 4 -37 85Z" fill="#fffac4"/><path d="M60 -87 -1 -72 -10 -87Z M10 -16 -5 -8 55 -16Z" fill="#fff"/><path d="M55 -16 -1 4 -37 85Z" fill="#ffb629" opacity=".6"/></g></svg></div>';
}
function takeover(){
 return '<div class="broadcast">'+badge('<i></i>В эфире','air')+duration()+'</div>'+
 '<div class="interrupt">'+strike()+'<div class="flag">'+ico('bolt')+'ПОДСТАВА</div></div>'+
 '<div class="heading '+(v.hit.title.length>12?'wideTitle':'')+'">'+title(esc(v.hit.title))+'<p class="twistCopy">'+esc(v.hit.text)+'</p></div>'+
 '<div class="record">'+wave()+'<b>Продолжай говорить</b></div>'+btn('dismiss','К таймеру '+ico('arrow'),'outline');
}
function speech(){
 if(v.sender&&!v.hit)return control();
 if(showHit)return takeover();
 const s=secs(v.until),bot=v.players[v.speaker].bot;
 return spotlight()+shotTitle()+'<div class="leadText">'+over(mine()?'Твой выход':'Сейчас говорит')+title(mine()?'Микрофон твой':name(v.speaker))+'</div>'+dial(s)+
 '<div class="prompt">'+(v.story?btn('story',esc(v.title)+ico('arrow'),'read'):'<b>'+esc(v.title)+'</b>')+
 '<p>'+(mine()?esc(v.task[0].toUpperCase()+v.task.slice(1)):bot?'Тестовый игрок. Открой ситуацию и попробуй выступить за него.':'Слушай выступление. Голосование начнётся после последнего выхода.')+'</p></div>'+
 (mine()?sub():'')+
 (v.hit?btn('hit',ico('bolt')+(v.sender?'Отправлено · ':'Подстава · ')+esc(v.hit.title),'outline'):v.twists?btn('insider','Подсказка инсайдера','outline'):'')+
 '<div class="safeNote">'+over('Подстав больше нет')+'</div>';
}
function recap(){
 const n=v.speaker,a=v.line[v.index+1];
 return shot('hall','medium')+'<div class="heading">'+over('Выход '+(v.index+1)+' из '+v.line.length)+title('Время вышло')+'</div>'+
 '<div class="row lead">'+mask(n)+'<b>'+name(n)+'</b></div>'+info(esc(v.title),v.performed?'Подстава — «'+esc(v.hit.title)+'».':'Выступления не было. Игрок получит 0 очков.')+
 (a!=null?'<p>Следующий выход — <b>'+name(a)+'</b></p>':'<p>Все выходы завершены. Пора выбрать лучшую импровизацию.</p>')+
 ready(a==null?'К голосованию':'Следующий выход')+((isHost()||mine())&&v.performed?btn('absent','Выступления не было','link'):'');
}
function voting(){
 const options=ids().filter(i=>i!==v.self&&v.titles[i]);
 return '<div class="heading">'+badge(ico('lock')+'Тайное голосование','blue')+title(locked()?'Голос принят':'Кому ты поверил?')+'<p>'+(locked()?'Дожидаемся остальных игроков.':options.length?'Выбери лучшую импровизацию.':'Нет других выступивших игроков.')+'</p></div>'+
 (locked()?shot('prize','winArt')+status():'<div class="voters">'+options.map(i=>btn('vote'+i,mask(i)+'<span><b>'+name(i)+'</b><small>'+esc(v.titles[i])+'</small></span><i>'+(choice===i?ico('check'):'')+'</i>','candidate '+(choice===i?'picked':''))).join('')+'</div><div class="bottom">'+
 (options.length?btn('voteNow','Отдать голос','cta',choice<0):'')+btn('pass','Воздержаться',options.length?'link':'cta')+'</div>');
}
function results(){
 return shot('prize','winArt')+'<div class="heading">'+over('Итоги выступлений')+title('Эфир окончен')+'</div>'+
 '<div class="resultList">'+v.result.map(({i,count,place,gain})=>'<div class="row '+(gain===10?'lead':'')+'"><i>'+(place?pad(place):'—')+'</i>'+mask(i)+'<span><b>'+name(i)+mark(i)+'</b><small>'+(place?count+(count===1?' голос':count>=2&&count<=4?' голоса':' голосов'):'Без выступления')+'</small></span><strong>+'+gain+'</strong>'+crest+'</div>').join('')+'</div>'+
 ready(window.ImprovSolo?'Ещё раз':'Продолжить шоу');
}
function menu(h,body){
 pop.innerHTML=btn('close',ico('close')+'<span class="sr">Закрыть</span>','x')+'<h2>'+esc(h)+'</h2>'+body;
 if(!pop.open)pop.showModal();pop.scrollTop=0;
}
const sendChoice=(op,n)=>send(op,{choice:n});
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;
 e.stopPropagation();
 const a=b.dataset.a,n=Number(a.replace(/\D/g,''));
 if(sound){audio.unlock();audio.cue('tap')}
 if(a==='sound'){actions.sound();audio.scene(v.step,sound);last='';return}
 if(a==='close')return pop.close();
 if(a==='menu')return menu('Выкручивайся!',
   btn('rank','Очки шоу','menuItem')+btn('effect','Мои модификаторы','menuItem')+
   (isHost()&&v.until===null?btn('force','Продолжить за всех','menuItem'):'')+
   (window.ImprovSolo?btn('speed','Скорость тренировки · ×'+window.ImprovSolo.speed(),'menuItem'):'')+
   btn('leave',window.ImprovSolo?'Начать заново':'Выйти из комнаты','menuItem'));
 if(a==='speed'){window.ImprovSolo.toggle();last='';return pop.close()}
 if(a==='leave'){pop.close();return actions.leave()}
 if(a==='story')return menu(v.title,story(v.story)+task(v.task)+(mine()?sub():''));
 if(a==='hit')return menu(v.hit.title,'<p>'+esc(v.hit.text)+'</p>');
 if(a==='insider')return menu('Инсайдер',insider());
 if(a==='rank')return menu('Очки шоу',ids().sort((i,j)=>points(j)-points(i)).map(i=>'<div class="who">'+mask(i)+'<b>'+name(i)+'</b><span>'+points(i)+'</span></div>').join('')+'<p>За первые три места дают 10, 7 и 5 очков. Остальные получают 2, в том числе выступившие без голосов. Без выступления — 0.</p>');
 if(a==='effect')return menu('Мои модификаторы',effect()||'<p>Ты сохранил влияние.</p>');
 if(a==='cash')return menu('Влияние','<p>У тебя '+balance()+' из 8. После испытания каждый получает 1 влияние до максимума в 8.</p>');
 if(a==='dismiss'){dismissed=true;last='';return}
 if(a==='force'||a==='absent')return menu(a==='force'?'Продолжить за всех?':'Выступления не было?',
  '<p>'+(a==='absent'?name(v.speaker)+' получит 0 очков и не попадёт в список для голосования.':v.step==='vote'?'Кто ещё не проголосовал, воздержится.':v.step==='pick'?'Откроется первая ситуация.':'Все игроки перейдут дальше.')+'</p>'+btn('ok'+a,'Подтвердить')+btn('close','Отмена','link'));
 if(pending())return;
 if(a.startsWith('ok')){pop.close();return send(a.slice(2),{confirm:true})}
 if(a==='first'||a==='last'){slot=a;last='';return}
 if(a==='ready')return send('ready',{slot});
 if(a.startsWith('pick'))return sendChoice('choose',n);
 if(a.startsWith('tw'))return sendChoice('arm',n);
 if(a==='fire')return sendChoice('fire',v.selected);
 if(a==='voteNow'||a==='pass')return sendChoice('vote',a==='pass'?-1:choice);
 if(a.startsWith('vote')){choice=n;last=''}
}
const views={rules:[3,rules],queue:[4,lineup],pick:[5,choose],prep:[5,prep],talk:[6,speech],recap:[4,recap],vote:[13,voting],results:[14,results]};
function stop(){
 root=null;last=phase='';previousSec=-1;refreshAt=0;audio.stop();
}
function tick(host,state,round,post,busy){
 v=state;q=round;send=post;pending=busy;
 if(root!==host){
  root=host;root.innerHTML='<style>'+window.ImprovStyle+'</style><div class="studio"></div><main id="box"><div id="stage"></div></main><dialog id="impModal"></dialog>';
  frame=$('#stage');pop=$('#impModal');
  $('.studio').style.setProperty('--studio','url("'+window.CrisisImages.studio+'")');
  root.addEventListener('click',click);
 }
 audio.scene(v.step,sound);
 const swap=phase!==v.phase,remaining=secs(v.until);
 if(swap){phase=v.phase;dismissed=false;choice=-1;slot='';previousSec=-1;refreshAt=0}
 const reveal=v.step==='talk'&&mine()&&v.hit&&!dismissed&&now()<v.sentAt+12500;
 const impact=!!reveal&&!showHit,resetScroll=showHit&&!reveal;
 showHit=!!reveal;
 const sig=[v.phase,sound,v.ready.join(),v.performed,v.selected,v.hit?.title,showHit,isHost(),window.ImprovSolo?.speed()].join('|');
 if(sig!==last){
  const fresh=swap||impact;
  if(fresh){if(pop.open)pop.close();audio.cue(impact?'hit':v.step)}
  const [page,view]=views[v.step],red=v.step==='talk'&&v.sender&&!v.hit;
  const timer=mine()&&['prep','pick'].includes(v.step)&&v.until;
  const old=frame.scrollTop,previousPanel=$('.twistPanel')?.scrollTop||0;
  frame.className='p'+(showHit?11:red?9:page)+(red||showHit?' alert':'')+(fresh?' enter':'')+' '+v.step;
  frame.innerHTML=header()+(timer?'<div class="topTime">'+(v.step==='prep'?'Подготовка':'Выбор ситуации')+duration()+'</div>':'')+'<section>'+view()+'</section>'+
    (window.ImprovSolo?.speed()>1?'<div class="speedFlag">Тренировка ×10</div>':'');
  frame.scrollTop=fresh||resetScroll?0:old;
  if(red&&!fresh){
   const panel=$('.twistPanel');
   panel.scrollTop=previousPanel;
   if(last && panel.scrollHeight>panel.clientHeight)panel.scrollTop=panel.scrollHeight-panel.clientHeight;
  }
  last=sig;
 }
 if(v.until!==null){
  if(previousSec!==remaining){
   if(previousSec>0&&remaining>0&&remaining<=3)audio.cue('tick');
   previousSec=remaining;
  }
  const time=$('time');if(time)time.textContent=clock(remaining);
  const circle=$('.circ');
  if(circle)circle.style.setProperty('--angle',Math.max(0,Math.min(360,(v.until-now())*360/120000))+'deg');
  frame.classList.toggle('safe',v.step==='talk'&&remaining<=55);
  frame.classList.toggle('urgent',remaining<=5);
  const fire=$('[data-a="fire"]');
  if(fire){
   const delay=secs(v.openAt),left=secs(v.autoAt);
   fire.disabled=!!delay||!left||!!pending();
   const label=delay?'Через '+clock(delay):left?'Отправить подставу':'Время вышло';
   if(fire.textContent!==label)fire.innerHTML=ico(delay?'lock':'bolt')+label;
   $('.auto').textContent='Автоотправка через '+clock(left);
  }
  if((remaining===0||fire&&now()>=v.autoAt)&&!pending()&&Date.now()>refreshAt){refreshAt=Date.now()+320;sync()}
 }
}
return {stop,tick};
})();
