(() => {
  const gameTitle = 'Кто украл Новый год?'
  const tile = (base = '#new-year-mystery') => `
    <a class="nym-feature nym-frost" href="${base}">
      <span><strong>${gameTitle}</strong><span>2–6 игроков · 25–30 минут</span></span>
    </a>`

  function mount(root, {
    platform = 'site',
    route,
    base = '#new-year-mystery',
    api = '/api',
    showCatalog = false,
    catalogHref = '/',
    storageKey = 'gnh-mystery',
    botUsername = 'GameNightHostBot',
    miniAppName = 'app',
    isPremium = () => false,
    onPremiumRequired = () => {},
    getInitData = () => (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '',
  } = {}) {
    if (!route) route = platform === 'site' ? 'path' : 'query'
    root.classList.add('nym')
    if (platform === 'telegram') root.classList.add('nym-telegram')
    root.innerHTML = `
      <div class="nym-shell">
        <div class="nym-app"></div>
      </div>
      <dialog class="nym-detail" aria-labelledby="nym-detail-title"><div class="nym-detail-body"></div><form method="dialog"><button class="button">Закрыть</button></form></dialog>
      <div class="nym-notice" role="status"></div>`

    const app = root.querySelector('.nym-app')
    const detail = root.querySelector('.nym-detail')
    const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
    const readCode = value => /^[A-Fa-f0-9]{6}$/.test(value ?? '') ? value.toUpperCase() : ''
    const readEveningCode = value => {
      const raw = String(value ?? '').trim()
      const prefixed = /^(?:nym|lsf)_([A-Fa-f0-9]{6})$/i.exec(raw)
      return readCode(prefixed ? prefixed[1] : raw)
    }
    const roomFromLocation = () => {
      const fromSearch = readCode(new URLSearchParams(location.search).get('room'))
      if (fromSearch) return fromSearch
      const hash = location.hash || ''
      const q = hash.indexOf('?')
      if (q >= 0) return readCode(new URLSearchParams(hash.slice(q + 1)).get('room'))
      return ''
    }
    let ignoreTelegramStart = false
    const readInvite = () => {
      const fromQuery = roomFromLocation()
      if (platform === 'telegram') {
        if (fromQuery) return fromQuery
        if (ignoreTelegramStart) return ''
        const start = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe
          ? window.Telegram.WebApp.initDataUnsafe.start_param
          : ''
        return readEveningCode(start)
      }
      if (route === 'hash') {
        const prefix = base + '/'
        if (!location.hash.startsWith(prefix)) return fromQuery
        return readCode(decodeURIComponent(location.hash.slice(prefix.length).split(/[/?#]/)[0])) || fromQuery
      }
      return fromQuery
    }
    const writeRoom = code => {
      const url = new URL(location.href)
      if (route === 'hash') {
        history.replaceState(null, '', url.pathname + url.search + base + '/' + code)
        return
      }
      if (route === 'path') {
        url.searchParams.set('room', code)
        history.replaceState(null, '', url.pathname + '?' + url.searchParams.toString())
        return
      }
      // Keep HashRouter path; put room in the hash query (#/route?room=).
      const hashPath = (url.hash.split('?')[0] || base)
      history.replaceState(null, '', url.pathname + url.search + hashPath + '?room=' + code)
    }
    const clearRoom = () => {
      const url = new URL(location.href)
      if (route === 'hash') {
        history.replaceState(null, '', url.pathname + url.search + base)
        return
      }
      if (route === 'path') {
        url.searchParams.delete('room')
        const q = url.searchParams.toString()
        history.replaceState(null, '', url.pathname + (q ? '?' + q : ''))
        return
      }
      const hashPath = (url.hash.split('?')[0] || base)
      history.replaceState(null, '', url.pathname + url.search + hashPath)
    }
    // WEB BrowserRouter: /new-year-mystery?room=CODE. Mini App HashRouter keeps #/…?room=.
    const shareLink = code => {
      const url = new URL(location.href)
      if (route === 'hash') return url.origin + url.pathname + url.search + base + '/' + code
      if (route === 'path') return `${url.origin}/new-year-mystery?room=${code}`
      return `${url.origin}${url.pathname}${url.search}#/new-year-mystery?room=${code}`
    }
    const onGameRoute = () => {
      if (route === 'path') return location.pathname.replace(/\/$/, '') === '/new-year-mystery'
      return route !== 'hash' || location.hash === base || location.hash.startsWith(base + '/')
    }

    let invite = readInvite()
    let session
    try { session = JSON.parse(sessionStorage.getItem(storageKey)) } catch {}
    if (invite && session?.code !== invite) session = null
    if (!invite && session) session = null
    let state, signature, busy = false, tab = 'personal', visibleCards = [], noticeTimer
    let draft = {}
    /** menu | create | join | rules — entry gate before a room session exists */
    let gate = invite ? 'join' : 'menu'
    const openedSuspects = new Set()
    let pending = Promise.resolve()
    let leaving = false
    const readCsrfToken = () => {
      try {
        const match = document.cookie.match(/(?:^|; )gnh_csrf=([^;]*)/)
        return match ? decodeURIComponent(match[1]) : ''
      } catch {
        return ''
      }
    }
    const authHeaders = () => {
      const headers = { 'Content-Type': 'application/json' }
      if (platform === 'site') {
        const csrf = readCsrfToken()
        if (csrf) headers['X-CSRF-Token'] = csrf
      } else {
        const initData = typeof getInitData === 'function' ? String(getInitData() || '').trim() : ''
        if (initData) headers['X-Telegram-Init-Data'] = initData
      }
      return headers
    }

    function notify(message) {
      root.querySelector('.nym-notice').textContent = message
      clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => { root.querySelector('.nym-notice').textContent = '' }, 5000)
    }
    function apply(data) {
      const next = JSON.stringify(data)
      if (next === signature) return
      if (state?.stage !== data.stage) {
        tab = 'personal'
        draft = {}
        if (detail.open) detail.close()
      }
      state = data
      signature = next
      render()
      syncTelegramBack()
    }
    function request(action, payload = {}) {
      if (action === 'state' && (busy || leaving)) return pending
      const stage = state?.stage
      pending = pending.then(() => send(action, payload, stage))
      return pending
    }
    async function exitLobby() {
      if (leaving || !session) return
      leaving = true
      const control = app.querySelector('[data-action="leave"]')
      if (control) control.disabled = true
      try {
        await request('leave')
      } finally {
        leaving = false
        const current = app.querySelector('[data-action="leave"]')
        if (current) current.disabled = false
      }
    }
    async function send(action, payload, stage) {
      if ((action === 'state' || action === 'leave') && !session) return
      busy = true
      try {
        const response = await fetch(api, {
          method: 'POST',
          headers: authHeaders(),
          credentials: platform === 'site' ? 'include' : 'omit',
          body: JSON.stringify({...session, action, stage, ...payload}),
          ...(action === 'leave' ? {signal: AbortSignal.timeout(6000)} : {}),
        })
        const data = await response.json()
        if (!response.ok) {
          if (action === 'create' && response.status === 403) {
            onPremiumRequired()
            throw new Error(data.error || 'Создать комнату можно только с Premium.')
          }
          if (action === 'leave' && response.status === 401) {
            leaveRoom()
            return
          }
          if (action === 'leave' && data.error === 'Действие сейчас недоступно.') {
            leaveRoom()
            notify('Вы вернулись в лобби. Сервер старой версии: удаление игрока не подтверждено. Перезапустите сервер.')
            return
          }
          if (response.status === 401) {
            session = null
            sessionStorage.removeItem(storageKey)
            state = null
            signature = null
            render()
          }
          throw Error(data.error)
        }
        if (action === 'leave') {
          leaveRoom()
          return
        }
        if (data.token) {
          session = {code: data.code, token: data.token}
          sessionStorage.setItem(storageKey, JSON.stringify(session))
          invite = data.code
          writeRoom(data.code)
          delete data.token
        }
        apply(data)
        if (action === 'chat') {
          draft.message = ''
          const field = app.querySelector('[name="message"]')
          if (field) field.value = ''
        }
      } catch (error) {
        if (action === 'leave' && (error instanceof TypeError || error.name === 'TimeoutError' || error.name === 'AbortError')) {
          leaveRoom()
          notify('Вы вернулись в лобби. Сервер не подтвердил удаление игрока из комнаты.')
          return
        }
        notify(error instanceof TypeError ? 'Связь с комнатой потеряна. Переподключаемся…' : error.message)
      } finally { busy = false }
    }
    function leaveRoom() {
      clearTimeout(noticeTimer)
      root.querySelector('.nym-notice').textContent = ''
      if (detail.open) detail.close()
      openedSuspects.clear()
      session = null
      sessionStorage.removeItem(storageKey)
      state = null
      signature = null
      invite = ''
      gate = 'menu'
      ignoreTelegramStart = true
      draft = {}
      clearRoom()
      render()
      syncTelegramBack()
    }

    const button = (label, action, primary = false, disabled = false) =>
      `<button class="button ${primary ? 'primary' : ''}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`
    function hero(title, meta, style = '') {
      const tags = meta.split(' · ')
      if (title === gameTitle) {
        return `<div class="invitation-head">
          <div class="ornaments" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="invitation-label">${tags[0]}</div>
          <h1>Кто украл <em>Новый год?</em></h1>
          <p class="hero-meta">${tags.slice(1).map(tag => `<span>${tag}</span>`).join('')}</p>
        </div>`
      }
      const progress = state?.stage >= 0 && state.stage < 5
        ? `<span class="nym-progress" aria-hidden="true">${Array.from({length: 5}, (_, i) => `<i class="${i <= state.stage ? 'done' : ''}"></i>`).join('')}</span>` : ''
      if (style === 'final') {
        return `<section class="hero final">
          <div class="final-scene" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="final-copy"><span class="case-seal">${tags[0]}</span>
            <h1>${title.replace(' спасён', ' <em>спасён</em>')}</h1><p class="midnight">${tags[1]}</p></div>
        </section>`
      }
      return `<section class="hero ${style}">
        ${style === 'chapter-0' ? '<span class="key-tag" aria-hidden="true"><i></i></span>' : ''}
        <div class="hero-top"><span class="file-tab">${tags[0]}</span>${progress}</div>
        <div class="hero-copy"><h1>${title}</h1>
          <p class="hero-meta">${tags.slice(1).map(tag => `<span>${tag}</span>`).join('')}</p>
        </div></section>`
    }
    const panel = content => `<section class="panel">${content}</section>`

    function playbook() {
      return panel(`<h2>Правила игры</h2>
        <p>Онлайн-детектив на 2–6 игроков, около 25–30 минут. Ключ от новогоднего пульта исчез — раскройте дело до полуночи.</p>
        <ul class="nym-rules">
          <li>Создатель комнаты (Premium) приглашает друзей по ссылке или коду.</li>
          <li>У каждого свои тайные улики — не показывайте экран соседям.</li>
          <li>На этапах обсуждайте версии в чате, публикуйте улики на общую доску.</li>
          <li>В финале каждый отдаёт вердикт. Побеждает точность расследования.</li>
        </ul>
        <button type="button" class="button" data-action="gate" data-gate="menu">Назад в меню</button>`)
    }
    function entryMenu() {
      const premium = typeof isPremium === 'function' ? isPremium() : false
      return hero(gameTitle, 'Лобби · 2–6 игроков · 25–30 минут') + panel(
        `<h2>Лобби расследования</h2>
        <p>Ключ от новогоднего пульта исчез. Соберите компанию и раскройте дело до полуночи.</p>
        <div class="nym-menu-actions">
          <button type="button" class="button primary" data-action="gate" data-gate="create">${premium ? 'Создать комнату' : 'Создать комнату · Premium'}</button>
          <button type="button" class="button" data-action="gate" data-gate="join">Присоединиться по коду</button>
          <button type="button" class="button" data-action="gate" data-gate="rules">Правила игры</button>
        </div>${platform === 'telegram' ? '' : `<a class="catalog-ticket" href="${escape(catalogHref)}">В каталог</a>`}`)
    }
    function entryForm(mode) {
      const joining = mode === 'join'
      const roomHint = invite ? `Комната ${escape(invite)}` : joining ? 'Вход по коду' : 'Новая комната'
      return hero(gameTitle, 'Лобби · 2–6 игроков · 25–30 минут') + panel(
        `<h2>${roomHint}</h2>
        <p>${joining ? 'Введите код комнаты и своё имя, чтобы присоединиться.' : 'Укажите имя — вы станете создателем комнаты.'}</p>
        <form class="nym-entry" data-mode="${mode}">
          <label>Ваше имя<input name="name" maxlength="24" autocomplete="nickname" inputmode="text" enterkeyhint="next" value="${escape(draft.name)}" required></label>
          ${joining && !invite ? `<label>Код комнаты<input name="code" maxlength="6" inputmode="text" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go" value="${escape(draft.code)}" required></label>` : ''}
          ${invite ? `<input type="hidden" name="code" value="${escape(invite)}">` : ''}
          <button class="button primary" ${busy ? 'disabled' : ''}>${busy ? 'Подключаем…' : joining ? 'Войти в комнату' : (typeof isPremium === 'function' && isPremium() ? 'Создать комнату' : 'Создать комнату · Premium')}</button>
        </form>
        ${invite ? '' : '<button type="button" class="button leave-button" data-action="gate" data-gate="menu">Назад в меню</button>'}`)
    }
    function entry() {
      if (gate === 'rules') return playbook()
      if (gate === 'create') return entryForm('create')
      if (gate === 'join' || invite) return entryForm('join')
      return entryMenu()
    }
    function lobby() {
      return hero(gameTitle, 'Лобби · 2–6 игроков · 25–30 минут') + panel(
        `<div class="row"><h2>Комната <span class="code">${state.code}</span></h2>
          <button type="button" class="button" data-action="copy-code">Скопировать код</button>
          ${button('Скопировать ссылку', 'copy')}</div>
        <p>Сообщите друзьям код комнаты. Они откроют эту игру и нажмут «Присоединиться по коду». Старт — когда в комнате будут хотя бы двое.</p>
        <h3>Игроки · ${state.players.length} из 6</h3>
        <ul class="roster">${Array.from({length: 6}, (_, i) => {
          const p = state.players[i]
          return `<li class="${p ? '' : 'empty'}"><span class="avatar">${p ? escape(p.name[0].toUpperCase()) : '+'}</span><span>${p ? escape(p.name) : 'Свободное место'}${p?.host ? '<small> Создатель комнаты</small>' : ''}</span></li>`
        }).join('')}</ul>
        <div class="lobby-actions">${state.host ? button('Начать расследование', 'start', true, state.players.length < 2) : '<p>Ожидаем, когда создатель начнёт расследование.</p>'}<button type="button" class="button leave-button" data-action="leave">Выйти в лобби</button>${platform === 'telegram' ? '' : '<button type="button" class="catalog-ticket" data-action="catalog">В каталог</button>'}</div>`)
    }
    function people() {
      const portraits = state.suspects.map(([name, role, line], i) => `<details class="suspect-profile" data-person="${i}" ${openedSuspects.has(i) ? 'open' : ''}>
        <summary class="suspect">
          <span class="portrait portrait-${i}" role="img" aria-label="${escape(name)}"></span>
          <span class="person-name"><strong>${escape(name)}</strong><small>${escape(role)}</small>
          <span class="open-hint"><span class="hint-open">Нажми, чтобы открыть</span><span class="hint-close">Свернуть показания</span><span class="hint-arrow" aria-hidden="true"></span></span></span>
        </summary>
        <blockquote class="person-description"><span class="testimony-label">Показания</span><p>«${escape(line)}»</p></blockquote>
      </details>`)
      return `<div class="suspects">${portraits.join('')}</div>`
    }
    function optionList(tasks) {
      return tasks.map(([question, ...answers], i) => `<fieldset><legend>${question}</legend>${answers.map((answer, j) =>
        `<label class="choice"><input type="radio" name="answer${i}" value="${j}" ${draft['answer' + i] == j ? 'checked' : ''} required> ${answer}</label>`).join('')}</fieldset>`).join('')
    }
    function cards() {
      visibleCards = tab === 'personal' ? state.personal : state.published
      if (tab === 'people') return people()
      if (!visibleCards.length) return '<p>Здесь появятся улики, которыми поделятся игроки.</p>'
      return `<div class="cards">${visibleCards.map(({card: [title, type, , img]}, i) => `<button class="card" data-action="card" data-index="${i}">
        ${img && img !== 'map' ? `<span class="thumb ${img}" aria-hidden="true"></span>` : '<span class="document-icon" aria-hidden="true"></span>'}<span class="card-copy"><small>${type}</small><strong>${title}</strong></span></button>`).join('')}</div>`
    }
    function chat() {
      return panel(`<h2>Чат комнаты</h2><div class="messages">${state.messages.length ? state.messages.map(m => `<p><strong>${escape(m.name)}</strong> ${escape(m.message)}</p>`).join('') : '<p>Здесь можно обсудить улики и версии.</p>'}</div>
        <form class="nym-chat row"><input aria-label="Сообщение" name="message" maxlength="350" value="${escape(draft.message)}" required placeholder="Написать в чат"><button class="button">Отправить</button></form>`)
    }
    function game() {
      const {stage, phase, mine} = state
      const ready = state.players.filter(p => stage === 4 ? p.voted : p.ready).length
      const choices = stage === 0 ? [['Кого вы подозреваете?', ...state.suspects.map(([name, role]) => name + ' · ' + role)]] : phase.tasks
      const content = stage === 0 ? people() : `<nav class="tabs" aria-label="Материалы дела">${[['personal', 'Мои улики'], ['board', 'Общая доска'], ['people', 'Подозреваемые']].filter(([key]) => stage !== 4 || key !== 'personal').map(([key, label]) => `<button class="button ${tab === key ? 'selected' : ''}" data-action="tab" data-tab="${key}" aria-pressed="${tab === key}">${label}</button>`).join('')}</nav>${cards()}`
      return hero(phase.title, `Дело № 01 · Этап ${stage + 1} из 5`, `chapter-${stage}`) +
        panel(`<div class="row"><p class="meta">Комната ${state.code} · ${ready}/${state.players.length} готовы</p><time class="nym-clock"></time></div>
          <p class="intro">${phase.intro}</p>${state.previous ? `<details class="recap"><summary>Итог прошлого этапа</summary><p>${state.previous}</p></details>` : ''}`) +
        panel(content) + panel((mine.ready || mine.voted) ? '<p>Ответ принят. Ждём остальных игроков.</p>' :
          `<form class="nym-choices">${optionList(choices)}<button class="button primary">${stage === 4 ? 'Отправить вердикт' : stage === 0 ? 'Готов' : 'Сверить и продолжить'}</button></form>`) +
        (state.host ? `<div class="nym-skip" hidden>${button(stage === 4 ? 'Открыть развязку' : 'Перейти дальше', 'next')}</div>` : '') + chat()
    }
    function results() {
      const data = state.results
      return hero('Новый год спасён', 'Дело раскрыто · 00:00', 'final') + panel(
        `<h2>Ключ взял Макс</h2>${data.ending.map(p => `<p${p.includes(': «') ? ' class="voice"' : ''}>${p}</p>`).join('')}`) + panel(
        `<h2>Вердикты игроков</h2>${[...data.players].sort((a, b) => b.score - a.score).map(p => `<details><summary>${escape(p.name)} · ${p.vote ? p.score + ' из 3' : 'без вердикта'}</summary>
        <p>Первая версия: ${state.suspects[p.first]?.[0] ?? 'нет ответа'}</p>${p.vote?.map((v, i) => `<p><strong>${data.questions[i][0]}</strong><br>${data.questions[i][v + 1]} ${v === data.answers[i] ? '✓' : '×'}</p>`).join('') ?? ''}</details>`).join('')}
        <details><summary>Посмотреть материалы расследования</summary>${state.published.map(({card: [title, type, copy]}) => `<h3>${title}</h3><small>${type}</small><p class="transcript">${copy}</p>`).join('')}</details>
        ${button('В лобби новой игры', 'reset')}`)
    }
    function tick() {
      const clock = root.querySelector('.nym-clock')
      if (!clock || !state?.deadline) return
      const seconds = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000))
      clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
      const skip = root.querySelector('.nym-skip')
      if (skip) skip.hidden = seconds > 0
    }
    function render() {
      if (!onGameRoute()) {
        root.hidden = !showCatalog
        if (showCatalog) app.innerHTML = `<h2>Игры</h2>${tile(base)}`
        return
      }
      root.hidden = false
      const focused = app.contains(document.activeElement) ? document.activeElement : null
      const focusKey = focused?.name
      const caret = focused?.type === 'text' ? focused.selectionStart : null
      if (state?.stage >= 0 && state.stage < 5) {
        for (const card of app.querySelectorAll('.suspect-profile')) {
          const i = Number(card.dataset.person)
          if (card.open) openedSuspects.add(i)
          else openedSuspects.delete(i)
        }
      }
      const recapOpen = app.querySelector('.recap')?.open
      const oldMessages = app.querySelector('.messages')
      const messageScroll = oldMessages?.scrollTop
      const atBottom = oldMessages && oldMessages.scrollHeight - oldMessages.clientHeight - messageScroll < 12
      if (state?.stage === 4 && tab === 'personal') tab = 'board'
      // Keep CSS-facing screen tokens stable (entry|lobby|game|results).
      const nextScreen = !state ? 'entry' : state.stage === -1 ? 'lobby' : state.stage === 5 ? 'results' : 'game'
      const enterKey = !state ? `entry:${gate}` : state.stage === -1 ? 'lobby' : state.stage === 5 ? 'results' : `game:${state.stage}`
      const screenChanged = app.dataset.enterKey !== enterKey
      app.dataset.screen = nextScreen
      app.dataset.enterKey = enterKey
      app.innerHTML = state ? (state.stage === -1 ? lobby() : state.stage === 5 ? results() : game()) : entry()
      if (screenChanged) {
        app.classList.remove('evening-screen-enter')
        void app.offsetWidth
        app.classList.add('evening-screen-enter')
      }
      if (focusKey) {
        const target = [...app.querySelectorAll('input')].find(e => e.name === focusKey && (e.type !== 'radio' || e.value === focused.value))
        target?.focus({preventScroll: true})
        if (caret !== null) target?.setSelectionRange(caret, caret)
      }
      if (recapOpen && app.querySelector('.recap')) app.querySelector('.recap').open = true
      const messages = app.querySelector('.messages')
      if (messages) messages.scrollTop = atBottom || messageScroll == null ? messages.scrollHeight : messageScroll
      tick()
    }
    function openCard(index) {
      const {i, card: [title, type, copy, img]} = visibleCards[index]
      const published = state.published.some(card => card.round === state.stage && card.i === i)
      const map = '<div class="map" aria-label="Слева сцена, в центре ёлка, справа фотозона"><span>Сцена</span><strong>Ёлка</strong><span>Фотозона</span></div>'
      root.querySelector('.nym-detail-body').innerHTML = `<small>${type}</small><h2 id="nym-detail-title">${title}</h2>${img === 'map' ? map : img ? `<div class="evidence-art ${img}" role="img" aria-label="${escape(title)}"><span>${type.split(' · ').at(-1)}</span></div>` : ''}
        <p class="transcript">${copy}</p>${tab === 'personal' && !published ? button('Показать всем', 'publish:' + i, true) : ''}`
      detail.showModal()
    }

    root.addEventListener('toggle', event => {
      const card = event.target
      if (!card.matches('.suspect-profile') || !app.contains(card)) return
      const i = Number(card.dataset.person)
      if (card.open) openedSuspects.add(i)
      else openedSuspects.delete(i)
    }, true)
    root.addEventListener('input', event => {
      if (event.target.name) draft[event.target.name] = event.target.value
    })
    root.addEventListener('submit', event => {
      if (event.target.method === 'dialog') return
      event.preventDefault()
      if (busy) return
      const form = new FormData(event.target)
      if (event.target.classList.contains('nym-entry')) {
        const mode = event.target.dataset.mode || (invite ? 'join' : 'create')
        const name = String(form.get('name') || '').trim()
        if (!name) { notify('Введите имя.'); return }
        if (mode === 'create') {
          if (typeof isPremium === 'function' && !isPremium()) {
            onPremiumRequired()
            return
          }
          request('create', { name })
          return
        }
        const code = readEveningCode(invite || form.get('code'))
        if (!code) { notify('Введите корректный код комнаты.'); return }
        request('join', { code, name })
      } else if (event.target.classList.contains('nym-chat')) request('chat', {message: form.get('message')})
      else {
        const answers = [...form.values()].map(Number)
        request(state.stage === 4 ? 'vote' : 'ready', {answers, first: answers[0]})
      }
    })
    root.addEventListener('click', async event => {
      const control = event.target.closest('[data-action]')
      if (!control || !root.contains(control)) return
      const action = control.dataset.action
      if (action === 'gate') {
        const next = control.dataset.gate
        if (next === 'create' && typeof isPremium === 'function' && !isPremium()) {
          onPremiumRequired()
          return
        }
        gate = next || 'menu'
        render()
        return
      }
      if (action === 'tab') { tab = control.dataset.tab; render() }
      else if (action === 'card') openCard(Number(control.dataset.index))
      else if (action === 'copy-code') {
        try { await navigator.clipboard.writeText(state.code); notify('Код комнаты скопирован') }
        catch { window.prompt('Скопируйте код', state.code) }
      } else if (action === 'copy') {
        const link = shareLink(state.code)
        try {
          if (navigator.share) await navigator.share({ title: gameTitle, text: `Код комнаты ${state.code}`, url: link })
          else { await navigator.clipboard.writeText(link); notify('Ссылка скопирована') }
        } catch { window.prompt('Скопируйте ссылку', link) }
      } else if (action === 'leave') exitLobby()
      else if (action === 'catalog') {
        await exitLobby()
        if (!session) location.assign(catalogHref)
      }
      else if (action === 'reset') leaveRoom()
      else if (action.startsWith('publish:')) {
        await request('publish', {i: Number(action.split(':')[1])})
        if (detail.open) detail.close()
      } else request(action)
    })

    function syncTelegramBack() {
      const tg = window.Telegram && window.Telegram.WebApp
      if (platform !== 'telegram' || !tg) return
      try {
        if (state) tg.BackButton.show()
        else tg.BackButton.hide()
      } catch {
        // BackButton is only available inside Telegram.
      }
    }
    function bindTelegram() {
      const tg = window.Telegram && window.Telegram.WebApp
      if (!tg) return () => {}
      const onBack = () => { if (state?.stage === -1) exitLobby(); else if (state) leaveRoom(); else if (typeof tg.close === 'function') tg.close() }
      const applyInsets = () => {
        // Nested EveningGameHost already owns Telegram/iOS safe-area padding.
        if (root.closest && root.closest('.evening-host')) {
          document.documentElement.style.setProperty('--nym-safe-top', '0px')
          document.documentElement.style.setProperty('--nym-safe-bottom', '0px')
          return
        }
        const inset = tg.contentSafeAreaInset || tg.safeAreaInset || {}
        document.documentElement.style.setProperty('--nym-safe-top', (Number(inset.top) || 0) + 'px')
        document.documentElement.style.setProperty('--nym-safe-bottom', (Number(inset.bottom) || 0) + 'px')
      }
      try {
        tg.ready()
        tg.expand()
        tg.setHeaderColor('#191724')
        tg.setBackgroundColor('#191724')
        if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes()
        applyInsets()
        if (typeof tg.onEvent === 'function') {
          tg.onEvent('safeAreaChanged', applyInsets)
          tg.onEvent('contentSafeAreaChanged', applyInsets)
        }
        tg.BackButton.onClick(onBack)
      } catch {
        // Outside Telegram the mini app still renders as a full-screen page.
      }
      return () => {
        try {
          if (typeof tg.BackButton.offClick === 'function') tg.BackButton.offClick(onBack)
          tg.BackButton.hide()
        } catch {
          // Ignore a missing WebApp when the page is closed.
        }
      }
    }

    const onHashChange = () => {
      const next = readInvite()
      if (next !== invite) {
        invite = next
        if (!session || session.code !== invite) {
          openedSuspects.clear()
          session = null
          sessionStorage.removeItem(storageKey)
          state = null
          signature = null
          draft = {}
        }
      }
      render()
      syncTelegramBack()
    }
    const releaseTelegram = platform === 'telegram' ? bindTelegram() : () => {}
    if (route === 'hash') window.addEventListener('hashchange', onHashChange)
    // EveningGameHost «Назад»: step inside the game before leaving to the collection.
    window.__GNH_EVENING_HOST_BACK__ = () => {
      if (state?.stage === -1) { void exitLobby(); return true }
      if (state) { leaveRoom(); return true }
      if (gate && gate !== 'menu') { gate = 'menu'; render(); return true }
      return false
    }
    render()
    syncTelegramBack()
    if (session) request('state')
    const poll = setInterval(() => { if (session) request('state') }, 1100)
    const clock = setInterval(tick, 250)
    return () => {
      clearInterval(poll)
      clearInterval(clock)
      clearTimeout(noticeTimer)
      if (route === 'hash') window.removeEventListener('hashchange', onHashChange)
      releaseTelegram()
      if (window.__GNH_EVENING_HOST_BACK__) delete window.__GNH_EVENING_HOST_BACK__
      if (detail.open) detail.close()
      root.replaceChildren()
      root.hidden = false
      root.classList.remove('nym', 'nym-telegram')
    }
  }

  window.NewYearMystery = { mount, tile }
})()
