import { Link } from 'react-router-dom'
import { Bookmark, Search, X, ChevronRight, Layers } from 'lucide-react'
import { isDeckAdult } from '../data/decksIndex'
import './savedQuestions.css'

type Item = { deckId: string; questionIndex: number; deckTitle: string; questionText: string; badge: { label: string } }
export default function SavedQuestions({ entries, query, search, remove }: {
  entries: Item[]; query: string; search: (value: string) => void; remove: (deck: string, index: number) => void
}) {
  const matches = entries.map(item => ({
    deck: item.deckId, id: item.questionIndex, title: item.deckTitle,
    text: isDeckAdult(item.deckId) ? 'Вопрос 18+' : item.questionText, category: item.badge.label,
  })).filter(item => [item.title, item.text, item.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return (
      <div className="ws-saved">
        <h2>Избранные вопросы</h2>
        {!!entries.length && (
          <label className="ws-saved-input">
            <Search aria-hidden />
            <input
              type="search"
              aria-label="Поиск по вопросам и колодам"
              placeholder="Вопрос или колода"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
        {matches.length === 0 ? (
          <div className="ws-saved-empty">
            <Bookmark aria-hidden />
            <h3>
              {entries.length
                ? "Ничего не нашлось"
                : "Здесь будут твои вопросы"}
            </h3>
            <p>
              {entries.length
                ? "Попробуй другое слово или название колоды."
                : "Нажми «В избранное» на карточке вопроса, чтобы вернуться к нему здесь."}
            </p>
            {entries.length ? (
              <button onClick={() => search("")}>Сбросить поиск</button>
            ) : (
              <Link to="/decks">
                <Layers aria-hidden />
                Выбрать колоду
              </Link>
            )}
          </div>
        ) : (
          matches.map(({ deck, id, text, title, category }) => (
            <div key={deck + ":" + id} className="ws-saved-row">
              <Link
                to={"/play/" + deck + "?from=favorites&q=" + id}
                state={{ fromFavorites: true, questionIndex: id }}
              >
                <small>{title} · {category}</small>
                <span>{text}</span>
                <ChevronRight aria-hidden />
              </Link>
              <button
                aria-label={
                  "Убрать из избранного · " + title + " · " + (id + 1)
                }
                onClick={() => remove(deck, id)}
              >
                <X aria-hidden />
              </button>
            </div>
          ))
        )}
      </div>
  )
}
