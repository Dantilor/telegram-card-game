import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {films,shelves} from '../leisure/movies.js';
import {ideas,routes} from '../leisure/activities.js';
import {kitchen,amount} from '../leisure/recipes.js';
import {covers} from '../leisure/covers.js';
import {add,schedule,weekDay} from '../leisure/dates.js';
import {matchesMovie,ballot,winners} from '../leisure/cinema.js';
const all=[...films,...shelves,...ideas,...routes,...kitchen];
const ids=new Set(all.map(x=>x.id));
const asset=x=>assert.ok(existsSync(new URL('../leisure/assets/'+x+'.webp',import.meta.url)),x);
test('Уникальные ключи и заполненные карточки',()=>{
 assert.equal(ids.size,all.length);
 assert.deepEqual([films.length,shelves.length,ideas.length,routes.length,kitchen.length],[830,80,52,12,30]);
 for(const x of all)assert.ok(x.id&&x.title&&x.text&&x.groups.length&&x.image&&!/�|undefined|NaN/.test(x.title+x.text),x.id)
});
test('Фильмы, метаданные и заголовки без повторов',()=>{
 assert.equal(new Set(films.map(m=>m.title.toLowerCase()+m.year)).size,830);
 assert.equal(new Set(films.map(m=>m.text)).size,830);
 for(const m of films)assert.ok(m.format&&m.minutes>0&&m.year>=1888&&m.year<=2026&&m.region&&m.genre&&ids.has(m.shelf)&&(!m.kp||/^\d+$/.test(m.kp)),m.id)
});
test('В каждой подборке есть фильмы без внутренних повторов',()=>{
 for(const s of shelves){
  assert.ok(s.movies.length);
  assert.equal(new Set(s.movies.map(x=>x.id)).size,s.movies.length,s.title);
  assert.ok(s.movies.every(m=>ids.has(m.id)))
 }
});
test('Обложки каталога существуют, сторонних постеров нет',()=>{
 for(const x of all.filter(x=>!x.year))asset(x.image);
 for(const m of films)assert.ok(covers(m).startsWith('data:image/svg+xml'));
 assert.ok(!existsSync(new URL('../leisure/assets/posters/',import.meta.url)))
});
test('Время занятия равно сумме всех шагов',()=>{
 for(const a of ideas){
  assert.ok(a.materials&&a.tip&&a.stages.length>=3,a.id);
  assert.equal(a.stages.reduce((s,[n])=>s+Number(n),0),a.minutes,a.id)
 }
});
test('В планах и рецептах нет битых ссылок',()=>{
 for(const r of routes)assert.ok(r.items.length>=2&&r.items.every(x=>ids.has(x)),r.id);
 for(const r of kitchen){
  assert.ok(r.pairs.some(x=>x.startsWith('m'))&&r.pairs.some(x=>x.startsWith('a'))&&r.pairs.every(x=>ids.has(x))&&r.steps.length>1&&r.ingredients.length>0,r.id);
  for(const row of r.ingredients)for(let n=2;n<=12;n++)assert.ok(row[0]&&row[1]>0&&row[2]&&!/NaN|undefined/.test(amount(row,n)))
 }
});
test('Смена года и выбор только суббот и воскресений',()=>{
 assert.equal(add('2028-02-28',1),'2028-02-29');
 assert.deepEqual(schedule('2026-12-31',3,'daily'),['2026-12-31','2027-01-01','2027-01-02']);
 const days=schedule('2026-12-31',5,'weekend');
 assert.deepEqual(days,['2027-01-02','2027-01-03','2027-01-09','2027-01-10','2027-01-16']);
 assert.ok(days.every(x=>weekDay(x)>4))
});
test('Поиск и локальные фильтры',()=>{
 assert.ok(films.some(m=>matchesMovie(m,{query:'один дома',kind:'Фильм'})));
 for(const kind of ['Фильм','Мультфильм','Сериал','Мультсериал']){
  const list=films.filter(m=>matchesMovie(m,{kind,region:'near'}));
  assert.ok(list.length&&list.every(m=>m.format===kind&&m.region!=='Мир'))
 }
});
test('Решатель исключает любое вето и не повторяет кандидатов',()=>{
 const deck=ballot(films);
 assert.equal(new Set(deck).size,5);
 assert.equal(winners(deck,[[2,2,2,0,1],[0,2,1,1,0]])[0].film,deck[1]);
 assert.equal(winners(deck,[[0,0,0,0,0]]).length,0)
});
test('Убраны старые входы и переключатель подписки',()=>{
 const s=readFileSync(new URL('../leisure/app.js',import.meta.url),'utf8');
 assert.doesNotMatch(s,/киновечер|комната вечера|togglePremium|\/api\/rooms/i);
});

