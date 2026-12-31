import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuizGame } from '../games/quiz/QuizGameContext'
import { hapticSelection, hapticImpact } from '../utils/haptics'
import { haptic } from '../utils/telegram'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import GameExitConfirmModal from '../components/GameExitConfirmModal'
import './QuizQuestion.css'

const CLUTCH_SEC = 3
const TIMER_TICK_MS = 250

function blurActiveElement() {
  const active = document.activeElement
  if (active instanceof HTMLElement) {
    active.blur()
  }
}

function QuizQuestion() {
  const navigate = useNavigate()
  const { state, dispatch } = useQuizGame()
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const clutchHapticRef = useRef(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const question = state.questionQueue[state.currentQuestionIndex]
  const currentPlayer = state.players[state.currentPlayerIndex]
  const turnKey = `${state.currentQuestionIndex}-${state.currentPlayerIndex}`

  const startRef = useRef(state.questionStartTime || Date.now())
  const [leftSec, setLeftSec] = useState(state.timer.leftSec)

  const handingOver = state.questionStartTime === 0

  useEffect(() => {
    startRef.current = state.questionStartTime || Date.now()
    const bonus = state.uiFlags.pauseBonusSeconds ?? 0
    setLeftSec(state.timer.totalSec + bonus)
    clutchHapticRef.current = false
    blurActiveElement()
  }, [turnKey, state.questionStartTime, state.timer.totalSec, state.uiFlags.pauseBonusSeconds])

  useEffect(() => {
    if (handingOver || state.phase !== 'question' || !question || !currentPlayer) return

    const playerId = currentPlayer.id
    const totalSec = state.timer.totalSec
    const pauseBonusSeconds = state.uiFlags.pauseBonusSeconds ?? 0

    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startRef.current) / 1000)
      const nextLeft = Math.max(0, totalSec + pauseBonusSeconds - elapsed)
      setLeftSec(nextLeft)

      if (nextLeft <= CLUTCH_SEC && nextLeft > 0 && !clutchHapticRef.current) {
        clutchHapticRef.current = true
        hapticImpact('medium')
      }

      if (nextLeft <= 0) {
        if (timerRef.current) clearInterval(timerRef.current)
        timerRef.current = null
        dispatch({ type: 'TIMER_TIMEOUT', playerId })
      }
    }, TIMER_TICK_MS)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [
    state.phase,
    handingOver,
    state.currentQuestionIndex,
    state.currentPlayerIndex,
    state.timer.totalSec,
    state.uiFlags.pauseBonusSeconds,
    currentPlayer?.id,
    dispatch,
    question,
  ])

  const clearQuestionTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
  }

  const handleAnswer = (idx: number) => {
    if (handingOver || !currentPlayer) return
    if (state.round[currentPlayer.id]) return

    clearQuestionTimer()
    hapticSelection()
    blurActiveElement()

    const timeMs = Date.now() - startRef.current
    dispatch({ type: 'ANSWER', playerId: currentPlayer.id, answerIndex: idx, timeMs })
  }

  const handleBack = () => {
    setShowExitConfirm(true)
  }

  const handleExitConfirm = (confirmed: boolean) => {
    setShowExitConfirm(false)
    if (!confirmed) return
    haptic('light')
    dispatch({ type: 'RESET' })
    navigate('/quiz')
  }

  const handleHomeClick = () => {
    setShowExitConfirm(true)
    return true
  }

  if (!question || !currentPlayer) return null

  const hasAnswered = !!state.round[currentPlayer.id]
  const canAnswer = !hasAnswered
  const shortOptions = question.answers.every(answer => answer.length <= 22)
  const isClutch = leftSec > 0 && leftSec <= CLUTCH_SEC
  const timerProgress =
    state.timer.totalSec > 0 ? (leftSec / state.timer.totalSec) * 100 : 0

  return (
    <div className="game-page quiz-question">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" onBeforeNavigate={handleHomeClick} />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
      </div>

      <div
        className="quiz-question__turn-banner game-page__panel game-page__panel--glow-a"
        role="status"
        aria-live="polite"
      >
        <span className="quiz-question__turn-label">{handingOver ? 'Передайте телефон' : 'Вопрос к участнику'}</span>
        <span className="quiz-question__turn-name">{currentPlayer.name}</span>
      </div>

      <div className="quiz-question__score-bar">
        <span className="quiz-question__score-item">
          Вопрос {state.currentQuestionIndex + 1} / {state.totalQuestions}
        </span>
      </div>

      {handingOver ? (
        <div className="quiz-question__handoff">
          <p className="game-page__hint">Время пойдёт, когда откроете вопрос.</p>
          <button type="button" className="game-page__cta" onClick={() => {
            hapticSelection()
            dispatch({ type: 'READY', playerId: currentPlayer.id })
          }}>Я готов</button>
        </div>
      ) : (
        <>
          <div className={`quiz-question__timer ${isClutch ? 'quiz-question__timer--clutch' : ''}`}>
            <div
              className={`quiz-question__timer-bar ${isClutch ? 'quiz-question__timer-bar--pulse' : ''}`}
              style={{ width: `${timerProgress}%` }}
            />
            <span className="quiz-question__timer-text">{leftSec} сек</span>
          </div>

          <div key={turnKey} className="game-setup-scroll">
            <div className="quiz-question__card game-page__panel game-page__panel--glow-b">
              <p className="quiz-question__text">{question.text}</p>
            </div>

            <div className={shortOptions ? "quiz-question__answers quiz-question__answers--short" : "quiz-question__answers"}>
              {question.answers.map((ans, idx) => (
                <button
                  key={`${turnKey}-${idx}`}
                  type="button"
                  className="game-page__target quiz-question__answer"
                  onClick={() => handleAnswer(idx)}
                  disabled={!canAnswer}
                >
                  {ans}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="quiz-question__footer">
        <button
          type="button"
          className="quiz-question__exit"
          onClick={handleBack}
        >
          Выйти из игры
        </button>
      </div>

      {showExitConfirm && (
        <GameExitConfirmModal
          hint="Если выйти, весь прогресс будет сброшен."
          onCancel={() => handleExitConfirm(false)}
          onConfirm={() => handleExitConfirm(true)}
        />
      )}
    </div>
  )
}

export default QuizQuestion
