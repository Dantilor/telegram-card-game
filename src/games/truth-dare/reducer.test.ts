import { describe, it, expect } from 'vitest'
import { tdReducer as play, initialState } from './reducer'
import { ALL_CARDS, pickCard } from './data/cards'
import type { TDState, VoteChoice } from './types'

function start(totalSteps = 1) {
  return play(initialState, {
    type: 'START', players: [{ name: 'Лена' }, { name: 'Макс' }], totalSteps, tags: ['party'],
  })
}

const draw = (state: TDState) => play(state, { type: 'CHOICE', choice: 'truth' })
function vote(state: TDState, value: VoteChoice) {
  const voter = state.players[1 - state.currentPlayerIndex]!
  return play(play(state, { type: 'VOTE', playerId: voter.id, vote: value }), { type: 'FINISH_VOTE' })
}

describe('Правда или действие', () => {
  it('counts once, only after all votes and ignores late or duplicate input', () => {
    const card = draw(start())
    const pending = play(card, { type: 'COMPLETED' })
    expect(pending.players[0]?.truthCounted).toBe(0)
    expect(play(pending, { type: 'FINISH_VOTE' })).toBe(pending)
    expect(play(pending, { type: 'COMPLETED' })).toBe(pending)
    expect(play(pending, { type: 'VOTE', playerId: pending.players[0]!.id, vote: 'ok' })).toBe(pending)
    const result = vote(pending, 'ok')
    expect(result.phase).toBe('result')
    expect(result.players[0]).toMatchObject({ truthCounted: 1, streakCompleted: 1, courage: 1 })
    expect(result.usedCardIds).toEqual([card.currentCard!.id])
    expect(play(result, { type: 'FINISH_VOTE' })).toBe(result)
    expect(play(result, { type: 'CONTINUE_10' }).currentPlayerIndex).toBe(1)
  })
  it('does not award points for a rejected task', () => {
    const result = vote(play(draw(start()), { type: 'COMPLETED' }), 'notCounted')
    expect(result.players[0]).toMatchObject({ truthCounted: 0, notCounted: 1, respect: 0, courage: 0 })
  })
  it('remembers swapped and declined cards and respects the last turn', () => {
    const card = draw(start())
    const swapped = play(card, { type: 'REROLL' })
    expect(swapped.currentCard!.id).not.toBe(card.currentCard!.id)
    const result = play(swapped, { type: 'REFUSED' })
    expect(result.phase).toBe('result')
    expect(result.usedCardIds).toEqual([card.currentCard!.id, swapped.currentCard!.id])
    expect(result.players[0]?.shame).toBe(1)
  })
  it('allows declining a challenge, ends on time and clears the challenge', () => {
    let state = start(7)
    for (let i = 0; i < 6; i++) state = play(draw(state), { type: 'REFUSED' })
    const challenge = draw(state)
    expect(challenge.shameCardActive).toBe(true)
    const success = play(challenge, { type: 'COMPLETED' })
    expect(success.phase).toBe('result')
    expect(success.players[0]?.truthCounted).toBe(1)
    const result = play(challenge, { type: 'REFUSED' })
    expect(result.phase).toBe('result')
    const next = play(draw(play(result, { type: 'CONTINUE_10' })), { type: 'REFUSED' })
    expect(draw(next).shameCardActive).toBe(false)
  })
  it('never draws from an unselected deck, even when a level or the entire deck runs out', () => {
    expect(pickCard('truth', 1, [], [])).toBeNull()
    const seen: string[] = []
    const deck = ALL_CARDS.filter(c => c.type === 'truth' && c.tags.includes('party'))
    for (let i = 0; i < deck.length; i++) {
      const card = pickCard('truth', 1, ['party'], seen)!
      expect(card.tags).toContain('party')
      expect(seen).not.toContain(card.id)
      seen.push(card.id)
    }
    const next = pickCard('truth', 1, ['party'], seen)!
    expect(next.tags).toContain('party')
    expect(next.id).not.toBe(seen[seen.length - 1])
  })
})
