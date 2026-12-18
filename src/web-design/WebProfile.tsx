import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  UserRound, Settings2, CircleHelp, LayoutGrid, Camera, PenLine, Image as ImageIcon,
  Mail, X, Palette, Check, Heart, Sparkles, Headphones, Smartphone, Send,
} from 'lucide-react'
import { ProfileLine } from './ProfileLine'
import { getGameById } from '../data/games'
import { gameStartPath } from '../lib/webPremiumCatalog'
import { useGamePreview } from './useGamePreview'
import { Scene } from './ProfileScene'
import { artKeys } from './data'
import { asset } from './assets'
import { characters, themes, useWebAppearance } from './appearance'
import { DrawDialog } from './DesignCatalog'
import { Offer } from './Offer'
import ProfileFaq from '../components/web/ProfileFaq'
import { isStandaloneDisplay } from '../lib/webInstall'
import { openWebInstallPrompt } from '../components/web/WebInstallBanner'
import './webProfile.css'

type Modal = 'edit' | 'theme' | 'email' | 'draw' | null
const sections = [
  ['account', 'Аккаунт', UserRound], ['overview', 'Обзор', LayoutGrid],
  ['settings', 'Настройки', Settings2], ['help', 'Помощь', CircleHelp],
] as const
type Section = typeof sections[number][0]

function sectionFor(hash: string): Section {
  if (hash === '#membership' || hash === '#overview') return 'overview'
  if (hash === '#settings' || hash === '#documents') return 'settings'
  if (['#help', '#faq', '#profile-faq'].includes(hash)) return 'help'
  return 'account'
}

function ProfileDialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} onClose={close} aria-labelledby="modal-heading" onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="sheet webProfileSheet">
      <button className="close" type="button" onClick={close} aria-label="Закрыть"><X/></button>
      <h2 id="modal-heading">{title}</h2>{children}
    </div>
  </dialog>
}

type Props = {
  name: string; localName: string; canRename: boolean; changeName: (name: string) => void; email: string;
  verified: boolean; openEmailOnReturn: boolean; premium: boolean; membership: string;
  account: ReactNode; emailForm: ReactNode; settings: ReactNode; support: () => void; status: ReactNode;
}

