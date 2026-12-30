import { covers } from './covers.js';
import { formats, areas, eras, matchesMovie, ballot, winners, shuffled } from './cinema.js';
import { icons } from './icons.js';
import {
  today,
  add,
  weekDay,
  month,
  shortDate,
  longDate,
  monthName,
  schedule,
  exportIcs,
} from './dates.js';

const browsing = new Set(['slide','movieView','showMore','type','quick','audience','filters','filter','clearFilters','apply','reset','search','moreMatches','close','back']);
export const needsPremium = action => !browsing.has(action);
export async function mount(root, initial, premium, signal, openPremium) {
const [{shelves, films}, {ideas, routes}, {kitchen, amount}] = premium
  ? await Promise.all([import('./movies.js'), import('./activities.js'), import('./recipes.js')])
  : Array(3).fill(await import('./preview.js'));
if(signal.aborted) return;

const host = root.host
const scroll = host.closest('.pageScroll')
root.innerHTML = `<link href="/leisure/theme.css" rel="stylesheet">
<div class="gnh"><main id="main"></main><div id="toast" role="status" aria-live="polite"></div><dialog id="panel" aria-labelledby="modal-title"></dialog></div>`
const $ = selector => root.querySelector(selector);
const main = $('#main');
const panel = $('#panel');

const db = Object.fromEntries(
  [...shelves, ...films, ...ideas, ...routes, ...kitchen].map((item) => [
    item.id,
    item,
  ]),
);
const audienceDeck = shuffled(films);
const choices = { id: 'decider', title: 'Что смотрим?' };
let cinemaMode = 'shelves',
  visibleCount = 24;
const audiences = { all: 'Все', duo: 'Для двоих', friends: 'С друзьями', family: 'С семьёй' };
const labels = {cinema:'Кино и сериалы',ideas:'Чем заняться',table:'К столу',calendar:'Календарь',saved:'Избранное'};
const userKey = 'gnh.web.leisure.v1';
const emptyFilters = () => ({
  group: 'all',
  kind: '',
  genre: '',
  cost: '',
  length: '',
  place: '',
  region: '',
  theme: '',
  equipment: '',
  era: '',
  seen: '',
  query: '',
});
const filters = { cinema: emptyFilters(), ideas: emptyFilters(), table: emptyFilters() };
const scene = { cinema: 0, ideas: 0, table: 0 };
let view,
  lastCatalog = initial,
  savedKind = '',
  stack = [],
  filterDraft,
  draft;
let monthView = month(today()),
  focusDay = '',
  toastId;
let sessionOnly = false;
let state = readState();

function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(userKey));
    if (raw?.saved && raw?.events)
      return {
        watched: Array.isArray(raw.watched) ? raw.watched.filter((id) => db[id]?.year) : [],
        saved: raw.saved.filter((id) => Object.hasOwn(db,id)),
        events: raw.events.filter((ev) => ev && Object.hasOwn(db,ev.id) && /^[a-zA-Z0-9-]{1,80}$/.test(ev.uid) && !ev.at && /^\d{4}-\d\d-\d\d$/.test(ev.date)),
        premium,
        baskets: raw.baskets || {},
        progress: raw.progress || {},

      };
  } catch {
    sessionOnly = true;
  }
  return { watched: [], saved: [], events: [], premium, baskets: {}, progress: {} };
}
function commit() {
  state.events.sort((a, b) => a.date.localeCompare(b.date) || (a.at || '').localeCompare(b.at || ''));
  try {
    localStorage.setItem(userKey, JSON.stringify(state));
    sessionOnly = false;
  } catch {
    sessionOnly = true;
  }
}
function html(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
function icon(name, cls = '') {
  return `<svg class="icon ${cls}" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
function art(src, cls = '', attrs = '') {
  const path = src.startsWith('posters/') ? covers(db['m'+src.slice(8)]) : '/leisure/assets/'+src+'.webp';
  return `<img class="${cls}" decoding="async" src="${path}"  alt="" ${attrs}>`;
}
function count(n, forms) {
  const tens = n % 100,
    ones = n % 10;
  const index = tens >= 11 && tens <= 19 ? 2 : ones === 1 ? 0 : ones >= 2 && ones <= 4 ? 1 : 2;
  return n + ' ' + forms[index];
}
const evenings = (n) => count(n, ['вечер', 'вечера', 'вечеров']);
function describe(item, movies = item.movies) {
  if (item.ingredients) return item.time;
  if (movies?.length && movies.every((m) => m.format === 'Мультфильм'))
    return count(movies.length, ['мультфильм', 'мультфильма', 'мультфильмов']);
  if (movies?.length && movies.every((m) => m.format === 'Мультсериал'))
    return count(movies.length, ['мультсериал', 'мультсериала', 'мультсериалов']);
  if (movies && movies.some((m) => m.kind === 'Сериал') && movies.some((m) => m.kind === 'Фильм'))
    return count(movies.length, ['история', 'истории', 'историй']);
  if (movies)
    return movies[0]?.kind === 'Сериал'
      ? count(movies.length, ['сериал', 'сериала', 'сериалов'])
      : count(movies.length, ['фильм', 'фильма', 'фильмов']);
  if (item.items) return evenings(item.items.length);
  if (item.place) return [item.time, price(item)].join(' · ');
  return [item.year, item.genre, item.time].join(' · ');
}
function price(item) {
  return item.cost ? `≈ ${item.cost} ₽` : 'Без затрат';
}
function toast(message) {
  clearTimeout(toastId);
  const el = toastElement;
  el.textContent = message + (sessionOnly ? ' · Только на время сеанса' : '');
  el.classList.add('on');
  if (panel.open) panel.append(el);
  else root.append(el);
  toastId = setTimeout(() => el.classList.remove('on'), 2600);
}
function bare(action, label, symbol, id = '', cls = '') {
  return `<button type="button" class="bare ${cls}" data-action="${action}" data-id="${id}" aria-label="${html(label)}" title="${html(label)}">${icon(symbol)}</button>`;
}
function heart(item, cls = '') {
  const on = state.saved.includes(item.id);
  const label = (on ? 'Убрать из избранного' : 'В избранное') + ' — ' + item.title;
  return `<button class="bare heart ${cls}" data-action="like" data-id="${item.id}" aria-pressed="${on}" aria-label="${html(label)}" title="${html(label)}">${icon('Heart')}</button>`;
}
function like(id) {
  const active = state.saved.includes(id);
  state.saved = active ? state.saved.filter((it) => it !== id) : [id, ...state.saved];
  commit();
  if (view === 'saved') render();
  for (const button of root.querySelectorAll(`.heart[data-id="${id}"]`)) {
    button.setAttribute('aria-pressed', !active);
    button.title = (active ? 'В избранное' : 'Убрать из избранного') + ' — ' + db[id].title;
    button.setAttribute('aria-label', button.title);
  }
  toast(active ? 'Убрали из избранного' : 'В избранном');
}
Object.assign(icons,{
  Pad:'<path d="M7 5h10q3 0 4 5l1 7c.5 3-3 4-5 1l-2-2H9l-2 2c-2 3-5.5 2-5-1l1-7q1-5 4-5Z"/><path d="M6 10.5h4M8 8.5v4M15 11.5h.1M18 9.5h.1"/>',
  Book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14Z"/>',
  Dish:'<path d="M2 18h20M4 15a8 8 0 0 1 16 0ZM12 7V4m-1 0h2"/>',
});
function tools(){
 return `<div class="top-tools">
 ${bare('search','Поиск','Search')}
 <button class="bare" data-action="calendarView" aria-label="Календарь" title="Календарь">${icon('CalendarDays')}</button>
 <button class="bare" data-action="savedView" aria-label="Сохранённое" title="Сохранённое">${icon('Heart')}</button>
 </div>`;
}
function navigate(key) {
 if(!Object.hasOwn(labels,key)) return;
 view=key;
 if (filters[view]) lastCatalog = view;
 if (panel.open) closePanel();
 render();
 scroll.scrollTo(0,0);
}
function render() {
 if(view === 'saved' || view === 'calendar')
   main.innerHTML = `<button class="backSection" data-action="browse">${icon('ChevronLeft')}${labels[lastCatalog]}</button>`+(view==='saved'?savedPage():calendarPage());
 else main.innerHTML = `${hero()}${catalogBar()}<section class="listing" aria-label="Каталог"><div id="results">${catalogResults()}</div></section>`;
}
const highlights = {
  cinema: [
    {
      id: 'decider',
      image: 'sky5',
      label: 'Новинка · Решатель',
      caption: 'Передавайте телефон по кругу и голосуйте тайно. Найдём кино, которое устроит всех.',
    },
    {
      id: 'c0',
      image: 'sky',
      label: 'Подборка недели',
      caption: 'Пять фильмов для вечера вдвоём, когда хочется укутаться в плед и забыть о времени.',
    },
    {
      id: 'r2',
      image: 'sky1',
      label: 'План для друзей',
      caption: 'Три повода наконец собраться. Выберите даты и отправьте план в общий чат.',
    },
    {
      id: 'c3',
      image: 'sky3',
      label: 'Детективы для компании',
      caption: 'Пять загадок для тех, кто всегда вычисляет преступника раньше детектива.',
    },
  ],
  table: [
    {
      id: 'k10',
      image: 'sky4',
      label: 'Готовим вместе',
      caption: 'Сколько вас за столом? Посчитаем продукты, подберём фильм и занятие на вечер.',
    },
    {
      id: 'k3',
      image: 'food3',
      label: 'К кино за 15 минут',
      caption: 'Без духовки и плиты. Лаваш, хрустящие овощи и немного творожного сыра.',
    },
    {
      id: 'k7',
      image: 'food7',
      label: 'На всю компанию',
      caption: 'Рис с золотой морковью и зирой. Время позвать друзей к большому столу.',
    },
  ],
  ideas: [
    {
      id: 'r1',
      image: 'sky2',
      label: 'План для двоих',
      caption: 'Выберите свободные дни, а мы предложим, как провести их вместе.',
    },
    {
      id: 'a17',
      image: 'idea17',
      label: 'С друзьями дома',
      caption:
        'По одной песне и истории с каждого. Начните домашний концерт с вытягивания афиши из чашки.',
    },
    {
      id: 'a13',
      image: 'idea13',
      label: 'Идея на выходные',
      caption: 'Захватите тёплый плед и чай. Уезжаем за город встречать закат у воды.',
    },
  ],
};
function hero() {
  const slides = highlights[view],
    current = scene[view];
  const slide = slides[current],
    item =
      slide.id === 'decider'
            ? choices
            : db[slide.id];
  const action = item.movies
    ? 'Открыть подборку'
    : item.items
      ? 'Открыть план'
      : item.ingredients
        ? 'Открыть рецепт'
        : 'Открыть идею';
  return `<section class="hero" aria-label="На вечер" aria-roledescription="Карусель">
    ${art(slide.image, 'hero-art ' + slide.image, 'fetchpriority="high"')}
    <div class="hero-sky" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="hero-copy" aria-live="polite">
      <div class="kicker"><span class="star" aria-hidden="true"></span>${slide.label}</div>
      <h1>${item.title}</h1>
      <p><span class="wide-copy">${slide.caption}</span>${slide.id === 'c0' ? '<span class="short-copy">Пять тёплых фильмов для вечера вдвоём под одним пледом.</span>' : ''}</p>
      <div class="hero-actions">${item === choices ? `<button class="btn gold" data-action="decide">${art('tickets')}Выбрать вместе</button>` : `<button class="btn gold" data-action="detail" data-id="${item.id}">${action}</button>${heart(item, 'glass')}`}</div>
    </div>
    <div class="pager">
      ${bare('slide', 'Предыдущая афиша', 'ChevronLeft', 'prev', 'glass')}
      <div class="dots">${slides.map((it, i) => `<button data-action="slide" data-id="${i}" aria-label="${(db[it.id] || choices).title}" aria-pressed="${i === current}"></button>`).join('')}</div>
      ${bare('slide', 'Следующая афиша', 'ChevronRight', 'next', 'glass')}
    </div>
  </section>`;
}
function showSlide(direction) {
  const index = scene[view],
    size = highlights[view].length;
  scene[view] =
    direction === 'next'
      ? (index + 1) % size
      : direction === 'prev'
        ? (index + size - 1) % size
        : Number(direction);
  const focus = root.activeElement?.matches('.pager button:focus-visible');
  $('.hero').outerHTML = hero();
  if (focus) $(`.pager [data-id="${direction}"]`).focus({ preventScroll: true });
}
function catalogBar() {
  return `<div class="catalog-heading"><h2>${labels[view]}</h2>${tools()}<button class="lucky" aria-label="Случайный выбор" data-action="random">${art('icon2')}<span>Случайный выбор</span></button></div>`;
}
function pill(name, key, title, active, symbol = '') {
  return `<button class="chip" data-action="${name}" data-id="${key}" aria-pressed="${active}">${symbol ? icon(symbol) : ''}${title}</button>`;
}
const mealTypes = { '': 'Все', Закуска: 'Закуски', Ужин: 'Ужин', 'К чаю': 'К чаю' };
function foodRow(f, other) {
  const chips = Object.entries(mealTypes)
    .map(([k, t]) => pill('type', k, t, k === f.kind))
    .join('');
  return `<div class="filterrow">
  <div class="tiny-filters">${chips}</div><div class="chips">${chips}<i class="divider"></i>
  ${pill('quick', 'length|30', 'До 30 минут', f.length === '30', 'Clock3')}
  ${pill('quick', 'equipment|Без плиты', 'Без плиты', f.equipment === 'Без плиты')}</div>
  <button class="mobile-die" data-action="random" aria-label="Случайный выбор">${art('icon2')}</button>
  <button class="adjust ${other ? 'filtered' : ''}" data-action="filters" aria-label="Фильтры">${icon('SlidersHorizontal')}<span>Фильтры</span>${other ? '<b>' + other + '</b>' : ''}</button></div>`;
}
function filterRow() {
  const f = filters[view];
  const other = Object.entries(f).filter(([k, v]) => v && !['kind', 'group'].includes(k)).length;
  if (view === 'table') return foodRow(f, other);
  const extra = [
    ['Идея', 'Идеи', 'Lightbulb'],
    ['План', 'Готовые планы', 'CalendarRange'],
  ];
  return `<div class="filterrow">
    <div class="tiny-filters">${['Все', 'Вдвоём', 'Друзья', 'Семья'].map((title, i) => pill('audience', Object.keys(audiences)[i], title, f.group === Object.keys(audiences)[i])).join('')}</div>
    <div class="chips">
      ${Object.entries(audiences)
        .map(([id, label], i) =>
          pill('audience', id, label, f.group === id, ['', 'Heart', 'Users', 'House'][i]),
        )
        .join('')}
      <i class="divider"></i>
      ${extra.map(([key, title, symbol]) => pill('type', key, title, f.kind === key, symbol)).join('')}
    </div>
    <button class="mobile-die" data-action="random" aria-label="Случайный выбор">${art('icon2')}</button>
      <button class="adjust ${other ? 'filtered' : ''}" data-action="filters" aria-label="Фильтры">${icon('SlidersHorizontal')}<span>Фильтры</span>${other ? `<b>${other}</b>` : f.kind ? '<i></i>' : ''}</button>
  </div>`;
}
function matchesAudience(item, f) {
  return f.group === 'all' || item.groups.includes(f.group);
}
function matchingFilms(item, f) {
  return item.movies.filter((m) => matchesMovie(m, f, state.watched));
}
function cinemaPool(f, items = audienceDeck) {
  return items.filter((m) => matchesMovie(m, f, state.watched));
}
function watchedButton(it) {
  const seen = state.watched.includes(it.id);
  return `<button class="watch-flag" data-action="watched" data-id="${it.id}" aria-pressed="${seen}">${icon('Check')}${seen ? 'Просмотрено' : 'Уже смотрели'}</button>`;
}
function posterCard(m) {
  const seen = state.watched.includes(m.id);
  return `<article class="cinema-poster">
   <button class="poster-open" data-action="detail" data-id="${m.id}">
   <span class="poster-box">${art(m.image, '', 'loading="lazy"')}
   ${!state.premium ? art('crown', 'tiny') : ''}
   ${seen ? `<span class="seen-label">${icon('Check')}Смотрели</span>` : ''}
   </span>
   <strong>${html(m.title)}</strong><span class="poster-compact">${m.year} · ${m.kind === 'Сериал' ? '~' : ''}${m.minutes} мин</span><span class="poster-compact">${m.format}</span><small>${m.year} · ${m.genre}</small>
   <small>${m.format} · ${m.kind === 'Сериал' ? '~' + m.minutes + ' мин' : m.time}</small>
   </button>
   ${heart(m, 'corner')}
  </article>`;
}
function cinemaListing() {
  const f = filters.cinema;
  const extra = Object.entries(f).filter(
    ([k, v]) => v && !['kind', 'query'].includes(k) && (k !== 'group' || v !== 'all'),
  ).length;
  return `<div class="movie-bar">
 <div role="group" aria-label="Вид каталога" class="view-tabs">
 <button data-action="movieView" data-id="shelves" aria-pressed="${cinemaMode === 'shelves'}">Подборки <b>${shelves.length}</b></button>
 <button data-action="movieView" data-id="posters" aria-pressed="${cinemaMode === 'posters'}">Все <b>${films.length}</b></button>
 </div>
 <button class="mobile-die" data-action="random" aria-label="Случайный выбор">${art('icon2')}</button>
 <label class="catalog-search">${icon('Search')}<input type="search" autocomplete="off" placeholder="Название, жанр или год" aria-label="Поиск по кино" value="${html(f.query)}"></label>
 <button class="adjust ${extra ? 'filtered' : ''}" data-action="filters" aria-label="Фильтры">${icon('SlidersHorizontal')}<span>Фильтры</span>${extra ? `<b>${extra}</b>` : ''}</button>
 </div>
 <div class="film-types">
 <div class="chips">
 ${Object.entries(formats)
   .map(([k, v]) =>
     k === 'Мультфильм'
       ? `<button class="chip" data-action="type" data-id="Мультфильм" aria-label="Мультфильмы" aria-pressed="${f.kind === k}"><span class="regular-label">Мультфильмы</span><span class="brief-label">Мультики</span></button>`
       : pill('type', k, v, f.kind === k),
   )
   .join('')}
 </div>
 <button class="ticket-link" data-action="decide">${art('tickets')}Решатель</button>
 <button class="mobile-die" data-action="random" aria-label="Случайный выбор">${art('icon2')}</button>
 </div>
 <div id="film-results">${movieResults()}</div>`;
}
function movieResults() {
  const f = filters.cinema;
  const posters = cinemaMode === 'posters',
    list = cinemaPool(f);
  if (f.query)
    list.sort(
      (a, b) =>
        Number(normalized(b.title)===normalized(f.query))*2 - Number(normalized(a.title)===normalized(f.query))*2 +
        Number(normalized(b.title).startsWith(normalized(f.query))) -
        Number(normalized(a.title).startsWith(normalized(f.query))),
    );
  const enabled = Object.entries(f).some(([k, v]) => v && (k !== 'group' || v !== 'all'));
  const tiles = posters ? [] : available();
  const countText =
    (posters ? '' : count(tiles.length, ['подборка', 'подборки', 'подборок']) + ' · ') +
    (f.kind && list.length ? describe({}, list) : titleCount(list.length));
  const info = enabled
    ? `<button class="link" data-action="reset">Сбросить ${icon('X')}</button>`
    : `<button class="link" data-action="quick" data-id="region|near">Россия, СССР и СНГ ${icon('ChevronRight')}</button>`;
  const caption = [
    f.group !== 'all' ? audiences[f.group] : '',
    areas[f.region] && f.region ? areas[f.region] : '',
    f.genre,
    f.length ? 'до ' + f.length + ' мин' : '',
    f.era ? eras.find((e) => e[0] === f.era)?.[1] : '',
    f.seen === 'only' ? 'Просмотренные' : f.seen ? 'Без просмотренных' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return `<div class="discovery film-stats"><span aria-live="polite">${countText}</span>${info}</div>
 ${caption ? `<button data-action="filters" class="refine">${caption}</button>` : ''}
 <div class="feed">
 ${
   !list.length
     ? empty(
         'Ничего не нашлось',
         'Попробуйте другое название или измените фильтры.',
         'Сбросить фильтры',
         'reset',
       )
     : posters
       ? `<div class="poster-grid">${list.slice(0, visibleCount).map(posterCard).join('')}</div>
 ${list.length > visibleCount ? `<div class="more-posters">${simple('showMore', `Показать ещё ${Math.min(list.length - visibleCount, 36)}`, 'secondary')}</div>` : ''}`
       : grid(tiles, true)
 }
 </div>`;
}
main.addEventListener('input', (e) => {
  if (!e.target.matches('.catalog-search input')) return;
  filters.cinema.query = e.target.value;
  visibleCount = 24;
  if (e.target.value.length) {
    cinemaMode = 'posters';
    main
      .querySelectorAll('.view-tabs button')
      .forEach((button) => button.setAttribute('aria-pressed', button.dataset.id === cinemaMode));
  }
  $('#film-results').innerHTML = movieResults();
});
function available() {
  const f = filters[view];
  if (view === 'cinema') return shelves.filter((s) => matchingFilms(s, f).length);
  if (view === 'table')
    return kitchen.filter(
      (k) =>
        (!f.kind || f.kind === k.category) &&
        (!f.equipment || f.equipment === k.equipment) &&
        (!f.length || k.minutes <= Number(f.length)),
    );
  const activities = ideas.filter(
    (a) =>
      matchesAudience(a, f) &&
      (!f.place || a.place === f.place) &&
      (!f.theme || a.theme === f.theme) &&
      (!f.cost || a.cost <= Number(f.cost)) &&
      (!f.length || a.minutes <= Number(f.length)),
  );
  const plans = routes.filter((r) => matchesAudience(r, f));
  if (f.kind === 'План') return plans;
  if (f.kind || f.cost || f.length || f.place || f.theme) return activities;
  return [...activities, ...plans];
}
function discovery(list, plans) {
  const f = filters[view];
  let note;
  if (view === 'table') note = count(list.length, ['рецепт', 'рецепта', 'рецептов']);
  else if (view === 'ideas') note = count(list.length, ['идея', 'идеи', 'идей']);

  if (view === 'ideas' && f.kind === 'План') note = count(plans.length, ['план', 'плана', 'планов']);
  const enabled = Object.entries(f).some(([k, v]) => v && k !== 'group');
  const ctl =
    view === 'ideas'
      ? `<button class="link" data-action="type" data-id="План">${f.kind === 'План' ? 'К идеям' : 'Готовые планы'} ${icon('ChevronRight')}</button>`
      : `<button class="link" data-action="pantry">Что есть дома? ${icon('ChevronRight')}</button>`;
  return `<div class="discovery"><span>${note}</span>${view === 'table' && enabled ? ctl : ''}${enabled ? '<button class="link" data-action="reset">Сбросить фильтры ' + icon('X') + '</button>' : ctl}</div>`;
}
function catalogResults() {
  if (view === 'cinema') return cinemaListing();
  const all = available();
  const list = all.filter((a) => !a.items);
  const plans = all.filter((a) => a.items);
  return (
    filterRow() +
    discovery(list, plans) +
    `<div class="feed">
    ${!all.length ? empty('Под эти условия ничего не нашлось', 'Измените один из фильтров или вернитесь ко всему каталогу.', 'Сбросить фильтры', 'reset') : ''}
    ${list.length ? grid(list, true) : ''}
    ${plans.length ? `<section class="plans ${list.length ? 'offset' : ''}"><h2>Планы на несколько вечеров</h2>${grid(plans)}</section>` : ''}
  </div>`
  );
}
function refreshCatalog() {
  const x = $('.chips')?.scrollLeft;
  $('#results').innerHTML = catalogResults();
  if ($('.chips')) $('.chips').scrollLeft = x || 0;
}
function grid(items, filtered = false) {
  return `<div class="grid">${items.map((it, i) => card(it, filtered, i)).join('')}</div>`;
}
function card(it, filtered, index) {

  const movies =
    it.movies && filtered && view === 'cinema' ? matchingFilms(it, filters[view]) : it.movies;
  const meta = describe(it, movies);
  const symbol = movies
    ? movies[0].kind === 'Сериал'
      ? 'Tv'
      : 'Film'
    : it.items
      ? 'CalendarDays'
      : 'Clock3';
  const group = filters[view]?.group;
  const tag =
    it.category ||
    it.place ||
    audiences[
      group && group !== 'all' && (it.movies || it.groups.includes(group)) ? group : it.groups[0]
    ];
  const lock = !state.premium;
  return `<article class="card">
    <button data-action="${filtered ? 'catalogItem' : 'detail'}" data-id="${it.id}" class="tile">
      <span class="cover">
        ${art(it.image, '', index > 3 ? 'loading="lazy"' : '')}
        ${lock ? `<span class="locked" aria-label="Premium">${art('crown')}</span>` : ''}
      </span>
      <strong>${it.title}</strong>
      <span class="meta">${icon(symbol)}${meta}<i class="${it.place ? 'where-dot' : ''}"></i><span class="${it.place ? 'where' : ''}">${tag}</span></span>
    </button>
    ${heart(it, 'corner')}
  </article>`;
}
function empty(title, text, label, action) {
  return `<section class="empty">${art('hostik-sm')}<h2>${title}</h2><p>${text}</p>
    <button class="btn primary" data-action="${action}">${label}</button></section>`;
}
function savedPage() {
  const list = state.saved.map((id) => db[id]);
  const options = [
    ['', 'Все'],
    ['Подборка', 'Подборки'],
    ['Фильм', 'Фильмы'],
    ['Сериал', 'Сериалы'],
    ['Идея', 'Идеи'],
    ['План', 'Планы'],
    ['Рецепт', 'Рецепты'],
  ].filter(([key]) => !key || list.some((it) => it.kind === key));
  if (!options.some(([k]) => k === savedKind)) savedKind = '';
  const shown = list.filter((it) => !savedKind || it.kind === savedKind);
  const cards = shown.filter((it) => !it.year),
    titles = shown.filter((it) => it.year);
  return `<div class="title-row"><h1>Избранное</h1></div>
    ${
      list.length
        ? `<div class="chips standalone">${options.map(([k, t]) => pill('savedKind', k, t, k === savedKind)).join('')}</div>`
        : empty(
            'Что оставим на вечер?',
            'Нажмите на сердечко у фильма, подборки или идеи, чтобы вернуться к ним позже.',
            'Выбрать на вечер',
            'browse',
          )
    }
    ${titles.length > 1 ? `<button class="decide-from saved-decide" data-action="decide" data-id="saved">${art('tickets')}Выбрать вместе из избранного ${icon('ChevronRight')}</button>` : ''}
    ${cards.length ? grid(cards) : ''}
    ${titles.length ? `<section class="saved-films ${cards.length ? 'offset' : ''}">${cards.length ? '<h2>Фильмы и сериалы</h2>' : ''}<div class="saved-list">${titles.map((it) => filmRow(it)).join('')}</div></section>` : ''}`;
}

function open(type, data = {}) {
  if(type === 'premium') return openPremium(lastCatalog);
  const current = stack.at(-1);
  if (current) current.scroll = panel.scrollTop;
  stack.push({ type, ...data });
  drawPanel();
}
function closePanel() {
  stack = [];
  panel.close();
  host.classList.remove('freeze');
  root.append(toastElement);
}
function back() {
  stack.pop();
  if (stack.length) drawPanel();
  else closePanel();
}
function drawPanel(keep = false) {
  const page = stack.at(-1);
  const previous = panel.scrollTop;
  const type = page.type;
  const body = {
    detail: () => {
      const it = db[page.id];
      return details(it, page.filtered);
    },
    products: () => productSheet(db[page.id]),
    pantry: () => pantrySheet(page),
    decide: () => decisionPage(page),
    inviteMovie: () => movieInvitation(db[page.id]),
    filters: filterSheet,

    search: () => searchSheet(page),
    random: () => randomSheet(db[page.id]),
    editor: editorSheet,
    date: () => dateSheet(page),
    pick: () => pickerSheet(page),
    event: () => eventSheet(eventById(page.uid)),
    share: () => shareSheet(page),
    remove: () => removeSheet(eventById(page.uid)),
  }[type]();
  if (!body) return;
  if (toastElement.parentNode === panel) root.append(toastElement);
  const floating = !!['detail', 'random', 'premium'].includes(type);
  panel.className = 'panel panel-' + type;
  panel.innerHTML = `<div class="tools ${floating ? 'float' : ''}">
    ${stack.length > 1 ? bare('back', 'Назад', 'ChevronLeft') : ''}
    ${bare('close', 'Закрыть', 'X')}
    </div>${body}`;
  if (!panel.open) {
    panel.showModal();
    host.classList.add('freeze');
  }
  panel.scrollTop = keep ? previous : page.scroll || 0;
  if (['search', 'pick'].includes(type) && !keep) {
    const field = panel.querySelector('input');
    if (field && (matchMedia('(min-width: 720px)').matches || type === 'search'))
      field.focus({ preventScroll: true });
  }
}
function openDetails(id, filtered = false) {
  open('detail', { id, filtered });
}
function titleBlock(label, title, text = '') {
  return `<div class="modal-title">${label ? `<div class="eyebrow">${label}</div>` : ''}<h2 id="modal-title">${title}</h2>${text ? `<p>${text}</p>` : ''}</div>`;
}
function detailHead(it, label) {
  return `<div class="detail-cover ${it.image.startsWith('sky') ? 'panorama' : ''}">
    ${art(it.image)}
    <div>${titleBlock(label, it.title)}</div>${heart(it, 'glass')}
  </div>`;
}
function gate(it) {
  return `<div class="gate">${art('crown')}<div><strong>Входит в Premium</strong>
    <p>${it.items ? 'Выберите даты и замените любую идею в плане.' : 'Откройте подборку с описаниями и добавляйте фильмы и сериалы в календарь.'}</p></div>
    <button class="btn primary" data-action="premium">Открыть</button></div>`;
}
function filmRow(it) {
  return `<article class="film-row">
    <button class="poster" data-action="detail" data-id="${it.id}" aria-label="Подробнее — ${html(it.title)}">${art(it.image, '', 'loading="lazy"')}</button>
    <div class="film-copy"><button class="row-title" data-action="detail" data-id="${it.id}">${it.title}</button><div class="meta">${describe(it)}</div><p>${it.text}</p></div>
    <div class="row-actions">${heart(it)}${bare('schedule', 'В календарь — ' + it.title, 'CalendarPlus', it.id, 'tint')}</div>
  </article>`;
}
function planBtn(it) {
  return `<button class="btn primary" data-action="schedule" data-id="${it.id}">${icon('CalendarPlus')}В календарь</button>`;
}
function filmInfo(it, buttons = true) {
  const url = filmURL(it);
  return `<div class="feature-film">
    ${art(it.image, 'poster')}
    <div class="focus-film">
      ${titleBlock(it.format + (it.country ? ' · ' + it.country : it.region === 'Мир' ? '' : ' · ' + it.region), it.title)}
      <div class="meta">${describe(it)}</div>
      <p>${it.text}</p>
      ${watchedButton(it)}<a class="source" target="_blank" rel="noopener noreferrer" href="${url}">На Кинопоиске ${icon('ExternalLink')}</a>
    </div>
  </div>${buttons ? `<div class="bar">${planBtn(it)}${heart(it, 'tint')}</div>` : ''}`;
}
function shelfRows(movies, q = '') {
  const list = cinemaPool({ query: q }, movies);
  return list.length ? list.map(filmRow).join('') : '<p class="none">В этой подборке совпадений нет.</p>';
}
function details(it, filtered) {
  if (it.year) {
    if (it.premium && !state.premium) return details(db[it.shelf], false);
    return `<div class="sheet single">${filmInfo(it)}</div>`;
  }
  if (it.ingredients) return mealDetails(it);
  const locked = it.premium && !state.premium;
  if (it.movies) {
    const movies = filtered && view === 'cinema' ? matchingFilms(it, filters.cinema) : it.movies;
    const body = locked
      ? `${gate(it)}<div class="sneak">${movies.map((f) => `<div>${art(f.image)}<span>${f.title}</span></div>`).join('')}</div>`
      : movies.length > 24
        ? `<div class="inside-shelf">${searchBox(stack.at(-1)?.q || '', 'Поиск в подборке')}</div><div class="shelf-hits">${shelfRows(movies, stack.at(-1)?.q)}</div>`
        : movies.map(filmRow).join('');
    return `${detailHead(it, describe(it, movies))}<div class="sheet inset"><p class="lead">${movies.length === it.movies.length ? it.text : 'Совпадений с фильтрами — ' + movies.length + ' из ' + it.movies.length + '.'}</p>
      ${movies.length !== it.movies.length ? '<button class="link" data-action="full">Показать всю подборку</button>' : ''}
      ${!locked && movies.length > 1 ? `<button class="decide-from" data-action="decide" data-id="${it.id}">${art('tickets')}Выбрать вместе из подборки ${icon('ChevronRight')}</button>` : ''}${body}</div>`;
  }
  if (it.items) {
    return `${detailHead(it, describe(it))}<div class="sheet inset"><p class="lead">${it.text}</p>
      <div class="lineup">${it.items.map((id, i) => mini(db[id], `Вечер ${i + 1}`, locked ? '' : 'detail')).join('')}</div>
      ${locked ? gate(it) : `<div class="bar"><button class="btn primary" data-action="plan" data-id="${it.id}">${icon('CalendarDays')}Выбрать даты</button></div>`}</div>`;
  }
  return `${detailHead(it, it.theme + ' · ' + it.place)}<div class="sheet inset">
    <div class="facts">${icon('Clock3')}${it.time}${icon('Wallet')}${price(it)}${it.cost ? ' на всех' : ''}</div>
    <p class="lead">${it.text}</p>
    <div class="supplies"><h3>${icon('ShoppingBasket')}Что понадобится</h3><p>${it.materials}</p></div>
    <section class="walk">${guide(it)}</section>${tipBox(it.tip, 'Другой вариант')}
    <div class="bar">${planBtn(it)}</div></div>`;
}

const keysByName = {
  'Крупный картофель': 'Картофель',
  'Спелые помидоры': 'Помидоры',
  'Тёплая вода': 'Вода',
  'Сухой творог': 'Творог',
  'Мука для обвалки': 'Мука',
  'Крупные яблоки': 'Яблоки',
  'Твёрдый сыр': 'Сыр',
  'Солёные огурцы': 'Солёный огурец',
};
function labelFor([name]) {
  return keysByName[name] || name;
}
const staples = [
  'Картофель',
  'Сыр',
  'Помидоры',
  'Мука',
  'Молоко',
  'Творог',
  'Сметана',
  'Яйца',
  'Лук',
  'Яблоки',
  'Чеснок',
  'Тонкий лаваш',
];
const pantryKeys = [
  ...new Set([
    ...staples,
    ...kitchen.flatMap((it) => it.ingredients.map(labelFor)).sort((a, b) => a.localeCompare(b, 'ru')),
  ]),
];
function matchesAtHome(it, list) {
  return it.ingredients.flatMap((row, index) => (list.includes(labelFor(row)) ? [index] : []));
}
function pantrySheet(page) {
  return `<div class="sheet pantry">${titleBlock('К столу', 'Что есть дома?', 'Отметьте продукты из холодильника и кухонного шкафа. Сначала покажем рецепты с наибольшим числом совпадений.')}
 ${searchBox(page.q, 'Найти продукт')}
 ${pantryBody(page)}
 </div>`;
}
function pantryBody(page) {
  const list = page.selected,
    q = normalized(page.q);
  const available = pantryKeys.filter((k) => normalized(k).includes(q) && !list.includes(k));
  const suggestions = page.all || q ? available : available.slice(0, 12);
  const entries = kitchen
    .map((it) => [it, matchesAtHome(it, list).length])
    .filter(([, n]) => n)
    .sort(
      ([a, x], [b, y]) => y - x || a.ingredients.length - b.ingredients.length || a.minutes - b.minutes,
    );
  const drawChip = (name) =>
    pill(
      'supply',
      pantryKeys.indexOf(name),
      name,
      list.includes(name),
      list.includes(name) ? 'Check' : '',
    );
  return `<section class="pantry-body">
 ${list.length ? `<div class="selection">${list.map(drawChip).join('')}<button class="link" data-action="emptyPantry">Сбросить</button></div>` : ''}
 <div class="suggestions">${suggestions.map(drawChip).join('') || '<p>Совпадений больше нет</p>'}
 ${!q && available.length > 12 ? `<button class="link" data-action="expandPantry">${page.all ? 'Свернуть' : 'Все продукты'} ${icon('ChevronRight')}</button>` : ''}</div>
 ${entries.length ? `<h3>Можно приготовить</h3>${entries.map(([it, n]) => mini(it, `${n === it.ingredients.length ? 'Всё есть' : 'Есть ' + n + ' из ' + it.ingredients.length} · ${it.time}`)).join('')}` : ''}
 </section>`;
}
function pantryChanges(n) {
  const page = stack.at(-1);
  if (n === 'empty') {
    page.selected = [];
    page.q = '';
    page.all = false;
  } else if (n === 'expand') {
    page.all = !page.all;
  } else {
    page.selected = toggleValue(page.selected, pantryKeys[Number(n)]);
    page.q = '';
    page.all = false;
  }
  $('.pantry input').value = page.q;
  $('.pantry-body').outerHTML = pantryBody(page);
  if (!page.all) panel.scrollTop = 0;
}
function pantryHint(it, checked) {
  const page = stack.at(-2);
  if (page?.type !== 'pantry') return '';
  const n = matchesAtHome(it, page.selected).filter((i) => !checked.includes(i)).length;
  return n
    ? `<button class="use-pantry" data-action="importSupply">${icon('Check')}Отметить из моих продуктов · ${n}</button>`
    : '';
}
function transferSupplies() {
  const it = db[stack.at(-1).id];
  const cart = basket(it);
  state.baskets[it.id] = {
    n: cart.n,
    checked: [...new Set([...cart.checked, ...matchesAtHome(it, stack.at(-2).selected)])],
  };
  commit();
  refreshPart('.shop', shopper(it));
}

function basket(it) {
  return (()=>{const b=state.baskets[it.id];return b && Number.isInteger(b.n) && b.n>=2 && b.n<=12 && Array.isArray(b.checked)?b:{ n: 4, checked: [] }})();
}
function toggleValue(items, value) {
  return items.includes(value) ? items.filter((t) => t !== value) : [...items, value];
}
function tipBox(tip, label) {
  return `<aside class="tip-box"><h3>${icon('Lightbulb')}${label}</h3><p>${tip}</p></aside>`;
}
function guide(it) {
  const marks = Array.isArray(state.progress[it.id]) ? state.progress[it.id] : [];
  const done = marks.length;
  const list = it.stages || it.steps.map((s) => ['', '', s]);
  return `<div class="guide-head"><h3>${it.ingredients ? 'Как приготовить' : 'Как провести вечер'}</h3>
 <button data-action="clearGuide" data-id="${it.id}" class="counter" ${done ? '' : 'disabled'} aria-label="Сбросить отметки шагов">${done ? icon('Undo2') : ''}${done} / ${list.length}</button></div>
 <ol class="guide">${list
   .map(([mins, h, desc], i) => {
     const marked = marks.includes(i);
     return `<li><button type="button" class="guide-stage" data-id="${i}" data-action="stage" aria-pressed="${marked}"><span class="step-bullet">${marked ? icon('Check') : i + 1}</span>
 <span>${h ? `<span class="stage-label"><b>${h}</b><small>${mins} мин</small></span>` : ''}<span class="stage-txt">${desc}</span></span></button></li>`;
   })
   .join('')}</ol>`;
}
function buyList(it, remainingOnly = true) {
  const { n, checked } = basket(it);
  const rows = it.ingredients
    .map((ing, i) => (checked.includes(i) && remainingOnly ? null : `• ${ing[0]} — ${amount(ing, n)}`))
    .filter(Boolean);
  return (
    `«${it.title}» на ${n} ${n === 2 || n === 3 || n === 4 ? 'человека' : 'человек'}\n` +
    (rows.length ? rows.join('\n') : 'Все продукты уже есть.')
  );
}
function shopper(it) {
  const { n, checked } = basket(it);
  const done = checked.length;
  return `<section class="shop">
 <div class="serving"><h3>${icon('UsersRound')}Сколько вас?</h3>
 <div class="adjustment"><button data-action="servings" data-id="-1" aria-label="Уменьшить порции" ${n <= 2 ? 'disabled' : ''}>−</button>
 <output aria-live="polite">${n}</output><button data-action="servings" data-id="1" aria-label="Увеличить порции" ${n >= 12 ? 'disabled' : ''}>${icon('Plus')}</button></div></div>
 ${pantryHint(it, checked)}<div class="shopping-heading"><strong>Список покупок</strong><span>${done} из ${it.ingredients.length}</span></div>
 <div class="shopping-meter"><i style="width:${(done / it.ingredients.length) * 100}%"></i></div>
 <ul>${it.ingredients.map((row, i) => `<li><button data-action="checkProduct" data-id="${i}" aria-pressed="${checked.includes(i)}"><span class="box">${icon('Check')}</span><span>${row[0]}</span><b>${amount(row, n)}</b></button></li>`).join('')}</ul>
 ${['k15', 'k24'].includes(it.id) && n % 2 ? '<p class="shop-note">Для половины яйца взбейте одно и отлейте половину смеси.</p>' : ''}
 <div class="shop-cta">${done === it.ingredients.length ? '<strong>Всё есть, можно готовить!</strong>' : simple('products', icon('Share2') + (done ? 'Что осталось купить' : 'Поделиться списком'), 'secondary', it.id)}
 ${done ? `<button class="link" data-action="clearBasket">Сбросить</button>` : ''}</div>
 </section>`;
}
function mealDetails(it) {
  return `${detailHead(it, it.category + ' · ' + it.time)}<div class="sheet inset recipe-sheet">
 <div class="meal-top"><div class="facts">${icon('ShoppingBasket')}${it.equipment}</div>${planBtn(it)}</div>
 <p class="lead">${it.text}</p>
 ${shopper(it)}
 <section class="walk">${guide(it)}</section>${tipBox(it.tip, 'Кстати')}
 <section class="pairing"><h3>На этот же вечер</h3>${it.pairs.map((id) => mini(db[id], (db[id].year ? 'Посмотреть' : 'Попробовать') + ' · ' + db[id].time)).join('')}</section>
 <div class="bar">${simple('schedule', icon('CalendarPlus') + 'Собрать вечер', 'primary', it.id)}</div></div>`;
}
function optionsOnDate(it, page) {
  const extras = it.pairs.filter((id) => !db[id].premium || state.premium);
  return `<div class="on-date"><h3>Добавить в тот же день</h3>
 ${extras.map((id) => `<button class="extra" data-action="extra" data-id="${id}" aria-pressed="${page.extras.includes(id)}">${art(db[id].image)}<span><small>${db[id].kind} · ${db[id].time}</small><b>${db[id].title}</b></span><i class="box">${icon('Check')}</i></button>`).join('')}</div>`;
}
function productSheet(it) {
  return `<div class="sheet">${titleBlock('К столу', 'Список покупок', 'В списке только то, что ещё предстоит купить. Перед отправкой можно распределить покупки по друзьям.')}
 <textarea class="invitation" aria-label="Список покупок" rows="10">${html(buyList(it))}</textarea>
 <div class="bar">${simple('copy', icon('Copy') + 'Скопировать', navigator.share ? 'secondary' : 'primary')}${navigator.share ? simple('send', icon('Share2') + 'Отправить') : ''}</div></div>`;
}
function refreshPart(sel, markup) {
  const button = root.activeElement;
  const target = button?.dataset?.action;
  const id = button?.dataset?.id || '';
  $(sel).outerHTML = markup;
  const ref = [...panel.querySelectorAll('button[data-action]')].find(
    (el) => el.dataset.action === target && (el.dataset.id || '') === id,
  );
  if (ref && !ref.disabled) ref.focus({ preventScroll: true });
}
function changeBasket(step = 0, index = null) {
  const it = db[stack.at(-1).id],
    cart = basket(it);
  let checked = index !== null ? toggleValue(cart.checked, Number(index)) : [];
  if (step && cart.checked.length) toast('Количество изменилось. Проверьте продукты заново');
  state.baskets[it.id] = { n: Math.max(2, Math.min(12, cart.n + step)), checked };
  commit();
  refreshPart('.shop', shopper(it));
}
function changeStage(i) {
  const it = db[stack.at(-1).id];
  const marks = (state.progress[it.id] =
    i === undefined ? [] : toggleValue(state.progress[it.id] || [], Number(i)));
  commit();
  refreshPart('.walk', `<section class="walk">${guide(it)}</section>`);
  if (marks.length === 4)
    toast(it.ingredients ? 'Готово! Приятного аппетита' : 'Все четыре шага пройдены');
}

function filterValues(key, title, choices) {
  return `<fieldset><legend>${title}</legend><div class="option-chips">${choices.map(([v, t]) => pill('filter', key + '|' + v, t, filterDraft[key] === v)).join('')}</div></fieldset>`;
}
function filterSheet() {
  const cinema = view === 'cinema';
  const f = filterDraft;
  const genres = [...new Set(films.map((f) => f.genre))];
  if (view === 'table')
    return `<div class="sheet">${titleBlock('', 'Фильтры')}
    ${filterValues('kind', 'Что приготовить', Object.entries(mealTypes))}
    ${filterValues('equipment', 'Способ приготовления', [['', 'Любой'], ...['Без плиты', 'Сковорода', 'Духовка', 'Плита'].map((x) => [x, x])])}
    ${filterValues('length', 'Время на кухне', [
      ['', 'Любое'],
      ['15', 'До 15 минут'],
      ['30', 'До 30 минут'],
      ['60', 'До часа'],
    ])}
    <div class="bar">${simple('clearFilters', 'Сбросить', 'secondary')}${simple('apply', 'Показать')}</div></div>`;
  const fields = cinema
    ? filterValues('region', 'Страны', Object.entries(areas)) +
      filterValues('genre', 'Жанр', [
        ['', 'Любой'],
        ...genres.filter((s) => s !== 'Анимация').map((s) => [s, s]),
      ]) +
      filterValues('length', 'Длительность фильма или серии', [
        ['', 'Любая'],
        ['30', 'До 30 мин'],
        ['60', 'До часа'],
        ['90', 'До 1 ч 30 мин'],
        ['120', 'До 2 часов'],
      ]) +
      filterValues('era', 'Год выхода', eras) +
      filterValues('seen', 'История просмотров', [
        ['', 'Все'],
        ['hide', 'Скрыть просмотренные'],
        ['only', 'Только просмотренные'],
      ])
    : filterValues('theme', 'Тема', [
        ['', 'Любая'],
        ...[...new Set(ideas.map((a) => a.theme))]
          .sort((a, b) => a.localeCompare(b, 'ru'))
          .map((s) => [s, s]),
      ]) +
      filterValues('place', 'Где', [
        ['', 'Где угодно'],
        ['Дома', 'Дома'],
        ['На улице', 'На улице'],
        ['В городе', 'В городе'],
      ]) +
      filterValues('cost', 'Примерный бюджет на всех', [
        ['', 'Любой'],
        ['0', 'Без затрат'],
        ['500', 'До 500 ₽'],
        ['1000', 'До 1 000 ₽'],
      ]) +
      filterValues('length', 'Длительность', [
        ['', 'Любая'],
        ['40', 'До 40 минут'],
        ['60', 'До часа'],
      ]);
  return `<div class="sheet">${titleBlock('', 'Фильтры')}
    ${filterValues('group', 'С кем', Object.entries(audiences))}
    ${filterValues(
      'kind',
      'Формат',
      cinema
        ? [...Object.entries(formats)]
        : [
            ['', 'Все'],
            ['Идея', 'Одна встреча'],
            ['План', 'Готовые планы'],
          ],
    )}
    ${f.kind === 'План' ? '' : fields}
    <div class="bar">${simple('clearFilters', 'Сбросить', 'secondary')}${simple('apply', 'Показать', 'primary')}</div>
    </div>`;
}
function simple(action, text, cls = 'primary', id = '') {
  return `<button class="btn ${cls}" data-action="${action}" data-id="${id}">${text}</button>`;
}
function changeFilter(pair) {
  const [key, value] = pair.split('|');
  filterDraft[key] = value;
  if (key === 'kind' && value === 'План')
    Object.assign(filterDraft, { cost: '', place: '', length: '', theme: '' });

  drawPanel(true);
}
function mini(item, note, action = 'detail', selected) {
  const tag = action ? 'button' : 'div';
  return `<${tag} class="mini" ${selected !== undefined ? `aria-pressed="${selected >= 0}"` : ''} ${action ? `data-action="${action}" data-id="${item.id}"` : ''}>
    ${art(item.image, item.year ? 'movie-thumb' : '', 'loading="lazy"')}
    <span><small>${note}</small><strong>${item.title}</strong></span>
    ${!state.premium ? art('crown', 'tiny') : ''}
    ${selected === undefined ? '' : `<b class="position">${selected < 0 ? icon('Plus') : selected + 1}</b>`}
  </${tag}>`;
}
function searchBox(value, placeholder) {
  return `<label class="findbox">${icon('Search')}<input type="search" autocapitalize="off" autocomplete="off" placeholder="${placeholder}" aria-label="${placeholder}" value="${html(value)}"></label>`;
}
const normalized = (s) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^a-zа-я0-9]/g, '');
function searchSheet(page) {
  return `<div class="sheet">${titleBlock('', 'Поиск')}${searchBox(page.q, 'Фильм, идея или рецепт')}
    <div class="matches">${searchResults(page)}</div></div>`;
}
function searchResults(page) {
  const key = normalized(page.q);
  const picking = page.type === 'pick';
  const base = picking
    ? [...ideas, ...films, ...kitchen]
    : [...shelves, ...routes, ...films, ...ideas, ...kitchen];
  const results = base.filter((it) => {
    if (picking && ((it.premium && !state.premium) || it.id === page.skip)) return false;
    if (picking && page.section === 'saved' && !state.saved.includes(it.id)) return false;
    if (picking && !key && page.section === 'movies' && !it.year) return false;
    if (picking && !key && page.section === 'ideas' && !it.place) return false;
    if (picking && !key && page.section === 'table' && !it.ingredients) return false;
    return normalized(
      [
        it.title,
        it.movieTitle,
        it.dish,
        it.genre,
        it.format,
        it.country,
        it.kind,
        it.year,
        it.place,
        it.category,
        it.equipment,
        it.region,
        it.theme,
        it.ingredients?.map((x) => x[0]).join(' '),
        it.materials,
      ]
        .filter(Boolean)
        .join(' '),
    ).includes(key);
  });
  if (key)
    results.sort(
      (a, b) => Number(normalized(b.title)===key)*2 - Number(normalized(a.title)===key)*2 + Number(normalized(b.title).includes(key)) - Number(normalized(a.title).includes(key)),
    );
  let items = results;
  if (!picking && !key) items = [db.a17, db.c15, db.k10, db.m14, db.r5];
  return `${picking ? '' : `<h3>${key ? 'Результаты' : 'Может понравиться'}</h3>`}
    ${
      items
        .slice(0, page.limit || 48)
        .map((it) =>
          mini(
            it,
            (it.format || it.kind) + ' · ' + describe(it),
            picking ? 'pick' : 'detail',
            page.bundle?.indexOf(it.id),
          ),
        )
        .join('') ||
      `<p class="none">${page.section === 'saved' && !key ? 'Сначала добавьте кино, рецепт или идею в избранное.' : 'Ничего не нашли. Попробуйте другое название.'}</p>`
    }${items.length > (page.limit || 48) ? `<div class="more-posters">${simple('moreMatches', 'Показать ещё', 'secondary')}</div>` : ''}`;
}
function randomCandidates() {
  const list = available().filter((i) => state.premium || !i.premium);
  return view === 'cinema' ? cinemaPool(filters.cinema).filter((m) => state.premium || !m.premium) : list;
}
function chooseRandom() {
  const page = stack.at(-1);
  const list = randomCandidates();
  if (!list.length) {
    if (available().length) open('premium');
    else toast('Измените фильтры, чтобы сделать выбор');
    return;
  }
  const candidates = list.length > 1 ? list.filter((i) => i.id !== page?.id) : list;
  const item = candidates[Math.floor(Math.random() * candidates.length)];
  if (page?.type === 'random') {
    page.id = item.id;
    drawPanel();
  } else open('random', { id: item.id });
}
function randomSheet(it) {
  return `<div class="sheet single"><div class="random-title">${art('icon2')}Случайный выбор</div>
    ${it.year ? filmInfo(it, false) : `<div class="random-art">${art(it.image)}</div>${titleBlock(describe(it), it.title, it.text)}`}
    <div class="bar">${it.year ? planBtn(it) : simple('detail', 'Подробнее', 'primary', it.id)}
      ${randomCandidates().length > 1 ? simple('random', icon('Shuffle') + 'Ещё раз', 'secondary') : ''}${heart(it, 'tint')}</div>
  </div>`;
}

const eventById = (uid) => state.events.find((evt) => evt.uid === uid);
const uid = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
let weekends = false;
function calendarGrid(which, visible, dates = [], onlyWeekend = false) {
  const first = month(visible);
  const start = add(first, -weekDay(first));
  const total = Math.ceil((Number(add(month(first, 1), -1).slice(-2)) + weekDay(first)) / 7) * 7;
  const now = today();
  const inPage = which === 'page';
  const cells = Array.from({ length: total }, (_, i) => {
    const date = add(start, i);
    if (month(date) !== first) return `<div class="blank"></div>`;
    const active = dates.includes(date);
    const n = dates.indexOf(date);
    const wk = weekDay(date) > 4;
    const events = state.events.filter((ev) => ev.date === date);
    const disabled = (!inPage && date < now) || (onlyWeekend && !wk);
    const names = events.map((ev) => db[ev.id].title).join(', ');
    return `<button class="day ${date === now ? 'today' : ''} ${wk ? 'weekend' : ''} ${events.length ? 'busy' : ''}" data-action="day" data-id="${date}"
      aria-label="${longDate(date)}${names ? ', ' + html(names) : ''}" aria-pressed="${active}" ${disabled ? 'disabled' : ''}>
        <span>${Number(date.slice(-2))}</span>
        ${!inPage && active && dates.length > 1 ? `<b>${n + 1}</b>` : ''}
        ${inPage && events.length ? `<span class="event-label ${events.every((e) => e.done) ? 'finished' : ''}">${html(db[events[0].id].title)}</span>` : ''}
        ${inPage && events.length > 1 ? `<small>+${events.length - 1}</small>` : ''}
      </button>`;
  }).join('');
  return `<section class="month ${inPage ? 'full' : ''}">
    <div class="month-controls">
      <h3>${monthName(first)}</h3>
      <div>${inPage ? '<button class="today-btn" data-action="today">Сегодня</button>' : ''}
        ${!inPage && first <= month(now) ? `<button class="bare" disabled aria-label="Предыдущий месяц">${icon('ChevronLeft')}</button>` : bare('month', 'Предыдущий месяц', 'ChevronLeft', 'prev')}
        ${bare('month', 'Следующий месяц', 'ChevronRight', 'next')}
      </div>
    </div>
    <div class="days">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<div class="weekday">${d}</div>`).join('')}${cells}</div>
  </section>`;
}
function agendaEvents() {
  return state.events.filter(
    (ev) => (!weekends || weekDay(ev.date) > 4) && (focusDay ? ev.date === focusDay : ev.date >= today()),
  );
}
function eventDate(date) {
  return longDate(date) + (date.slice(0,4) === today().slice(0,4) ? '' : ' ' + date.slice(0,4));
}
function calendarPage() {
  const upcoming = agendaEvents();
  const rows = upcoming
    .map((ev) => {
      const it = db[ev.id];
      return `<article class="event ${ev.done ? 'done' : ''}">
      <button data-action="event" data-id="${ev.uid}">
        ${art(it.image, it.year ? 'movie-thumb' : '')}
        <span><small>${eventDate(ev.date)}${ev.at ? ' · ' + ev.at : ''}</small><b>${it.title}</b><span>${ev.done ? 'Провели вечер' : it.time}</span></span>
      </button>${bare('done', ev.done ? 'Снять отметку' : 'Отметить выполненным', 'Check', ev.uid)}
    </article>`;
    })
    .join('');
  const caption = focusDay ? longDate(focusDay) : weekends ? 'Планы на выходные' : 'Ближайшие вечера';
  const agendaEmpty = focusDay
    ? 'На этот день планов пока нет'
    : weekends
      ? 'Выходные пока свободны'
      : 'Запланируйте первый вечер';
  const addToDate = focusDay && focusDay >= today();
  return `<div class="title-row">
    <h1>Календарь</h1>
    <div class="row">${upcoming.length ? bare('share', 'Поделиться планами', 'Share2', '', 'round') : ''}
    ${simple('add', icon('Plus') + 'Добавить', 'primary')}</div>
  </div>
  <div class="calendar-layout">
    <div class="month-wrap">
      ${calendarGrid('page', monthView, focusDay ? [focusDay] : [], weekends)}
      <div class="month-footer">
        <button role="switch" aria-checked="${weekends}" class="switch" data-action="weekends"><span></span>Только выходные</button>
        ${upcoming.length ? simple('export', icon('Download') + ' Скачать .ics', 'quiet') : ''}
      </div>
    </div>
    <section class="agenda">
      <div class="cap"><h2>${caption}</h2>${focusDay ? bare('unfocus', 'Все планы', 'X') : ''}</div>
      ${
        rows ||
        `<div class="agenda-empty">${art('icon3')}<h3>${agendaEmpty}</h3>
      ${addToDate || !focusDay ? simple(addToDate ? 'add' : 'build', addToDate ? 'Выбрать занятие' : 'Собрать план', 'secondary') : simple('unfocus', 'К ближайшим вечерам', 'secondary')}</div>`
      }
      ${rows && addToDate ? simple('add', icon('Plus') + 'Ещё на этот день', 'quiet') : ''}
    </section>
  </div>
  <p class="calendar-storage">${sessionOnly
    ? 'Браузер не сохраняет изменения. Скачайте планы до выхода из раздела.'
    : 'Планы хранятся только в этом браузере. Чтобы добавить их в календарь телефона или компьютера, скачайте и откройте файл .ics.'}</p>
  <section class="offset calendar-plans">
      <div class="cap"><h2>Планы на несколько вечеров</h2>${simple('build', icon('Plus') + 'Свой план', 'secondary')}</div>
      ${grid(routes)}
    </section>`;
}

function goToDay(date, focus = true) {
  monthView = month(date);
  focusDay = focus ? date : '';
  weekends = false;
  closePanel();
  if (view === 'calendar') {
    render();
    scroll.scrollTo(0, 0);
  } else navigate('calendar');
}
function startDay() {
  const now = today();
  if (view !== 'calendar') return now;
  const start = focusDay || monthView;
  const date = start >= now ? start : now;
  return weekends ? schedule(date, 1, 'weekend')[0] : date;
}
function openDate(id, ev) {
  const date = ev?.date >= today() ? ev.date : startDay();
  open('date', { id, uid: ev?.uid, date, month: month(date), extras: [] });
}
function dateSheet(page) {
  const it = db[page.id],
    ev = eventById(page.uid);
  return `<div class="sheet">${titleBlock('', ev ? 'Перенести вечер' : 'Добавить в календарь')}
    ${mini(it, describe(it), '')}
    ${calendarGrid('one', page.month, [page.date])}
    ${it.ingredients && !ev ? optionsOnDate(it, page) : ''}
    <div class="bar">${simple('confirmDate', (ev ? 'Перенести на ' : page.extras.length ? 'Добавить всё на ' : 'Добавить на ') + shortDate(page.date))}</div>
  </div>`;
}
function addToCalendar(page) {
  const { id, date } = page;
  if (date < today()) return toast('Выберите будущую дату');
  const ev = eventById(page.uid);
  if (!ev && page.extras?.length) {
    const fresh = [id, ...page.extras].filter(
      (x) => !state.events.some((e) => e.id === x && e.date === date),
    );
    if (!fresh.length) return toast('Этот вечер уже есть в календаре');
    for (const x of fresh) state.events.push({ id: x, date, uid: uid(), done: false });
    commit();
    goToDay(date);
    toast('Вечер собран на ' + shortDate(date));
    return;
  }
  if (state.events.some((other) => other !== ev && other.date === date && other.id === id))
    return toast('Уже есть в календаре на эту дату');
  if (ev) {
    ev.date = date;
    ev.done = false;
  } else state.events.push({ id, date, uid: uid(), done: false });
  commit();
  goToDay(date);
  toast((ev ? 'Перенесли на ' : 'В календаре на ') + shortDate(date));
}
function startPlan(route) {
  if (route?.premium && !state.premium) return open('premium');
  const dates = schedule(
    startDay(),
    route.items.length,
    weekends && view === 'calendar' ? 'weekend' : 'daily',
  );
  draft = {
    title: route.title,
    ids: [...route.items],
    mode: weekends && view === 'calendar' ? 'weekend' : 'daily',
    month: month(dates[0]),
    dates,
  };
  open('editor');
}
function switchMode(mode) {
  if (mode === draft.mode) return;
  const first = draft.dates[0] || today();
  const dates = mode === 'manual' ? [] : schedule(first, draft.ids.length, mode);
  Object.assign(draft, { mode, dates, month: month(dates[0] || first) });
  drawPanel(true);
}
function editorSheet() {
  const { dates, ids, mode } = draft;
  const total = ids.length;
  const custom = mode === 'manual';
  const hint = custom
    ? `Отметьте даты · ${dates.length} из ${total}`
    : mode === 'weekend'
      ? 'Выберите первую субботу или воскресенье'
      : 'Выберите дату первого вечера';
  const lineup = ids
    .map((id, i) => {
      const it = db[id];
      return `<div class="edit-row">
      ${mini(it, `День ${i + 1} · ${dates[i] ? longDate(dates[i]) : 'Выберите дату'}`)}
      ${bare('swap', 'Заменить занятие', 'Replace', i, 'tint')}
    </div>`;
    })
    .join('');
  return `<div class="sheet">${titleBlock('План на ' + evenings(total), draft.title)}
    <div class="segments">${[
      ['daily', 'Каждый день'],
      ['weekend', 'По выходным'],
      ['manual', 'Свои даты'],
    ]
      .map(([key, title]) => pill('mode', key, title, mode === key))
      .join('')}</div>
    <div class="hint">${hint}${custom && dates.length ? '<button class="link" data-action="clearDays">Очистить</button>' : ''}</div>
    ${calendarGrid('plan', draft.month, dates, mode === 'weekend')}
    <div class="lineup">${lineup}</div>
    <div class="bar sticky"><button class="btn primary" data-action="savePlan" ${dates.length !== total ? 'disabled' : ''}>${icon('CalendarPlus')}В календарь · ${evenings(total)}</button></div></div>`;
}
function selectDate(date) {
  const page = stack.at(-1);
  if (!page) {
    focusDay = focusDay === date ? '' : date;
    render();
    if (focusDay && matchMedia('(max-width:760px)').matches)
      $('.agenda').scrollIntoView({ block: 'nearest' });
    return;
  }
  if (page.type === 'date') page.date = date;
  else if (draft.mode !== 'manual') draft.dates = schedule(date, draft.ids.length, draft.mode);
  else if (draft.dates.includes(date)) draft.dates = draft.dates.filter((d) => d !== date);
  else if (draft.dates.length < draft.ids.length) draft.dates = [...draft.dates, date].sort();
  else return toast('Снимите отметку с одной из выбранных дат');
  drawPanel(true);
}
function changeMonth(dir) {
  const step = dir === 'prev' ? -1 : 1;
  const page = stack.at(-1);
  if (!page) {
    monthView = month(monthView, step);
    focusDay = '';
    render();
  } else {
    const current = page.type === 'editor' ? draft : page;
    current.month = month(current.month, step);
    drawPanel(true);
  }
}
function savePlan() {
  if (draft.dates.length !== draft.ids.length) return;
  if (draft.dates[0] < today()) return toast('Выберите новые даты');
  const fresh = draft.ids
    .map((id, i) => ({ id, date: draft.dates[i], uid: uid(), done: false }))
    .filter((ev) => !state.events.some((other) => ev.id === other.id && ev.date === other.date));
  state.events.push(...fresh);
  commit();
  goToDay(draft.dates[0], false);
  toast(
    fresh.length
      ? 'Добавлено в календарь · ' + evenings(fresh.length)
      : 'Эти встречи уже есть в календаре',
  );
}
function pickerSheet(page) {
  return `<div class="sheet ${page.bundle ? 'builder' : ''}">${page.bundle ? titleBlock('', 'Свой план', 'Выбирайте идеи, рецепты и кино в том порядке, в котором хотите провести вечера.') : titleBlock('', page.swap !== undefined || page.uid ? 'Заменить занятие' : 'Выбрать на вечер')}
    ${searchBox(page.q, 'Название или жанр')}
    <div class="segments">${[
      ['ideas', 'Идеи'],
      ['movies', 'Кино'],
      ['table', 'К столу'],
      ['saved', 'Избранное'],
    ]
      .map(([id, t]) => pill('pickType', id, t, page.section === id))
      .join('')}</div>
    <div class="matches">${searchResults(page)}</div>
    ${page.bundle ? `<div class="bar" id="build-summary">${buildSummary(page.bundle)}</div>` : ''}
  </div>`;
}
function buildSummary(ids) {
  return `<button class="btn primary" data-action="buildDates" ${ids.length ? '' : 'disabled'}>${icon('CalendarDays')}Выбрать даты${ids.length ? ' · ' + evenings(ids.length) : ''}</button>`;
}
function picker(options = {}) {
  open('pick', { section: 'ideas', q: '', ...options });
}
function pick(id) {
  const page = stack.at(-1);
  if (page.bundle) {
    const ids = page.bundle;
    if (ids.includes(id)) ids.splice(ids.indexOf(id), 1);
    else ids.push(id);
    const list = $('.matches');
    const scroll = list.scrollTop;
    list.innerHTML = searchResults(page);
    list.scrollTop = scroll;
    $('#build-summary').innerHTML = buildSummary(ids);
    return;
  }
  if (page.swap !== undefined) {
    draft.ids[page.swap] = id;
    back();
  } else if (page.uid) {
    const ev = eventById(page.uid);
    if (state.events.some((x) => x.id === id && x.date === ev.date)) return toast('Уже есть на эту дату');
    ev.id = id;
    ev.done = false;
    delete ev.guests;
    if (ev.at) ev.minutes = db[id].minutes;
    commit();
    closePanel();
    render();
    toast('Занятие заменено');
  } else openDate(id);
}
function eventSheet(ev) {
  const it = db[ev.id];
  return `<div class="sheet">${titleBlock(eventDate(ev.date) + (ev.at ? ' · ' + ev.at : ''), it.title)}
    <button class="appointment" data-action="detail" data-id="${it.id}">
      ${art(it.image)}<span>${describe(it)}</span>${icon('ChevronRight')}
    </button>
    <p class="lead">${it.text}</p>
    <div class="event-tools">
      ${simple('done', icon(ev.done ? 'Undo2' : 'Check') + (ev.done ? 'Снять отметку' : 'Провели вечер'), 'primary', ev.uid)}
      ${simple('move', icon('CalendarDays') + 'Перенести', 'secondary', ev.uid)}
      ${simple('reassign', icon('Replace') + 'Заменить', 'secondary', ev.uid)}
      ${simple('share', icon('Share2') + 'Поделиться', 'secondary', ev.uid)}
    </div>
    ${simple('askRemove', icon('Trash2') + 'Удалить из календаря', 'quiet danger', ev.uid)}
  </div>`;
}
function removeSheet(ev) {
  return `<div class="sheet">${titleBlock('', 'Убрать из календаря?', db[ev.id].title + ' · ' + eventDate(ev.date))}
    <div class="bar">${simple('back', 'Отмена', 'secondary')}${simple('remove', 'Убрать', 'primary', ev.uid)}</div>
  </div>`;
}
function changeEvent(action, uid) {
  if (action === 'done') {
    const ev = eventById(uid);
    ev.done = !ev.done;
  } else state.events = state.events.filter((ev) => ev.uid !== uid);
  if (panel.open) closePanel();
  commit();
  render();
  if (action === 'remove') toast('Убрали из календаря');
}
function shareSheet(page) {
  const list = page.uid ? [eventById(page.uid)] : agendaEvents();
  const lines = list.map((ev) => {
    const it = db[ev.id];
    const details = it.year ? ' (' + it.year + ')' : ' · ' + it.time;
    return [
      eventDate(ev.date) + (ev.at ? ' · ' + ev.at : '') + ' — ' + it.title + details,
      it.ingredients ? buyList(it) : it.materials,
    ]
      .filter(Boolean)
      .join('\n');
  });
  const text = 'Давайте соберёмся!\n\n' + lines.join('\n\n') + '\n\nGameNight Host';
  return `<div class="sheet">${titleBlock('', 'Поделиться планами')}
    <textarea class="invitation" aria-label="Приглашение" rows="8">${html(text)}</textarea>
    <div class="bar">${simple('copy', icon('Copy') + 'Скопировать', navigator.share ? 'secondary' : 'primary')}${navigator.share ? simple('send', icon('Share2') + 'Отправить') : ''}</div>
    ${simple('export', icon('Download') + 'Скачать календарь .ics', 'quiet', page.uid || '')}
  </div>`;
}
async function share(action) {
  const field = $('.invitation');
  try {
    if (action === 'copy') {
      await navigator.clipboard.writeText(field.value);
      toast(stack.at(-1).type === 'products' ? 'Список скопирован' : 'Приглашение скопировано');
    } else await navigator.share({ text: field.value });
  } catch (e) {
    if (e.name !== 'AbortError') {
      field.focus();
      field.select();
      toast('Скопируйте выделенный текст');
    }
  }
}

function startDecision(id) {
  const shelf = db[id]?.movies ? db[id] : null;
  const fromCatalog = view === 'cinema' && (!shelf || stack.at(-1)?.filtered);
  const f = fromCatalog ? { ...filters.cinema } : emptyFilters();
  if (id === 'saved' && ['Фильм', 'Сериал'].includes(savedKind)) f.savedFormat = savedKind;
  if (shelf && stack.at(-1)?.q) f.query = stack.at(-1).q.trim();
  f.seen ||= 'hide';
  if (state.premium === false && shelf?.premium) return open('premium');
  open('decide', {
    phase: 'setup',
    people: 2,
    f,
    shelf,
    source: shelf ? 'shelf' : id === 'saved' ? 'saved' : 'all',
    deck: [],
  });
}
function decisionPool(page) {
  const items =
    page.source === 'shelf'
      ? page.shelf.movies
      : page.source === 'saved'
        ? films.filter(
            (m) => state.saved.includes(m.id) && (!page.f.savedFormat || m.kind === page.f.savedFormat),
          )
        : films;
  return cinemaPool(page.f, items).filter((m) => !m.premium || state.premium);
}
function selectField(name, label, pairs, selected) {
  return `<label class="choice-select"><span>${label}</span><select data-option="${name}">${pairs.map(([v, title]) => `<option value="${html(v)}" ${selected === v ? 'selected' : ''}>${html(title)}</option>`).join('')}</select></label>`;
}
const titleCount = (n) => count(n, ['название', 'названия', 'названий']);
function decisionSetup(page) {
  const pool = decisionPool(page),
    n = Math.min(pool.length, 5),
    f = page.f;
  const sourceOptions = [
    ['all', 'Весь каталог'],
    ['saved', 'Избранное'],
  ];
  if (page.shelf) sourceOptions.unshift(['shelf', page.shelf.title]);
  const genres = [...new Set(films.map((m) => m.genre))]
    .filter((x) => x !== 'Анимация')
    .sort((a, b) => a.localeCompare(b, 'ru'));
  return `<section class="sheet setup">
 <div class="decision-brand">${art('tickets')}Решатель</div>
 ${titleBlock('', 'Что смотрим?', 'Один телефон на всех. Передавайте его по кругу. Одно «Нет» исключает вариант. Победит тот, у кого больше «Хочу».')}
 <div class="choice-row"><strong>Сколько вас?</strong><div class="people" role="group" aria-label="Количество участников">
 ${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => pill('people', n, n, page.people === n)).join('')}</div></div>
 <div class="choice-options">
 ${selectField('source', 'Откуда выбираем', sourceOptions, page.source)}
 ${selectField('group', 'С кем', Object.entries(audiences), f.group)}
 ${selectField('kind', 'Формат', Object.entries(formats), f.kind)}
 ${selectField('genre', 'Жанр', [['', 'Любой'], ...genres.map((s) => [s, s])], f.genre)}
 ${selectField('region', 'Страны', Object.entries(areas), f.region)}
 ${selectField(
   'length',
   'Фильм или серия',
   [
     ['', 'Любое время'],
     ['30', 'До 30 мин'],
     ['60', 'До часа'],
     ['90', 'До 1 ч 30 мин'],
     ['120', 'До 2 часов'],
   ],
   f.length,
 )}
 </div>
 <div class="choice-summary"><button class="hidden-seen" data-action="unseen" aria-pressed="${f.seen === 'hide'}"><i>${icon('Check')}</i>Без просмотренных</button>
 <button class="link" data-action="resetDecide">Сбросить</button></div>
 ${f.query || f.era || f.seen === 'only' ? `<div class="specifics">${[f.query && 'Поиск «' + html(f.query) + '»', f.era && eras.find((e) => e[0] === f.era)[1], f.seen === 'only' && 'Только просмотренные'].filter(Boolean).join(' · ')}</div>` : ''}
 ${
   n
     ? `<button class="btn primary start-vote" data-action="startVoting">${page.people === 1 ? 'Выбрать для себя' : 'Начать голосование'}${icon('ChevronRight')}</button>
 <small class="round-info">В раунде ${n} из ${pool.length} · ${page.people === 1 ? 'Один участник' : count(page.people, ['участник', 'участника', 'участников'])}</small>`
     : `<div class="no-deck">${page.source === 'saved' ? 'В избранном нет подходящих фильмов.' : 'Нет подходящих вариантов.'} Измените условия или сбросьте фильтры.</div>`
 }
 </section>`;
}
function filmURL(it) {
  return it.kp
    ? 'https://www.kinopoisk.ru/' + (it.kind === 'Сериал' ? 'series' : 'film') + '/' + it.kp + '/'
    : 'https://www.kinopoisk.ru/index.php?kp_query=' + encodeURIComponent(it.title + ' ' + it.year);
}
function decisionPage(p) {
  const step = p.votes?.length || 0,
    idx = p.ratings?.length || 0;
  if (p.phase === 'setup') return decisionSetup(p);
  if (p.phase === 'pass')
    return `<section class="sheet pass-phone">
 ${art('tickets', 'gold-tickets')}
 ${titleBlock('Голоса скрыты', `Передайте телефон<br>игроку №${step + 1}`, 'У всех одни и те же варианты. Ответы предыдущих участников скрыты.')}
 <div class="person-stops">${Array.from({ length: p.people }, (_, i) => `<span class="${i < step ? 'done' : i === step ? 'present' : ''}">${i < step ? icon('Check') : i + 1}</span>`).join('')}</div>
 ${simple('ready', `Я игрок №${step + 1}`)}
 </section>`;
  if (p.phase === 'vote') {
    const it = p.deck[idx];
    return `<section class="sheet voting">
    <div class="round-label">${icon('UsersRound')} Игрок ${step + 1} из ${p.people}<span>${idx + 1} / ${p.deck.length}</span></div>
    <div class="round-track">${p.deck.map((_, i) => `<b class="${i < idx ? 'rated' : i === idx ? 'current' : ''}"></b>`).join('')}</div>
    <div class="vote-card" aria-live="polite">
    <div class="vote-art">${art(it.image, '', 'fetchpriority="high"')}</div>
    <div class="vote-copy">${titleBlock(it.format + ' · ' + it.year, it.title)}
    <div class="vote-meta">${it.genre} · ${it.time}</div></div>
    <p>${it.text}</p>
    </div>
    <div class="vote-actions">
    ${simple('vote', icon('X') + 'Нет', 'reject', '0')}
    ${simple('vote', icon('Check') + 'Можно', 'secondary', '1')}
    ${simple('vote', icon('Heart') + 'Хочу', 'primary', '2')}
    </div>
    <div class="undo-vote">${idx ? `<button class="link" data-action="undoVote">${icon('Undo2')}Изменить прошлый ответ</button>` : 'Один ответ «Нет» исключит вариант'}</div>
   </section>`;
  }
  if (!p.results.length)
    return `<section class="sheet pass-phone no-winner">
 ${art('icon2', 'gold-tickets')}${titleBlock('Раунд завершён', 'Пока без совпадений', p.people === 1 ? 'Все варианты получили «Нет». Попробуем ещё раз?' : 'У каждого варианта хотя бы одно «Нет». Попробуйте ещё раунд или поменяйте условия.')}
 ${simple('startVoting', icon('Shuffle') + 'Ещё раунд')}${simple('setupVote', 'Изменить условия', 'quiet')}</section>`;
  const { film: m, likes } = p.results[p.win],
    snack = snackFor(m);
  const tagline =
    likes === p.people
      ? p.people === 1
        ? 'Вы выбрали'
        : 'Все хотят смотреть'
      : likes
        ? `«Хочу» — ${likes} из ${p.people} · никто не против`
        : 'Все согласны на «Можно»';
  return `<section class="sheet vote-result">
  <div class="decision-brand">${art('tickets')}Решатель</div>
  ${titleBlock('', p.win ? 'Ещё один вариант' : 'Выбор вечера')}
  <div class="winner-ticket">
    <div class="consensus">${icon('Check')} ${tagline}</div>
    <div class="ticket-film">${art(m.image, 'winning-art')}<div><small>${m.format} · ${m.year}</small>
    <button class="row-title" data-action="detail" data-id="${m.id}">${m.title}</button><span>${m.genre} · ${m.time}</span>
    <a class="source" href="${filmURL(m)}" target="_blank" rel="noopener noreferrer">Кинопоиск ${icon('ExternalLink')}</a></div>
    </div>
    <div class="w-ticket-foot">${planBtn(m)}${heart(m, 'tint')}${bare('inviteMovie', 'Пригласить друзей', 'Share2', m.id, 'tint')}</div>
  </div>
  ${mini(snack, 'К фильму · ' + snack.time)}
  <div class="round-next">${p.results.length > 1 ? simple('nextWinner', `Ещё вариант · ${p.win + 1}/${p.results.length}`, 'secondary') : ''}${simple('startVoting', 'Новый раунд', 'primary')}</div>
  ${simple('setupVote', 'Изменить условия', 'quiet')}
 </section>`;
}
function snackFor(m) {
  const options = m.animation
    ? [5, 9, 14, 17]
    : m.genre === 'Романтика'
      ? [8, 17, 14]
      : m.kind === 'Сериал'
        ? [3, 13, 6]
        : ['Детектив', 'Триллер'].includes(m.genre)
          ? [18, 12, 1]
          : [18, 1, 6, 13, 3];
  return db['k' + options[Number(m.id.slice(1)) % options.length]];
}
function movieInvitation(m) {
  const snack = snackFor(m);
  const s = `Сегодня смотрим «${m.title}» (${m.year})!\n${m.genre} · ${m.time}\n${m.text}\n\nК столу — ${snack.title.toLowerCase()}.\n${filmURL(m)}\n\nВыбрали вместе в GameNight Host`;
  return `<div class="sheet">${titleBlock('', 'Пригласить друзей')}
 <textarea class="invitation" aria-label="Приглашение" rows="9">${html(s)}</textarea>
 <div class="bar">${simple('copy', icon('Copy') + 'Скопировать', navigator.share ? 'secondary' : 'primary')}${navigator.share ? simple('send', icon('Share2') + 'Отправить') : ''}</div></div>`;
}
panel.addEventListener('change', (e) => {
  const key = e.target.dataset.option,
    p = stack.at(-1);
  if (!key || p?.type !== 'decide') return;
  if (key === 'source') p.source = e.target.value;
  else p.f[key] = e.target.value;
  drawPanel(true);
  panel.querySelector(`select[data-option="${key}"]`)?.focus({ preventScroll: true });
});
function firstRound() {
  const p = stack.at(-1),
    pool = decisionPool(p);
  if (!pool.length) {
    p.phase = 'setup';
    drawPanel();
    return;
  }
  p.deck = ballot(
    pool,
    p.deck.map((m) => m.id),
  );
  p.votes = [];
  p.ratings = [];
  p.win = 0;
  p.results = [];
  p.phase = 'vote';
  p.scroll = 0;
  drawPanel();
}
function vote(score) {
  const p = stack.at(-1);
  if (p?.phase !== 'vote') return;
  p.ratings.push(Number(score));
  if (p.ratings.length === p.deck.length) {
    p.votes.push(p.ratings);
    p.ratings = [];
    if (p.votes.length === p.people) {
      p.results = winners(p.deck, p.votes);
      p.votes = [];
      p.phase = 'results';
    } else p.phase = 'pass';
  }
  drawPanel();
}
const toastElement = $('#toast');
const actions = {
  calendarView: () => navigate("calendar"),
  savedView: () => navigate("saved"),
  movieView: (key) => {
    cinemaMode = key;
    visibleCount = 24;
    if (key === 'shelves') filters.cinema.query = '';
    refreshCatalog();
  },
  watched: (id) => {
    const watched = state.watched.includes(id);
    state.watched = toggleValue(state.watched, id);
    commit();
    if (view === 'cinema') refreshCatalog();
    drawPanel(true);
    toast(watched ? 'Убрали отметку' : 'Сохранили в просмотренных');
  },
  moreMatches: () => {
    const p = stack.at(-1);
    p.limit = (p.limit || 48) + 48;
    $('.matches').innerHTML = searchResults(p);
  },
  showMore: () => {
    visibleCount += 36;
    $('#film-results').innerHTML = movieResults();
  },
  decide: startDecision,
  people: (n) => {
    stack.at(-1).people = Number(n);
    drawPanel(true);
  },
  unseen: () => {
    const f = stack.at(-1).f;
    f.seen = f.seen === 'hide' ? '' : 'hide';
    drawPanel(true);
  },
  resetDecide: () => {
    let p = stack.at(-1);
    p.f = emptyFilters();
    p.source = 'all';
    drawPanel(true);
  },
  startVoting: firstRound,
  ready: () => {
    stack.at(-1).phase = 'vote';
    drawPanel();
  },
  undoVote: () => {
    stack.at(-1).ratings.pop();
    drawPanel();
  },
  vote,
  inviteMovie: (id) => open('inviteMovie', { id }),
  nextWinner: () => {
    const p = stack.at(-1);
    p.win = (p.win + 1) % p.results.length;
    drawPanel();
  },
  setupVote: () => {
    const p = stack.at(-1);
    p.phase = 'setup';
    p.scroll = 0;
    drawPanel();
  },

  servings: (step) => changeBasket(+step),
  checkProduct: (index) => changeBasket(0, index),
  clearBasket: () => changeBasket(),
  stage: (index) => changeStage(index),
  clearGuide: () => changeStage(),
  products: (id) => open('products', { id }),
  pantry: () => open('pantry', { q: '', selected: [], all: false }),
  supply: pantryChanges,
  importSupply: transferSupplies,
  expandPantry: () => pantryChanges('expand'),
  emptyPantry: () => pantryChanges('empty'),
  extra: (id) => {
    const page = stack.at(-1);
    page.extras = toggleValue(page.extras, id);
    drawPanel(true);
  },
  slide: showSlide,
  like,
  detail: (id) => openDetails(id),
  catalogItem: (id) => openDetails(id, true),
  close: closePanel,
  back,
  random: chooseRandom,
  schedule: (id) => openDate(id),
  full: () => {
    stack.at(-1).filtered = false;
    drawPanel();
  },
  browse: () => navigate(lastCatalog),
  premium: () => open('premium'),
  search: () => open('search', { q: '' }),
  savedKind: (key) => {
    savedKind = key;
    render();
  },
  audience: (id) => {
    const f = filters[view];
    f.group = f.group === id ? 'all' : id;
    refreshCatalog();
  },
  quick: (pair) => {
    const [key, value] = pair.split('|'),
      f = filters[view];
    f[key] = f[key] === value ? '' : value;
    refreshCatalog();
  },
  type: (key) => {
    const f = filters[view];
    f.kind = f.kind === key ? '' : key;
    visibleCount = 24;
    if (f.kind === 'План') Object.assign(f, { length: '', cost: '', place: '', theme: '' });

    refreshCatalog();
  },
  filters: () => {
    filterDraft = { ...filters[view] };
    open('filters');
  },
  clearFilters: () => {
    filterDraft = emptyFilters();
    drawPanel();
  },
  filter: changeFilter,
  apply: () => {
    visibleCount = 24;
    filters[view] = filterDraft;
    closePanel();
    refreshCatalog();
  },
  reset: () => {
    visibleCount = 24;
    filters[view] = emptyFilters();
    refreshCatalog();
  },
  plan: (id) => startPlan(db[id]),
  mode: switchMode,
  savePlan,
  swap: (id) => picker({ swap: Number(id), skip: draft.ids[id] }),
  clearDays: () => {
    draft.dates = [];
    drawPanel(true);
  },
  day: selectDate,
  month: changeMonth,
  confirmDate: () => addToCalendar(stack.at(-1)),
  today: () => {
    weekends = false;
    focusDay = today();
    monthView = month(today());
    render();
  },
  unfocus: () => {
    focusDay = '';
    render();
  },
  weekends: () => {
    weekends = !weekends;
    focusDay = '';
    render();
  },
  add: () => picker(),
  pick,
  build: () => picker({ bundle: [] }),
  buildDates: () => startPlan({ title: 'Свой план', items: stack.at(-1).bundle }),
  pickType: (key) => {
    Object.assign(stack.at(-1), { section: key, q: '' });
    drawPanel(true);
  },
  event: (id) => open('event', { uid: id }),
  done: (id) => changeEvent('done', id),
  remove: (id) => changeEvent('remove', id),
  askRemove: (uid) => open('remove', { uid }),
  move: (id) => {
    const ev = eventById(id);
    openDate(ev.id, ev);
  },
  reassign: (uid) => picker({ uid, skip: eventById(uid).id }),
  share: (uid) => {
    open('share', { uid });
  },
  copy: () => share('copy'),
  send: () => share('send'),
  export: (id) => exportIcs(id ? [eventById(id)] : agendaEvents(), db),
};
root.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (button) {
    const { id = '', action } = button.dataset;
    if (!Object.hasOwn(actions, action)) return;
    if (!premium && needsPremium(action)) {
      const reason = /^k/.test(id) ? 'table' : /^[ar]/.test(id) ? 'ideas' : /^[cm]/.test(id) ? 'cinema' : lastCatalog;
      return openPremium(reason);
    }
    actions[action](id);
  }
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) scroll.scrollTo({ top: 0, behavior: 'smooth' });
},{signal});
root.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.matches('input') && !panel.open && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    actions.search();
  }
},{signal});
panel.addEventListener('input', (e) => {
  const page = stack.at(-1);
  if (e.target.type === 'search') {
    page.q = e.target.value;
    page.limit = 48;
    if (page.type === 'detail' && db[page.id]?.movies) {
      const it = db[page.id],
        movies = page.filtered && view === 'cinema' ? matchingFilms(it, filters.cinema) : it.movies;
      $('.shelf-hits').innerHTML = shelfRows(movies, page.q);
      return;
    }
    if (page.type === 'pantry') {
      $('.pantry-body').outerHTML = pantryBody(page);
      return;
    }
    if (page.type === 'pick' && page.section !== 'saved') {
      panel
        .querySelectorAll('.segments button')
        .forEach((btn) => btn.setAttribute('aria-pressed', !page.q && page.section === btn.dataset.id));
    }
    $('.matches').innerHTML = searchResults(page);
  }
});
panel.addEventListener('cancel', (e) => {
  e.preventDefault();
  back();
});
panel.addEventListener('click', (e) => {
  if (e.target !== panel) return;
  const rect = panel.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
    closePanel();
});
let swipe;
main.addEventListener(
  'touchstart',
  (e) => {
    swipe = e.target.closest('.hero') ? e.touches[0] : null;
  },
  { passive: true },
);
main.addEventListener(
  'touchend',
  (e) => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showSlide(dx > 0 ? 'prev' : 'next');
    swipe = null;
  },
  { passive: true },
);
window.addEventListener('storage', (e) => {
  if (e.key !== userKey) return;
  state = readState();
  if (panel.open) closePanel();
  render();
},{signal});
signal.addEventListener('abort',()=>{clearTimeout(toastId);host.classList.remove('freeze');if(panel.open)panel.close()},{once:true})
navigate(initial);
return navigate;
}
