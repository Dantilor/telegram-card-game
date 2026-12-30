window.FinaleStage=(()=>{
 const art=window.FinalArt,sfx=window.FinaleSound;
 const names=['Слава','Власть','Корона'],bets=['Холодный расчёт','Ва-банк','Безумие амбиций'];
 const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const btn=(act,text,css='',disabled=false)=>`<button data-f="${act}" class="${css}" ${disabled?'disabled':''}>${text}</button>`;
 const img=(k,c='')=>`<img alt="" draggable="false" class="${c}" src="${art[k]}">`;
 const label=t=>`<div class="label">${t}</div>`;
 const hint=t=>`<p>${t}</p>`;
 const cap=t=>`<h2 class="gold">${t}</h2>`;
 const indexes=[0,1,2],signed=n=>n>0?'+'+n:String(n);
 let lastGo=-Infinity,host,root,v,opt,sky,key,signature,pending=false,modal='',draft,focus,kind,error='',fresh;
 const me=()=>v.players[v.self];
 let page=0,helpPage=0,display='',film=null,filmFrame=0,winningAt=0,lastRender='';
 const D=FinaleDirector,reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const now=()=>opt.clock?opt.clock():Date.now();
 const elapsed=()=>Math.max(0,(now()-film.at)/1000);

 const scoreWord=n=>D.points(n)+' шоу';
 const crest=p=>'<div class="crest">'+img('crest','metal')+img('mask'+p.avatar,'face')+'<i></i></div>';
 function nameSize(name){
   const ctx=document.createElement('canvas').getContext('2d');
   ctx.font='700 100px Oswald,sans-serif';
   const len=ctx.measureText(name.toUpperCase()).width/100;
   return Math.min(14,86/(.35+Math.max(len,name.length*.61)))
 }
 const hero=t=>'<h1 class="hero gold">'+t+'</h1>';
 const slider=(j,total)=>'<div class="track">'+Array.from({length:total},(_,k)=>'<i class="'+(k<=j?'on':'')+'"></i>').join('')+'</div>';
 function mount(){
   host=document.createElement('div');host.id='grandFinale';document.body.appendChild(host);
   root=host.attachShadow({mode:'open'});
   root.innerHTML='<style>'+window.FinalStyle+'</style><div class="hall"></div><canvas aria-hidden="true"></canvas><div class="viewport"><section></section></div><div class="overlay"></div>';
   const stage=root.querySelector('.hall');
   stage.style.setProperty('--land','url("'+art.arena+'")');
   stage.style.setProperty('--tall','url("'+art.arenaTall+'")');
   root.addEventListener('click',click);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal){modal='';overlay()}});
   sky=window.FinaleSky(root.querySelector('canvas'),'launch')
 }
 function stop(){
   if(!host)return;
   cancelFilm();sky.stop();sfx.stop();host.remove();root=host=key=signature=null;pending=false;modal='';lastGo=-Infinity;lastRender=''
 }
 function cancelFilm(){
   if(filmFrame)cancelAnimationFrame(filmFrame);
   filmFrame=0;film=null
 }
 function track(gesture=false){
   if(!opt.sound){sfx.stop();return}
   if(display==='launch'&&!gesture&&!opt.started)return;
   const c=film?.type||(display==='champion'?'encore':'eclipse');
   sfx.play(true,c,opt.context,film?elapsed():display==='champion'?D.victoryCue+(now()-winningAt)/1000:0,film?.plan)
 }
 function showScreen(k,offset=0){
   display=k;fresh=true;lastRender='';modal=error='';
   sky.change(k,offset,film?.plan);track();render()
 }
 function finishFilm(){
   const victory=film.type==='encore';
   cancelFilm();
   if(victory){
     winningAt=now();
     showScreen('champion')
   }else{page=0;showScreen('guide')}
 }
 function filmTick(){
   if(!film)return;
   const t=elapsed(),cut=D.frame(film.type,t,film.plan);
   if(cut.done){finishFilm();return}
   if(cut.index!==film.index){
     film.index=cut.index;
     const reel=root.querySelector('.reel');
     reel.innerHTML=cut.scene?awards(cut.scene):shot(film.type,cut.index);
     if(cut.scene)reel.style.setProperty('--late','-'+cut.local.toFixed(3)+'s');
   }
   const part=cut.scene?.name;
   const peak={sealed:.52,hidden:.25,rank:1,duel:.88,pulse:.67,question:.16,silence:0}[part]??(cut.index===0?.34:.98);
   const f=Math.min(1,cut.local/.145,Math.max(0,(cut.span-cut.local)/.23));
   root.querySelector('.reel').style.opacity=String(f);
   root.querySelector('.house').style.opacity=String(1-f*peak);
   filmFrame=requestAnimationFrame(filmTick)
 }
 function screenFilm(type,lag=0){
   cancelFilm();
   const plan=type==='encore'?D.edit(v.players):null;
   const limit=plan?.end??D.breaks[type].at(-1);
   if(reduce||lag>=limit){
     film={type};finishFilm();return
   }
   film={at:now()-lag*1000,type,index:-1,plan};
   showScreen(type,lag);filmTick()
 }
 function tick(data,options){
   if(!data)return;
   v=data;opt=options;
   const sig=JSON.stringify([v,opt.host,opt.sound,opt.run]);
   if(sig===signature)return;
   signature=sig;
   const next=opt.run+'-'+v.step;
   if(!host)mount();
   if(key!==next){
     key=next;draft=[];focus=0;kind=-1;page=0;cancelFilm();error=modal='';
     if(v.step==='intro'){
       if(v.locked){page=4;showScreen('guide')}
       else if(opt.solo)showScreen('launch');
       else screenFilm('overture',Math.max(0,(now()-(opt.startAt||now()))/1000));
       return
     }
     if(v.step==='crown'){
       screenFilm('encore',Math.max(0,(now()-(v.crownTime||now()))/1000));return
     }
     display=v.step;fresh=true;sky.change(display);sfx.cue(v.step)
   }
   if(v.locked&&v.submitted){
     draft=v.submitted.slice();if(v.step==='bet')kind=draft.length
   }
   track();
   if(film){root.querySelector('.movieAudio').innerHTML=speaker();return}
   render()
 }
 function seat(j,content=''){
   return `<div class="seat s${j}" style="--j:${j}">${img('seat'+j,'chair')}${content}<div class="seatname">${names[j]}</div></div>`
 }
 function name(p){
   return `<span class="person">${img('mask'+p.avatar)}<span>${safe(p.name)}${p===me()?'<small> · ты</small>':''}</span></span>`
 }
 function card(x,c=''){return `<span class="card ${c}">${x??'?'}</span>`}
 function speaker(){
   return btn('sound','<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6 M19 6q6 6 0 12"/>'+(opt.sound?'':'<path d="M3 3l18 18"/>')+'</svg><span class="sr">'+(opt.sound?'Выключить':'Включить')+' звук</span>','circle')
 }
 const guideButton=()=>btn('help','<svg viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>Правила','pill manual');
 function top(){
   const count=v.players.length,playing=!['launch','guide','champion','summary'].includes(display);
   const exit=opt.solo?btn('restart','↺ Заново','pill'):btn('leave','‹ Выйти','pill');
   const left=display==='launch'?btn('count',count+' '+(count<5?'игрока':'игроков')+'  ⌄','pill'):playing?guideButton():exit;
   const wallet=['champion','summary','launch'].includes(display)?'':btn('ranking',img('crown')+me().score+' '+img('token0')+me().influence,'pill wallet');
   return '<nav>'+left+'<div class="brand">НЕ ПО ПРАВИЛАМ</div><div>'+wallet+speaker()+'</div></nav>'
 }
 function launch(){
   return label('Гранд-финал')+hero('Последний козырь')+'<div class="trinity debut">'+indexes.map(j=>seat(j)).join('')+'</div>'
 }
 function gallery(ps,which,crowned=false){
   return '<div class="parade n'+ps.length+'" style="--n:'+ps.length+'">'+ps.map((p,i)=>
    '<div style="--i:'+i+';--len:'+Math.max(1,p.name.length)+'">'+(crowned?crest(p):'<div class="medal">'+img('mask'+p.avatar)+'</div>')+'<strong>'+safe(p.name)+'</strong>'+(which?'<b>'+which(p)+'</b>':'')+'</div>').join('')+'</div>'
 }
 function shot(type,i){
   if(type==='overture'){
     if(i===0)return '<div class="motto"><span>Сегодня</span><span>победа важнее</span><span class="gold">принципов.</span></div>';
     if(i===1)return label('Счёт перед финалом')+gallery([...v.players].sort((a,b)=>b.base-a.base),p=>p.base);
     if(i===2)return label('Три престола')+'<div class="trinity">'+indexes.map(j=>seat(j)).join('')+'</div>';
     return label('Не по правилам')+hero('Последний<br>козырь')+'<div class="lineStar">✦</div>'
   }
 }
 function seal(){
   return '<div class="envelope" aria-hidden="true"><div class="fold"></div><div class="flap"></div><div class="signet">'+img('crown')+'</div></div>'
 }
 const pulseLine=()=>'<div class="heartbeat" aria-hidden="true"><svg viewBox="0 0 360 44"><path d="M0 24H107L115 20 122 24H139L146 31 155 2 165 42 174 15 181 24H207L213 28 221 9 228 33 234 24H360"/></svg></div>';
 function awards(scene){
   const {name:k,group,place,gap}=scene;
   const wrap=(cls,content)=>'<div class="award '+cls+'">'+content+'</div>';
   const titlePlace=n=>n+'-е место';
   if(k==='sealed')return wrap(k,label('Не по правилам')+seal()+hero('Итоги шоу'));
   if(k==='hidden')return wrap(k+(place===3?' bronze':''),'<div class="ordinal"><span>'+place+'</span><i></i><i></i></div>'+label('Место')+pulseLine());
   if(k==='rank'){
     const p=group[0],single=group.length===1;
     const detail=single?'<div class="receipt"><span>'+p.base+' до финала</span><strong>+'+p.reward.bonus+' за финал</strong></div>'+hint(betText(p)):'';
     return wrap(k+(place===3?' bronze':''),label(titlePlace(place))+gallery(group,x=>scoreWord(x.score))+detail)
   }
   if(k==='duel')return wrap(k,label('За корону борются')+gallery(group)+pulseLine());
   if(k==='pulse'){
     const clue=gap?'<div class="clue">Разрыв между первым и вторым местом<strong>'+D.points(gap)+'</strong></div>':'<div class="clue">Последняя ставка учтена<strong>Чья корона?</strong></div>';
     return wrap(k,label('Не по правилам')+gallery(group)+clue+pulseLine())
   }
   if(k==='question')return wrap(k,img('crown','secretCrown')+hero('И корону<br>забирает…'));
   return ''
 }
 function guide(j){
   const ex=(x,y)=>'<div class="ex">'+card(x)+'<b>+</b>'+card(y)+'<b>=</b><strong>'+(x+y)+'</strong></div>';
   const artRow='<div class="trinity lessonSeats">'+indexes.map(i=>seat(i)).join('')+'</div>';
   const pages=[
    ['Забери корону',artRow,
     'У каждого есть шесть карт от <b>1 до 6</b>. На каждый престол ты положишь по две карты, одну сейчас и одну позже.',
     'За места на престолах ты получишь очки. Они прибавятся к счёту шоу. У кого в сумме больше всех, тот победил.'],
    ['Первый ход','<div class="sample">'+indexes.map((i)=>'<div class="s'+i+'">'+img('seat'+i)+card([2,4,5][i])+'<b>'+names[i]+'</b></div>').join('')+'</div>',
     'Нажми на престол, затем на карту. Положи так по одной карте на каждый престол. Когда все закончат, эти карты откроются одновременно.',
     '<b>Переворот.</b> Когда увидишь чужие карты, можешь поменять две свои местами за <b>2 влияния</b> или оставить всё как есть.'],
    ['Выбери ставку',wagerList(false),wagerNote,''],
    ['Последний ход','<div class="sumExample">'+img('seat2')+ex(5,6)+'</div>',
     'Разложи три оставшиеся карты по одной на каждый престол. <b>Две карты складываются.</b> Чья сумма выше, тот занимает место выше.',
     'Допустим, ты положил на Корону 5, а потом 6. Твоя сила — <b>11</b>. У соперника 4 и 6, его сила — 10. Ты впереди.'],
    ['Как считают очки','<div class="prizeGrid"><span>Престол</span><span>1-е</span><span>2-е</span><span>3-е</span>'+v.prizes.map((row,i)=>'<strong class="s'+i+'">'+names[i]+'</strong>'+row.map(x=>'<b>'+(x?'+'+x:'0')+'</b>').join('')).join('')+'</div>',
     (v.players.length===3?'При игре втроём третье место даёт 0 очков. ':'За места ниже третьего — 0. ')+'При ничьей очки за занятые места делятся поровну с округлением вниз. Двое первых на Власти получат по <b>5</b> вместо 6 и 4.',
     'Сложим награды трёх престолов и учтём ставку. За финал можно получить <b>от 0 до 24 очков</b>. Ранее набранные очки останутся у тебя. При общем равенстве лидеры делят победу.']
   ];
   const [title,visual,one,two]=pages[j];
   return label('Правила финала · 0'+(j+1)+' / 05')+slider(j,5)+cap(title)+'<div class="lessonVisual">'+visual+'</div>'+hint(one)+(two?hint(two):'')
 }
 const wagerNote='<b>Важно!</b> Все ставки влияют только на очки финала. Заработанные ранее очки остаются у тебя.';
 function ambition(n){
   if(n===3)return 'На одном займи первое место, на втором — первое или второе. Ничьи не засчитываются.';
   if(n===4)return 'На одном победи единолично. На другом займи первое или второе место, можно вничью.';
   return 'На одном займи первое место, на другом войди в '+(n>=7?'тройку':'двойку')+'. Ничьи засчитываются.';
 }
 function wagerCard(j,selectable=false){
   const [risk,task,win,loss]=[
     ['Без риска','Заверши все ходы самостоятельно, без автоходов.','Награда — +'+v.safeBonus+' очка.','Штрафа за неудачу нет.'],
     ['Высокий риск','Выбери один престол, на котором рассчитываешь занять первое место.','Победишь единолично — +7 очков.','Проиграешь или разделишь первое место — −5 очков.'],
     ['Максимальный риск','Выбери два престола. '+ambition(v.players.length),'Выполнишь оба условия — +12 очков.','Ошибёшься хотя бы на одном — потеряешь все очки за финал.']
   ][j];
   const content='<span class="riskLevel">'+risk+'</span><strong>'+bets[j]+'</strong>'+
     '<span class="wagerTask">'+task+'</span><span class="winLine">'+win+'</span><span class="lossLine">'+loss+'</span>';
   const cls='wagerCard risk'+j;
   return selectable?btn('bet'+j,content,cls):'<div class="'+cls+'">'+content+'</div>';
 }
 function wagerList(selectable){
   return '<div class="wagerList">'+hint('После переворота выбери одну из трёх ставок. Соперники узнают о твоём выборе только при подведении итогов.')+
    indexes.map(j=>wagerCard(j,selectable)).join('')+'</div>';
 }
 function hand(last){
   const p=me();
   return label(last?'IV  ·  Последний ход':'I  ·  Первый ход')+cap(last?'Последний козырь':'Первые три карты')+
     hint(last?'К каждой открытой карте добавь одну из трёх оставшихся.' : 'Выбери престол и положи на него карту. Три карты оставь на последний ход.')+
     (last?`<div class="stake">Твоя ставка · ${betText(p)}</div>`:'')+
     '<div class="slots">'+indexes.map(j=>btn('slot'+j,seat(j)+`<div class="payout">${v.prizes[j].join(' / ')}</div><div class="pair">${last?card(p.first[j],'old'):''}${card(draft[j],draft[j]?'':'empty')}</div>`,'slot '+(focus===j?'selected':''))).join('')+'</div>'+
     '<div class="hand">'+v.available.map(x=>btn('card'+x,card(x),draft.includes(x)?'used':'')).join('')+'</div>'+
     hint(draft.filter(Boolean).length===3?'Нажми на карту у престола, чтобы вернуть её в руку.':'Выбери карту для престола «'+names[focus]+'».')
 }
 function matrix(changes=false){
   return '<div class="matrix panel"><div class="row"><small>Игрок</small>'+names.map((n,j)=>'<small class="s'+j+'">'+n+'</small>').join('')+'</div>'+v.players.map(p=>
     '<div class="row '+(p===me()?'mine':'')+'">'+name(p)+p.first.map((x,j)=>{
       let a=changes?p.swap:v.step==='swap'&&p===me()?draft:[];
       const paired=a.includes(j),y=paired&&a.length===2?p.first[a.find(i=>i!==j)]:x;
       return '<b class="'+(paired?'lit':'')+'">'+(x===y?x:'<small>'+x+' → </small>'+y)+'</b>'
     }).join('')+'</div>').join('')+'</div>'
 }
 function swap(){
   const can=me().influence>=2;
   return label('II  ·  Открытые карты')+cap('Переворот')+hint(can?'Поменяй две свои карты местами за 2 влияния или оставь всё как есть.':'Для обмена нужно 2 влияния. Твои карты остаются на месте.')+matrix()+
    (can?'<div class="choices">'+names.map((n,j)=>btn('pick'+j,n,'s'+j+(draft.includes(j)?' chosen':''))).join('')+'</div>':'')
 }
 function changes(){
   const n=v.players.filter(p=>p.swap.length).length;
   return label('II  ·  Решения приняты')+cap(n?'Расклад изменился':'Все при своих')+hint(n?'Золотом отмечены карты, которые поменялись местами.':'Никто не стал менять карты.')+matrix(true)
 }
 function betText(p){return bets[p.bet.length]+(p.bet.length?' · '+p.bet.map(j=>names[j]).join(' и '):'')}
 function bet(){
   return label('III  ·  Тайный выбор')+cap('Ставка на судьбу')+(kind<0?
     wagerList(true)+hint(wagerNote)+btn('cards','Посмотреть расклад','link'):
     wagerCard(kind)+matrix()+(kind?hint('Выбери '+(kind===1?'один престол':'два престола'))+'<div class="choices">'+names.map((n,j)=>btn('pick'+j,n,'s'+j+(draft.includes(j)?' chosen':''))).join('')+'</div>':'')+hint('После подтверждения ставку изменить нельзя.'))
 }
 function reveal(j){
   const sorted=[...v.players].sort((a,b)=>a.results[j].rank-b.results[j].rank);
   const leaders=sorted.filter(p=>p.results[j].rank===1);
   const headline=leaders.length===1?safe(leaders[0].name)+' · первое место':'Первое место делят '+leaders.length+' из '+v.players.length;
   return label('Раскрытие  ·  0'+(j+1)+' / 03')+`<div class="relic s${j}">${img('seat'+j)}</div>`+cap(names[j])+'<div class="prince">'+headline+'</div>'+
     '<div class="panel">'+sorted.map((p,i)=>{
       const r=p.results[j];
       return `<div class="row result ${r.rank===1?'lit':''}" style="--i:${i}"><small>${r.rank}</small>${name(p)}<span>${p.first[j]} + <b class="flip">${p.last[j]}</b> = ${r.total}</span><b>+${r.gain}</b></div>`
     }).join('')+'</div>'
 }
 function verdict(){
   return label('Три престола разыграны')+seal()+cap('Счёт запечатан')+hint('Ставки учтены. Объявим места по очереди, начиная с последнего.')+'<div class="myWager">Твоя ставка · '+betText(me())+'</div>'
 }
 function ranking(final){
   if(final)return '<div class="panel board"><div class="row boardRow"><small>№</small><small>Игрок</small><small>До</small><small>Финал</small><small>Итог</small></div>'+D.standings(v.players).sorted.map((p,i)=>{
     const rank=1+v.players.filter(x=>x.score>p.score).length;
     return '<div class="row boardRow place'+rank+(p===me()?' mine':'')+'" style="--j:'+i+'"><b class="place">'+rank+'</b>'+name(p)+'<span>'+p.base+'</span><span class="ok">+'+p.reward.bonus+'</span><b>'+p.score+'</b></div>'
   }).join('')+'</div>';
   return '<div class="panel"><div class="row totals"><small>Игрок</small><small>Очки</small><small>Влияние</small></div>'+
     [...v.players].sort((a,b)=>b.score-a.score).map(p=>'<div class="row totals '+(p===me()?'mine':'')+'">'+name(p)+'<span>'+p.base+'</span><b class="lit">'+p.influence+'</b></div>').join('')+'</div>'
 }
 function champion(){
   const {winners:ws,duel}=D.standings(v.players),p=ws[0],solo=ws.length===1;
   const lead=solo?crest(p)+'<h1 class="hero gold" style="--name:'+nameSize(p.name)+'vw">'+safe(p.name)+'</h1>':gallery(ws,null,true);
   const silver=solo?duel.filter(x=>x!==p):[];
   const second=silver.length?'<div class="silver"><em>2-е место</em> '+silver.map(x=>safe(x.name)).join(' · ')+' <b>'+silver[0].score+'</b></div>':'';
   return label(solo?'Победитель шоу':'Победители шоу')+lead+'<div class="tally"><strong>'+scoreWord(p.score)+'</strong>'+hint(solo?p.base+' до финала  ·  +'+p.reward.bonus+' за финал':'У каждого победителя')+'</div>'+second
 }
 function summary(){
   return label('Не по правилам')+cap('Итоги шоу')+ranking(true)+
    (v.unlocked?.length&&typeof TITLES!=='undefined'?'<div style="padding:14px 0;color:#ffdc91;text-align:center">'+label(v.unlocked.length===1?'Новый титул':'Новые титулы')+v.unlocked.map(id=>'<strong style="display:block">'+safe(TITLES.find(t=>t.id===id)?.name||'')+'</strong>').join('')+'</div>':'')+
    '<div class="links">'+btn('details','Разбор финала','pill')+btn('replay','↻ Награждение','pill')+'</div>'
 }
 function rulesNav(){
   return btn(page===4?'go':'forward',page===4?'Я готов':'Дальше  →','primary')+(page?btn('prev','‹  Назад','link'):btn('watch','↻  Смотреть вступление','link'))
 }
 function controls(){
   const k=v.step;
   if(display==='launch')return btn('launch','Войти в финал','primary')+'<div class="links">'+btn('read','Правила финала','pill manual')+btn('preview','Награждение ▸','pill')+'</div>';
   if(display==='champion')return btn('totals','Итоги шоу','primary')+btn('replay','↻  Ещё раз','link');
   if(display==='summary')return opt.solo?btn('again','Сыграть ещё','primary'):opt.host?btn('again','Вернуться в комнату','primary'):hint('Ведущий вернёт всех в комнату.');
   if(v.locked)return '<div class="waiting">Готовы '+v.players.filter(p=>p.ready).length+' из '+v.players.length+' · ждём остальных</div>'+btn('waiting','Кто ещё думает?','link')+(k==='intro'?guideButton():'');
   if(display==='guide')return rulesNav();
   const labels={first:'Открыть карты',swap:draft.length?'Обменять за 2 влияния':'Оставить как есть',changes:'Перейти к ставкам',bet:'Подтвердить ставку',last:'Открыть Славу',glory:'Открыть Власть',power:'Открыть Корону',throne:'Подвести итоги',bets:'Вскрыть конверт'};
   const disabled=['first','last'].includes(k)?draft.filter(Boolean).length!==3:k==='swap'?draft.length===1:k==='bet'?draft.length!==kind:false;
   return (k==='bet'&&kind<0?'':btn('go',labels[k],'primary',disabled))+(k==='bet'&&kind>=0?btn('back','‹  Назад','link'):k==='swap'&&draft.length?btn('clear','Отменить выбор','link'):btn('menu','Меню','link'))
 }
 function render(){
   const k=display,section=root.querySelector('section'),vp=root.querySelector('.viewport');
   const lit=film||['launch','champion'].includes(k);
   root.querySelector('.hall').className='hall '+(lit?'bright':'dim');
   vp.className='viewport '+k;
   if(film){
     section.className='movie';
     section.innerHTML='<div class="house"></div><div class="reel"></div><div class="movieAudio">'+speaker()+'</div>'+btn('skip','Пропустить ›','pill skip');
     overlay();return
   }
   const scene={launch,guide:()=>guide(page),first:()=>hand(false),last:()=>hand(true),swap,changes,bet,glory:()=>reveal(0),power:()=>reveal(1),throne:()=>reveal(2),bets:verdict,champion,summary};
   const stamp=k+'-'+page+(k==='bet'?'-'+kind:'');
   if(lastRender===stamp&&k==='champion'){root.querySelector('nav').innerHTML=top().replace(/^<nav>|<\/nav>$/g,'');return}
   const entered=fresh||stamp!==lastRender;lastRender=stamp;
   section.className=entered?'enter':'';
   section.innerHTML=top()+'<main aria-live="polite" '+(v.locked?'inert':'')+'>'+scene[k]()+'</main><footer>'+(error?hint(safe(error)):'')+controls()+'</footer>';
   if(entered)vp.scrollTop=0;fresh=false;
   overlay()
 }
 function overlay(){
   const layer=root.querySelector('.overlay');
   layer.className='overlay'+(modal?' active':'');
   root.querySelector('section').inert=!!modal;
   if(!modal){layer.innerHTML='';return}
   let content='';
   switch(modal){
     case 'count':content=cap('Состав')+hint('Ты и соперники за одним столом')+'<div class="choices">'+[3,4,5,6,7,8].map(n=>btn('count'+n,n,n===v.players.length?'chosen':'')).join('')+'</div>';break;
     case 'leave':case 'restart':content=cap(modal==='leave'?'Покинуть шоу?':'Начать заново?')+hint('Вернуться к текущей игре уже не получится.')+btn('yes','Подтверждаю','primary');break;
     case 'waiting':content=cap('Ждём игроков')+hint(v.players.filter(p=>!p.ready).map(p=>safe(p.name)).join(', '))+(opt.host&&v.step!=='intro'?btn('force','Завершить этап','link'):'');break;
     case 'force':content=cap('Завершить этап?')+hint('За тех, кто ещё думает, ход сделает игра. При автоходе пропадёт бонус за «Холодный расчёт».')+btn('yes','Завершить этап','primary');break;
     case 'ranking':content=cap('Счёт шоу')+ranking(v.step==='crown');break;
     case 'cards':content=cap('Расклад')+matrix();break;
     case 'details':content=cap('Карты и ставки')+v.players.map(p=>'<div class="panel detail">'+name(p)+hint(betText(p))+p.results.map((r,j)=>'<div>'+names[j]+' · '+p.first[j]+' + '+p.last[j]+' = '+r.total+' · место '+r.rank+' · +'+r.gain+'</div>').join('')+hint('Престолы '+p.reward.sum+' · ставка '+signed(p.reward.delta)+' · итог +'+p.reward.bonus)+'</div>').join('');break;
     case 'menu':content=cap('Меню финала')+guideButton()+btn('ranking','Счёт шоу','pill')+(opt.solo?btn('restart','Начать заново','pill'):btn('leave','Выйти из комнаты','pill'));break;
     case 'help':content='<div class="guideContent">'+guide(helpPage)+'</div><div class="links">'+(helpPage?btn('helpPrev','‹ Назад','pill'):'')+btn(helpPage===4?'close':'helpNext',helpPage===4?'К игре':'Дальше →','pill manual')+'</div>';break;
   }
   layer.innerHTML='<aside role="dialog" aria-modal="true" aria-label="Финал">'+btn('close','×<span class="sr">Закрыть</span>','dismiss')+content+(modal==='help'?'':btn('close','Назад','link'))+'</aside>';
   layer.scrollTop=0;
   layer.querySelector?.('button')?.focus?.({preventScroll:true})
 }
 async function send(choice,force=false){
   if(pending||!host)return;
   pending=true;const old=host;
   try{await opt.send({step:v.step,choice:choice.slice(),...(force?{force:true,confirm:true}:{})})}
   catch(e){if(host===old){error=e.message;render()}}
   finally{if(host===old)pending=false}
 }
 function click(e){
   const b=e.target.closest('button[data-f]');if(!b||b.disabled||pending)return;
   e.stopPropagation();
   const a=b.dataset.f,n=Number(a.slice(-1));
   if(a==='sound'){opt.volume();return}
   if(a==='skip'&&film){
     if(film.type==='encore')sfx.stop();
     finishFilm();return
   }
   if(film)return;
   if(a==='preview'&&opt.solo&&display==='launch'){opt.preview();return}
   if(a==='launch'||a==='watch'){screenFilm('overture');return}
   if(a==='read'){page=0;showScreen('guide');return}
   if(a==='replay'){sfx.stop();screenFilm('encore');return}
   if(a==='totals'){showScreen('summary');return}
   track(true);
   if(a==='helpPrev'||a==='helpNext'){
     helpPage=Math.max(0,Math.min(4,helpPage+(a==='helpPrev'?-1:1)));overlay();sfx.cue('tap');return
   }
   if(a==='help')helpPage=0;
   if(a==='forward'||a==='prev'){
     if(Date.now()-lastGo<260)return;
     lastGo=Date.now();page=Math.max(0,Math.min(4,page+(a==='prev'?-1:1)));
     sfx.cue('tap');render();return
   }
   if(a==='go'){if(v.step==='intro'&&(page!==4||display!=='guide'))return;if(Date.now()-lastGo<460)return;lastGo=Date.now();send(draft);return}
   sfx.cue('tap');
   if(['menu','help','ranking','count','leave','restart','details','cards','waiting','force','close'].includes(a)){modal=a==='close'?'':a;overlay();return}
   if(a==='yes'){
     const prev=modal;modal='';overlay();
     if(prev==='force')send([],true);else if(prev==='leave')opt.leave();else opt.again();
     return
   }
   if(a==='again'){if(Date.now()-lastGo<750)return;opt.again();return}
   if(a.startsWith('count')){modal='';opt.again(n);return}
   if(v.locked)return;
   if(a.startsWith('slot')){focus=n;draft[n]=null}
   if(a.startsWith('card')){
     const old=draft.indexOf(n);
     if(old>=0){draft[old]=null;focus=old}
     else{draft[focus]=n;const free=indexes.find(i=>!draft[i]);focus=free??((focus+1)%3)}
   }
   if(a==='back'||a==='clear'){draft=[];kind=-1}
   if(a.startsWith('bet')){kind=n;draft=[]}
   if(a.startsWith('pick')){
     if(draft.includes(n))draft=draft.filter(x=>x!==n);
     else{if(draft.length===(v.step==='swap'?2:kind))draft.shift();draft.push(n)}
   }
   render()
 }
 return {tick,stop,send}
})();
