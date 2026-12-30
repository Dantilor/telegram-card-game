import { Headphones, Images, Newspaper, Sparkle, ArrowUpRight } from 'lucide-react'
import { GNH_OPERATOR } from '../../lib/gnhOperator'
import { haptic } from '../../utils/telegram'
import { asset } from '../../web-design/assets'
import './HomeCommunitySection.css'

const TELEGRAM_CHANNEL = 'https://t.me/GameNightHostBot_news'
const TELEGRAM_MINI_APP = 'https://t.me/GameNightHostBot?startapp'

export default function HomeCommunitySection() {
  const onOpen = () => haptic('light')

  return (
    <section className="gnh-community" aria-labelledby="gnh-community-title">
      <a
        className="gnh-community__miniapp"
        href={TELEGRAM_MINI_APP}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onOpen}
      >
        <span className="gnh-launch-label">Мини-приложение</span>
        <strong>GameNight Host<br />в Telegram</strong>
        <span className="gnh-launch-button">Открыть <ArrowUpRight size={18} aria-hidden="true" /></span>
        <span className="gnh-launch-art" aria-hidden="true">
          <img alt="" src={asset('/art/host-small.webp')} loading="lazy" />
          <Sparkle /><Sparkle /><Sparkle />
        </span>
      </a>

      <header className="gnh-community__intro">
        <h2 id="gnh-community-title">Новости и поддержка</h2>
      </header>

      <div className="gnh-community__grid">
        <article className="gnh-community-card gnh-community-card--news">
          <div className="gnh-community-card__badge" aria-hidden="true">
            <Newspaper />
          </div>
          <div className="gnh-community-card__body">
            <h3>Новости игр</h3>
            <p>Новые игры, колоды и изменения на сайте.</p>
            <a
              className="gnh-community-card__cta"
              href={TELEGRAM_CHANNEL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onOpen}
            >
              Канал в Telegram
            </a>
          </div>
        </article>

        <article className="gnh-community-card gnh-community-card--support">
          <div className="gnh-community-card__badge" aria-hidden="true">
            <Headphones />
          </div>
          <div className="gnh-community-card__body">
            <h3>Поддержка</h3>
            <p>Вопросы о входе, работе игр и подписке Premium.</p>
            <a
              className="gnh-community-card__cta"
              href={GNH_OPERATOR.supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onOpen}
            >
              Чат в Telegram
            </a>
          </div>
        </article>

        <article className="gnh-community-card gnh-community-card--photos">
          <div className="gnh-community-card__badge" aria-hidden="true">
            <Images />
          </div>
          <div className="gnh-community-card__body">
            <h3>Instagram*</h3>
            <p>Фотографии с игровых вечеров и истории создания игр.</p>
            <a
              className="gnh-community-card__cta"
              href="https://www.instagram.com/gamenighthostbot/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={onOpen}
            >
              @gamenighthostbot
            </a>
          </div>
        </article>
      </div>

      <div className="gnh-community__account">
        <small>* Instagram принадлежит Meta Platforms Inc., деятельность которой признана экстремистской и запрещена в России.</small>
      </div>
    </section>
  )
}
