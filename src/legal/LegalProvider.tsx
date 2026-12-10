import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import LazyLegalDocumentModal from '../components/LazyLegalDocumentModal'
import { blockAnalyticsTransport } from './analyticsGate'
import { LegalClientError, legalApiBase } from './client'
import { preloadDocuments } from './documentCache'
import { PROFILE_DOCUMENTS } from './catalog'
import { getInitData } from '../lib/telegram'
import { waitForInitData } from '../lib/waitForInitData'
import { subscribeTelegramSdkReady } from '../lib/telegramSdk'
import { fetchGetWithRetry } from '../lib/fetchWithRetry'
import { afterCriticalImages, scheduleWhenIdle } from '../utils/scheduleWhenIdle'
import type { OwnLegalRecords } from './types'

type Viewer = { id: string; version?: string }

type LegalContextValue = {
  records: OwnLegalRecords | null
  status: 'loading' | 'ready' | 'anonymous' | 'error'
  error: string | null
  refreshRecords: () => Promise<void>
  openDocument: (id: string, version?: string) => void
  postLegal: (path: string, body?: Record<string, unknown>) => Promise<unknown>
}

const LegalContext = createContext<LegalContextValue | null>(null)

const LEGAL_POST_TIMEOUT_MS = 7_000

async function requestLegal(
  path: string,
  method: 'GET' | 'POST',
  body?: Record<string, unknown>
): Promise<unknown> {
  const base = legalApiBase(import.meta.env)
  const initData = getInitData()
  if (!initData) {
    throw new LegalClientError('auth_required', 401, 'Откройте приложение внутри Telegram.')
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'x-telegram-init-data': initData,
  }
  if (body) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    if (method === 'GET') {
      // Bounded critical budget — bare fetch previously could hang forever on a dead path.
      response = await fetchGetWithRetry(
        `${base}${path}`,
        { method: 'GET', headers, credentials: 'omit' },
        fetch,
        { profile: 'critical' }
      )
    } else {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), LEGAL_POST_TIMEOUT_MS)
      try {
        response = await fetch(`${base}${path}`, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          credentials: 'omit',
          signal: controller.signal,
        })
      } finally {
        clearTimeout(timeoutId)
      }
    }
  } catch {
    throw new LegalClientError('network', 0, 'Нет соединения. Подтверждение не сохранено.')
  }
  const text = await response.text()
  if (!response.ok) {
    let message = 'Запрос не выполнен. Подтверждение не сохранено.'
    let code = `http_${response.status}`
    if (text && text.length < 500 && !/initData|auth_date/i.test(text)) {
      try {
        const parsed = JSON.parse(text) as { message?: unknown; error?: unknown }
        if (typeof parsed.message === 'string' && parsed.message.trim()) message = parsed.message.trim()
        if (typeof parsed.error === 'string' && /^[a-z0-9_]+$/.test(parsed.error)) code = parsed.error
      } catch {
        message = 'Запрос не выполнен. Подтверждение не сохранено.'
      }
    }
    throw new LegalClientError(code, response.status, message)
  }
  if (!text) return {}
  return JSON.parse(text) as unknown
}

export function LegalProvider({ children }: { children: ReactNode }) {
  const [records, setRecords] = useState<OwnLegalRecords | null>(null)
  const [status, setStatus] = useState<LegalContextValue['status']>('loading')
  const [error, setError] = useState<string | null>(null)
  const [viewer, setViewer] = useState<Viewer | null>(null)
  const inFlightRef = useRef<Promise<void> | null>(null)

  const refreshRecords = useCallback(async () => {
    if (inFlightRef.current) return inFlightRef.current
    // Collection is disabled in this product flow, including older grants.
    blockAnalyticsTransport()
    const run = (async () => {
      // Wait briefly for async SDK; never invent a Telegram identity.
      const initData = (await waitForInitData(2500)) || getInitData()
      if (!initData) {
        blockAnalyticsTransport()
        setRecords(null)
        setStatus('anonymous')
        setError(null)
        return
      }
      try {
        const data = (await requestLegal('/api/legal/me', 'GET')) as OwnLegalRecords
        setRecords(data)
        setStatus('ready')
        setError(null)
      } catch (reason) {
        blockAnalyticsTransport()
        setStatus('error')
        setError(reason instanceof LegalClientError ? reason.message : 'Не удалось проверить согласия.')
      }
    })()
    inFlightRef.current = run.finally(() => {
      inFlightRef.current = null
    })
    return inFlightRef.current
  }, [])

  useEffect(() => {
    // Defer /api/legal/me until after first paint so it does not race entry assets
    // and /api/me on weak mobile links. Consent sheet still gates on status === 'ready'.
    let cancelled = false
    const start = () => {
      if (!cancelled) void refreshRecords()
    }
    const cancelIdle = scheduleWhenIdle(start, 900)
    const unsubscribeSdk = subscribeTelegramSdkReady(() => {
      if (!cancelled) void refreshRecords()
    })
    // Тексты документов не нужны для первого кадра Home: сначала hero, затем idle.
    let cancelDocIdle: (() => void) | null = null
    const cancelWait = afterCriticalImages(() => {
      cancelDocIdle = scheduleWhenIdle(() => preloadDocuments(PROFILE_DOCUMENTS.map((document) => document.id)), 5000)
    })
    return () => {
      cancelled = true
      cancelIdle()
      unsubscribeSdk()
      cancelWait()
      cancelDocIdle?.()
    }
  }, [refreshRecords])

  const openDocument = useCallback((id: string, version?: string) => setViewer({ id, version }), [])
  const closeDocument = useCallback(() => setViewer(null), [])

  const value = useMemo<LegalContextValue>(
    () => ({
      records,
      status,
      error,
      refreshRecords,
      openDocument,
      postLegal: (path, body) => requestLegal(path, 'POST', body),
    }),
    [records, status, error, refreshRecords, openDocument]
  )

  return (
    <LegalContext.Provider value={value}>
      {children}
      {viewer && (
        <LazyLegalDocumentModal
          key={`${viewer.id}:${viewer.version ?? 'active'}`}
          documentId={viewer.id}
          version={viewer.version}
          onClose={closeDocument}
        />
      )}
    </LegalContext.Provider>
  )
}

export function useLegal(): LegalContextValue {
  const value = useContext(LegalContext)
  if (!value) throw new Error('useLegal requires LegalProvider')
  return value
}
