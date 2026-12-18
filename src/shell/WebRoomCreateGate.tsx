import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { usePremium } from '../contexts/PremiumContext'
import './webRoomCreateGate.css'

// The standalone room games check Premium synchronously. Hold just the host's
// create action until the WEB account is known. Joining and playing stay live.
const createButtons = 'button[data-a="create"], button[data-a="make"], button[data-gate="create"]'

function isCreateForm(target: EventTarget): target is HTMLFormElement {
  if (!(target instanceof HTMLFormElement)) return false
  if (target.matches('.nym-entry[data-mode="create"], .lsf-entry[data-mode="create"]')) return true
  // VTeme uses one form for both tabs. Only the guest form has a room code.
  return target.id === 'entry' && !target.querySelector('#code')
}

type CreateControl = HTMLButtonElement | HTMLFormElement

export default function WebRoomCreateGate({ children }: { children: ReactNode }) {
  const { loading, authError, refreshPremium } = usePremium()
  const [control, setControl] = useState<CreateControl | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const retrying = useRef(false)
  const needsCheck = loading || authError

  useLayoutEffect(() => {
    const host = dialog.current?.parentElement
    if (!needsCheck || !host) return
    function hold(event: Event, target: CreateControl) {
      event.preventDefault()
      event.stopPropagation()
      setControl(target)
    }
    function click(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target.closest(createButtons) : null
      if (target instanceof HTMLButtonElement) hold(event, target)
    }
    function submit(event: SubmitEvent) {
      if (event.target && isCreateForm(event.target)) hold(event, event.target)
    }
    host.addEventListener('click', click, true)
    host.addEventListener('submit', submit, true)
    return () => {
      host.removeEventListener('click', click, true)
      host.removeEventListener('submit', submit, true)
    }
  }, [needsCheck])

  useEffect(() => {
    if (!control) {
      dialog.current?.close()
      return
    }
    if (needsCheck) {
      if (dialog.current && !dialog.current.open) {
        dialog.current.showModal()
        heading.current?.focus()
      }
      return
    }
    dialog.current?.close()
    setControl(null)
    if (!control.isConnected) return
    if (control instanceof HTMLFormElement) control.requestSubmit()
    else control.click()
  }, [control, needsCheck])

  async function retry() {
    if (retrying.current) return
    retrying.current = true
    try {
      await refreshPremium()
    } finally {
      retrying.current = false
    }
  }

  return (
    <>
      {children}
      <dialog ref={dialog} className="web-room-gate__dialog" aria-labelledby="room-check-title" onCancel={() => setControl(null)}>
        <h2 id="room-check-title" ref={heading} tabIndex={-1} aria-live="polite">
          {loading ? 'Проверяем Premium' : 'Не удалось проверить Premium'}
        </h2>
        <p>{loading ? 'Сверяем доступ ведущего к созданию комнаты.' : 'Проверьте соединение и повторите попытку.'}</p>
        <div className="web-room-gate__actions">
          {!loading && <button type="button" onClick={retry}>Повторить проверку</button>}
          <button type="button" onClick={() => setControl(null)}>Отмена</button>
        </div>
      </dialog>
    </>
  )
}
