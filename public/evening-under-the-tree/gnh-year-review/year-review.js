(() => {
  const decks = window.yearReviewDecks;
  const gameTitle = 'Итоги года';
  const base = '#/year-review';
  const total = decks.reduce((sum, deck) => sum + deck.questions.length, 0);
  const sparkle = '<span class="yr-spark" aria-hidden="true">✦</span>';

  const glyphs = {
    star: '<path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9Z"/>',
    stack: '<rect x="7" y="4" width="12" height="15" rx="2"/><path d="m4 7-1 12a2 2 0 0 0 2 2l10 1"/>',
    back: '<path d="m14 6-6 6 6 6"/>',
  };
  const icon = name => `<svg class="yr-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;

  function cover(titleTag, catalog = false) {
    return `<div class="yr-cover">
      <div class="yr-cover-art" aria-hidden="true"></div>
      <div class="yr-cover-frame" aria-hidden="true"></div>
      <div class="yr-cover-copy">
        <span class="yr-flourish" aria-hidden="true">✦ <i></i> ✧</span>
        <${titleTag} tabindex="-1">Итоги <em>года</em></${titleTag}>
        <span class="yr-cover-meta">${icon('stack')} 4 категории <b>·</b> ${total} вопросов</span>
        ${catalog ? '<span class="yr-cover-cta">Выбрать категорию</span>' : ''}
      </div>
    </div>`;
  }

  const tile = () => `<a class="yr-feature" href="${base}">${cover('strong', true)}</a>`;

  function readStoredFavorites(storageKey, readFavorites) {
    try {
      const stored = typeof readFavorites === 'function'
        ? readFavorites()
        : JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(stored) ? stored.filter(key => typeof key === 'string') : [];
    } catch {
      return [];
    }
  }

  function bindTelegram(onBack) {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) return () => {};
    const applyInsets = () => {
      const inset = tg.contentSafeAreaInset || tg.safeAreaInset || {};
      const top = Number(inset.top) || 0;
      const bottom = Number(inset.bottom) || 0;
      document.documentElement.style.setProperty('--yr-safe-top', top + 'px');
      document.documentElement.style.setProperty('--yr-safe-bottom', bottom + 'px');
    };
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor('#f8f4e9');
      tg.setBackgroundColor('#f8f4e9');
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

  function mount(root, {
    homeHref = '#',
    showCatalog = true,
    showHomeLink = true,
    platform = 'site',
    storageKey = 'gnh-year-review-favorites',
    readFavorites,
    writeFavorites,
    isAdult,
    onAdultConfirm,
    freeLimit = 15,
    isPremium,
    onPremiumRequired,
  } = {}) {
    root.classList.add('yr');
    if (platform === 'telegram') root.classList.add('yr-telegram');
    let favorites = readStoredFavorites(storageKey, readFavorites);
    let adultConfirmed = typeof isAdult === 'function' ? Boolean(isAdult()) : false;
    const limit = Number.isInteger(freeLimit) && freeLimit > 0 ? freeLimit : 15;

    function hasPremium() {
      return typeof isPremium === 'function' ? Boolean(isPremium()) : false;
    }

    function canAccessQuestion(number) {
      return hasPremium() || number <= limit;
    }

    function requestPremium() {
      if (typeof onPremiumRequired === 'function') onPremiumRequired();
    }

    function saveFavorites() {
      try {
        if (typeof writeFavorites === 'function') writeFavorites(favorites.slice());
        else localStorage.setItem(storageKey, JSON.stringify(favorites));
      } catch {
        // Keep the selection in memory for this visit.
      }
    }

    function back(href, label = 'Назад') {
      const link = document.createElement('a');
      link.className = 'yr-button yr-back';
      link.href = href;
      link.innerHTML = icon('back');
      link.append(label);
      root.prepend(link);
    }

    function renderCatalog() {
      root.innerHTML = `
        <div class="yr-catalog-heading"><h1 tabindex="-1">Игры</h1><p>Что запускаем сегодня?</p></div>
        ${tile()}`;
    }

    function renderDecks() {
      root.innerHTML = `
        ${cover('h1')}
        <div class="yr-section"><h2>Выбери категорию</h2><span></span>${sparkle}</div>
        <div class="yr-decks">${decks.map(deck => `
          <a class="yr-deck yr-${deck.theme}" href="${base}/${deck.id}/1">
            <span class="yr-count">${icon('stack')} ${deck.questions.length}<span class="yr-sr"> вопросов</span></span>
            <span class="yr-art" aria-hidden="true"></span>
            <span class="yr-deck-copy"><strong>${deck.title}</strong><span>${deck.description}</span></span>
          </a>`).join('')}</div>
        <a class="yr-favorites-link" href="${base}/favorites">${icon('star')} Моё избранное</a>`;
      if (showHomeLink) {
        back(homeHref, 'В каталог');
        root.querySelector('.yr-back')?.classList.add('yr-home');
      }
    }

    function renderAgeCheck(deck, number) {
      root.innerHTML = `
        <div class="yr-heading"><h1 tabindex="-1">${deck.title}</h1></div>
        <section class="yr-question yr-age yr-${deck.theme}"><div class="yr-art" aria-hidden="true"></div>
          <h2>Подтверди возраст</h2><p>Эта категория для игроков от 18 лет.</p>
          <div class="yr-actions">
            <a class="yr-button" href="${base}">Отмена</a>
            <button type="button" class="yr-button yr-primary" data-confirm>Да, мне 18+</button>
          </div>
        </section>`;
      root.querySelector('[data-confirm]').onclick = () => {
        adultConfirmed = true;
        if (typeof onAdultConfirm === 'function') onAdultConfirm();
        enterQuestion(deck, number);
        focusHeading(true);
      };
    }

    function enterQuestion(deck, number) {
      if (!canAccessQuestion(number)) {
        requestPremium();
        const fallback = Math.min(limit, deck.questions.length);
        if (number !== fallback) {
          window.location.hash = `${base}/${deck.id}/${fallback}`;
          return;
        }
        number = fallback;
      }
      renderQuestion(deck, number);
    }

    function renderQuestion(deck, number) {
      const count = deck.questions.length;
      const key = deck.id + '/' + number;
      const href = base + '/' + deck.id;
      const previous = number > 1
        ? `<a class="yr-button" href="${href}/${number - 1}">Предыдущий вопрос</a>`
        : '<button type="button" class="yr-button" disabled>Предыдущий вопрос</button>';
      const nextLocked = !hasPremium() && number >= limit && number < count;
      const nextControl = number === count
        ? `<a class="yr-button yr-primary yr-next" href="${href}/done">Завершить</a>`
        : nextLocked
          ? `<button type="button" class="yr-button yr-primary yr-next" data-premium-next>Следующая</button>`
          : `<a class="yr-button yr-primary yr-next" href="${href}/${number + 1}">Следующая</a>`;
      root.innerHTML = `
        <div class="yr-play yr-${deck.theme}">
          <div class="yr-play-head"><h1 class="yr-play-title" tabindex="-1">${deck.title}</h1>
          <p class="yr-position">Вопрос <strong>${number}</strong> / ${count}</p></div>
          <progress class="yr-progress" max="${count}" value="${number}" aria-label="Прогресс колоды"></progress>
          <article class="yr-question">
            <span class="yr-art" aria-hidden="true"></span>
            <h2 data-question tabindex="-1"></h2>
            <span class="yr-card-end" aria-hidden="true">✦</span>
          </article>
        </div>
        ${nextControl}
        <div class="yr-actions">
          <button type="button" class="yr-button" data-favorite></button>
          ${previous}
        </div>`;
      root.querySelector('[data-question]').textContent = deck.questions[number - 1];
      back(base, 'К категориям');

      const premiumNext = root.querySelector('[data-premium-next]');
      if (premiumNext) {
        premiumNext.onclick = () => requestPremium();
      }

      const button = root.querySelector('[data-favorite]');
      const updateFavorite = () => {
        const saved = favorites.includes(key);
        button.innerHTML = icon('star');
        button.append(saved ? 'В избранном' : 'В избранное');
        button.setAttribute('aria-pressed', String(saved));
      };
      button.onclick = () => {
        favorites = favorites.includes(key) ? favorites.filter(item => item !== key) : [...favorites, key];
        saveFavorites();
        updateFavorite();
      };
      updateFavorite();
    }

    function renderDone(deck) {
      root.innerHTML = `
        <div class="yr-heading"><h1 tabindex="-1">${deck.title}</h1></div>
        <section class="yr-question yr-age yr-${deck.theme}"><div class="yr-art" aria-hidden="true"></div>
          <h2>Колода пройдена!</h2><p>Вы ответили или обсудили все ${deck.questions.length} вопросов.</p>
          <div class="yr-actions">
            <a class="yr-button" href="${base}/${deck.id}/${deck.questions.length}">Последний вопрос</a>
            <a class="yr-button yr-primary" href="${base}/${deck.id}/1">Начать заново</a>
          </div>
        </section>`;
      back(base, 'К категориям');
    }

    function renderFavorites() {
      root.innerHTML = '<div class="yr-heading"><h1 tabindex="-1">Избранное</h1></div><ul class="yr-saved"></ul>';
      const list = root.querySelector('.yr-saved');
      for (const key of favorites) {
        const [id, number] = key.split('/');
        const deck = decks.find(item => item.id === id);
        const question = deck?.questions[Number(number) - 1];
        if (!question) continue;
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'yr-button';
        link.href = base + '/' + key;
        link.textContent = id === 'adult' && !adultConfirmed ? '18+ · Вопрос ' + number : question;
        if (!canAccessQuestion(Number(number))) {
          link.addEventListener('click', event => {
            event.preventDefault();
            requestPremium();
          });
        }
        const label = document.createElement('small');
        label.textContent = deck.title + ' · ' + number + ' / ' + deck.questions.length;
        link.prepend(label);
        item.className = 'yr-' + deck.theme;
        item.append(link);
        list.append(item);
      }
      if (!list.children.length) {
        const message = document.createElement('p');
        message.className = 'yr-empty';
        message.innerHTML = icon('star');
        message.append('Здесь появятся вопросы, которые ты добавишь в избранное.');
      }
      back(base, 'К категориям');
    }

    function focusHeading(question = false) {
      root.querySelector(question ? '[data-question]' : 'h1')?.focus({ preventScroll: true });
    }

    function render(moveFocus = false) {
      const hash = window.location.hash;
      if (hash !== base && !hash.startsWith(base + '/')) {
        root.hidden = !showCatalog;
        if (showCatalog) renderCatalog();
        return;
      }
      root.hidden = false;
      const parts = hash.replace(/^#\/?/, '').split('/'); const id = parts[1]; const step = parts[2];
      const deck = decks.find(item => item.id === id);
      const number = Number(step);
      const validNumber = Number.isInteger(number) && number >= 1 && number <= (deck?.questions.length ?? 0);
      const viewKey = id === 'favorites' ? 'favorites' : !deck ? 'decks' : step === 'done' ? `${id}/done` : `${id}/${validNumber ? number : 1}`;
      if (id === 'favorites') renderFavorites();
      else if (!deck) renderDecks();
      else if (deck.id === 'adult' && !adultConfirmed) renderAgeCheck(deck, validNumber ? number : 1);
      else if (step === 'done') {
        if (!hasPremium()) {
          requestPremium();
          window.location.hash = `${base}/${deck.id}/${Math.min(limit, deck.questions.length)}`;
          return;
        }
        renderDone(deck);
      } else enterQuestion(deck, validNumber ? number : 1);

      if (root.dataset.view !== viewKey) {
        root.dataset.view = viewKey;
        root.classList.remove('yr-view-enter');
        void root.offsetWidth;
        root.classList.add('yr-view-enter');
      }

      if (moveFocus) {
        window.scrollTo(0, 0);
        focusHeading(Boolean(root.querySelector('[data-question]')));
      }
      if (platform === 'telegram') syncTelegramBack(hash);
    }

    function syncTelegramBack(hash) {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg) return;
      const inside = hash !== base && hash.startsWith(base + '/');
      try {
        if (inside) tg.BackButton.show();
        else tg.BackButton.hide();
      } catch {
        // BackButton is only available inside Telegram.
      }
    }

    const onHashChange = () => render(true);
    const releaseTelegram = platform === 'telegram'
      ? bindTelegram(() => { window.location.hash = base; })
      : () => {};
    window.addEventListener('hashchange', onHashChange);
    render();
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      releaseTelegram();
    };
  }

  window.YearReview = { mount, tile };
})();
