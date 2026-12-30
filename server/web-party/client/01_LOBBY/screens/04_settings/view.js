pages.settings=()=>`<form class="panel stack settings" data-form="saveSettings">
<div><div class="eyebrow">Ведущий</div><h1>Настройки шоу</h1><p>6 испытаний и большой финал</p></div>
<div><div class="between"><b>Мест в комнате</b><small>Включая тебя</small></div>
<div class="segments">${[3,4,5,6,7,8].map(i=>option('limit',i,i,room&&room.players.length>i)).join('')}</div></div>
<div><div class="between"><b>Отсчёт перед стартом</b></div><div class="segments">${[3,5,10].map(i=>option('seconds',i,i+' сек')).join('')}</div></div>
${room?`<button class="lock" type="button" role="switch" aria-checked="${settings.locked}" data-act="lock">Закрыть вход <i></i></button>`:''}
<button class="primary">${room?'Сохранить настройки':'Создать комнату'} ${icon('arrow')}</button></form>`;
function option(key,num,label,disabled){
 return `<button type="button" data-act="option" data-key="${key}" data-value="${num}" aria-pressed="${settings[key]===num}" ${disabled?'disabled':''}>${label}</button>`;
}
actions.option=(val,b)=>{
 settings[b.dataset.key]=Number(val);
 for(const x of b.parentNode.children)x.setAttribute('aria-pressed',String(x===b));
};
actions.lock=(_,b)=>{settings.locked=!settings.locked;b.setAttribute('aria-checked',String(settings.locked))};
actions.saveSettings=async()=>{
 if(room)return change('settings',settings);
 await enter('create',{...profile,settings});
};
