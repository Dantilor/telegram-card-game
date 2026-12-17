import { useId } from "react";

const lettering = {
  talk: {
    label: "О чем поговорим?",
    colors: ["#7132ed", "#dc277e"],
    path: "M4 21Q132 3 283 9 M303 10Q326 10 343 14Q348 16 352 27Q360 22 368 15Q380 16 390 13",
  },
  popular: {
    label: "Популярные",
    colors: ["#7325a9", "#ed4725"],
    path: "M4 28Q63 17 111 18 M144 17Q183 15 228 15 M254 15Q335 15 391 24Q344 22 305 31",
  },
  fresh: {
    label: "Новые игры",
    colors: ["#5134cd", "#0085a3"],
    path: "M3 27Q123 4 299 14 M333 17Q358 18 386 22 M46 32Q102 21 194 23",
  },
} as const;

export function InkHeading({ kind }: { kind: keyof typeof lettering }) {
  const id = "ink" + useId().replace(/:/g, "");
  const { label, path, colors } = lettering[kind];
  return (
    <h2 className={"inkHeading " + kind}>
      <span className="brush">
        <span className="inkLabel">{label}</span>
        <svg className="inkTrail" viewBox="0 0 408 42" aria-hidden="true">
          <defs>
            <linearGradient id={id}>
              <stop stopColor={colors[0]} />
              <stop offset="1" stopColor={colors[1]} />
            </linearGradient>
          </defs>
          <path pathLength="1" d={path} stroke={"url(#" + id + ")"} />
        </svg>
        {kind === "talk" ? (
          <svg className="inkAccent" aria-hidden="true" viewBox="0 0 34 36">
            <path d="M5 15Q7 7 11 3M14 21Q20 14 29 11M17 29L30 30" />
          </svg>
        ) : kind === "popular" ? (
          <svg className="inkAccent" aria-hidden="true" viewBox="0 0 48 52">
            <path
              d="M25 3C28 19 6 19 7 35C8 55 42 52 41 30Q41 23 35 17Q36 24 31 25Q35 13 25 3Z"
              fill="#ff642b"
              stroke="#ad283c"
              strokeWidth="2.6"
            />
            <path
              d="M25 24Q25 30 18 36C12 48 35 49 31 36Q30 31 25 24Z"
              fill="#ffe574"
              stroke="none"
            />
            <path
              d="M9 10L13 14M2 19L6 20"
              stroke="#d63247"
              strokeWidth="3.1"
            />
          </svg>
        ) : (
          <svg className="inkAccent" aria-hidden="true" viewBox="0 0 54 54">
            <path
              d="M22 8Q24 27 41 30Q24 33 22 51Q19 33 3 30Q19 27 22 8Z"
              fill="#ffdc60"
              stroke="#49249e"
              strokeWidth="2.7"
            />
            <path
              d="M42 3V17M35 10H49M5 12L9 16"
              stroke="#1075aa"
              strokeWidth="3.5"
            />
          </svg>
        )}
      </span>
    </h2>
  );
}
