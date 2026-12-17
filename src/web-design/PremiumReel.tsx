import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { asset } from "./assets";
import { collection } from "./data";

// Editorial selection of titles marked Premium in the supplied WEB catalogue.
const picks = [
  {
    id: 17,
    focus: "65%",
    text: "Три игры под одной ёлкой. Распутайте дело, поймайте друга на блефе или поговорите по душам.",
  },
  {
    id: 8,
    focus: "61%",
    text: "До прихода гостей минута, а торт уже съеден. Раздайте роли и придумайте себе алиби.",
  },
  {
    id: 5,
    focus: "40%",
    text: "Вы почти справились с заданием. Кто из своих всё это время мешал вам победить?",
  },
  {
    id: 7,
    focus: "50%",
    text: "Рассказать о самом неловком свидании или показать, как ты флиртуешь без слов? Выбор за тобой.",
  },
  {
    id: 4,
    focus: "53%",
    text: "Покажи «отпуск» без единого слова. Команда успеет угадать до сигнала?",
  },
  {
    id: 9,
    focus: "38%",
    text: "«Я уже выхожу». Сколько на самом деле ждать друга? Переведите его фразу на честный язык.",
  },
  {
    id: 10,
    focus: "49%",
    text: "Кому из друзей подаришь резиновую утку в очках? Убеди всех, что ему без неё никак.",
  },
  {
    id: 11,
    focus: "20%",
    text: "Байкал или Алтай? Всмотритесь в снимок и поспорьте, куда вас занесло на этот раз.",
  },
];
export function PremiumReel({
  motion,
  children,
}: {
  motion: boolean;
  children: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const [paused, pause] = useState(false);
  const [hidden, hide] = useState(document.hidden);
  const [visible, show] = useState(true);
  const [focused, setFocused] = useState(false);
  const [reduced, reduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const root = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const auto = motion && !reduced;
  const stopped = !auto || paused || !visible || focused || hidden;
  const move = (dir: number) =>
    setActive((i) => (i + dir + picks.length) % picks.length);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => reduce(media.matches);
    const visibility = () => hide(document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => show(entry.intersectionRatio >= 0.38),
      { threshold: [0, 0.38] },
    );
    observer.observe(root.current!);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const entry = picks[active],
    game = collection[entry.id];
  return (
    <div
      ref={root}
      role="region"
      aria-label="Игры Premium"
      aria-roledescription="Карусель"
      className="nightPoster film"
      data-stop={stopped}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onFocus={(e) =>
        setFocused(
          e.target.matches(":focus-visible") &&
            !e.target.closest(".filmToggle"),
        )
      }
      onBlur={() => setFocused(false)}
      onTouchStart={(e) => {
        const t = e.touches[0];
        start.current =
          e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
      onTouchEnd={(e) => {
        if (!start.current) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.current.x,
          dy = t.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy))
          move(dx < 0 ? 1 : -1);
      }}
    >
      {[-1, 0, 1].map(offset => {
        const index = (active + offset + picks.length) % picks.length;
        const { id, focus } = picks[index];
        return <div
          className={"filmLayer" + (index === active ? " playing" : "")}
          key={id}
          aria-hidden="true"
        >
          <img
            decoding="async"
            src={asset("/art/g" + id + ".webp")}
            alt=""
            style={{ objectPosition: focus + " 50%" }}
          />
        </div>;
      })}
      {children}
      <div className="filmBottom">
        <div aria-live={stopped ? "polite" : "off"} aria-atomic="true">
          <div key={entry.id} className="filmCaption">
            <strong>
              <span className="filmPosition">
                {active + 1} из {picks.length}.{" "}
              </span>
              {game.title}
            </strong>
            <p>{entry.text}</p>
          </div>
        </div>
        <div className="filmNav">
          <div className="filmProgress" aria-hidden="true">
            <strong key={entry.id}>
              {String(active + 1).padStart(2, "0")}
            </strong>
            <div className="filmTrack">
              <div
                key={entry.id}
                className={auto ? "filmTime timed" : "filmTime"}
                style={
                  auto
                    ? undefined
                    : { width: ((active + 1) / picks.length) * 100 + "%" }
                }
                onAnimationEnd={(e) => {
                  if (e.animationName === "storyTime" && !stopped) move(1);
                }}
              />
            </div>
            <span>{String(picks.length).padStart(2, "0")}</span>
          </div>
          <div
            className="filmControls"
            role="group"
            aria-label="Управление афишей"
          >
            <button
              type="button"
              aria-keyshortcuts="ArrowLeft"
              aria-label="Предыдущая игра Premium"
              onClick={() => move(-1)}
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            {auto && (
              <button
                type="button"
                className="filmToggle"
                aria-label={
                  paused ? "Продолжить показ игр" : "Приостановить показ игр"
                }
                onClick={() => pause(!paused)}
              >
                {paused ? (
                  <Play aria-hidden="true" fill="currentColor" />
                ) : (
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="4" y="2.5" width="4.3" height="15" rx="1.7" />
                    <rect x="11.7" y="2.5" width="4.3" height="15" rx="1.7" />
                  </svg>
                )}
              </button>
            )}
            <button
              type="button"
              aria-keyshortcuts="ArrowRight"
              aria-label="Следующая игра Premium"
              onClick={() => move(1)}
            >
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
