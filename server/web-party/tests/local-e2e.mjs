import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import pg from 'pg'
const db = new URL(process.env.LOCAL_DATABASE_URL)
assert.equal(db.hostname,'127.0.0.1')
assert.equal(db.pathname,'/gnh_web_local')
assert.equal(process.env.GNH_LOCAL_DATABASE,'1')
const url=process.env.WEB_PUBLIC_ORIGIN
assert.ok(['http://127.0.0.1:3011','http://127.0.0.1:3001'].includes(url))
const api='/api/web/ne-po-pravilam'
const pool=new pg.Pool({connectionString:db.href})
async function request(path,status,auth={},body,more={}) {
 const res=await fetch(url+path,{method:body?'POST':'GET',headers:{Origin:url,...auth,...more,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 const text=await res.text()
 assert.equal(res.status,status,path+' '+res.status+' '+(res.status>=400?text.slice(0,100):''))
 return {text,headers:res.headers,json:()=>JSON.parse(text)}
}
function headers(r) {
 const cookies=r.headers.getSetCookie().map(c=>c.split(';')[0])
 return {cookie:cookies.join('; '),'x-csrf-token':decodeURIComponent(cookies.find(c=>c.startsWith('gnh_csrf=')).slice(9))}
}
const create={action:'create',profileKey:'host-local-test-001',data:{name:'Ведущий'}}
try {
 for(const path of ['/games','/games?section=cinema','/games?section=table','/games?section=ideas','/comics','/premium','/ne-po-pravilam?mode=join','/show/','/leisure/app.js','/leisure/theme.css','/leisure/preview.js','/api/health']) await request(path,200)
 for(const path of ['/show/rooms.cjs','/show/01_LOBBY/server.cjs','/leisure/package.json']) await request(path,404)
 const guest=await request('/api/web/session/ensure',200,{},{}),auth=headers(guest)
 const account=guest.json().webAccountId
 assert.ok(account)
 assert.equal((await request('/api/me',200,auth)).json().isPremium,false)
 await request(api,403,auth,{...create,isPremium:true})
 await request(api,403,{},create)
 const modules=['movies','activities','recipes','cinema-menu','collections','more-films','premieres','scenarios','video-library']
 for(const name of modules)await request('/leisure/'+name+'.js',403,auth)
 console.log('OK free, direct access, routes, guest preview')
 await pool.query("insert into web_entitlements(web_account_id,plan_id,source,active_until) values ($1,'premium_1m','manual_staging', now()+interval '30 days')",[account])
 assert.equal((await request('/api/me',200,auth)).json().isPremium,true)
 for(const name of modules){
   const r=await request('/leisure/'+name+'.js',200,auth)
   assert.match(r.headers.get('cache-control'),/no-store/)
   assert.match(r.headers.get('vary'),/Cookie/)
   assert.match(r.headers.get('content-type'),/javascript/)
 }
 await request(api,403,{cookie:auth.cookie},create)
 await request(api,403,auth,create,{'x-csrf-token':'missing'})
 await request(api,403,auth,create,{Origin:'https://example.invalid'})
 const host=(await request(api,200,auth,create)).json(),code=host.room.code
 assert.match(code,/^\d{6}$/)
 const join=i=>({action:'join',code,profileKey:'local-test-player-'+i,data:{name:'Гость '+i}})
 await request(api,400,auth,{...create,data:{name:'Тест',settings:{bots:2}}})
 await request(api,400,auth,{action:'addDemo',code,token:host.token})
 await request(api,400,{}, {...join(1),data:{name:'Бот',bot:true}})
 await request(api,400,{}, {...join(1),code:''})
 await request(api,400,{}, {...join(1),code:'000000'})
 await request(api,400,auth,{action:'start',code,token:host.token})
 const joined=(await request(api,200,{},join(1))).json()
 const poll={action:'poll',token:joined.token,code}
 assert.equal((await request(api,200,{},poll)).json().id,joined.id)
 assert.equal((await request(api,200,{},{...poll,token:'invalid'})).json().gone,true)
 await request(api,400,{},join(1))
 for(let i=2;i<=7;i++)await request(api,200,{},join(i))
 await request(api,400,{},join(8))
 assert.equal((await request(api,200,{},poll)).json().room.players.length,8)
 console.log('OK native Premium, CSRF, join without account, refresh, duplicate, 8 seats')
 for (const [id,paid] of [[900001,false],[900002,true],[900003,true],[900004,false]]){
   const login=await request('/api/web/auth/dev-login',200,{},{telegramId:id,secret:process.env.WEB_DEV_LOGIN_SECRET})
   const h=headers(login)
   assert.equal((await request('/api/me',200,h)).json().isPremium,paid)
   await request('/leisure/movies.js',paid?200:403,h)
   await request(api,paid?200:403,h,create)
 }
 console.log('OK WEB test logins free/month/lifetime/expired')
 const run=spawnSync(process.execPath,['--test',fileURLToPath(new URL('./party.test.cjs',import.meta.url))],{
   env:{...process.env,DATABASE_URL:db.href,TEST_SHOW_COOKIE:auth.cookie,TEST_SHOW_CSRF:auth['x-csrf-token']},stdio:'inherit',timeout:120000})
 assert.equal(run.status,0)
 await pool.query("update web_entitlements set active_until=now()-interval '1 day' where web_account_id=$1",[account])
 await request(api,403,auth,create)
 await request('/leisure/recipes.js',403,auth)
 console.log('OK expiry after activation')
} finally { await pool.end() }
