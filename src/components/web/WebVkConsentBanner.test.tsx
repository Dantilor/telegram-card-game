// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const openDocument = vi.fn()
let published = true

vi.mock('../../legal/LegalProvider', () => ({
  useLegal: () => ({
    status: 'ready',
    records: { agreement: { active: true }, consents: [] },
    openDocument,
  }),
}))
vi.mock('../../analytics/yandexMetrika', () => ({
  enableYandexMetrika: vi.fn(async () => undefined),
  disableYandexMetrika: vi.fn(),
  hitYandexMetrika: vi.fn(),
  purgeMetrikaStorage: vi.fn(),
}))
vi.mock('../../analytics/persistMetrikaConsent', () => ({
  persistMetrikaConsentEvidence: vi.fn(async () => true),
}))
vi.mock('../../analytics/persistVkConsent', () => ({
  persistVkConsentEvidence: vi.fn(async () => true),
}))
vi.mock('../../analytics/vkPixelPrivacy', () => ({
  isVkPrivacyPublished: vi.fn(async () => published),
}))

import { persistMetrikaConsentEvidence } from '../../analytics/persistMetrikaConsent'
import { persistVkConsentEvidence } from '../../analytics/persistVkConsent'
import { enableYandexMetrika, disableYandexMetrika } from '../../analytics/yandexMetrika'
import WebMetrikaConsentBanner from './WebMetrikaConsentBanner'
import MetrikaConsentControls from './MetrikaConsentControls'
import { getMetrikaConsent } from '../../analytics/metrikaConsent'
import { getVkConsent } from '../../analytics/vkPixelConsent'
import { VK_CONSENT_PARAGRAPHS } from './vkConsentText'
import { METRIKA_CONSENT_PARAGRAPHS } from './metrikaConsentText'

const YANDEX_ONLY_TEXT =
  'Мы используем Яндекс Метрику для анализа посещаемости сайта и эффективности рекламы. Метрика включается только с вашего согласия.'
const COMBINED_TEXT =
  'Мы используем Яндекс Метрику и VK Рекламу для анализа посещаемости и эффективности рекламы. Вы можете разрешить использование этих сервисов или отказаться.'

