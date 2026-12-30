'use strict';
window.PactStage=(()=>{
const music=window.PactAudio,solo=()=>window.PactSolo,now=()=>solo()?.now()??Date.now()+offset;
const $=s=>root.querySelector(s),img=(k,c='')=>'<img alt="" class="'+c+'" src="'+window.CrisisImages[k]+'">';
let root,frame,pop,v,q,send,pending,last='',refreshAt=0,previous=-1;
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
const pic=i=>'<div class="art">'+img('ball'+i)+'</div>';
const line='<div class="line"><i></i></div>';
const head=(tag,t)=>'<div class="heading">'+over(tag)+title(t)+'</div>';
const sec=(body,buttons='')=>'<section>'+body+'</section>'+(buttons?'<footer>'+buttons+'</footer>':'');
const left=t=>Math.max(0,Math.ceil((t-now())/1000));
function init(r){
 r.innerHTML='<style>'+window.PactStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.ball1+'")';
}

function header(){
 const me=v.players[v.self],done=v.step==='results';
 return '<header>'+btn('list',ico('menu')+'РАУНД '+pad(q.position)+' / 06','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.result.find(x=>x.i===v.self).gain:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function timer(){
 if(solo()&&v.step==='results')return '';
 const label=({rules:'Правила',pair:'Партнёры',talk:'Переговоры',decide:'Решение',reveal:'Раскрытие',results:'Итоги'})[v.step];
 return '<div class="timer">'+btn('rules',ico('info')+(v.step==='rules'||v.step==='results'?'Помощь':'0'+v.round+' / 03'),'plain')+'<b>'+label+'</b><time></time><i></i></div>';
}
function ready(){
 const done=v.ready.includes(v.self);
 const label=({rules:'Я готов',talk:'К решениям',reveal:v.round===3?'К итогам':'Следующий раунд',results:solo()?'Ещё раз':'Дальше'})[v.step];
 return btn('ready',done?'Готовы '+v.ready.length+' из '+v.players.length:label+' '+ico('arrow'),'cta',done);
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o.type>=0){
  const [name,desc]=ShowCards[8][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. Другой игрок выбрал эту цель раньше.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[8][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй раунд')+parts.join('')+'</div>':'';
}
const art=(n,cls='')=>img('crest'+n,'badge '+cls);
const money=n=>'<span class="cash">'+art(2)+n+'</span>';
const decision=x=>x?'Предать':'Сдержать';
const quick=['Обещаю честную сделку','Можешь мне доверять','Помню прошлый раунд','Предлагаю взаимную выгоду'];
let reviewing=false,slot=0,drafts=['',''],seen=[0,0],threadKey='',sending=false;
function guide(){
 return '<div class="rules">'+list([
 ['Договорись','В каждом из трёх раундов у тебя два партнёра. Переговоры с каждым идут отдельно.'],
 ['Сделай выбор','Сдержи слово или предай. На все шесть сделок у тебя два жетона предательства.'],
 ['Собери капитал','Честность даёт по 4. Если предал один, он получит 6, партнёр — 1. Если оба, никто не получит ничего.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
function payoffs(){
 return '<div class="payoffs"><b>Твой выбор</b><b>Партнёр</b><b>Доход</b>'+list([[0,0],[1,0],[0,1],[1,1]],([x,y])=>art(x)+art(y)+'<strong>'+PactBank.payoff[(x?'betray':'honest')+'_'+(y?'betray':'honest')].join(' / ')+'</strong>')+'</div><p>Первое число — твой доход. Зелёная печать означает честность, красная — предательство. Даже при взаимном предательстве жетон тратится.</p>';
}
function rates(){
 return '<p>Чем больше капитала ты соберёшь за шесть сделок, тем больше очков шоу получишь.</p><div class="rates">'+list(PactBank.score_brackets,([a,b,n])=>'<div>'+money(b===null?a+'+':a+'–'+b)+'<b>'+crest+'+'+n+'</b></div>')+'</div>';
}
function rules(){
 return sec(pic(0)+head('Закрытый клуб','Цена обещания')+guide()+(effects()?btn('effects',ico('bolt')+'Мои модификаторы','outline'):'')+btn('rates','Капитал и очки шоу '+ico('next'),'link'),ready());
}
function balance(){
 const used=v.step==='decide'?v.deals.filter(x=>x.choice===1).length:0;
 const free=v.tokens+(v.extra||0)-used;
 return '<div class="ledger">'+btn('rates','Капитал '+money(v.players[v.self].capital),'plain')+
 btn('tokens',art(1)+'Жетоны <b>'+free+'</b>'+ico('info'),'plain')+'</div>';
}
function record(i){
 const rounds=v.history.map(h=>h.rows[i]),deals=rounds.flatMap(r=>r.deals);
 if(!deals.length)return 'Первая встреча';
 return 'Честность · '+deals.filter(d=>!d.choice).length+' из '+deals.length;
}
function pair(){
 return sec(pic(2)+head('Раунд 0'+v.round,'Твои партнёры')+balance()+
 '<div class="pairs">'+list(v.deals,({other:i})=>btn('person'+i,mask(i)+'<span>'+who(i)+'<small>'+record(i)+'</small></span>'+money(v.players[i].capital)+ico('next'),'pairRow'))+'</div>'+
 '<p class="noteText">Выбери партнёра, чтобы узнать историю его сделок. Скоро начнутся переговоры.</p>');
}
function tabButtons(){
 return list(v.deals,({other:i,log},k)=>btn('tab'+k,mask(i)+'<span>'+who(i)+'</span>'+(k!==slot&&log.length>seen[k]?'<i class="beacon"></i>':''),'partner'+(slot===k?' active':'')));
}
function talk(){
 const chat='<div class="tabs">'+tabButtons()+'</div><div class="privacy">'+ico('lock')+(reviewing?'Только чтение':'Личный разговор')+btn('history','История '+ico('next'),'plain')+'</div>'+
 '<div class="thread" role="log" aria-live="polite"></div>';
 if(reviewing)return sec(chat,btn('resumeDecision','К решениям '+ico('arrow')));
 return sec(chat+
 '<div class="phrases">'+list(quick,(t,i)=>btn('phrase'+i,t,'phrase'))+'</div>'+
 '<div class="write"><input type="text" maxlength="160" placeholder="Написать партнёру" aria-label="Сообщение" autocomplete="off" enterkeyhint="send">'+btn('post',ico('arrow')+'<span class="sr">Отправить</span>','post')+'</div>',
 '<div class="readyArea">'+ready()+'</div>');
}
function chatUpdate(force=false){
 const log=v.deals[slot].log,feed=$('.thread');
 const sig=JSON.stringify(v.deals.map(d=>d.log));
 if(force||sig!==threadKey){
  if(!force&&log.length>seen[slot]&&log.at(-1)?.i!==v.self)music.cue('letter');
  seen[slot]=log.length;threadKey=sig;
  $('.tabs').innerHTML=tabButtons();
  const follow=force||feed.scrollHeight-feed.clientHeight-feed.scrollTop<35||log.at(-1)?.i===v.self;
  feed.innerHTML=log.length?list(log,m=>'<div class="bubble '+(m.i===v.self?'own':'peer')+'">'+esc(m.text)+'</div>'):
   '<div class="empty">'+art(3)+'<p>'+(reviewing?'Сообщений нет.':'Предложи сделку. Ваши сообщения видны только вам двоим.')+'</p></div>';
  if(follow)feed.scrollTop=feed.scrollHeight;
 }
 const input=$('.write input');
 if(force&&input){
  input.value=drafts[slot];input.oninput=()=>{drafts[slot]=input.value};
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();say()}};
 }
}
async function say(text){
 const k=slot,written=text===undefined,body=(written?drafts[k]:text).trim();
 if(!body||sending)return;
 const phase=v.phase,prior=JSON.stringify(v.deals[k].log);
 sending=true;
 try{
  await send('say',{slot:k,text:body});
  if(written&&v?.phase===phase&&JSON.stringify(v.deals[k].log)!==prior&&drafts[k].trim()===body&&v.deals[k].log.some(m=>m.i===v.self&&m.text===body)){
   drafts[k]='';if(slot===k)$('.write input').value='';
  }
 }finally{sending=false}
}
function decide(){
 const used=v.deals.filter(d=>d.choice===1).length,free=v.tokens+v.extra-used;
 const locked=v.deals.every(d=>d.locked);
 const cards=list(v.deals,(d,k)=>{
  const hint=d.hint!==undefined?'Партнёр · '+(d.hint?'Предательство':'Честность'):d.read?'Ожидаем решение партнёра':'';
  const note=d.locked?(d.choice?'Предательство':'Честность')+' · принято':d.early?'Фиксация через <strong data-early></strong> с':d.choice===null?'Выбери действие':'Можно изменить';
  return '<div class="deal"><div class="identity">'+mask(d.other)+'<div><b>'+who(d.other)+'</b><small>'+note+'</small></div>'+money(v.players[d.other].capital)+'</div>'+
   '<div class="options">'+list([0,1],x=>btn('pick'+(k*2+x),art(x)+'<span>'+decision(x)+'</span>','sign '+(x?'red':'green')+(d.choice===x?' selected':''),d.locked||x===1&&free===0&&d.choice!==1))+'</div>'+
   (hint?'<div class="hint">'+ico('eye')+hint+'</div>':'')+'</div>';
 });
 return sec(balance()+head('Только на твоём экране','Твоё решение')+cards+
 '<p class="notice">'+(v.extra?'Туз расходуется первым. Если его сохранить, получишь +1 капитал.':v.fee?'Обычных жетонов не осталось. «Связанные руки» удержат 1 из дохода.':'Без выбора ты сдержишь слово. Решение с отметкой «Принято» изменить нельзя.')+'</p>'+
 '<div class="decisionLinks">'+btn('backToTalk',ico('back')+'Назад','link')+btn('more','Доход по сделкам '+ico('info'),'link')+'</div>',btn('lock',ico('lock')+(locked?'Решения приняты':'Подтвердить обе сделки'),'cta',locked||v.deals.some(d=>d.choice===null)));
}
function item(d,i=0){
 const msg=d.choice?(d.answer?'Обоюдное предательство':'Ты предал партнёра'):(d.answer?'Тебя предали':'Оба сдержали слово');
 return '<div class="outcome '+(d.choice||d.answer?'danger':'good')+'" style="--delay:'+i*240+'ms"><div class="verdict">'+mask(d.other)+'<div><strong>'+who(d.other)+'</strong><small>'+msg+'</small></div>'+money('+'+d.amount)+'</div>'+
 '<div class="seals">'+art(d.choice)+'<span>Ты</span>'+line+'<span>Партнёр</span>'+art(d.answer)+'</div></div>';
}
function accounting(r){
 return (r.bonus?'<p class="plus">Бонус карты · +'+r.bonus+'</p>':'')+(r.charge?'<p class="minus">Вычет · −'+r.charge+'</p>':'');
}
function reveal(){
 const me=v.history.at(-1).rows[v.self];
 return sec('<div class="income">'+art(3)+head('Доход за раунд','+'+me.income+' к капиталу')+'</div>'+list(me.deals,item)+accounting(me)+
 '<div class="total">Твой капитал '+money(me.capital)+'</div>'+btn('history','Все сделки раунда '+ico('next'),'outline'),ready());
}
function ranking(rows){
 return '<div class="pairs">'+list(rows,r=>btn('person'+r.i,mask(r.i)+'<span>'+who(r.i)+'</span>'+money(r.capital)+crest+'<b>+'+r.gain+'</b>','pairRow'+(r.i===v.self?' yes':'')))+'</div>';
}
function results(){
 const mine=v.result.find(x=>x.i===v.self);
 return sec(pic(3)+head('Цена обещания','Счета закрыты')+'<div class="reward">'+crest+' +'+mine.gain+'</div>'+
 ranking(v.result)+btn('history','История сделок '+ico('next'),'outline')+
 (v.attacks.length?btn('authors','Кто устроил саботаж?','link'):'')+btn('rates','Капитал и очки шоу','link'),ready());
}
function history(){
 if(!v.history.length)return popup('История сделок','<p>Первая запись появится после раскрытия.</p>');
 popup('История сделок',list(v.history.slice().reverse(),h=>over('Раунд 0'+h.round)+
 '<div class="pairs">'+list(h.rows,row=>{
  const d=row.deals[1],other=h.rows[d.other].deals[0];
  return '<div class="record">'+list([[row.i,d],[d.other,other]],([i,x])=>'<div>'+art(x.choice)+'<b>'+who(i)+'</b>'+money('+'+x.amount)+'</div>')+'</div>';
 })+'</div>'+btn('totals'+h.round,'Капитал всех игроков '+ico('next'),'outline')));
}
function totals(n){
 const h=v.history[n-1];
 popup('Раунд 0'+n,list(h.rows,r=>btn('person'+r.i,mask(r.i)+'<span>'+who(r.i)+'</span><b>+'+r.income+'</b>'+money(r.capital),'pairRow'))+btn('history','Назад','link'));
}
function person(i){
 popup(who(i),'<div class="total">Капитал '+money(v.players[i].capital)+'</div>'+
 (list(v.history,h=>{
  const r=h.rows[i];return over('Раунд 0'+h.round+' · Доход +'+r.income)+
  '<div class="record">'+list(r.deals,d=>'<div>'+art(d.choice)+'<b>'+who(i)+'</b>'+art(d.answer)+'<b>'+who(d.other)+'</b>'+money('+'+d.amount)+'</div>')+'</div>'+accounting(r);
 })||'<p>Сделок пока нет.</p>')+btn('history','Все сделки','link'));
}
function popup(t,s){
 pop.innerHTML='<div class="toolbar"><h2>'+t+'</h2>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!pop.open)pop.showModal();
 pop.scrollTop=0;
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function draw(keep=false){
 const old=$('section'),y=keep&&old?old.scrollTop:0;
 const screen=reviewing?'talk':v.step;
 frame.className='is-'+screen;
 frame.innerHTML=header()+timer()+({rules,pair,talk,decide,reveal,results})[screen]();
 $('section').scrollTop=y;
 if(screen==='talk')chatUpdate(true);
 updateTime();
}
function updateTime(){
 if(solo()&&v.step==='results')return;
 const remaining=left(v.until),el=$('time');
 if(el){
  const label=pad(Math.floor(remaining/60))+':'+pad(remaining%60);
  if(label!==el.textContent)el.textContent=label;
  const bar=$('.timer i');
  if(bar)bar.style.width=Math.max(0,Math.min(100,(v.until-now())*100/(v.until-v.start)))+'%';
  $('.timer').classList.toggle('urgent',remaining<=3);
  if(remaining&&previous!==remaining&&remaining<=3&&v.step==='decide')music.cue('tick');
  previous=remaining;
 }
 const early=left(v.start+8000);
 if(v.step==='decide')root.querySelectorAll('[data-early]').forEach(x=>x.textContent=early);
 const needHint=v.step==='decide'&&!early&&v.deals.some(d=>d.read&&d.hint===undefined||d.early&&!d.locked);
 if((!remaining||needHint)&&!pending()&&Date.now()>refreshAt){
  refreshAt=Date.now()+250;
  if(v.step==='results'&&!solo())send('expire');else if(v.step!=='results')sync();
 }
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
  if(pop.open)pop.close();previous=-1;reviewing=false;drafts=['',''];threadKey='';
  if(v.step!=='decide'||old?.step!=='talk'){slot=0;seen=[0,0]}
  if(v.step==='reveal')music.reveal(v.history.at(-1).rows[v.self].deals.some(d=>d.answer));
  else music.cue(v.step);
 }
 const sig=[v.phase,v.ready.join(','),v.step==='decide'?JSON.stringify(v.deals):''].join('|');
 if(!changed&&v.step==='talk'){
  if(sig!==last)$('.readyArea').innerHTML=ready();
  last=sig;chatUpdate();updateTime();
 }else if(sig!==last){
  last=sig;if(reviewing)updateTime();else draw(!changed);
 }else updateTime();
}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k.startsWith('pick')?'pulse':k==='lock'?'confirm':'tap');
 if(k==='close')return pop.close();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);b.innerHTML=ico(sound?'sound':'mute')+'<span class="sr">Звук</span>';return}
 if(k==='list')return popup('Раунд '+q.position,btn('rules','Правила и карты','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('tableSize','Состав стола','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
 if(k==='rules')return popup('Цена обещания',guide()+payoffs()+effects()+effects());
 if(k==='effects')return popup('Модификаторы',effects());
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="stats">'+mask(i)+'<b>'+esc(p.name)+'</b><span>'+ (p.score+(v.result?.find(x=>x.i===i)?.gain||0))+'</span></div>'));
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получает 1 влияние до лимита 8.</p>');
 if(k==='speed'){solo().toggle();return pop.close()}
 if(k==='leave'){pop.close();return actions.leave()}
 if(k==='ready'&&!pending())return send('ready');
 if(k==='authors')return popup('Саботажи',list(v.attacks,x=>'<article><b>'+who(x.i)+' → '+who(x.target)+'</b><p>'+ShowCards[8][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p></article>'));
 if(k==='history')return history();
 if(k.startsWith('person'))return person(num);
 if(k.startsWith('totals'))return totals(num);
 if(k==='rates')return popup('Очки шоу',rates());
 if(k==='more')return popup('Доход по сделкам',payoffs());
 if(k==='tokens')return popup('Жетоны',art(1,'big')+'<p>Два жетона на всё испытание. Каждое предательство стоит один жетон. На экране показан свободный остаток с учётом текущего выбора.</p>'+effects());
 if((k==='backToTalk'||k==='resumeDecision')&&v.step==='decide'){
  reviewing=k==='backToTalk';draw();return;
 }
 if(k.startsWith('tab')){slot=num;chatUpdate(true);return}
 if(k.startsWith('phrase'))return say(quick[num]);
 if(k==='post')return say();
 if(k==='lock')return send(k);
 if(k.startsWith('pick'))return send('pick',{slot:Math.floor(num/2),choice:num%2});
}
return {stop,tick};
})();
