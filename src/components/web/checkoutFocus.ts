let focusEmailOnArrival = false

export function focusEmailAfterCheckout() {
  if (!focusEmailOnArrival) return
  focusEmailOnArrival = false
  document.querySelector<HTMLInputElement>('.gState-form input[autocomplete="email"]')?.focus()
}

/** The checkout and its legal documents are sibling portals in document.body. */
export function manageWebCheckoutFocus(planId?: string) {
  const checkout = document.querySelector<HTMLElement>('.premium-overlay[role="dialog"]')
  if (!checkout) return
  // The plan button is briefly disabled on activation and can lose focus before React commits.
  const opener = (planId && document.querySelector<HTMLElement>(
    `button[data-action="choose-plan"][data-plan="${CSS.escape(planId)}"]`,
  )) || document.activeElement
  checkout.tabIndex = -1
  const app = document.getElementById('root')
  const wasInert = app?.inert
  if (app) app.inert = true
  checkout.focus({ preventScroll: true })

  function topDialog() {
    const dialogs = document.querySelectorAll<HTMLElement>('body > [role="dialog"][aria-modal="true"]')
    return dialogs[dialogs.length - 1] ?? checkout
  }

  function cycleTab(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.defaultPrevented) return
    const dialog = topDialog()
    const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex]',
    )).filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.getClientRects().length)
    const first = controls[0] ?? dialog
    const last = controls[controls.length - 1] ?? dialog
    const active = document.activeElement
    const atEdge = event.shiftKey ? active === first || active === dialog : active === last
    if (atEdge || !dialog.contains(active)) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next.focus()
    }
  }

  document.addEventListener('keydown', cycleTab)
  return () => {
    document.removeEventListener('keydown', cycleTab)
    checkout.removeAttribute('tabindex')
    if (app) app.inert = Boolean(wasInert)
    focusEmailOnArrival = window.location.pathname === '/login'
    if (!focusEmailOnArrival && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
  }
}
