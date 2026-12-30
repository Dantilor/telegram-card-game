import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import test from 'node:test'
import { mount } from '../leisure/app.js'

for(const width of [375,1280]) for(const section of ['cinema','ideas','table']) for(const paid of [false,true]) {
  test(section+' '+width+' '+(paid?'Premium':'guest'),async()=>{
    const dom=new JSDOM('<div class="pageScroll"><div id="mount"></div></div>',{url:'http://localhost/games?section='+section,pretendToBeVisual:true})
    const w=dom.window
    for(const k of ['window','location','document','localStorage','requestAnimationFrame','HTMLElement','HTMLInputElement','Event','CustomEvent','Element','history']) globalThis[k]=w[k]
    globalThis.matchMedia=()=>({matches:width<760})
    Object.defineProperty(w,'innerWidth',{value:width})
    w.matchMedia=matchMedia
    w.HTMLElement.prototype.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{}
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
    w.HTMLDialogElement.prototype.close=function(){this.open=false}
    const controller=new w.AbortController()
    try {
      const root=w.document.getElementById('mount').attachShadow({mode:'open'})
      const requests=[]
      await mount(root,section,paid,controller.signal,k=>requests.push(k))
      const q=selector=>root.querySelector(selector)
      assert.ok(q('main').textContent.length>100)
      assert.doesNotMatch(q('main').textContent,/undefined|NaN|\uFFFD/)
      assert.equal(requests.length,0)
      // Exercise every listing once per access level, plus the compact layout below.
      if(width===1280){
        const errors=[]
        w.addEventListener('error',e=>errors.push(e.message))
        const ids=new Set()
        function inspect(selector) {
          for(const button of root.querySelectorAll(selector)){
            const id=button.dataset.id
            ids.add(id)
            requests.length=0
            button.click()
            assert.deepEqual(errors,[],id)
            if(!paid){
              assert.deepEqual(requests,[section],id)
              assert.equal(q('dialog').open,false,id)
            }else{
              assert.equal(q('dialog').open,true,id)
              assert.doesNotMatch(q('dialog').textContent,/undefined|NaN|\uFFFD/,id)
              q('dialog [data-action="close"]').click()
              assert.equal(q('dialog').open,false,id)
            }
          }
        }
        inspect('#results .tile')
        if(section==='cinema'){
          q('[data-action="movieView"][data-id="posters"]').click()
          for(let n=0;n<25 && q('[data-action="showMore"]');n++)q('[data-action="showMore"]').click()
          inspect('#results .poster-open')
        }
        if(section==='ideas'){
          q('[data-action="type"][data-id="План"]').click()
          inspect('#results .tile')
        }
        assert.equal(ids.size,{cinema:910,ideas:64,table:30}[section])
        assert.deepEqual(errors,[])
        return
      }
      const card=q('[data-action="catalogItem"],[data-action="detail"]')
      assert.ok(card,'No visible card')
      card.click()
      if(paid){
        assert.equal(requests.length,0)
        assert.ok(q('dialog').open)
        assert.doesNotMatch(q('dialog').textContent,/undefined|NaN|\uFFFD/)
      } else {
        assert.deepEqual(requests,[section])
        assert.equal(q('dialog').open,false)
      }
    } finally {controller.abort();w.close()}
  })
}

