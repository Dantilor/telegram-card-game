function playerCard(p,i){
 const self=p.id===myId,manage=isHost()&&!self;
 return `<article class="player ${self?'self':''}">
 <div class="role">${i===0?icon('crown',16)+' Ведущий':'Игрок '+(i+1)}${self?' · Ты':''}</div>
 <div class="portrait">${mask(p.avatar)}</div>
 <h3>${esc(p.name)}</h3>
 <div class="rank">${badge(p.title)}</div>
 <span class="status ${p.ready?'yes':''}">${p.ready?icon('check',16)+'Готов':'В ожидании'}</span>
 ${self||manage?`<button class="manage" data-act="${self?'editMe':'manage'}" aria-label="${self?'Изменить профиль':'Управлять игроком '+esc(p.name)}" data-value="${p.id}">${self?icon('edit',15):'•••'}</button>`:''}
 </article>`;
}
pages.room=()=>{
 const ps=room.players,n=ps.length,ready=ps.filter(x=>x.ready).length,can=Lobby.canStart(room);
 return `<section class="showcase lobby">
 <div class="eyebrow">Не по правилам</div>
 <h1>За кулисами</h1>
 <div class="inviteBar">
 <button class="roomcode" data-act="copyCode" aria-label="Скопировать код ${room.code}"><span>Код комнаты</span><strong>${room.code}</strong>${icon('copy',17)}</button>
 <button class="small" data-act="copyLink">${icon('link',18)}Скопировать ссылку</button>
 </div>
 <div class="roomTools"><b>Игроки · ${n} / ${room.settings.limit}</b><div>
 ${room.settings.locked?'<span class="gold">'+icon('lock',17)+' Вход закрыт</span>':''}
 ${isHost()?'<button class="small" data-act="settings">'+icon('tune',17)+'Настройки</button>':''}</div></div>
 <div class="players size${n}">${ps.map(playerCard).join('')}</div>
 <div class="launch">
 ${isHost()?`<button class="primary" data-act="start" ${can?'':'disabled'}>Начать шоу ${icon('arrow')}</button>`:`<button class="${me().ready?'sub':'primary'}" data-act="ready">${me().ready?'Снять готовность':icon('check')+'Я готов'}</button>`}
 <p class="muted" aria-live="polite">${n<3?'Для старта нужно ещё '+(3-n)+(n===1?' игрока':' игрок'):can?(isHost()?'Все готовы к выходу на сцену':'Ждём старта от ведущего'):'Готовы '+ready+' из '+n}</p>
 </div></section>`;
};
actions.editMe=()=>{
 flow='edit';profile={name:me().name,title:integrated&&!hasTitle(me().title)?'':me().title,avatar:me().avatar};
 taken=room.players.filter(p=>p.id!==myId).map(p=>p.avatar);go('profile');
};
actions.settings=()=>{settings={...room.settings};go('settings')};
actions.manage=id=>{
 const p=room.players.find(x=>x.id===id);if(!p)return;
 dialog(`<h2>${esc(p.name)}</h2><div class="stack">
 <button class="sub" data-act="transfer" data-value="${id}">Передать роль ведущего</button>
 <button class="sub danger" data-act="kick" data-value="${id}">Удалить из комнаты</button></div>`);
};
for(const action of ['transfer','kick'])actions[action]=async id=>{
 $('modal').close();await change(action,{id});
};
for(const action of ['ready','start','cancel','reset'])actions[action]=()=>change(action);
actions.copyCode=()=>copyText(room.code);
actions.copyLink=()=>copyText(invitation);
actions.leave=()=>dialog(`<h2>Покинуть комнату?</h2><p>${isHost()&&room.players.length>1?'Роль ведущего перейдёт следующему игроку.':'Ты вернёшься на стартовый экран.'}</p><div class="stack"><button class="sub danger" data-act="confirmLeave">Выйти из комнаты</button><button class="primary" data-act="close">Остаться</button></div>`);
