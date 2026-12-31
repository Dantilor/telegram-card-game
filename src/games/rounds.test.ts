import { describe, it, expect } from 'vitest'
import { aliasReducer } from './alias/reducer'
import { getInitialAliasState } from './alias/state'
import { activityReducer } from './activity/reducer'
import { getInitialActivityState } from './activity/state'
import { initialState as sab, sabotageReducer } from './sabotage/reducer'
import { initialState as quiz, quizReducer } from './quiz/QuizGameContext'
import { getQuestionsByTags } from './quiz/data/questions'

const teams = ['Чай', 'Кофе'].map(name => ({ name, players: ['А', 'Б'], activePlayerIndex: 0 }))
const alias = () => aliasReducer(aliasReducer({
  ...getInitialAliasState(), categoryIds: ['basic'], teams,
}, { type: 'START_GAME' }), { type: 'START_ROUND' })

describe('Team rounds', () => {
  it('passes a fresh word to each team and rotates the host, without a penalty', () => {
    const start = alias()
    const end = aliasReducer(start, { type: 'END_ROUND' })
    expect(end.bag[end.bagIdx]).not.toBe(start.bag[start.bagIdx])
    expect(end.skipped).toBe(0)
    expect(end.teams[0]?.activePlayerIndex).toBe(1)
    expect(end.teams[1]?.activePlayerIndex).toBe(0)
    expect(aliasReducer(end, { type: 'END_ROUND' })).toBe(end)
    const next = aliasReducer(end, { type: 'PASS_TURN' })
    expect(next.currentTeamIndex).toBe(1)
    expect(aliasReducer(next, { type: 'PASS_TURN' })).toBe(next)
  })
  it('rejects late taps before the timer callback in both team games', () => {
    const past = Date.now() - 10
    for (const type of ['GUESSED', 'SKIPPED'] as const) {
      const first = aliasReducer({ ...alias(), roundEndsAt: past }, { type })
      const second = activityReducer({ ...getInitialActivityState(), phase: 'in_round', roundEndsAt: past }, { type })
      for (const state of [first, second]) {
        expect(state).toMatchObject({ guessed: 0, skipped: 0, phase: 'round_results' })
      }
    }
  })
  it('rejects out-of-turn actions', () => {
    const state = getInitialActivityState()
    expect(activityReducer(state, { type: 'PASS_TURN' })).toBe(state)
    expect(activityReducer(state, { type: 'END_ROUND' })).toBe(state)
  })
})

it('Sabotage rejects a self vote or a duplicate, resolves ties and refreshes the task', () => {
  const players = ['1', '2', '3'].map(id => ({ id, name: id }))
  let state = sabotageReducer(sab, { type: 'START_GAME', players, taskDurationSeconds: 30 })
  const seen = new Set<string>()
  for (let i = 0; i < 12; i++) {
    expect(seen.has(state.task)).toBe(false)
    seen.add(state.task)
    for (const _ of players) state = sabotageReducer(state, { type: 'NEXT_ROLE_VIEW' })
    state = sabotageReducer(state, { type: 'START_VOTE' })
    for (const [voterId, targetId] of [['1','2'], ['2','3'], ['3','1']] as const) {
      expect(sabotageReducer(state, { type: 'SET_VOTE', voterId, targetId: voterId })).toBe(state)
      const act = { type: 'SET_VOTE', voterId, targetId } as const
      state = sabotageReducer(state, act)
      expect(sabotageReducer(state, act)).toBe(state)
    }
    expect(state).toMatchObject({ winner: 'saboteur', suspectId: null, phase: 'result' })
    state = sabotageReducer(state, { type: 'START_NEXT_ROUND' })
  }
})

it('Quiz counts one wrong answer per timeout, including late answer taps', () => {
  const room = quizReducer(quiz, { type: 'START_ROOM', tags: [], totalQuestions: 5, timePerQuestionSec: 30 })
  const start = quizReducer(room, { type: 'SET_ROOM_PLAYERS', names: ['А', 'Б'] })
  const first = quizReducer(start, { type: 'TIMER_TIMEOUT', playerId: start.players[0]!.id })
  const playerId = start.players[1]!.id
  expect(quizReducer(first, { type: 'TIMER_TIMEOUT', playerId })).toBe(first)
  const ready = quizReducer(first, { type: 'READY', playerId })
  const last = quizReducer(ready, { type: 'TIMER_TIMEOUT', playerId })
  expect(last.phase).toBe('result')
  for (const player of last.players) expect(player.wrongCount).toBe(1)
  const late = quizReducer({ ...start, questionStartTime: Date.now() - 31000 }, {
    type: 'ANSWER', answerIndex: start.questionQueue[0]!.correctIndex, playerId: start.players[0]!.id, timeMs: 31000,
  })
  expect(late.round[start.players[0]!.id]?.answerIndex).toBe(-1)
  const next = quizReducer(last, { type: 'NEXT_QUESTION' })
  expect(quizReducer(next, { type: 'NEXT_QUESTION' })).toBe(next)
})

it('Quiz packs have usable questions, answer keys and four distinct options', () => {
  const items = getQuestionsByTags([], 10000)
  expect(items.length).toBeGreaterThan(100)
  for (const q of items) {
    expect(q.answers[q.correctIndex], q.id).toBeTruthy()
    expect(new Set(q.answers.map(a => a.trim().toLowerCase())).size, q.id).toBe(4)
  }
})
