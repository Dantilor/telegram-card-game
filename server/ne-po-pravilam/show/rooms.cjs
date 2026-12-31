'use strict';
const {randomUUID,randomInt}=require('node:crypto');
const Lobby=require('./01_LOBBY/shared/room.js');
const rooms=new Map();
const server={
  clock:()=>Math.floor(performance.timeOrigin+performance.now()),
  showFlow:require('./join/rounds.js'),
  drawStore:require('./27_PROGRESS/store.cjs').open(process.env.GNH_MINI_SHOW_DATA_DIR || null)
};
function api({action,code,token,data={},profileKey}){
  if(!data || typeof data!=='object' || Array.isArray(data))throw Error('Проверь данные игрока.');
  const now=server.clock?.()??Date.now(),flow=server.showFlow;
  let r=rooms.get(code),id=r?.sessions.get(token)?.id;
  const store=server.drawStore, joining=action==='create'||action==='join';
  const client=flow&&typeof profileKey==='string'&&/^[a-zA-Z0-9_-]{10,90}$/.test(profileKey)?require('node:crypto').createHash('sha256').update(profileKey).digest('hex'):null;
  const accountKey=(!joining&&id?r.room._seats?.[id]:client&&'demo-'+client)||null;
  const personal=()=>store?.profile?.(accountKey);
  const stats=flow?(personal()?.stats||{}):undefined;
  if(flow&&action==='progress')return {progress:personal()};
  if(flow&&action==='join'&&accountKey&&Object.values(r?.room?._seats||{}).includes(accountKey))throw Error('Этот профиль уже в комнате.');
  function account(){
    token=randomUUID();id=randomUUID();return {id,seen:performance.now()};
  }
  // A vacant mask is assigned within the join operation, including simultaneous joins.
  if(joining && data.avatar === undefined){
    const used=action==='join' ? r?.room.players || [] : [];
    const avatar=Array.from({length:8},(_,i)=>i).find(i=>!used.some(p=>p.avatar===i));
    data={...data,avatar};
  }
  if(action==='create'){
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code));
    const a=account();
    r={room:Lobby.make(code,id,data,stats),sessions:new Map([[token,a]])};
    rooms.set(code,r);
  }else{
    if(!r)throw Error('Комната не найдена. Проверь код.');
    if(action==='look'){
      if(r.room.startAt||r.room.settings.locked)throw Error('Вход в комнату закрыт.');
      if(r.room.players.length>=r.room.settings.limit)throw Error('Все места заняты.');
      return {taken:r.room.players.map(p=>p.avatar)};
    }
    if(action==='join'){
      const a=account();
      Lobby.apply(r.room,id,'join',data,now,stats);r.sessions.set(token,a);
    }else{
      if(!id) return {gone:true};
      r.sessions.get(token).seen=performance.now();
      if(flow&&(action==='play'||action==='finishTrial'||action==='finishEvent'))flow.act(r.room,id,action,data,server.drawStore,now);
      else if(action!=='poll')Lobby.apply(r.room,id,action,data,now,stats);
      if(action==='leave'||action==='kick')flow?.update(r.room,'leave',action==='leave'?id:data.id,null,server.drawStore,now);
      if(action==='kick'||action==='leave'){
        for(const [key,a] of r.sessions)if(!r.room.players.some(p=>p.id===a.id))r.sessions.delete(key);
        if(!r.sessions.size)rooms.delete(code);
        if(action==='leave')return {gone:true};
      }
    }
  }
  if(flow&&action!=='poll'&&action!=='kick')flow.update(r.room,action,id,client,store,now);
  if(flow&&(joining||action==='profile'))store?.wear?.(accountKey,data.title||'');
  const room=flow?flow.snapshot(r.room,now,id,store):r.room;
  return {room,progress:personal(),id,token,now,url:'/ne-po-pravilam?room='+code};
}
const timer=setInterval(()=>{
  for(const [code,r] of rooms){
    for(const [key,a] of r.sessions)if(performance.now()-a.seen>90000){
      try {
        if(r.room.players.some(player=>player.id===a.id)){
          const now=server.clock?.()??Date.now();
          Lobby.apply(r.room,a.id,'leave',{},now);
          server.showFlow?.update(r.room,'leave',a.id,null,server.drawStore,now);
        }
      } catch(e) { console.error('Ошибка завершения сессии',e.name) }
      finally { r.sessions.delete(key) }
    }
    if(!r.sessions.size)rooms.delete(code);
  }
},5000);timer.unref();
module.exports=Object.assign(server,{dispatch:api});
