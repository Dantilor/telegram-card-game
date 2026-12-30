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
