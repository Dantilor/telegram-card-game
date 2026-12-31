pages.start=()=>`<section class="hero">
<h1 aria-label="Не по правилам">
<svg xmlns="http://www.w3.org/2000/svg" class="wordmark" aria-hidden="true" viewBox="0 0 600 292">
<defs>
<linearGradient id="foil" x2="0" y2="1"><stop stop-color="#fffadf"/><stop offset=".26" stop-color="#ffe4a0"/><stop offset=".56" stop-color="#ffc157"/><stop offset=".82" stop-color="#f8a929"/><stop offset="1" stop-color="#ffdb7d"/></linearGradient>
<linearGradient id="ice" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fffbec"/><stop offset="1" stop-color="#c5dbff"/></linearGradient>
<g id="wings" fill="url(#foil)"><path d="M8 36 124 48 124 65 34 52ZM35 62 124 73 124 84 54 75ZM59 84 124 92 124 99 81 95Z"/><path d="M118 10 122 22 136 27 122 30 118 44 114 30 100 27 114 22Z"/></g>
</defs>
<use href="#wings"/><use href="#wings" transform="translate(600 0) scale(-1 1)"/>
<g font-family="Oswald,sans-serif" font-weight="700" text-anchor="middle" stroke-linejoin="round" stroke-width="1.7" paint-order="stroke fill">
<text x="300" y="113" font-size="136" fill="url(#ice)" stroke="#fff" textLength="317" lengthAdjust="spacingAndGlyphs">НЕ ПО</text>
<text x="300" y="246" font-size="148" fill="url(#foil)" stroke="#ffedac" textLength="592" lengthAdjust="spacingAndGlyphs">ПРАВИЛАМ</text>
</g>
<path d="M5 267 Q298 248 593 271 Q330 259 54 279L81 272Z M80 283 Q332 258 561 276 Q336 268 80 283" fill="url(#foil)"/>
</svg><i class="sparkle"></i><i class="sparkle"></i></h1>
<div class="facts"><span>${icon('users')}3–8 игроков</span><i></i><span>${icon('cards')}6 испытаний</span><i></i><span>${icon('time')}50–60 мин</span></div>
<div class="landingActions">${resumeButton()}<button class="${resumeSeat()?'sub':'primary'}" data-act="create">${icon('plus',23)}Создать комнату</button>
<button class="sub" data-act="join">${icon('enter',22)}Войти по коду</button>
${integrated?'<button class="myStats" data-act="career">'+icon('crown',16)+' Моя статистика</button>':''}</div></section>`;
actions.create=async()=>{if(!await hostAccess())return;await getCareer();flow='create';settings={...Lobby.defaults};prepareProfile([]);go('profile')};
actions.join=()=>{flow='join';code='';go('join')};
