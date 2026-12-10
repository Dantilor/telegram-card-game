import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {ending,evidence,stages,suspects} from './case.js'

const rooms = new Map()
const files = new Map([
  ['/','index.html'], ['/index.html','index.html'], ['/style.css','style.css'], ['/app.js','app.js'],
  ['/preview.js','preview.js'], ['/telegram.html','telegram.html'], ['/telegram.js','telegram.js']
])
const types = {html:'text/html; charset=utf-8', css:'text/css; charset=utf-8', js:'text/javascript; charset=utf-8', webp:'image/webp'}
const id = bytes => randomBytes(bytes).toString('hex')
const fail = (message,status=400) => Object.assign(new Error(message),{status})

function advance(room) {
  room.stage++
  room.ready = new Set()
  room.deadline = room.stage <= 4 ? Date.now() + stages[room.stage].minutes * 60000 : null
}

function view(room, player) {
  const phase = stages[room.stage]
  const roster = [...room.players.values()]
  const seat = roster.indexOf(player)
  const personal = (evidence[room.stage] ?? []).flatMap((card, i) =>
    (i + room.stage - 1) % roster.length === seat ? [{i,card}] : [])
  return {
    code:room.code, stage:room.stage, deadline:room.deadline, name:player.name, host:player.host,
    players:roster.map(p=>({name:p.name,host:p.host,ready:room.ready.has(p),voted:!!p.vote})),
    phase:phase && (({title,intro,tasks})=>({title,intro,tasks}))(phase),
    previous:stages[room.stage-1]?.reveal, suspects:room.stage >= 0 ? suspects : [],
    personal, published:[...room.shared].map(key=>{
      const [round,i]=key.split(':').map(Number)
      return {i,round,card:evidence[round][i]}
    }),
    mine:{ready:room.ready.has(player),first:player.first,voted:!!player.vote},
    messages:room.messages,
    results:room.stage === 5 ? {
      ending, answers:stages[4].answers, questions:stages[4].tasks,
      players:roster.map(p=>({name:p.name,first:p.first,vote:p.vote,score:p.vote?.filter((v,i)=>v===stages[4].answers[i]).length ?? 0}))
    } : undefined
  }
}

async function body(req) {
  let input=''
  for await (const chunk of req) {
    input+=chunk
    if (input.length>8000) throw fail('Слишком длинный запрос.',413)
  }
  try {
    const data=JSON.parse(input)
    if (!data || typeof data!=='object' || Array.isArray(data)) throw Error()
    return data
  } catch { throw fail('Неверный формат запроса.') }
}

function handle(data) {
  const {action, token, stage} = data
  if (action==='create' || action==='join') {
    const name=typeof data.name==='string' ? data.name.trim().slice(0,24) : ''
    if (!name) throw fail('Введите имя.')
    let room=rooms.get(String(data.code).toUpperCase())
    if (action==='create') {
      let code
      do {code=id(3).toUpperCase()} while (rooms.has(code))
      room={code,stage:-1,players:new Map(),ready:new Set(),shared:new Set(),messages:[],last:Date.now()}
      rooms.set(code,room)
    }
    if (!room) throw fail('Комната не найдена.',404)
    if (room.stage!==-1) throw fail('Расследование уже началось.')
    if (room.players.size>=6) throw fail('В комнате уже шесть игроков.')
    if ([...room.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase())) throw fail('Это имя уже занято.')
    const player={name,host:action==='create'}
    const newToken=id(24)
    room.players.set(newToken,player)
    return {...view(room,player),token:newToken}
  }
  const room=rooms.get(data.code)
  const player=room?.players.get(token)
  if (!player) throw fail('Сеанс комнаты недоступен. Войдите по ссылке заново.',401)
  room.last=Date.now()
  if (action==='leave') {
    if (room.stage!==-1) throw fail('Расследование уже началось. Выход из комнаты ожидания недоступен.')
    room.players.delete(token)
    room.ready.delete(player)
    if (!room.players.size) rooms.delete(room.code)
    else if (player.host) room.players.values().next().value.host=true
    return {left:true}
  }
  if (action==='state') return view(room,player)
  if (action==='chat') {
    const message=typeof data.message==='string' ? data.message.trim().slice(0,350) : ''
    if (!message) throw fail('Введите сообщение.')
    if (Date.now()-(player.lastMessage??0)<700) throw fail('Подождите секунду.')
    player.lastMessage=Date.now()
    room.messages.push({name:player.name,message})
    if (room.messages.length>80) room.messages.shift()
    return view(room,player)
  }
  if (stage!==room.stage) throw fail('Этап уже сменился.')
  if (action==='start' && stage===-1 && player.host && room.players.size>=2) advance(room)
  else if (action==='publish' && stage>=1 && stage<=3) {
    if (!view(room,player).personal.some(card=>card.i===data.i)) throw fail('Эта улика не у вас.')
    room.shared.add(stage+':'+data.i)
  } else if (action==='ready' && stage>=0 && stage<=3) {
    if (stage===0) {
      if (!Number.isInteger(data.first) || !suspects[data.first]) throw fail('Выберите первую версию.')
      player.first=data.first
    } else {
      const expected=stages[stage].answers
      if (!Array.isArray(data.answers) || expected.length!==data.answers.length || !expected.every((answer,i)=>answer===data.answers[i])) {
        throw fail('Сверьте ответ с уликами на общей доске.')
      }
      for (const {i} of view(room,player).personal) room.shared.add(stage+':'+i)
    }
    room.ready.add(player)
    if (room.ready.size===room.players.size) advance(room)
  } else if (action==='vote' && stage===4 && !player.vote) {
    const tasks=stages[4].tasks
    if (!Array.isArray(data.answers) || tasks.length!==data.answers.length ||
      !data.answers.every((v,i)=>Number.isInteger(v)&&v>=0&&v<tasks[i].length-1)) throw fail('Ответьте на все три вопроса.')
    player.vote=data.answers
    if ([...room.players.values()].every(p=>p.vote)) advance(room)
  } else if (action==='next' && player.host && stage>=0 && stage<=4 && Date.now()>=room.deadline) {
    for (let i=0;i<(evidence[stage]?.length??0);i++) room.shared.add(stage+':'+i)
    advance(room)
  } else throw fail('Действие сейчас недоступно.')
  return view(room,player)
}

setInterval(()=>{
  for (const [code,room] of rooms) if (Date.now()-room.last>4*3600000) rooms.delete(code)
},60000).unref()

createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type')
  if (req.method==='OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }
  try {
    const path=new URL(req.url,'http://localhost').pathname
    if (path==='/api' && req.method==='POST') {
      const state=handle(await body(req))
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(state))
      return
    }
    const asset=path.match(/^\/assets\/([a-z-]+\.webp)$/)
    const file=files.get(path) ?? (asset && 'assets/'+asset[1])
    if (req.method!=='GET'||!file) throw fail('Страница не найдена.',404)
    const bytes=await readFile(new URL('./public/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'X-Content-Type-Options':'nosniff','Cache-Control':file.endsWith('.webp')?'public, max-age=86400':'no-cache'})
    res.end(bytes)
  } catch(error) {
    const status=error.status??(error.code==='ENOENT'?404:500)
    if (status===500) console.error(error)
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
    res.end(JSON.stringify({error:status===500?'Ошибка сервера.':error.message}))
  }
}).listen(Number(process.env.PORT??3000),'0.0.0.0',()=>console.log('GNH V10 — Лобби: http://localhost:'+(process.env.PORT??3000)))
