import { asset } from "./assets";
import { themes } from "./appearance";
import { useEffect, useRef } from "react";
import { Sparks } from "./Sparks";

function Radiant({ kind = "" }: { kind?: string }) {
  return (
    <svg className={"ray " + kind} viewBox="0 0 54 54" aria-hidden="true">
      <path
        d="M27 1Q30 24 52 26Q30 30 27 52Q23 30 2 26Q24 23 27 1Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Host({
  original = false,
  onDraw,
  motion,
}: {
  original?: boolean;
  onDraw: () => void;
  motion: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      !motion ||
      !matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)")
        .matches
    )
      return;
    function move(e: PointerEvent) {
      const b = el!.getBoundingClientRect();
      el!.style.setProperty(
        "--tilt",
        ((e.clientX - b.left) / b.width - 0.5) * 8 + "deg",
      );
      el!.style.setProperty(
        "--lean",
        (0.5 - (e.clientY - b.top) / b.height) * 6 + "deg",
      );
    }
    function stop() {
      el!.style.removeProperty("--tilt");
      el!.style.removeProperty("--lean");
    }
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", stop);
    return () => {
      stop();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", stop);
    };
  }, [motion]);
  return (
    <button
      className={original ? "host" : "host hostik"}
      ref={ref}
      onClick={onDraw}
      aria-label={
        original ? "Вытянуть карту у Хитреца" : "Вытянуть карту у Хостика"
      }
    >
      <svg className="trail" viewBox="0 0 660 420" aria-hidden="true">
        <path d="M28 211C-38 168 20 57 81 72C142 89 101 131 69 98C25 55 147 17 195 21M524 337C612 404 669 289 613 314C557 338 678 395 669 222" />
      </svg>
      {!original && (
        <span className="halo">
          <span />
        </span>
      )}
      <div className="hostFloat">
        <picture>
          <source
            media="(max-width:760px)"
            srcSet={asset(
              original ? "/art/host-small.webp" : "/art/hostik-sm.webp",
            )}
          />
          <img
            src={asset(original ? "/art/host.webp" : "/art/hostik.webp")}
            alt=""
            width="1260"
            height="840"
          />
        </picture>
        {original && (
          <svg className="pulseLine" viewBox="0 0 600 400" aria-hidden="true">
            <path d="M140 159C147 -42 448 -45 455 167M454 308C461 420 146 426 140 350" />
          </svg>
        )}
      </div>
      {motion && <Sparks />}
      <Radiant kind="north" />
      <Radiant kind="south" />
      <span className="prompt">Тяни карту!</span>
    </button>
  );
}
export function Scene({
  theme,
  motion,
  onPlay,
}: {
  theme: number;
  motion: boolean;
  onPlay: () => void;
}) {
  return (
    <div className={"profileArt theme" + theme} key={theme}>
      {theme === 0 || theme === 3 ? (
        <Host original={theme === 3} motion={motion} onDraw={onPlay} />
      ) : (
        <button aria-label="Вытянуть игру" className="world" onClick={onPlay}>
          <img src={asset("/art/" + themes[theme][1] + ".webp")} alt="" />
          {motion && <Sparks />}
        </button>
      )}
    </div>
  );
}
