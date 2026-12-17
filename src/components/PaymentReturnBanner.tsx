import type { PaymentReturnPhase } from '../lib/paymentReturnFlow'
import { CircleCheck, Clock3, CircleAlert, KeyRound, RefreshCw, WifiOff, CircleX } from 'lucide-react'
import { StatePanel } from '../web-design/WebStates'

type Props = {
  phase: PaymentReturnPhase
  onRetry: () => void
  onLogin: () => void
  onGames: () => void
}

const COPY: Record<
  Exclude<PaymentReturnPhase, 'idle'>,
  { icon: typeof CircleCheck; title: string; text: string }
> = {
  checking: {
    icon: RefreshCw,
    title: 'Проверяем оплату…',
    text: 'Это занимает несколько секунд. Не закрывайте страницу и не оплачивайте повторно.',
  },
  success: {
    icon: CircleCheck,
    title: 'Оплата подтверждена!',
    text: 'Premium активирован. Все игры уже доступны.',
  },
  pending: {
    icon: Clock3,
    title: 'Платёж ещё обрабатывается',
    text: 'Банк ещё не передал подтверждение. Если вы уже оплатили, повторно платить не нужно: Premium включится сам.',
  },
  error: {
    icon: WifiOff,
    title: 'Не удалось проверить оплату',
    text: 'Связь с платёжной системой временно недоступна. Деньги не потеряны: проверьте ещё раз через минуту.',
  },
  failed: {
    icon: CircleAlert,
    title: 'Платёж не удалось сопоставить',
    text: 'Если деньги списаны, напишите в поддержку и укажите время оплаты. Повторно платить не нужно.',
  },
  canceled: {
    icon: CircleX,
    title: 'Платёж отменён',
    text: 'Деньги не списаны. Вы можете выбрать тариф и оплатить снова.',
  },
  session_lost: {
    icon: KeyRound,
    title: 'Не удалось восстановить сессию',
    text: 'Войдите в аккаунт, с которого совершали покупку: подойдёт email, указанный для чека. Повторно платить не нужно.',
  },
}

export default function PaymentReturnBanner({ phase, onRetry, onLogin, onGames }: Props) {
  if (phase === 'idle') return null
  const copy = COPY[phase]
  const canRetry = phase === 'pending' || phase === 'error' || phase === 'failed' || phase === 'session_lost'
  const tone = phase === 'success' ? 'good' : phase === 'pending' || phase === 'checking' ? 'waiting' : 'alert'
  return <section className="gState" data-testid="payment-return" data-phase={phase}
    role={phase === 'checking' ? 'status' : 'alert'} aria-live="polite">
    <StatePanel art="premium-host" icon={copy.icon} kicker="Оплата Premium" tone={tone} title={copy.title} description={copy.text}>
      {phase === 'success' && <p className="gState-note">Email из чека сохранён вместе с покупкой. Premium доступен без повторной регистрации.</p>}
      <div className="gState-actions">
        {phase === 'success' && <button className="primary" onClick={onGames}>К играм</button>}
        {phase === 'session_lost' && <button className="primary" onClick={onLogin}>Войти по email</button>}
        {canRetry && <button className={phase === 'session_lost' ? 'gState-link' : 'primary'} onClick={onRetry}>Проверить ещё раз</button>}
      </div>
    </StatePanel>
  </section>
}
