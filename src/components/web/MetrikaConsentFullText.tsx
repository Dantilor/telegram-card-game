import './WebMetrikaConsentBanner.css'
import { useVkPixelAvailable } from '../../analytics/useVkPixelAvailable'
import { METRIKA_CONSENT_PARAGRAPHS, METRIKA_CONSENT_TITLE, METRIKA_CONSENT_VERSION } from './metrikaConsentText'

const VK_NOT_CONNECTED_NOTE = 'Пиксель VK Реклама не подключён; для него потребуется отдельное согласие.'
const VK_SEPARATE_CONSENT_NOTE =
  'Пиксель VK Реклама в это согласие не входит: для него предусмотрено отдельное согласие.'

/** Full consent text, available before the visitor chooses. Wording lives in metrikaConsentText.ts. */
export default function MetrikaConsentFullText({
  className = '',
  defaultOpen = false,
  hideSummary = false,
}: {
  className?: string
  defaultOpen?: boolean
  /** Banner: the text is revealed by its own «Подробнее» control, so no nested summary. */
  hideSummary?: boolean
}) {
  // Once VK is actually offered, a note that it is "not connected" would be false.
  const vkAvailable = useVkPixelAvailable()
  const body = (
    <div className="web-metrika-consent-text__body" role="document" aria-label={METRIKA_CONSENT_TITLE}>
      <p className="web-metrika-consent-text__title">
        {METRIKA_CONSENT_TITLE} (редакция {METRIKA_CONSENT_VERSION})
      </p>
      {METRIKA_CONSENT_PARAGRAPHS.map((text) => (
        <p key={text.slice(0, 40)} className="web-metrika-consent-text__p">
          {vkAvailable ? text.replace(VK_NOT_CONNECTED_NOTE, VK_SEPARATE_CONSENT_NOTE) : text}
        </p>
      ))}
    </div>
  )
  if (hideSummary) {
    return <div className={`web-metrika-consent-text web-metrika-consent-text--flat ${className}`.trim()}>{body}</div>
  }
  return (
    <details className={`web-metrika-consent-text ${className}`.trim()} open={defaultOpen || undefined}>
      <summary className="web-metrika-consent-text__summary">Полный текст согласия</summary>
      {body}
    </details>
  )
}