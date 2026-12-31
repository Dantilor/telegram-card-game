const paths={
 back:'M20 12H4m7-7-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-2 1-2 1-2 3m0 3v.1',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-5 8-5t8 5v2M17 5q5 3 0 6m2 4q4 1 3 6',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 cards:'M8 3h13v17H8zM5 5l-3 1 3 16 11-2M14.5 8l2.5 3.5-2.5 3.5-2.5-3.5z',
 enter:'M14 4h6v16h-6M2 12h13m-5-5 5 5-5 5',
 plus:'M4 12h16M12 4v16',close:'M5 5l14 14m0-14L5 19',
 check:'M4 12l5 5L20 6',copy:'M8 8h13v13H8zM4 15H3V3h12v1',
 link:'M10 14l4-4M7 11l-2 2c-6 6 0 12 6 6l2-2m-2-10 2-2c6-6 12 0 6 6l-2 2',
 tune:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 edit:'M4 16 17 3l4 4L8 20l-5 1ZM14 6l4 4',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 crown:'M3 6l5 5 4-7 4 7 5-5-2 12H5zM6 21h12',
 diamond:'M12 2l8 10-8 10-8-10Z',rare:'M6 4h12l4 6-10 11L2 10Zm-4 6h20M12 4l-4 6 4 11 4-11Z',
 epic:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z',lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
};
function icon(name,size=20){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const asset=p=>(location.pathname.includes('/screens/')?'../../':'')+String(p).replace(/^\//,'');
const masks=['Лев','Лиса','Ворон','Дракон','Сова','Волк','Кошка','Заяц'];
const mask=i=>'<span class="mask" role="img" aria-label="'+masks[i]+'" style="background-position:'+((i%4)*100/3)+'% '+(i>3?100:0)+'%"></span>';
const rarity={common:'Обычный',rare:'Редкий',epic:'Эпический',legendary:'Легендарный'};
function badge(id){
 const t=TITLES.find(t=>t.id===id);
 return t?'<span class="badge '+t.rarity+'" title="'+rarity[t.rarity]+'">'+titleMedal(t.id)+'<span>'+esc(t.name)+'</span>'+'</span>':'';
}
const pages={},actions={};
const screens=[['start','Старт'],['join','Вход по коду'],['profile','Имя и маска'],['settings','Настройки'],['room','Комната'],['countdown','Отсчёт'],['rules','Как играть'],['guest','Вид игрока'],['full','8 игроков'],['empty','Один ведущий']];
let sound=true,audio;
function tone(freq=620,duration=.12){
 if(!sound)return;
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
  o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.055,t+.016);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(v);v.connect(audio.destination);o.start();o.stop(t+duration);
 }catch{}
}
function dialog(html){
 $('modal').innerHTML='<button class="round close" aria-label="Закрыть" data-act="close">'+icon('close')+'</button>'+html+'<div role="alert" id="modalError"></div>';
 const box=$('modal'),heading=box.querySelector(':scope > h2');
 if(heading){
  heading.id='dialogTitle';heading.tabIndex=-1;heading.setAttribute('autofocus','');
  box.setAttribute('aria-labelledby',heading.id);
 }else box.removeAttribute('aria-labelledby');
 if(!box.open)box.showModal();
 heading?.focus({preventScroll:true});
}
let toastTimer;
function notify(s){
 if($('modal').open){$('modalError').textContent=s;return}
 $('toast').textContent=s;$('toast').hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
async function copyText(s){
 try{await navigator.clipboard.writeText(s)}
 catch{
  const area=document.createElement('textarea');area.value=s;
  area.style='position:fixed;left:0;top:0;opacity:.01';($('modal').open?$('modal'):document.body).append(area);area.select();
  const ok=document.execCommand?.('copy');area.remove();
  if(!ok){dialog('<h2>Скопируй вручную</h2><input readonly id="manual" value="'+esc(s)+'">');$('manual').select();return}
 }
 notify(s.length===6?'Код скопирован':'Ссылка скопирована');
}
