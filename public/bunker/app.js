'use strict'
;(function () {
let rootEl=document, $=q=>rootEl.querySelector(q), main, dialog
let apiBase='./api', assetBase='./', opts={}
const asset=p=>assetBase.replace(/\/?$/,'/')+String(p).replace(/^\.\//,'')

const paths={
job:'<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V4h8v3M2 12q10 5 20 0m-10 0v3"/>',
bio:'<circle cx="12" cy="8" r="4"/><path d="M4 21q0-7 8-7t8 7"/>',
heart:'<path d="M3 11C0 4 8 1 12 7c5-6 13-2 9 5l-9 9-6-6M2 13h5l2-4 3 6 2-3h4"/>',
star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
bag:'<rect x="4" y="5" width="16" height="17" rx="5"/><path d="M9 5V2h6v3m-7 5h8m-8 9v-5h8v5"/>',
fact:'<path d="M5 3h10l4 4v14H5zM9 11h6m-6 4h4"/>',
logo:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 0 23 6v12l-11 6-11-6V6zm0 4L5 8v8l3 1.6v-8l4-2.2 4 2.2v4.1l-4 2.3v-4h-2v7l2 1 7-4V8z"/>',
sound:'<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
mute:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
play:'<path stroke="none" fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z"/>',
book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
team:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2m1-17q6 4 0 8m2 3q4 1 3 6"/>',
time:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',check:'<path d="m5 12 5 5L20 7"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2"/>',
minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>'
}
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,c='',off=false)=>`<button data-a="${a}" class="${c}" ${off?'disabled':''}>${t}</button>`
const go=(a,t,off)=>btn(a,t,'primary',off)
const icon=(a,i,t)=>`<button class="icon" title="${t}" aria-label="${t}" data-a="${a}">${ico(i)}</button>`
const label=t=>'<div class="label"><i class="stripes"></i>'+t+'</div>'
/** Create is Premium (same as Infected/Doubles); join stays free. */
const hasPremium=()=>typeof opts.isPremium==='function'&&!!opts.isPremium()
const createCta=()=>hasPremium()?'Создать комнату':'Создать комнату · Premium'
const createHomeBtn=()=>go('create',`${ico('play')}${createCta()}`)
function tone(){/* sound removed in GNH host */}
const art=i=>'style="--scene:url('+asset('art/'+i+'.jpg')+')"'
function header(){
 // Brand / sound / fullscreen removed — GNH Back+Home are fixed in the React shell.
 $('header').innerHTML='<div class="brand bunker-header-spacer" aria-hidden="true"></div><div class="row">'+(!state?'':icon('menu','menu','Меню игры'))+'</div>'
}
function modal(title,body){dialog.innerHTML='<div class="between"><h3>'+title+'</h3>'+icon('close','close','Закрыть')+'</div><div class="stack">'+body+'</div>';if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function home(){
 return `<section class="hero">${label('Онлайн · Игра на выживание')}<h1>БУНКЕР<canvas aria-hidden="true"></canvas></h1>
 <div class="meta"><span>${ico('team')}4–12 игроков</span><span>${ico('time')}25–45 мин</span><span>16+</span></div>
 <p>Мест хватит только половине.<br>Убеди остальных, что ты им нужен.</p>
 <div class="actions">${createHomeBtn()}${btn("join","Войти по коду")}</div><div class="row wrap extras">${resume?btn("resume","Вернуться · "+resume.code,"text"):""}${btn("rules",ico("book")+"Правила","text")}</div></section>
 <section class="shelf"><div class="between"><h3>Выбери катастрофу</h3><div class="row"><small id="count"></small>${icon('prev','left','Назад по сценариям')}${icon('next','right','Вперёд по сценариям')}</div></div>
 <div class="rail">${stories.map((s,i)=>`<button class="scene" data-a="scene:${i}" ${art(i)}>${s.title}</button>`).join('')}</div></section>`
}
function pick(i,auto=false){
 scenario=i
 const scenes=rootEl&&rootEl.querySelectorAll?rootEl.querySelectorAll('.scene'):document.querySelectorAll('.scene')
 scenes.forEach((el,j)=>{
 if(!stories[j])return
 el.classList.toggle('sel',i===j);el.setAttribute('aria-pressed',i===j)
 el.innerHTML=stories[j].title+(i===j?'<span class="tick">'+ico('check')+'</span>':'')
 if(i===j&&auto){const rail=el.parentElement;let dx=el.getBoundingClientRect().left-rail.getBoundingClientRect().left;if(dx<0||dx+el.offsetWidth>rail.clientWidth)rail.scrollBy({left:dx<0?dx:dx+el.offsetWidth-rail.clientWidth,behavior:'smooth'})}
 })
 const countEl=$('#count');if(countEl)countEl.textContent='0'+(i+1)+' / 06'
}
function texture(){
 const c=$('canvas');if(!c)return
 c.width=c.clientWidth*2;c.height=c.clientHeight*2
 const ctx=c.getContext('2d')
 for(let i=0;i<.017*c.width*c.height;i++){
 ctx.fillStyle='rgba(6,14,17,'+Math.random()*.83+')'
 let x=Math.random()*c.width,y=Math.random()*c.height,r=Math.random()**5*3
 ctx.fillRect(x,y,1+r,1+r)
 if(r>2.7)for(let k=0;k<8;k++)ctx.fillRect(x+Math.random()*12,y+Math.random()*7,Math.random()*3,2)
 }
}
function fillAsh(){
 const ash=$('#ash');if(!ash)return
 ash.innerHTML=Array.from({length:26},()=>'<i style="left:'+Math.random()*100+'%;top:'+(Math.random()*76+24)+'%;animation-delay:-'+Math.random()*11+'s"></i>').join('')
}
const key='gnh.bunker.online.v1', read=k=>{try{return localStorage.getItem(k)}catch{return null}},store=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
let state=null,resume=null,sound=false,audio,scenario=0,mode='',timer=90,busy=false,epoch=0,selected=-1,delta=0,stamp='',lastGood=0,connecting=false
/** Block create/join reopen right after closing the entry dialog (ghost click / same gesture). */
let entryGateUntil=0
try{resume=JSON.parse(read(key))}catch{}
function dismissDialog(){
 try{
  if(dialog?.open){dialog.close();return}
 }catch{}
 mode=''
}
function onDialogClosed(){
 // Only gate create/join — closing rules/menu must not swallow the next click.
 const wasEntry=mode==='entry'
 mode=''
 if(wasEntry)entryGateUntil=Date.now()+450
}
const person=id=>state.players.find(p=>p.id===id)
const name=id=>esc(person(id)?.name||'Игрок')
const me=()=>person(state.me),host=()=>state.host===state.me,story=()=>stories[state.scenario]
const living=()=>state.players.filter(p=>!p.out)
const actions=(...a)=>'<div class="actions">'+a.join('')+'</div>'
const note=(title,t)=>'<div class="note"><strong>'+title+'</strong><p>'+t+'</p></div>'
const banner=i=>'<div class="banner" '+art(i)+'>'+label('Бункер 07')+'<h2>'+stories[i].title+'</h2></div>'
let base=location.origin+location.pathname+location.hash.split('?')[0]
const joinUrl=()=>{
  const bot=(opts.botUsername||'GameNightHostBot').replace(/^@/,'')
  const app=opts.miniAppName||'app'
  if(opts.platform==='telegram')return 'https://t.me/'+bot+'/'+app+'?startapp=bk_'+state.code
  return location.origin+'/bunker?room='+state.code
}
const panel=t=>'<section class="panel stack">'+t+'</section>'
function rules(){
 mode='rules'
 modal('Как играть онлайн',`<p>Нужно 4–12 игроков, каждый со своего устройства. Создай комнату и отправь ссылку друзьям. Для разговоров удобнее общий звонок или голосовой чат.</p>
 <h3>Раздача</h3><p>Мест хватит половине группы с округлением вверх. Каждый получит шесть тайных карт и одну разовую способность. В первом круге все по очереди показывают профессию. Защити своё место, объяснив, чем будешь полезен.</p>
 <h3>Пять раундов</h3><p>В следующих кругах выбирай одну закрытую карту за ход. Способность можно применить перед раскрытием. Сверяйся с досье и свежими событиями. Таймер обсуждения служит ориентиром, дальше игру переводит ведущий.</p>
 <h3>Два вида голосования</h3><p>В третьем раунде все оставшиеся выбирают, как поступить в критической ситуации. При ничьей решает ведущий. Это изменит финал.</p><p>Начиная со второго раунда игра распределяет исключения. На каждом голосовании тайно выбери одного соперника. Больше всего голосов — место потеряно. При равенстве дайте кандидатам последнее слово и проголосуйте ещё раз. Повторную ничью решает жребий.</p>
 <h3>Финал</h3><p>Выбывшие наблюдают до конца. Ведущий управляет игрой даже после выбывания. Побеждают все, кто вошёл в бункер. Судьба убежища зависит от решения группы и навыков оставшихся, включая скрытые.</p>
 <h3>Если пропала связь</h3><p>Вернись в том же браузере. Через 45 секунд без связи можно заменить ведущего или продолжить без ответа отсутствующего игрока.</p>`)
}
function setShell(homeMode){
 if(rootEl&&rootEl.classList){rootEl.classList.add('bunker-host');rootEl.classList.toggle('home',!!homeMode)}
 else document.body.className=homeMode?'home':''
}
function clearRoomFromUrl(){
 try{
  if(opts.platform==='site'){
    const url=new URL(location.href)
    if(!url.searchParams.has('room'))return
    url.searchParams.delete('room')
    history.replaceState(null,'',url.pathname+(url.search||'')+(url.hash||''))
    return
  }
  const hash=location.hash||''
  if(!/[?&]room=/i.test(hash))return
  const path=hash.split('?')[0]||'#/bunker'
  history.replaceState(null,'',location.pathname+location.search+path)
 }catch{}
}
function showHome(){
 state=null;epoch++;stamp='';mode='';setShell(true)
 clearRoomFromUrl()
 dismissDialog()
 header();main.innerHTML=home();pick(scenario,true);document.fonts.ready.then(texture);window.scrollTo(0,0)
}
function entry(create,code=''){
 if(Date.now()<entryGateUntil)return
 mode='entry'
 modal(create?'Создать комнату':'Войти в комнату',`
 ${create?banner(scenario):'<label>Код комнаты<input id="code" placeholder="6 символов" maxlength="6" value="'+esc(code)+'" autocapitalize="characters" autocomplete="off"></label>'}
 <label>Твоё имя<input id="nick" placeholder="Как тебя называть?" maxlength="20" value="${esc(read(key+'.name')||'')}" autocomplete="nickname"></label>
 <div class="error" role="alert"></div>${actions(go(create?'make':'enter',create?createCta():'Войти в игру'))}
 <small>У каждого свой экран. В комнате могут быть от 4 до 12 человек.</small>`)
}
function list(){
 return '<div>'+state.players.map(p=>`<div class="member"><div class="row"><i class="presence ${p.away?'away':''}"></i><div>${name(p.id)} ${p.id===state.me?'· ты':''} <small>${[p.id===state.host?'Ведущий':'',p.away?'Нет связи':'',p.out?'Наблюдает':''].filter(Boolean).join(' · ')}</small></div></div>
 ${p.id!==state.me&&host()&&state.phase==='lobby'?icon('remove:'+p.id,'close','Убрать игрока'):''}</div>`).join('')+'</div>'
}
function lobby(){
 const n=state.players.length
 return banner(state.scenario)+`<div><small>Код комнаты</small><h2 class="roomcode">${state.code}</h2></div>
 <div class="between"><h3>Игроки · ${n}/12</h3><span class="chip">${ico('team')}Мест · ${state.seats}</span></div>${list()}
 ${host()?'<div class="between wrap"><b>Обсуждение</b><div class="row times">'+[0,60,90,120,180].map(v=>btn('time:'+v,v?v+' с':'Выкл.',v===timer?'chosen':'')).join('')+'</div>'+actions(go('start',n<4?'Нужно ещё '+(4-n):'Начать игру',n<4||state.players.some(p=>p.away)),btn('rules','Правила')):'<p>Партию начнёт '+name(state.host)+'. Пока ждёшь остальных, загляни в правила.</p>'+btn('rules','Правила')}
 `
}
function hand(active){
 const h=state.hand,pw=powers[h.power],opened=me().open.map(x=>x[0])
 return '<div class="grid cards">'+h.cards.map((v,i)=>{
   const open=opened.includes(i),enabled=active&&!open&&(state.round!==1||i===0)
   return btn('card:'+i,`<small>${ico(['job','bio','heart','star','bag','fact'][i])}${categories[i]}${open?' ✓':''}</small><strong>${v}</strong>`,'tile '+(open?'open':enabled&&selected===i?'chosen':''),!enabled)
 }).join('')+'</div>'+note(pw[0],h.used?(h.hint||(h.double?'На следующем исключении твой голос засчитают дважды.':'Способность использована.')):pw[1]+(active?btn('power','Применить','text amber'):''))+
 (active?actions(go('reveal',selected<0?'Выбери карту':'Открыть всем · '+categories[selected],selected<0)):'')
}
function dossier(){
 return state.players.map(p=>`<div class="person"><strong>${name(p.id)}</strong> <small>${p.out?'Вне бункера':p.away?'Нет связи':p.id===state.active?'Ходит сейчас':''}</small>${p.open.map(([j,v])=>'<p><small>'+categories[j]+'</small> '+v+'</p>').join('')||'<p>Пока нет открытых карт</p>'}</div>`).join('')
}
function control(title){return host()?actions(go('advance',title)):'<small>Продолжит ведущий · '+name(state.host)+'</small>'}
function tally(storyVote=false){
 const result=state.result
 return '<div>'+Object.entries(result.tally).sort((a,b)=>b[1]-a[1]).map(([id,n])=>'<div class="between member"><span>'+(storyVote?story().choices[id]:name(+id))+'</span><b class="amber">'+n+'</b></div>').join('')+'</div>'
}
function centre(){
 const s=story(),g=state,latest=g.latest
 const last=latest?note(esc(latest.name)+' · '+latest.category,latest.value):''
 const next=g.due?'К голосованию':living().length===g.seats?'Закрыть бункер':'Следующий раунд'
 switch(g.phase){
 case 'brief':return banner(g.scenario)+(g.round===1?'<p>'+s.start+'</p>':'')+note(s.place+' · '+s.time,s.gear)+'<p>'+g.event+'</p>'+control('Начать круг')
 case 'turn':
  if(g.active===g.me)return '<h2>Твой ход</h2><p>'+(g.round===1?'Открой профессию и расскажи, чем поможешь группе.':'Открой одну карту. Галочкой отмечены уже известные группе.')+'</p>'+hand(true)+last
  return '<div class="strip" '+art(g.scenario)+'></div>'+label('Сейчас ходит')+'<h2>'+name(g.active)+'</h2>'+last+'<p>'+g.event+'</p>'+(person(g.active).away&&host()?btn('skip','Нет связи · открыть первую доступную карту'):'')
 case 'talk':return '<h2>Общий совет</h2>'+last+'<p>'+g.event+'</p>'+(g.until?'<div class="timer" id="timer"></div>':'')+'<small>Исключений в этом раунде · '+g.due+'</small>'+control(g.round===3?'Решить судьбу убежища':next)
 case 'vote':case 'runoff':case 'decision':{
  const storyVote=g.phase==='decision',can=!me().out&&!g.voted
  return '<h2>'+(storyVote?'Что будем делать?':g.phase==='runoff'?'Переголосование':'Кого оставить снаружи?')+'</h2>'+
   (storyVote?'<p>'+g.event+'</p>':can&&g.hand.double?'<p>Твой голос считается за два.</p>':'')+
   (can?'<div class="stack">'+g.options.filter(id=>storyVote||id!==g.me).map(id=>btn('choose:'+id,storyVote?s.choices[id]:name(id),'option '+(selected===id?'sel':''))).join('')+'</div>'+actions(go('cast','Подтвердить голос',selected<0)):'<p>'+(me().out?'Ты наблюдаешь за голосованием.':'Голос принят. Ждём остальных.')+'</p>')+
   '<small>Проголосовали · '+g.votes+' из '+living().length+'</small>'+(host()&&g.canFinish?btn('finish','Завершить без отключившихся'):'')
 }
 case 'decideTie':return '<h2>Решает ведущий</h2>'+tally(true)+(host()?s.choices.map((c,i)=>btn('resolve:'+i,c,'option')).join(''):'<p>Ждём решения.</p>')
 case 'storyResult':return '<h2>Группа решила</h2><h3 class="good">'+s.choices[g.choice??g.result.top[0]]+'</h3>'+tally(true)+control(next)
 case 'tie':return '<h2>Ничья</h2><p>Последнее слово получают '+g.result.top.map(name).join(', ')+'. Затем голосуем между ними.</p>'+tally()+control('Переголосовать')
 case 'result':return label('Остаётся снаружи')+'<h2>'+name(g.result.loser)+'</h2>'+(g.result.top.length>1?'<p>Снова ничья. Исход определил жребий.</p>':'')+tally()+control(next)
 case 'end':{
  const e=g.ending
  return banner(g.scenario)+label('Внутри бункера')+'<h2 class="good">'+living().map(p=>name(p.id)).join(', ')+'</h2>'+note(e.title,e.consequence)+'<p>'+e.story+'</p><small>Ключевой навык — '+e.need+'. '+(e.heroes.map(esc).join(', ')||'Этого навыка не хватило.')+'</small>'+actions(btn('files','Все карты'),host()?go('again','Новая партия'):'')
 }
 }
}
function room(){
 const g=state,active=g.active===g.me
 const bar='<div class="between wrap">'+label(g.phase==='lobby'?'Лобби':'Раунд '+g.round+' / 5')+'<div class="row">'+(g.phase==='lobby'?'':'<span class="chip">'+living().length+' в игре · мест '+g.seats+'</span>')+'</div></div>'
 const tools=g.hand&&g.phase!=='end'?(active?'':btn('mine','Мои карты'))+btn('files','Досье')+btn('event','Сводка'):''
 const nav=tools?'<div class="row wrap tools">'+tools+'</div>':''
 return panel(bar+(g.phase!=='lobby'?'<small>'+name(g.me)+(me().out?' · наблюдатель':'')+(host()?' · ведущий':'')+' · '+g.code+'</small>':'')+(person(g.host).away?btn('take','Ведущий без связи · взять управление'):'')+nav+(g.phase==='lobby'?lobby():centre()))
}
function menu(){
 mode='menu'
 modal('Комната '+state.code,`<p>Ты в игре как ${name(state.me)}. Сессия привязана к этому браузеру.</p>${list()}${btn('rules','Правила','option')}${host()?btn('transfer','Передать управление','option',state.players.length===1):''}
 ${state.phase==='lobby'&&state.players.length>1?btn('leave','Покинуть комнату','option'):''}${btn('home','В меню · сохранить вход','option')}`)
}

const notice=document.createElement('div')
notice.className='toast';notice.setAttribute('role','status')
document.body.appendChild(notice)
let hideNotice
function toast(t){
 const holder=dialog.open?dialog:document.body
 holder.appendChild(notice);notice.textContent=t;clearTimeout(hideNotice)
 if(t)hideNotice=setTimeout(()=>notice.textContent='',3600)
}
function tick(){
 if(!state)return
 const target=$('#timer')
 if(target){
  const n=Math.max(0,Math.ceil((state.until-Date.now()-delta)/1000))
  target.textContent=n?String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'):'Время вышло'
 }
 if(Date.now()-lastGood>8500&&!connecting){connecting=true;toast('Связь потеряна. Переподключаемся…')}
}
function draw(){
 if(!state)return
 main.innerHTML=room();tick()
}
function update(next,first){
 const prev=state,changed=first||prev?.step!==next.step
 if(changed){
  selected=next.active===next.me&&next.round===1?0:-1
  try{if(dialog.open)dialog.close()}catch{}mode=''
  if(next.active===next.me||next.phase==='end')tone(720,.28)
 }
 if(first){setShell(false);scenario=next.scenario;timer=90}
 lastGood=Date.now();delta=next.now-lastGood
 if(connecting){connecting=false;toast('Связь восстановлена')}
 state=next
 const nextStamp=JSON.stringify({...next,now:0})
 if(first||stamp!==nextStamp){
   stamp=nextStamp
   if(first)header()
   draw()
   if(changed)window.scrollTo(0,0)
 }
}
async function request(type,extra={}){
 if(busy&&type!=='sync')return
 if(type==='sync'&&(busy||!state||document.hidden))return
 const sync=type==='sync',ticket=sync?epoch:++epoch
 if(!sync)busy=true
 const first=!state
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000)
 try{
  if(type==='create'&&typeof opts.isPremium==='function'&&!opts.isPremium()){opts.onPremiumRequired?.();return}
  const headers={'Content-Type':'application/json','Accept':'application/json'}
  const site=opts.platform==='site'
  if(site){
    try{const m=document.cookie.match(/(?:^|; )gnh_csrf=([^;]*)/);const csrf=m?decodeURIComponent(m[1]):'';if(csrf)headers['X-CSRF-Token']=csrf}catch{}
  }else{
    const init=typeof opts.getInitData==='function'?String(opts.getInitData()||'').trim():''
    if(init)headers['X-Telegram-Init-Data']=init
  }
  const response=await fetch(apiBase,{method:'POST',headers,body:JSON.stringify({type,code:resume?.code,secret:resume?.secret,step:state?.step,...extra}),signal:controller.signal,credentials:site?'include':'omit'})
  const data=await response.json().catch(()=>({error:'Сбой сервера'}))
  if(ticket!==epoch)return
  if(!response.ok){
    if(response.status===403&&type==='create'){opts.onPremiumRequired?.();return}
    // Drop stale resume: syncEntry any failure, or 401/404 on sync/actions (missing room/secret).
    const dropResume=resume&&(
      type==='syncEntry'||
      ((response.status===401||response.status===404)&&type!=='join'&&type!=='create')
    )
    if(dropResume){
      resume=null;store(key,'')
      if(type==='syncEntry'||!state)showHome()
    }
    if(!sync||!state){
      const err=dialog.open&&dialog.querySelector('.error');if(err)err.textContent=data.error;else toast(data.error)
    }
    return
  }
  if(data.left){resume=null;store(key,'');showHome();return}
  if(data.secret){
    resume={code:data.code,secret:data.secret};delete data.secret
    store(key,JSON.stringify(resume));store(key+'.name',extra.name)
  }
  update(data,first)
 }catch(e){if(!sync&&ticket===epoch)toast('Не удалось связаться с сервером. Проверь подключение.')}
 finally{clearTimeout(timeout);if(!sync)busy=false}
}
let polling=false
async function sync(){
 if(polling)return
 polling=true;try{await request('sync')}finally{polling=false}
}
function invite(){
 mode='invite'
 modal('Пригласи друзей',(local?'<p>На телефонах подключитесь к тому же Wi-Fi. Если адрес не открывается, сверь его со списком в терминале.</p>':'')+'<h2 class="roomcode">'+state.code+'</h2><input id="url" readonly value="'+esc(joinUrl())+'">'+actions(go('link','Скопировать ссылку'),navigator.share?btn('share','Поделиться'):''))
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.isComposing){
  if(['nick','code'].includes(e.target.id))dialog.querySelector('.primary')?.click()
 }
})
document.addEventListener('click',async e=>{
 const button=e.target.closest('button[data-a]');if(!button||button.disabled)return
 const [a,v]=button.dataset.a.split(':'),i=Number(v)
 tone(310)
 switch(a){
 case 'rules':rules();break
 case 'menu':menu();break
 case 'close':dismissDialog();if(state)draw();break
 case 'home':showHome();break
 case 'scene':pick(i,true);break
 case 'next':case 'prev':pick((scenario+(a==='next'?1:5))%6,true);break
 case 'create':
  if(Date.now()<entryGateUntil)break
  if(!hasPremium()){opts.onPremiumRequired?.();break}
  entry(true);break
 case 'join':
  if(Date.now()<entryGateUntil)break
  entry(false);break
 case 'resume':request('syncEntry');break
 case 'make':request('create',{name:$('#nick').value,scenario});break
 case 'enter':{
  const code=$('#code').value.trim().toUpperCase()
  if(resume?.code===code)request('syncEntry');else request('join',{name:$('#nick').value,code});break
 }
 case 'copy':invite();break
 case 'link':
  try{await navigator.clipboard.writeText(joinUrl());toast('Ссылка скопирована')}
  catch{$('#url').select();toast(document.execCommand('copy')?'Ссылка скопирована':'Выдели и скопируй ссылку')};break
 case 'share':try{await navigator.share({text:'Бункер 07 · код '+state.code,url:joinUrl()})}catch{}break
 case 'time':timer=i;draw();break
 case 'start':request('start',{duration:timer});break
 case 'remove':mode='remove';modal('Убрать игрока?',go('kick:'+i,'Убрать · '+name(i)));break
 case 'kick':request('remove',{value:i});break
 case 'transfer':mode='transfer';modal('Передать управление',state.players.filter(p=>p.id!==state.me).map(p=>btn('handover:'+p.id,name(p.id),'option',p.away)).join(''));break
 case 'event':mode='event';modal('Сводка',banner(state.scenario)+note(story().place,story().gear+' · '+story().time)+'<p>'+story().start+'</p><p>'+state.event+'</p>');break
 case 'mine':mode='mine';modal('Твои карты',hand(false));break
 case 'files':mode='files';modal(state.phase==='end'?'Все карты':'Открытые карты',dossier());break
 case 'power':mode='power';modal(powers[state.hand.power][0],'<p>'+powers[state.hand.power][1]+'</p>'+go('apply','Использовать'));break
 case 'apply':request('power');break
 case 'card':case 'choose':selected=i;draw();break
 case 'cast':case 'reveal':request(a,{value:selected});break
 case 'again':mode='again';modal('Следующая катастрофа',stories.map((s,k)=>btn('rematch:'+k,s.title,'option')).join(''));break
 case 'rematch':request('again',{value:i});break
 case 'handover':case 'resolve':request(a,{value:i});break
 case 'take':case 'advance':case 'skip':case 'finish':case 'leave':request(a);break
 }
})
function boot(invited){
 showHome()
 if(invited){
  if(resume?.code===invited)request('syncEntry')
  else entry(false,invited)
 }else if(resume&&performance.getEntriesByType('navigation')[0]?.type==='reload')request('syncEntry')
}
let syncTimer,tickTimer
/** GNH Back: close dialog → leave room UI to game home → otherwise exit to catalog. */
function handleBack(){
  try{
    if(dialog?.open){
      dismissDialog()
      if(state)draw()
      else{header();window.scrollTo(0,0)}
      return 'handled'
    }
    if(state){
      showHome()
      return 'handled'
    }
  }catch(e){console.warn('[bunker] back',e)}
  return 'exit'
}
function mount(el,options={}){
  opts=options||{}
  apiBase=String(opts.api||'/api/games/bunker').replace(/\/$/,'')
  assetBase=String(opts.assets||'./').replace(/\/?$/,'/')
  rootEl=el
  try{resume=JSON.parse(read(key))}catch{resume=null}
  mode='';entryGateUntil=0;busy=false;selected=-1;stamp='';state=null
  el.innerHTML='<div id="sky"></div><div id="ash"></div><header></header><main></main><dialog></dialog>'
  main=$('main');dialog=$('dialog');fillAsh()
  dialog.addEventListener('close',onDialogClosed)
  window.addEventListener('resize',texture)
  document.addEventListener('visibilitychange',sync)
  const invited=opts.room||new URLSearchParams(location.hash.split('?')[1]||location.search).get('room')||''
  boot(invited)
  syncTimer=setInterval(sync,1600);tickTimer=setInterval(tick,500)
  const controller={
    back:handleBack,
    inSession:()=>Boolean(state),
    destroy(){
      clearInterval(syncTimer);clearInterval(tickTimer)
      window.removeEventListener('resize',texture)
      document.removeEventListener('visibilitychange',sync)
      dismissDialog()
      try{dialog?.removeEventListener('close',onDialogClosed)}catch{}
      el.innerHTML=''
      state=null;mode='';entryGateUntil=0;main=null;dialog=null
    },
  }
  return controller
}
window.Bunker={mount}
})();

