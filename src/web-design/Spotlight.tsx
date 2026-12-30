import { useState, useRef, useEffect } from "react";
import { Play, Pause, ArrowLeft, ArrowRight, Users } from "lucide-react";
import { collection } from "./data";
import { asset } from "./assets";

// Editorial slots in release order. Game information always comes from the catalogue.
const releases = [
  { id: 18, artwork: "g18", scene: "showstage" },
  { id: 0, artwork: "spot1", scene: "shelter" },
  { id: 1, artwork: "g1", scene: "masquerade" },
  { id: 17, artwork: "g17", scene: "winter" },
] as const;
const count = releases.length;
const twoDigits = (n: number) => String(n).padStart(2, "0");

function Atmosphere({ scene }: { scene: (typeof releases)[number]["scene"] }) {
  return (
    <div className={"atmosphere " + scene} aria-hidden="true">
      {Array.from({ length: scene === "winter" ? 38 : 17 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37 + 12) % 100) + "%",
            top: ((i * 23 + 7) % 100) + "%",
            animationDelay: -((i * 1.737) % 8) + "s",
            animationDuration: 4.4 + ((i * 1.03) % 4.5) + "s",
          }}
        />
      ))}
    </div>
  );
}
export function Spotlight({
  onSelect,
  motion,
  blocked,
}: {
  onSelect: (id: number) => void;
  motion: boolean;
  blocked: boolean;
}) {
  const [index, show] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const sceneRef = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const { id, scene } = releases[index];
  const game = collection[id];
  const auto = motion && !reduced;
  const stopped = paused || hidden || !visible || blocked || focused;
  const move = (d: number) => show((i) => (i + count + d) % count);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.3),
      { threshold: [0, 0.3] },
    );
    observer.observe(sceneRef.current!);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);
  return (
    <section
      ref={sceneRef}
      className={"premieres " + scene}
      aria-label="Новинки игр"
      aria-roledescription="Карусель"
      data-stopped={stopped || !auto}
      onFocus={(e) =>
        setFocused(
          e.target.matches(":focus-visible") &&
            !e.target.closest(".reelToggle"),
        )
      }
      onBlur={() => setFocused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        swipe.current =
          e.touches.length === 1
            ? { x: touch.clientX, y: touch.clientY }
            : null;
      }}
      onTouchCancel={() => {
        swipe.current = null;
      }}
      onTouchEnd={(e) => {
        if (!swipe.current) return;
        const touch = e.changedTouches[0],
          dx = touch.clientX - swipe.current.x,
          dy = touch.clientY - swipe.current.y;
        swipe.current = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > 1.4 * Math.abs(dy))
          move(dx < 0 ? 1 : -1);
      }}
    >
      {releases.map((r, i) => (
        <div
          key={r.id}
          aria-hidden="true"
          className={"reelScene " + r.scene + (index === i ? " showing" : "")}
        >
          <img
            alt=""
            src={asset("/art/" + r.artwork + ".webp")}
            {...{ fetchpriority: i === 0 ? "high" : "auto" }}
          />
        </div>
      ))}
      {auto && <Atmosphere key={scene} scene={scene} />}
      {auto && (
        <button
          className="reelToggle"
          aria-label={paused ? "Включить автосмену" : "Приостановить автосмену"}
          onClick={() => setPaused((v) => !v)}
        >
          {paused ? (
            <Play fill="currentColor" />
          ) : (
            <Pause fill="currentColor" />
          )}
        </button>
      )}
      <div className="reelCopy">
        <div className="releaseLabel">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 0C14 9 15 10 24 12C15 14 14 15 12 24C10 15 9 14 0 12C9 10 10 9 12 0Z"
              fill="currentColor"
            />
          </svg>
          Новинки <i aria-hidden="true" />
          <span>
            {twoDigits(index + 1)} <b>/ {twoDigits(count)}</b>
          </span>
        </div>
        <div aria-live={!auto || stopped ? "polite" : "off"} aria-atomic="true">
          <div key={game.id} className="releaseInfo">
            <h2>{game.title}</h2>
            <p>
              {game.people && <><Users />{game.people}<i /></>}
              {game.type}
              {game.online && (
                <>
                  <i />
                  Онлайн
                </>
              )}
            </p>
          </div>
        </div>
        <div className="actions">
          <button className="primary" onClick={() => onSelect(id)}>
            <Play fill="currentColor" />
            Об игре
          </button>
        </div>
      </div>
      <div className="reelControls" role="group" aria-label="Выбрать новинку">
        <button
          className="stepGame"
          onClick={() => move(-1)}
          aria-label="Предыдущая афиша"
        >
          <ArrowLeft />
        </button>
        <div className="reelFrames">
          {releases.map((r, i) => (
            <button
              key={r.id}
              className="reelFrame"
              onClick={() => show(i)}
              aria-pressed={index === i}
              aria-label={"Афиша — " + collection[r.id].title}
            >
              <img alt="" src={asset("/art/g" + r.id + ".webp")} />
              {index === i && (
                <svg
                  className="edgeTrace"
                  viewBox="0 0 80 50"
                  aria-hidden="true"
                  preserveAspectRatio="none"
                >
                  <rect x="1.5" y="1.5" width="77" height="47" rx="11" />
                  <rect
                    className={auto ? "traceTime" : ""}
                    x="1.5"
                    y="1.5"
                    width="77"
                    height="47"
                    rx="11"
                    pathLength="1"
                    onAnimationEnd={(e) => {
                      if (
                        e.animationName === "traceRelease" &&
                        auto &&
                        !stopped
                      )
                        move(1);
                    }}
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
        <button
          className="stepGame"
          onClick={() => move(1)}
          aria-label="Следующая афиша"
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
