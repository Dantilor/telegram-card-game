let profile,taken=[],browsingStats=false;
const titleStats=()=>integrated?career.stats:Lobby.exampleStats;
const selectedTitle=()=>browsingStats?career.worn:profile?.title;
const hasTitle=id=>Lobby.owned(id,titleStats());
function prepareProfile(excluded){
 taken=excluded;
 profile={name:'',avatar:0,title:integrated?career.worn||'':'return'};
 // A new participant always starts with an empty name; only editMe restores their own profile.
 if(excluded.includes(profile.avatar))profile.avatar=masks.findIndex((_,i)=>!excluded.includes(i));
}
// Координаты в двух атласах по 4 × 4. Последняя ячейка каждого оставлена в резерве.
const titleArt=[
 ['return','fate','shield','trial_08','regular','trial_05','trial_18','debut','all','winner','trial_01','trial_09','trial_16','legend','perfect'],
 ['risk','ambition','sabotage','trial_03','trial_10','trial_11','trial_02','trial_04','trial_06','trial_07','trial_12','trial_13','trial_14','trial_15','trial_17']
];
const titleOrder=['legendary','epic','rare','common'];
function titleMedal(id){
 const sheet=titleArt.findIndex(ids=>ids.includes(id));
 if(sheet<0)return icon('diamond',18);
 const i=titleArt[sheet].indexOf(id);
 return `<i class="titleMedal art${sheet}" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
}
function titleCard(t,focus){
 const unlocked=hasTitle(t.id),on=selectedTitle()===t.id;
 return `<button type="button" class="titleCard ${t.rarity}" data-act="inspectTitle" data-value="${t.id}" aria-pressed="${focus===t.id}" aria-label="${esc(t.name)} · ${rarity[t.rarity]}${on?' · Надет':unlocked?'':' · Закрыт'}">
  ${on?'<span class="titleState">'+icon('check',15)+'</span>':unlocked?'':'<span class="titleLock">'+icon('lock',15)+'</span>'}
  ${titleMedal(t.id)}<b>${esc(t.name)}</b><small>${rarity[t.rarity]}</small></button>`;
}
function titlePedestal(t,focus){
 const open=hasTitle(t.id),on=selectedTitle()===t.id;
 const progress=Math.min(t.goal,titleStats()[t.metric]||0);
 return `<section class="titlePedestal ${t.rarity}" data-hero="${t.id}" ${focus===t.id?'':'hidden'}>
  <div class="titleOrbit"><i></i>${titleMedal(t.id)}<span></span></div>
  <div class="titleStory">
   <div class="titleRarity">${rarity[t.rarity]}</div>
   <h3>${esc(t.name)}</h3>
   <p>${esc(t.rule)}</p>
  </div>
  ${open&&browsingStats?`<div class="gold">${icon("check",16)} ${on?"Надет":"Открыт"}</div>`:open?`<button class="${on?'sub':'primary'}" data-act="wear" data-value="${on?'':t.id}">${on?'Снять титул':icon('crown',19)+'Надеть титул'}</button>`:
  `<div class="titleGoal"><label for="goal-${t.id}">${icon('lock',15)}Прогресс <b>${progress} / ${t.goal}</b></label><progress id="goal-${t.id}" max="${t.goal}" value="${progress}"></progress></div>`}
 </section>`;
}
let titleMode='mine',titleTier='all',titleFocus='';
function visibleTitles(){
 return TITLES.filter(t=>(titleMode==='all'||hasTitle(t.id))&&(titleTier==='all'||t.rarity===titleTier))
 .sort((a,b)=>titleOrder.indexOf(a.rarity)-titleOrder.indexOf(b.rarity)||Number(hasTitle(b.id))-Number(hasTitle(a.id)));
}
function titleCards(){
 const items=visibleTitles();
 return items.map(t=>titleCard(t,titleFocus)).join('')||'<p class="titleEmpty">Пока нет открытых титулов этой редкости.</p>';
}
actions.titles=(mode)=>{
 browsingStats=mode==='stats';
 const earned=TITLES.filter(t=>hasTitle(t.id));
 titleMode=earned.length?'mine':'all';titleTier='all';titleFocus=selectedTitle()||visibleTitles()[0].id;
 dialog(`<div class="titleHall">
  <div class="titleHead"><h2>Зал титулов</h2><div class="titleTotal">
   <span>Открыто <b>${earned.length} / ${TITLES.length}</b></span><i><em style="width:${100*earned.length/TITLES.length}%"></em></i>
  </div></div>
  <div class="titleDisplay">
   <div class="titleSpot" aria-live="polite">${TITLES.map(t=>titlePedestal(t,titleFocus)).join('')}</div>
   <div class="titleBrowser">
    <div class="titleTools">
     <div class="titleModes"><button data-act="titleMode" data-value="mine" aria-pressed="${titleMode==='mine'}">Мои</button><button data-act="titleMode" data-value="all" aria-pressed="${titleMode==='all'}">Все</button></div>
     <select id="titleTier" aria-label="Редкость титула"><option value="all">Любая редкость</option>${titleOrder.map((k,i)=>`<option value="${k}">${['Легендарные','Эпические','Редкие','Обычные'][i]}</option>`).join('')}</select>
    </div>
    <div id="titleCards" class="titleGrid">${titleCards()}</div>
    <div class="titleBase"><span>${selectedTitle()?'Надет · '+esc(TITLES.find(t=>t.id===selectedTitle())?.name):'Титул не выбран'}</span>${browsingStats?'<button data-act="career">К статистике</button>':'<button data-act="wear" data-value="">Без титула</button>'}</div>
   </div>
  </div></div>`);
 $('titleTier').onchange=e=>{titleTier=e.target.value;refreshTitles()};
 $('modal').scrollTop=0;
 const selected=$('titleCards').querySelector?.('[aria-pressed=true]');
 if(selected)selected.scrollIntoView({block:'nearest'});
};
function revealTitle(id){
 titleFocus=id;
 for(const el of $('modal').querySelectorAll('[data-hero]'))el.hidden=el.dataset.hero!==id;
 for(const b of $('titleCards').querySelectorAll('[data-act="inspectTitle"]'))b.setAttribute('aria-pressed',String(b.dataset.value===id));
}
function refreshTitles(){
 const list=visibleTitles();
 if(!list.some(t=>t.id===titleFocus))titleFocus=list[0]?.id||'';
 $('titleCards').innerHTML=titleCards();$('titleCards').scrollTop=0;
 revealTitle(titleFocus);
 $('modal').querySelector('.titleSpot').hidden=!list.length;
 $('modal').querySelector('.titleDisplay').classList.toggle('noTitle',!list.length);
}
actions.titleMode=(mode,b)=>{
 titleMode=mode;
 for(const item of b.parentNode.children)item.setAttribute('aria-pressed',String(item===b));
 refreshTitles();
};
actions.inspectTitle=id=>revealTitle(id);
actions.wear=id=>{
 if(id&&!hasTitle(id))return;
 profile.title=id;$('worn').innerHTML=badge(id)||'Без титула';$('modal').close();
};

function maskRow(){
 return masks.map((m,i)=>`<button type="button" class="face" aria-label="${m}" title="${m}" data-act="mask" data-value="${i}" aria-pressed="${profile.avatar===i}" ${taken.includes(i)?'disabled':''}>${mask(i)}${taken.includes(i)?icon('lock'):''}</button>`).join('');
}
pages.profile=()=>`<form class="panel stack casting" data-form="saveProfile">
<div><div class="eyebrow">${flow==='join'?'Комната '+code:'Не по правилам'}</div><h1>${flow==='edit'?'Твой профиль':'Кто ты сегодня?'}</h1></div>
<label class="field">Имя в шоу<input id="nickname" value="${esc(profile.name)}" maxlength="16" aria-label="Имя в шоу" required autocomplete="off" autocapitalize="words"></label>
<div><div class="between"><b>Маска</b><span id="maskName" class="gold">${masks[profile.avatar]}</span></div><div class="masks" id="masks">${maskRow()}</div></div>
<div><div class="between"><b>Титул</b>${integrated?'<button type="button" class="gold" data-act="career">Моя статистика</button>':'<small>Демо-профиль</small>'}</div>
<button type="button" class="choose" data-act="titles"><span id="worn">${badge(profile.title)||'Без титула'}</span>${icon('edit',18)}</button></div>
<button class="primary">${flow==='join'?'Занять место':flow==='edit'?'Сохранить':'Настроить комнату'} ${icon('arrow')}</button></form>`;
actions.mask=i=>{
 profile.avatar=+i;$('maskName').textContent=masks[i];
 $('masks').innerHTML=maskRow();$('masks').children[i].focus({preventScroll:true});
};
actions.saveProfile=async()=>{
 profile.name=$('nickname').value.trim();
 profile=Lobby.validate(profile,[],titleStats());
 if(flow==='create'){go('settings');return}
 if(flow==='edit')await change('profile',profile);
 else await enter('join',profile);

};
