// 01_LOBBY/shared/catalogue.js
const TITLES = [
  {
    "id": "debut",
    "name": "Первый эфир",
    "metric": "games",
    "goal": 1,
    "group": "Шоу",
    "rule": "Заверши первую партию.",
    "rarity": "common"
  },
  {
    "id": "regular",
    "name": "Завсегдатай",
    "metric": "games",
    "goal": 10,
    "group": "Шоу",
    "rule": "Заверши 10 партий.",
    "rarity": "rare"
  },
  {
    "id": "all",
    "name": "Всё по плечу",
    "metric": "unique",
    "goal": 18,
    "group": "Шоу",
    "rule": "Сыграй во все 18 испытаний.",
    "rarity": "common"
  },
  {
    "id": "winner",
    "name": "Первая корона",
    "metric": "wins",
    "goal": 1,
    "group": "Шоу",
    "rule": "Выиграй шоу единолично.",
    "rarity": "common"
  },
  {
    "id": "legend",
    "name": "Легенда шоу",
    "metric": "wins",
    "goal": 10,
    "group": "Шоу",
    "rule": "Выиграй шоу единолично 10 раз.",
    "rarity": "legendary"
  },
  {
    "id": "return",
    "name": "Рано списали",
    "metric": "comeback",
    "goal": 10,
    "group": "Финал",
    "rule": "Выиграй шоу единолично, отыграв отставание в 10 очков или больше. Считается твой лучший камбэк.",
    "rarity": "legendary"
  },
  {
    "id": "fate",
    "name": "Любимчик судьбы",
    "metric": "narrow",
    "goal": 1,
    "group": "Финал",
    "rule": "Выиграй шоу с отрывом ровно в 1 очко от второго места.",
    "rarity": "epic"
  },
  {
    "id": "risk",
    "name": "Пан или пропал",
    "metric": "single",
    "goal": 5,
    "group": "Финал",
    "rule": "Пять раз успешно сыграй «Ва-банк».",
    "rarity": "epic"
  },
  {
    "id": "ambition",
    "name": "Двойная корона",
    "metric": "double",
    "goal": 3,
    "group": "Финал",
    "rule": "Трижды выиграй ставку «Безумие амбиций».",
    "rarity": "epic"
  },
  {
    "id": "perfect",
    "name": "Все козыри",
    "metric": "final_best",
    "goal": 24,
    "group": "Финал",
    "rule": "Набери 24 очка за один финал.",
    "rarity": "legendary"
  },
  {
    "id": "sabotage",
    "name": "Король саботажа",
    "metric": "hits",
    "goal": 10,
    "group": "Магазин",
    "rule": "10 раз обойди цель своего саботажа по очкам в том же испытании. Блокировки, возвраты и неактивные цели не считаются.",
    "rarity": "epic"
  },
  {
    "id": "shield",
    "name": "Как за стеной",
    "metric": "blocks",
    "goal": 5,
    "group": "Магазин",
    "rule": "Пять раз отрази саботаж купленной защитой.",
    "rarity": "epic"
  },
  {
    "id": "trial_01",
    "name": "Антикризисный директор",
    "metric": "trial_01",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 8 очков в испытании «Кризисный штаб».",
    "trial": 1,
    "minimum": 8,
    "trial_name": "Кризисный штаб",
    "rarity": "common"
  },
  {
    "id": "trial_02",
    "name": "Молоток на миллион",
    "metric": "trial_02",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 10 очков в испытании «Теневой аукцион».",
    "trial": 2,
    "minimum": 10,
    "trial_name": "Теневой аукцион",
    "rarity": "common"
  },
  {
    "id": "trial_03",
    "name": "Алиби на ходу",
    "metric": "trial_03",
    "goal": 2,
    "group": "Испытания",
    "rule": "Дважды набери не менее 10 очков в испытании «Выкручивайся!».",
    "trial": 3,
    "minimum": 10,
    "trial_name": "Выкручивайся!",
    "rarity": "epic"
  },
  {
    "id": "trial_04",
    "name": "Дело раскрыто",
    "metric": "trial_04",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 9 очков в испытании «Закрытое досье».",
    "trial": 4,
    "minimum": 9,
    "trial_name": "Закрытое досье",
    "rarity": "rare"
  },
  {
    "id": "trial_05",
    "name": "Читаю мысли",
    "metric": "trial_05",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 12 очков в испытании «Чужая логика».",
    "trial": 5,
    "minimum": 12,
    "trial_name": "Чужая логика",
    "rarity": "rare"
  },
  {
    "id": "trial_06",
    "name": "Алмазный глаз",
    "metric": "trial_06",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 8 очков в испытании «Территория риска».",
    "trial": 6,
    "minimum": 8,
    "trial_name": "Территория риска",
    "rarity": "rare"
  },
  {
    "id": "trial_07",
    "name": "Хозяин ядра",
    "metric": "trial_07",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 9 очков в испытании «Перехват управления».",
    "trial": 7,
    "minimum": 9,
    "trial_name": "Перехват управления",
    "rarity": "rare"
  },
  {
    "id": "trial_08",
    "name": "Мастер переговоров",
    "metric": "trial_08",
    "goal": 3,
    "group": "Испытания",
    "rule": "Трижды набери не менее 8 очков в испытании «Цена обещания».",
    "trial": 8,
    "minimum": 8,
    "trial_name": "Цена обещания",
    "rarity": "epic"
  },
  {
    "id": "trial_09",
    "name": "Человек без следа",
    "metric": "trial_09",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 12 очков в испытании «Под прикрытием».",
    "trial": 9,
    "minimum": 12,
    "trial_name": "Под прикрытием",
    "rarity": "common"
  },
  {
    "id": "trial_10",
    "name": "Слово за слово",
    "metric": "trial_10",
    "goal": 2,
    "group": "Испытания",
    "rule": "Дважды набери не менее 8 очков в испытании «Провокатор».",
    "trial": 10,
    "minimum": 8,
    "trial_name": "Провокатор",
    "rarity": "epic"
  },
  {
    "id": "trial_11",
    "name": "Магнит для инвестиций",
    "metric": "trial_11",
    "goal": 2,
    "group": "Испытания",
    "rule": "Дважды набери не менее 12 очков в испытании «Гениально. Бесполезно.».",
    "trial": 11,
    "minimum": 12,
    "trial_name": "Гениально. Бесполезно.",
    "rarity": "epic"
  },
  {
    "id": "trial_12",
    "name": "Главный редактор",
    "metric": "trial_12",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 9 очков в испытании «Бред с печатью».",
    "trial": 12,
    "minimum": 9,
    "trial_name": "Бред с печатью",
    "rarity": "rare"
  },
  {
    "id": "trial_13",
    "name": "Железные нервы",
    "metric": "trial_13",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 9 очков в испытании «Красная кнопка».",
    "trial": 13,
    "minimum": 9,
    "trial_name": "Красная кнопка",
    "rarity": "rare"
  },
  {
    "id": "trial_14",
    "name": "Золотая отмычка",
    "metric": "trial_14",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 8 очков в испытании «Запретный ход».",
    "trial": 14,
    "minimum": 8,
    "trial_name": "Запретный ход",
    "rarity": "rare"
  },
  {
    "id": "trial_15",
    "name": "Цепная реакция",
    "metric": "trial_15",
    "goal": 2,
    "group": "Испытания",
    "rule": "Дважды набери не менее 10 очков в испытании «Эффект домино».",
    "trial": 15,
    "minimum": 10,
    "trial_name": "Эффект домино",
    "rarity": "epic"
  },
  {
    "id": "trial_16",
    "name": "Знаю себе цену",
    "metric": "trial_16",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 10 очков в испытании «У каждого своя цена».",
    "trial": 16,
    "minimum": 10,
    "trial_name": "У каждого своя цена",
    "rarity": "common"
  },
  {
    "id": "trial_17",
    "name": "Видал и похуже",
    "metric": "trial_17",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 10 очков в испытании «Хуже уже не будет».",
    "trial": 17,
    "minimum": 10,
    "trial_name": "Хуже уже не будет",
    "rarity": "rare"
  },
  {
    "id": "trial_18",
    "name": "Наследник империи",
    "metric": "trial_18",
    "goal": 1,
    "group": "Испытания",
    "rule": "Набери не менее 10 очков в испытании «Грязное наследство».",
    "trial": 18,
    "minimum": 10,
    "trial_name": "Грязное наследство",
    "rarity": "rare"
  }
];
if(typeof module!=="undefined") module.exports=TITLES;

