import { IMAGES } from '../assets/images'

export type GameStatus = 'ready' | 'coming_soon'

export type Game = {
  id: string
  title: string
  emoji: string
  icon: string
  description: string
  status: GameStatus
  image?: string
  catalogBadge?: 'new' | 'hit'
  /** WEB/Mini App catalog mark for online multiplayer titles. */
  catalogKey?: 'online'
  playersLabel?: string
}

export const GAMES: Game[] = [
  {
    id: 'card',
    title: 'GameNight Cards',
    emoji: '🃏',
    icon: 'card',
    description: 'Колоды • Пары • Компания',
    status: 'ready',
    image: IMAGES.cardGameHero.png,
  },
  {
    id: 'bunker',
    title: 'Бункер',
    emoji: '🏚️',
    icon: 'users',
    description: 'Выживание • Дискуссии',
    status: 'ready',
    image: `${String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')}bunker/art/catalog-cover.jpg`,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'v-teme',
    title: 'Ты вообще в теме?',
    emoji: '🃏',
    icon: 'users',
    description: 'Ассоциации • Блеф • Самозванец',
    status: 'ready',
    image: `${String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')}v-teme/assets/catalog-cover.webp?v=zip-1`,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'mafia',
    title: 'Мафия Lite',
    emoji: '🌙',
    icon: 'moon',
    description: 'Роли • Блеф\nРазоблачение',
    status: 'ready',
    playersLabel: '4–12 игроков',
    image: IMAGES.mafia.png,
  },
  {
    id: 'alias',
    title: 'Ассоциации',
    emoji: '💬',
    icon: 'message',
    description: 'Слова • Образы\nИнтуиция',
    status: 'ready',
    image: IMAGES.alias.png,
  },
  {
    id: 'activity',
    title: 'Активитус',
    emoji: '🎯',
    icon: 'target',
    description: 'Покажи • Объясни\nУгадай',
    status: 'ready',
    image: IMAGES.activity.png,
  },
  {
    id: 'sabotage',
    title: 'Саботаж',
    emoji: '😈',
    icon: 'devil',
    description: 'Диверсия • Тайна\nПодозрение',
    status: 'ready',
    image: IMAGES.sabotage.png,
  },
  {
    id: 'quiz',
    title: 'Битва умов',
    emoji: '❓',
    icon: 'question',
    description: 'Скорость • Дуэли\nВикторина',
    status: 'ready',
    image: IMAGES.quiz.png,
  },
  {
    id: 'truth-dare',
    title: 'Правда или действие',
    emoji: '🎲',
    icon: 'dice',
    description: 'Выбор • Риск\nДавление',
    status: 'ready',
    image: IMAGES.truthDare.png,
  },
  {
    id: 'who-is-who',
    title: 'Кто тут кто?',
    emoji: '🎭',
    icon: 'mask',
    description: 'Ситуации • Роли\nОправдания',
    status: 'ready',
    playersLabel: '3–8 игроков',
    image: IMAGES.whoIsWho.png,
    catalogBadge: 'new',
  },
  {
    id: 'phrase-translator',
    title: 'Переводчик фраз',
    emoji: '🗣️',
    icon: 'message',
    description: 'Расшифруй намеки\nСтранные фразы',
    status: 'ready',
    image: IMAGES.phraseTranslator.png,
    catalogBadge: 'new',
  },
  {
    id: 'freebie-trash',
    title: 'Фигня но бесплатно',
    emoji: '🎁',
    icon: 'gift',
    description: 'Абсурдные подарки\nСтранные условия',
    status: 'ready',
    image: IMAGES.freebieTrash.png,
    catalogBadge: 'new',
  },
  {
    id: 'russia-travel',
    title: 'Где мы?',
    emoji: '🧭',
    icon: 'globe',
    description: 'Города · Места · Факты',
    status: 'ready',
    image: IMAGES.russiaTravel.png,
    catalogBadge: 'new',
  },
  {
    id: 'sled',
    title: 'СЛЕД',
    emoji: '🕵️',
    icon: 'mask',
    description: 'Детектив • Кооператив\n10 дел',
    status: 'ready',
    playersLabel: '3–8 игроков',
    image: IMAGES.sled.png,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'mafia-shadows',
    title: 'Мафия: Тени города',
    emoji: '🌑',
    icon: 'moon',
    description: 'Роли • Телефоны\nНочь и суд',
    status: 'ready',
    playersLabel: '4–14 игроков',
    image: IMAGES.mafiaShadows.png,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'doubles',
    title: 'Двойники',
    emoji: '🪞',
    icon: 'users',
    description: 'Личности • Досье\nКто настоящий',
    status: 'ready',
    playersLabel: '4–12 игроков',
    image: IMAGES.doubles.png,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'infected',
    title: 'Заражённые',
    emoji: '☣️',
    icon: 'users',
    description: 'Станция • Недоверие\nКто внутри',
    status: 'ready',
    playersLabel: '4–12 игроков',
    image: IMAGES.infected.png,
    catalogBadge: 'new',
    catalogKey: 'online',
  },
  {
    id: 'evening-under-the-tree',
    title: 'Вечер под ёлкой',
    emoji: '🎄',
    icon: 'sparkles',
    description: 'Детектив • Блеф\nРазговорная',
    status: 'ready',
    image: IMAGES.eveningUnderTheTree.png,
    catalogBadge: 'hit',
    catalogKey: 'online',
  },
]

if (import.meta.env.MODE === 'web') {
  GAMES.push({"id": "ne-po-pravilam", "title": "Не по правилам", "emoji": "🎭", "icon": "users", "description": "Шесть испытаний, секретные сделки и финал со ставками. Договаривайтесь, блефуйте и решайте, кому доверить победу. Партия длится 50–60 минут. Для создания комнаты нужен Premium. Гости входят бесплатно по коду.", "status": "ready", "image": "/leisure/assets/mask.webp", "playersLabel": "3–8 игроков", "catalogBadge": "new", "catalogKey": "online"})
}

export function getGameById(gameId: string): Game | undefined {
  return GAMES.find((g) => g.id === gameId)
}
