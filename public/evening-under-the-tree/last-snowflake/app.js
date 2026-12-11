(() => {
  const rules = globalThis.Snowflake;
  const gameTitle = 'Последняя снежинка';
  const roomCode = /^[A-F0-9]{6}$/;
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const portraitNames = {
    fox: 'Лиса', hare: 'Заяц', bear: 'Медведь', wolf: 'Волк', deer: 'Олень', squirrel: 'Белка',
    owl: 'Сова', hedgehog: 'Ёж', cat: 'Кот', lynx: 'Рысь', badger: 'Барсук', raven: 'Ворон',
  };
  const pictogram = kind => `<span class="game-mark mark-${kind}" aria-hidden="true"></span>`;
  const flake = pictogram('ice');
  const bannerFlake = (tone = '') => `<span class="crystal-flake ${tone}" aria-hidden="true"><i></i><i></i><i></i><b></b></span>`;
  const exitButton = '<button class="room-exit" type="button" data-op="leave">Выйти в лобби</button>';
  function portrait(id) {
    const index = Math.max(0, rules.avatars.indexOf(id));
    const x = (index % 4) * 100 / 3;
    const y = Math.floor(index / 4) * 50;
    return `<span class="portrait" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`;
  }

  const tile = (base = '#last-snowflake') => `
    <a class="lsf-feature" href="${escapeHTML(base)}">
      <span><strong>${gameTitle}</strong><span>3–8 игроков · секретные ходы</span></span>
    </a>`;

  function mount(root, {
    platform = 'site',
    route,
    base = '#last-snowflake',
    api = '/api',
    showCatalog = false,
    catalogHref = '/',
    storageKey = 'snowflake-room',
    botUsername = 'GameNightHostBot',
    miniAppName = 'app',
    isPremium = () => false,
    onPremiumRequired = () => {},
    getInitData = () => (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '',
  } = {}) {
    if (!rules) throw new Error('Подключите config.js перед app.js.');
    if (!route) route = platform === 'site' ? 'path' : 'query';
    const endpoint = String(api).replace(/\/$/, '');
    root.classList.add('lsf');
    if (platform === 'telegram') root.classList.add('lsf-telegram');
    root.innerHTML = `
      <div class="forest-setting" aria-hidden="true"><div class="forest-snow"></div></div>
      <div class="lsf-shell">
        <div class="lsf-error" role="alert" hidden></div>
        <div class="lsf-screen"></div>
      </div>`;

    const screen = root.querySelector('.lsf-screen');
    const errorBox = root.querySelector('.lsf-error');
    const readCode = value => roomCode.test(String(value || '').toUpperCase()) ? String(value).toUpperCase() : '';
    const readEveningCode = value => {
      const raw = String(value || '').trim();
      const prefixed = /^(?:nym|lsf)_([A-Fa-f0-9]{6})$/i.exec(raw);
      return readCode(prefixed ? prefixed[1] : raw);
    };
    const roomFromLocation = () => {
      const fromSearch = readCode(new URLSearchParams(location.search).get('room'));
      if (fromSearch) return fromSearch;
      const hash = location.hash || '';
      const q = hash.indexOf('?');
      if (q >= 0) return readCode(new URLSearchParams(hash.slice(q + 1)).get('room'));
      return '';
    };
    const readInvite = () => {
      const fromQuery = roomFromLocation();
      if (platform === 'telegram') {
        if (fromQuery) return fromQuery;
        const start = window.Telegram?.WebApp?.initDataUnsafe?.start_param
          || new URLSearchParams(location.search).get('tgWebAppStartParam')
          || '';
        return readEveningCode(start);
      }
      if (route === 'hash') {
        const prefix = base + '/';
        if (!location.hash.startsWith(prefix)) return fromQuery;
        return readCode(decodeURIComponent(location.hash.slice(prefix.length).split(/[/?#]/)[0])) || fromQuery;
      }
      return fromQuery;
    };
    const writeRoom = code => {
      const url = new URL(location.href);
      if (route === 'hash') {
        history.replaceState(null, '', url.pathname + url.search + base + '/' + code);
        return;
      }
      if (route === 'path') {
        url.searchParams.set('room', code);
        history.replaceState(null, '', url.pathname + '?' + url.searchParams.toString());
        return;
      }
      const hashPath = (url.hash.split('?')[0] || base);
      history.replaceState(null, '', url.pathname + url.search + hashPath + '?room=' + code);
    };
    const clearRoom = () => {
      const url = new URL(location.href);
      if (route === 'hash') {
        history.replaceState(null, '', url.pathname + url.search + base);
        return;
      }
      if (route === 'path') {
        url.searchParams.delete('room');
        const q = url.searchParams.toString();
        history.replaceState(null, '', url.pathname + (q ? '?' + q : ''));
        return;
      }
      const hashPath = (url.hash.split('?')[0] || base);
      history.replaceState(null, '', url.pathname + url.search + hashPath);
    };
    // WEB BrowserRouter: /last-snowflake?room=CODE.
    const shareLink = code => {
      const url = new URL(location.href);
      if (route === 'hash') return url.origin + url.pathname + url.search + base + '/' + code;
      if (route === 'path') return `${url.origin}/last-snowflake?room=${code}`;
      return `${url.origin}${url.pathname}${url.search}#/last-snowflake?room=${code}`;
    };
    const codeFromInput = value => {
      const input = value.trim();
      const direct = readEveningCode(input);
      if (direct) return direct;
      try {
        const url = new URL(input);
        if (!['http:', 'https:'].includes(url.protocol)) return '';
        const hashQ = url.hash.indexOf('?');
        return readCode(url.searchParams.get('room'))
          || readEveningCode(url.searchParams.get('startapp'))
          || readEveningCode(url.searchParams.get('tgWebAppStartParam'))
          || (hashQ >= 0 ? readCode(new URLSearchParams(url.hash.slice(hashQ + 1)).get('room')) : '')
          || (url.hash.startsWith(base + '/')
            ? readCode(decodeURIComponent(url.hash.slice(base.length + 1).split(/[/?#]/)[0]))
            : '');
      } catch {
        return '';
      }
    };
    const onGameRoute = () => route !== 'hash' || location.hash === base || location.hash.startsWith(base + '/');

    let invite = readInvite();
    let credentials;
    try { credentials = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}
    if (platform === 'site') {
      if (!invite || credentials?.code !== invite) credentials = undefined;
    } else if (invite && credentials?.code !== invite) {
      credentials = undefined;
    }
    let state;
    let pending = false;
    let activePoll = false;
    let chosenAvatar = rules.avatars[0];
    let action = '';
    let target = '';
    let gate = invite ? 'join' : 'menu';
    const readCsrfToken = () => {
      try {
        const match = document.cookie.match(/(?:^|; )gnh_csrf=([^;]*)/);
        return match ? decodeURIComponent(match[1]) : '';
      } catch {
        return '';
      }
    };
    const authHeaders = () => {
      const headers = { 'Content-Type': 'application/json' };
      if (platform === 'site') {
        const csrf = readCsrfToken();
        if (csrf) headers['X-CSRF-Token'] = csrf;
      } else {
        const initData = typeof getInitData === 'function' ? String(getInitData() || '').trim() : '';
        if (initData) headers['X-Telegram-Init-Data'] = initData;
      }
      return headers;
    };

    function error(message = '') {
      errorBox.hidden = !message;
      errorBox.textContent = message;
    }
    async function request(op, data = {}) {
      const response = await fetch(endpoint + '/' + op, {
        method: 'POST',
        headers: authHeaders(),
        credentials: platform === 'site' ? 'include' : 'omit',
        body: JSON.stringify({ ...credentials, ...data }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (op === 'create' && response.status === 403) onPremiumRequired();
        throw Object.assign(new Error(result.error), { status: response.status });
      }
      return result;
    }
    function avatars(current) {
      return rules.avatars.map(avatar =>
        `<button class="avatar" type="button" data-avatar="${escapeHTML(avatar)}" aria-label="Выбрать аватар: ${portraitNames[avatar]}" aria-pressed="${avatar === current}" title="${portraitNames[avatar]}">${portrait(avatar)}</button>`
      ).join('');
    }
    function playbook() {
      return `<section class="panel playbook" aria-label="Краткие правила">
        <h2>Как пережить метель</h2>
        <p>У каждого по <b>${rules.startingBalance} снежинок</b>. Только ты знаешь свой запас. На споры, союзы и один тайный ход — ${rules.turnSeconds} секунд. Кто как сыграл, останется секретом.</p>
        <dl class="rule-moves">
          <div class="attack"><dt>${pictogram('attack')}<span>Атака</span></dt><dd>Выбери соперника и попробуй забрать 1–3 снежинки. Потеряешь весь запас — добыча растает.</dd></div>
          <div class="defend"><dt>${pictogram('defend')}<span>Защита</span></dt><dd>Подставь щит. Все атаки на тебя в этом раунде пройдут мимо.</dd></div>
          <div class="save"><dt>${pictogram('save')}<span>Накопление</span></dt><dd>Сбереги хотя бы одну снежинку после атак и получишь ещё одну.</dd></div>
        </dl>
        <p class="win-rule"><strong>Кому достанется последняя?</strong> При нуле ты выбываешь. Останься последним или собери самый большой запас к концу ${rules.maxRounds}-го раунда. При равенстве лидеры делят победу.</p>
      </section>`;
    }
    function entryHero() {
      return `<section class="snow-hero">
        <span class="hero-meta">${rules.minPlayers}–${rules.maxPlayers} игроков <i></i> Тайные ходы</span>
        <h1>Последняя <em>снежинка</em></h1>
        <p>«Обещаю, я в защите». А почему тогда у тебя пропали три снежинки?</p>
      </section>`;
    }
    function entryForm(mode) {
      const joining = mode === 'join';
      const premium = typeof isPremium === 'function' ? isPremium() : false;
      const title = invite ? 'Комната ' + escapeHTML(invite) : joining ? 'Вход по коду' : 'Новая комната';
      const submit = pending ? 'Подключаем…' : joining ? 'Войти в комнату' : (premium ? 'Создать комнату' : 'Создать комнату · Premium');
      return `${entryHero()}
      <div class="lobby-grid"><section class="panel lobby">
        <h2 class="entry-heading">${title}</h2>
        <form class="lsf-entry" data-mode="${mode}">
          <label for="lsf-name">Твоё имя</label>
          <input id="lsf-name" name="name" required maxlength="18" autocomplete="nickname" inputmode="text" enterkeyhint="next">
          <fieldset><legend>Выбери аватар</legend><div class="avatars">${avatars(chosenAvatar)}</div></fieldset>
          ${joining && !invite ? '<label class="code-label">Код или ссылка-приглашение<input name="code" maxlength="2048" autocomplete="off" spellcheck="false" autocapitalize="characters" inputmode="text" enterkeyhint="go" required></label>' : ''}
          ${invite ? `<input type="hidden" name="code" value="${escapeHTML(invite)}">` : ''}
          <button class="primary" type="submit" ${pending ? 'disabled' : ''}>${submit}</button>
        </form>
        ${invite ? '' : '<button type="button" class="room-exit" data-op="gate" data-gate="menu">Назад в меню</button>'}
        ${platform === 'telegram' ? '' : `<a class="catalog-ticket" href="${escapeHTML(catalogHref)}">В каталог</a>`}
      </section>${joining || mode === 'create' ? playbook() : ''}</div>`;
    }
    function entryMenu() {
      const premium = typeof isPremium === 'function' ? isPremium() : false;
      return `${entryHero()}
      <div class="lobby-grid"><section class="panel lobby">
        <h2 class="entry-heading">Лобби</h2>
        <p class="notice">Собери компанию и реши, чья снежинка переживёт метель.</p>
        <div class="lsf-menu-actions">
          <button type="button" class="primary" data-op="gate" data-gate="create">${premium ? 'Создать комнату' : 'Создать комнату · Premium'}</button>
          <button type="button" data-op="gate" data-gate="join">Присоединиться по коду</button>
          <button type="button" data-op="gate" data-gate="rules">Правила игры</button>
        </div>
        ${platform === 'telegram' ? '' : `<a class="catalog-ticket" href="${escapeHTML(catalogHref)}">В каталог</a>`}
      </section></div>`;
    }
    function entryRules() {
      return `${entryHero()}
      <div class="lobby-grid"><section class="panel lobby">
        <h2 class="entry-heading">Правила</h2>
        ${playbook()}
        <button type="button" class="room-exit" data-op="gate" data-gate="menu">Назад в меню</button>
      </section></div>`;
    }
    function entry() {
      if (gate === 'rules') screen.innerHTML = entryRules();
      else if (gate === 'create') screen.innerHTML = entryForm('create');
      else if (gate === 'join' || invite) screen.innerHTML = entryForm('join');
      else screen.innerHTML = entryMenu();
    }
    function roomLobby() {
      const people = state.players.map(player => {
        const parts = [];
        if (player.id === state.me) parts.push('Ты');
        if (player.id === state.hostId || (state.host && player.id === state.me && !state.hostId)) parts.push('Ведущий');
        const label = parts.length ? parts.join(' · ') : '&nbsp;';
        return `<li class="player-slot">${portrait(player.avatar)}<strong>${escapeHTML(player.name)}</strong><small class="slot-role">${label}</small></li>`;
      });
      for (let i = people.length; i < rules.maxPlayers; i++) people.push('<li class="empty-slot" aria-label="Свободное место">+</li>');
      const me = state.players.find(player => player.id === state.me);
      return `<div class="lobby-grid waiting"><section class="panel room-panel">
        <h1>Подготовка к игре</h1>
        <h2>Комната <span class="code">${state.code}</span></h2>
        <div class="room-meta"><span class="pill">Игроки ${state.players.length}/${rules.maxPlayers}</span>
          <button type="button" data-op="copy-code">Скопировать код</button>
          <button type="button" data-op="copy">Скопировать ссылку</button></div>
        <p class="notice">Сообщите друзьям код. Они откроют эту игру и нажмут «Присоединиться по коду».</p>
        <ul class="players">${people.join('')}</ul>
        <fieldset><legend>Твой аватар</legend><div class="avatars">${avatars(me.avatar)}</div></fieldset>
        <div class="reserve"><h2>Стартовый запас</h2><div class="reserve-value"><span class="reserve-flake">${flake}</span><strong>${rules.startingBalance}</strong><span>снежинок</span></div></div>
        <div class="room-controls">${state.host ? `<button class="primary" data-op="start" ${state.players.length < rules.minPlayers ? 'disabled' : ''}>Начать игру</button>` : '<p class="notice">Ведущий запустит игру</p>'}
        ${exitButton}${platform === 'telegram' ? '' : '<button type="button" class="catalog-ticket" data-op="catalog">В каталог</button>'}</div>
        ${state.players.length < rules.minPlayers ? '<p class="notice">Для старта нужно минимум 3 игрока</p>' : ''}
      </section>${playbook()}</div>`;
    }
    function roster(picking = false) {
      return `<ul class="roster">${state.players.map(player => {
        const own = player.id === state.me;
        const selectable = picking && !own && !player.out;
        const identity = `${portrait(player.avatar)}<span class="roster-name">${escapeHTML(player.name)}${own ? '<small>Ты</small>' : ''}</span>`;
        const score = own ? `<strong class="personal-score">${state.balance}${flake}</strong>` : player.out ? '<span class="out-tag">Выбыл</span>' : state.winners?.includes(player.id) ? '<span class="winner-tag">Победа</span>' : '';
        return `<li class="${own ? 'own' : ''} ${player.out ? 'is-out' : ''} ${state.winners?.includes(player.id) ? 'is-winner' : ''} ${selectable ? 'roster-selectable' : ''}">${selectable ? `<button type="button" class="roster-target" data-target="${escapeHTML(player.id)}" aria-label="Выбрать соперника: ${escapeHTML(player.name)}" aria-pressed="${target === player.id}">${identity}<span class="choice-check" aria-hidden="true"></span></button><span class="roster-static">${identity}</span>` : identity + score}</li>`;
      }).join('')}</ul>`;
    }
    function clock() {
      return `<div class="timer"><span class="lsf-time">До конца выбора</span><progress class="lsf-progress" max="${rules.turnSeconds}"></progress></div>`;
    }
    function scoreboard(picking = false, playing = false) {
      return `<section class="panel scoreboard"><div class="scoreboard-heading"><h2>Игроки</h2><span class="pill">${state.players.filter(player => !player.out).length}/${state.players.length}</span></div>${picking ? '<p class="target-instruction">Выбери соперника в списке</p>' : ''}${roster(picking)}<div class="scoreboard-footer">${playing ? `<div class="desktop-clock">${clock()}</div>` : ''}${exitButton}</div></section>`;
    }
    function actionCard(kind, title, copy, tag) {
      return `<button type="button" class="${kind}" data-action="${kind}" aria-pressed="${action === kind}"><span class="move-emblem">${pictogram(kind)}</span><span class="move-copy"><strong>${title}</strong><small>${copy}</small></span><span class="move-tag">${tag}</span><span class="choice-check" aria-hidden="true"></span></button>`;
    }
    function targets() {
      const available = state.players.filter(player => !player.out && player.id !== state.me);
      if (!available.some(player => player.id === target)) target = '';
      return `<fieldset class="target"><legend>Выбери соперника</legend><div class="target-grid" role="group" aria-label="Соперники">${available.map(player => `<button type="button" class="target-card" data-target="${escapeHTML(player.id)}" aria-pressed="${target === player.id}">${portrait(player.avatar)}<strong>${escapeHTML(player.name)}</strong><span class="choice-check" aria-hidden="true"></span></button>`).join('')}</div>${available.length ? '' : '<p class="notice">Нет доступных соперников</p>'}</fieldset>`;
    }
    function eliminated() {
      const me = state.players.find(player => player.id === state.me);
      return `<div class="outcome-banner frost-banner"><span class="outcome-kicker">МЕТЕЛЬ ОКАЗАЛАСЬ СИЛЬНЕЕ</span><div class="outcome-emblem broken-flake" aria-hidden="true">${bannerFlake('icy broken')}</div><h1>Твоя снежинка растаяла</h1><p>Запас иссяк. Но история ещё не закончилась.</p></div><div class="outcome-person">${portrait(me?.avatar)}<div><strong>${escapeHTML(me?.name || 'Ты')}</strong><small>Ты выбыл из игры</small></div><strong class="zero-stock">0 ${flake}</strong></div>`;
    }
    function round() {
      const canPlay = !state.submitted && state.balance > 0;
      return `<div class="match-grid ${canPlay ? 'is-playing' : ''}"><section class="panel round-panel ${state.balance === 0 ? 'eliminated-panel' : ''}">
        <p class="pill">Раунд ${state.round} из ${rules.maxRounds}</p>
        ${state.balance === 0 ? `${eliminated()}<p class="spectator-note">Оставайся зрителем и следи за развязкой.</p>` : `<h1>${canPlay ? 'Выбери действие' : 'Ход принят'}</h1>
        ${canPlay ? `<div class="actions">
          ${actionCard('attack', 'Атака', 'Забери 1–3 снежинки. Если потеряешь весь запас, добыча сгорит.', '1–3')}
          ${actionCard('defend', 'Защита', 'Сохрани свой запас в этом раунде.', 'Щит')}
          ${actionCard('save', 'Накопление', 'Получи +1, если у тебя останутся снежинки после атак.', '+1')}
        </div>
        ${action === 'attack' ? `<div class="mobile-targets">${targets()}</div>` : ''}
        <button class="primary" data-op="move" ${!action || (action === 'attack' && !target) ? 'disabled' : ''}>Подтвердить ход</button>` : '<div class="submitted-card"><span aria-hidden="true">✓</span><p>Дождись завершения раунда</p></div>'}`}
        <div class="round-clock">${clock()}</div>
      </section>${scoreboard(canPlay && action === 'attack', canPlay)}</div>`;
    }
    function results() {
      const final = state.stage === 'finished';
      const winners = state.players.filter(player => state.winners?.includes(player.id));
      const won = winners.some(player => player.id === state.me);
      const title = won ? (winners.length === 1 ? 'Последняя снежинка твоя!' : 'Вы делите победу!') : winners.length ? 'Метель утихла' : 'Все снежинки растаяли';
      const winnerCards = winners.map(player => `<div class="winner-card">${portrait(player.avatar)}<strong>${escapeHTML(player.name)}</strong><small>${player.id === state.me ? 'Ты' : 'Победитель'}</small></div>`).join('');
      return `<div class="match-grid"><section class="panel round-summary ${final ? 'final' : ''} ${won ? 'victory' : ''} ${state.balance === 0 && !final ? 'eliminated-panel' : ''}">
        ${final ? `<div class="outcome-banner ${won ? 'victory-banner' : 'final-banner'}"><span class="outcome-kicker">${won ? 'ПОБЕДА' : 'ИГРА ЗАВЕРШЕНА'} · ${state.round} ИЗ ${rules.maxRounds}</span><div class="outcome-emblem" aria-hidden="true">${bannerFlake(won ? 'golden' : 'soft')}</div><h1>${title}</h1><p>${won ? (winners.length === 1 ? 'Даже самая сильная метель не смогла погасить искру надежды.' : 'Вы выдержали метель и разделили победу!') : winners.length ? (state.balance === 0 ? 'Твоя снежинка растаяла. Посмотри, кто пережил метель.' : 'Последняя снежинка нашла своего победителя.') : 'В этот раз метель не оставила победителей.'}</p></div>${winners.length ? `<div class="winners-block"><h2>${winners.length === 1 ? 'Победитель' : 'Победители'}</h2><div class="winner-grid">${winnerCards}</div></div>` : ''}` : `<p class="pill">Раунд ${state.round} из ${rules.maxRounds}</p>${state.balance === 0 ? eliminated() : '<h1>Результаты раунда</h1>'}`}
        <div class="reserve"><h2>Твой запас</h2><div class="reserve-value"><span class="reserve-flake">${flake}</span><strong>${state.balance}</strong><span>снежинок</span></div>${final ? '' : `<p class="round-change">За раунд ${state.change > 0 ? '+' : ''}${state.change}</p>`}</div>
        ${final ? '' : state.host ? '<button class="primary" data-op="next">Следующий раунд</button>' : '<p class="spectator-note">Ждём ведущего</p>'}
      </section>${scoreboard()}</div>`;
    }
    function bumpScreenEnter(id) {
      if (screen.dataset.screen === id) return;
      screen.dataset.screen = id;
      screen.classList.remove('evening-screen-enter');
      void screen.offsetWidth;
      screen.classList.add('evening-screen-enter');
    }
    function render() {
      if (!onGameRoute()) {
        root.hidden = !showCatalog;
        if (showCatalog) screen.innerHTML = `<h2>Игры</h2>${tile(base)}`;
        return;
      }
      root.hidden = false;
      if (!state) {
        const id = `entry:${gate}`;
        entry();
        bumpScreenEnter(id);
        return;
      }
      const id = state.stage === 'lobby' ? 'lobby' : state.stage === 'round' ? `round:${state.round}` : 'results';
      screen.innerHTML = state.stage === 'lobby' ? roomLobby() : state.stage === 'round' ? round() : results();
      bumpScreenEnter(id);
      updateClock();
    }
    function updateClock() {
      const times = root.querySelectorAll('.lsf-time');
      if (!times.length || !state?.deadline) return;
      const seconds = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
      for (const time of times) time.textContent = 'До конца выбора · 00:' + String(seconds).padStart(2, '0');
      for (const progress of root.querySelectorAll('.lsf-progress')) progress.value = seconds;
    }
    function setState(next) {
      if (JSON.stringify(state) === JSON.stringify(next)) return;
      if (next.round !== state?.round || next.stage !== state?.stage) {
        action = '';
        target = '';
      }
      state = next;
      render();
      syncTelegramBack();
    }
    function leave() {
      credentials = undefined;
      state = undefined;
      invite = '';
      gate = 'menu';
      clearRoom();
      sessionStorage.removeItem(storageKey);
      render();
      syncTelegramBack();
    }
    async function mutate(op, data) {
      if (pending) return;
      pending = true;
      error();
      render();
      try {
        const next = await request(op, data);
        if (op === 'leave') return leave();
        if (next.token) {
          credentials = { token: next.token, code: next.view.code };
          invite = credentials.code;
          writeRoom(credentials.code);
          sessionStorage.setItem(storageKey, JSON.stringify(credentials));
        }
        setState(next.view || next);
      } catch (issue) {
        if (op === 'leave' && issue.status === 404) return leave();
        error(issue.message);
        if (!state) render();
      } finally { pending = false; if (!state) render(); }
    }

    root.addEventListener('submit', event => {
      if (!event.target.classList.contains('lsf-entry')) return;
      event.preventDefault();
      if (pending) return;
      const mode = event.target.dataset.mode || (invite ? 'join' : 'create');
      const data = Object.fromEntries(new FormData(event.target));
      const name = String(data.name || '').trim();
      if (!name) return error('Введи имя.');
      if (mode === 'create') {
        if (typeof isPremium === 'function' && !isPremium()) {
          onPremiumRequired();
          return;
        }
        mutate('create', { name, avatar: chosenAvatar });
        return;
      }
      const input = String(data.code || '').trim();
      const code = invite || codeFromInput(input);
      if (!code) return error('Введи код комнаты или вставь ссылку-приглашение.');
      mutate('join', { name, code, avatar: chosenAvatar });
    });
    root.addEventListener('click', async event => {
      const button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      if (button.dataset.op === 'gate') {
        const next = button.dataset.gate;
        if (next === 'create' && typeof isPremium === 'function' && !isPremium()) {
          onPremiumRequired();
          return;
        }
        gate = next || 'menu';
        error();
        render();
        return;
      }
      if (button.dataset.avatar) {
        chosenAvatar = button.dataset.avatar;
        if (state) {
          const me = state.players.find(player => player.id === state.me);
          await mutate('profile', { name: me.name, avatar: chosenAvatar });
        } else {
          for (const avatar of screen.querySelectorAll('[data-avatar]')) {
            avatar.setAttribute('aria-pressed', String(avatar === button));
          }
        }
      } else if (button.dataset.target) {
        if (state?.stage !== 'round' || state.submitted || state.balance <= 0 || action !== 'attack') return;
        target = button.dataset.target;
        for (const card of screen.querySelectorAll('[data-target]')) card.setAttribute('aria-pressed', String(card.dataset.target === target));
        screen.querySelector('[data-op="move"]').disabled = false;
      } else if (button.dataset.action) {
        action = button.dataset.action;
        render();
        screen.querySelector('[data-action="' + action + '"]')?.focus();
      } else if (button.dataset.op === 'copy-code') {
        try {
          await navigator.clipboard.writeText(state.code);
          button.textContent = 'Код скопирован';
        } catch { error('Код комнаты: ' + state.code); }
      } else if (button.dataset.op === 'copy') {
        const link = shareLink(state.code);
        try {
          if (navigator.share) await navigator.share({ title: gameTitle, text: `Код комнаты ${state.code}`, url: link });
          else {
            await navigator.clipboard.writeText(link);
            button.textContent = 'Ссылка скопирована';
          }
        } catch { error('Ссылка: ' + link); }
      } else if (button.dataset.op === 'catalog') {
        await mutate('leave');
        if (!credentials) location.assign(catalogHref);
      } else if (button.dataset.op === 'leave') {
        await mutate('leave');
      } else if (button.dataset.op) {
        const payload = { action, target };
        if (button.dataset.op === 'move' && state?.round != null) payload.round = state.round;
        await mutate(button.dataset.op, payload);
      }
    });


    async function poll() {
      if (!credentials || pending || activePoll || !onGameRoute()) return;
      activePoll = true;
      const session = credentials;
      const previous = state;
      try {
        const result = await request('state');
        if (!pending && session === credentials && previous === state) setState(result);
      } catch (issue) {
        if (issue.status === 404 && session === credentials) {
          leave();
          error('Комната закрыта. Войди в новую или создай свою.');
        }
      } finally { activePoll = false; }
    }
    function syncTelegramBack() {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (platform !== 'telegram' || !tg) return;
      try {
        if (state) tg.BackButton.show();
        else tg.BackButton.hide();
      } catch {
        // BackButton is only available inside Telegram.
      }
    }
    function bindTelegram() {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) return () => {};
      const onBack = () => { if (state) mutate('leave'); else if (typeof tg.close === 'function') tg.close(); };
      const applyInsets = () => {
        // Nested EveningGameHost already owns Telegram/iOS safe-area padding.
        if (root.closest && root.closest('.evening-host')) {
          document.documentElement.style.setProperty('--lsf-safe-top', '0px');
          document.documentElement.style.setProperty('--lsf-safe-bottom', '0px');
          return;
        }
        const inset = tg.contentSafeAreaInset || tg.safeAreaInset || {};
        document.documentElement.style.setProperty('--lsf-safe-top', (Number(inset.top) || 0) + 'px');
        document.documentElement.style.setProperty('--lsf-safe-bottom', (Number(inset.bottom) || 0) + 'px');
      };
      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor('#12342f');
        tg.setBackgroundColor('#12342f');
        if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
        applyInsets();
        if (typeof tg.onEvent === 'function') {
          tg.onEvent('safeAreaChanged', applyInsets);
          tg.onEvent('contentSafeAreaChanged', applyInsets);
        }
        tg.BackButton.onClick(onBack);
      } catch {
        // Outside Telegram the mini app still renders as a full-screen page.
      }
      return () => {
        try {
          if (typeof tg.BackButton.offClick === 'function') tg.BackButton.offClick(onBack);
          tg.BackButton.hide();
        } catch {
          // Ignore a missing WebApp when the page is closed.
        }
      };
    }
    const onHashChange = () => {
      const next = readInvite();
      if (next !== invite) {
        invite = next;
        if (!credentials || credentials.code !== invite) {
          credentials = undefined;
          sessionStorage.removeItem(storageKey);
          state = undefined;
          action = '';
          target = '';
        }
      }
      render();
      syncTelegramBack();
    };

    const releaseTelegram = platform === 'telegram' ? bindTelegram() : () => {};
    if (route === 'hash') window.addEventListener('hashchange', onHashChange);
    // EveningGameHost «Назад»: step inside the game before leaving to the collection.
    window.__GNH_EVENING_HOST_BACK__ = () => {
      if (state) { void mutate('leave'); return true; }
      if (gate && gate !== 'menu') { gate = 'menu'; render(); return true; }
      return false;
    };
    render();
    syncTelegramBack();
    poll();
    const pollTimer = setInterval(poll, 750);
    const clockTimer = setInterval(updateClock, 200);
    return () => {
      clearInterval(pollTimer);
      clearInterval(clockTimer);
      if (route === 'hash') window.removeEventListener('hashchange', onHashChange);
      releaseTelegram();
      if (window.__GNH_EVENING_HOST_BACK__) delete window.__GNH_EVENING_HOST_BACK__;
      root.replaceChildren();
      root.hidden = false;
      root.classList.remove('lsf', 'lsf-telegram');
    };
  }

  window.LastSnowflake = { mount, tile };
})();
