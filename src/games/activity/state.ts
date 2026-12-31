import type { ActivityState, ActivityTeamSlot } from './types'

const LOCAL_KEY = 'ACTIVITY_STATE_V1'

function createEmptyTeamSlot(): ActivityTeamSlot {
  return { name: '', players: [] }
}

export function getInitialActivityState(): ActivityState {
  return {
    categoryIds: [],
    timerSeconds: 60,
    teams: Array.from({ length: 6 }, createEmptyTeamSlot),
    teamCount: 2,
    phase: 'setup',
    currentTeamIndex: 0,
    activeTeamSlots: [],
    teamScores: [0, 0, 0, 0, 0, 0],
    teamGuessed: [0, 0, 0, 0, 0, 0],
    roundEndsAt: null,
    guessed: 0,
    skipped: 0,
    roundEndFired: false,
    currentWord: '',
    currentTaskType: 'explain',
    usedWords: [],
    roundNumber: 1,
  }
}

export function loadActivityState(): ActivityState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return getInitialActivityState()
    const parsed = JSON.parse(raw) as Partial<ActivityState>
    const initial = getInitialActivityState()
    const state = { ...initial, ...parsed }
    if (!Array.isArray(state.teams) || !Array.isArray(state.categoryIds) ||
        !Array.isArray(state.teamScores) || !Array.isArray(state.teamGuessed) ||
        !Array.isArray(state.activeTeamSlots) || !Array.isArray(state.usedWords) ||
        !['setup', 'turn_ready', 'in_round', 'round_results', 'game_over'].includes(state.phase)) return initial
    state.teams = initial.teams.map((fallback, i) => {
      const team = state.teams[i]
      if (!team || typeof team.name !== 'string' || !Array.isArray(team.players)) return fallback
      return { name: team.name, players: team.players.filter(name => typeof name === 'string') }
    })
    if (state.phase !== 'setup' && (state.activeTeamSlots[state.currentTeamIndex] === undefined ||
        (state.phase === 'in_round' && (!state.currentWord || !state.roundEndsAt)))) {
      return { ...initial, teams: state.teams, categoryIds: state.categoryIds }
    }
    return state
  } catch {
    return getInitialActivityState()
  }
}

export function saveActivityState(state: ActivityState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}

export function resetAllActivity(): ActivityState {
  const state = getInitialActivityState()
  saveActivityState(state)
  return state
}
