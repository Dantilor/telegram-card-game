import { ArrowLeft, Check, Layers3, Plus, Trash2 } from 'lucide-react'
import { asset } from './assets'
import './customDeckView.css'

type Props = {
  title: string; description: string; questions: string[]; draft: string; editing: boolean
  setTitle: (value: string) => void; setDescription: (value: string) => void; setDraft: (value: string) => void
  add: () => void; remove: (index: number) => void; save: () => void; back: () => void; cancel: () => void
}

export default function DeckEditorView(p: Props) {
  return <section className="cdv">
    <div className="cdv-titlebar"><button className="cdv-back" aria-label="Назад" onClick={p.back}><ArrowLeft/></button>
      <h1>{p.editing ? 'Редактировать колоду' : 'Новая колода'}</h1></div>
    <div className="cdv-columns">
      <aside className="cdv-art"><img alt="" src={asset('/art/g16.webp')}/>
        <div className="cdv-caption"><div className="cdv-kicker"><Layers3/>GameNight Cards</div><h2>{p.title.trim() || 'Мои вопросы'}</h2></div>
      </aside>
      <div className="cdv-sheet"><div className="cdv-fields">
        <label>Название<input value={p.title} onChange={e => p.setTitle(e.target.value)} placeholder="Например, «Наши истории»"/></label>
        <label>Описание <span>по желанию</span><textarea rows={2} value={p.description} onChange={e => p.setDescription(e.target.value)}/></label>
      </div>
      <div className="cdv-questions"><h2>Вопросы <span aria-live="polite">{p.questions.length}</span></h2>
        <form className="cdv-composer" onSubmit={e => { e.preventDefault(); p.add() }}>
          <input aria-label="Новый вопрос" placeholder="Новый вопрос" value={p.draft} onChange={e => p.setDraft(e.target.value)}/>
          <button type="submit" className="cdv-add" aria-label="Добавить вопрос" disabled={!p.draft.trim()}>
            <Plus aria-hidden/><span>Добавить</span>
          </button>
        </form>
        {p.questions.length === 0 ? <p className="cdv-empty">Добавь хотя бы один вопрос, чтобы сохранить колоду.</p> :
          <ol className="cdv-list">{p.questions.map((q,i) => <li key={i}>
            <span className="cdv-number">{i+1}</span><span>{q}</span>
            <button className="cdv-remove" aria-label={'Удалить вопрос '+(i+1)} onClick={() => p.remove(i)}><Trash2/></button>
          </li>)}</ol>}
      </div><div className="cdv-controls">
        <button className="primary" disabled={!p.title.trim() || !p.questions.length} onClick={p.save}><Check/>Сохранить</button>
        <button className="glass" onClick={p.cancel}>Отмена</button>
      </div></div>
    </div>
  </section>
}
