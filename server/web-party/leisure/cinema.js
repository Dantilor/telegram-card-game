const formats = {
  '': 'Все',
  Фильм: 'Фильмы',
  Мультфильм: 'Мультфильмы',
  Сериал: 'Сериалы',
  Мультсериал: 'Мультсериалы',
};
const areas = {
  '': 'Все',
  near: 'Россия, СССР и СНГ',
  Россия: 'Россия',
  СССР: 'СССР',
  Казахстан: 'Казахстан',
  Кыргызстан: 'Кыргызстан',
  Украина: 'Украина',
  Мир: 'Зарубежные',
  'Южная Корея': 'Южная Корея',
  Япония: 'Япония',
};
const eras = [
  ['', 'Любые'],
  ['2026', '2026'],
  ['2020', 'С 2020'],
  ['2010', '2010-е'],
  ['2000', '2000-е'],
  ['1990', '90-е'],
  ['old', 'До 1990'],
];
const clean = (s) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^a-zа-я0-9]/g, '');
function matchesMovie(m, f, seen = []) {
  if (f.group && f.group !== 'all' && !m.groups.includes(f.group)) return false;
  if (f.kind && m.format !== f.kind) return false;
  if (f.genre && (f.genre === 'Анимация' ? !m.animation : m.genre !== f.genre)) return false;
  if (
    f.region &&
    !(
      m.region === f.region ||
      m.country === f.region ||
      (f.region === 'near' && m.region !== 'Мир') ||
      (f.region === 'Казахстан' && m.id === 'm71')
    )
  )
    return false;
  if (f.length && m.minutes > Number(f.length)) return false;
  if (
    f.era &&
    !(f.era === '2026' ? m.year === 2026 : f.era === 'old'
      ? m.year < 1990
      : f.era === '2020'
        ? m.year >= 2020
        : Math.floor(m.year / 10) === Number(f.era) / 10)
  )
    return false;
  if (f.seen && (f.seen === 'only') !== seen.includes(m.id)) return false;
  if (
    f.query &&
    !clean([m.title, m.year, m.format, m.genre, m.country || m.region].join(' ')).includes(clean(f.query))
  )
    return false;
  return true;
}
function shuffled(items) {
  const pool = items.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}
// Start with a spread of shelves. Reuse earlier candidates only in a narrow pool.
function ballot(pool, previous = []) {
  let deck = [],
    origins = new Set();
  for (const options of [
    pool.filter((m) => !previous.includes(m.id)),
    pool.filter((m) => previous.includes(m.id)),
  ]) {
    const shuffledOptions = shuffled(options);
    for (const strict of [true, false]) {
      for (const m of shuffledOptions) {
        if (deck.length === 5) return deck;
        if (deck.includes(m) || (strict && origins.has(m.shelf))) continue;
        origins.add(m.shelf);
        deck.push(m);
      }
    }
  }
  return deck;
}
// Any veto removes a title. Ties follow the deck's random order.
function winners(deck, votes) {
  if (!votes.length || votes.some((row) => row.length !== deck.length)) return [];
  return deck
    .map((film, i) => ({ film, ratings: votes.map((row) => row[i]) }))
    .filter((it) => it.ratings.every((r) => r === 1 || r === 2))
    .map((it) => ({ film: it.film, likes: it.ratings.filter((r) => r === 2).length }))
    .sort((a, b) => b.likes - a.likes);
}
export { formats, areas, eras, matchesMovie, ballot, winners, shuffled };
