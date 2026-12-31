/** @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { loadCustomDecks } from '../data/customDecks'
import { useCustomDecks } from './useCustomDecks'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('сохраняет колоду и изменения до ухода со страницы редактора', () => {
  const { result, unmount } = renderHook(useCustomDecks)
  act(() => {
    const deck = result.current.addDeck({ title: 'Вечер', questions: ['Первый вопрос'] })
    expect(loadCustomDecks().decks).toEqual([deck])
    result.current.updateDeck(deck.id, { title: 'Игры' })
    expect(loadCustomDecks().decks[0].title).toBe('Игры')
  })
  unmount()
  const next = renderHook(useCustomDecks)
  expect(next.result.current.decks[0].questions).toEqual(['Первый вопрос'])
  next.unmount()
})

it('сообщает об ошибке записи и не выдаёт несохранённую колоду за готовую', () => {
  const { result, unmount } = renderHook(useCustomDecks)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Нет места') })
  expect(() => result.current.addDeck({ title: 'Вечер', questions: ['Вопрос'] })).toThrow('Нет места')
  expect(result.current.decks).toHaveLength(0)
  unmount()
})
