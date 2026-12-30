'use strict';
window.ExpoStage=(()=>{
const music=window.ExpoAudio,solo=()=>window.ExpoSolo;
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
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.results[v.self].gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o&&o.type>=0){
  const [name,desc]=ShowCards[11][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель выпал другой саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[11][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Твои модификаторы')+parts.join('')+'</div>':'';
}
const art=k=>'<div class="art">'+img('expo'+k)+'</div>';
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';
const now=()=>solo()?.now()??Date.now()+offset;
const waiting=()=>v.ready.includes(v.self);
const name='Гениально.<br><em>Бесполезно.</em>';
const wrap=body=>'<article>'+body+'</article>';
let panel,bids=[],syncAfter=0,previous=0;
function init(r){
 r.innerHTML='<style>'+window.ExpoStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.expoShow+'")';
}

function ready(){
 const hold=waiting(),need=v.step==='prep'&&(v.choice===null||v.press===null);
 let label=hold?'Готовы '+v.ready.length+' из '+v.players.length:
 need?v.choice===null?'Выбери проект':'Выбери вопрос':
 ({rules:'К модификаторам',prep:'Я готов',result:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',label+(hold||need?'':' '+ico('arrow')),'cta',hold||need);
}
function guide(){
 return '<div class="rules">'+list([
 ['Собери идею','Свяжи изобретение, аудиторию и функцию в один продукт.'],
 ['Продай мечту','У тебя полторы минуты на выступление. Затем у вас с инвестором одна минута на вопрос и ответ.'],
 ['Вложись в лучшие','Раздай 4 жетона двум проектам. Получишь по 2 очка за жетон, до 12.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
const rules=()=>sec(art('Show')+head('Выставка изобретений',name)+guide(),ready());
function project(x){
 return '<div class="project"><h2>'+esc(x.product)+'</h2><div>'+over('Для кого')+'<p>'+esc(x.audience)+'</p></div><div>'+over('Обязательная функция')+'<p>'+esc(x.feature)+'</p></div></div>';
}
const choice=(a,b,on)=>btn(a,b+(on?ico('check'):''),'choice'+(on?' chosen':''),waiting());
function prep(){
 const mine=v.sequence.indexOf(v.self)+1;
 const pick=v.projects.length===1?project(v.projects[0]):
 '<div class="choices">'+list(v.projects,(x,i)=>choice('idea'+i,project(x),v.choice===i))+'</div>';
 const qs=v.questions.length===3?over('Выбери вопрос инвестора')+list(v.questions,(x,i)=>choice('press'+i,esc(x),v.press===i)):
 v.questions.length?wrap(over('Тебя спросят')+'<b>'+esc(v.questions[0])+'</b>'):'';
 const challenge=v.flaw?wrap(over('Преврати недостаток в плюс')+'<b>'+esc(v.flaw)+'</b>'):
  v.incoming?.card===0&&!v.incoming.blocked?wrap(over('Телемагазин в три ночи')+'<b>Добавь восторг, нелепое обещание и спецпредложение.</b>'):'';
 const badge=v.incoming&&!v.incoming.blocked?ShowCards[11][1][v.incoming.card][0]:v.order.type>=0?ShowCards[11][v.order.type][v.order.card][0]:'Мои карты';
 const cards=effects()?btn('cards',ico('bolt')+badge+ico('next'),'cardBadge'):'';
 return sec(art('Plan')+head('Только на твоём экране · выход № '+mine,v.projects.length>1?'Выбери проект':'Твой стартап')+challenge+pick+qs+
 '<div class="duty">'+over('Ты задаёшь вопрос')+person(v.askFor)+'</div>'+
 btn('order','Порядок выступлений '+ico('next'),'outline')+
 '<p class="muted">Говорите за столом или в звонке. Когда все будут готовы, начнётся первое выступление.</p>',cards+ready());
}
function live(){
 const own=v.speaker===v.self,ask=v.ask===v.self,qa=v.step==='question';
 let cue;
 if(qa){
  cue=v.question?wrap(over(ask?'Прочитай вслух':'Вопрос инвестора')+'<strong>'+esc(v.question)+'</strong>'):
  '<p>'+(ask?'Задай один вопрос о проекте.':v.missing?'Инвестор вышел. Можно продолжить презентацию.':own?'Ответь на вопрос. Если его нет, продолжай презентацию.':'Вопрос задаёт '+who(v.ask)+'.')+'</p>';
 }else{
  cue=own?'<p>'+(v.flaw?'Преврати недостаток в плюс. '+esc(v.flaw):v.tv?'Ты в ночном телемагазине. Добавь восторг, нелепое обещание и спецпредложение.':'Объясни инвесторам, почему им стоит вложиться в эту идею.')+'</p>':
   ask?'<p>'+(v.question?'Приготовься прочитать вопрос.':'Придумай один вопрос об этом изобретении.')+'</p>':
   '<p>Слушай презентацию. Голосование начнётся после всех выступлений.</p>';
  if(v.question)cue+=wrap(over('Вопрос после выступления')+'<b>'+esc(v.question)+'</b>');
 }
 const upcoming=v.sequence.slice(v.slot+1).find(i=>!v.skips.includes(i));
 return sec('<div class="live">'+art('Mic')+'<div class="liveName">'+person(v.speaker)+'</div>'+
 over('Выход '+(v.slot+1)+' из '+v.players.length+' · '+(qa?ask?'Твой вопрос':own?'Твой ответ':'Вопрос инвестора':own?'Твой выход':ask?'Ты инвестор':'На сцене'))+'</div>'+
 '<div class="brief">'+project(v.project)+'<div class="cue">'+cue+'</div>'+
 (upcoming!=null?'<div class="duty">'+over('Дальше')+person(upcoming)+'</div>':'<div class="over">Дальше · инвестиции</div>')+'</div>');
}
const eligible=()=>v.sequence.filter(i=>i!==v.self&&v.projects[i]);
const sum=()=>bids.reduce((a,b)=>a+b,0);
function invest(){
 const ids=eligible(),n=sum(),left=4-n,hold=waiting();
 const spent=bids.filter(Boolean).length,full=ids.length===1?n===3:n===4&&spent===2;
 const tip=ids.length>1?'Вложи 3 + 1 или 2 + 2 в два разных проекта.':ids.length?'Доступен один проект. Вложи 3 жетона или воздержись.':'Нет доступных проектов. Можно воздержаться.';
 const counter='<div class="budget">'+over(hold?'Вложено':'Осталось')+'<div class="coins">'+list([1,2,3,4],j=>'<i class="'+(j<=(hold?n:left)?'lit':'')+'">✦</i>')+'</div><strong>'+(hold?n:left)+'</strong></div>';
 const listCards=list(ids,i=>'<article class="bid'+(bids[i]?' funded':'')+'">'+
 '<div class="duty">'+person(i)+'<div class="adjust">'+btn('less'+i,'−','step',hold||!bids[i])+'<strong>'+bids[i]+'</strong>'+btn('more'+i,'+','step',hold||!left||bids[i]>=3||(!bids[i]&&spent===2))+'</div></div>'+
 btn('details'+i,esc(v.projects[i].product)+ico('next'),'detail')+'</article>');
 return sec(head('Тайное голосование','Куда вложиться?')+'<p>'+(hold?'Решение принято. Суммы откроются вместе с итогами.':tip)+'</p>'+counter+listCards,
 hold?btn('wait','Готовы '+v.ready.length+' из '+v.players.length,'cta',true):
 (ids.length?btn('invest','Вложить жетоны '+ico('arrow'),'cta',!full):'')+btn('pass','Воздержаться',ids.length?'link':'cta'));
}
function result(){
 const sorted=v.results.slice().sort((a,b)=>b.raw-a.raw||a.i-b.i),top=sorted.filter(x=>x.favorite);
 const label=top.length>1?'Фавориты выставки':top.length?'Фаворит выставки':'Без инвестиций';
 return sec(art('Cup')+head('Итоги выставки',label)+
 (top.length?'<div class="winners">'+top.map(x=>who(x.i)).join(' · ')+'</div>':'')+
 '<div class="reward">'+crest+' +'+v.results[v.self].gain+'</div>'+
 '<div class="ranking">'+list(sorted,x=>btn('rank'+x.i,person(x.i)+'<span>'+(x.skip?'Пропуск':'✦ '+x.raw)+'</span><b>+'+x.gain+'</b>'+ico('next'),'rank'+(x.i===v.self?' mine':'')))+'</div>'+
 '<p class="muted">Нажми на имя, чтобы увидеть расчёт очков.</p>'+btn('attacks','Кто купил саботаж','link'),ready());
}
function bar(){
 const label=({rules:'Правила',prep:'Подготовка',pitch:'Презентация',question:'Вопрос',invest:'Инвестиции',result:'Итоги'})[v.step];
 return '<div class="stageBar">'+btn('help',ico('info')+' Помощь','plain')+'<b>'+label+'</b>'+
 (v.until?'<time></time><i></i>':'<span>'+(v.training?'Тренировка':'')+'</span>')+'</div>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Выставка',btn('help','Как играть','outline')+
 (v.sequence?btn('order','Порядок выступлений','outline'):'')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('size','Состав стола','outline'):'')+
 (isHost()&&!v.until&&!solo()?btn('force','Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step+(v.until?' onStage':'');
 frame.innerHTML=header()+bar()+({rules,prep,pitch:live,question:live,invest,result})[v.step]();
 $('section').scrollTop=y;
}
function clock(){
 if(!v.until)return;
 const t=now(),n=Math.max(0,Math.ceil((v.until-t)/1000));
 $('time').textContent=pad(Math.floor(n/60))+':'+pad(n%60);
 $('.stageBar i').style.width=Math.max(0,Math.min(100,(v.until-t)/10/v.seconds))+'%';
 $('.stageBar').classList.toggle('urgent',n<=5);
 if(previous!==n&&n<=3&&n>0)music.cue('tick');previous=n;
 if(!n&&!pending()&&Date.now()>syncAfter){syncAfter=Date.now()+350;sync()}
}
function tick(r,x,round,post,busy){
 const old=v;
 if(root!==r){
  root=r;init(r);frame=$('main');panel=$('dialog');root.addEventListener('click',click);
 }
 v=x;q=round;send=post;pending=busy;music.scene(v.step,sound);
 const changed=v.phase!==old?.phase;
 if(changed){
  if(panel.open)panel.close();
  previous=0;syncAfter=0;
  if(v.step==='invest')bids=v.ballot?.slice()||v.players.map(()=>0);
  music.cue(v.step);
 }
 if(v.ballot)bids=v.ballot.slice();
 const sig=JSON.stringify([v.phase,v.choice,v.press,v.ready,v.skips,v.absent,v.missing,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 clock();
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(/^(more|less)/.test(k)?'coin':k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);clock();return}
 if(k==='cash')return popup('Влияние','<p>Инвестиционные жетоны действуют только на этой выставке. После неё каждый получит 1 влияние до лимита 8.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.results[i].gain:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',guide()+'<p>Говорите вслух за столом или в звонке. Задайте один вопрос о продукте. Если вопроса нет, изобретатель может продолжить выступление.</p><p>Раздай 3 + 1 или 2 + 2. Если доступен только один чужой проект, можно вложить в него 3 жетона. Всегда можно воздержаться.</p><p>Фаворит получает больше всех жетонов. При равенстве звание делят. Очки шоу зависят ещё и от карт.</p>');
 if(k==='cards')return popup('Карты выставки',effects());
 if(k==='order')return popup('Порядок выходов',list(v.sequence,(j,i)=>'<div class="pair"><b>'+pad(i+1)+'</b>'+person(j)+(v.skips.includes(j)?'<small>Пропуск</small>':isHost()&&v.absent.includes(j)?btn('skip'+j,'Пропустить','plain'):'')+'</div>'));
 if(k.startsWith('skip'))return popup('Пропустить выход?','<p>Игрок '+who(num)+' вышел из комнаты. Этот проект не участвует в голосовании.</p>'+btn('omit'+num,'Пропустить')+btn('order','Назад','link'));
 if(k.startsWith('omit')){panel.close();return send('skip',{target:num,confirm:true})}
 if(k==='speed'){solo().toggle();return panel.close()}
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Продолжить за всех?','<p>Ещё не готовы · '+(v.players.length-v.ready.length)+'. '+(v.step==='invest'?'Кто не подтвердил решение, воздержится.':v.step==='prep'?'Для тех, кто не выбрал вариант, останется первый.':'Все перейдут дальше.')+'</p>'+btn('confirmForce','Продолжить')+btn('close','Отмена','link'));
 if(k==='confirmForce'){panel.close();return send('force',{confirm:true})}
 if(k==='ready')return send('ready');
 if(k.startsWith('idea')||k.startsWith('press'))return send('choose',{field:k.startsWith('idea')?'choice':'press',index:num});
 if(k.startsWith('details'))return popup(who(num),project(v.projects[num]));
 if(k.startsWith('more')||k.startsWith('less')){bids[num]+=k.startsWith('more')?1:-1;draw(true);return}
 if(k==='invest'||k==='pass')return popup(k==='pass'?'Воздержаться?':'Подтвердить вложения?',(k==='pass'?'<p>Все твои жетоны сгорят.</p>':list(eligible().filter(j=>bids[j]),j=>'<div class="duty">'+person(j)+'<b>✦ '+bids[j]+'</b></div>'))+
 '<p>После подтверждения решение изменить нельзя.</p>'+btn(k==='pass'?'abstain':'lock','Подтвердить')+btn('close','Назад','link'));
 if(k==='lock'||k==='abstain'){panel.close();return send('vote',{ballot:k==='lock'?bids.slice():bids.map(()=>0)})}
 if(k.startsWith('rank')){
  const x=v.results[num];
  return popup(who(num),x.skip?'<p>Проект пропущен.</p>':project(v.projects[num])+
   '<p>Жетоны · '+x.raw+' × 2</p>'+(x.tax?'<p>Налог на воздух · −2</p>':'')+(x.bonus?'<p>Бизнес-ангел · +2</p>':'')+
   '<b>Очки шоу · +'+x.gain+' из 12</b>');
 }
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[11][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
