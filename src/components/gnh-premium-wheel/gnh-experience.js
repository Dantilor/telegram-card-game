import { eligibleGames, randomIndex, wheelPool, winningRotation, savings, rub, pluralGames } from './gnh-model.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
  spark:'<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8L12 2Z"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  shield:'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  play:'<path d="m9 5 11 7-11 7V5Z"/>',
  wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7m0 4v7M3 12h7m4 0h7M5.6 5.6l5 5m2.8 2.8 5 5m0-12.8-5 5m-2.8 2.8-5 5"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1A8 8 0 0 1 20 12M4 12a8 8 0 0 0 13.9 5.9"/>',
  diamond:'<path d="m7 3-5 6 10 13L22 9l-5-6H7Zm-5 6h20M7 3l5 19 5-19"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  moon:'<path d="M21 12.8A9 9 0 0 1 11.2 3 9 9 0 1 0 21 12.8Z"/>',
  brain:'<path d="M12 4c-3-4-8 0-6 3-5 0-5 7-1 8-1 5 5 7 7 3m0-14c3-4 8 0 6 3 5 0 5 7 1 8 1 5-5 7-7 3V4Z"/>',
  cup:'<path d="M6 3h12v6a6 6 0 0 1-12 0V3Zm0 2H3v3a4 4 0 0 0 4 4m11-7h3v3a4 4 0 0 1-4 4M12 15v6m-4 0h8"/>',
  home:'<path d="m3 10 9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1V10Z"/>'
};
const icon = (name, cls='') => `<svg class="gnh-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.spark}</svg>`;

