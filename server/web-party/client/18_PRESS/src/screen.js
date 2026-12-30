'use strict';
window.PressStage=(()=>{
const music=window.PressAudio,solo=()=>window.PressSolo;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,v,q,send,pending,last='';
const glyph={
 mic:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0ZM5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7z',check:'m4 12 5 5 11-11',close:'m5 5 14 14m-14 0L19 5',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
 menu:'M4 6h16M4 12h16M4 18h16',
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
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
function header(){
 const me=v.players[v.self],done=v.step==='result';
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.results[v.self].total:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o&&o.type>=0){
  const [name,desc]=ShowCards[12][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.failed?'Утечка не состоялась. Влияние возвращено.':o.refund?'Влияние возвращено. На эту цель выпал другой саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[12][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй выпуск')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('press'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';
const now=()=>solo()?.now()??Date.now()+offset;
const waiting=()=>v.ready.includes(v.self);
const name='Бред с печатью';
const wrap=body=>'<article>'+body+'</article>';
let recap=false,panel,local='',rev=0,saveTimer,main=null,backup=null,previous=0,syncAfter=0;
function init(r){
 r.innerHTML='<style>'+window.PressStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.pressSeal+'")';
}

function ready(){
 const label=({rules:'К модификаторам',reveal:v.round===3?'К итогам':'Следующий выпуск',result:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',waiting()?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',waiting());
}
function guide(){
 return '<div class="rules">'+list([
 ['Допиши новость','За полторы минуты придумай правдоподобный ответ на реальный вопрос.'],
 ['Найди правду','Среди выдумок спрятан настоящий ответ. Угадаешь — получишь 2 очка.'],
 ['Проведи редакцию','Первый голос за твою выдумку даст 2 очка, каждый следующий — ещё 1.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
const rules=()=>sec(art('Seal')+head('Три выпуска · до 12 очков',name)+guide()+'<p class="muted">До голосования не обсуждайте варианты и не ищите ответ в интернете.</p>',ready());
const paper=()=>'<div class="paper"><div class="mast">Ночная редакция <b>№ '+pad(v.round)+'</b></div><p>'+esc(v.question)+'</p></div>';
const advice=()=>v.hint?wrap(over('Тайный источник')+'<p>'+esc(v.hint)+'</p>'):v.suggestions?btn('ideas',ico('bolt')+' Три выдумки журналиста','outline'):'';
const meter=()=>'<div class="row"><small class="status"></small><small class="count"></small></div>';
const cards=()=>v.round===2&&effects()?btn('cards',ico('bolt')+(v.incoming&&!v.incoming.blocked?ShowCards[12][1][v.incoming.card][0]:v.order.type>=0?ShowCards[12][v.order.type][v.order.card][0]:'Мои карты')+ico('next'),'cardBadge'):'';
function writer(){
 const done=waiting();
 const form=done?wrap(over(v.draft?'Твоя версия':'Без выдумки')+'<p>'+esc(v.draft||'Ты сможешь проголосовать.')+'</p>'):
 '<div class="desk"><label for="draft">Твоя выдумка</label><textarea id="draft" rows="3" placeholder="Напиши свою версию…" autocomplete="off"></textarea>'+meter()+'</div>';
 return sec('<div class="story">'+art('Type')+paper()+'</div><div class="editor">'+(!done?advice():'')+form+'</div>',
 (v.suggestions&&!done?'':cards())+(done?btn('wait','Готовы '+v.ready.length+' из '+v.players.length,'cta',true):btn('publish','В печать '+ico('arrow'))+btn('passWrite','Пропустить выдумку','link')));
}
const letter=i=>'АБВГДЕЖЗИ'[i];
function ballot(){
 const done=waiting(),a=done?v.vote?.main:main,b=done?v.vote?.backup:backup;
 return sec(art('Find')+paper()+title('Где правда?')+
 (v.alternate?'<p>Сначала выбери основной ответ, затем запасной. Обман засчитывается только за основной голос.</p>':'')+
 '<div class="versions">'+list(v.options,(o,j)=>{
  const label=o.own?'Твоя выдумка':o.leak?'Утечка · это выдумка':a===j?'Твой голос':b===j?'Запасной':'';
  return btn('pick'+j,'<i>'+letter(j)+'</i><span>'+esc(o.text)+(label?'<small>'+label+'</small>':'')+'</span>'+
   (a===j||b===j?'<b>'+(v.alternate?(a===j?'1':'2'):ico('check'))+'</b>':''),'version'+(a===j||b===j?' chosen':'')+(o.leak?' leaked':''),done||o.own);
 })+'</div>',done?btn('wait','Готовы '+v.ready.length+' из '+v.players.length,'cta',true):
 btn('vote',v.alternate&&main!=null&&backup==null?'Выбери запасной':'Подтвердить голос '+ico('arrow'),'cta',main==null||v.alternate&&backup==null)+btn('passVote','Воздержаться','link'));
}
function reveal(){
 const x=v.story,r=v.results[v.self];
 const detail=r.truth+r.bluff>4?' · лимит 4':'';
 if(!recap)return sec(art('Seal')+head(x.category,x.title)+
 '<div class="paper truth"><div class="stamp">Проверено</div><strong>'+esc(x.truth)+'</strong><p>'+esc(x.explanation)+'</p>'+
 '<div class="row">'+btn('remind','Вопрос','remind')+'<a href="'+esc(x.source_url)+'" target="_blank" rel="noopener noreferrer">Источник ↗</a></div></div>',
 btn('recap','Кто кого обманул? '+ico('arrow')));
 return sec(head('Выпуск '+pad(v.round),'Кто кого обманул?')+
 '<div class="reward">'+crest+' +'+r.gain+'</div><p>За правду +'+r.truth+' · За обман +'+r.bluff+detail+'</p>'+
 (v.match?'<p class="muted">Твой текст совпал с верным ответом. Очки за авторство не начисляются.</p>':'')+
 over('Кто что придумал')+list(v.options,(o,j)=>'<article class="byline'+(o.truth?' real':'')+'"><div class="row"><b>'+letter(j)+' · '+(o.truth?'Правда':o.authors.length?o.authors.map(who).join(', '):'Резерв редакции')+'</b><small>Голосов · '+o.count+'</small></div><p>'+esc(o.text)+'</p>'+
 (j===v.vote?.main?over('Твой основной голос'):j===v.vote?.backup?over('Твой запасной голос'):'')+'</article>'),ready()+btn('story',ico('back')+' К разгадке','link'));
}
function result(){
 const sorted=v.results.slice().sort((a,b)=>b.total-a.total),best=Math.max(...sorted.map(x=>x.fooled));
 const top=sorted.filter(x=>x.fooled===best);
 return sec(art('Cup')+head('Итоги трёх выпусков','Номер сдан!')+
 '<div class="reward">'+crest+' +'+v.results[v.self].total+'</div>'+
 (best?wrap(over(top.length===1?'Барон небылиц':'Бароны небылиц')+'<strong>'+top.map(x=>who(x.i)).join(' · ')+'</strong><small>Голосов за выдумки · '+best+'</small>'):'<p>В этот раз никто не купился на выдумки игроков.</p>')+
 '<div class="ranking">'+list(sorted,x=>btn('rank'+x.i,person(x.i)+'<span>'+v.past.map(y=>'+'+y[x.i]).join(' · ')+'</span><b>'+x.total+'</b>'+ico('next'),'rank'+(x.i===v.self?' mine':'')))+'</div>'+
 btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 const label=({rules:'Правила',write:waiting()?'Ожидание':'В печать',vote:'Голосование',reveal:'Разгадка',result:'Итоги'})[v.step];
 return '<div class="stageBar">'+btn('help',ico('info')+' Помощь','plain')+'<b>'+label+'</b>'+
 (v.until?'<time></time><i></i>':'<span>'+(v.round?'Выпуск '+pad(v.round)+'/03':'')+'</span>')+'</div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Редакция',btn('help','Как играть','outline')+
 (effects()?btn('cards','Модификаторы','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('size','Состав редакции','outline'):'')+
 (isHost()&&!v.until&&!solo()?btn('force','Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
const ok=text=>Array.from(text).length<=150&&/[\p{L}\p{N}]/u.test(text.normalize('NFKC'))&&!/[\p{Cs}\u202A-\u202E\u2066-\u2069]/u.test(text);
function status(){
 if(v.step!=='write'||waiting())return;
 const n=Array.from(local).length;
 $('.count').textContent=n+' / 150';
 $('.status').textContent=n>150?'Сократи на '+(n-150):!ok(local)?v.draft?'Сохранён прошлый текст':'До 150 символов':local.trim()===v.draft?'Черновик сохранён':pending()||saveTimer?'Сохраняю…':'Не сохранено';
 $('[data-a="publish"]').disabled=!ok(local)||now()>=v.deadline;
}
function save(){
 saveTimer=null;
 if(v?.step!=='write'||waiting()||!ok(local)||now()>=v.deadline)return;
 send('draft',{text:local,rev:++rev});
}
function input(e){
 if(e.target.id!=='draft')return;
 local=e.target.value;
 clearTimeout(saveTimer);saveTimer=null;
 if(!e.isComposing&&ok(local))saveTimer=setTimeout(save,Math.max(0,Math.min(170,(v.deadline-now())/(solo()?.speed()||1)-400)));
 status();
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+bar()+({rules,write:writer,vote:ballot,reveal,result})[v.step]();
 if(v.step==='write'&&!waiting()){$('#draft').value=local;status()}
 $('section').scrollTop=y;
}
function clock(){
 if(!v.until)return;
 const t=now(),end=waiting()?v.until:v.deadline,n=Math.max(0,Math.ceil((end-t)/1000));
 $('time').textContent=pad(Math.floor(n/60))+':'+pad(n%60);
 $('.stageBar i').style.width=Math.max(0,Math.min(100,(end-t)*100/(end-v.writeStart)))+'%';
 $('.stageBar').classList.toggle('urgent',n<=5);
 if(previous!==n&&n<=3&&n>0)music.cue('tick');previous=n;
 if(!waiting()&&t>=v.deadline){$('#draft').disabled=true;status()}
 if(!n&&!pending()&&Date.now()>syncAfter){syncAfter=Date.now()+350;sync()}
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');panel=$('dialog');root.addEventListener('click',click);root.addEventListener('input',input);
 }
 v=x;q=round;send=post;pending=busy;music.scene(v.step,sound);
 const changed=v.phase!==old?.phase;
 if(changed){
  clearTimeout(saveTimer);saveTimer=null;
  if(panel.open)panel.close();
  previous=0;syncAfter=0;recap=false;main=null;backup=null;
  local=v.draft||'';rev=v.rev||0;
  music.cue(v.step);
 }
 rev=Math.max(rev,v.rev||0);
 const sig=JSON.stringify([v.phase,waiting(),waiting()?v.ready.length:0,sound]);
 if(last!==sig){if(v.step==='write'&&waiting()&&panel.open)panel.close();last=sig;draw(!changed)}
 else if(old?.rev!==v.rev)status();
 clock();
}
function stop(){
 clearTimeout(saveTimer);saveTimer=null;
 if(root){root.removeEventListener('click',click);root.removeEventListener('input',input)}
 root=null;v=null;last='';music.stop();
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k.startsWith('pick')?'key':k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);clock();return}
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние до лимита 8.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.results[i].total:0))+'</b></div>'));
 if(k==='help')return popup('Правила редакции',guide()+'<p>За выпуск можно получить до 4 очков, за три выпуска — до 12. Карты работают во втором выпуске.</p><p>Не ищи ответ и не подсказывай другим. Если время закончится, в игру попадёт последний сохранённый текст. Можно пропустить выдумку и всё равно голосовать.</p><p>Одинаковые выдумки объединяются. Каждый автор получает очки за все чужие основные голоса. Голосовать за свою версию нельзя. Запасной голос помогает только найти правду.</p>');
 if(k==='recap'||k==='story'){recap=k==='recap';draw();return}
 if(k==='remind')return popup('Вопрос редакции',paper());
 if(k==='cards')return popup('Модификаторы',effects());
 if(k==='speed'){solo().toggle();return panel.close()}
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Продолжить за всех?','<p>Ещё не готовы · '+(v.players.length-v.ready.length)+'. '+(v.step==='vote'?'Кто не подтвердил решение, воздержится.':'Все перейдут дальше.')+'</p>'+btn('confirmForce','Продолжить')+btn('close','Отмена','link'));
 if(k==='confirmForce'){panel.close();return send('force',{confirm:true})}
 if(k==='ready')return send('ready');
 if(k==='ideas')return popup('Карманный журналист',list(v.suggestions,(x,j)=>btn('use'+j,esc(x),'outline'))+'<p>Выбери текст и отредактируй его перед отправкой.</p>');
 if(k.startsWith('use')){panel.close();const el=$('#draft');el.value=v.suggestions[num];input({target:el});el.focus();return}
 if(k==='publish'){clearTimeout(saveTimer);saveTimer=null;return send('publish',{text:local,rev:++rev})}
 if(k==='passWrite')return popup('Пропустить выдумку?','<p>Черновик не попадёт в выпуск. Ты сможешь искать правду.</p>'+btn('skip','Пропустить')+btn('close','Назад','link'));
 if(k==='skip'){panel.close();clearTimeout(saveTimer);saveTimer=null;return send('publish',{text:'',rev:++rev})}
 if(k.startsWith('pick')){
  if(!v.alternate){main=main===num?null:num}
  else if(main===num){main=backup;backup=null}
  else if(backup===num)backup=null;
  else if(main==null)main=num;
  else backup=num;
  draw(true);return;
 }
 if(k==='vote'||k==='passVote'){
  const pass=k==='passVote';
  return popup(pass?'Воздержаться?':'Подтвердить выбор?',(pass?'<p>За уже отправленную выдумку ты всё равно получишь очки, если кто-то в неё поверит.</p>':[main,backup].filter(i=>i!=null).map((j,i)=>wrap(over(i?'Запасной':'Основной')+'<b>'+esc(v.options[j].text)+'</b>')).join(''))+
  btn(pass?'abstain':'lock','Подтвердить')+btn('close','Назад','link'));
 }
 if(k==='lock'||k==='abstain'){panel.close();return send('vote',{main:k==='lock'?main:null,backup:k==='lock'?backup:null})}
 if(k.startsWith('rank')){
  const x=v.results[num];
  return popup(who(num),list(v.past,(row,j)=>'<div class="row">Выпуск '+pad(j+1)+'<b>+'+row[num]+'</b></div>')+'<p>Голосов за выдумки · '+x.fooled+'</p><b>Очки шоу · +'+x.total+' из 12</b>');
 }
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[12][1][x.card][0]+(x.failed?' · Возврат':x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
