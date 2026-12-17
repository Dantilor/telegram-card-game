import { useState } from "react";
import { Star, Sparkle, Moon, Sun, Shuffle, Play } from "lucide-react";
import { collection } from "./data";
import { asset } from "./assets";

export function DeckIcon() {
  return (
    <span aria-hidden="true" className="miniDeck">
      <i />
      <i />
      <i>
        <Sparkle fill="currentColor" />
      </i>
    </span>
  );
}

function deal(pool: number[], avoid?: number) {
  const deck = pool.slice();
  for (let n = deck.length - 1; n > 0; n--) {
    const j = Math.floor(Math.random() * (n + 1));
    [deck[n], deck[j]] = [deck[j], deck[n]];
  }
  if (deck.length > 3 && avoid !== undefined)
    return deck.filter((id) => id !== avoid).slice(0, 3);
  return deck.slice(0, 3);
}

export function Draw({
  pool,
  onSelect,
}: {
  pool: number[];
  onSelect: (id: number) => void;
}) {
  const [hand, setHand] = useState(() => deal(pool));
  const [index, choose] = useState<number | null>(null);
  const [round, increment] = useState(0);
  const game = index === null ? null : collection[hand[index]];
  return (
    <section className="drawing">
      <h2 id="modal-heading">{game ? "Твой выбор" : "Вытяни игру"}</h2>
      <p>
        {game
          ? "Вот во что сыграем сегодня"
          : hand.length > 1
            ? "Коснись любой карты, чтобы открыть игру."
            : "Открой карту из своей подборки."}
      </p>
      <div
        key={round}
        className={"hand count" + hand.length + (game ? " chosen" : "")}
      >
        {hand.map((id, i) => {
          const Symbol = [Moon, Star, Sun][i];
          return (
            <button
              key={id}
              className={"chance " + (index === i ? "picked" : "")}
              aria-label={"Карта " + (i + 1)}
              disabled={index !== null}
              onClick={() => choose(i)}
            >
              <span className="flip">
                <span className="back">
                  <Sparkle />
                  <Symbol />
                  <Sparkle />
                </span>
                <span className="face">
                  <img src={asset("/art/g" + id + ".webp")} alt="" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {game && (
          <div className="reveal">
            <h3>{game.title}</h3>
            <p>
              {game.people} · {game.type}
            </p>
            <button className="primary full" onClick={() => onSelect(game.id)}>
              <Play />
              Об игре
            </button>
          </div>
        )}
      </div>
      {hand.length > 1 && (
        <button
          className="link full"
          onClick={() => {
            increment((n) => n + 1);
            setHand(deal(pool, game?.id));
            choose(null);
          }}
        >
          <Shuffle />
          Перемешать
        </button>
      )}
    </section>
  );
}
