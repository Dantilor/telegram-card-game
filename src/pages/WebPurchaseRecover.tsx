import { useCallback, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { isWebShell } from '../config/shell'
import { completeEmailCode, ensureWebSession, startEmailCode } from '../lib/webAuth'
import { premiumPhase } from '../lib/emailAccountSync'
import { useWebSession } from '../shell/WebSessionContext'
import { usePremium } from '../contexts/PremiumContext'
import HomeButton from '../components/HomeButton'
import { Mail, MailCheck, KeyRound } from 'lucide-react'
import { StatePanel, StateBack } from '../web-design/WebStates'

const AUTH_ERROR_HINTS: Record<string, string> = {
  owner_only: 'Этот вход через Telegram сейчас недоступен. Войдите по email.',
  auth_error: 'Не удалось войти через Telegram. Попробуйте email.',
  csrf_failed: 'Сессия устарела. Обновите страницу.',
}

/**
 * Email login and Premium recovery directly in Chrome/Safari/PWA.
 * The mailbox delivers a six-digit code; nobody needs to open a link
 * in a different browser.
 */
export default function WebPurchaseRecover() {
  const [params] = useSearchParams()
  const recovering = useLocation().pathname === '/recover'
  const navigate = useNavigate()
  const webSession = useWebSession()
  const { refreshPremium } = usePremium()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [challengeId, setChallengeId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(() => {
    const err = (params.get('error') || '').trim()
    return err ? AUTH_ERROR_HINTS[err] || 'Не удалось завершить вход. Попробуйте ещё раз.' : null
  })

  const start = useCallback(async () => {
    if (!email.trim() || busy || !webSession.ready) return
    setBusy(true)
    setStatus(null)
    try {
      // /login can be opened in a fresh browser without a WEB session.
      // Create or reuse the local guest session before requesting a code.
      const current = webSession.session?.webAccountId
        ? webSession.session
        : await ensureWebSession()
      if (!current?.webAccountId) throw new Error('web_session_missing')
      const sent = await startEmailCode(email.trim())
      setChallengeId(sent.challengeId)
      setCode('')
      setStatus('Код отправлен на почту. Введите 6 цифр здесь — Safari или другое приложение открывать не нужно.')
    } catch (e) {
      const err = e as Error & { status?: number; code?: string }
      setStatus(err.status === 429
        ? 'Слишком много запросов. Подождите минуту и попробуйте снова.'
        : err.code === 'email_already_verified'
          ? 'Чтобы войти под другой почтой, сначала выйдите из текущего аккаунта.'
          : 'Не удалось отправить код. Проверьте соединение и попробуйте снова.')
    } finally {
      setBusy(false)
    }
  }, [busy, email, webSession])

  const finish = useCallback(async () => {
    if (!challengeId || !/^[0-9]{6}$/.test(code) || busy) return
    setBusy(true)
    setStatus(null)
    try {
      await completeEmailCode(challengeId, code)
      await webSession.refreshSession()
      const result = await premiumPhase(refreshPremium)
      const toast = result === 'restored' ? 'Premium восстановлен!' : 'Аккаунт готов к игре'
      navigate('/profile', { replace: true, state: { emailAuthToast: toast, emailSyncPhase: result } })
    } catch (e) {
      const err = e as Error & { status?: number; code?: string }
      setStatus(err.status === 429
        ? 'Слишком много попыток. Запросите новый код чуть позже.'
        : err.code === 'invalid_code'
          ? 'Неверный или истёкший код. Проверьте цифры или запросите новый.'
          : 'Не удалось завершить вход. Попробуйте ещё раз.')
    } finally {
      setBusy(false)
    }
  }, [busy, challengeId, code, navigate, refreshPremium, webSession])

  const onSend = (e: FormEvent) => { e.preventDefault(); void start() }
  const onVerify = (e: FormEvent) => { e.preventDefault(); void finish() }

  if (!isWebShell()) {
    return <div className="profile-page"><p>Вход по email доступен только на сайте GameNight Host.</p><HomeButton /></div>
  }

  return (
    <div className="gState">
      <StateBack onBack={() => navigate('/profile')}>В профиль</StateBack>
      <StatePanel art={recovering ? 'salon' : 'portal-sm'} icon={challengeId ? MailCheck : recovering ? KeyRound : Mail}
        kicker={challengeId ? 'Проверка почты' : recovering ? 'Доступ к играм' : 'Аккаунт'}
        title={challengeId ? 'Введите код' : recovering ? 'Вернуть Premium' : 'Войти по email'}
        description={challengeId ? 'Введите шесть цифр из письма или запросите новый код.' :
          recovering ? 'Укажите почту, которую использовали при покупке. Пришлём код для восстановления доступа.' :
          'Пришлём шестизначный код на вашу почту. Действующие покупки на этот адрес появятся после входа.'}>
        <form className="gState-form" onSubmit={onSend}>
          <label >
            Ваш email
            <input
              type="email"

              value={email}
              onChange={(e) => { setEmail(e.target.value); setChallengeId(null); setCode('') }}
              placeholder="name@example.com"
              autoComplete="email"
              inputMode="email"
              disabled={busy}
              required
            />
          </label>
          {!challengeId && (
            <button type="submit" className="primary" disabled={busy || !webSession.ready || !email.trim()}>
              {busy ? 'Отправка…' : 'Получить код'}
            </button>
          )}
        </form>
        {challengeId && (
          <form className="gState-form" onSubmit={onVerify}>
            <label >
              Код из письма
              <input
                type="text"

                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="000000"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="[0-9]{6}"
                required
                className="gState-code" data-testid="login-email-code"
              />
            </label>
            <button className="primary" type="submit"
              disabled={busy || code.length !== 6}>
              {busy ? 'Проверка…' : 'Войти и открыть Premium'}
            </button>
            <button className="gState-link" type="button" onClick={() => void start()} disabled={busy}>
              Отправить новый код
            </button>
          </form>
        )}
        {status && <p className="gState-note" role="status">{status}</p>}
        <p className="gState-note">
          <Link to="/">На главную</Link> · <Link to="/profile">Профиль</Link>
        </p>
      </StatePanel>
    </div>
  )
}
