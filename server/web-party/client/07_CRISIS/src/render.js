'use strict';
const CrisisScreen=(()=>{
 const C=Content;
 const image=id=>window.CrisisImages?.[id]||'assets/'+id+'.webp';
 const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const icons={
  phone:'M5 3l4 4-2 3q2 5 7 7l3-2 4 4-2 2C11 22 2 13 3 5zM14 3q6 0 7 7m-7-3q3 0 3 3',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  tick:'M4 12l5 5L20 6',
  bank:'M2 9l10-6 10 6H2ZM5 12v6m7-6v6m7-6v6M2 21h20',
  plant:'M2 21V3h4v9l8-5v5l8-5v14H2Zm4-5v1m6-1v1m6-1v1',
  pr:'M2 9h6l11-5v16L8 15H2zM8 9v6m-2 0 2 6m14-11v4',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',
  menu:'M2 7h12m4 0h4M2 17h4m4 0h12M16 5a2 2 0 1 0 .01 0M8 15a2 2 0 1 0 .01 0',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14m0-14L5 19'
 };
 const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
 const btn=(act,txt,cls='outline',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+txt+'</button>';
 const hero=(id,small='')=>'<div class="hero '+small+'"><img alt="" src="'+image(id)+'"></div>';
 const still=(id,tag='')=>'<div class="still">'+hero(id)+'<div class="grain"></div>'+(tag?'<div class="caption"><i></i>'+tag+'</div>':'')+'</div>';
 const title=t=>'<h1>'+t+'</h1>';
 const star='<div class="divider" aria-hidden="true"></div>';
 const avatar=p=>'<img alt="" class="mask" src="'+image('mask'+p.avatar)+'">';
 const badge=i=>'<span class="badge c'+i+'" title="'+C.sectors[i]+'">'+icon(['bank','plant','pr'][i])+'</span>';
 const person=(p,v)=>'<span class="person '+(p.id===v.self?'self':'')+'">'+avatar(p)+'<b>'+esc(p.name)+'</b></span>';
 const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return [Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':')};
 const target=n=>'На каждое направление нужно хотя бы '+Math.floor(n/2)+' ед. Для полной стабилизации — '+n+'.';
 function condition(g,n){
   const a=['финансы','производство','репутацию'],s=a[g.sector];
   if(g.type==='safe')return 'Каждому направлению должно достаться от '+Math.floor(n/2)+' до '+n+' ед. бюджета включительно.';
   if(g.type==='threshold')return 'На '+s+' нужно выделить не меньше '+g.threshold_by_players[n]+' ед. бюджета.';
   if(g.type==='pair')return 'На '+s+' нужно выделить хотя бы на 2 ед. больше, чем на '+a[g.other]+'.';
   return 'На '+s+' должно уйти '+(g.type==='leader'?'больше':'меньше')+' денег, чем на каждое из двух других направлений.';
 }
 function secret(p,n){
   return '<div class="private"><small>'+icon('lock')+' ТОЛЬКО НА ТВОЁМ ЭКРАНЕ</small><h2>'+p.goal.name+'</h2><p>'+condition(p.goal,n)+'</p><strong>+4 очка шоу</strong></div><b class="warning">'+C.warning+'</b>';
 }
 function ranking(v,after=false){
   return '<div class="ranking '+(v.players.length>6?'many':'')+'"><div class="tr labels"><span>Игрок</span><span>'+(after?'За штаб':'Место')+'</span><span>Всего</span></div>'+
     [...v.players].sort((a,b)=>b.score-a.score).map(p=>'<div class="tr '+(p.id===v.self?'me':'')+'">'+person(p,v)+'<strong>'+(after?'+'+p.gain:1+v.players.filter(x=>x.score>p.score).length)+'</strong><b>'+p.score+'</b></div>').join('')+'</div>';
 }
 function header(v,ui){
   const p=v.players[v.self],r=ui.position?'РАУНД 0'+ui.position+' / 06':ui.online?'КОМНАТА '+ui.code:'РАУНД 03 / 06';
   return '<header><div class="line">'+btn('menu',icon('menu')+r,'round','aria-label="Меню · '+r+'"')+'<div class="meters">'+
    btn('rank','<img src="'+image('crown')+'" alt="">'+p.score,'meter','aria-label="Рейтинг. Очки шоу '+p.score+'"')+
    btn('energy','<img src="'+image('token0')+'" alt="">'+p.influence,'meter','aria-label="Влияние '+p.influence+'"')+'</div></div>'+
    '<div class="line sub"><b>'+(v.phase===0?'НЕ ПО ПРАВИЛАМ':'КРИЗИСНЫЙ ШТАБ')+'</b>'+btn('audio',icon(ui.sound?'sound':'muted'),'sound','aria-label="Звук" aria-pressed="'+ui.sound+'"')+
    (v.phase===4&&!p.locked?'<div class="clock">'+icon('clock')+'<time></time></div>':'')+'</div></header>';
 }
 function action(v,ui){
   const f=v.phase;
   if(f===3||f===4||f>=9)return '';
   const done=v.ready.includes(v.self);
   if(f===2&&!ui.reveal&&!ui.seen&&!done)return '';
   const prompts=['Ответить на звонок','Получить досье','К переговорам','','','Узнать последствия','Раскрыть цели','Подвести итоги',ui.position?'Продолжить шоу':ui.online?'Вернуться в комнату':'Сыграть ещё'];
   const label=done?'Готовы '+v.ready.length+' из '+v.players.length:prompts[f];
   const symbol=done?'tick':f===0?'phone':'arrow';
   const inner=f===0&&!done?icon(symbol)+label:label+icon(symbol);
   return '<div class="decision">'+btn('ready',inner,'primary proceed'+(done?' waiting':''),done?'disabled':'')+'</div>';
 }
 function budget(p){
   const left=2-Crisis.sum(p.cash);
   const adjust=(i,d)=>btn('delta',icon(d===1?'plus':'minus'),'adjust','aria-label="'+(d===1?'Добавить':'Убрать')+' · '+C.sectors[i]+'" data-i="'+i+'" data-d="'+d+'" '+((d===1?!left:!p.cash[i])?'disabled':''));
   return title('Тайный бюджет')+'<p>Раздели 2 единицы между направлениями<br>или отдай обе одному.</p>'+
    '<div class="balance"><i></i><div>Осталось<output aria-live="polite">'+left+'</output></div><i></i></div>'+
    '<div class="choices">'+C.sectors.map((s,i)=>'<div class="choice c'+i+'">'+badge(i)+'<b>'+s+'</b>'+adjust(i,-1)+'<span class="amount">'+p.cash[i]+'</span>'+adjust(i,1)+'</div>').join('')+'</div>'+
    btn('goal',icon('lock')+'Моя цель','link')+
    '<div class="confirm"><p>После подтверждения изменить<br>решение не получится.</p>'+btn('lock','Подтвердить','primary',left?'disabled':'')+'</div>';
 }
 function body(v,ui){
   const ps=v.players,n=ps.length,p=ps[v.self],r=v.result;
   const tip=t=>'<p class="hint">'+t+'</p>';
   switch(v.phase){
    case 0:return still('king')+
      '<div class="coverText"><div class="redline"><span></span>ЭКСТРЕННОЕ ЗАСЕДАНИЕ</div>'+title('Кризисный штаб')+
      '<p>Компания на грани закрытия.<br>Её судьба в руках вашего штаба.</p></div>'+
      '<ol>'+[['Договоритесь за 90 секунд','Решите, куда направить общий резерв.'],['Распределите деньги тайно','У каждого 2 единицы бюджета и 30 секунд.'],['Спасите все три направления','За это каждый получит 4 очка шоу.']].map(([a,b])=>'<li><b>'+a+'</b><span>'+b+'</span></li>').join('')+'</ol>';
    case 1:return still('truck','КАМЕРА 04 &nbsp; / &nbsp; СКЛАД')+title('Контракт сорван')+'<article>'+C.story.map(s=>'<p>'+s+'</p>').join('')+'</article><div class="mission"><small>РЕЗЕРВ ШТАБА &nbsp; / &nbsp; '+n*2+' ЕД.</small>'+C.task+'</div>';
    case 2:return ui.reveal?still('dossier','ДОСТУП РАЗРЕШЁН')+title('Секретная цель')+secret(p,n)+btn('hide',icon('lock')+'Скрыть цель','link'):
      '<div class="identity"><div class="crest">'+avatar(p)+'</div><b>'+esc(p.name)+'</b>'+title(p.role)+'<p>Эту должность видят все.</p></div>'+
      '<button class="packet" data-act="show">'+hero('dossier')+'<span>'+icon('lock')+(ui.seen?'Снова открыть цель':'Вскрыть досье')+'</span></button>'+
      tip(ui.seen?'Цель увидишь только ты. За неё дают 4 очка.':'Убедись, что никто не видит твой экран.');
    case 3:return title('Переговоры')+'<div class="lights"><div class="dial"><i></i><time></time><small>ДО ВЫБОРА</small></div></div>'+
      '<div><b>Как вы разделите '+2*n+' ед. бюджета?</b>'+tip('У каждого по 2 ед. бюджета. '+target(n))+'</div>'+
      '<div class="sectorPlan">'+C.sectors.map((s,i)=>'<div class="c'+i+'">'+badge(i)+'<b>'+esc(s)+'</b></div>').join('')+'</div>'+
      '<div class="roles">'+ps.map(x=>'<div>'+person(x,v)+'<span>'+x.role+'</span></div>').join('')+'</div>'+btn('goal',icon('lock')+'Моя цель')+tip('Бюджет распределите после переговоров');
    case 4:return p.locked?still('letter','ПОДПИСАНО')+title('Решение принято')+'<p>Твой бюджет зафиксирован.<br>Все увидят решения одновременно.</p><div class="locked">'+C.sectors.map((s,i)=>'<div class="c'+i+'">'+badge(i)+'<b>'+s+'</b><strong>'+p.cash[i]+'</strong></div>').join('')+'</div><b class="gold">'+icon('lock')+' Выбор скрыт</b>'+tip('Решения откроются, когда закончится время на выбор.'):budget(p);
    case 5:return title('Кто куда вложил')+'<div class="fund">'+v.totals.map((z,i)=>'<div class="c'+i+'" style="--pct:'+100*z/(2*n)+'%"><span>'+badge(i)+'<b>'+z+'</b></span><i></i><small>'+C.sectors[i]+'</small></div>').join('')+'</div><div class="ledger"><div class="invest"><span>Игрок</span>'+C.sectors.map((_,i)=>badge(i)).join('')+'</div>'+
     ps.map(x=>'<div class="invest '+(x.id===v.self?'me':'')+'">'+person(x,v)+x.cash.map(s=>'<b class="'+(!s?'zero':'')+'">'+s+'</b>').join('')+'</div>').join('')+
     '<div class="invest total">Итого'+v.totals.map(s=>'<b>'+s+'</b>').join('')+'</div></div>'+tip(p.idle?'Весь бюджет распределён автоматически. За бездействие — 0 очков.':p.auto?'Остаток распределён случайно.':'Все вложения раскрыты одновременно.');
    case 6:{
      const safe=!r.levels.includes(0);
      return still(safe?'spire':'phone',safe?'ЗАВОД ОСТАЁТСЯ ОТКРЫТ':'ЭКСТРЕННЫЙ ВЫЗОВ')+title(safe?'Компания выстояла':'Кризис продолжается')+'<p>'+(safe?'Все три направления удалось сохранить.':'Не все направления удалось спасти.')+'</p>'+
      '<div class="effects">'+C.sectors.map((s,i)=>'<div class="effect c'+i+' l'+r.levels[i]+'"><div>'+badge(i)+'<b>'+s+'</b><em>'+['Критично','Частично','Полностью'][r.levels[i]]+' · '+r.totals[i]+' из '+n+'</em></div><div class="bars">'+Array.from({length:n},(_,k)=>'<i class="'+(k<r.totals[i]?'filled':'')+'"></i>').join('')+'</div><p>'+C.outcomes[i][r.levels[i]]+'</p></div>').join('')+'</div>'+star+
      '<strong>'+(p.idle?'Без участия — 0 очков':'За общий результат +'+r.team)+'</strong>';
    }
    case 7:return title('Секретные цели')+'<p>Кто за что боролся на переговорах?</p><div class="goalList">'+ps.map(x=>'<div class="goal '+(x.won?'won':'')+'"><div>'+person(x,v)+'<b>'+(x.won?'+4 очка':x.idle?'Без участия':'0 очков')+'</b></div><b>'+x.goal.name+'</b><p>'+condition(x.goal,n)+'</p></div>').join('')+'</div>';
    default:return still(r.levels.includes(0)?'board':'tower')+title('Итоги штаба')+'<div class="reward"><img src="'+image('crown')+'" alt="Очки шоу">+'+p.gain+'</div><p>'+(p.idle?'Бюджет распределён автоматически. За бездействие — 0 очков.':r.team+' за компанию и '+(p.won?4:0)+' за личную цель')+'</p>'+star+ranking(v,true)+
      '<b class="gold"><img src="'+image('token0')+'" alt="">'+(p.inc?'+1 к влиянию':'Влияние на максимуме')+'</b>';
   }
 }
 function render(v,ui){
   const n=v.players.length;
   const background=['king','truck','dossier','board','board','board',v.result?.levels.includes(0)?'phone':'spire','dossier',v.result?.levels.includes(0)?'board':'spire'][v.phase]||'board';
   const fx='<div class="ambience" aria-hidden="true"><img src="'+image(background)+'"><div class="motes">'+Array.from({length:18},(_,i)=>'<i style="--x:'+((17+i*37)%99)+'%;--lag:-'+((i*3.13)%9).toFixed(2)+'s;--speed:'+(6+i%5)+'s"></i>').join('')+'</div></div>';
   const seal='<div class="sealFace"><img src="'+image('crown')+'" alt=""></div>';
   const release=v.phase===5?'<div class="release" aria-hidden="true"><div class="seam"></div><div class="half west">'+seal+'</div><div class="half east">'+seal+'</div><div class="burst">'+Array.from({length:28},(_,i)=>'<i style="--ray:'+i*360/28+'deg;--far:'+(93+((i*59)%157))+'px"></i>').join('')+'</div></div>':'';
   return release+fx+header(v,ui)+'<section class="page p'+v.phase+(n>5?' large':'')+(v.phase===4&&v.players[v.self].locked?' fixed':'')+(ui.reveal?' privateView':'')+'">'+body(v,ui)+action(v,ui)+'</section>';
 }
 return {render,action,btn,icon,clock,esc,secret,ranking,avatar,hero,person,title,condition};
})();
