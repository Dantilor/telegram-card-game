// В автономном файле состояние доступно в том же браузере. В режиме Node источник истины — сервер.
let view='start',previous='start',flow='create',code='',room=null,myId='',token='',settings={...Lobby.defaults};
const offline=false;let invitation='',offset=0,busy=false,polling=false;
let career={stats:{}},volatileStorage=false;
const memory=new Map();
function read(k){try{return JSON.parse(localStorage.getItem(k))??memory.get(k)}catch{return memory.get(k)}}
function write(k,v){memory.set(k,v);try{localStorage.setItem(k,JSON.stringify(v))}catch{volatileStorage=true}}
const me=()=>room?.players.find(p=>p.id===myId);
const isHost=()=>!!room&&room.players[0]?.id===myId;
const integrated=true;
let runtime;
function loadShow(){
 if(runtime)return runtime;
 runtime=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='show.js?v=2';
  script.onload=()=>window.GNHSequence?resolve():reject(Error('Не удалось запустить шоу. Обнови игру.'));
  script.onerror=()=>{
   script.remove();runtime=null;
   reject(Error('Не удалось загрузить шоу. Проверь соединение и попробуй ещё раз.'));
  };
  document.head.appendChild(script);
 });
 return runtime;
}
let currentProfile;
function profileKey(){
 if(currentProfile)return currentProfile;
 let key=read('gnh.show04.profile');
 if(!key){key=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');write('gnh.show04.profile',key)}
 currentProfile=key;return key
}
function getCareer(){
 if(!integrated)return;

 return request('progress').then(r=>{career=r.progress})
}
const access=()=>window.frameElement?.showAccess;
async function hostAccess(){
 if(!access())return false
 return access().allowHost()
}
async function request(action,data={}){
 const before=Date.now();
 let result;
 try{
  const res=await fetch(access().api,{method:'POST',headers:{...(action==='create'?access().headers():{}),'Content-Type':'application/json'},body:JSON.stringify({action,code,token,data,profileKey:integrated?profileKey():undefined}),signal:AbortSignal.timeout(6000)});
  result=await res.json();
  if(!result||(!res.ok&&!result.error))throw Error();
 }catch{throw Error('Нет связи с лобби. Проверь подключение к интернету.')}
 if(result.code==='PREMIUM_REQUIRED'){access()?.premium();throw Error(result.error)}
 if(result.error)throw Error(result.error);
 if(result.now)offset=result.now-(before+Date.now())/2;
 return result;
}
let savedSession;
function accept(response){
 if(response.progress)career=response.progress;
 room=response.room;myId=response.id;code=room.code;
 // Invitations must follow the browser origin, including a local preview proxy's public port.
 invitation=access().invite(code);token=response.token||'';

 if(!offline)try{
  const saved=JSON.stringify({code,token});
  if(saved!==savedSession){sessionStorage.setItem('gnh.show04.session',saved);savedSession=saved}
 }catch{}
}
async function enter(action,data){
 if(action==='create' && !await hostAccess())return;
 await loadShow();
 accept(await request(action,data))
 try{
  if(!offline)history.replaceState(null,'',location.pathname);
  else if(integrated&&location.search)history.replaceState(null,'',location.href.split('?')[0])
 }catch{}
 go('room');
}
async function change(action,data){
 const result=await request(action,data);
 if(result.gone){clearRoom();return}
 accept(result);go(room.startAt?'countdown':'room');
}
function clearRoom(){
 room=null;myId=token=code=invitation='';offset=0;settings={...Lobby.defaults};
 try{sessionStorage.removeItem('gnh.show04.session');if(!offline)history.replaceState(null,'',location.pathname);else if(location.search)history.replaceState(null,'',location.href.split('?')[0])}catch{}
 $('modal').close();access().reset();
}
let failed=false;
async function sync(){
 if(!room||busy||polling)return;
 polling=true;
 const stamp=room;
 try{
  const r=await request('poll');
  if(busy||stamp!==room)return;
  if(r.gone){clearRoom();notify('Ты больше не в комнате.');return}
  if(failed){notify('Связь восстановлена');failed=false}
  if(JSON.stringify(room)===JSON.stringify(r.room))return;
  const wasHost=isHost();accept(r);
  if(window.GNHSequence&&view==='countdown'&&room.startAt&&room.startAt===stamp.startAt&&wasHost===isHost()){window.GNHSteps?.refresh();return}
  if(view==='profile'&&!room.startAt){
    taken=room.players.filter(p=>p.id!==myId).map(p=>p.avatar);
    $('masks').innerHTML=maskRow();return;
  }
  if(view==='settings'&&wasHost&&isHost()&&!room.startAt)return;
  if(view==='rules'&&!room.startAt)return;
  $('modal').close();go(room.startAt?'countdown':'room');
 }catch(e){
  if(e.message.startsWith('Комната не найдена')){clearRoom();notify(e.message)}
  else if(!failed){failed=true;notify(e.message)}
 }finally{polling=false}
}
actions.confirmLeave=async()=>{await request('leave');clearRoom()};
actions.close=()=>$('modal').close();
actions.sound=()=>{sound=!sound;try{sessionStorage.setItem('gnh.show04.sound',String(sound))}catch{}bar();window.GNHSequence?.soundChanged();if(sound&&view!=='countdown')tone()};
actions.help=()=>{previous=view;go('rules')};
actions.back=()=>{
 if(view==='rules'){go(previous);return}
 if(room){
  if(view==='room'||view==='countdown')actions.leave();
  else go('room');
  return;
 }
 if(view==='settings')go('profile');
 else if(view==='profile'&&flow==='join')go('join');
 else if(view==='start')dialog('<h2>В каталог?</h2><p>Вернуться к играм GameNight Host?</p><div class="stack"><button class="primary" data-act="catalog">В каталог</button><button class="sub" data-act="close">Остаться</button></div>');
 else go('start');
};
function bar(){
 const left=view==='start'?'В каталог':['room','countdown'].includes(view)?'Выйти':'Назад';
 const audioLabel=sound?'Выключить звук':'Включить звук';
 $('bar').innerHTML=`<div><button class="pill" data-act="back" aria-label="${left}">${icon('back')}<span>${left}</span></button></div>
 <div class="brand"><svg width="29" height="32" viewBox="0 0 32 36" aria-hidden="true"><path fill="#fcd58a" d="M1 7 10 13 16 1 22 13 31 7 27 23 16 34 5 23Z"/><path fill="#061431" d="M6 13 11 17 16 7 21 17 26 13 24 22 16 30 8 22Z"/><path fill="#ffdd94" d="M16 13 20 21 16 26 12 21Z"/></svg><span>Game<b>Night</b> Host</span></div>
 <div>${['start','room'].includes(view)?'<button class="pill" data-act="help" aria-label="Как играть">'+icon('help')+'<span>Как играть</span></button>':''}
 <button class="round" data-act="sound" title="${audioLabel}" aria-label="${audioLabel}">${icon(sound?'sound':'mute')}</button></div>`;
}
let tickTimer,pollTimer;
function go(next){
 clearInterval(tickTimer);
 if(next==='countdown')tickTimer=setInterval(tick,55);
 if(room&&!pollTimer)pollTimer=setInterval(sync,650);
 if(next==='profile')loadShow().catch(()=>{});
 window.GNHSequence?.stop();
 view=next;document.body.dataset.view=view;bar();
 $('main').innerHTML=pages[view]();
 if(view==='countdown'){window.GNHSequence?.mount();tick()}
 window.scrollTo(0,0);
}

async function dispatch(key,val,button){
 if(busy||(!actions[key]&&key!=='career'))return;
 busy=true;
 const showBusy=setTimeout(()=>$('main').setAttribute('aria-busy','true'),260);
 try{
  if(key!=='sound'&&key!=='filmSound'&&!key.startsWith('lesson')&&!key.startsWith('draw'))tone(520,.07);
  if(key==='career')await loadShow();
  await actions[key](val,button);
 }catch(e){notify(e.message)}
 finally{clearTimeout(showBusy);$('main').removeAttribute('aria-busy');busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
 e.preventDefault();dispatch(b.dataset.act,b.dataset.value,b);
});
document.addEventListener('submit',e=>{e.preventDefault();dispatch(e.target.dataset.form)});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')&&e.clientX!==0){
 const r=e.target.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close();
}});
async function init(){
 $('dust').innerHTML=Array.from({length:34},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*105}%;width:${1+Math.random()*2}px;aspect-ratio:1;--t:${5+Math.random()*8}s;--d:-${Math.random()*12}s"></i>`).join('');
 $('preview').hidden=true;
 try{sound=sessionStorage.getItem('gnh.show04.sound')!=='false'}catch{}
 let saved
 try{saved=JSON.parse(sessionStorage.getItem('gnh.show04.session'))}catch{}
 const params=new URLSearchParams(location.search);
 if((params.has('room')&&saved?.code!==params.get('room'))||params.get('mode')==='join'){
   flow='join';code=params.get('room')||'';go('join');return
 }
 if(!saved?.code||!saved?.token){go('start');return}
 code=saved.code;token=saved.token;
 try{
   const [r]=await Promise.all([request('poll'),loadShow()])
   if(r.gone){clearRoom();return}
   accept(r);
   go(room.startAt?'countdown':'room')
 }catch(e){
   if(e.message.startsWith('Комната не найдена')){clearRoom();return}
   $('main').innerHTML='<section class="panel"><h1>Нет связи с комнатой</h1><button class="primary" data-act="retry">Повторить</button><button class="sub" data-act="catalog">В каталог</button></section>'
 }
}
actions.catalog=()=>access().catalog();
actions.retry=()=>location.reload();
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&room)void sync();
});
init().then(()=>access()?.ready());
