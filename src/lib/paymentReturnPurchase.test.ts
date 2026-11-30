import { describe, expect, it, vi } from 'vitest'
import type { ConfirmOutcome } from './confirmWebPayment'
import type { PendingWebPayment } from './pendingWebPayment'
import { runPaymentReturnFlow, type PaymentReturnDeps, type PaymentReturnPhase } from './paymentReturnFlow'

const PENDING: PendingWebPayment = { paymentId: 'pay-12345678', accountId: 'acc-1', createdAt: Date.now(), returnedAt: Date.now() }
const confirmed: ConfirmOutcome = { kind: 'confirmed', activeUntil: '2027-01-01T00:00:00.000Z', alreadyDone: false }

function setup(opts: {
  pending?: PendingWebPayment | null
  outcomes?: ConfirmOutcome[]
  premium?: boolean[]
  attempts?: number
  onPurchaseConfirmed?: () => void
}) {
  const outcomes = [...(opts.outcomes ?? [])]
  const premium = [...(opts.premium ?? [true])]
  const phases: PaymentReturnPhase[] = []
  const onPurchaseConfirmed = vi.fn(opts.onPurchaseConfirmed ?? (() => undefined))
  const deps = {
    readPending: vi.fn(() => (opts.pending === undefined ? PENDING : opts.pending)),
    clearPending: vi.fn(),
    confirm: vi.fn(async () => outcomes.shift() ?? ({ kind: 'temporary' } as ConfirmOutcome)),
    currentAccountId: vi.fn(async () => 'acc-1'),
    refreshPremium: vi.fn(async () => ({ isPremium: premium.length > 1 ? premium.shift()! : premium[0]! })),
    sleep: vi.fn(async () => undefined),
    isActive: () => true,
    onPhase: (p: PaymentReturnPhase) => phases.push(p),
    onPurchaseConfirmed,
    attempts: opts.attempts ?? 3,
    intervalMs: 1,
  } satisfies PaymentReturnDeps
  return { deps, onPurchaseConfirmed, phases }
}

describe('premium_purchase signal (server-confirmed only)', () => {
  it('fires exactly once when the server confirmed the order and Premium is visible', async () => {
    const { deps, onPurchaseConfirmed } = setup({ outcomes: [confirmed] })
    expect(await runPaymentReturnFlow(deps)).toBe('success')
    expect(onPurchaseConfirmed).toHaveBeenCalledTimes(1)
    expect(deps.clearPending).toHaveBeenCalledTimes(1)
  })

  it('also fires when the webhook granted first (alreadyDone) — a real YooKassa-confirmed order of this browser', async () => {
    const { deps, onPurchaseConfirmed } = setup({ outcomes: [{ ...confirmed, alreadyDone: true }] })
    expect(await runPaymentReturnFlow(deps)).toBe('success')
    expect(onPurchaseConfirmed).toHaveBeenCalledTimes(1)
  })

  it('does not fire while Premium is not visible yet; fires once on the later successful re-check', async () => {
    const first = setup({ outcomes: [confirmed], premium: [false, false, false] })
    expect(await runPaymentReturnFlow(first.deps)).toBe('error')
    expect(first.onPurchaseConfirmed).not.toHaveBeenCalled()
    expect(first.deps.clearPending).not.toHaveBeenCalled()
    const second = setup({ outcomes: [{ ...confirmed, alreadyDone: true }] })
    expect(await runPaymentReturnFlow(second.deps)).toBe('success')
    expect(second.onPurchaseConfirmed).toHaveBeenCalledTimes(1)
  })

  it('never fires for a plain return without a stored order (restore / other browser / already Premium)', async () => {
    const { deps, onPurchaseConfirmed } = setup({ pending: null, premium: [true] })
    expect(await runPaymentReturnFlow(deps)).toBe('success')
    expect(onPurchaseConfirmed).not.toHaveBeenCalled()
  })

  it('never fires for pending, canceled, rejected, session-lost, temporary or unknown orders', async () => {
    const cases: ConfirmOutcome[][] = [
      [{ kind: 'pending', status: 'pending' }],
      [{ kind: 'canceled' }],
      [{ kind: 'rejected', code: 'amount_mismatch' }],
      [{ kind: 'session_lost' }],
      [{ kind: 'temporary' }],
      [{ kind: 'not_found' }],
    ]
    for (const outcomes of cases) {
      const { deps, onPurchaseConfirmed } = setup({ outcomes, premium: [true], attempts: 2 })
      await runPaymentReturnFlow(deps)
      expect(onPurchaseConfirmed).not.toHaveBeenCalled()
    }
  })

  it('an analytics error can never break the payment flow', async () => {
    const { deps } = setup({
      outcomes: [confirmed],
      onPurchaseConfirmed: () => {
        throw new Error('analytics down')
      },
    })
    expect(await runPaymentReturnFlow(deps)).toBe('success')
    expect(deps.clearPending).toHaveBeenCalledTimes(1)
  })
})