test('Календарь: доступ, выбор дат, изменения, повторный вход, планы и выгрузка',async t=>{
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,30,12)})
  const dom=new JSDOM('<div class="pageScroll"><div id="mount"></div></div>',{url:'http://localhost/games?section=ideas',pretendToBeVisual:true})
  const w=dom.window
  for(const k of ['window','location','document','localStorage','requestAnimationFrame','HTMLElement','HTMLInputElement','Event','CustomEvent','Element','history']) globalThis[k]=w[k]
  globalThis.matchMedia=()=>({matches:true})
  w.HTMLElement.prototype.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{}
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  const errors=[],requests=[]
  w.addEventListener('error',e=>errors.push(e.message))
  const root=w.document.getElementById('mount').attachShadow({mode:'open'})
  let controller
  const q=s=>root.querySelector(s)
  const button=(a,id)=> (q('dialog').open?q('dialog'):q('main')).querySelector('[data-action="'+a+'"]'+(id?'[data-id="'+id+'"]':''))
  function click(a,id){
    const b=button(a,id)
    assert.ok(b&&!b.disabled,a+' '+(id||''))
    b.click()
    assert.deepEqual(errors,[],a)
    assert.doesNotMatch(root.textContent,/undefined|NaN|Invalid Date/)
  }
  async function enter(section,paid){
    controller?.abort()
    controller=new w.AbortController()
    await mount(root,section,paid,controller.signal,k=>requests.push(k))
    click('calendarView')
  }
  const events=()=>JSON.parse(localStorage.getItem('gnh.web.leisure.v1')).events
  const dates=()=>events().map(e=>e.date)
  try {
    for(const section of ['cinema','ideas','table'])await enter(section,false)
    assert.deepEqual(requests,['cinema','ideas','table'])
    await enter('ideas',true)
    click('day','2026-12-31')
    click('add');click('pick')
    assert.ok(button('day','2026-12-29').disabled)
    click('confirmDate')
    assert.deepEqual(dates(),['2026-12-31'])
    click('add');click('pick');click('confirmDate')
    assert.equal(events().length,1)
    assert.match(q('#toast').textContent,/Уже есть/)
    click('close')
    await enter('cinema',true)
    click('event');click('move');click('month','next');click('day','2027-01-02');click('confirmDate')
    assert.deepEqual(dates(),['2027-01-02'])
    click('event');click('reassign');click('pickType','movies');click('pick')
    assert.match(events()[0].id,/^m/)
    click('done')
    await enter('table',true)
    assert.ok(q('.event.done'))
    click('event')
    // Test the share sheet without sending a message or touching the system clipboard.
    const originalNavigator=Object.getOwnPropertyDescriptor(globalThis,'navigator')
    const sent=[],copied=[]
    const device={clipboard:{writeText:async text=>copied.push(text)}}
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:device})
    try {
      click('share')
      assert.match(q('.invitation').value,/2 января 2027/)
      assert.equal(button('send'),null)
      click('copy')
      await Promise.resolve()
      assert.deepEqual(copied,[q('.invitation').value])
      click('back')
      device.share=async payload=>sent.push(payload)
      click('share')
      const field=q('.invitation')
      field.value+='\nВстречаемся в 19:00'
      click('send')
      await Promise.resolve()
      assert.deepEqual(sent,[{text:field.value}])
      device.share=async()=>{throw new DOMException('Cancel','AbortError')}
      click('send')
      await Promise.resolve()
      assert.ok(q('dialog').open)
      device.share=async()=>{throw new Error('Unavailable')}
      click('send')
      await Promise.resolve()
      assert.equal(field.selectionEnd-field.selectionStart,field.value.length)
      assert.match(q('#toast').textContent,/Скопируйте/)
    } finally {
      if(originalNavigator)Object.defineProperty(globalThis,'navigator',originalNavigator)
      else delete globalThis.navigator
    }
    click('back');click('askRemove');click('back');click('askRemove');click('remove')
    assert.equal(events().length,0)
    click('build');click('pick');click('pickType','movies');click('pick');click('pickType','table');click('pick');click('buildDates')
    click('mode','manual');click('day','2026-12-31')
    assert.ok(button('savePlan').disabled)
    click('month','next');click('day','2027-01-05');click('day','2027-01-03');click('savePlan')
    assert.deepEqual(dates(),['2026-12-31','2027-01-03','2027-01-05'])
    click('weekends')
    assert.equal(root.querySelectorAll('.event').length,1)
    let blob,download
    t.mock.method(URL,'createObjectURL',b=>{blob=b;return 'blob:test'})
    t.mock.method(w.HTMLAnchorElement.prototype,'click',function(){download=this.download})
    click('export')
    assert.equal(download,'GameNight.ics')
    const data=await blob.text()
    assert.equal(data.match(/BEGIN:VEVENT/g).length,1)
    assert.match(data,/DTSTART;VALUE=DATE:20270103\r\nDTEND;VALUE=DATE:20270104/)
    for(const line of data.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75)
    click('weekends');click('detail','r1');click('plan');click('mode','weekend');click('savePlan')
    assert.equal(events().length,8)
    assert.ok(dates().includes('2027-01-16'))
    click('today');click('unfocus')
    assert.equal(root.querySelectorAll('.event').length,8)
    click('detail','r1');click('plan');click('mode','weekend');click('savePlan')
    assert.equal(events().length,8)
    click('detail','r1');click('plan');click('mode','weekend');click('swap','0');click('pick');click('savePlan')
    assert.equal(events().length,9)
    assert.match(q('#toast').textContent,/1 вечер/)
    t.mock.method(w.Storage.prototype,'setItem',()=>{throw new Error('Storage disabled')})
    click('done')
    assert.match(q('.calendar-storage').textContent,/не сохраняет/)
    assert.equal(events().length,9)
  } finally {controller?.abort();w.close()}
})