;
// 01_LOBBY/shared/room.js
// Одна модель для автономного просмотра и локального сервера.
const Lobby = (() => {
  const catalogue=typeof module==='undefined'?TITLES:require('./catalogue.js');
  const exampleStats={games:12,wins:3,unique:18,comeback:11,narrow:1,single:4,double:2,final_best:21,hits:7,blocks:5,trial_01:1,trial_03:1,trial_05:1,trial_08:3,trial_09:1,trial_10:1,trial_15:1,trial_16:1,trial_18:1};
  const owned=(id,stats=exampleStats)=>catalogue.some(t=>t.id===id&&stats[t.metric]>=t.goal);
  const names=['Антон','Ксюша','Макс','Соня','Лёша','Марина','Саша','Ира'];
  const titles=['return','trial_08','regular','winner','shield','debut','trial_05','trial_09'];
  const example=i=>({name:names[i],avatar:i,title:titles[i]});
  const defaults={limit:8,seconds:5,locked:false};
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  function validate(data,others,stats){
    const name=String(data.name??'').trim().replace(/\s+/gu,' ');
    check(name.length>0&&name.length<=16&&!/[<>\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/u.test(name),'Введи имя от 1 до 16 символов.');
    check(!others.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Такое имя уже занято. Выбери другое.');
    check(Number.isInteger(data.avatar)&&data.avatar>=0&&data.avatar<=7,'Выбери маску.');
    check(!others.some(p=>p.avatar===data.avatar),'Эту маску уже выбрали. Примерь другую.');
    check(!data.title||owned(data.title,stats),'Титул пока закрыт.');
    return {name,avatar:data.avatar,title:data.title||''};
  }
  function options(data,size){
    const {limit,seconds,locked}=data;
    check(Number.isInteger(limit)&&limit>=Math.max(3,size)&&limit<=8,'Укажи от 3 до 8 мест с учётом игроков в комнате.');
    check([3,5,10].includes(seconds)&&typeof locked==='boolean','Проверь настройки.');
    return {limit,seconds,locked};
  }
  function make(code,id,data,stats){
    return {code,players:[{id,...validate(data,[],stats),ready:true}],settings:options(data.settings||defaults,1),startAt:0};
  }
  function canStart(r){return r.players.length>=3&&r.players.every(p=>p.ready)}
  function apply(r,id,action,d={},now=Date.now(),stats){
    const ps=r.players,me=ps.find(p=>p.id===id),host=ps[0]?.id===id;
    const target=ps.find(p=>p.id===d.id);
    if(action==='join'){
      check(!me,'Ты уже в комнате.');
      check(!r.settings.locked&&!r.startAt,'Вход в комнату закрыт.');
      check(ps.length<r.settings.limit,'Все места заняты.');
      ps.push({id,...validate(d,ps,stats),ready:false});return;
    }
    check(me,'Ты больше не в комнате.');
    if(action==='rulesReady'){
      check(r.startAt&&d.startAt===r.startAt&&now>=r.startAt,'Показ уже завершён.');
      me.rulesReady=true;return;
    }
    if(action==='leave'){
      ps.splice(ps.indexOf(me),1);
      if(ps.length&&host)ps[0].ready=true;
      if(r.startAt>now){r.startAt=0;delete r.showCast}
      return;
    }
    check(!r.startAt||action==='cancel'||action==='reset','Отсчёт уже начался.');
    if(action==='profile'){
      Object.assign(me,validate(d,ps.filter(p=>p!==me),stats));return;
    }
    if(action==='ready'&&!host){me.ready=!me.ready;return}
    check(host,'Только ведущий может это сделать.');
    switch(action){
      case 'settings':r.settings=options(d,ps.length);break;
      case 'kick':case 'transfer':
        check(target&&target!==me,'Игрок уже вышел.');
        ps.splice(ps.indexOf(target),1);
        if(action==='transfer'){target.ready=true;ps.unshift(target)}
        break;
      case 'start':
        check(canStart(r),'Нужно минимум трое и готовность всех игроков.');
        // Один и тот же состав для всех клиентов на протяжении заставки и выхода.
        ps.forEach(p=>delete p.rulesReady);
        r.showCast=ps.map(({id,name,avatar,title})=>({id,name,avatar,title}));
        r.startAt=now+r.settings.seconds*1000;break;
      case 'cancel':check(r.startAt>now,'Отсчёт уже закончился.');r.startAt=0;delete r.showCast;ps.forEach(p=>delete p.rulesReady);break;
      case 'reset':check(r.startAt&&now>=r.startAt,'Дождись конца отсчёта.');r.startAt=0;delete r.showCast;ps.forEach(p=>delete p.rulesReady);break;
      default:throw Error('Неизвестное действие.');
    }
  }
  function demo(n=4){
    const r=make('268451','p0',example(0));
    for(let i=1;i<n;i++){apply(r,'p'+i,'join',example(i));apply(r,'p'+i,'ready')}
    return r;
  }
  return {make,apply,example,exampleStats,demo,defaults,owned,canStart,validate};
})();
if(typeof module!=='undefined')module.exports=Lobby;

;
// 01_LOBBY/shared/ui.js
const paths={
 back:'M20 12H4m7-7-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-2 1-2 1-2 3m0 3v.1',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-5 8-5t8 5v2M17 5q5 3 0 6m2 4q4 1 3 6',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 cards:'M8 3h13v17H8zM5 5l-3 1 3 16 11-2M14.5 8l2.5 3.5-2.5 3.5-2.5-3.5z',
 enter:'M14 4h6v16h-6M2 12h13m-5-5 5 5-5 5',
 plus:'M4 12h16M12 4v16',close:'M5 5l14 14m0-14L5 19',
 check:'M4 12l5 5L20 6',copy:'M8 8h13v13H8zM4 15H3V3h12v1',
 link:'M10 14l4-4M7 11l-2 2c-6 6 0 12 6 6l2-2m-2-10 2-2c6-6 12 0 6 6l-2 2',
 tune:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 crown:'M3 6l5 5 4-7 4 7 5-5-2 12H5zM6 21h12',
 diamond:'M12 2l8 10-8 10-8-10Z',rare:'M6 4h12l4 6-10 11L2 10Zm-4 6h20M12 4l-4 6 4 11 4-11Z',
 epic:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
};
function icon(name,size=20){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const asset=p=>(location.pathname.includes('/screens/')?'../../':'')+String(p).replace(/^\//,'');
const masks=['Лев','Лиса','Ворон','Дракон','Сова','Волк','Кошка','Заяц'];
const mask=i=>'<span class="mask" role="img" aria-label="'+masks[i]+'" style="background-position:'+((i%4)*100/3)+'% '+(i>3?100:0)+'%"></span>';
const rarity={common:'Обычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'};
function badge(id){
 const t=TITLES.find(t=>t.id===id);
 return t?'<span class="badge '+t.rarity+'" title="'+rarity[t.rarity]+'">'+titleMedal(t.id)+'<span>'+esc(t.name)+'</span>'+'</span>':'';
}
const pages={},actions={};
const screens=[['start','Старт'],['join','Вход по коду'],['profile','Имя и маска'],['settings','Настройки'],['room','Комната'],['countdown','Отсчёт'],['rules','Как играть'],['guest','Вид игрока'],['full','8 игроков'],['empty','Один ведущий']];
let sound=true,audio;
function tone(freq=620,duration=.12){
 if(!sound)return;
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.055,t+.016);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(audio.destination);o.start();o.stop(t+duration);
 }catch{}
}
function dialog(html){
 $('modal').innerHTML='<button class="round close" aria-label="Закрыть" data-act="close">'+icon('close')+'</button>'+html+'<div role="alert" id="modalError"></div>';
 const box=$('modal'),heading=box.querySelector(':scope > h2');
 if(heading){
  heading.id='dialogTitle';heading.tabIndex=-1;heading.setAttribute('autofocus','');
  box.setAttribute('aria-labelledby',heading.id);
 }else box.removeAttribute('aria-labelledby');
 if(!box.open)box.showModal();
 heading?.focus({preventScroll:true});
}
let toastTimer;
function notify(s){
 if($('modal').open){$('modalError').textContent=s;return}
 $('toast').textContent=s;$('toast').hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
async function copyText(s){
 try{await navigator.clipboard.writeText(s)}
 catch{
  const area=document.createElement('textarea');area.value=s;
  area.style='position:fixed;left:0;top:0;opacity:.01';($('modal').open?$('modal'):document.body).append(area);area.select();
  const ok=document.execCommand?.('copy');area.remove();
  if(!ok){dialog('<h2>Скопируй вручную</h2><input readonly id="manual" value="'+esc(s)+'">');$('manual').select();return}
 }
 notify(s.length===6?'Код скопирован':'Ссылка скопирована');
}

;
// 01_LOBBY/screens/01_start/view.js
pages.start=()=>`<section class="hero">
<h1 aria-label="Не по правилам">
<svg xmlns="http://www.w3.org/2000/svg" class="wordmark" aria-hidden="true" viewBox="0 0 600 292">
<defs>
<linearGradient id="foil" x2="0" y2="1"><stop stop-color="#fffadf"/><stop offset=".26" stop-color="#ffe4a0"/><stop offset=".56" stop-color="#ffc157"/><stop offset=".82" stop-color="#f8a929"/><stop offset="1" stop-color="#ffdb7d"/></linearGradient>
<linearGradient id="ice" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fffbec"/><stop offset="1" stop-color="#c5dbff"/></linearGradient>
<g id="wings" fill="url(#foil)"><path d="M8 36 124 48 124 65 34 52ZM35 62 124 73 124 84 54 75ZM59 84 124 92 124 99 81 95Z"/><path d="M118 10 122 22 136 27 122 30 118 44 114 30 100 27 114 22Z"/></g>
</defs>
<use href="#wings"/><use href="#wings" transform="translate(600 0) scale(-1 1)"/>
<g font-family="Oswald,sans-serif" font-weight="700" text-anchor="middle" stroke-linejoin="round" stroke-width="1.7" paint-order="stroke fill">
<text x="300" y="113" font-size="136" fill="url(#ice)" stroke="#fff" transform="translate(300 0) scale(.931 1) translate(-300 0)">НЕ ПО</text>
<text x="300" y="246" font-size="148" fill="url(#foil)" stroke="#ffedac" transform="translate(300 0) scale(.831 1) translate(-300 0)">ПРАВИЛАМ</text>
</g>
<path d="M5 267 Q298 248 593 271 Q330 259 54 279L81 272Z M80 283 Q332 258 561 276 Q336 268 80 283" fill="url(#foil)"/>
</svg><i class="sparkle"></i><i class="sparkle"></i></h1>
<div class="facts"><span>${icon('users')}3–8 игроков</span><i></i><span>${icon('cards')}6 испытаний</span><i></i><span>${icon('time')}50–60 мин</span></div>
<div class="landingActions">${resumeButton()}<button class="${resumeSeat()?'sub':'primary'}" data-act="create">${icon('plus',23)}Создать комнату</button>
<button class="sub" data-act="join">${icon('enter',22)}Войти по коду</button>
${integrated?'<button class="myStats" data-act="career">'+icon('crown',16)+' Моя статистика</button>':''}</div></section>`;
actions.create=async()=>{if(!await hostAccess())return;await getCareer();flow='create';settings={...Lobby.defaults};prepareProfile([]);go('profile')};
actions.join=()=>{flow='join';code='';go('join')};

;
// 01_LOBBY/screens/02_join/view.js
pages.join=()=>`<form class="panel stack" data-form="lookup"><div><div class="eyebrow">Приглашение</div><h1>Войти в шоу</h1>
<p>Введи шесть цифр с экрана ведущего или вставь ссылку на комнату.</p></div>
<input class="codeInput" id="invite" aria-label="Код или ссылка" placeholder="Код или ссылка" value="${esc(code)}" required maxlength="2048" autocapitalize="off" autocomplete="off" spellcheck="false">
<button class="primary">Продолжить ${icon('arrow')}</button>
</form>`;
actions.lookup=async()=>{
 const raw=$('invite').value.trim();
 let text=raw;
 try{
  const url=new URL(raw);
  const fromHash=new URLSearchParams(url.hash.split('?')[1]).get('room');
  const start=url.searchParams.get('startapp')||url.searchParams.get('tgWebAppStartParam');
  text=fromHash||url.searchParams.get('room')||/^show_(\d{6})$/i.exec(start)?.[1]||'';
 }catch{}
 code=text.replace(/[\s-]/g,'');
 if(!/^\d{6}$/.test(code)){code='';throw Error('Нужны шесть цифр или ссылка на комнату.')}
 if(resumeSeat()?.code===code)return actions.resume();
 const [{taken}]=await Promise.all([request('look'),getCareer()]);flow='join';prepareProfile(taken);go('profile');
};

;
// 01_LOBBY/screens/03_profile/view.js
let profile,taken=[],browsingStats=false;
const titleStats=()=>integrated?career.stats:Lobby.exampleStats;
const selectedTitle=()=>browsingStats?career.worn:profile?.title;
const hasTitle=id=>Lobby.owned(id,titleStats());
function prepareProfile(excluded){
 taken=excluded;
 profile={name:'',avatar:0,title:integrated?career.worn||'':'return'};
 // A new participant always starts with an empty name; only editMe restores their own profile.
 if(excluded.includes(profile.avatar))profile.avatar=masks.findIndex((_,i)=>!excluded.includes(i));
}
// Координаты в двух атласах по 4 × 4. Последняя ячейка каждого оставлена в резерве.
const titleArt=[
 ['return','fate','shield','trial_08','regular','trial_05','trial_18','debut','all','winner','trial_01','trial_09','trial_16','legend','perfect'],
 ['risk','ambition','sabotage','trial_03','trial_10','trial_11','trial_02','trial_04','trial_06','trial_07','trial_12','trial_13','trial_14','trial_15','trial_17']
];
const titleOrder=['legendary','epic','rare','common'];
function titleMedal(id){
 const sheet=titleArt.findIndex(ids=>ids.includes(id));
 if(sheet<0)return icon('diamond',18);
 const i=titleArt[sheet].indexOf(id);
 return `<i class="titleMedal art${sheet}" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
}
function titleCard(t,focus){
 const unlocked=hasTitle(t.id),on=selectedTitle()===t.id;
 return `<button type="button" class="titleCard ${t.rarity}" data-act="inspectTitle" data-value="${t.id}" aria-pressed="${focus===t.id}" aria-label="${esc(t.name)} · ${rarity[t.rarity]}${on?' · Надет':unlocked?'':' · Закрыт'}">
  ${on?'<span class="titleState">'+icon('check',15)+'</span>':unlocked?'':'<span class="titleLock">'+icon('lock',15)+'</span>'}
  ${titleMedal(t.id)}<b>${esc(t.name)}</b><small>${rarity[t.rarity]}</small></button>`;
}
function titlePedestal(t,focus){
 const open=hasTitle(t.id),on=selectedTitle()===t.id;
 const progress=Math.min(t.goal,titleStats()[t.metric]||0);
 return `<section class="titlePedestal ${t.rarity}" data-hero="${t.id}" ${focus===t.id?'':'hidden'}>
  <div class="titleOrbit"><i></i>${titleMedal(t.id)}<span></span></div>
  <div class="titleStory">
   <div class="titleRarity">${rarity[t.rarity]}</div>
   <h3>${esc(t.name)}</h3>
   <p>${esc(t.rule)}</p>
  </div>
  ${open&&browsingStats?`<div class="gold">${icon("check",16)} ${on?"Надет":"Открыт"}</div>`:open?`<button class="${on?'sub':'primary'}" data-act="wear" data-value="${on?'':t.id}">${on?'Снять титул':icon('crown',19)+'Надеть титул'}</button>`:
  `<div class="titleGoal"><label for="goal-${t.id}">${icon('lock',15)}Прогресс <b>${progress} / ${t.goal}</b></label><progress id="goal-${t.id}" max="${t.goal}" value="${progress}"></progress></div>`}
 </section>`;
}
let titleMode='mine',titleTier='all',titleFocus='';
function visibleTitles(){
 return TITLES.filter(t=>(titleMode==='all'||hasTitle(t.id))&&(titleTier==='all'||t.rarity===titleTier))
 .sort((a,b)=>titleOrder.indexOf(a.rarity)-titleOrder.indexOf(b.rarity)||Number(hasTitle(b.id))-Number(hasTitle(a.id)));
}
function titleCards(){
 const items=visibleTitles();
 return items.map(t=>titleCard(t,titleFocus)).join('')||'<p class="titleEmpty">Пока нет открытых титулов этой редкости.</p>';
}
actions.titles=(mode)=>{
 browsingStats=mode==='stats';
 const earned=TITLES.filter(t=>hasTitle(t.id));
 titleMode=earned.length?'mine':'all';titleTier='all';titleFocus=selectedTitle()||visibleTitles()[0].id;
 dialog(`<div class="titleHall">
  <div class="titleHead"><h2>Зал титулов</h2><div class="titleTotal">
   <span>Открыто <b>${earned.length} / ${TITLES.length}</b></span><i><em style="width:${100*earned.length/TITLES.length}%"></em></i>
  </div></div>
  <div class="titleDisplay">
   <div class="titleSpot" aria-live="polite">${TITLES.map(t=>titlePedestal(t,titleFocus)).join('')}</div>
   <div class="titleBrowser">
    <div class="titleTools">
     <div class="titleModes"><button data-act="titleMode" data-value="mine" aria-pressed="${titleMode==='mine'}">Мои</button><button data-act="titleMode" data-value="all" aria-pressed="${titleMode==='all'}">Все</button></div>
     <select id="titleTier" aria-label="Редкость титула"><option value="all">Любая редкость</option>${titleOrder.map((k,i)=>`<option value="${k}">${['Легендарные','Эпические','Редкие','Обычные'][i]}</option>`).join('')}</select>
    </div>
    <div id="titleCards" class="titleGrid">${titleCards()}</div>
    <div class="titleBase"><span>${selectedTitle()?'Надет · '+esc(TITLES.find(t=>t.id===selectedTitle())?.name):'Титул не выбран'}</span>${browsingStats?'<button data-act="career">К статистике</button>':'<button data-act="wear" data-value="">Без титула</button>'}</div>
   </div>
  </div></div>`);
 $('titleTier').onchange=e=>{titleTier=e.target.value;refreshTitles()};
 $('modal').scrollTop=0;
 const selected=$('titleCards').querySelector?.('[aria-pressed=true]');
 if(selected)selected.scrollIntoView({block:'nearest'});
};
function revealTitle(id){
 titleFocus=id;
 for(const el of $('modal').querySelectorAll('[data-hero]'))el.hidden=el.dataset.hero!==id;
 for(const b of $('titleCards').querySelectorAll('[data-act="inspectTitle"]'))b.setAttribute('aria-pressed',String(b.dataset.value===id));
}
function refreshTitles(){
 const list=visibleTitles();
 if(!list.some(t=>t.id===titleFocus))titleFocus=list[0]?.id||'';
 $('titleCards').innerHTML=titleCards();$('titleCards').scrollTop=0;
 revealTitle(titleFocus);
 $('modal').querySelector('.titleSpot').hidden=!list.length;
 $('modal').querySelector('.titleDisplay').classList.toggle('noTitle',!list.length);
}
actions.titleMode=(mode,b)=>{
 titleMode=mode;
 for(const item of b.parentNode.children)item.setAttribute('aria-pressed',String(item===b));
 refreshTitles();
};
actions.inspectTitle=id=>revealTitle(id);
actions.wear=id=>{
 if(id&&!hasTitle(id))return;
 profile.title=id;$('worn').innerHTML=badge(id)||'Без титула';$('modal').close();
};

function maskRow(){
 return masks.map((m,i)=>`<button type="button" class="face" aria-label="${m}" title="${m}" data-act="mask" data-value="${i}" aria-pressed="${profile.avatar===i}" ${taken.includes(i)?'disabled':''}>${mask(i)}${taken.includes(i)?icon('lock'):''}</button>`).join('');
}
pages.profile=()=>`<form class="panel stack casting" data-form="saveProfile">
<div><div class="eyebrow">${flow==='join'?'Комната '+code:'Не по правилам'}</div><h1>${flow==='edit'?'Твой профиль':'Кто ты сегодня?'}</h1></div>
<label class="field">Имя в шоу<input id="nickname" value="${esc(profile.name)}" maxlength="16" aria-label="Имя в шоу" required autocomplete="off" autocapitalize="words"></label>
<div><div class="between"><b>Маска</b><span id="maskName" class="gold">${masks[profile.avatar]}</span></div><div class="masks" id="masks">${maskRow()}</div></div>
<div><div class="between"><b>Титул</b>${integrated?'<button type="button" class="gold" data-act="career">Моя статистика</button>':'<small>Демо-профиль</small>'}</div>
<button type="button" class="choose" data-act="titles"><span id="worn">${badge(profile.title)||'Без титула'}</span>${icon('edit',18)}</button></div>
<button class="primary">${flow==='join'?'Занять место':flow==='edit'?'Сохранить':'Настроить комнату'} ${icon('arrow')}</button></form>`;
actions.mask=i=>{
 profile.avatar=+i;$('maskName').textContent=masks[i];
 $('masks').innerHTML=maskRow();$('masks').children[i].focus({preventScroll:true});
};
actions.saveProfile=async()=>{
 profile.name=$('nickname').value.trim();
 profile=Lobby.validate(profile,[],titleStats());
 if(flow==='create'){go('settings');return}
 if(flow==='edit')await change('profile',profile);
 else await enter('join',profile);

};

;
// 01_LOBBY/screens/04_settings/view.js
pages.settings=()=>`<form class="panel stack settings" data-form="saveSettings">
<div><div class="eyebrow">Ведущий</div><h1>Настройки шоу</h1><p>6 испытаний и большой финал</p></div>
<div><div class="between"><b>Мест в комнате</b><small>Включая тебя</small></div>
<div class="segments">${[3,4,5,6,7,8].map(i=>option('limit',i,i,room&&room.players.length>i)).join('')}</div></div>
<div><div class="between"><b>Отсчёт перед стартом</b></div><div class="segments">${[3,5,10].map(i=>option('seconds',i,i+' сек')).join('')}</div></div>
${room?`<button class="lock" type="button" role="switch" aria-checked="${settings.locked}" data-act="lock">Закрыть вход <i></i></button>`:''}
<button class="primary">${room?'Сохранить настройки':'Создать комнату'} ${icon('arrow')}</button></form>`;
function option(key,num,label,disabled){
 return `<button type="button" data-act="option" data-key="${key}" data-value="${num}" aria-pressed="${settings[key]===num}" ${disabled?'disabled':''}>${label}</button>`;
}
actions.option=(val,b)=>{
 settings[b.dataset.key]=Number(val);
 for(const x of b.parentNode.children)x.setAttribute('aria-pressed',String(x===b));
};
actions.lock=(_,b)=>{settings.locked=!settings.locked;b.setAttribute('aria-checked',String(settings.locked))};
actions.saveSettings=async()=>{
 if(room)return change('settings',settings);
 await enter('create',{...profile,settings});
};

;
// 01_LOBBY/screens/05_room/view.js
function playerCard(p,i){
 const self=p.id===myId,manage=isHost()&&!self;
 return `<article class="player ${self?'self':''}">
 <div class="role">${i===0?icon('crown',16)+' Ведущий':'Игрок '+(i+1)}${self?' · Ты':''}</div>
 <div class="portrait">${mask(p.avatar)}</div>
 <h3>${esc(p.name)}</h3>
 <div class="rank">${badge(p.title)}</div>
 <span class="status ${p.ready?'yes':''}">${p.ready?icon('check',16)+'Готов':'В ожидании'}</span>
 ${self||manage?`<button class="manage" data-act="${self?'editMe':'manage'}" aria-label="${self?'Изменить профиль':'Управлять игроком '+esc(p.name)}" data-value="${p.id}">${self?icon('edit',15):'•••'}</button>`:''}
 </article>`;
}
pages.room=()=>{
 const ps=room.players,n=ps.length,ready=ps.filter(x=>x.ready).length,can=Lobby.canStart(room);
 return `<section class="showcase lobby">
 <div class="eyebrow">Не по правилам</div>
 <h1>За кулисами</h1>
 <div class="inviteBar">
 <button class="roomcode" data-act="copyCode" aria-label="Скопировать код ${room.code}"><span>Код комнаты</span><strong>${room.code}</strong>${icon('copy',17)}</button>
 <button class="small" data-act="copyLink">${icon('link',18)}Скопировать ссылку</button>
 </div>
 <div class="roomTools"><b>Игроки · ${n} / ${room.settings.limit}</b><div>
 ${room.settings.locked?'<span class="gold">'+icon('lock',17)+' Вход закрыт</span>':''}
 ${isHost()?'<button class="small" data-act="settings">'+icon('tune',17)+'Настройки</button>':''}</div></div>
 <div class="players size${n}">${ps.map(playerCard).join('')}</div>
 <div class="launch">
 ${isHost()?`<button class="primary" data-act="start" ${can?'':'disabled'}>Начать шоу ${icon('arrow')}</button>`:`<button class="${me().ready?'sub':'primary'}" data-act="ready">${me().ready?'Снять готовность':icon('check')+'Я готов'}</button>`}
 <p class="muted" aria-live="polite">${n<3?'Для старта нужно ещё '+(3-n)+(n===1?' игрока':' игрок'):can?(isHost()?'Все готовы к выходу на сцену':'Ждём старта от ведущего'):'Готовы '+ready+' из '+n}</p>
 </div></section>`;
};
actions.editMe=()=>{
 flow='edit';profile={name:me().name,title:integrated&&!hasTitle(me().title)?'':me().title,avatar:me().avatar};
 taken=room.players.filter(p=>p.id!==myId).map(p=>p.avatar);go('profile');
};
actions.settings=()=>{settings={...room.settings};go('settings')};
actions.manage=id=>{
 const p=room.players.find(x=>x.id===id);if(!p)return;
 dialog(`<h2>${esc(p.name)}</h2><div class="stack">
 <button class="sub" data-act="transfer" data-value="${id}">Передать роль ведущего</button>
 <button class="sub danger" data-act="kick" data-value="${id}">Удалить из комнаты</button></div>`);
};
for(const action of ['transfer','kick'])actions[action]=async id=>{
 $('modal').close();await change(action,{id});
};
for(const action of ['ready','start','cancel','reset'])actions[action]=()=>change(action);
actions.copyCode=()=>copyText(room.code);
actions.copyLink=()=>copyText(invitation);
actions.leave=()=>dialog(`<h2>Покинуть комнату?</h2><p>${isHost()&&room.players.length>1?'Роль ведущего перейдёт следующему игроку.':'Ты вернёшься на стартовый экран.'}</p><div class="stack"><button class="sub danger" data-act="confirmLeave">Выйти из комнаты</button><button class="primary" data-act="close">Остаться</button></div>`);

;
// 01_LOBBY/screens/06_countdown/view.js
const launchDuration=8000;
const launched=new Set(),launchSounds=new Set();
let launchAudioElement,launchBufferPromise;
function launchKey(){return room.code+':'+room.startAt}
function stopLaunchTrack(){
 try{launchAudioElement?.pause();if(launchAudioElement)launchAudioElement.currentTime=0}catch{}
}
function ensureLaunchBuffer(){
 if(launchBufferPromise)return launchBufferPromise;
 try{
  audio??=new AudioContext();
  launchBufferPromise=fetch(asset('assets/metal_logo_gnh_8s.mp3'))
   .then(r=>r.ok?r.arrayBuffer():Promise.reject())
   .then(buf=>audio.decodeAudioData(buf.slice(0)))
   .catch(()=>null);
 }catch{launchBufferPromise=Promise.resolve(null)}
 return launchBufferPromise;
}
function playLaunchTrack(){
 if(!sound)return;
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
 ensureLaunchBuffer().then(buffer=>{
  if(!sound)return;
  if(buffer&&audio){
   try{
    const source=audio.createBufferSource(),gain=audio.createGain();
    gain.gain.value=.96;source.buffer=buffer;source.connect(gain);gain.connect(audio.destination);source.start(0);return;
   }catch{}
  }
  try{
    launchAudioElement??=new Audio(asset('assets/metal_logo_gnh_8s.mp3'));
    launchAudioElement.pause();launchAudioElement.currentTime=0;launchAudioElement.volume=.96;
    const p=launchAudioElement.play();if(p?.catch)p.catch(()=>{});
  }catch{}
 }).catch(()=>{});
}
function showBurst(){
 return `<div id="launchBurst" class="launchBurst" hidden aria-hidden="true"><div class="burstRays"></div><div class="burstRing ringOne"></div><div class="burstRing ringTwo"></div><div class="burstGates"><i></i><i></i></div><div class="burstCards">${Array.from({length:7},(_,i)=>`<i style="--i:${i};--x:${(i-3)*20}vw;--r:${(i-3)*26}deg">${icon(i===3?'crown':i%2?'epic':'diamond',40)}</i>`).join('')}</div><div class="burstShards">${Array.from({length:32},(_,i)=>`<i style="--angle:${i*11.25}deg;--reach:${30+(i*17)%40}vmax;--spin:${i%2?145:-130}deg;--size:${5+(i*7)%17}px"></i>`).join('')}</div><div class="burstWord"><div class="eyebrow">Большая игра начинается</div><strong>НЕ ПО<span>ПРАВИЛАМ</span></strong><div class="burstLine"></div><p>Сегодня победа важнее принципов.</p></div></div>`;
}
pages.countdown=()=>{
 if(!window.GNHSequence)ensureLaunchBuffer();
 return `<section class="showcase countdown" id="countdownScene">
<div class="eyebrow">Не по правилам</div>
<h1 id="countLabel">До начала шоу</h1>
<div class="dial"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="141" stroke="#7999bb44" fill="none" stroke-width="2"/><circle cx="150" cy="150" r="135" stroke="#efcc85" fill="none" stroke-dasharray="1 9.6" stroke-width="7"/><circle id="progress" cx="150" cy="150" r="119" stroke="#ffda87" fill="none" pathLength="100" stroke-dasharray="100" stroke-linecap="round" stroke-width="5"/></svg>
<strong id="count" role="timer"></strong></div>
<div id="readyEmblem" hidden>${icon('crown',72)}</div>
<div class="cast">${room.players.map(p=>mask(p.avatar)).join('')}</div>
<p id="bridge" hidden>Сцена открыта. Всё готово к началу игры.</p>
${isHost()?'<button class="sub" data-act="cancel" id="cancel">Отменить старт</button><button class="primary" data-act="reset" id="reset" hidden>Вернуться в комнату</button>':''}
</section>${showBurst()}`;
};
function tick(){
 if(view!=='countdown'||!room||!room.startAt)return;
 if(window.GNHSequence)return window.GNHSequence.tick();
 const elapsed=Date.now()+offset-room.startAt;
 const left=Math.max(0,-elapsed),n=Math.ceil(left/1000);
 $('progress').style.strokeDashoffset=String(Math.max(0,100-left/(room.settings.seconds*10)));
 if($('count').textContent!==(n?String(n):'0')){
  $('count').textContent=n?String(n):'0';
  if(n)tone(n<=3?660:520,.13);
 }
 if(n)return;
 const key=launchKey();
 $('countLabel').textContent='Шоу начинается!';
 if(isHost())$('cancel').hidden=true;
 const burst=$('launchBurst');
 if(elapsed<launchDuration){
  if(burst.hidden){burst.style.cssText=`--elapsed:-${Math.max(0,elapsed)}ms`;burst.hidden=false;}
  if(!launchSounds.has(key)){
   launchSounds.add(key);
   playLaunchTrack();
  }
  return;
 }
 burst.hidden=true;
 stopLaunchTrack();
 $('countdownScene').dataset.phase='ready';
 $('readyEmblem').hidden=false;$('bridge').hidden=false;
 if(isHost())$('reset').hidden=false;
 if(!launched.has(key)){
  launched.add(key);
  window.dispatchEvent(new CustomEvent('gnh:lobby-ready',{detail:{code:room.code,players:room.players}}));
 }
}

;
// 01_LOBBY/screens/07_rules/view.js
pages.rules=()=>`<section class="panel rules">
<div class="eyebrow">Не по правилам</div><h1>Как играть</h1>
<div class="points">
<div>${icon('users',26)}<div><h3>Соберитесь вместе</h3><p>Нужно от 3 до 8 игроков. Играйте в одной комнате или созвонитесь, чтобы слышать друг друга.</p></div></div>
<div>${icon('cards',26)}<div><h3>Пройдите шесть испытаний</h3><p>Набирайте очки шоу. После третьего испытания общее событие изменит правила до финала.</p></div></div>
<div>${icon('epic',26)}<div><h3>Распоряжайтесь влиянием</h3><p>Начните с 4 влияния. Перед испытанием можно купить одну карту усиления, саботажа или защиты. После испытания получите ещё 1 влияние.</p></div></div>
<div>${icon('crown',26)}<div><h3>Поборитесь за корону</h3><p>До финала дойдут все. Побеждает тот, у кого по итогам шоу больше всего очков.</p></div></div>
</div><button class="primary" data-act="back">Понятно</button></section>`;

;
