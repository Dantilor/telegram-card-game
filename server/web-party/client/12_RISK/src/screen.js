'use strict';
window.RiskStage=(()=>{
const music=window.RiskAudio,solo=()=>window.RiskSolo,now=()=>solo()?.now()??Date.now()+offset;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,pop,v,q,send,pending,last='',refreshAt=0,previous=-1,review=0;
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
Object.assign(glyph,{next:'m9 6 6 6-6 6',
 info:'M12 2a10 10 0 1 1-.01 0M12 11v5m0-9v.3'
});
const coin=img('token0','tiny'),crest=img('crown','tiny'),pad=n=>String(n).padStart(2,'0');
const esc=CrisisScreen.esc;
const list=(a,f)=>a.map(f).join('');
const who=i=>esc(v.players[i].name),mask=i=>img('mask'+v.players[i].avatar,'mask');
const pic=i=>'<div class="art">'+img('temple'+i)+'</div>';
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
const left=t=>Math.max(0,Math.ceil((t-now())/1000));
function init(r){
 r.innerHTML='<style>'+window.RiskStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.temple1+'")';
 r.querySelector('main').style.setProperty('--altar','url("'+window.CrisisImages.temple3+'")');
 r.querySelector('main').style.setProperty('--tile','url("'+window.CrisisImages.jewel6+'")');
}

function header(){
 const me=v.players[v.self],done=v.step==='results';
 return '<header>'+btn('list',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.result.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function timer(){
 if(!v.until)return '';
 const label=({inspect:'Осмотр',choose:v.locked?'Ожидание':'Выбор',freeze:'Фиксация',reveal:'Раскрытие',tally:'Добыча'})[v.step];
 return '<div class="timer">'+btn('rules',ico('info')+' 0'+v.round+' / 03','plain')+'<b>'+label+'</b><time></time><i></i></div>';
}
function ready(){
 const done=v.ready.includes(v.self);
 const label=({rules:'Я готов',inspect:'К выбору плит',tally:v.round===3?'К итогам':'Следующее поле',results:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',done);
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o.type>=0){
  const [name,desc]=ShowCards[6][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок выбрал эту цель раньше.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[6][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй раунд')+parts.join('')+'</div>':'';
}
function guide(){
 return '<div class="rules">'+list([
 ['Займи четыре клетки','За 40 секунд выбери любые четыре плиты. Нажми ещё раз, чтобы снять отметку.'],
 ['Обойди соперников','Если на одной плите сойдутся несколько игроков, кристалл разобьётся. Карты действуют во втором раунде.'],
 ['Собери добычу','Чем дороже кристаллы, тем больше очков шоу. За три раунда можно набрать 12 очков.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
const gem=(n,c='')=>img('jewel'+n,'gem '+c);
const deadline=()=>v.step==='choose'&&!v.locked?v.deadline:v.until;
const coords=i=>'АБВГДЕЖЗ'[i%v.config.side]+(Math.floor(i/v.config.side)+1);
const names=['Пустая клетка','Обычный','Редкий','Легендарный'];
function legend(){
 return '<div class="legend">'+list([1,2,3],n=>'<div>'+gem(n-1)+'<span>'+names[n]+'<strong>+'+n+'</strong></span></div>')+'</div>';
}
function stock(){
 const c=v.config;
 return '<div class="stock">'+list([c.empty,c.ordinary,c.rare,c.legendary],(count,i)=>'<div>'+(i?gem(i-1):'<i>·</i>')+'<span>'+(i?names[i]:'Пусто')+'</span><b>× '+count+'</b></div>')+'</div>';
}
function rates(){
 return legend()+'<p>Пустая клетка даёт 0. Очки шоу считаются по сумме добычи за один раунд.</p><div class="rates">'+list(['0','1–2','3–4','5–6','7+'],(val,i)=>'<div>'+val+'<b>+'+i+'</b></div>')+'</div>';
}
function rules(){
 return sec(pic(0)+head('Храм ягуара','Территория риска')+guide()+legend()+
 (effects()?btn('effects',ico('bolt')+'Мои модификаторы','outline'):'')+btn('rates','Как начисляются очки?','link'),ready());
}
function board(out=null){
 const n=v.config.side;
 const picks=out?out.rows[v.self].picks:v.picks;
 const can=v.step==='choose'&&!v.locked;
 return '<div class="frame"><div class="grid" style="--n:'+n+'">'+list(Array.from({length:n*n},(_,id)=>id),c=>{
  const selected=picks.includes(c),i=picks.indexOf(c),off=!out&&v.blocked.includes(c);
  const known=out?out.board[c]:v.known[c],res=out?.cells[c];
  const clash=known>0&&res?.ids.length>1,broken=clash&&res.winner==null;
  const armor=out?out.rows[v.self].armor.includes(c):v.armor.includes(c);
  const win=res?.winner===v.self;
  const cls=['tile',known===undefined?'sealed':'shown',off?'banned':'',selected?'mine':'',win?'win':'',broken?'broken':'',armor?'guard':'',known===0?'empty':''].join(' ');
  let icon=off?gem(4):broken?gem(5):known===0?'<span class="void">·</span>':known?gem(known-1):selected?'<strong>'+(i+1)+'</strong>':'';
  if(out&&res.ids.length)icon+='<small>'+res.ids.length+'</small>';
  if(armor)icon+='<i>'+gem(3)+'</i>';
  if(win)icon+='<em>'+ico('check')+'</em>';
  if(!out&&selected&&known!==undefined)icon+='<small>'+(i+1)+'</small>';
  const label=coords(c)+(off?' закрыта':known!==undefined?' '+names[known]:'')+(selected?' выбрана':'')+(armor?' броня':'');
  const delay=(c%n+Math.floor(c/n))*(solo()?.speed()===10?22:95);
  return '<button class="'+cls+'" aria-label="'+label+'" aria-pressed="'+selected+'" data-a="'+(out?'see':'cell')+c+'" style="--lag:'+delay+'ms" '+(!out&&(!can||off)?'disabled':'')+'>'+icon+'</button>';
 })+'</div></div>';
}
function chips(){
 const active=v.step==='choose'&&!v.locked&&v.boost===2;
 return '<div class="chips">'+list(Array.from({length:v.limit},(_,i)=>v.picks[i]),(c,i)=>{
  const armed=v.armor.includes(c);
  return btn('guard'+c,(active||armed?gem(3):'')+(c===undefined?'—':coords(c)),'tag'+(armed?' armed':''),!active||c===undefined);
 })+'</div>';
}
function headline(heading,sub,icon){
 return '<div class="ribbon">'+gem(icon)+'<div>'+over(sub)+title(heading)+'</div>'+btn('rates',ico('info')+'<span class="sr">Стоимость</span>','plain')+'</div>';
}
function field(){
 const inspect=v.step==='inspect',freeze=v.step==='freeze',count=v.picks.length,n=v.config.side;
 let tag='Поле '+n+' × '+n,heading=inspect?'Изучи поле':freeze?'Печать храма':v.locked?'Выбор принят':'Выбрано '+count+' из '+v.limit;
 if(v.round===2){
  const cards=[v.boost>=0?ShowCards[6][0][v.boost][0]:null,v.attack>=0?ShowCards[6][1][v.attack][0]:null].filter(Boolean);
  if(cards.length)tag=cards.join(' · ');
 }
 let message=inspect?'Изучи, что спрятано под плитами. Начнём, когда все будут готовы.':
  freeze?'Печати закрыты. Сейчас узнаем, кто выбрал те же клетки.':
  v.locked?'Твои отметки сохранены. Ждём остальных.':
  v.boost===2?'Нажми на координаты под полем, чтобы защитить до двух клеток.':
  v.blocked.length?'Замки отмечают недоступные клетки.':'Нажми на плиту, чтобы выбрать её или снять отметку.';
 if(inspect&&(v.boost===0||v.boost===3))message='Открытые клетки видишь только ты. Запомни, где лежат кристаллы.';
 const foot=inspect?ready():freeze?'<div class="seal">'+ico('lock')+'Сверяем выбор игроков</div>':
 v.locked?'<div class="seal">'+ico('lock')+'Выбор зафиксирован</div>':btn('lock','Подтвердить выбор '+ico('check'),'cta',count!==v.limit);
 return sec(headline(heading,tag,freeze?4:7)+board()+(inspect?stock():chips())+'<p class="tip">'+message+'</p>',foot);
}
function report(out,i){
 const {won,broken,picks,fragile}=out.rows[i];
 return '<div class="finds">'+(list(picks,c=>{
  const win=won.includes(c),fail=broken.includes(c);
  const item=out.board[c],amount=win?item-Number(fragile===c):0;
  let label=fail?out.cells[c].winner===null?'Разбит':'Чужая броня':win?out.rows[i].armor.includes(c)&&out.cells[c].ids.length>1?'Броня спасла':names[item]:'Пусто';
  if(fragile===c)label+=' · Хрупкий −1';
  return '<div><b>'+coords(c)+'</b>'+(item?gem(item-1):'<i></i>')+'<span>'+label+'</span><b>+'+amount+'</b></div>';
 })||'<p>Нет выбранных клеток</p>')+'</div>';
}
function reveal(){
 const mine=v.out.rows[v.self];
 return sec(headline('Добыча '+mine.loot,'Открытые плиты',2)+board(v.out)+
 '<p class="tip">Твои клетки в золотой рамке. Число показывает, сколько игроков выбрали плиту. Нажми на неё для подробностей.</p>',
 btn('loot','Моя добыча · +'+mine.gain+' '+crest,'outline'));
}
const ranking=(rows,total=false)=>'<div class="pairs">'+list(rows,r=>btn('row'+r.i,mask(r.i)+'<span>'+who(r.i)+'</span>'+gem(0)+'<small>'+(total?r.total:r.loot)+'</small>'+crest+'<b>+'+r.gain+'</b>','pairRow'+(r.i===v.self?' yes':'')))+'</div>';
function tally(){
 const me=v.out.rows[v.self];
 return sec(headline('Добыча '+me.loot+' · +'+me.gain+' очк.','Твой результат',2)+report(v.out,v.self)+
 btn('review','Посмотреть поле '+ico('eye'),'outline')+over('Результаты раунда')+ranking(v.out.rows.slice().sort((a,b)=>b.loot-a.loot)),ready());
}
function results(){
 const mine=v.result.find(x=>x.i===v.self);
 return sec(pic(2)+head('Территория риска','Храм закрыт')+'<div class="reward">'+crest+' +'+mine.gain+'</div>'+
 ranking(v.result,true)+btn('history','Три поля '+ico('eye'),'outline')+
 (v.attacks.length?btn('authors','Кто устроил саботаж?','link'):'')+'<p>+1 к влиянию до лимита 8</p>',ready());
}
function recap(){
 const out=v.rounds?.[review]||v.out;
 popup('Поле '+((v.rounds?review:v.round-1)+1),board(out)+'<p>Выбери плиту, чтобы увидеть участников.</p>'+btn('loot','Моя добыча','outline')+(v.rounds?btn('history','Все поля','link'):''));
}
function explain(c){
 const out=v.rounds?.[review]||v.out,{ids,winner}=out.cells[c],value=out.board[c];
 const msg=!value?'Пусто':!ids.length?'Никто не выбрал эту плиту':winner===null?'Кристалл разбился':ids.length>1?'Кристалл спасла броня':'Кристалл добыт';
 const info=list(ids,i=>'<div class="stats">'+mask(i)+'<b>'+who(i)+'</b>'+(out.rows[i].armor.includes(c)?gem(3):'')+'<span>+'+(i===winner?value-Number(out.rows[i].fragile===c):0)+'</span></div>');
 return popup('Плита '+coords(c),(value?gem(value-1,'large')+over(names[value]+' · '+value):'')+'<h3>'+msg+'</h3>'+info+
 (winner!==null&&out.rows[winner].fragile===c?'<p>Хрупкий кристалл уменьшил добычу на 1.</p>':'')+btn(v.step==='reveal'?'close':'review','К полю','outline'));
}
function popup(t,s){
 pop.innerHTML='<div class="toolbar"><h2>'+t+'</h2>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!pop.open)pop.showModal();
 pop.scrollTop=0;
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function draw(keep=false){
 const old=$('section'),y=keep&&old?old.scrollTop:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+timer()+({rules,inspect:field,choose:field,freeze:field,reveal,tally,results})[v.step]();
 $('section').scrollTop=y;
 updateTime();
}
function updateTime(){
 if(!v.until)return;
 const t=deadline(),remaining=left(t),el=$('time');
 if(el){
  const label=pad(Math.floor(remaining/60))+':'+pad(remaining%60);
  if(label!==el.textContent)el.textContent=label;
  const bar=$('.timer i');
  if(bar)bar.style.width=Math.max(0,Math.min(100,(t-now())*100/(t-v.start)))+'%';
  $('.timer').classList.toggle('urgent',remaining<=5);
  if(remaining&&previous!==remaining&&remaining<=3)music.cue('tick');
  previous=remaining;
 }
 if((!remaining)&&!pending()&&Date.now()>refreshAt){refreshAt=Date.now()+340;sync()}
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');pop=$('dialog');root.addEventListener('click',click);
 }
 v=x;q=round;send=post;pending=busy;
 const changed=v.phase!==old?.phase;
 music.scene(v.step,sound);
 if(changed){
  if(pop.open)pop.close();review=0;previous=-1;
  if(v.step==='reveal'){
   const row=v.out.rows[v.self];
   music.reveal(row.broken.length,row.gain,solo()?.speed()===10);
  }else music.cue(v.step);
 }
 const sig=[v.phase,v.ready.join(','),v.locked,v.picks?.join(','),v.armor?.join(',')].join('|');
 if(sig!==last){
  last=sig;draw(!changed);
 }else updateTime();
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k.startsWith('cell')?'stone':k.startsWith('guard')?'guard':'tap');
 if(k==='close')return pop.close();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='list')return popup('Раунд '+q.position,btn('rules','Правила и карты','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('tableSize','Состав стола','outline'):'')+
 (isHost()&&!v.until&&!solo()?btn('force','Продолжить за всех','outline'):'')+btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
 if(k==='rules')return popup('Территория риска',guide()+rates()+effects());
 if(k==='effects')return popup('Модификаторы',effects());
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="stats">'+mask(i)+'<b>'+esc(p.name)+'</b><span>'+ (p.score+(v.result?.find(x=>x.i===i)?.gain||0))+'</span></div>'));
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние до лимита 8.</p>');
 if(k==='speed'){solo().toggle();return pop.close()}
 if(k==='leave'){pop.close();return actions.leave()}
 if(k==='force')return popup('Перейти дальше?','<p>Подтверди переход за всех участников.</p>'+btn('forceOk','Продолжить за всех'));
 if(k==='forceOk'){pop.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='rates')return popup('Ценность добычи',rates());
 if(k==='see'+num)return explain(num);
 if(k==='review')return recap();
 if(k==='history')return popup('Три поля',list(v.rounds,(out,i)=>btn('map'+i,'Поле 0'+(i+1)+' · Добыча '+out.rows[v.self].loot+' · +'+out.rows[v.self].gain+' '+crest,'outline')));
 if(k.startsWith('map')){review=num;return recap()}
 if(k==='authors')return popup('Саботажи',list(v.attacks,x=>'<article><b>'+who(x.i)+' → '+who(x.target)+'</b><p>'+ShowCards[6][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p></article>'));
 if(k.startsWith('row')&&v.rounds)return popup(who(num),list(v.rounds,(out,i)=>over('Поле 0'+(i+1)+' · +'+out.rows[num].gain+' очк.')+report(out,num)));
 if(k==='loot'||k.startsWith('row')){
  const i=k==='loot'?v.self:num,out=v.rounds?.[review]||v.out;
  return popup(who(i),report(out,i)+over('Добыча '+out.rows[i].loot+' · +'+out.rows[i].gain+' очк.')+(v.step==='results'?btn('review','К полю','outline'):''));
 }
 if(k==='lock')return send('lock');
 if(k.startsWith('cell')){
  if(!pending()&&v.picks.length===v.limit&&!v.picks.includes(num))return notify('Сначала сними одну отметку.');
  return send('pick',{cell:num});
 }
 if(k.startsWith('guard'))return send('armor',{cell:num});
}
return {stop,tick};
})();
