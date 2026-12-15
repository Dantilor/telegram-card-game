// @ts-nocheck
import {stories,decks,powers,categories} from './content.js'
export class Fault extends Error {
  constructor(message,status=400){super(message);this.status=status}
}
function check(ok,msg='Ход уже изменился',status){if(!ok)throw new Fault(msg,status)}
function random(n){return crypto.getRandomValues(new Uint32Array(1))[0]%n}
function shuffle(source){
  const a=[...source]
  for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
}
const code=()=>Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random(32)]).join('')
const live=r=>r.players.filter(p=>!p.out)
const player=(r,id)=>r.players.find(p=>p.id===id)
const offline=(p,now)=>now-p.seen>45000
const due=r=>Math.floor(Math.floor(r.players.length/2)*(r.round-1)/4)-(r.players.length-live(r).length)
const step=(r,phase)=>{r.phase=phase;r.step++}
const base=p=>({id:p.id,name:p.name,secret:p.secret,seen:p.seen,open:[],out:false})
function add(r,a,now){
  check(r.phase==='lobby','Партия уже началась. Дождись следующей игры.')
  check(r.players.length<12,'В комнате уже 12 игроков.')
  const name=typeof a.name==='string'?a.name.trim().normalize('NFC').replace(/\s+/gu,' '):''
  check(name&&name.length<=20&&!/[\p{Cc}\p{Cf}]/u.test(name),'Введи имя до 20 символов.')
  check(!r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()),'Такое имя уже занято.')
  const p=base({id:r.next++,name,secret:crypto.randomUUID(),seen:now})
  r.players.push(p);return p
}
function deal(r){
  const cards=decks.map(shuffle)
  const specials=[...shuffle(powers.keys()),...shuffle(powers.keys())]
  for(const p of r.players)Object.assign(p,{cards:cards.map(d=>d.pop()),power:specials.pop(),used:false,double:false})
  r.piles=cards;r.choice=null;r.round=0;r.result=null
  round(r)
}
function round(r){
  r.round++
  const ids=live(r).map(p=>p.id),i=(r.round-1)%ids.length
  r.order=ids.slice(i).concat(ids.slice(0,i));r.turn=0;r.latest=null;r.until=0
  step(r,'brief')
}
function reveal(r,p,i,now){
  check(Number.isInteger(i)&&i>=0&&i<6&&!p.open.includes(i)&&(r.round!==1||i===0),'Эту карту сейчас открыть нельзя.')
  p.open.push(i);r.latest={name:p.name,category:categories[i],value:p.cards[i].v}
  if(++r.turn===r.order.length){
    r.until=r.duration?now+r.duration*1000:0
    step(r,'talk')
  }else step(r,'turn')
}
function power(r,p){
  check(!p.used,'Способность уже использована.')
  p.used=true
  if(p.power===0)p.double=true
  else if(p.power===5)p.hint=stories[r.scenario].events[r.round]||'Ключевой навык — '+stories[r.scenario].need
  else{
    const j=[null,0,4,3,5][p.power]
    p.cards[j]=r.piles[j].pop()
    if(p.power===4&&!p.open.includes(5))p.open.push(5)
  }
  r.step++
}
function poll(r,phase,options){
  r.options=options;r.ballots={};step(r,phase)
}
function proceed(r){
  if(due(r)>0)poll(r,'vote',live(r).map(p=>p.id))
  else if(live(r).length===Math.ceil(r.players.length/2))step(r,'end')
  else round(r)
}
function count(r){
  const tally=Object.fromEntries(r.options.map(id=>[id,0]))
  const story=r.phase==='decision'
  for(const p of live(r)){
    const target=r.ballots[p.id]
    if(target!==undefined)tally[target]+=!story&&p.double?2:1
    if(!story)p.double=false
  }
  const max=Math.max(...Object.values(tally))
  const top=r.options.filter(id=>tally[id]===max)
  delete r.ballots
  r.result={tally,top}
  if(story){
    if(top.length>1)step(r,'decideTie')
    else{r.choice=top[0];step(r,'storyResult')}
  }else if(top.length>1&&r.phase==='vote')step(r,'tie')
  else{
    r.result.loser=top[random(top.length)]
    player(r,r.result.loser).out=true
    step(r,'result')
  }
}
function action(r,p,a,now){
  const host=p.id===r.host
  if(a.type==='chat'){
    const text=typeof a.text==='string'?a.text.trim():''
    check(text&&text.length<=280,'Сообщение должно содержать от 1 до 280 символов.')
    check(!p.out||r.phase==='end','После выбывания чат доступен только для чтения.')
    check(!p.sent||now-p.sent>750,'Слишком быстро. Попробуй через секунду.')
    p.sent=now;r.chat.push({name:p.name,text,id:++r.chatId});r.chat=r.chat.slice(-40);return
  }
  check(a.step===r.step,'Состояние изменилось. Повтори действие.')
  if(a.type==='take'){
    check(offline(player(r,r.host),now),'Ведущий уже вернулся.')
    r.host=p.id;r.step++;return
  }
  if(a.type==='cast'){
    check(!p.out&&['vote','runoff','decision'].includes(r.phase)&&r.options.includes(a.value))
    check(r.phase==='decision'||a.value!==p.id,'Нельзя голосовать за себя.')
    check(!Object.hasOwn(r.ballots,p.id),'Голос уже принят.')
    r.ballots[p.id]=a.value
    if(Object.keys(r.ballots).length===live(r).length)count(r)
    return
  }
  if(a.type==='reveal'||a.type==='power'){
    check(r.phase==='turn'&&r.order[r.turn]===p.id,'Сейчас ход другого игрока.')
    if(a.type==='reveal')reveal(r,p,a.value,now);else power(r,p)
    return
  }
  if(a.type==='leave'){
    check(r.phase==='lobby'&&r.players.length>1)
    r.players=r.players.filter(q=>q!==p)
    if(host)r.host=r.players[0].id
    r.step++;return
  }
  check(host,'Управляет ведущий.',403)
  switch(a.type){
    case 'remove':
      check(r.phase==='lobby'&&a.value!==p.id&&player(r,a.value))
      r.players=r.players.filter(q=>q.id!==a.value);r.step++;break
    case 'handover':
      check(a.value!==p.id&&player(r,a.value)&&!offline(player(r,a.value),now))
      r.host=a.value;r.step++;break
    case 'start':
      check(r.phase==='lobby'&&r.players.length>=4,'Нужно минимум 4 игрока.')
      check(r.players.every(q=>!offline(q,now)),'В лобби есть игроки без связи.')
      check([0,60,90,120,180].includes(a.duration))
      r.duration=a.duration;deal(r);break
    case 'skip':{
      check(r.phase==='turn')
      const q=player(r,r.order[r.turn])
      check(offline(q,now),'Игрок на связи.')
      reveal(r,q,q.cards.findIndex((c,i)=>!q.open.includes(i)),now)
      break
    }
    case 'finish':
      check(['vote','runoff','decision'].includes(r.phase))
      check(Object.keys(r.ballots).length>0&&live(r).every(q=>Object.hasOwn(r.ballots,q.id)||offline(q,now)),'Дождись голосов подключённых игроков.')
      count(r);break
    case 'resolve':
      check(r.phase==='decideTie'&&[0,1].includes(a.value))
      r.choice=a.value;step(r,'storyResult');break
    case 'advance':
      if(r.phase==='brief')step(r,'turn')
      else if(r.phase==='talk'&&r.round===3)poll(r,'decision',[0,1])
      else if(['talk','result','storyResult'].includes(r.phase))proceed(r)
      else if(r.phase==='tie')poll(r,'runoff',r.result.top)
      else throw new Fault('Сначала завершите текущий ход.')
      break
    case 'again':{
      check(r.phase==='end'&&Number.isInteger(a.value)&&stories[a.value])
      const fresh={code:r.code,host:r.host,scenario:a.value,next:r.next,chat:[],chatId:r.chatId,step:r.step+1,phase:'lobby',players:r.players.map(base)}
      for(const k of Object.keys(r))delete r[k]
      Object.assign(r,fresh);break
    }
    default:throw new Fault('Неизвестное действие.')
  }
}
// Explicitly construct every response. No room object or vote map goes to a browser.
function view(r,p,now){
  const phase=r.phase,s=stories[r.scenario],end=phase==='end'
  const voting=['decision','vote','runoff'].includes(phase)
  const data={code:r.code,host:r.host,step:r.step,phase,scenario:r.scenario,me:p.id,now,round:r.round,
    seats:Math.ceil(r.players.length/2),chat:r.chat,until:phase==='talk'?r.until:0,
    players:r.players.map(q=>({id:q.id,name:q.name,out:q.out,away:offline(q,now),
      open:(end?q.cards.map((_,i)=>i):q.open).map(i=>[i,q.cards[i].v])}))}
  if(phase==='lobby')return data
  data.hand={cards:p.cards.map(c=>c.v),power:p.power,used:p.used,hint:p.hint,double:p.double}
  data.event=s.events[r.round-1];data.due=due(r);data.latest=r.latest
  if(phase==='turn')data.active=r.order[r.turn]
  if(voting){
    data.options=r.options;data.voted=Object.hasOwn(r.ballots,p.id)
    data.votes=Object.keys(r.ballots).length
    data.canFinish=data.votes>0&&live(r).every(q=>Object.hasOwn(r.ballots,q.id)||offline(q,now))
  }
  if(['tie','result','decideTie','storyResult'].includes(phase))data.result=r.result
  if(phase==='storyResult')data.choice=r.choice
  if(end){
    const heroes=live(r).filter(q=>q.cards.some(c=>c.skill===s.need))
    data.ending={title:s.choices[r.choice],consequence:s.ends[r.choice],story:heroes.length?s.win:s.lose,need:s.need,heroes:heroes.map(q=>q.name)}
  }
  return data
}
export async function play(db,a,now=Date.now()){
  check(a&&typeof a.type==='string','Неверный запрос.')
  const create=a.type==='create',enter=create||a.type==='join'
  if(create)check(Number.isInteger(a.scenario)&&stories[a.scenario],'Выбери катастрофу.')
  else check(typeof a.code==='string'&&/^[A-Z2-9]{6}$/.test(a.code),'Нужен код из шести символов.')
  for(let retry=0;retry<24;retry++){
    const row=create?null:await db.load(a.code)
    check(create||row&&row.expires>now,'Комната не найдена или истекло время игры.',404)
    const r=create?{code:code(),host:1,next:1,players:[],phase:'lobby',step:1,chat:[],chatId:0,scenario:a.scenario}:JSON.parse(row.body)
    const p=enter?add(r,a,now):r.players.find(q=>q.secret===a.secret)
    check(p,'Вход устарел. Зайди заново.',401)
    const write=!['sync','syncEntry'].includes(a.type)||now-p.seen>12000
    if(write){
      p.seen=now
      if(!enter&&!['sync','syncEntry'].includes(a.type))action(r,p,a,now)
      if(!await db.write(r.code,JSON.stringify(r),now+86400000,row?.version))continue
    }
    if(a.type==='leave')return {left:true}
    const result=view(r,p,now)
    if(enter)result.secret=p.secret
    return result
  }
  throw new Fault('Комната занята. Повтори действие.',409)
}

