import { describe, expect, it } from 'vitest'
import { getQuestionsByTags, QUIZ_QUESTIONS } from './quiz/data/questions'
import { TAGS as topics } from './quiz/types'
import { ALL_CARDS, pickCard } from './truth-dare/data/cards'
import { TAGS } from './truth-dare/types'
import { computeFinalStats, createPlayer, initRound, skipAnswer, startVotingPhase, submitVote, computeRoundResults } from './phrase-translator/engine'
import { preparePhrasesForGame } from './phrase-translator/phrases'
import { points, standings } from './standings'

describe('Game content', () => {
  it('keeps the original answer key when mixing options and covers each topic', () => {
    const source = new Map(QUIZ_QUESTIONS.map(q => [q.id, q]))
    expect(source.size).toBe(QUIZ_QUESTIONS.length)
    for (const tag of topics) {
      const pack = getQuestionsByTags([tag], 20)
      expect(new Set(pack.map(q => q.id)).size).toBe(20)
      for (const q of pack) {
        expect(q.tags).toContain(tag)
        const original = source.get(q.id)!
        expect(q.answers[q.correctIndex]).toEqual(original.answers[original.correctIndex])
        expect(q.answers).not.toBe(original.answers)
      }
    }
  })

  it('keeps only selected categories even after the level runs out', () => {
    expect(new Set(ALL_CARDS.map(c => c.id)).size).toBe(ALL_CARDS.length)
    for (const tag of TAGS) {
      for (const type of ['truth', 'dare'] as const) {
        const used: string[] = []
        for (let i = 0; i < 30; i++) {
          const card = pickCard(type, 1, [tag], used)!
          expect(card.type).toBe(type)
          expect(card.tags).toContain(tag)
          expect(used).not.toContain(card.id)
          used.push(card.id)
        }
      }
    }
  })

  it('prevents indistinguishable auto answers and self votes', () => {
    const players = Array.from({ length: 10 }, (_, i) => createPlayer('Игрок ' + i))
    let state = initRound(0, preparePhrasesForGame(5)[0]!)
    for (const player of players) state = skipAnswer(state, player.id, players)!
    expect(new Set(state.answers.map(a => a.text)).size).toBe(players.length)
    const voting = startVotingPhase(state)
    expect(submitVote(voting, players[0]!.id, players, state.answers[0]!.id)).toBeNull()
    const scores = computeRoundResults(voting, players.length)
    expect(scores.every(result => !result.pointsEarned)).toBe(true)
    expect(computeFinalStats(players, {}, {}).winners).toEqual([])
  })

  it('shares places fairly and uses the correct word form', () => {
    const board = standings([10, 4, 10, 1], (a, b) => b - a)
    expect(board.map(row => row.rank)).toEqual([1, 1, 3, 4])
    expect([1, 2, 5, 11, -21, 22].map(points)).toEqual([
      '1 очко', '2 очка', '5 очков', '11 очков', '-21 очко', '22 очка',
    ])
  })
})
