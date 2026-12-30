import { csrfHeadersForMutation } from '../lib/csrf'

// The same browser profile and tab session are used at the entry form and in the lobby.
export const sessionKey='gnh.show04.session'
export const cleanCode=(value:string)=>value.replace(/\D/g,'').slice(0,6)
export async function connect({mode,name,code,sound}:{mode:string; name:string; code:string; sound:boolean},store=window.sessionStorage,profile=window.localStorage,post=fetch) {
  const joining=mode==='join'
  if(!joining && mode!=='create')throw Error('Выберите режим входа.')
  name=name.trim()
  if(name.length<2 || name.length>16)throw Error('Введите имя от 2 до 16 символов.')
  if(joining && !/^\d{6}$/.test(code))throw Error('Введите шесть цифр кода комнаты.')
  let key
  try {
    key=JSON.parse(profile.getItem('gnh.show04.profile') ?? 'null')
    if(!key){key=crypto.randomUUID();profile.setItem('gnh.show04.profile',JSON.stringify(key))}
    store.setItem('gnh.show04.sound',String(sound))
  } catch {throw Error('Разрешите хранение данных сайта для входа в комнату.')}
  const res=await post('/api/web/ne-po-pravilam',{method:'POST',credentials:'same-origin',headers:{...csrfHeadersForMutation('POST'),'Content-Type':'application/json'},
    body:JSON.stringify({action:mode,code:joining?code:undefined,profileKey:key,data:{name}}),signal:AbortSignal.timeout(10000)})
  const result=await res.json()
  if(result.code==='PREMIUM_REQUIRED')return false
  if(!res.ok||result.error||!result.room?.code||!result.token)throw Error(result.error||'Не удалось подключиться')
  store.setItem(sessionKey,JSON.stringify({code:result.room.code,token:result.token}))
  return true
}
