import { useState, useCallback } from 'react'
import {
  loadCustomDecks,
  saveCustomDecks,
  createCustomDeckId,
  type CustomDeck,
  type CustomDecksStorage,
} from '../data/customDecks'

export function useCustomDecks(): {
  decks: CustomDeck[]
  addDeck: (deck: Omit<CustomDeck, 'id' | 'createdAt'>) => CustomDeck
  updateDeck: (id: string, updates: Partial<Pick<CustomDeck, 'title' | 'description' | 'questions'>>) => void
  removeDeck: (id: string) => void
  getDeck: (id: string) => CustomDeck | undefined
} {
  const [data, setData] = useState<CustomDecksStorage>(loadCustomDecks)

  // The editor unmounts immediately after Save. Commit before the route changes.
  const commit = useCallback((decks: CustomDeck[]) => {
    const next = { decks }
    saveCustomDecks(next)
    setData(next)
  }, [])

  const addDeck = useCallback((deck: Omit<CustomDeck, 'id' | 'createdAt'>): CustomDeck => {
    const newDeck: CustomDeck = {
      ...deck,
      id: createCustomDeckId(),
      createdAt: new Date().toISOString(),
      questions: deck.questions ?? [],
    }
    commit([...loadCustomDecks().decks, newDeck])
    return newDeck
  }, [commit])

  const updateDeck = useCallback(
    (id: string, updates: Partial<Pick<CustomDeck, 'title' | 'description' | 'questions'>>) => {
      const { decks } = loadCustomDecks()
      if (!decks.some(d => d.id === id)) throw new Error('Колода не найдена')
      commit(decks.map(d => d.id === id ? { ...d, ...updates } : d))
    },
    [commit]
  )

  const removeDeck = useCallback((id: string) => {
    commit(loadCustomDecks().decks.filter(d => d.id !== id))
  }, [commit])

  const getDeck = useCallback(
    (id: string) => data.decks.find((d) => d.id === id),
    [data.decks]
  )

  return { decks: data.decks, addDeck, updateDeck, removeDeck, getDeck }
}
