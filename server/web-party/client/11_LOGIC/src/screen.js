'use strict';
window.LogicStage=(()=>{
const music=window.LogicAudio,solo=()=>window.LogicSolo,now=()=>solo()?.now()??Date.now()+offset;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,pop,v,q,send,pending,last='',refreshAt=0,previous=-1,detail=null;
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
const letters=['А','Б','В'];
const card=id=>LogicBank.find(x=>x.id===id);
const who=i=>esc(v.players[i].name),mask=i=>img('mask'+v.players[i].avatar,'mask');
const pic=i=>'<div class="art">'+img('mind'+i)+'</div>';
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
const left=t=>Math.max(0,Math.ceil((t-now())/1000));
function init(r){
 r.innerHTML='<style>'+window.LogicStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.mind2+'")';
}

function header(){
 const me=v.players[v.self],done=v.step==='results';
 return '<header>'+btn('list',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.result.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
const active=()=>v.step==='guess'&&v.active&&!v.locked;
const deadline=()=>active()?v.deadline:v.until;
function timer(){
 if(!v.until)return '';
 const label=({choose:'Твой выбор',pair:'Назначение',guess:active()?'Твой прогноз':'Ожидание',reveal:'Раскрытие'})[v.step];
 return '<div class="timer">'+btn('rules',ico('info')+' 0'+v.round+' / 03','plain')+'<b>'+label+'</b><time></time><i></i></div>';
}
function ready(){
 const done=v.ready.includes(v.self);
 const label=({rules:'Я готов',reveal:v.round===3?'К итогам':'Следующая дилемма',results:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',done);
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o.type>=0){
  const [name,desc]=ShowCards[5][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок выбрал эту цель раньше.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[5][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только вторая дилемма')+parts.join('')+'</div>':'';
}
function guide(){
 return '<div class="rules">'+list([
 ['Реши за себя','У вас одна ситуация на всех. Тайно выбери один из трёх ответов за 30 секунд.'],
 ['Угадай ответ соперника','На экране появится имя одного из соперников. Попробуй угадать, какой из трёх вариантов ответа он выбрал. На это у тебя будет 35 секунд, если не вмешается модификатор.'],
 ['Сравни ответы','За совпадение получишь 4 очка. Три дилеммы, максимум 12 очков. Карты действуют во второй.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
function rules(){return sec(pic(1)+head('Три дилеммы','Чужая логика')+guide()+(effects()?btn('effects',ico('bolt')+'Мои модификаторы','outline'):''),ready())}
function category(d){
 return '<div class="topic">'+img('relic'+Math.floor((d.id-1)/3))+'<div>'+over(d.category)+title(esc(d.title))+'</div></div>';
}
function story(d){
 const [body,prompt]=d.situation.split('**');
 return '<article>'+list(body.trim().split('\n\n'),s=>'<p>'+esc(s)+'</p>')+'<b>'+esc(prompt)+'</b></article>';
}
const option=(d,i)=>d.options[i].split('\n\n');
function variants(d,guess){
 const chosen=guess?v.tries:[v.own];
 return '<div class="options">'+list(d.options,(x,i)=>{
  const [label,body]=option(d,i),on=chosen.includes(i);
  return '<div class="choice c'+i+(on?' selected':'')+'">'+btn('pick'+i,'<i>'+letters[i]+'</i><span>'+esc(label)+'</span>'+(on?ico('check'):''),'pick',v.locked||guess&&on&&(v.boost===1||v.attack===1))+
   btn('detail'+i,ico('info')+'<span class="sr">Подробнее об ответе '+letters[i]+'</span>','detail')+
   (detail===i?'<p>'+esc(body)+'</p>':'')+'</div>';
 })+'</div>';
}
function choose(){
 const d=card(v.id);
 const footer=v.locked?'<div class="wait">'+ico('lock')+'Твой ответ принят</div>':btn('lock','Подтвердить выбор','cta',v.own===null);
 return sec(category(d)+story(d)+variants(d,false)+btn('compare','Прочитать все варианты','link'),footer);
}
function mystery(){return img('relic8','mask concealed')}
function pairing(){
 if(!v.active)return idle();
 const hidden=v.target==null;
 return sec(over('Дилемма 0'+v.round+' / 03')+title('Чей выбор угадаешь?')+
 '<div class="orbit"><div class="wheel"></div><div class="axis">'+(hidden?mystery():mask(v.target))+'</div></div>'+
 head('Твоя цель',hidden?'Личность скрыта':who(v.target))+
 '<p class="lead">'+(hidden?'Имя откроется за 10 секунд до конца твоего прогноза.':'Вспомни, как этот человек обычно принимает решения.')+'</p>'+line);
}
function idle(){
 return sec(pic(1)+head('Дилемма 0'+v.round,'Ты пропускаешь ход')+'<p class="lead">Время выбора вышло. Ты увидишь ответы вместе со всеми.</p>'+line);
}
function modifier(){
 const parts=[];
 if(v.boost===0)parts.push(v.attack===1?'Выбери два разных ответа. Оба нажатия окончательные.':'Отметь два ответа. Нажми ещё раз, чтобы снять отметку.');
 if(v.boost===1)parts.push(v.tries.length?'Первая попытка мимо. Выбери другой ответ.':'Две попытки. Каждый ответ сразу фиксируется.');
 if(v.boost===2)parts.push('Фора добавила 20 секунд.');
 if(v.attack===0)parts.push('Цейтнот сократил время на 20 секунд.');
 if(v.attack===1&&v.boost!==0&&v.boost!==1)parts.push('Первое нажатие сразу фиксирует прогноз.');
 return parts.length?'<div class="note">'+parts.join(' ')+'</div>':'';
}
function guess(){
 if(!v.active)return idle();
 const d=card(v.id),hidden=v.target==null;
 const paired='<div class="target">'+(hidden?mystery():mask(v.target))+'<div>'+over('Чей ответ угадываешь')+'<strong>'+(hidden?'Личность скрыта':who(v.target))+'</strong></div>'+btn('story',ico('eye')+'<span class="sr">Ситуация</span>','plain')+'</div>';
 const prompt='<h3>'+esc(d.title)+'</h3>';
 const info=hidden?'<p class="hidden">Имя откроется через <b data-opens></b> с</p>':'';
 const immediate=v.attack===1||v.boost===1;
 const locked=v.tries.length?(v.boost===1?(v.retryHit?'Есть совпадение!':'Обе попытки мимо'):'Прогноз принят'):'Время вышло';
 const footer=v.locked?'<div class="wait">'+ico('lock')+locked+'</div>':immediate?'<div class="wait">'+ico('bolt')+'Нажми на ответ</div>':btn('lock','Подтвердить прогноз','cta',v.tries.length!==(v.boost===0?2:1));
 return sec(paired+info+prompt+(v.locked?'':modifier())+variants(d,true)+btn('story','Вспомнить ситуацию','link')+btn('compare','Сравнить варианты','link'),footer);
}
const short=(d,i)=>i==null?'Нет ответа':esc(option(d,i)[0]);
const display=(d,ids)=>ids.length?ids.map(i=>short(d,i)).join(' / '):'Нет прогноза';
function reveal(){
 const {id,skip,rows}=v.reveal,d=card(id),me=rows[v.self],target=rows[me.target];
 if(skip)return sec(pic(1)+head('Дилемма 0'+v.round,'Недостаточно ответов')+'<p class="lead">Выбор сделали меньше трёх игроков. Этот раунд пропущен.</p>',ready());
 const verdict=target?'<div class="verdict '+(me.gain?'hit':'miss')+'">'+over(d.title)+title(me.gain?'Совпадение!':me.tries.length?'Мимо!':'Время вышло')+
 '<div class="comparison"><div>'+mask(v.self)+'<small>Твой прогноз</small><b>'+display(d,me.tries)+'</b></div>'+
 '<em>+'+me.gain+'</em><div>'+mask(me.target)+'<small>'+who(me.target)+'</small><b>'+short(d,target.own)+'</b></div></div></div>':head('Дилемма 0'+v.round,'Ответы игроков');
 return sec(verdict+btn('compare','Сравнить варианты '+ico('eye'),'link')+over('Кто кого угадал')+
 '<div class="pairs">'+list(rows.filter(x=>x.target!==null),r=>btn('row'+r.i,mask(r.i)+'<span>'+who(r.i)+' '+ico('arrow')+' '+who(r.target)+'</span><b>+'+r.gain+'</b>'+ico('next'),'pairRow '+(r.gain?'yes':'')))+'</div>',ready());
}
function results(){
 const mine=v.result.find(x=>x.i===v.self);
 return sec(pic(3)+head('Чужая логика','Итоги')+'<div class="reward">'+crest+' +'+mine.gain+'</div>'+
 '<div class="pairs">'+list(v.result,({i,gain})=>'<div class="pairRow '+(i===v.self?'yes':'')+'">'+mask(i)+'<span>'+who(i)+'</span><b>+'+gain+'</b></div>')+'</div>'+
 btn('summary','Мои прогнозы '+ico('next'),'outline')+'<p>+1 к влиянию до лимита 8</p>',ready());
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
 frame.innerHTML=header()+timer()+({rules,choose,pair:pairing,guess,reveal,results})[v.step]();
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
 if(v.opens&&$('[data-opens]'))$('[data-opens]').textContent=left(v.opens);
 if((!remaining||v.opens&&now()>=v.opens)&&!pending()&&Date.now()>refreshAt){refreshAt=Date.now()+340;sync()}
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
  if(pop.open)pop.close();detail=null;previous=-1;
  music.cue(v.step==='reveal'?v.reveal.rows[v.self].gain?'hit':'miss':v.step);
 }else if(v.target!=null&&old?.opens){music.cue('pair')}
 const sig=[v.phase,v.ready.join(','),v.own,v.locked,v.target,v.tries?.join(',')].join('|');
 if(sig!==last){
  last=sig;draw(!changed);
 }else updateTime();
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue('tap');
 if(k==='close')return pop.close();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='list')return popup('Раунд '+q.position,btn('rules','Правила и карты','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('tableSize','Состав стола','outline'):'')+
 (isHost()&&!v.until&&!solo()?btn('force','Продолжить за всех','outline'):'')+btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
 if(k==='rules')return popup('Чужая логика',guide()+effects());
 if(k==='effects')return popup('Модификаторы',effects());
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="stats">'+mask(i)+'<b>'+esc(p.name)+'</b><span>'+ (p.score+(v.result?.find(x=>x.i===i)?.gain||0))+'</span></div>'));
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние до лимита 8.</p>');
 if(k==='speed'){solo().toggle();return pop.close()}
 if(k==='leave'){pop.close();return actions.leave()}
 if(k==='force')return popup('Перейти дальше?','<p>Подтверди переход за всех участников.</p>'+btn('forceOk','Продолжить за всех'));
 if(k==='forceOk'){pop.close();return send('force',{confirm:true})}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='story')return popup(esc(card(v.id).title),story(card(v.id)));
 if(k==='compare')return popup(esc(card(v.id).title),list(card(v.id).options,(o,i)=>'<article><b>'+letters[i]+' · '+esc(o.split('\n')[0])+'</b><p>'+esc(o.split('\n\n')[1])+'</p></article>'));
 if(k.startsWith('detail')){
  detail=detail===num?null:num;draw(true);
  if(detail!=null) $('.choice.c'+num).scrollIntoView({block:'nearest'});
  return;
 }
 if(k.startsWith('row')){
  const {id,rows}=v.reveal,entry=rows[num],d=card(id);
  return popup(who(num)+' → '+who(entry.target),over('Прогноз')+'<p>'+display(d,entry.tries)+'</p>'+line+over('Ответ')+'<p>'+short(d,rows[entry.target].own)+'</p><strong>+'+entry.gain+'</strong>');
 }
 if(k==='summary')return popup('Мои прогнозы',list(v.turns,t=>{
  const d=card(t.id),m=t.rows[v.self],a=t.rows[m.target];
  return '<article><b>'+esc(d.title)+' · +'+m.gain+'</b><p>'+(a?'Прогноз — '+display(d,m.tries)+'<br>'+who(m.target)+' — '+short(d,a.own):'Раунд пропущен')+'</p></article>';
 }));
 if(pending())return;
 if(k==='lock')return send('lock');
 if(k.startsWith('pick')){
  const remove=v.step==='guess'&&v.boost===0&&v.tries.includes(num);
  if(v.step==='guess'&&v.boost===0&&!remove&&v.tries.length===2)return notify('Сначала сними одну отметку.');
  return send(remove?'remove':'pick',{choice:num});
 }
}
return {stop,tick};
})();