export function mountGnhExperience(root, options = {}) {
  if (!root) throw new Error('A mount element is required');
  const catalog = options.catalog ?? [];
  const plans = options.plans ?? [];
  const assets = options.assetBase ?? './assets/';
  const resolveAsset = (file) => {
    if (typeof options.resolveAsset === 'function') {
      const resolved = options.resolveAsset(file);
      if (resolved) return resolved;
    }
    return assets + file;
  };
  const uid = `gnh-${Math.random().toString(36).slice(2,9)}`;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const plansFocus = options.initialView === 'plans';
  const defaultPlan = plans.find(p=>p.recommended) || plans.find(p=>p.days===30) || plans[0] || null;
  const state = {view:options.initialView === 'wheel' ? 'wheel' : 'premium',players:6,mood:'any',minutes:0,format:'any',filtersOpen:false,rotation:0,spinning:false,result:null,pool:[],timer:null,toast:null,destroyed:false,selectedPlanId:defaultPlan?String(defaultPlan.id):null};
  let dialog = null;
  let opener = null;
  const hasPremium = () => typeof options.isPremium === 'function' ? options.isPremium() : Boolean(options.isPremium);
  root.classList.add('gnh-experience');
  root.style.setProperty('--gnh-ambient', `url("${resolveAsset('ambient.webp').replace(/["\\\n\r]/g,'')}")`);

  function notify(message) {
    const node = root.querySelector('.gnh-toast');
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    clearTimeout(state.toast);
    state.toast = setTimeout(() => { if (!state.destroyed) node.hidden = true; }, 4500);
  }
  function closeDialog() {
    if (!dialog) return;
    dialog.close();
  }
  function openDialog(content, label) {
    closeDialog();
    opener = root.contains(document.activeElement) ? document.activeElement : null;
    dialog = document.createElement('dialog');
    dialog.className = 'gnh-dialog';
    dialog.setAttribute('aria-label', label);
    dialog.innerHTML = `<button class="gnh-close" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button>${content}`;
    root.append(dialog);
    const current = dialog;
    const restore = opener;
    current.addEventListener('close', () => {
      current.remove();
      if (dialog === current) dialog = null;
      if (restore?.isConnected) restore.focus({preventScroll:true});
    }, {once:true});
    current.addEventListener('click', event => {
      if (event.target !== current) return;
      const box = current.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDialog();
    });
    current.showModal();
  }
  function header() {
    return `<header class="gnh-header"><button class="gnh-brand" data-action="go-home" aria-label="GameNight Host, на главную"><img src="${esc(resolveAsset('brand.webp'))}" alt="" width="44" height="44"><span>GameNight <b>Host</b></span></button><nav class="gnh-tabs" aria-label="Разделы макета"><button data-action="view-premium" ${state.view==='premium'?'aria-current="page"':''}>${icon('diamond')}<span>Premium</span></button><button data-action="view-wheel" ${state.view==='wheel'?'aria-current="page"':''}>${icon('wheel')}<span>Колесо игр</span></button></nav><button type="button" class="gnh-header-home" data-action="go-home" aria-label="На главную">${icon('home')}<span class="gnh-header-home__label">Домой</span></button></header>`;
  }
  function planCards() {
    const short = plans.find(p=>p.days===30);
    if (!plans.length) return '<p class="gnh-muted">Тарифы появятся после загрузки.</p>';
    return plans.map(plan => {
      const saving = short && plan.days ? savings(short,plan) : 0;
      const selected = state.selectedPlanId != null && String(plan.id) === String(state.selectedPlanId);
      const classes = ['gnh-plan'];
      if (plan.recommended) classes.push('gnh-plan-featured');
      if (selected) classes.push('gnh-plan-selected');
      return `<article class="${classes.join(' ')}">
        <button class="gnh-plan-choice" data-action="select-plan" data-plan="${esc(plan.id)}" aria-pressed="${selected}">
          <span class="nightRadio">${selected ? icon('check') : ''}</span>
          <span class="nightPeriod">${esc(plan.label)}<small>${saving ? 'Экономия ' + esc(rub(saving)) : esc(plan.description)}</small></span>
          <span class="nightPrice">${esc(rub(plan.price))}</span>
        </button>
      </article>`;
    }).join('');
  }

  function companyCostBlock() {
    const focus = plans.find(p => state.selectedPlanId != null && String(p.id) === String(state.selectedPlanId))
      || plans.find(p => p.recommended)
      || plans.find(p => p.days === 30)
      || plans[0];
    if (!focus) return '';
    const per = Math.max(1, Math.round(focus.price / state.players));
    return `<div class="gnh-company-cost">
      <div class="costEstimate"><strong>≈ ${esc(rub(per))}</strong><small>на человека</small></div>
      <div class="costGroup"><b>Сколько вас?</b><div class="gnh-stepper" role="group" aria-label="Размер компании для расчёта">
        <button data-action="cost-minus" ${state.players <= 2 ? 'disabled' : ''} aria-label="Уменьшить компанию">−</button>
        <output aria-label="Игроков">${state.players}</output>
        <button data-action="cost-plus" ${state.players >= 16 ? 'disabled' : ''} aria-label="Увеличить компанию">+</button>
      </div></div>
      <small class="costTotal">Ведущий оплачивает ${esc(rub(focus.price))} за всю компанию.</small>
    </div>`;
  }

  function premium() {
    const selected = plans.find(plan => String(plan.id) === state.selectedPlanId);
    const preferred = options.featuredGameIds ?? ['mafia-shadows','who-is-who','card','sled','russia-travel'];
    const ordered = [...new Set([...preferred.map(id=>catalog.find(g=>g.id===id)).filter(Boolean), ...catalog])];
    const featured = [...new Set([...['mafia-shadows','who-is-who','sled','russia-travel'].map(id=>catalog.find(g=>g.id===id)).filter(Boolean), ...ordered])].slice(0,4);
    return `<div class="gnh-main">
      ${state.result?`<div class="gnh-return-banner">${icon('wheel')}<span>Колесо выбрало: <b>${esc(state.result.title)}</b></span><button data-action="view-wheel">К результату</button></div>`:''}
      <section class="nightPass phase-plans" id="${uid}-plans" aria-labelledby="${uid}-pricing-title">
        <div class="gnh-reel-slot"></div>
        <div class="nightPanel">
          <h1 tabindex="-1" id="${uid}-pricing-title">${options.fromFavorites ? (import.meta.env.MODE === 'web' ? 'Избранное с Premium' : 'Избранные вопросы') : 'Premium <em class="nightInk">для компании</em>'}</h1>
          <p class="nightLead">${options.fromFavorites ? (import.meta.env.MODE === 'web' ? 'Сохраняйте любимые игры и вопросы из колод, чтобы быстро вернуться к ним в избранном.' : 'С Premium можно сохранять вопросы из колод и возвращаться к ним в избранном.') : (import.meta.env.MODE === 'web' ? 'Все игры, колоды и комиксы. В <strong>«Кино»</strong> выбирайте фильм вместе, в <strong>«Идеях»</strong> планируйте встречи, а в разделе <strong>«К&nbsp;столу»</strong> рассчитывайте порции для гостей.' : 'Выберите срок доступа ко всем играм и колодам. В онлайн-игры друзья входят бесплатно по коду.')}</p>
          <div class="gnh-plans nightOptions">${planCards()}</div>
          ${selected ? `<button class="nightCTA" data-action="choose-plan" data-plan="${esc(selected.id)}">${hasPremium() ? 'Продлить Premium' : 'Открыть Premium'} · ${esc(rub(selected.price))}</button>` : ''}
          ${companyCostBlock()}
          <button class="wheelInvite" data-action="view-wheel"><i aria-hidden="true">${icon('wheel')}</i>Колесо игр <b aria-hidden="true">→</b></button>
        </div>
      </section>
      <div class="webPassMore">
        <section class="shelf" aria-labelledby="${uid}-included"><div class="heading"><h2 id="${uid}-included">Во что сыграть</h2></div>
          <div class="games">${featured.map(game => `<article class="game"><button class="tile" data-action="preview-game" data-game="${esc(game.id)}">
            <div class="cover"><img src="${esc(game.image)}" alt="" loading="lazy"/><span class="play">${icon('play')}</span></div>
            <strong>${esc(game.title)}</strong><small>${game.players[0]}–${game.players[1]} игроков</small></button></article>`).join('')}</div>
        </section>
        <section class="webPassGuide"><h2>Как открыть Premium</h2><ol>
          <li>Выберите тариф на 30 дней, 90 дней или навсегда.</li><li>Оплатите через ЮKassa. Доступ откроется после подтверждения.</li>
          <li>Пригласите друзей. К онлайн-играм гости подключаются по коду.</li></ol></section>
        <section class="webPassFaq"><h2>Вопросы о Premium</h2><div>${[
          ...(import.meta.env.MODE === 'web' ? [
          ["Что входит в новые разделы?","В «Кино и сериалы» — 830 фильмов, сериалов и мультфильмов, 80 подборок и голосование за фильм. В «Чем заняться» — 52 идеи и 12 планов с календарём. В «К столу» — 30 рецептов с расчётом порций и списком покупок."],
          ] : []),
        ['Premium нужен каждому игроку?','Нет. Достаточно Premium у ведущего. В играх с комнатами остальные подключаются по коду бесплатно. В играх за одним устройством вы играете вместе на устройстве ведущего.'],
        ['Будут ли автоматические списания?','Нет, автопродления нет. Вы оплачиваете только выбранный срок. Продлевать доступ или нет — решаете сами.'],
        ['Когда откроется доступ?','После подтверждения успешной оплаты. Если статус ещё обновляется, действующее приложение проверяет платёж и обновляет доступ.'],
        ['Какой тариф выбрать?', '30 дней — познакомиться с Premium. 90 дней — играть регулярно и сэкономить по сравнению с тремя отдельными покупками на 30 дней. Навсегда — оплатить доступ один раз.']
        ].map(([q,a]) => `<details><summary>${esc(q)}${icon('chevron')}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>
        <button class="webWheelBack" data-action="view-wheel">${icon('wheel')}Подобрать игру на вечер</button>
      </div>
    </div>`;
  }
  function wheelSvg(pool) {
    const count = pool.length;
    const ring = `url(#${uid}-gold)`;
    const colors = ['#6244a0', '#215d68', '#92426c', '#384d87', '#663665', '#276657'];
    const step = 360 / Math.max(1, count);
    const x = 144 * Math.sin(step * Math.PI / 360);
    const y = -144 * Math.cos(step * Math.PI / 360);
    const dots = Array.from({ length: 48 }, (_, i) =>
      `<circle transform="rotate(${i * 7.5})" cy="-153" r="${i % 3 ? 1.25 : 2.55}" fill="${i % 3 ? '#ac8661' : '#fff1c0'}"/>`
    ).join('');
    const wedges = pool.map((game, i) => {
      const color = game.id === state.result?.id ? '#a65d37' : colors[i % colors.length];
      const sector = count === 1 ? `<circle r="144" fill="${color}"/>`
        : `<path d="M0 0 L${-x} ${y} A144 144 0 0 1 ${x} ${y}Z" stroke="#efcea0" stroke-width=".75" fill="${color}"/>`;
      const label = (game.wheelLabel || game.title).replaceAll('|', ' ');
      const angle = ((i * step + state.rotation) % 360 + 360) % 360;
      const flip = angle > 90 && angle < 270;
      return `<g data-game-id="${esc(game.id)}" transform="rotate(${i * step})"><title>${esc(game.title)}</title>${sector}
        <g transform="translate(0 -112) rotate(${flip ? 180 : 0})">
          <circle r="23" fill="${ring}"/>
          <image href="${esc(game.image)}" x="-21" y="-21" width="42" height="42" clip-path="url(#${uid}-cameo)" preserveAspectRatio="xMidYMid slice"/>
        </g>
        <text transform="translate(0 -68) rotate(${flip ? 180 : 0})" y="4"
          font-size="${Math.min(13, 118 / label.length)}" text-anchor="middle" fill="#fffdf7" stroke="#231333" stroke-width="2.4" paint-order="stroke" font-weight="800">${esc(label)}</text>
      </g>`;
    }).join('');
    return `<svg viewBox="-174 -174 348 348" aria-hidden="true">
      <defs><clipPath id="${uid}-cameo"><circle r="21"/></clipPath><linearGradient id="${uid}-gold" x2="28%" y2="100%">
        <stop stop-color="#fff2b7"/><stop offset=".25" stop-color="#b27940"/><stop offset=".52" stop-color="#fff3c9"/>
        <stop offset=".75" stop-color="#95622f"/><stop offset="1" stop-color="#eec58a"/>
      </linearGradient><radialGradient id="${uid}-velvet"><stop stop-color="#08031e" stop-opacity=".75"/>
        <stop offset=".79" stop-color="#9b82ff" stop-opacity=".04"/><stop offset="1" stop-color="#100822" stop-opacity=".4"/>
      </radialGradient></defs>
      <circle r="162" fill="#231336" stroke="${ring}" stroke-width="5"/>${dots}
      <g data-wheel-rotor transform="rotate(${state.rotation} 0 0)">${wedges}</g>
      <circle r="144" stroke="${ring}" stroke-width="2" fill="url(#${uid}-velvet)"/>
      <circle cy="3" r="34" fill="#200d2e"/><circle r="34" fill="#4a2d68" stroke="${ring}" stroke-width="4"/><circle r="28" fill="#311d50" stroke="#b48b69"/>
      <path d="M0 -24Q3 -3 23 0Q3 3 0 24Q-3 3 -23 0Q-3 -3 0 -24" fill="${ring}"/>
      <path d="M-12 -169Q0 -174 12 -169L0 -139Z" stroke="#291327" stroke-width="2" fill="${ring}"/>
    </svg>`;
  }

  function wheel() {
    const eligible = eligibleGames(catalog, state);
    if (!state.pool.length) state.pool = wheelPool(eligible);
    const disabled = state.spinning ? 'disabled' : '';
    const canSpin = !state.spinning && eligible.length > 0;
    const modes = [['any', 'Все игры'], ['table', 'За столом'], ['online', 'Онлайн']];
    const game = state.result;
    return `<section class="gnh-main gnh-wheel-main webWheel" aria-label="Колесо игр">
      <div class="casino">
        <div class="wheelConsole"><h1>Колесо игр</h1>
        <p class="wheelLead">Выберите формат и крутите колесо. Оно подберёт игру для вашей компании.</p>
        <div class="picks" role="group" aria-label="Формат игр">
          ${modes.map(([value, name]) => `<button data-action="format" data-value="${value}" aria-pressed="${state.format === value}" ${disabled}>${name}</button>`).join('')}
          <button data-action="shuffle-pool" aria-label="Сменить подборку" title="Сменить подборку" ${canSpin ? '' : 'disabled'}>${icon('refresh')}</button>
        </div>
        <div class="won gnh-wheel-result-area${game ? ' landed' : ''}" aria-live="polite" aria-atomic="true">
          ${game ? `<img src="${esc(game.image)}" alt=""/><div><strong>${esc(game.title)}</strong><small>${game.players[0]}–${game.players[1]} игроков · ${game.minutes} мин</small></div>`
            : `<span>${state.spinning ? 'Колесо выбирает…' : eligible.length ? '' : 'Для такого сочетания игр нет. Измените фильтры.'}</span>`}
        </div>
        <div class="wheelFoot">
          <button class="champagne" data-action="${game ? 'start-result' : 'spin'}" ${canSpin ? '' : 'disabled'}>
            ${game ? icon('play') + (game.premium && !hasPremium() ? 'Открыть Premium' : 'Играть') : icon('wheel') + 'Крутить колесо'}
          </button>
          ${game ? `<button class="link" data-action="spin">Ещё раз</button>` : ''}
        </div>
        </div>
        <div class="wheelPlinth">
        <span id="${uid}-wheel-games" class="gnh-sr-only">${state.pool.map(g => esc(g.title)).join(', ')}</span>
        <button class="spindle" aria-label="Вращать колесо" aria-describedby="${uid}-wheel-games" data-action="spin" ${canSpin ? '' : 'disabled'}>${wheelSvg(state.pool)}</button>
        </div>
      </div>
      <details class="webWheelFilters" ${state.filtersOpen ? 'open' : ''}><summary>Фильтры игр <small>${eligible.length} ${pluralGames(eligible.length)}</small></summary>
        <fieldset ${state.spinning?'disabled':''}><legend class="gnh-sr-only">Фильтры игр</legend><div class="gnh-filter-group"><h2>${icon('users')}Сколько вас?</h2><div class="gnh-player-picker"><button data-action="players-minus" aria-label="На одного игрока меньше" ${state.players<=2?'disabled':''}>−</button><div><b>${state.players}</b><span>игроков</span></div><button data-action="players-plus" aria-label="На одного игрока больше" ${state.players>=16?'disabled':''}>+</button></div></div><div class="gnh-filter-group"><h2>${icon('heart')}Настроение</h2><div class="gnh-mood-options" role="group" aria-label="Настроение">${[['any','spark','Любое'],['fun','bolt','Посмеяться'],['mystery','moon','Интрига'],['close','heart','Сблизиться'],['brain','brain','Подумать']].map(([value,symbol,label])=>`<button data-action="mood" data-value="${value}" aria-pressed="${state.mood===value}">${icon(symbol)}${label}</button>`).join('')}</div></div><div class="gnh-filter-group"><h2>${icon('clock')}Сколько времени?</h2><div class="gnh-time-options" role="group" aria-label="Время игры">${[[15,'15 мин'],[30,'30 мин'],[60,'60 мин'],[0,'Без спешки']].map(([value,label])=>`<button data-action="time" data-value="${value}" aria-pressed="${state.minutes===value}">${label}</button>`).join('')}</div></div></fieldset>
        <button data-action="reset-filters" ${disabled}>Сбросить фильтры</button>
      </details>
      <button class="webWheelBack" data-action="view-premium">${icon('diamond')}GameNight Premium</button>
    </section>`;
  }
  function render(focusAction=null) {
    if (state.destroyed) return;
    root.innerHTML=`${options.showHeader!==false?header():''}${state.view==='wheel'?wheel():premium()}${options.showFooter!==false?`<footer class="gnh-footer"><span>GameNight Host <i>✦</i> Собирает людей вместе</span><span>${options.demoMode?'Интерактивный макет · без списания денег':'Без автопродления · оплата через YooKassa'}</span></footer>`:''}<div class="gnh-toast" role="status" hidden></div>`;
    options.onPosterMount?.(root.querySelector('.gnh-reel-slot'));
    if (focusAction) root.querySelector(`[data-action="${focusAction}"]`)?.focus({preventScroll:true});
  }
  function go(view) {
    if (state.spinning) return;
    closeDialog();
    state.view=view;
    render(`view-${view}`);
    options.onViewChange?.(view);
    root.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
  }
  function updateFilter(action, value) {
    if (state.spinning) return;
    state.filtersOpen = Boolean(root.querySelector('.webWheelFilters')?.open);
    if (action==='format') state.format = value;
    if (action==='mood') state.mood=value;
    if (action==='time') state.minutes=Number(value);
    if (action==='players-minus') state.players=Math.max(2,state.players-1);
    if (action==='players-plus') state.players=Math.min(16,state.players+1);
    if (action==='reset-filters') Object.assign(state,{players:6,mood:'any',minutes:0,format:'any'});
    state.pool = [];
    state.result = null;
    state.rotation = 0;
    render();
    let candidate=root.querySelector(`[data-action="${action}"]${value!==undefined?`[data-value="${value}"]`:''}`);
    if (candidate?.disabled) candidate=root.querySelector(`[data-action="${action.endsWith('-plus')?action.replace('plus','minus'):action.replace('minus','plus')}"]`);
    candidate?.focus({preventScroll:true});
  }
  function spin() {
    if (state.spinning || !state.pool.length) return;
    state.filtersOpen = Boolean(root.querySelector('.webWheelFilters')?.open);
    const winner = randomIndex(state.pool.length);
    const selected = state.pool[winner];
    const next = winningRotation(state.rotation, winner, state.pool.length);
    state.spinning = true;
    state.result = null;
    render();

    function finish() {
      if (!state.spinning || state.destroyed) return;
      clearTimeout(state.timer);
      state.rotation = next % 360;
      state.spinning = false;
      state.result = selected;
      render('spin');
      root.querySelector('.gnh-wheel-result-area')?.scrollIntoView({
        behavior: motion.matches ? 'instant' : 'smooth', block: 'nearest'
      });
    }

    if (motion.matches) {
      finish();
      return;
    }
    // Rotate in the drawing's coordinate system. The axle in the SVG is (0, 0).
    const turn = document.createElementNS('http://www.w3.org/2000/svg', 'animateTransform');
    turn.setAttribute('attributeName', 'transform');
    turn.setAttribute('type', 'rotate');
    turn.setAttribute('from', `${state.rotation} 0 0`);
    turn.setAttribute('to', `${next} 0 0`);
    turn.setAttribute('dur', '4.2s');
    turn.setAttribute('begin', 'indefinite');
    turn.setAttribute('fill', 'freeze');
    turn.setAttribute('calcMode', 'spline');
    turn.setAttribute('keyTimes', '0;1');
    turn.setAttribute('keySplines', '.13 .65 .12 1');
    turn.addEventListener('endEvent', finish, { once: true });
    root.querySelector('[data-wheel-rotor]').append(turn);
    turn.beginElement();
    state.timer = setTimeout(finish, 4500);
  }
  function updateCompanyCost(action) {
    const cost = root.querySelector('.gnh-company-cost');
    if (!cost) return;
    cost.outerHTML = companyCostBlock();
    if (action) {
      const group = root.querySelector('.gnh-stepper');
      const target = group.querySelector(`[data-action="${action}"]:enabled`) || group.querySelector('button:enabled');
      target?.focus({preventScroll:true});
    }
  }

  function updatePlanAction(plan) {
    const button = root.querySelector('[data-action="choose-plan"]');
    if (!plan || !button) return;
    button.dataset.plan = String(plan.id);
    button.textContent = (hasPremium() ? 'Продлить Premium' : 'Открыть Premium') + ' · ' + rub(plan.price);
  }

  function selectPlan(id) {
    const plan = plans.find(p => String(p.id) === id);
    if (!plan || state.selectedPlanId === id) return;
    state.selectedPlanId = id;
    for (const choice of root.querySelectorAll('.gnh-plan-choice')) {
      const selected = choice.dataset.plan === id;
      choice.setAttribute('aria-pressed', String(selected));
      choice.closest('.gnh-plan').classList.toggle('gnh-plan-selected', selected);
      choice.querySelector('.nightRadio').innerHTML = selected ? icon('check') : '';
    }
    updatePlanAction(plan);
    updateCompanyCost();
  }
  async function choosePlan(id) {
    const plan=plans.find(p=>String(p.id)===id);
    if (!plan) return;
    state.selectedPlanId = String(plan.id);
    if (options.onCheckout) {
      const button=root.querySelector(`[data-action="choose-plan"][data-plan="${CSS.escape(id)}"]`);
      if (button?.disabled) return;
      if(button) button.disabled=true;
      try { await options.onCheckout(plan,{returnView:state.result?'wheel':'premium',selectedGameId:state.result?.id ?? null}); }
      catch { notify('Не удалось открыть оплату. Попробуйте ещё раз.'); }
      finally { if(button?.isConnected)button.disabled=false; }
      return;
    }
    if (!options.demoMode) { notify('Оплата сейчас недоступна. Попробуйте позже.');return; }
    openDialog(`<span class="gnh-eyebrow">${icon('diamond')} GAME NIGHT PREMIUM</span><h2>Хорошие вечера.<br><span>Всё включено.</span></h2><p class="gnh-dialog-lead">${esc(plan.label)} для ведущего.<br>Вся компания присоединяется бесплатно.</p><div class="gnh-order"><div><b>${esc(plan.label)}</b><span>${plan.days===null?'Единоразовая покупка':`Доступ на ${plan.days} дней`}</span></div><strong>${esc(rub(plan.price))}</strong></div><ul class="gnh-plan-list"><li>${icon('check')}Все Premium-игры и режимы</li><li>${icon('check')}Без автоматического продления</li><li>${icon('check')}Доступ после подтверждения оплаты</li></ul><div class="gnh-payment-trust">${icon('shield')}<span>Оплата через <b>YooKassa</b></span></div><button class="gnh-button gnh-button-primary gnh-checkout-demo" data-action="demo-checkout" data-plan="${esc(plan.id)}">Посмотреть оплату · ${esc(rub(plan.price))}</button><p class="gnh-demo-note">Демонстрация оформления. Деньги не списываются.</p>`,'Выбранный тариф Premium');
  }
  function previewGame(game) {
    if (!game) return;
    openDialog(`<img class="gnh-dialog-game-art" src="${esc(game.image)}" width="1536" height="1024" alt=""><span class="gnh-eyebrow">${game.premium?'GAME NIGHT PREMIUM':'GAME NIGHT'}</span><h2>${esc(game.title)}</h2><p class="gnh-dialog-lead">${esc(game.description)}</p><p class="gnh-muted">${game.players[0]}–${game.players[1]} игроков · ~${game.minutes} мин</p><button class="gnh-button gnh-button-primary" data-action="game-from-dialog" data-game="${esc(game.id)}">${icon(game.premium&&!hasPremium()?'diamond':'play')}${game.premium&&!hasPremium()?'Открыть Premium':'Начать игру'}</button>${options.demoMode?'<p class="gnh-demo-note">Предпросмотр. Игры запускаются в вашем приложении.</p>':''}`,'Игра '+game.title);
  }
  async function startGame(game) {
    if (!game) return;
    if (game.premium&&!hasPremium()) { state.result=game; if (options.onNeedPremium) { options.onNeedPremium(game.id); return; } go('premium'); return; }
    closeDialog();
    if (options.onStartGame) {
      try { await options.onStartGame(game.id); } catch { notify('Не удалось открыть игру. Попробуйте ещё раз.'); }
    } else if(options.demoMode) {
      openDialog(`<span class="gnh-eyebrow">${icon('play')} ВЫБОР ГОТОВ</span><h2>${esc(game.title)}</h2><p class="gnh-dialog-lead">В рабочем приложении эта кнопка открывает выбранную игру.</p><button class="gnh-button gnh-button-primary" data-action="close-dialog">Понятно</button><p class="gnh-demo-note">Здесь показан интерактивный макет.</p>`,'Предпросмотр запуска игры');
    }
  }
  function onClick(event) {
    const button=event.target.closest('[data-action]');
    if (!button||!root.contains(button)||button.disabled) return;
    const {action,value,game,plan}=button.dataset;
    if(action==='close-dialog')return closeDialog();
    if(action==='go-home'){ if (typeof options.onGoHome === 'function') return void options.onGoHome(); return; }
    if(action==='view-premium')return go('premium');
    if(action==='view-wheel')return go('wheel');
    if(action==='scroll-plans')return root.querySelector(`#${uid}-plans`)?.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
    if(action==='cost-plus'||action==='cost-minus') {
      state.players = Math.min(16, Math.max(2, state.players + (action==='cost-plus' ? 1 : -1)));
      return updateCompanyCost(action);
    }
    if(['mood','time','players-minus','players-plus','reset-filters','format','shuffle-pool'].includes(action))return updateFilter(action,value);
    if(action==='spin')return spin();
    if(action==='select-plan')return selectPlan(plan);
    if(action==='choose-plan')return void choosePlan(plan);
    if(action==='preview-game')return previewGame(catalog.find(g=>g.id===game));
    if(action==='start-result')return void startGame(state.result);
    if(action==='game-from-dialog')return void startGame(catalog.find(g=>g.id===game));
    if(action==='demo-checkout'){
      const selected=plans.find(p=>String(p.id)===plan);
      openDialog(`<span class="gnh-success-orb">${icon('shield')}</span><span class="gnh-eyebrow">ПРЕДПРОСМОТР ОПЛАТЫ</span><h2>Выбор сохранён.</h2><p class="gnh-dialog-lead">${esc(selected?.label)} · ${esc(rub(selected?.price ?? 0))}</p><p>На этом шаге приложение передаст выбранный тариф в действующую оплату YooKassa.</p><button class="gnh-button gnh-button-primary" data-action="close-dialog">Вернуться к макету</button><p class="gnh-demo-note">Платёж не создавался. Premium не активирован.</p>`,'Демонстрация перехода к оплате');
    }
  }
  root.addEventListener('click',onClick);
  if (plansFocus) root.classList.add('gnh-experience--plans-focus');
  render();
  if (plansFocus && plans.length) {
    requestAnimationFrame(() => {
      if (state.destroyed || document.querySelector('dialog[open], [aria-modal="true"]')) return;
      const title = root.querySelector('.nightPanel h1');
      if (!title) return;
      if (document.activeElement === document.body || document.activeElement?.closest('nav')) {
        title.focus({preventScroll:true});
        if (matchMedia('(max-width:760px)').matches) title.scrollIntoView({block:'start',behavior:'instant'});
      }
    });
  }
  return {
    showPremium:()=>go('premium'), showWheel:()=>go('wheel'),
    refreshAccess(){
      if (state.view === 'premium') updatePlanAction(plans.find(p => String(p.id) === state.selectedPlanId));
      else if (!state.spinning && state.result) render();
    },
    destroy() {state.destroyed=true;clearTimeout(state.timer);clearTimeout(state.toast);closeDialog();root.removeEventListener('click',onClick);root.replaceChildren();root.classList.remove('gnh-experience','gnh-experience--plans-focus');root.style.removeProperty('--gnh-ambient');}
  };
}
