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

describe('single consent banner with Yandex Metrika + VK Реклама', () => {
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

  it('new visitor sees exactly ONE banner (no dialog, no second banner) with two independent choices', async () => {
    renderBanner()
    const region = await screen.findByRole('region')
    expect(screen.getAllByRole('region')).toHaveLength(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(region.textContent).toContain('Аналитика сайта')
    expect(region.textContent).toContain(COMBINED_TEXT)
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes.map((b) => b.checked)).toEqual([false, false])
    expect(screen.getByLabelText('Яндекс Метрика')).toBeTruthy()
    expect(screen.getByLabelText('VK Реклама')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Отказаться' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Позже' })).toBeTruthy()
    // Nothing is stored or started by merely seeing the banner.
    expect(getMetrikaConsent()).toBe('unknown')
    expect(getVkConsent()).toBe('unknown')
    expect(document.querySelector('script#tmr-code')).toBeNull()
  })

  it('«Разрешить выбранное» is disabled until a service is chosen (nothing pre-ticked)', async () => {
    renderBanner()
    await screen.findByRole('region')
    const primary = screen.getByRole('button', { name: 'Разрешить выбранное' }) as HTMLButtonElement
    expect(primary.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('VK Реклама'))
    expect(primary.disabled).toBe(false)
  })

  it('only Yandex chosen: Yandex granted, VK refused, VK never starts', async () => {
    renderBanner()
    await screen.findByRole('region')
    fireEvent.click(screen.getByLabelText('Яндекс Метрика'))
    click('Разрешить выбранное')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('denied')
    expect(persistMetrikaConsentEvidence).toHaveBeenCalledWith('grant')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('decline')
    expect(enableYandexMetrika).toHaveBeenCalled()
    expect(document.querySelector('script#tmr-code')).toBeNull()
  })

  it('only VK chosen: VK granted, Yandex refused and NOT started', async () => {
    renderBanner()
    await screen.findByRole('region')
    fireEvent.click(screen.getByLabelText('VK Реклама'))
    click('Разрешить выбранное')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getVkConsent()).toBe('granted')
    expect(getMetrikaConsent()).toBe('denied')
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('grant')
    expect(persistMetrikaConsentEvidence).toHaveBeenCalledWith('decline')
    expect(enableYandexMetrika).not.toHaveBeenCalled()
  })

  it('both chosen: both granted', async () => {
    renderBanner()
    await screen.findByRole('region')
    fireEvent.click(screen.getByLabelText('Яндекс Метрика'))
    fireEvent.click(screen.getByLabelText('VK Реклама'))
    click('Разрешить выбранное')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('granted')
    expect(enableYandexMetrika).toHaveBeenCalled()
  })

  it('«Отказаться» refuses both; «Позже» stores nothing and only hides for the session', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Позже')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('unknown')
    expect(getVkConsent()).toBe('unknown')
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
    cleanup()
    sessionStorage.clear()
    renderBanner()
    await screen.findByRole('region')
    click('Отказаться')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('denied')
    expect(getVkConsent()).toBe('denied')
  })

  it('failure to store one choice keeps it off and shows an error; the other choice still applies', async () => {
    vi.mocked(persistVkConsentEvidence).mockResolvedValueOnce(false)
    renderBanner()
    await screen.findByRole('region')
    fireEvent.click(screen.getByLabelText('Яндекс Метрика'))
    fireEvent.click(screen.getByLabelText('VK Реклама'))
    click('Разрешить выбранное')
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('unknown')
  })

  it('«Подробнее» shows both full consent texts and links to the privacy policy', async () => {
    renderBanner()
    await screen.findByRole('region')
    click('Подробнее')
    await waitFor(() => expect(document.querySelector('#web-metrika-banner-details')?.textContent).toContain('в это согласие не входит'))
    const text = document.querySelector('#web-metrika-banner-details')?.textContent ?? ''
    for (const p of METRIKA_CONSENT_PARAGRAPHS) {
      // The Yandex note about VK is updated once VK is offered; compare without that sentence.
      expect(text).toContain(p.replace(' Пиксель VK Реклама не подключён; для него потребуется отдельное согласие.', ''))
    }
    for (const p of VK_CONSENT_PARAGRAPHS) expect(text).toContain(p)
    expect(text).toContain('Пиксель VK Реклама в это согласие не входит')
    expect(text).not.toContain('не подключён')
    click('политике конфиденциальности')
    expect(openDocument).toHaveBeenCalledWith('privacy')
  })

  it('VK flag on but VK-aware privacy NOT published: the original Yandex-only banner, unchanged', async () => {
    published = false
    renderBanner()
    const region = await screen.findByRole('region')
    expect(region.getAttribute('aria-label')).toBe('Согласие на Яндекс Метрику')
    expect(region.textContent).toContain(YANDEX_ONLY_TEXT)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Разрешить Метрику' })).toBeTruthy()
    click('Подробнее')
    expect(document.querySelector('#web-metrika-banner-details')?.textContent).toContain('Пиксель VK Реклама не подключён')
    click('Разрешить Метрику')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(getMetrikaConsent()).toBe('granted')
    expect(getVkConsent()).toBe('unknown')
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
    // And VK is not offered afterwards either.
    cleanup()
    renderBanner()
    await settle()
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('VK feature flag off: byte-for-byte the previous behaviour (Yandex-only), VK never touched', async () => {
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '')
    renderBanner()
    const region = await screen.findByRole('region')
    expect(region.textContent).toContain(YANDEX_ONLY_TEXT)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    click('Разрешить Метрику')
    await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
    expect(persistVkConsentEvidence).not.toHaveBeenCalled()
    expect(localStorage.getItem('gnh_vk_consent_v1')).toBeNull()
    expect(localStorage.getItem('gnh_vk_offer_seen_v1')).toBeNull()
  })

  describe('visitor who already decided on Yandex Metrika', () => {
    it('granted earlier: Yandex is NOT asked again, VK is offered once inside the same banner, VK stays off', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'granted')
      renderBanner()
      const region = await screen.findByRole('region')
      expect(screen.getAllByRole('region')).toHaveLength(1)
      expect(region.getAttribute('aria-label')).toBe('Согласие на VK Рекламу')
      expect(region.textContent).toContain('Ваш выбор по Яндекс Метрике сохранён')
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
      expect(screen.queryByRole('button', { name: 'Разрешить Метрику' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Разрешить VK Рекламу' })).toBeTruthy()
      // Nothing changed on screen alone.
      expect(getMetrikaConsent()).toBe('granted')
      expect(getVkConsent()).toBe('unknown')
      expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
      expect(document.querySelector('script#tmr-code')).toBeNull()
      click('Разрешить VK Рекламу')
      await waitFor(() => expect(screen.queryByRole('region')).toBeNull())
      expect(getVkConsent()).toBe('granted')
      expect(getMetrikaConsent()).toBe('granted')
      expect(persistMetrikaConsentEvidence).not.toHaveBeenCalled()
      expect(enableYandexMetrika).not.toHaveBeenCalled()
      expect(disableYandexMetrika).not.toHaveBeenCalled()
    })

    it('the offer is made once: a reload (even without an answer) and «Позже» never bring it back', async () => {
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

    it('refused earlier: the refusal is kept; VK is still offered separately, once', async () => {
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

    it('both decided: no banner at all', async () => {
      localStorage.setItem('gnh_metrika_consent_v2', 'granted')
      localStorage.setItem('gnh_vk_consent_v1', 'granted')
      renderBanner()
      await settle()
      expect(screen.queryByRole('region')).toBeNull()
      cleanup()
      localStorage.setItem('gnh_metrika_consent_v2', 'denied')
      localStorage.setItem('gnh_vk_consent_v1', 'denied')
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

  it('shows a second block only for VK, inside the same controls; revoking VK leaves Yandex untouched', async () => {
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

  it('VK withdrawal is applied locally even if the server cannot record it, and is retried later', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    vi.mocked(persistVkConsentEvidence).mockResolvedValueOnce(false)
    render(<MetrikaConsentControls />)
    await screen.findByText('VK Реклама')
    fireEvent.click(screen.getByRole('button', { name: 'Отключить VK Рекламу' }))
    await waitFor(() => expect(getVkConsent()).toBe('denied'))
    await waitFor(() => expect(localStorage.getItem('gnh_vk_withdraw_pending')).toBe('1'))
  })

  it('VK block is hidden until the VK-aware privacy is published (unless a choice already exists)', async () => {
    published = false
    render(<MetrikaConsentControls />)
    await screen.findByText('Яндекс Метрика')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByText('VK Реклама')).toBeNull()
    cleanup()
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    render(<MetrikaConsentControls />)
    expect(await screen.findByText('VK Реклама')).toBeTruthy()
  })
})