function renderBanner() {
  return render(
    <MemoryRouter>
      <WebMetrikaConsentBanner />
    </MemoryRouter>,
  )
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const settle = () => new Promise((r) => setTimeout(r, 900))

describe('single consent banner with Yandex Metrika + VK Реклама (one-click)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GNH_SHELL', 'web')
    vi.stubEnv('VITE_GNH_METRIKA_ENABLED', '1')
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '1')
    published = true
    localStorage.clear()
    sessionStorage.clear()
    openDocument.mockClear()
    vi.mocked(persistMetrikaConsentEvidence).mockClear()
    vi.mocked(persistVkConsentEvidence).mockClear()
    vi.mocked(enableYandexMetrika).mockClear()
    vi.mocked(disableYandexMetrika).mockClear()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('new visitor sees ONE banner without checkboxes: Разрешить / Отказаться / Позже', async () => {
    renderBanner()
    const region = await screen.findByRole('region')
    expect(screen.getAllByRole('region')).toHaveLength(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(region.textContent).toContain('Аналитика сайта')
    expect(region.textContent).toContain(COMBINED_TEXT)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Разрешить Яндекс Метрику и VK Рекламу' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Отказаться' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Позже' })).toBeTruthy()
    expect(getMetrikaConsent()).toBe('unknown')
    expect(getVkConsent()).toBe('unknown')
    expect(document.querySelector('script#tmr-code')).toBeNull()
  })

  it('«Разрешить» grants both independently (two server records); nothing pre-granted', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Разрешить Яндекс Метрику и VK Рекламу')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('granted')
    expect(persistMetrikaConsentEvidence).toHaveBeenCalledWith('grant')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('grant')
    expect(enableYandexMetrika).toHaveBeenCalled()
  })

  it('«Отказаться» declines both; «Позже» stores nothing', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Позже')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('unknown')
    expect(getVkConsent()).toBe('unknown')
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
    expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
    cleanup()
    sessionStorage.clear()
    renderBanner()
    await screen.findByRole('region')
    click('Отказаться')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('denied')
    expect(getVkConsent()).toBe('denied')
  })

  it('failure to store one grant keeps it off and shows an error', async () => {
    vi.mocked(persistVkConsentEvidence).mockResolvedValueOnce(false)
    renderBanner()
    await screen.findByRole('region')
    click('Разрешить Яндекс Метрику и VK Рекламу')
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('unknown')
  })

  it('«Подробнее» shows both full texts and optional separate choice links', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Подробнее')
    await waitFor(() =>
      expect(document.querySelector('#web-metrika-banner-details')?.textContent).toContain('в это согласие не входит'),
    )
    const text = document.querySelector('#web-metrika-banner-details')?.textContent ?? ''
    for (const p of METRIKA_CONSENT_PARAGRAPHS) {
      expect(text).toContain(p.replace(' Пиксель VK Реклама не подключён; для него потребуется отдельное согласие.', ''))
    }
    for (const p of VK_CONSENT_PARAGRAPHS) expect(text).toContain(p)
    expect(screen.getByRole('button', { name: 'Только Яндекс Метрика' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Только VK Реклама' })).toBeTruthy()
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    click('политике конфиденциальности')
    expect(openDocument).toHaveBeenCalledWith('privacy')
  })

  it('«Подробнее» → только Яндекс: Yandex granted, VK declined, no VK script', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Подробнее')
    click('Только Яндекс Метрика')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('denied')
    expect(persistMetrikaConsentEvidence).toHaveBeenCalledWith('grant')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('decline')
    expect(enableYandexMetrika).toHaveBeenCalled()
  })

  it('«Подробнее» → только VK: VK granted, Yandex declined and not started', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Подробнее')
    click('Только VK Реклама')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getVkConsent()).toBe('granted')
    expect(getMetrikaConsent()).toBe('denied')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('grant')
    expect(persistMetrikaConsentEvidence).toHaveBeenCalledWith('decline')
    expect(enableYandexMetrika).not.toHaveBeenCalled()
  })

  it('VK flag on but privacy NOT published: original Yandex-only banner, unchanged', async () => {
    published = false
    renderBanner()
    const region = await screen.findByRole('region')
    expect(region.getAttribute('aria-label')).toBe('Согласие на Яндекс Метрику')
    expect(region.textContent).toContain(YANDEX_ONLY_TEXT)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Разрешить Метрику' })).toBeTruthy()
    click('Разрешить Метрику')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('unknown')
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
  })

  it('VK feature flag off: Yandex-only behaviour, VK never touched', async () => {
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '')
    renderBanner()
    await screen.findByRole('region')
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    click('Разрешить Метрику')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
    expect(localStorage.getItem('gnh_vk_consent_v1')).toBeNull()
  })

  describe('visitor who already decided on Yandex Metrika', () => {
    it('granted earlier: Yandex is NOT asked again; VK offered once; Разрешить is VK-only', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'granted')
      renderBanner()
      const region = await screen.findByRole('region')
      expect(screen.getAllByRole('region')).toHaveLength(1)
      expect(region.getAttribute('aria-label')).toBe('Согласие на VK Рекламу')
      expect(region.textContent).toContain('Ваш выбор по Яндекс Метрике сохранён')
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
      expect(screen.getByRole('button', { name: 'Разрешить VK Рекламу' })).toBeTruthy()
      expect(getMetrikaConsent()).toBe('granted')
      expect(getVkConsent()).toBe('unknown')
      expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
      click('Разрешить VK Рекламу')
      await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
      expect(getVkConsent()).toBe('granted')
      expect(getMetrikaConsent()).toBe('granted')
      expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
      expect(enableYandexMetrika).not.toHaveBeenCalled()
      expect(disableYandexMetrika).not.toHaveBeenCalled()
    })

    it('the offer is made once: reload / «Позже» never bring it back', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'granted')
      const first = renderBanner()
      await screen.findByRole('region')
      first.unmount()
      sessionStorage.clear()
      renderBanner()
      await settle()
      expect(screen.queryByRole('region')).toBeNull()
      expect(getVkConsent()).toBe('unknown')

      cleanup()
      localStorage.removeItem('gnh_vk_offer_seen_v1')
      renderBanner()
      await screen.findByRole('region')
      click('Позже')
      await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
      expect(getVkConsent()).toBe('unknown')
      expect(persistVkConsentEvidence).not.toHaveBeenCalled()
      cleanup()
      sessionStorage.clear()
      renderBanner()
      await settle()
      expect(screen.queryByRole('region')).toBeNull()
    })

    it('refused earlier: refusal kept; VK offered separately once', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'denied')
      renderBanner()
      await screen.findByRole('region')
      click('Отказаться')
      await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
      expect(getVkConsent()).toBe('denied')
      expect(getMetrikaConsent()).toBe('denied')
      expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
      expect(enableYandexMetrika).not.toHaveBeenCalled()
    })

    it('both decided: no banner', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'granted')
      localStorage.setItem('gnh_vk_consent_v1', 'granted')
      renderBanner()
      await settle()
      expect(screen.queryByRole('region')).toBeNull()
    })

    it('VK decided earlier, Yandex still open: only the original Yandex banner', async () => {
      localStorage.setItem('gnh_vk_consent_v1', 'granted')
      renderBanner()
      const region = await screen.findByRole('region')
      expect(region.textContent).toContain(YANDEX_ONLY_TEXT)
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    })
  })
})

describe('Profile consent controls: independent revocation in the same section', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GNH_SHELL', 'web')
    vi.stubEnv('VITE_GNH_METRIKA_ENABLED', '1')
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '1')
    published = true
    localStorage.clear()
    sessionStorage.clear()
    vi.mocked(persistMetrikaConsentEvidence).mockClear()
    vi.mocked(persistVkConsentEvidence).mockClear()
    vi.mocked(enableYandexMetrika).mockClear()
    vi.mocked(disableYandexMetrika).mockClear()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    localStorage.clear()
  })

  it('shows VK block in the same controls; revoking VK leaves Yandex untouched', async () => {
    localStorage.setItem('gnh_metrika_consent_v2', 'granted')
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    render(<MetrikaConsentControls />)
    expect(await screen.findByText('Яндекс Метрика')).toBeTruthy()
    expect(await screen.findByText('VK Реклама')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Отключить VK Рекламу' }))
    await waitFor(() => expect(getVkConsent()).toBe('denied'))
    expect(getMetrikaConsent()).toBe('granted')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('withdraw')
    expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
    expect(disableYandexMetrika).not.toHaveBeenCalled()
  })

  it('revoking Yandex leaves VK untouched', async () => {
    localStorage.setItem('gnh_metrika_consent_v2', 'granted')
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    render(<MetrikaConsentControls />)
    await screen.findByText('VK Реклама')
    fireEvent.click(screen.getByRole('button', { name: 'Отключить Метрику' }))
    await waitFor(() => expect(getMetrikaConsent()).toBe('denied'))
    expect(getVkConsent()).toBe('granted')
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
  })
})