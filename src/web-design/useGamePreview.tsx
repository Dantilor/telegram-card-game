import { useEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'
import type { Game } from '../data/games'
import { artKeys, collection } from './data'
import { asset } from './assets'

const descriptions: Record<string, string> = {
  bunker: 'Кого стоит взять в укрытие? Раскройте свои козыри и убедите остальных, что без вас никак.',
  'v-teme': 'Дайте свою подсказку и вычислите того, кто понятия не имеет, о чём все говорят.',
  'mafia-shadows': 'Ночью каждый действует втайне. Днём город решает, чьей версии верить.',
  sled: 'У каждого своя часть улик. Объедините находки, восстановите события и раскройте дело.',
  doubles: 'Два человека, одна личность. Задайте неудобный вопрос и решите, кто настоящий.',
  infected: 'Спасайте станцию и следите, кто из экипажа саботирует протоколы.',
  'evening-under-the-tree': 'Три повода собраться за одним столом. Выберите детектив, блеф или разговорную игру.',
}

function GamePreview({ game, start, close }: { game: Game; start: () => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const index = artKeys.indexOf(game.id)
  const metadata = collection[index]
  return <dialog ref={ref} aria-labelledby="modal-heading" onClose={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="sheet"><button type="button" className="close" onClick={close} aria-label="Закрыть"><X/></button>
      <div className="detail"><img src={index >= 0 ? asset('/art/g'+index+'.webp') : game.image} alt=""/>
        <h2 id="modal-heading">{game.title}</h2><small>{[metadata?.people || game.playersLabel, metadata?.type, game.catalogKey === 'online' ? 'Онлайн' : ''].filter(Boolean).join(' · ')}</small>
        <p>{descriptions[game.id] || game.description}</p><div className="actions"><button className="primary" onClick={start}><Play/>Играть</button></div>
      </div>
    </div>
  </dialog>
}

export function useGamePreview(start: (game: Game) => void) {
  const [selected, setSelected] = useState<Game | null>(null)
  function inspect(game: Game) {
    if (game.catalogKey === 'online' || game.id === 'evening-under-the-tree') setSelected(game)
    else start(game)
  }
  const preview = selected && <GamePreview game={selected} close={() => setSelected(null)}
    start={() => { setSelected(null); start(selected) }}/>
  return { inspect, preview }
}
