(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const faces = ['Рысь','Лис-диджей','Енот в берете','Лягушка в очках','Сова-детектив','Голубь-панк','Крокодил','Кот в очках'];
  const colors = ['#c9acff','#ffa1b8','#fcb175','#a8dcca','#b8c5ff','#f4d988'];
  const roomCode = /^\d{6}$/;
  const tile = (base = '#v-teme') => `<a class="vteme-feature" href="${esc(base)}"><span><strong>Ты вообще в теме?</strong><span>3–8 игроков · найди самозванца</span></span></a>`;

  function mount(root, {
    platform = 'site',
    route,
    base = '#v-teme',
    api = '/api/games/v-teme',
    assets,
    showCatalog = false,
    catalogHref = '/games',
    storageKey = 'gnh-v-teme',
    botUsername = 'GameNightHostBot',
    miniAppName = 'app',
    isPremium = () => false,
    onPremiumRequired = () => {},
    getInitData = () => (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '',
  } = {}) {
    if (!route) route = platform === 'site' ? 'path' : 'query';
    const endpoint = String(api).replace(/\/$/, '');
    const owner = document.querySelector('script[data-vteme]');
    const assetBase = String(assets || (owner?.src ? new URL('assets/', owner.src).href : new URL('assets/', location.href).href)).replace(/\/?$/, '/');
    const asset = name => assetBase + name;
    if (platform === 'telegram') {
      try { window.Telegram?.WebApp?.ready(); } catch { /* Outside Telegram the page still opens. */ }
    }

    root.classList.add('vteme');
    if (platform === 'telegram') root.classList.add('vteme-telegram');
    root.innerHTML = '<div class="vteme-screen"></div><p class="vteme-toast" role="status"></p><dialog class="vteme-modal"><article class="vteme-dialog"></article><button class="pill" type="button" data-close-dialog>Закрыть</button></dialog>';
    const app = root.querySelector('.vteme-screen');
    const toastEl = root.querySelector('.vteme-toast');
    const modal = root.querySelector('.vteme-modal');
    const dialogBody = root.querySelector('.vteme-dialog');
    const $ = q => root.querySelector(q);

    const readCode = value => roomCode.test(String(value || '')) ? String(value) : '';
    /** GNH Mini App deep link: startapp=vt_123456 (prefixed so it does not collide with other games). */
    const readStartCode = value => {
      const raw = String(value || '').trim();
      const prefixed = /^vt_(\d{6})$/i.exec(raw);
      if (prefixed) return prefixed[1];
      return readCode(raw);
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
        return readStartCode(start);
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
    const shareLink = () => {
      const url = new URL(location.href);
      if (route === 'hash') return url.origin + url.pathname + url.search + base + '/' + state.code;
      if (route === 'path') return url.origin + '/v-teme?room=' + state.code;
      if (platform === 'telegram') {
        const bot = String(botUsername || 'GameNightHostBot').replace(/^@/, '');
        const appName = String(miniAppName || 'app').replace(/^\//, '');
        return 'https://t.me/' + bot + '/' + appName + '?startapp=vt_' + state.code;
      }
      const hashPath = (url.hash.split('?')[0] || base);
      return url.origin + url.pathname + url.search + hashPath + '?room=' + state.code;
    };
    const onGameRoute = () => route !== 'hash' || location.hash === base || location.hash.startsWith(base + '/');
    const loadSession = () => {
      try { return JSON.parse(sessionStorage.getItem(storageKey) || 'null'); } catch { return null; }
    };

    let invite = readInvite();
    let session = null;
    let state, avatar = 0, mode = invite ? 'join' : 'create';
    let lastView = '', seenRole = '', press = 0, held = false, busy = false, polling = false, timer;
    let picked = null, voteKey = '', draftName = '', browsing = null;

    function syncSession() {
      const stored = loadSession();
      if (platform === 'site') session = invite && stored?.code === invite ? stored : null;
      else if (invite && stored?.code !== invite) session = null;
      else session = stored;
      if (!session) state = null;
    }
    syncSession();

    function toast(msg) { toastEl.textContent = msg; clearTimeout(timer); timer = setTimeout(() => { toastEl.textContent = ''; }, 4000); }
    function dialog(html) { dialogBody.innerHTML = html; if (!modal.open) modal.showModal(); }
    root.querySelector('[data-close-dialog]').onclick = () => modal.close();
    const showRules = () => dialog('<h2>Как играть</h2><ol><li>От 3 до 8 человек заходят со своих телефонов. Хозяин выбирает тему на 10 раундов. В каждом новое слово.</li><li>Удерживай карту. Все, кроме одного, узнают слово. Самозванец видит только тему.</li><li>По очереди скажите вслух по одной ассоциации. Само слово и однокоренные под запретом.</li><li>Обсудите подозрения и тайно проголосуйте. При ничьей голосуйте снова между лидерами. Вторая ничья — победа самозванца.</li><li>Если самозванца нашли, он может один раз назвать слово вслух. Судья подтверждает ответ.</li></ol>');
    function clearSession() {
      hideRole();
      session = null; state = null; browsing = null; lastView = ''; seenRole = '';
      sessionStorage.removeItem(storageKey);
      invite = ''; mode = 'create';
      clearRoom();
      render();
    }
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
    async function request(path, data = {}, auth = session) {
      const res = await fetch(endpoint + '/' + path, {
        method: 'POST',
        headers: authHeaders(),
        credentials: platform === 'site' ? 'include' : 'omit',
        body: JSON.stringify({...data, code: data.code ?? auth?.code, token: data.token ?? auth?.token}),
      });
      const val = await res.json();
      if (!res.ok) {
        if (path === 'create' && res.status === 403 && typeof onPremiumRequired === 'function') onPremiumRequired();
        if (res.status === 401 && auth === session) clearSession();
        throw Error(val.error);
      }
      return val;
    }
    function apply(s) {
      if (!session || session.code !== s.code || (state && state.version >= s.version)) return;
      state = s;
      if (onGameRoute()) draw();
      syncTelegramBack();
    }
    async function poll() {
      if (!session || polling || !onGameRoute()) return;
      polling = true;
      try { const s = await request('state'); apply(s); }
      catch (e) { toast(e.message); }
      finally { polling = false; }
    }
    async function act(type, data = {}) {
      if (busy || !state) return;
      busy = true;
      try {
        const response = await request('action', {type, round: state.round, phase: state.phase, ...data});
        if (response.left) clearSession();
        else apply(response);
      } catch (e) { toast(e.message); await poll(); }
      finally { busy = false; }
    }
    const showExit = () => dialog('<h2>Выйти из комнаты?</h2><p>Если раунд идёт, оставшиеся игроки вернутся в лобби.</p><button class="pill hot" id="leave">В лобби</button>');
    dialogBody.onclick = e => {
      if (e.target.id === 'roomRules') { modal.close(); showRules(); }
      if (e.target.id === 'roomLeave') { modal.close(); showExit(); }
      if (e.target.id === 'leave') { modal.close(); act('leave'); }
    };
    function photo(cat, topic = 'cover') { return asset('wide-' + cat + '-' + topic + '.webp'); }
    function poster() { return '<aside class="poster"><img src="' + asset('hero.webp') + '?v=banner-grad-1" alt="Две карты переглядываются"><div class="posterCopy"><span class="overline">Для компании · 3–8 игроков</span><h1>Ты<br>вообще<br><em>в теме?</em></h1></div></aside>'; }
    function quickRules() { return '<aside class="rulesNote"><div><h3>Как играть</h3><button data-action="rules" class="textLink">Все правила ↗</button></div><p>Подсмотри карту, дай ассоциацию вслух и проголосуй. Самозванец знает только тему. Если его нашли, у него есть одна попытка угадать слово.</p></aside>'; }
    function roomTools() { return '<div class="roomNav"><button class="roomTools" data-action="leaveLobby">← В лобби</button><button class="roomTools" data-action="tools" aria-label="Меню комнаты">Комната ⋯</button></div>'; }
    function picture(cat, key = 'cover') { return '<picture><img src="' + photo(cat, key) + '" alt=""></picture>'; }
    function face(i) { return '<img class="portrait" src="' + asset('avatar-' + i + '.webp') + '" alt="">'; }
    function entry() {
      const createLocked = !(typeof isPremium === 'function' && isPremium())
      const createLabel = createLocked ? 'Создать комнату · Premium' : 'Создать комнату'
      app.innerHTML = '<div class="split">' + poster() + '<section class="pane"><div class="tabs"><button data-mode="create" class="' + (mode === 'create' ? 'on' : '') + '">Создать</button><button data-mode="join" class="' + (mode === 'join' ? 'on' : '') + '">Войти по коду</button></div><h2>' + (mode === 'create' ? 'Собирай своих.' : 'Заходи в комнату.') + '</h2><form id="entry"><label>Твоё имя<input id="name" maxlength="20" required autocomplete="off"></label>' + (mode === 'join' ? '<label>Код комнаты<input id="code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="6 цифр"></label>' : '') + '<label>Твой аватар</label><div class="avatars">' + faces.map((n, i) => '<button type="button" class="av" aria-label="' + n + '" aria-pressed="' + (i === avatar) + '" data-av="' + i + '">' + face(i) + '</button>').join('') + '</div><button class="pill hot full">' + (mode === 'create' ? createLabel : 'Войти в комнату') + ' <span>↗</span></button></form>' + quickRules() + '</section></div>';
      $('#name').value = draftName;
      if ($('#code')) $('#code').value = invite;
      $('#entry').onsubmit = async e => {
        e.preventDefault();
        if (busy) return;
        if (mode === 'create' && !(typeof isPremium === 'function' && isPremium())) {
          if (typeof onPremiumRequired === 'function') onPremiumRequired();
          return;
        }
        busy = true;
        try {
          const name = $('#name').value.trim(), code = $('#code')?.value;
          const r = await request(mode, {name, avatar, code}, null);
          session = {code: r.state.code, token: r.token};
          sessionStorage.setItem(storageKey, JSON.stringify(session));
          draftName = ''; invite = session.code;
          writeRoom(session.code);
          apply(r.state);
        } catch (err) { toast(err.message); }
        finally { busy = false; }
      };
    }
    function user(id) { return state.players.find(x => x.id === id) || {}; }
    const btn = (action, label, disabled = false) => '<button class="pill hot full" data-action="' + action + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button>';
    function players() { return '<div class="roster">' + state.players.map(p => '<div class="person">' + face(p.avatar) + '<span>' + esc(p.name) + '</span>' + (p.id === state.me ? '<small>ты</small>' : '') + '</div>').join('') + '</div>'; }
    function categories(s) {
      return '<div class="categories">' + s.menu.map((c, i) => `<button class="photoTile" data-cat="${i}" style="--ink:${colors[i]}">${picture(i)}<span>${esc(c.name)}</span></button>`).join('') + '</div>';
    }
    function topics(s, cat) {
      return '<div class="topics">' + s.menu[cat].topics.map((name, i) => `<button class="topicTile" data-topic="${i}" aria-pressed="${s.cat === cat && s.topic === i}">${picture(cat, i)}<strong>${esc(name)}</strong><b aria-hidden="true">${s.cat === cat && s.topic === i ? '✓' : '↗'}</b></button>`).join('') + '</div>';
    }
    function lobby() {
      const s = state, h = s.me === s.host, c = s.menu[s.cat], select = h && !s.series;
      const topicTitle = esc(c.topics[s.topic]);
      const preview = '<span class="overline">' + esc(c.name) + '</span><h2>' + topicTitle + '</h2><div class="featurePhoto">' + picture(s.cat, s.topic) + '</div>';
      const gallery = select ? (browsing === null ? '<h2>Выбери категорию</h2>' + categories(s) : '<button class="quiet" data-action="back">← Категории</button><h2>' + esc(s.menu[browsing].name) + '</h2>' + topics(s, browsing)) : preview;
      const selection = select ? '<section class="selection">' + picture(s.cat, s.topic) + '<div><span class="overline">Тема серии</span><h3>' + topicTitle + '</h3></div></section>' : '';
      const start = h ? btn('start', s.series ? 'Продолжить тему →' : 'Играть 10 раундов →', s.players.length < 3) : '<p class="waitHost">Серию начнёт ' + esc(user(s.host).name) + '.</p>';
      return '<div class="lobbyGrid ' + (select ? 'pickerView' : 'guestView') + '"><section class="gallery">' + gallery + '</section><section class="pane roomPanel"><div class="roomLine"><span class="overline">Код комнаты</span>' + roomTools() + '</div><div class="inviteLine"><div class="roomcode">' + s.code + '</div><button class="quiet" data-action="copy">Пригласить ↗</button></div><h3>Игроки <small>' + s.players.length + ' / 8</small></h3>' + players() + selection + (s.notice ? '<p>' + esc(s.notice) + '</p>' : '') + start + (s.players.length < 3 ? '<p class="hint">Для старта нужны хотя бы три игрока.</p>' : '') + quickRules() + '</section></div>';
    }
    function cardStage(s) {
      const ready = s.ready.includes(s.me), seen = seenRole === s.code + '-' + s.round;
      return '<h1>Твоя <em>карточка.</em></h1><p class="sub">Посмотри так, чтобы никто не подсмотрел.</p><button class="secret" id="hold" ' + (ready ? 'disabled' : '') + '><span class="eyes">◕ ◕</span><strong>' + (ready ? 'Карточка закрыта' : 'Удерживай карту') + '</strong></button><p class="hint">Отпусти, чтобы скрыть · Готовы ' + s.ready.length + ' из ' + s.players.length + '</p>' + btn('ready', ready ? 'Ждём остальных' : 'Я запомнил', ready || !seen);
    }
    function roundBody(s) {
      const h = s.me === s.host;
      if (s.phase === 'role') return cardStage(s);
      if (s.phase === 'turn') { const p = user(s.speaker); return '<h1>Одна <em>ассоциация.</em></h1><div class="spot">' + face(p.avatar) + '<h2>' + esc(p.name) + '</h2><p>' + (p.id === s.me ? 'Твой ход. Скажи одно слово вслух.' : 'Сейчас говорит этот игрок.') + '</p></div><p class="hint">Ход ' + (s.turn + 1) + ' из ' + s.players.length + '</p>' + (p.id === s.me ? btn('next', 'Передать ход →') : ''); }
      if (s.phase === 'discuss') return '<h1>Кто <em>блефует?</em></h1><p class="sub">Обсудите вслух, чья ассоциация показалась странной. Дайте каждому объясниться.</p>' + players() + (h ? btn('openVote', 'Перейти к голосованию') : '<p>Голосование откроет ' + esc(user(s.host).name) + '.</p>');
      if (s.phase === 'vote') {
        const key = [s.code, s.round, s.revote].join('-');
        if (voteKey !== key) { picked = null; voteKey = key; }
        const cards = s.candidates.map(id => {
          const p = user(id);
          return '<button data-vote="' + id + '" aria-pressed="' + (picked === id) + '" ' + (id === s.me || s.voted ? 'disabled' : '') + '>' + face(p.avatar) + esc(p.name) + (id === s.me ? ' · ты' : '') + '</button>';
        }).join('');
        return '<h1>' + (s.revote ? 'Переголосование' : 'Кто не в теме?') + '</h1><p class="sub">' + (s.revote ? 'У лидеров поровну голосов. Выберите одного из них. Вторая ничья приносит победу самозванцу.' : 'Выбери одного подозреваемого и подтверди голос. Обвинение получит тот, у кого больше всего голосов.') + '</p><div class="votes">' + cards + '</div>' + (s.voted ? '<p class="receipt">✓ Твой голос принят</p>' : btn('confirmVote', picked ? 'Подтвердить голос за «' + esc(user(picked).name) + '»' : 'Подтвердить голос', !picked)) + '<p class="hint">Проголосовали ' + s.votes + ' из ' + s.players.length + '</p>';
      }
      if (s.phase === 'guess') return '<h1>Последний <em>шанс.</em></h1><div class="spot">' + face(user(s.accused).avatar) + '<h2>' + esc(user(s.accused).name) + '</h2><p>Самозванец раскрыт. Одна попытка назвать секретное слово вслух.</p></div>' + (s.me === s.judge ? '<h3>Ответ прозвучал?</h3><div class="twobtn">' + btn('correct', 'Угадал') + btn('wrong', 'Промах') + '</div>' : '<p class="hint">Ответ подтвердит ' + esc(user(s.judge).name) + '.</p>');
      const {spy, word, reason} = s.result, p = user(spy);
      const explanations = {caught:'Компания победила: самозванца нашли, а его догадка оказалась неверной.', guessed:'Самозванец победил: его раскрыли, но он угадал секретное слово.', escaped:'Самозванец победил: больше всего голосов получил другой игрок.', tie:'Самозванец победил: после повторного голосования снова ничья.'};
      const tally = s.tally.slice().sort((a, b) => b.count - a.count).map(x => '<span>' + esc(user(x.id).name) + ' <b>' + x.count + '</b></span>').join('');
      const outcome = '<p>' + explanations[reason] + '</p><div class="counts" aria-label="Число голосов">' + tally + '</div>';
      const totals = s.stats ? '<section class="totals"><h2>Итоги серии</h2><p>Победы учитывают обе роли. Точный голос — выбор самозванца в решающем голосовании.</p>' + s.stats.map(x => '<article>' + face(x.avatar) + '<div><h3>' + esc(x.name) + '</h3><strong>Победы: ' + x.wins + ' из ' + x.rounds + '</strong><p>Самозванец: ' + x.spy + ' раз · побед в роли: ' + x.spyWins + '<br>Точных голосов: ' + x.hits + ' из ' + (x.rounds - x.spy) + '</p></div></article>').join('') + '</section>' : '';
      return '<div class="verdict">' + (s.completed === 10 ? '<h2 class="finished">Тема пройдена!</h2>' : '') + '<span class="overline">' + (s.accused ? 'Вы выбрали · ' + esc(user(s.accused).name) : 'Голоса разделились') + '</span><h1>' + (reason === 'caught' ? 'Вы его <em>вычислили!</em>' : reason === 'guessed' ? 'Слово <em>угадано!</em>' : 'Вас <em>провели!</em>') + '</h1><div class="reveal">' + face(p.avatar) + '<div><span class="overline">Самозванец</span><h2>' + esc(p.name) + '</h2></div></div><p>Секретное слово <strong>«' + esc(word) + '»</strong></p>' + outcome + totals + (h ? btn('again', s.completed === 10 ? 'К выбору новой темы ↗' : 'Следующий раунд →') : '<p class="hint">Игра продолжится, когда ' + esc(user(s.host).name) + ' нажмёт кнопку.</p>') + '</div>';
    }
    function draw() {
      const s = state;
      if (!s || !onGameRoute()) return;
      if (s.phase !== 'lobby') browsing = null;
      const view = [s.phase, s.round, s.revote].join('-');
      if (held && s.phase === 'role') { const hint = $('.hint'); if (hint) hint.textContent = 'Отпусти, чтобы скрыть · Готовы ' + s.ready.length + ' из ' + s.players.length; return; }
      hideRole();
      app.innerHTML = s.phase === 'lobby' ? lobby() : '<section class="stage"><div class="stagehead"><b>Раунд ' + s.step + ' из 10</b><span>' + esc(s.menu[s.cat].topics[s.topic]) + '</span>' + roomTools() + '</div>' + roundBody(s) + '</section>';
      if (view !== lastView) { app.firstElementChild.classList.add('arrive'); lastView = view; }
      const card = $('#hold');
      if (card) {
        card.onpointerdown = e => { if (e.button !== 0) return; e.preventDefault(); card.setPointerCapture(e.pointerId); showRole(card); };
        card.onpointerup = card.onpointercancel = card.onlostpointercapture = hideRole;
        card.oncontextmenu = e => e.preventDefault();
        card.onkeydown = e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) showRole(card); } };
        card.onkeyup = e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); hideRole(); } };
        card.onblur = hideRole;
      }
      syncTelegramBack();
    }
    async function showRole(card) {
      if (held || card.disabled) return;
      held = true;
      const ticket = ++press;
      try {
        const r = await request('role', {round: state.round});
        if (!held || ticket !== press || !card.isConnected) return;
        card.classList.add('open');
        card.querySelector('.eyes').textContent = r.spy ? 'Твоя роль' : 'Секретное слово';
        card.querySelector('strong').textContent = r.label;
        seenRole = state.code + '-' + state.round;
      } catch (e) { hideRole(); toast(e.message); }
    }
    function hideRole() {
      held = false; press++;
      const card = $('#hold');
      if (card?.classList.contains('open')) {
        card.classList.remove('open');
        card.querySelector('.eyes').textContent = '◕ ◕';
        card.querySelector('strong').textContent = 'Удерживай карту';
        const ready = $('[data-action="ready"]');
        if (ready) ready.disabled = false;
      }
    }
    function render() {
      syncTelegramBack();
      if (!onGameRoute()) {
        root.hidden = !showCatalog;
        if (showCatalog) app.innerHTML = '<section class="pane"><h2>Игры</h2>' + tile(base) + '<p><a class="textLink" href="' + esc(catalogHref) + '">В каталог</a></p></section>';
        return;
      }
      root.hidden = false;
      if (!session) { state = null; entry(); return; }
      if (!state) { app.textContent = 'Открываем комнату…'; poll(); return; }
      draw();
    }
    function onHashChange() {
      const next = readInvite();
      if (next === invite) { render(); return; }
      invite = next;
      mode = invite ? 'join' : mode;
      const previous = session?.code;
      syncSession();
      if (session?.code !== previous) { state = null; lastView = ''; browsing = null; }
      render();
    }
    function goCatalog() {
      const href = String(catalogHref || '/games');
      if (href.startsWith('#')) {
        location.hash = href;
        return;
      }
      // Mini App HashRouter: /games → #/games
      if (platform === 'telegram' || route === 'query' || route === 'hash') {
        location.hash = href.startsWith('/') ? '#' + href : '#/' + href.replace(/^\//, '');
        return;
      }
      location.assign(href);
    }
    function stepBackInGame() {
      if (state?.phase === 'lobby' && browsing !== null) {
        browsing = null;
        draw();
        return true;
      }
      if (state) {
        act('leave');
        return true;
      }
      return false;
    }
    function syncTelegramBack() {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (platform !== 'telegram' || !tg?.BackButton) return;
      try {
        // Always show while the game is mounted: entry → catalog/close, room → leave.
        tg.BackButton.show();
      } catch { /* BackButton exists only inside Telegram. */ }
    }
    function bindTelegram() {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) return () => {};
      const onBack = () => {
        if (stepBackInGame()) return;
        goCatalog();
      };
      const applyInsets = () => {
        // EveningGameHost already owns Telegram/iOS safe-area — avoid double padding.
        if (root.closest && root.closest('.evening-host')) {
          document.documentElement.style.setProperty('--vteme-safe-top', '0px');
          document.documentElement.style.setProperty('--vteme-safe-bottom', '0px');
          return;
        }
        const inset = tg.contentSafeAreaInset || tg.safeAreaInset || {};
        document.documentElement.style.setProperty('--vteme-safe-top', (Number(inset.top) || 0) + 'px');
        document.documentElement.style.setProperty('--vteme-safe-bottom', (Number(inset.bottom) || 0) + 'px');
      };
      const onViewport = () => {
        applyInsets();
        try {
          if (typeof tg.expand === 'function') tg.expand();
        } catch { /* ignore */ }
      };
      try {
        tg.ready();
        tg.expand();
        if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#662fbb');
        if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#eae0ff');
        if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
        applyInsets();
        if (typeof tg.onEvent === 'function') {
          tg.onEvent('safeAreaChanged', applyInsets);
          tg.onEvent('contentSafeAreaChanged', applyInsets);
          tg.onEvent('viewportChanged', onViewport);
        }
        tg.BackButton.onClick(onBack);
      } catch { /* Outside Telegram the mini app still renders as a page. */ }
      return () => {
        try {
          if (typeof tg.offEvent === 'function') {
            tg.offEvent('safeAreaChanged', applyInsets);
            tg.offEvent('contentSafeAreaChanged', applyInsets);
            tg.offEvent('viewportChanged', onViewport);
          }
          if (typeof tg.BackButton.offClick === 'function') tg.BackButton.offClick(onBack);
          tg.BackButton.hide();
        } catch { /* Ignore a missing WebApp when the page is closed. */ }
      };
    }
    const onBlur = () => hideRole();
    const onVisibility = () => { if (document.hidden) hideRole(); else poll(); };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    app.onclick = async e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.mode) { draftName = $('#name').value; mode = b.dataset.mode; entry(); return; }
      if (b.dataset.av != null) { avatar = +b.dataset.av; root.querySelectorAll('.av').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
      if (b.dataset.cat != null) { browsing = +b.dataset.cat; draw(); return; }
      if (b.dataset.topic != null) { await act('choose', {cat: browsing, topic: +b.dataset.topic}); root.querySelector('.selection')?.scrollIntoView({block:'nearest'}); return; }
      if (b.dataset.action === 'back') { browsing = null; draw(); return; }
      if (b.dataset.vote) { picked = b.dataset.vote; draw(); $('[data-action="confirmVote"]')?.focus(); return; }
      if (b.dataset.action === 'confirmVote' && picked) return act('vote', {target: picked, revote: state.revote});
      if (b.dataset.action === 'rules') return showRules();
      if (b.dataset.action === 'leaveLobby') return showExit();
      if (b.dataset.action === 'tools') return dialog('<h2>Комната ' + state.code + '</h2><div class="menuOptions"><button id="roomRules">Как играть ↗</button><button id="roomLeave">Вернуться в лобби →</button></div>');
      const a = b.dataset.action;
      if (!a) return;
      if (a === 'copy') {
        const link = shareLink();
        try { await navigator.clipboard.writeText(link); toast('Ссылка скопирована'); }
        catch { dialog('<h2>Пригласить друзей</h2><label>Ссылка на комнату<input readonly id="link"></label>'); $('#link').value = link; $('#link').select(); }
        return;
      }
      if (a === 'correct' || a === 'wrong') return act('judge', {correct: a === 'correct'});
      act(a);
    };

    const releaseTelegram = platform === 'telegram' ? bindTelegram() : () => {};
    if (route === 'hash' || route === 'query') window.addEventListener('hashchange', onHashChange);
    if (route === 'path') window.addEventListener('popstate', onHashChange);
    // GNH shell «Назад»: step inside the game before leaving to the catalog.
    window.__GNH_EVENING_HOST_BACK__ = () => stepBackInGame();
    render();
    const pollTimer = setInterval(poll, 750);
    return () => {
      clearInterval(pollTimer);
      clearTimeout(timer);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      if (route === 'hash' || route === 'query') window.removeEventListener('hashchange', onHashChange);
      if (route === 'path') window.removeEventListener('popstate', onHashChange);
      releaseTelegram();
      if (window.__GNH_EVENING_HOST_BACK__) delete window.__GNH_EVENING_HOST_BACK__;
      if (modal.open) modal.close();
      root.replaceChildren();
      root.hidden = false;
      root.classList.remove('vteme', 'vteme-telegram');
    };
  }

  window.VTeme = { mount, tile };
})();
