import { useId, useState } from 'react'
import {
  WEB_CATALOG_CATEGORIES,
  type WebCatalogCategoryId,
} from '../lib/webCatalogFilters'
import { hapticSelection } from '../utils/haptics'
import './WebCatalogFilters.css'

type Props = {
  category: WebCatalogCategoryId
  searchQuery: string
  onCategoryChange: (id: WebCatalogCategoryId) => void
  onSearchChange: (value: string) => void
  resultCount: number
  filterActive: boolean
}

function WebCatalogFilters({
  category,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  resultCount,
  filterActive,
}: Props) {
  const searchId = useId()
  const selectId = useId()
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const activeLabel =
    WEB_CATALOG_CATEGORIES.find((c) => c.id === category)?.label ?? 'Все игры'

  const searchField = (
    <div className="web-catalog-filters__search">
      <label className="web-catalog-filters__search-label" htmlFor={searchId}>
        Поиск
      </label>
      <div className="web-catalog-filters__search-field">
        <svg
          className="web-catalog-filters__search-icon"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          aria-hidden
        >
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="M16.2 16.2 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
        <input
          id={searchId}
          type="search"
          className="web-catalog-filters__search-input"
          placeholder="Название игры…"
          value={searchQuery}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery ? (
          <button
            type="button"
            className="web-catalog-filters__clear"
            aria-label="Очистить поиск"
            onClick={() => {
              hapticSelection()
              onSearchChange('')
            }}
          >
            ×
          </button>
        ) : null}
      </div>
    </div>
  )

  const categoryControls = (
    <div className="web-catalog-filters__cats" role="group" aria-label="Категории игр">
      <div className="web-catalog-filters__chips" role="list">
        {WEB_CATALOG_CATEGORIES.map(({ id, label }) => {
          const active = category === id
          return (
            <div key={id} role="listitem" className="web-catalog-filters__chip-wrap">
              <button
                type="button"
                className={`web-catalog-filters__chip${active ? ' web-catalog-filters__chip--active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  if (active) return
                  hapticSelection()
                  onCategoryChange(id)
                  setMobileExpanded(false)
                }}
              >
                {label}
              </button>
            </div>
          )
        })}
      </div>

      <div className="web-catalog-filters__mobile-select">
        <button
          type="button"
          className="web-catalog-filters__mobile-toggle"
          aria-expanded={mobileExpanded}
          aria-controls={selectId}
          onClick={() => {
            hapticSelection()
            setMobileExpanded((v) => !v)
          }}
        >
          <span className="web-catalog-filters__mobile-toggle-label">{activeLabel}</span>
          <span className="web-catalog-filters__mobile-toggle-chevron" aria-hidden>
            {mobileExpanded ? '▴' : '▾'}
          </span>
        </button>
        {mobileExpanded ? (
          <ul id={selectId} className="web-catalog-filters__mobile-list" role="listbox">
            {WEB_CATALOG_CATEGORIES.map(({ id, label }) => {
              const active = category === id
              return (
                <li key={id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    className={`web-catalog-filters__mobile-option${active ? ' web-catalog-filters__mobile-option--active' : ''}`}
                    onClick={() => {
                      hapticSelection()
                      onCategoryChange(id)
                      setMobileExpanded(false)
                    }}
                  >
                    {label}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </div>
  )

  return (
    <div className="web-catalog-filters" data-filter-active={filterActive ? '1' : '0'}>
      {searchField}
      {categoryControls}
      {filterActive ? (
        <p className="web-catalog-filters__meta" aria-live="polite">
          {resultCount === 0
            ? 'Ничего не найдено'
            : resultCount === 1
              ? '1 игра'
              : resultCount < 5
                ? `${resultCount} игры`
                : `${resultCount} игр`}
        </p>
      ) : null}
    </div>
  )
}

export default WebCatalogFilters
