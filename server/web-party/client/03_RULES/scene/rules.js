// Часы ведутся в секундах от начала партитуры. Локальный показ не меняет кошелёк.
const RulesBook=(()=>{
 const chapters=[
  {at:0,tag:'Цель',title:'Очки шоу',color:'#ffcd6c',
   text:['Впереди шесть испытаний и финал.','Победит тот, кто наберёт больше всех очков шоу.']},
  {at:7.5,tag:'Влияние',title:'Влияние',color:'#61ffda',
   text:['На старте у тебя 4 влияния. Трать их на карты.','После каждого испытания получишь ещё 1. Максимум — 8.']},
  {at:15,tag:'Карты',title:'Модификаторы',color:'#c192ff',
   text:['Если магазин открыт, купи карту или сбереги влияние.','Выбирай по названию. Эффект узнаешь после старта.']},
  {at:25,tag:'Событие',title:'Глобальное событие',color:'#ff7558',
   text:['После третьего испытания правила изменятся для всех.','Событие действует до конца шестого испытания.']},
  {at:32.5,tag:'Финал',title:'Большой финал',color:'#ffce6b',
   text:['Никто не выбывает. В финал выйдут все.','Заработанные очки останутся с тобой.']}
 ];
 const cards=[['Усиление',2,'#ffb92a','titles-a',0],['Саботаж',3,'#e473ff','titles-b',2],['Защита',2,'#5ad7ff','titles-a',10]];
 const defaults=['Антон','Ксюша','Макс','Соня','Лёша','Марина','Саша','Ира'].map((name,avatar)=>({name,avatar}));
 const duration=40;
 function cast(players){
  if(!Array.isArray(players)||players.length<3||players.length>8||new Set(players.map(p=>p.avatar)).size!==players.length||players.some(p=>!Number.isInteger(p.avatar)||p.avatar<0||p.avatar>7))throw Error('Нужно от 3 до 8 разных масок');
  return players.map(({avatar,name,id})=>({avatar,name,id}));
 }
 function frame(time){
  const t=Math.max(0,Math.min(duration,time));let i=0;
  while(i+1<chapters.length&&chapters[i+1].at<=t)i++;
  return {i,local:t-chapters[i].at,left:(chapters[i+1]?.at??duration)-t,chapter:chapters[i]};
 }
 return {duration,cards,chapters,frame,cast,defaults};
})();
if(typeof module!=='undefined')module.exports=RulesBook;