export default function WebProfile(props: Props) {
  const { hash, state } = useLocation()
  const section = sectionFor(hash)
  const navigate = useNavigate()
  const { appearance, portrait, save } = useWebAppearance()
  useEffect(() => {
    if (!hash || state?.profileTab) return
    const id = hash === '#faq' ? 'profile-faq' : hash.slice(1)
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [hash, state])
  const [dialog, open] = useState<Modal>(() => props.openEmailOnReturn ? 'email' : null)
  const [draftName, setDraftName] = useState('')
  const [draftAvatar, setDraftAvatar] = useState<number | null>(null)
  function edit() {
    setDraftName(props.localName)
    setDraftAvatar(appearance.avatar)
    open('edit')
  }
  const { inspect, preview } = useGamePreview(game => navigate(gameStartPath(game.id)))
  const caption = props.email || 'Почта не добавлена'
  const premium = () => navigate('/premium')
  return <div className={'webPersona' + (appearance.motion ? '' : ' still')} aria-label="Профиль">
    <section className="wrap persona">
      <div className="identity">
        <button className="webPersonaAvatar" aria-label="Сменить аватар" onClick={edit}><img src={portrait} alt=""/><span><Camera/></span></button>
        <div className="intro"><div className="name">
          <h1 className={props.name.length > 12 ? 'long' : undefined}>{props.name}</h1>
          <span className={props.premium ? 'badge active' : 'badge'}>{props.premium ? 'Premium' : 'Free'}</span>
        </div><div className="email"><Mail/><span>{caption}</span></div></div>
      </div>
      <div className="personalize">
        <button className="press violet edit" onClick={edit}><PenLine/>Редактировать</button>
        <button className="press white change" onClick={() => open('theme')}><ImageIcon/>Сменить обложку</button>
      </div>
      <Scene theme={appearance.theme} motion={appearance.motion} onPlay={() => open('draw')}/>
    </section>
    <section className="wrap profile">
      <nav className="tabs" aria-label="Разделы профиля">{sections.map(([key, title, Icon]) =>
        <button key={key} aria-current={section === key ? 'page' : undefined} onClick={() => navigate('#' + key, { preventScrollReset: true, state: { profileTab: true } })}>
          <Icon/>{title}
        </button>)}</nav>
      {props.status}
      <div className="reveal" key={section}>
        {section === 'account' && <div className="split"><aside><UserRound/><h2>Аккаунт</h2>
          <p>Почта поможет вернуть доступ к покупкам на другом устройстве.</p></aside>
          <div className="lines" id="account">
            <ProfileLine icon={Mail} detail={props.verified ? 'Почта подтверждена' : 'Войти по почте'} onClick={() => open('email')}>{caption}</ProfileLine>
            {props.account}
          </div></div>}
        {section === 'overview' && <div id="membership">
          <Offer label={props.premium ? 'Мой Premium' : 'Посмотреть тарифы'} open={premium}/>
          <div className="split"><aside><LayoutGrid/><h2>Обзор</h2><p>{props.membership}</p></aside><div className="lines">
            <ProfileLine icon={Heart} detail={import.meta.env.MODE === 'web' ? 'Любимые игры и вопросы' : 'Вопросы из ваших колод'} onClick={() => navigate(props.premium ? '/favorites' : '/premium?focus=plans&from=favorites')}>Избранное</ProfileLine>
            <ProfileLine icon={LayoutGrid} onClick={() => navigate('/games')}>Каталог игр</ProfileLine>
          </div></div></div>}
        {section === 'settings' && <div className="split"><aside><Settings2/><h2>Настройки</h2>
          <p>Оформление профиля и разрешения на обработку данных.</p></aside><div className="lines">
          <ProfileLine icon={Palette} detail={themes[appearance.theme][0]} onClick={() => open('theme')}>Обложка</ProfileLine>
          <button type="button" className="line" role="switch" aria-checked={appearance.motion} onClick={() => save({ motion: !appearance.motion })}>
            <Sparkles/><span><strong>Анимации профиля</strong><small>Сияние портала и движение обложки</small></span>
            <i className={'webProfileToggle' + (appearance.motion ? ' on' : '')} aria-hidden/>
          </button>{props.settings}</div></div>}
        {section === 'help' && <div className="split"><aside><Headphones/><h2>Помощь</h2>
          <p>Команда GameNight Host ответит в Telegram.</p>
          <button className="primary" onClick={props.support}><Send/>Написать в поддержку</button>
          {!isStandaloneDisplay() && <ProfileLine icon={Smartphone} onClick={openWebInstallPrompt}>Установить на телефон</ProfileLine>}
        </aside><div className="lines"><ProfileFaq/></div></div>}
      </div>
    </section>
    {preview}
    {dialog === 'draw' && <DrawDialog pool={artKeys.map((_, i) => i)} close={() => open(null)} select={id => { open(null); const game = getGameById(artKeys[id]); if (game) inspect(game) }}/>}
    {dialog === 'email' && <ProfileDialog title="Почта аккаунта" close={() => open(null)}>{props.emailForm}</ProfileDialog>}
    {dialog === 'theme' && <ProfileDialog title="Обложка профиля" close={() => open(null)}><div className="themes">
      {themes.map(([label, file], i) => <button key={file} className={'themeOption option' + i} aria-pressed={appearance.theme === i}
        style={{backgroundImage: 'url(' + asset('/art/' + file + '.webp') + ')'}} onClick={() => { save({theme: i}); open(null) }}>
        <span>{label}</span>{appearance.theme === i && <Check/>}
      </button>)}</div></ProfileDialog>}
    {dialog === 'edit' && <ProfileDialog title="Твой профиль" close={() => open(null)}>
      <form onSubmit={e => { e.preventDefault(); save({ avatar: draftAvatar }); if (props.canRename) props.changeName(draftName); open(null) }}>
        <p>Выбери аватар</p><div className="choices">{characters.map((label, i) => <button key={label} type="button" aria-label={label}
          aria-pressed={draftAvatar === i || (draftAvatar === null && portrait === asset('/art/avatar' + i + '.webp'))} onClick={() => setDraftAvatar(i)}>
          <img src={asset('/art/avatar' + i + '.webp')} alt=""/>
        </button>)}</div>
        {props.canRename && <label>Имя в игре<input value={draftName} maxLength={40} autoComplete="nickname" placeholder="Игрок" onChange={e => setDraftName(e.target.value)}/></label>}
        <button className="primary full" type="submit">Сохранить</button>
      </form>
    </ProfileDialog>}
  </div>
}