test('Новинки 2026 — четыре формата, ссылки и семейный фильтр',()=>{
 const found=films.filter(m=>matchesMovie(m,{era:'2026'}));
 assert.equal(found.length,30);
 assert.equal(shelves[0].id,'c79');
 assert.equal(new Set(found.map(m=>m.format)).size,4);
 assert.equal(found.filter(m=>matchesMovie(m,{group:'family'})).length,10);
 assert.ok(found.every(m=>m.shelf==='c79'&&m.minutes<180&&m.minutes>20));
})

test('Готовая сборка содержит актуальные цифры и только сетевой вход',()=>{
 const asset=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const section=asset('../../src/web-design/Sections.tsx').replace(/\\u([A-Fa-f0-9]{4})/g,(_,n)=>String.fromCharCode(parseInt(n,16)));
 assert.ok(section.includes(films.length+' фильмов, сериалов и мультфильмов в '+shelves.length+' подборках'));
 assert.doesNotMatch(section,/ShowActions|accessCrown|mode=create|mode=join/);
 const preview=asset('../../src/web-design/useGamePreview.tsx');
 assert.doesNotMatch(preview,/ne-po-pravilam|ShowActions/);
 assert.match(preview,/Играть/);
 const entry=asset('../../src/web-design/ShowEntry.tsx');
 assert.match(entry,/\/show\//);
 const menu=asset('client/01_LOBBY/screens/01_start/view.js');
 for(const label of ['Создать комнату','Войти по коду','Моя статистика'])assert.ok(menu.includes(label));
 assert.match(entry,/PremiumOverlay/);
 const files=['client/index.html','client/01_LOBBY/screens/01_start/view.js','client/01_LOBBY/screens/02_join/view.js','client/01_LOBBY/screens/05_room/view.js','client/01_LOBBY/shared/network.js'];
 for(const text of [section,...files.map(asset)])assert.doesNotMatch(text,/С ботами|Добавить бота|addDemo|botReady|\/practice\/|shared\/client\.js|268451/i);
 const foreign=films.filter(m=>m.year===2026&&m.region==='Мир');
 assert.equal(foreign.length,23);
 assert.equal(new Set(foreign.map(m=>m.format)).size,4);
});

test('Гостю доступны витрины, поиск и фильтры, материалы требуют Premium',async()=>{
 const {needsPremium}=await import('../leisure/app.js');
 for(const a of ['slide','movieView','showMore','type','quick','audience','filters','filter','clearFilters','apply','reset','search','moreMatches','close','back'])assert.equal(needsPremium(a),false,a);
 for(const a of ['catalogItem','detail','decide','calendarView','savedView','random','like','plan','pantry','premium','schedule','watched','startVoting','newAction'])assert.equal(needsPremium(a),true,a);
});

test('На странице Premium описаны разделы без названия шоу',()=>{
 const copy=readFileSync(new URL('../../../src/components/gnh-premium-wheel/gnh-experience.js',import.meta.url),'utf8').replaceAll('&nbsp;',' ')
 assert.doesNotMatch(copy,/Не по правилам/i)
 for(const label of ['Кино','Идеях','К столу','80 подборок','52 идеи','30 рецептов'])assert.ok(copy.includes(label))
})
