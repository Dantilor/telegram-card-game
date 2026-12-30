'use strict';
window.ProvStage=(()=>{
const music=window.ProvAudio,solo=()=>window.ProvSolo;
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
 return '<header>'+btn('list',ico('menu')+'<span>РАУНД '+pad(q.position)+' / 06</span>','round')+'<div class="meters">'+btn('points',crest+(me.score+(done?v.results[v.self].total:0)),'meter')+btn('cash',coin+Math.min(8,v.balance+Number(done&&v.round===3)),'meter')+btn('sound',ico(sound?'sound':'mute')+'<span class="sr">Звук</span>','speaker')+'</div></header>';
}
function effects(){
 const o=v.order;
 let parts=[];
 if(o&&o.type>=0){
  const [name,desc]=ShowCards[10][o.type][o.card];
  parts.push('<b>'+name+(o.type===1?' · '+who(o.target):'')+'</b><p>'+(o.refund?'Влияние возвращено. На эту цель выпал другой саботаж.':o.blocked?'Защита соперника отразила саботаж.':desc)+'</p>');
 }
 if(v.incoming){
  const [name,desc]=ShowCards[10][1][v.incoming.card];
  parts.push('<b>'+name+'</b><p>'+(v.incoming.blocked?'Иммунитет отразил саботаж.':desc)+'</p>');
 }
 return parts.length?'<div class="effects">'+over('Только второй раунд')+parts.join('')+'</div>':'';
}
const now=()=>solo()?.now()??Date.now()+offset;
const art=k=>'<div class="art">'+img('prov'+k)+'</div>';
const fmt=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const waiting=()=>v.ready.includes(v.self),left=()=>v.players.length-v.ready.length;
const rivals=()=>v.players.map((_,i)=>i).filter(i=>i!==v.self);
const topic=()=>'<div class="topic"><h2>'+esc(v.topic.title)+'</h2><p>'+esc(v.topic.prompt)+'</p></div>';
const card=(t,body)=>'<article>'+over(t)+body+'</article>';
let panel,hidden=false,page='claims',drop=-1,previous=0,nextSync=0,mode='';
function init(r){
 r.innerHTML='<style>'+window.ProvStyle+'</style><div class="studio"></div><div class="dust"></div><main></main><dialog></dialog>';
 r.querySelector('.studio').style.backgroundImage='url("'+window.CrisisImages.provclub+'")';
}

function ready(){
 let label=({skipped:'Дальше',rules:'К модификаторам',prep:'Я готов',review:'Подтвердить ответы',dispute:'Завершить голосование',result:v.round===3?solo()?'Ещё раз':'Дальше':'Следующий разговор'})[v.step];
 if(waiting())label='Готовы '+v.ready.length+' из '+v.players.length;
 if(!waiting()&&v.complete===false){
  if(v.step==='prep')label=v.alt?'Выбери слово':'Выбери соперника';
  if(v.step==='review')label='Осталось ответить · '+v.claims.filter(c=>c.target===v.self&&!v.answers[c.id]).length;
  if(v.step==='dispute')label='Осталось решений · '+v.items.filter(c=>!v.votes[c.id]).length;
 }
 return btn('ready',label+(!waiting()&&v.complete!==false?' '+ico('arrow'):''),'cta',waiting()||v.complete===false);
}
function guide(){
 return '<div class="rules">'+list([
 ['Получи слово','У каждого своя ловушка. Обсуждайте тему вслух. Сам своё слово не произноси.'],
 ['Подведи к нему разговор','За три минуты выведи соперников на своё слово. Нажми на маски тех, кто его сказал. Максимум двое.'],
 ['Проверь ловушки','За каждое попадание получишь 2 очка. Если сам сказал своё слово, потеряешь очки этого разговора. Споры решают свидетели.']
 ],([h,p],i)=>'<div><b>0'+(i+1)+'</b><div><strong>'+h+'</strong><p>'+p+'</p></div></div>')+'</div>';
}
const rules=()=>sec(art('club')+head('Три разговора · до 12 очков','Провокатор')+guide()+btn('help','Какие слова засчитываются? '+ico('info'),'link'),ready());
function skipped(){
 return sec(art('club')+head('Провокатор','За столом меньше троих')+
 '<p>Для разговора нужны хотя бы три участника. Остальные разговоры пропускаем.</p>'+
 (v.completed?'<p>Твои очки за завершённые разговоры сохраняются.</p><div class="reward">'+crest+' +'+v.total+'</div>':'')+
 (v.completed<2?'<p>Влияние за карты не списывается.</p>':''),ready());
}
function secret(){
 return btn('hide',over(hidden?'Показать слово':'Твоё слово')+'<strong>'+(hidden?'• • • • •':esc(v.word))+'</strong>'+ico(hidden?'lock':'eye'),'secretBox');
}
const option=(key,text,on)=>btn(key,text,'option'+(on?' chosen':''),waiting());
function prep(){
 const select=v.alt?card('План Б · выбери слово','<div class="options">'+list([v.word,v.alt],(w,k)=>option('plan'+k,esc(w),v.choice===k))+'</div>'):secret();
 return sec(art('secret_word')+topic()+select+
 (v.order.type===0&&v.order.card===1&&v.round===2?card('Двойная ставка · выбери цель','<div class="options">'+list(rivals(),i=>option('priority'+i,mask(i)+who(i),v.priority===i))+'</div>'):'')+
 (v.dead!=null?'<b class="hot">Мёртвая зона · '+who(v.dead)+'</b>':'')+
 (v.round<3?effects():'')+
 '<p class="muted">Обсудите тему за столом или в звонке. Игра не слушает и не записывает речь.</p>',ready());
}
function tips(){
 return (v.intel?card('Чужой замысел · '+who(v.intel.target),'<p>Слова на старте</p><b>'+v.intel.words.map(esc).join(' · ')+'</b><p>Ловушка на этого игрока даст ещё 1 очко.</p>'):'')+
 list(v.leaked,x=>card('Утечка · '+who(x.i),'<p>Начальное слово</p><b>'+esc(x.word)+'</b>'))+
 (v.leaked.length||v.intel?'<p>Не выдавай сведения остальным.</p>':'')+effects();
}
function talk(){
 const count=v.marks.length,intel=v.intel||v.leaked.length;
 const buttons=list(rivals(),i=>{
  const m=v.marks.find(x=>x.target===i);
  return btn('mark'+i,'<span class="seal">'+mask(i)+(m?'<i>'+ico('check')+'</i>':'')+'</span><b>'+who(i)+'</b>'+
   (m?'<small>'+(hidden?'Отмечен':esc(m.word))+'</small>':v.dead===i?'<small>−1 очко</small>':v.priority===i?'<small>Ставка</small>':''),'avatar'+(m?' marked':''));
 });
 return sec('<div class="scene">'+art(count?'trap':'club')+topic()+'</div><div class="play">'+
  secret()+'<div class="status"></div><div class="targets">'+over('Кто произнёс слово?')+'<strong>'+count+' / 2</strong></div>'+
  '<div class="rivals" style="--n:'+Math.min(4,v.players.length-1)+'">'+buttons+'</div>'+
  (v.round===2&&(intel||effects())?btn('info',ico('bolt')+(intel?'Личные сведения':'Мои карты'),'insider'):'')+
  '<p class="muted">Повторное нажатие снимает отметку.</p></div>');
}
const span=w=>'<b class="word">«'+esc(w.word)+'»</b>'+(w.from||w.to!==180?' <small>'+fmt(w.from)+'–'+fmt(w.to)+'</small>':'');
const words=i=>v.words[i].map(span).join(' · ');
const person=i=>'<span class="who">'+mask(i)+'<b>'+who(i)+'</b></span>';
const claimTitle=c=>'<div class="pair">'+person(c.author)+ico('arrow')+person(c.target)+'</div><div>'+span(c)+'</div>';
function votes(id,own=false){
 const review=v.step==='review',value=(review?v.answers:v.votes)[id];
 return '<div class="votes">'+list(['yes','no','unsure'],(k,i)=>btn((review?'ans':'vote')+(id*3+i),(review?['Да','Нет','Не помню']:own?['Слышал','Нет','Не уверен']:['По правилам','Нет','Не уверен'])[i],'option '+k+(k===value?' chosen':''),waiting()))+'</div>';
}
function claim(c){
 const own=c.author===v.self,me=c.target===v.self,withdrawn=v.withdrawn.includes(c.id),flag=v.challenges.includes(c.id);
 return '<article>'+claimTitle(c)+
 (me?'<p>Ты произнёс это слово по правилам?</p>'+votes(c.id):'')+
 (withdrawn?'<p>Ты отозвал ловушку</p>':'<div class="links">'+
 btn('challenge'+c.id,flag?'✓ Оспорено':'Оспорить','link'+(flag?' hot':''),waiting())+
 (own?btn('drop'+c.id,'Отозвать','link',waiting()):'')+'</div>')+'</article>';
}
function review(){
 const mine=v.claims.filter(c=>c.target===v.self),other=v.claims.filter(c=>c.target!==v.self);
 const tabs='<div class="options">'+btn('claims','Ловушки · '+v.claims.length,'option'+(page==='claims'?' chosen':''))+btn('words','Свои слова','option'+(page==='words'?' chosen':''))+'</div>';
 const body=page==='claims'?(mine.length?over('Тебя отметили')+list(mine,claim):'')+(other.length?over('Остальные ловушки')+list(other,claim):'')+
  (!v.claims.length?'<p>Никто не отметил соперника. Проверьте, не произнёс ли кто-то своё слово.</p>':''):
  '<p>Отметь только то, что слышал лично. Можно признать свою ошибку.</p>'+list(v.players,(_,i)=>
    '<article>'+person(i)+'<div>'+words(i)+'</div>'+option('report'+i,(v.reports.includes(i)?'✓ ':'')+(i===v.self?'Я сказал своё слово':'Слышал от владельца'),v.reports.includes(i))+'</article>');
 return sec(art('reveal')+title('Проверка')+tabs+body,
  (v.complete===false&&page!=='claims'?btn('claims','К входящим ловушкам','link'):'')+ready());
}
function dispute(){
 return sec(head('Голосование свидетелей','Кому верить?')+
 '<p>Засчитывается только то, что ты слышал лично. Нужно больше половины голосов всех свидетелей.</p>'+
 (list(v.items,d=>'<article>'+(d.owner!=null?person(d.owner)+'<div>'+words(d.owner)+'</div><p>Владелец произнёс своё слово?</p>':
 claimTitle(d)+'<p>Второй игрок произнёс слово по правилам?</p>')+votes(d.id,d.owner!=null)+'</article>')||
 '<p>В этих спорах ты не свидетель. Нажми «Завершить голосование».</p>'),ready());
}
const tally=x=>x?' · За '+x.yes+' из '+x.total:'';
function verdict(r){
 return '<article><div class="pair">'+person(r.i)+'<b>+'+r.gain+'</b></div><div>'+words(r.i)+'</div>'+
 (list(r.claims,c=>'<div class="verdict"><span>'+who(c.target)+' · '+span(c)+'</span><b>'+(c.dropped?'Отозвана':c.valid?'+'+c.points:'Не зачтена')+'</b></div>'+(c.tally?'<small>Свидетели'+tally(c.tally)+'</small>':''))||'<p>Нет ловушек</p>')+
 (r.bonus?'<b>'+ShowCards[10][0][r.bonusType][0]+' · +1</b>':'')+
 (r.fault?'<b class="hot">Своё слово · раунд обнулён'+tally(r.tally)+'</b>':r.tally?'<p>Нарушение не доказано'+tally(r.tally)+'</p>':'')+'</article>';
}
function result(){
 const final=v.round===3,mine=v.results[v.self];
 return sec(art('reveal')+head(final?'Три разговора · общий итог':'Разговор 0'+v.round,final?'Ловушки раскрыты':'Разговор окончен')+
 '<div class="reward">'+crest+' +'+(final?mine.total:mine.gain)+'</div>'+
 '<div class="ranking">'+list(v.results.slice().sort((a,b)=>b.total-a.total),r=>btn('verdict'+r.i,person(r.i)+'<span>'+v.past.map(a=>'+'+a[r.i]).join(' · ')+'</span><b>'+r.total+'</b>'+ico('next'),'rank'+(r.i===v.self?' mine':'')))+'</div>'+
 btn('breakdown','Разбор ловушек '+ico('next'),'outline')+
 (final?btn('attacks','Кто купил саботаж','link'):''),ready());
}
function bar(){
 const label=({skipped:'Пропуск',rules:'Правила',prep:'Подготовка',talk:'Разговор',review:'Проверка',dispute:'Споры',result:'Итоги'})[v.step];
 return '<div class="stageBar">'+btn('help',ico('info')+(v.round?'0'+v.round+' / 03':'Помощь'),'plain')+'<b>'+label+'</b>'+
 (v.step==='talk'?'<time></time><i></i>':'<span>'+(v.training?'Тренировка':'')+'</span>')+'</div>';
}
function help(){
 return guide()+'<p>Говорите вслух. Можно задавать вопросы и делиться историями. Нельзя просить повторить слово, перевести его, назвать по буквам или закончить очевидную подсказку. Договариваться об обмене очками запрещено.</p>'+
 '<p>Учитывайте падежи и число. Синонимы, части слов, производные, имена и названия не подходят. Нужно произнести слово во время разговора и в подходящем значении.</p>'+
 '<p>На проверке открой «Свои слова», чтобы сообщить о нарушении. Наказания за чужое слово нет. Свидетели решают спор большинством от полного состава.</p>'+
 '<p>Модификаторы действуют во втором разговоре. Максимум за разговор — 4 очка, за испытание — 12.</p>';
}
function popup(t,s){
 panel.innerHTML='<div class="toolbar"><h3>'+t+'</h3>'+btn('close',ico('close')+'<span class="sr">Закрыть</span>','plain')+'</div>'+s;
 if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function menu(){
 return popup('Провокатор',btn('help','Правила','outline')+btn('points','Очки шоу','outline')+
 (solo()?btn('speed',solo().speed()===1?'Ускорить ×10':'Обычная скорость','outline')+btn('size','Состав стола','outline'):'')+
 (isHost()&&v.step!=='talk'&&!solo()?btn('force','Продолжить за всех','outline'):'')+
 btn('leave',solo()?'Начать заново':'Выйти из комнаты','link'));
}
function draw(keep=false){
 const y=keep?$('section')?.scrollTop||0:0;
 frame.className='is-'+v.step;
 frame.innerHTML=header()+bar()+({rules,prep,talk,review,dispute,result,skipped})[v.step]();
 $('section').scrollTop=y;mode='';
}
function clock(){
 if(v.step!=='talk')return;
 const t=now(),n=Math.max(0,Math.ceil((v.until-t)/1000));
 $('time').textContent=fmt(n);
 $('.stageBar i').style.width=Math.max(0,Math.min(100,(v.until-t)*100/180000))+'%';
 $('.stageBar').classList.toggle('urgent',n<=10);
 if(previous!==n&&n<=3&&n>0)music.cue('tick');previous=n;
 const k=!n?'done':v.frozen||t>=v.markUntil?'locked':v.resume&&t<v.resume?'paused':v.switchAt&&t>=v.switchAt?'switching':'open';
 if(mode!==k){
  mode=k;
  root.querySelectorAll('.avatar').forEach(el=>{
   const selected=el.classList.contains('marked');
   el.disabled=k!=='open'&&!(k==='paused'&&selected)||!selected&&v.marks.length>=2;
  });
 }
 $('.status').textContent=k==='locked'?'Отметки закрыты. Продолжай разговор.':k==='paused'?'Новые отметки через '+Math.ceil((v.resume-t)/1000)+' с':k==='switching'?'Смена курса…':k==='done'?'Разговор окончен':
 v.markUntil<v.until?'Цейтнот · на отметки '+fmt(Math.max(0,Math.ceil((v.markUntil-t)/1000))):v.switchAt?'На 60-й секунде слово может смениться':v.switched?'Новое слово · прежние отметки сохранены':'Не произноси это слово сам';
 if((k==='switching'||!n)&&!pending()&&Date.now()>nextSync){nextSync=Date.now()+350;sync()}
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
  page='claims';hidden=false;previous=0;nextSync=0;
  music.cue(v.step);
 }else if(v.step==='talk'&&v.word!==old.word){hidden=false;if(panel.open)panel.close();music.cue('switch')}
 const sig=JSON.stringify([v.phase,v.ready.includes(v.self),v.word,v.frozen,v.choice,v.priority,v.marks,v.answers,v.challenges,v.withdrawn,v.reports,v.votes,sound]);
 if(last!==sig){last=sig;draw(!changed)}
 else if(old&&v.ready.length!==old.ready.length&&waiting())$('[data-a="ready"]').textContent='Готовы '+v.ready.length+' из '+v.players.length;
 clock();
}
function stop(){if(root)root.removeEventListener('click',click);root=null;v=null;last='';music.stop()}
function click(e){
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;e.stopPropagation();
 const k=b.dataset.a,num=Number(k.match(/\d+$/)?.[0]);
 if(sound)music.unlock();
 if(k!=='sound')music.cue(k.startsWith('mark')?'pulse':k==='ready'?'confirm':'tap');
 if(k==='close')return panel.close();
 if(k==='list')return menu();
 if(k==='sound'){actions.sound();music.scene(v.step,sound);draw(true);clock();return}
 if(k==='cash'&&v.step==='skipped')return popup('Влияние','<p>За пропуск влияние не начисляется.</p>');
 if(k==='cash')return popup('Влияние','<p>После испытания каждый получит 1 влияние до лимита 8.</p>');
 if(k==='points')return popup('Очки шоу',list(v.players,(p,i)=>'<div class="pair">'+person(i)+'<b>'+ (p.score+(v.step==='result'?v.results[i].total:0))+'</b></div>'));
 if(k==='help')return popup('Как играть',help());
 if(k==='speed'){solo().toggle();return panel.close()}
 if(k==='leave'){panel.close();return actions.leave()}
 if(k==='force')return popup('Продолжить за всех?','<p>Ещё не готовы · '+left()+'. Для пропущенных решений будут применены правила этапа.</p>'+btn('confirmForce','Продолжить')+btn('close','Отмена','link'));
 if(k==='confirmForce'){panel.close();return send('force',{confirm:true})}
 if(k==='hide'){hidden=!hidden;draw(true);clock();return}
 if(k==='info')return popup('Личные сведения',tips());
 if(k==='claims'||k==='words'){page=k;draw();return}
 if(k==='ready'&&!pending())return send('ready');
 if(k.startsWith('plan'))return send('plan',{choice:num});
 if(k.startsWith('priority'))return send('priority',{target:num});
 if(k.startsWith('mark'))return send('mark',{target:num,requestId:crypto.getRandomValues(new Uint32Array(4)).join('-')});
 if(k.startsWith('ans')||k.startsWith('vote')){
  const vote=k.startsWith('vote');
  return send(vote?'vote':'answer',{[vote?'item':'claim']:Math.floor(num/3),value:['yes','no','unsure'][num%3]});
 }
 if(k.startsWith('challenge'))return send('challenge',{claim:num});
 if(k.startsWith('report'))return send('report',{owner:num});
 if(k.startsWith('drop')){drop=num;return popup('Отозвать ловушку?',claimTitle(v.claims[num])+'<p>Вернуть её уже не получится.</p>'+btn('retract','Отозвать')+btn('close','Назад','link'))}
 if(k==='retract'){panel.close();return send('withdraw',{claim:drop})}
 if(k==='breakdown')return popup('Разбор ловушек',list(v.results,verdict));
 if(k.startsWith('verdict'))return popup('Итог разговора',verdict(v.results[num]));
 if(k==='attacks')return popup('Саботажи',list(v.attacks,x=>'<p>'+who(x.i)+' → '+who(x.target)+'<br>'+ShowCards[10][1][x.card][0]+(x.blocked?' · Иммунитет':'')+'</p>')||'<p>Саботажей не было.</p>');
}
return {stop,tick};
})();
