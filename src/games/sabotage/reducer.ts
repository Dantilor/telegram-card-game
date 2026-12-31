import type { SabotageState } from './types'
import { pickRandomTask } from './data/tasks'

export type SabotageAction =
  | { type: 'START_GAME'; players: Array<{ id: string; name: string }>; taskDurationSeconds: number }
  | { type: 'START_NEXT_ROUND' }
  | { type: 'NEXT_ROLE_VIEW' }
  | { type: 'SET_VOTE'; voterId: string; targetId: string }
  | { type: 'START_VOTE' }
  | { type: 'BACK_FROM_TASK' }
  | { type: 'RESET' }

export function sabotageReducer(state: SabotageState, action: SabotageAction): SabotageState {
  switch (action.type) {
    case 'START_GAME':
    case 'START_NEXT_ROUND': {
      const first = action.type === 'START_GAME'
      if (!first && state.phase !== 'result') return state
      const players = first ? action.players : state.players
      if (players.length < 3) return state
      const recent = first ? [] : state.recentTasks
      const task = pickRandomTask(recent)
      const saboteurIdx = Math.floor(Math.random() * players.length)
      const saboteurId = players[saboteurIdx]!.id
      const updated = players.map((p, i) => ({
        ...p,
        role: i === saboteurIdx ? ('saboteur' as const) : ('player' as const),
      }))
      return {
        players: updated,
        phase: 'role',
        roleViewIndex: 0,
        task,
        recentTasks: [...recent.filter(t => t !== task), task],
        taskDurationSeconds: first ? action.taskDurationSeconds : state.taskDurationSeconds,
        votes: {},
        voteCollectIndex: 0,
        saboteurId,
        winner: null,
        suspectId: null,
      }
    }
    case 'NEXT_ROLE_VIEW':
      if (state.phase !== 'role') return state
      if (state.roleViewIndex >= state.players.length - 1) {
        return { ...state, phase: 'task', roleViewIndex: 0 }
      }
      return { ...state, roleViewIndex: state.roleViewIndex + 1 }
    case 'START_VOTE':
      return state.phase === 'task' ? { ...state, phase: 'vote' } : state
    case 'SET_VOTE': {
      const { voterId, targetId } = action
      if (state.phase !== 'vote' || voterId !== state.players[state.voteCollectIndex]?.id ||
          voterId === targetId || !state.players.some(p => p.id === targetId)) return state
      const votes = { ...state.votes, [voterId]: targetId }
      if (state.voteCollectIndex >= state.players.length - 1) {
        const voteCounts: Record<string, number> = {}
        state.players.forEach((p) => { voteCounts[p.id] = 0 })
        Object.values(votes).forEach((id) => {
          voteCounts[id] = (voteCounts[id] ?? 0) + 1
        })
        const max = Math.max(0, ...Object.values(voteCounts))
        const tied = Object.entries(voteCounts).filter(([, c]) => c === max)
        const votedOut = tied.length === 1 && max > 0 ? tied[0]![0] : null
        const correct = votedOut === state.saboteurId
        return {
          ...state,
          phase: 'result',
          votes,
          suspectId: votedOut,
          voteCollectIndex: 0,
          winner: correct ? 'team' : 'saboteur',
        }
      }
      return { ...state, votes, voteCollectIndex: state.voteCollectIndex + 1 }
    }
    case 'BACK_FROM_TASK':
      if (state.phase !== 'task') return state
      return {
        ...state,
        phase: 'role',
        roleViewIndex: Math.max(0, state.players.length - 1),
      }
    case 'RESET':
      return initialState
    default:
      return state
  }
}

export const initialState: SabotageState = {
  players: [],
  phase: 'setup',
  roleViewIndex: 0,
  task: '',
  recentTasks: [],
  suspectId: null,
  taskDurationSeconds: 180,
  votes: {},
  voteCollectIndex: 0,
  saboteurId: null,
  winner: null,
}
