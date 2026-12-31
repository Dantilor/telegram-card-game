import type { TDState, TDPlayer, CardType, VoteChoice } from './types'
import { pickCard } from './data/cards'
import {
  applyCompletion,
  applyRefusal,
  applyNotCounted,
  applyShameCardHeroism,
} from './tdEngine'

export type TDAction =
  | { type: 'START'; players: Array<{ name: string }>; totalSteps: number; tags: string[] }
  | { type: 'CHOICE'; choice: CardType }
  | { type: 'COMPLETED' }
  | { type: 'REFUSED' }
  | { type: 'REROLL' }
  | { type: 'VOTE'; playerId: string; vote: 'ok' | 'notCounted' }
  | { type: 'FINISH_VOTE' }
  | { type: 'REVIEW_CARD' }
  | { type: 'CONTINUE_10' }
  | { type: 'RESET' }
  | { type: 'REVIEW_CHOICE' }

function createPlayer(id: string, name: string): TDPlayer {
  return {
    id,
    name,
    courage: 0,
    refusalsSinceChallenge: 0,
    shame: 0,
    respect: 0,
    truthCounted: 0,
    dareCounted: 0,
    notCounted: 0,
    tokens: { rerollSameLevel: 1 },
    streakCompleted: 0,
    currentLevel: 1,
  }
}

function remember(state: TDState): string[] {
  const id = state.currentCard!.id
  return [...state.usedCardIds.filter(used => used !== id), id]
}

function finishTurn(state: TDState, player: TDPlayer, result: VoteChoice | null = null): TDState {
  const stepCount = state.stepCount + 1
  const updated = state.shameCardActive ? { ...player, refusalsSinceChallenge: 0 } : player
  return {
    ...state,
    players: state.players.map(p => p.id === player.id ? updated : p),
    usedCardIds: remember(state),
    currentPlayerIndex: (state.currentPlayerIndex + 1) % state.players.length,
    stepCount,
    phase: stepCount >= state.totalStepsTarget ? 'result' : 'choice',
    currentChoice: null,
    currentCard: null,
    shameCardActive: false,
    vote: { enabled: false, votes: {}, result },
  }
}

export function tdReducer(state: TDState, action: TDAction): TDState {
  switch (action.type) {
    case 'START': {
      if (action.players.length < 2 || !action.tags.length) return state
      const players = action.players.map((p, i) =>
        createPlayer(`p-${i}-${Date.now()}`, p.name.trim() || `Игрок ${i + 1}`)
      )
      return {
        players,
        currentPlayerIndex: 0,
        stepCount: 0,
        totalStepsTarget: action.totalSteps,
        phase: 'choice',
        currentChoice: null,
        currentCard: null,
        currentLevel: 1,
        shameCardActive: false,
        selectedTags: action.tags,
        usedCardIds: [],
        vote: { enabled: false, votes: {}, result: null },
      }
    }
    case 'CHOICE': {
      const player = state.players[state.currentPlayerIndex]
      if (!player || state.phase !== 'choice') return state
      const challenge = player.refusalsSinceChallenge >= 3
      const level = challenge ? (action.choice === 'truth' ? 4 : 3) : player.currentLevel
      const card = state.currentCard?.type === action.choice ? state.currentCard
        : pickCard(action.choice, level, state.selectedTags, state.usedCardIds)
      if (!card) return state
      return {
        ...state, phase: 'card', currentChoice: action.choice, currentCard: card,
        currentLevel: card.level, shameCardActive: challenge,
      }
    }
    case 'REVIEW_CHOICE':
      return state.phase === 'card' ? { ...state, phase: 'choice' } : state
    case 'REVIEW_CARD':
      return state.phase === 'vote' && !Object.keys(state.vote.votes).length
        ? { ...state, phase: 'card', vote: initialState.vote } : state
    case 'COMPLETED': {
      const player = state.players[state.currentPlayerIndex]
      const card = state.currentCard
      if (state.phase !== 'card' || !player || !card) return state
      if (state.shameCardActive) {
        return finishTurn(state, applyShameCardHeroism(applyCompletion(player, card.type, card.level)))
      }
      return { ...state, phase: 'vote', vote: { enabled: true, votes: {}, result: null } }
    }
    case 'REFUSED': {
      const player = state.players[state.currentPlayerIndex]
      if (state.phase !== 'card' || !player || !state.currentCard) return state
      return finishTurn(state, applyRefusal(player))
    }
    case 'REROLL': {
      const player = state.players[state.currentPlayerIndex]
      const card = state.currentCard
      if (state.phase !== 'card' || !player || !card || player.tokens.rerollSameLevel <= 0) return state
      const usedCardIds = remember(state)
      const next = pickCard(card.type, card.level, state.selectedTags, usedCardIds)
      if (!next || next.id === card.id) return state
      const players = state.players.map(p => p.id === player.id
        ? { ...p, tokens: { ...p.tokens, rerollSameLevel: p.tokens.rerollSameLevel - 1 } } : p)
      return { ...state, players, usedCardIds, currentCard: next, currentLevel: next.level }
    }
    case 'VOTE': {
      if (state.phase !== 'vote' || state.vote.votes[action.playerId] ||
          !state.players.some((p, i) => i !== state.currentPlayerIndex && p.id === action.playerId)) return state
      const votes = { ...state.vote.votes, [action.playerId]: action.vote }
      return { ...state, vote: { ...state.vote, votes } }
    }
    case 'FINISH_VOTE': {
      const player = state.players[state.currentPlayerIndex]
      const card = state.currentCard
      const votes = Object.values(state.vote.votes)
      if (state.phase !== 'vote' || !player || !card || votes.length !== state.players.length - 1) return state
      if (votes.filter(v => v === 'notCounted').length > votes.length / 2) {
        return finishTurn(state, applyNotCounted(player), 'notCounted')
      }
      return finishTurn(state, applyCompletion(player, card.type, card.level), 'ok')
    }
    case 'CONTINUE_10':
      if (state.phase !== 'result') return state
      return { ...state, stepCount: 0, totalStepsTarget: 10, phase: 'choice' }
    case 'RESET':
      return initialState
    default:
      return state
  }
}

export const initialState: TDState = {
  players: [],
  currentPlayerIndex: 0,
  stepCount: 0,
  totalStepsTarget: 20,
  phase: 'setup',
  currentChoice: null,
  currentCard: null,
  currentLevel: 1,
  shameCardActive: false,
  selectedTags: [],
  usedCardIds: [],
  vote: { enabled: false, votes: {}, result: null },
}
