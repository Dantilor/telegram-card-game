import { JSDOM, VirtualConsole } from 'jsdom'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {test} from 'node:test'
import service from '../show/rooms.cjs'
import testDb from '../../ne-po-pravilam/tests/database.cjs'
import {setTimeout as wait} from 'node:timers/promises'

async function waitFor(doc,selector) {
 for(let n=0;n<200;n++) {
   if(doc.querySelector(selector))return
   await wait(10)
 }
 assert.fail('Не открылся экран '+selector)
}
const base = new URL('../client/',import.meta.url)
const html=readFileSync(new URL('index.html',base),'utf8')
test('Все ресурсы лобби и испытаний входят в сборку',()=>{
 for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
   const url=file.startsWith('/leisure/')?new URL('..'+file,base):new URL(file,base)
   assert.ok(existsSync(url),file)
   if(!file.endsWith('.js'))continue
   const source=readFileSync(url,'utf8')
   for(const [media] of source.matchAll(/media\/[\w.-]+\.(?:webp|mp3|png)/g))assert.ok(existsSync(new URL(media,base)),media)
 }
})
test('Игровой клиент восстанавливает комнату по сессии ведущего и гостя',async t=>{
 const dispatch=service.using(await testDb.testDatabase(t))
 const host=await dispatch({action:'create',profileKey:'test-player-01',data:{name:'Андрей'}})
 const guest=await dispatch({action:'join',profileKey:'test-player-02',code:host.room.code,data:{name:'Анна'}})
 for(const session of [host,guest]){
   const errors=[]
   const virtualConsole=new VirtualConsole()
   virtualConsole.on('jsdomError',e=>{if(!/Could not parse CSS|Not implemented/.test(e.message))errors.push(e.message)})
   const content=html.replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>'+readFileSync(new URL(src,base),'utf8')+'</script>')
   const dom=new JSDOM(content,{url:'http://localhost/show/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole,
     beforeParse(w){
       w.sessionStorage.setItem('gnh.show04.session',JSON.stringify({code:host.room.code,token:session.token}))
       w.sessionStorage.setItem('gnh.show04.sound','false')
       w.HTMLDialogElement.prototype.close=function(){this.open=false}
       w.matchMedia=()=>({matches:false,addEventListener(){}})
       w.scrollTo=w.HTMLElement.prototype.scrollTo=()=>{}
       w.structuredClone=structuredClone
       w.document.fonts={load:async()=>[],ready:Promise.resolve()}
       w.HTMLImageElement.prototype.decode=async()=>{}
       w.fetch=async(path,opts)=>{
         assert.equal(path,'/api/web/ne-po-pravilam')
         const body=JSON.parse(opts.body)
         assert.equal(body.action,'poll')
         return {ok:true,json:async()=>dispatch(body)}
       }
     }
   })
   try{
     await waitFor(dom.window.document,".roomcode strong")
     assert.deepEqual(errors,[])
     const doc=dom.window.document
     assert.equal(doc.querySelector('.roomcode strong')?.textContent,host.room.code)
     assert.ok(doc.body.textContent.includes('Андрей'))
     assert.ok(doc.body.textContent.includes('Анна'))
     assert.ok(doc.querySelector(session===host?'button[data-act=start]':'button[data-act=ready]'))
   }finally{dom.window.close()}
 }
})

test('Оригинальное меню: гость входит по коду и выбирает свободную маску',async t=>{
 const dispatch=service.using(await testDb.testDatabase(t))
 const host=await dispatch({action:'create',profileKey:'menu-test-host',data:{name:'Ведущий',avatar:0}})
 const content=html.replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>'<script>'+readFileSync(new URL(src,base),'utf8')+'</script>')
 const dom=new JSDOM(content,{url:'http://localhost/show/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),
   beforeParse(w){
     w.sessionStorage.setItem('gnh.show04.sound','false')
     w.matchMedia=()=>({matches:false,addEventListener(){}})
     w.scrollTo=w.HTMLElement.prototype.scrollTo=()=>{}
     w.structuredClone=structuredClone
     w.document.fonts={load:async()=>[],ready:Promise.resolve()}
     w.HTMLImageElement.prototype.decode=async()=>{}
     w.fetch=async(_,opts)=>({ok:true,json:async()=>dispatch(JSON.parse(opts.body))})
   }
 })
 try{
   const doc=dom.window.document
   const click=async selector=>{
     doc.querySelector(selector).click()
     await new Promise(resolve=>setImmediate(resolve))
   }
   assert.ok(doc.querySelector('.wordmark'))
   await click('[data-act=join]')
   doc.querySelector('#invite').value=host.room.code
   await click('form .primary')
   await waitFor(doc,'.face')
   assert.equal(doc.querySelector('.face').disabled,true)
   doc.querySelector('#nickname').value='Гость'
   await click('form .primary')
   await waitFor(doc,'.roomcode strong')
   assert.equal(doc.querySelector('.roomcode strong')?.textContent,host.room.code)
   assert.ok(doc.querySelector('[data-act=ready]'))
 }finally{dom.window.close()}
})
