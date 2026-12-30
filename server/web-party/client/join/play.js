// Внутри раунда показываем только персональный снимок текущего игрока.
// Общий сервер и автономная версия проходят через один и тот же request().
window.ShowPlay=(()=>{
 const S=CrisisScreen,{btn,icon}=S;
 let host,root,stage,shell,modal,key='',last='',previous,ui={},draft={},clock='',queue=Promise.resolve(),pending=0;
 const find=sel=>root?.querySelector(sel);
 function stop(){
   window.EstateStage?.stop();window.AlarmStage?.stop();window.PriceStage?.stop();window.DominoStage?.stop();window.VaultStage?.stop();window.RedStage?.stop();window.PressStage?.stop();window.ExpoStage?.stop();window.ProvStage?.stop();window.VeilStage?.stop();window.PactStage?.stop();window.CoreStage?.stop();window.RiskStage?.stop();window.LogicStage?.stop();window.DossierStage?.stop();if(!host)return;
   window.ImprovStage?.stop();host.remove();host=root=stage=shell=modal=null;key=last=clock='';previous=undefined;
   AuctionAudio.stop();Score.mute();Score.stage(-1);
 }
 function mount(id){
   stop();
   key=id;ui={online:true,sound,seen:false,reveal:false};draft={};
   host=document.createElement('div');host.id='showPlay';document.body.appendChild(host);
   root=host.attachShadow({mode:'open'});
   root.innerHTML='<style>'+window.PlayStyle+'</style><div id="shell"><main id="stage"></main><dialog id="modal"></dialog></div>';
   stage=find('#stage');shell=find('#shell');modal=find('#modal');
   root.addEventListener('click',click);
 }
 function popup(title,body){
   modal.innerHTML='<h2>'+title+'</h2>'+body+btn('close',icon('close'),'close','aria-label="Закрыть"');
   if(!modal.open)modal.showModal();
 }
 function draw(){
   const v=room.trial,q=room.round;
   // После выбора в длинном списке оставляем выбранного соперника в поле зрения.
   const keepTargets=v.kind==='shop'&&!v.order&&draft.type===1&&draft.card!=null&&find('.market .targets');
   const scroll=keepTargets?host.scrollTop:0;
   if(v.retry&&!ui.retry){draft={};ui.retry=true}
   ui.sound=sound;ui.position=q.position;
   shell.classList.toggle('auHall',q.id===2);
   if(q.id===18&&window.EstateStage){
    shell.style.background='linear-gradient(#05081455,#08051066),url("'+window.CrisisImages.estateHero+'") center/cover fixed';
   }
   if(q.id===17&&window.AlarmStage){
    shell.style.background='linear-gradient(#05081455,#08051066),url("'+window.CrisisImages.alarmHero+'") center/cover fixed';
    window.AlarmAudio.scene('shop',sound);
   }
   if(q.id===16&&window.PriceStage){
    shell.style.background='linear-gradient(#05081455,#08051066),url("'+window.CrisisImages.priceHall+'") center/cover fixed';
    window.PriceAudio.scene('shop',sound);
   }
   if(q.id===15&&window.DominoStage){
    shell.style.background='linear-gradient(#05081455,#08051066),url("'+window.CrisisImages.dominoHall+'") center/cover fixed';
    window.DominoAudio.scene('shop',sound);
   }
   if(q.id===14&&window.VaultStage){
    shell.style.background='linear-gradient(#05081455,#08051066),url("'+window.CrisisImages.vaultHall+'") center/cover fixed';
    window.VaultAudio.scene('shop',sound);
   }
   if(q.id===13&&window.RedStage){
    shell.style.background='linear-gradient(#05081355,#08051066),url("'+window.CrisisImages.redHall+'") center/cover fixed';
    window.RedAudio.scene('shop',sound);
   }
   if(q.id===12&&window.PressStage){
    shell.style.background='linear-gradient(#01151988,#03182399),url("'+window.CrisisImages.pressSeal+'") center/cover fixed';
    window.PressAudio.scene('shop',sound);
   }
   if(q.id===11&&window.ExpoStage){
    shell.style.background='linear-gradient(#11032d77,#08042088),url("'+window.CrisisImages.expoShow+'") center/cover fixed';
    window.ExpoAudio.scene('shop',sound);
   }
   if(q.id===10&&window.ProvStage){
    shell.style.background='linear-gradient(#13071144,#11071566),url("'+window.CrisisImages.provclub+'") center/cover fixed';
    window.ProvAudio.scene('shop',sound);
   }
   if(q.id===9&&window.VeilStage){
    shell.style.background='linear-gradient(#03071c66,#050a1966),url("'+window.CrisisImages.veilhall+'") center/cover fixed';
    window.VeilAudio.scene('shop',sound);
   }
   if(q.id===8&&window.PactStage){
    shell.style.background='linear-gradient(#13071144,#11071544),url("'+window.CrisisImages.ball1+'") center/cover fixed';
    window.PactAudio.scene('shop',sound);
   }
   if(q.id===7&&window.CoreStage){
    shell.style.background='linear-gradient(#03071c44,#050a1944),url("'+window.CrisisImages.orbit1+'") center/cover fixed';
    window.CoreAudio.scene('shop',sound);
   }
   if(q.id===6&&window.RiskStage){
    shell.style.background='linear-gradient(#00171044,#00100944),url("'+window.CrisisImages.temple1+'") center/cover fixed';
    window.RiskAudio.scene('shop',sound);
   }
   if(q.id===5&&window.LogicStage){
    shell.style.background='linear-gradient(#05072044,#05072033),url("'+window.CrisisImages.mind2+'") center/cover fixed';
    window.LogicAudio.scene('shop',sound);
   }
   if(q.id===4&&window.DossierStage){
    shell.style.background='linear-gradient(#030c1599,#030c1555),url("'+window.CrisisImages.scene2+'") center/cover fixed';
    window.DossierAudio.scene('shop',sound);
   }
   if(q.id===3&&window.ImprovStage){
    shell.style.background='linear-gradient(#07062136,#08051c66),url("'+window.CrisisImages.studio+'") center/cover fixed';
    window.ImprovAudio?.scene('shop',sound);
   }
   if(q.id===2)shell.style.setProperty('--hall','url("'+window.CrisisImages.auHall+'")');
   stage.innerHTML=v.kind==='auction'?AuctionScreen.render(v,q,draft):v.kind==='hq'?S.render(v,ui):ShowTickets.render(room.turn?{...q,rule:room.turn.name+(room.turn.id===8?' · Пропуск стоит 2 очка':'')}:q,v,draft);
   const img=find('.ambience img');
   if(img)shell.style.setProperty('--back','url("'+img.src+'")');
   clock='';host.scrollTop=scroll;
   updateClock(v);
 }
 function updateClock(v){
   if(!['hq','auction'].includes(v.kind)||v.until===null)return;
   const ms=v.until-Date.now()-offset,t=find('time'),txt=S.clock(ms);
   if(ms<=0&&!pending)sync();
   if(t&&clock!==txt){
     if(clock&&ms>0&&ms<=3000&&sound)(v.kind==='auction'?AuctionAudio:Score).cue('tick');
     clock=txt;t.innerHTML=Array.from(txt,c=>'<span>'+c+'</span>').join('');
     t.setAttribute('aria-label',txt);t.classList.toggle('urgent',ms<=5000);
     if(v.kind==='hq'&&v.phase===3)find('.dial').style.setProperty('--rem',Math.min(100,Math.max(0,ms/900))+'%');
   }
 }
 function updateCash(cash){
   const out=find('output');if(!out)return;
   const left=2-Crisis.sum(cash);
   out.value=String(left);
   root.querySelectorAll('.amount').forEach((el,i)=>el.textContent=cash[i]);
   root.querySelectorAll('.adjust').forEach(b=>b.disabled=b.dataset.d==='1'?!left:!cash[+b.dataset.i]);
   find('[data-act="lock"]').disabled=left!==0;
 }
 function tick(){
   const v=room?.trial,q=room?.round;
   if(!v||!q){stop();return}
   const id=q.run+'/'+q.position+(v.kind==='estate'?'/estate':'')+(v.kind==='press'&&v.step==='rules'?'/press-rules':'')+(v.kind==='expo'&&v.step==='rules'?'/expo-rules':'')+(v.kind==='prov'&&v.step==='rules'?'/prov-rules':'');
   if(key!==id)mount(id);
   if(v.kind==='estate'){
    if(modal?.open)modal.close();
    window.EstateStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='alarm'){
    if(modal?.open)modal.close();
    window.AlarmStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='price'){
    if(modal?.open)modal.close();
    window.PriceStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='domino'){
    if(modal?.open)modal.close();
    window.DominoStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='vault'){
    if(modal?.open)modal.close();
    window.VaultStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='red'){
    if(modal?.open)modal.close();
    window.RedStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='press'){
    if(modal?.open)modal.close();
    window.PressStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='expo'){
    if(modal?.open)modal.close();
    window.ExpoStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='prov'){
    if(modal?.open)modal.close();
    window.ProvStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='veil'){
    if(modal?.open)modal.close();
    window.VeilStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='pact'){
    if(modal?.open)modal.close();
    window.PactStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='core'){
    if(modal?.open)modal.close();
    window.CoreStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='risk'){
    if(modal?.open)modal.close();
    window.RiskStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='logic'){
    if(modal?.open)modal.close();
    window.LogicStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='dossier'){
    if(modal?.open)modal.close();
    window.DossierStage.tick(root,v,q,send,()=>pending);
    return;
   }
   if(v.kind==='improv'){
    if(modal?.open)modal.close();
    window.ImprovStage.tick(root,v,q,send,()=>pending);
    return;
   }
   const h=v.kind==='hq';
   const au=v.kind==='auction';
   const sig=au?['auction',v.phase,v.bid,v.count,v.ready.join(','),sound].join('|'):h?[v.phase,v.players[v.self].locked,v.ready.join(','),sound].join('|'):[v.count,v.resolved,!!v.order,sound].join('|');
   if(last!==sig){
     const phase=au?'au'+v.phase:h?v.phase:v.resolved?11:v.order?10:9;
     if(previous!==phase){
       modal.close();ui.seen=false;ui.reveal=false;draft={};
       if(h)Score.stage(v.phase);
       if(au)AuctionAudio.stage(v.step);
       if(sound){
         if(h&&audio?.state==='running')Score.enable();
         if(h)Score.cue(phase===1?'call':phase===5?'reveal':phase===6?(v.result.levels.includes(0)?'fall':'rise'):phase===8?'final':'step');
         else if(phase===11)tone(650,.13);
       }
       previous=phase;
     }
     last=sig;draw();
   }else if(h&&v.phase===4&&!pending&&!v.players[v.self].locked&&draft.cash?.join()!==v.players[v.self].cash.join()){
     draft.cash=v.players[v.self].cash.slice();updateCash(draft.cash);
   }
   updateClock(v);
 }
 function send(op,data={}){
   const q=room.round,old=key;
   const payload={op,id:q.id,run:q.run,position:q.position,phase:room.trial.phase,...data};
   pending++;
   queue=queue.then(async()=>{
     if(key!==old)return;
     const reply=await request('play',payload);
     if(key!==old)return;
     if(reply.gone){clearRoom();return}
     if(op!=='budget'||pending===1||data.lock){accept(reply);window.ShowDraw.tick()}
   }).catch(e=>{
     if(old===key){draft.cash=null;last='';notify(e.message);sync()}
   }).finally(()=>{pending--});
   return queue;
 }
 function click(e){
   const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
   e.stopPropagation();
   const v=room.trial,q=room.round,p=v.players[v.self],k=b.dataset.act,n=Number(b.dataset.n),hq=v.kind==='hq';
   const au=v.kind==='auction';
   if(q.id===17&&sound)window.AlarmAudio?.unlock();
   if(q.id===16&&sound)window.PriceAudio?.unlock();
   if(q.id===15&&sound)window.DominoAudio?.unlock();
   if(q.id===14&&sound)window.VaultAudio?.unlock();
   if(q.id===13&&sound)window.RedAudio?.unlock();
   if(q.id===12&&sound)window.PressAudio?.unlock();
   if(q.id===11&&sound)window.ExpoAudio?.unlock();
   if(q.id===10&&sound)window.ProvAudio?.unlock();
   if(q.id===9&&sound)window.VeilAudio?.unlock();
   if(q.id===8&&sound)window.PactAudio?.unlock();
   if(q.id===7&&sound)window.CoreAudio?.unlock();
   if(q.id===6&&sound)window.RiskAudio?.unlock();
   if(q.id===5&&sound)window.LogicAudio?.unlock();
   if(q.id===4&&sound)window.DossierAudio?.unlock();
   if(q.id===3&&sound)window.ImprovAudio?.unlock();
   if(q.id===2&&sound&&k!=='audio'){AuctionAudio.start();AuctionAudio.cue('tap')}
   if(hq&&sound&&k!=='audio')Score.enable();
   switch(k){
    case 'eventRule':{
     const e=room.turn;if(!e)return;
     popup(esc(e.name),'<p>'+esc(e.text)+'</p>'+(e.note?'<p>'+esc(e.note)+'</p>':'')+(e.max?'<p>За испытания с начала события · '+e.sum+' из '+e.max+'</p>':'')+btn('close','Назад'));break
    }
    case 'menu':popup('Раунд '+q.position+' из 6',
       '<p>'+esc(DrawCatalog[q.id-1].name)+'</p>'+btn('rank','Рейтинг')+(room.turn?btn('eventRule','Правило события'):'')+
       (au?btn('ledger','Журнал и модификаторы'):'')+
       ((hq||au)&&isHost()&&v.until===null?btn('force','Продолжить за всех'):'')+
       btn('leaveShow','Выйти из комнаты','link'));break;
    case 'leaveShow':modal.close();actions.leave();break;
    case 'close':modal.close();break;
    case 'audio':actions.sound();if(q.id===2){if(sound)AuctionAudio.start();else AuctionAudio.stop()}if(hq){if(sound)Score.enable();else Score.mute()}tick();break;
    case 'rank':popup('Очки шоу',S.ranking(v,hq&&v.phase===8));break;
    case 'energy':popup('Влияние','<p>У тебя '+(hq?p.influence:v.balance)+' из 8. После каждого испытания ты получаешь ещё 1 до максимума в 8.</p>'+btn('rank','Очки шоу'));break;
    case 'ledger':popup('Журнал торгов',AuctionScreen.ledger(v));break;
    case 'auRules':draft.seen=true;draw();break;
    case 'auPlus':case 'auMinus':{
     if(!au||v.bid!==null||pending)return;
     const n=draft.bid??Math.min(1,v.limit);
     draft.bid=Math.max(0,Math.min(v.limit,n+(k==='auPlus'?1:-1)));
     const part=find('.auControls'),temp=document.createElement('template');
     temp.innerHTML=AuctionScreen.render(v,q,draft);
     part.replaceWith(temp.content.querySelector('.auControls'));
     find('.auBtns').replaceWith(temp.content.querySelector('.auBtns'));break;
    }
    case 'auPass':case 'auBid':
      if(au&&v.bid===null&&!pending)return send('bid',{bid:k==='auPass'?0:draft.bid??Math.min(v.limit,1)});
      break;
    case 'show':case 'hide':ui.reveal=k==='show';ui.seen=true;draw();if(sound)Score.cue(ui.reveal?'unseal':'click');break;
    case 'goal':popup('Моя цель',S.secret(p,v.players.length)+btn('close','Скрыть цель'));break;
    case 'ready':
      if(v.ready.includes(v.self)||hq&&v.phase===2&&!ui.seen||pending)return;
      if(ui.reveal){ui.reveal=false;draw()}
      return send('ready');
    case 'force':case 'closeShop':
      popup('Продолжить за всех?',((hq||au)?'<p>Все участники перейдут дальше.</p>':'<p>Ещё не выбрали карту · '+(v.players.length-v.count)+'. Они сохранят влияние.</p>')+
         btn('confirmAll','Продолжить','primary')+btn('close','Отмена'));break;
    case 'confirmAll':modal.close();return send((hq||au)?'force':'closeShop',{confirm:true});
    case 'delta':{
      const cash=(draft.cash||p.cash).slice();cash[+b.dataset.i]+=Number(b.dataset.d);
      if(Crisis.sum(cash)>2||Math.min(...cash)<0)return;
      draft.cash=cash;updateCash(cash);if(sound)Score.cue('click');
      return send('budget',{cash,lock:false});
    }
    case 'lock':{
      const cash=draft.cash||p.cash;
      if(Crisis.sum(cash)!==2)return;
      b.disabled=true;root.querySelectorAll('.adjust').forEach(el=>el.disabled=true);
      if(sound)Score.cue('lock');return send('budget',{cash,lock:true});
    }
    case 'category':draft={type:n};if(n===2)draft.card=0;draw();break;
    case 'card':draft.card=n;delete draft.target;draw();break;
    case 'target':draft.target=n;draw();break;
    case 'backShop':{
      if(pending||v.kind!=='shop'||v.order||draft.type==null)return;
      const toCards=draft.type===1&&draft.card!=null;
      const focus=toCards?draft.card:draft.type;
      draft=toCards?{type:1}:{};
      draw();
      if(e.detail===0)find('[data-act="'+(toCards?'card':'category')+'"][data-n="'+focus+'"]')?.focus?.();
      break;
    }
    case 'buy':case 'save':
      if(pending||v.order)return;
      b.disabled=true;
      if(k==='buy')root.querySelectorAll('.market button').forEach(el=>el.disabled=true);
      return send('buy',k==='save'?{type:-1}:{...draft});
   }
 }
 document.addEventListener('visibilitychange',()=>{
   Score.visibility(document.hidden);
   if(document.hidden)AuctionAudio.stop();else if(host&&room?.round?.id===2&&sound)AuctionAudio.start();
   if(document.hidden&&host){
     modal.close();if(ui.reveal&&room?.trial){ui.reveal=false;draw()}
   }
 });
 return {tick,stop,send,active:()=>!!host};
})();
