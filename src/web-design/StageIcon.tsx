import { useId, type ReactElement } from "react";

// Enamel, faceted glass and warm metal. Paints live in the instance's SVG
// so cards can repeat across dialogs, even if a different game is hidden.
const enamel = {
  gold: ["#fff7c6", "#ffcb59", "#f39829", "#a04a1d"],
  brass: ["#fff8c4", "#e7ae65", "#9d5740", "#512238"],
  pearl: ["#ffffff", "#e8f4ff", "#aebfdc", "#665a92"],
  ink: ["#595078", "#352754", "#1a143a", "#0f0927"],
  violet: ["#eca7ff", "#ae63fe", "#6730d1", "#371481"],
  lagoon: ["#9afff2", "#2dd9d0", "#008d99", "#004466"],
  blue: ["#bceaff", "#59afff", "#3b58d1", "#242478"],
  jade: ["#b5ffc7", "#53d997", "#088366", "#013949"],
  crimson: ["#ffb1ad", "#ff4f68", "#d30d3a", "#680932"],
  coral: ["#ffeb98", "#ff9654", "#f2432e", "#8d1c48"],
  pink: ["#ffcdde", "#ff76ac", "#c12979", "#700e5a"],
} as const;
type Paints = Record<keyof typeof enamel, string>;
const border = "#371c44";
const ivory = "#fff4c4";

function gleam(x: number, y: number, r: number, fill = ivory) {
  return (
    <path
      stroke="none"
      fill={fill}
      transform={"translate(" + x + " " + y + ") scale(" + r / 10 + ")"}
      d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"
    />
  );
}

function ruby(p: Paints) {
  return (
    <g>
      <path
        d="M32 56 6 31 4 18 12 9 23 8 32 15 41 8 52 9 60 18 58 31Z"
        fill={p.crimson}
        stroke="#7b1230"
      />
      <g stroke="none">
        <path d="m6 31 6-22 6 13 14 34Z" fill="#ec1c46" />
        <path d="m32 15 14 7-14 10-14-10Z" fill="#ff7983" />
        <path d="m18 22 14 10v24Z" fill="#cd0f34" />
        <path d="M32 56V32l14-10Z" fill="#f7324b" />
        <path d="m32 56 14-34 12 9Z" fill="#9e0638" />
        <path d="m46 22 6-13 6 22Z" fill="#cd0f41" />
        <path d="m12 9 11-1 9 7-14 7Z" fill="#ffaea2" />
        <path d="m41 8 11 1-6 13-14-7Z" fill="#ff434e" />
      </g>
      <path
        d="M7 21 13 11l9-1M43 10l7 1"
        stroke="#fff4e2"
        fill="none"
        strokeWidth="2.4"
      />
      {gleam(17, 19, 8, "#fff")}
    </g>
  );
}

function flame(p: Paints) {
  return (
    <g>
      <path
        fill={p.crimson}
        stroke="#8a1435"
        d="M30 60C9 59 3 39 15 24q-1 9 4 10C14 21 39 21 30 3q19 7 14 30 6-4 5-13C64 39 52 60 30 60Z"
      />
      <path
        stroke="none"
        fill={p.coral}
        d="M26 57Q12 49 15 37q1 6 7 7C17 30 40 27 35 13q10 10 5 26l8-8q7 22-13 26Z"
      />
      <path
        stroke="none"
        fill={p.gold}
        d="M29 58c-12-7-5-17 1-21q-2 7 2 7l4-13c11 12 6 26-7 27Z"
      />
      <path stroke="none" fill="#fffadc" d="M32 58q-8-4 2-14 5 9-2 14Z" />
      <path fill="none" stroke="#ffd99b" strokeWidth="2" d="M23 27q9-8 10-13" />
      {gleam(14, 15, 6, "#ff9b27")}
    </g>
  );
}

function coin(p: Paints, x: number, y: number) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <circle r="13" fill={p.gold} stroke="#853a1d" />
      <circle r="9" fill={p.brass} stroke={ivory} strokeWidth="1.2" />
      <path d="m0-7 5 7-5 7-5-7Z" fill={p.gold} stroke="none" />
      <path d="M0-7v14l-5-7Z" fill={ivory} stroke="none" />
    </g>
  );
}

const art: Record<string, (p: Paints) => ReactElement> = {
  basic: (p) => (
    <>
      <rect
        x="11"
        y="12"
        width="32"
        height="44"
        rx="5"
        transform="rotate(-17 27 34)"
        fill={p.crimson}
      />
      <g transform="rotate(13 37 31)">
        <rect x="20" y="7" width="34" height="48" rx="5" fill={p.gold} />
        <rect
          x="23"
          y="10"
          width="28"
          height="42"
          rx="3"
          fill={p.violet}
          stroke="#fff2b0"
          strokeWidth="1.3"
        />
        <path
          d="m37 18 4 9 8 4-8 4-4 9-4-9-8-4 8-4Z"
          fill={p.gold}
          stroke="#66388a"
        />
        <path d="M37 18v13H25l8-4Z" fill={ivory} stroke="none" />
        {gleam(28, 16, 4)}
        {gleam(46, 46, 4)}
      </g>
    </>
  ),
  cinema: (p) => (
    <g transform="rotate(-6 32 32)">
      <rect x="8" y="23" width="49" height="33" rx="5" fill={p.ink} />
      <path fill={p.gold} d="M8 24h49v9H8Z" />
      <g transform="rotate(-14 8 24)">
        <rect x="8" y="14" width="49" height="10" rx="2" fill={p.gold} />
        <path
          d="m13 15 7 8h7l-7-8Zm14 0 7 8h7l-7-8Zm14 0 7 8h7l-7-8Z"
          fill={p.ink}
          stroke="none"
        />
      </g>
      <path
        d="m20 25-7 7h7l7-7Zm14 0-7 7h7l7-7Zm14 0-7 7h7l7-7Z"
        fill={p.ink}
        stroke="none"
      />
      <path d="m28 37 12 7-12 7Z" fill={p.gold} stroke="none" />
      <path d="M12 37v11q0 4 4 4h6" fill="none" stroke="#9e9ab8" />
    </g>
  ),
  memes: (p) => (
    <g transform="rotate(-18 32 32)">
      <path d="m17 37 4 19 10-1-4-19Z" fill={p.gold} />
      <path d="M13 21q-9 0-9 10t9 10h10V21Z" fill={p.violet} />
      <path d="M17 21q14 0 24-11v42Q31 41 17 41Z" fill={p.coral} />
      <ellipse cx="41" cy="31" rx="9" ry="21" fill={p.gold} />
      <ellipse
        cx="42"
        cy="31"
        rx="5.5"
        ry="16.5"
        fill={p.ink}
        stroke="#ae5713"
      />
      <path d="M37 25q9 0 8 6t-8 6Z" fill={p.crimson} stroke="none" />
      <path d="M12 25h5l11-2" stroke={ivory} strokeWidth="2.4" fill="none" />
      <path
        d="m53 24 5-4m-5 11h7m-7 7 5 4"
        stroke="#ed722c"
        fill="none"
        strokeWidth="3.2"
      />
    </g>
  ),
  jobs: (p) => (
    <>
      <rect
        x="21"
        y="8"
        width="22"
        height="19"
        rx="5"
        fill="none"
        stroke="#593041"
        strokeWidth="5"
      />
      <rect x="6" y="17" width="52" height="38" rx="6" fill={p.brass} />
      <path d="M6 22q0-5 5-5h42q5 0 5 5v10Q32 42 6 32Z" fill={p.ink} />
      <path d="M10 26v-2q0-3 3-3h36" fill="none" stroke="#aba2d1" />
      <path d="M13 18h6v36h-6Zm32 0h6v36h-6Z" fill={p.brass} stroke="#492235" />
      <rect
        x="26"
        y="32"
        width="12"
        height="10"
        rx="2"
        fill={p.gold}
        stroke="#361527"
      />
      <path d="M32 35v4" />
    </>
  ),
  lifeSituations: (p) => (
    <g>
      <path
        d="M30 48h5v7l10 3H20l10-3ZM50 7Q69 28 48 46T10 46"
        fill="none"
        stroke="#844722"
        strokeWidth="4"
      />
      <path
        d="M50 7Q68 28 47 45T10 46M21 57h22"
        stroke="#ffc868"
        strokeWidth="2"
        fill="none"
      />
      <circle cx="29" cy="26" r="21" fill={p.blue} stroke="#352769" />
      <path
        d="M10 18q3-9 16-12l3 5-4 3 3 4-7 3-2 5-7-1Zm30-9q10 6 9 18l-5 3-6-4 1-5-5-4ZM19 28l9-2 8 7-6 5-5 6-2-8-5-4Z"
        fill={p.jade}
        stroke="#054b62"
        strokeWidth="1.2"
      />
      <path
        d="M13 21q4-11 15-12"
        stroke="#f8fff8"
        strokeWidth="2.4"
        fill="none"
      />
      {gleam(42, 19, 6)}
    </g>
  ),
  adult: flame,
  movies: (p) => (
    <>
      <path d="M22 42q4 13 20 8l17-5v11l-17 4q-22 2-24-9Z" fill={p.ink} />
      <path
        d="M34 56 57 50"
        fill="none"
        stroke={ivory}
        strokeWidth="3"
        strokeDasharray="3 4"
      />
      <circle cx="29" cy="29" r="24" fill={p.brass} />
      <circle cx="28" cy="27" r="22" fill={p.gold} stroke={ivory} />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          cx="28"
          cy="14"
          r="5.5"
          transform={"rotate(" + a + " 28 27)"}
          fill={p.ink}
          stroke="#965023"
        />
      ))}
      <circle cx="28" cy="27" r="3" fill={p.pearl} stroke="#664135" />
      {gleam(46, 15, 7, "#fff")}
    </>
  ),
  general: (p) => (
    <>
      <path
        d="M24 49C24 39 12 38 12 24a20 20 0 0 1 40 0c0 14-12 15-12 25Z"
        fill={p.gold}
        stroke="#9b451c"
      />
      <path d="M24 45h16v9l-5 5h-6l-5-5Z" fill={p.ink} />
      <path d="m25 50 14-2m-13 6 13-2" stroke="#e1ddfa" />
      <path
        d="M29 44 24 27q-1-6 4-3l4 4 4-4q5-3 4 3l-5 17"
        stroke="#9c481a"
        fill="none"
        strokeWidth="2.4"
      />
      <path
        d="M18 23q1-10 12-13"
        stroke="#fff9d6"
        fill="none"
        strokeWidth="4"
      />
      {gleam(46, 16, 6, "#fff")}
      <path
        d="M4 23h3m-1 12 3-2m51-10h-3m1 12-3-2"
        stroke="#df7709"
        strokeWidth="3"
      />
    </>
  ),
  finance: (p) => (
    <>
      <path d="M7 29q0-8 5-9L45 8q5-1 5 5v13Z" fill={p.jade} />
      {coin(p, 30, 18)}
      <rect x="6" y="23" width="50" height="33" rx="6" fill={p.lagoon} />
      <path
        d="M51 52H15q-5 0-5-5V32q0-5 5-5h36"
        strokeDasharray="3 3"
        stroke="#bafbf0"
        strokeWidth="1.2"
        fill="none"
      />
      <path d="M58 33v14H43a7 7 0 0 1 0-14Z" fill={p.ink} />
      <circle cx="44" cy="40" r="3.5" fill={p.gold} stroke="none" />
    </>
  ),
  relationships: ruby,
  history: (p) => (
    <>
      <path d="M11 23h42v29H11Z" fill={p.ink} />
      {[11, 23, 35, 47].map((x) => (
        <g key={x}>
          <path
            d={"M" + x + " 23h6l1 28h-8Z"}
            fill={p.pearl}
            stroke="#745c61"
          />
          <path d={"M" + (x + 2) + " 27v18"} stroke="#fff" strokeWidth="2.5" />
          <rect
            x={x - 1.5}
            y="21"
            width="9"
            height="5"
            rx="1"
            fill={p.gold}
            stroke="#814322"
          />
        </g>
      ))}
      <path d="M5 18 32 5l27 13v5H5Z" fill={p.gold} stroke="#89402a" />
      <path d="M16 18 32 10l16 8Z" fill={p.brass} stroke="#944b22" />
      <path d="M9 49h46v4h3v5H6v-5h3Z" fill={p.pearl} />
      <path d="M9 53h46" stroke="#634c73" />
    </>
  ),
  science: (p) => (
    <>
      <circle cx="32" cy="32" r="11" fill={p.crimson} />
      <path d="M26 30q2-5 6-5" stroke="#fff7d1" strokeWidth="2.5" fill="none" />
      {[0, 60, 120].map((a) => (
        <g key={a} transform={"rotate(" + a + " 32 32)"}>
          <ellipse
            cx="32"
            cy="32"
            rx="11"
            ry="28"
            fill="none"
            stroke="#153c65"
            strokeWidth="4.3"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="11"
            ry="28"
            fill="none"
            stroke={p.lagoon}
            strokeWidth="2.1"
          />
        </g>
      ))}
      <circle cx="56" cy="18" r="5" fill={p.gold} />
      <circle cx="8" cy="45" r="5" fill={p.gold} />
    </>
  ),
  sport: (p) => (
    <>
      <path
        d="M20 14H6q1 20 18 20m20-20h14Q57 34 40 34"
        stroke="#8e481a"
        strokeWidth="6"
        fill="none"
      />
      <path
        d="M20 14H6q1 20 18 20m20-20h14Q57 34 40 34"
        stroke={p.gold}
        strokeWidth="3.6"
        fill="none"
      />
      <path
        d="M16 10h32q-1 26-13 30v5l7 5H22l7-5v-5Q17 36 16 10Z"
        fill={p.gold}
        stroke="#86411c"
      />
      <path d="M20 11q0 16 7 22" fill="none" stroke={ivory} strokeWidth="3" />
      <rect
        x="14"
        y="6"
        width="36"
        height="6"
        rx="3"
        fill={p.gold}
        stroke="#9f501d"
      />
      <path
        d="m32 15 3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1Z"
        fill={p.brass}
        stroke="none"
      />
      <rect x="17" y="49" width="30" height="10" rx="2" fill={p.ink} />
      <rect
        x="24"
        y="52"
        width="16"
        height="4"
        rx="1"
        fill={p.gold}
        stroke="none"
      />
      {gleam(44, 14, 8, "#fff")}
    </>
  ),
  emotions: (p) => (
    <>
      <g transform="rotate(-16 23 25)">
        <path d="M7 8Q22 14 38 8v17q-1 18-16 21Q7 42 7 25Z" fill={p.lagoon} />
        <path
          d="M11 13q10 3 19 1"
          stroke="#adfff4"
          fill="none"
          strokeWidth="2.5"
        />
        <path
          d="M12 19q4 5 9-1 0 11-9 1Zm10 0q5 4 10-1-2 10-10 1ZM15 36q5-14 14-4-7-2-14 4Z"
          fill={p.ink}
          stroke="none"
        />
      </g>
      <g transform="rotate(15 41 38)">
        <path
          d="M24 18q16 6 33 0v18q-1 18-16 22-16-4-17-22Z"
          fill={p.crimson}
        />
        <path
          d="M28 23q11 3 21 1"
          stroke="#ffcccc"
          fill="none"
          strokeWidth="2.5"
        />
        <path
          d="M28 34q5-11 11 0-5-3-11 0Zm14 0q5-11 11 0-5-3-11 0ZM30 38q10 6 21 0-10 22-21 0Z"
          fill={p.ink}
          stroke="none"
        />
        <path d="M33 40q8 3 15 0-7 9-15 0Z" fill="#fff" stroke="none" />
      </g>
    </>
  ),
  behaviors: (p) => (
    <g transform="rotate(-10 32 32)">
      <ellipse cx="32" cy="45" rx="28" ry="10" fill={p.ink} />
      <path d="M12 14h40l-4 30q-16 6-32 0Z" fill={p.ink} />
      <ellipse cx="32" cy="14" rx="20" ry="6" fill={p.violet} />
      <path d="m18 19 3 19" stroke="#a49ac9" strokeWidth="3" />
      <path d="M15 34q17 6 34 0l-1 10q-16 6-32 0Z" fill={p.crimson} />
      <path d="M37 39Q38 17 58 8q0 17-11 20l5-1q-2 7-15 12Z" fill={p.lagoon} />
      <path d="M37 39 52 18" stroke="#e0fff8" strokeWidth="1.5" />
      <circle cx="37" cy="40" r="5" fill={p.gold} />
    </g>
  ),
  characters: (p) => (
    <g transform="rotate(-10 32 32)">
      <path
        d="M5 15Q16 23 32 20q16 3 27-5-1 34-17 30l-10 7-10-7Q6 49 5 15Z"
        fill={p.gold}
      />
      <path
        d="M9 21q14 6 23 3 9 3 23-3-4 24-14 21l-9 6-9-6Q13 45 9 21Z"
        fill={p.violet}
      />
      <path
        d="M14 28q11 0 13 10-12 0-13-10Zm36 0q-11 0-13 10 12 0 13-10Z"
        fill={p.ink}
        stroke={ivory}
        strokeWidth="1.3"
      />
      <path d="M32 13 39 23 32 33 25 23Z" fill={p.crimson} stroke={ivory} />
      {gleam(30, 21, 5, "#fff")}
    </g>
  ),
  awkwardMoments: (p) => (
    <>
      <path
        d="M27 27Q21 39 4 40q7 13 26 2l12 6q14 6 18-7-14-1-23-14Z"
        fill={p.gold}
        stroke="#8f501b"
      />
      <path
        d="M29 12h7l3 19q-6 28-24 26 11-12 11-25Z"
        fill={p.gold}
        stroke="#8f501b"
      />
      <path
        d="M26 30Q17 35 6 40q18 5 20-10Zm13-1q7 8 19 12-15 4-19-12ZM31 17q2 25-11 36 9-15 9-30Z"
        fill="#fff6bb"
        stroke="none"
      />
      <path d="M27 9h11v6H27Z" fill={p.brass} />
      <path
        d="m16 21-7-5m10-2-3-7m30 11 7-5m-6 13 10-1"
        stroke="#e44b42"
        strokeWidth="3"
      />
    </>
  ),
  communication: (p) => (
    <>
      <path
        d="M40 23q19 0 19 15 0 8-7 12l4 8-13-5q-22 1-22-15 0-15 19-15Z"
        fill={p.lagoon}
      />
      <path
        d="M26 7Q5 7 5 24q0 8 8 13l-4 9 14-6q24 1 24-16Q47 7 26 7Z"
        fill={p.blue}
      />
      <path
        d="M12 17q5-6 14-6"
        fill="none"
        stroke="#e5faff"
        strokeWidth="2.8"
      />
      {[16, 26, 36].map((x) => (
        <circle key={x} cx={x} cy="25" r="3" stroke="none" fill="#fff" />
      ))}
    </>
  ),
  scenes: (p) => (
    <>
      <path d="M7 10h50v44H7Z" fill={p.ink} />
      <path d="M30 12h5l11 36H18Z" fill={p.brass} stroke="none" />
      <ellipse cx="32" cy="48" rx="15" ry="3" fill={p.gold} stroke="none" />
      {[false, true].map((f) => (
        <g
          key={String(f)}
          transform={f ? "translate(64 0) scale(-1 1)" : undefined}
        >
          <path d="M6 9h26Q29 28 16 34q6 8 6 21H6Z" fill={p.crimson} />
          <path
            d="M12 12 9 29m11-17q-2 12-7 16m0 12 2 11"
            fill="none"
            stroke="#ff9d90"
            strokeWidth="2.5"
          />
          <rect x="5" y="31" width="13" height="6" rx="2" fill={p.gold} />
        </g>
      ))}
      <rect x="4" y="6" width="56" height="6" rx="3" fill={p.gold} />
      {gleam(32, 34, 10, "#fff")}
    </>
  ),
  party: (p) => (
    <>
      <path d="M7 57 19 23l22 21Z" fill={p.violet} />
      <path d="m11 44 3-9q12-3 15 14l-8 3q-2-8-10-8Z" fill={p.gold} />
      <ellipse
        cx="30"
        cy="34"
        rx="16"
        ry="6.7"
        transform="rotate(44 30 34)"
        fill={p.ink}
        stroke="#c482ff"
        strokeWidth="2.5"
      />
      <path
        d="M27 32Q28 9 18 11c-8 2 2 11 5 2M33 34Q47 26 54 34q5 8-4 7"
        fill="none"
        stroke="#e44366"
        strokeWidth="3"
      />
      <path
        d="m43 4 4 8 10 2-7 7 1 9-9-5-8 4 2-10-7-7 10-1Z"
        fill={p.gold}
        stroke="#914416"
      />
      <path d="m43 4-1 13-13-5 10-1Z" fill={ivory} stroke="none" />
      {gleam(9, 24, 7, "#06a0a5")}
      {gleam(47, 51, 7, "#9532cf")}
    </>
  ),
  couples: (p) => (
    <>
      <path
        d="M35 4 8 37h17l-5 23 36-39H38l9-17Z"
        fill={p.violet}
        stroke="#381978"
        strokeWidth="2.4"
      />
      <path
        d="M35 4 8 37l21-7L47 4ZM29 30l-9 30 36-39Z"
        fill={p.blue}
        stroke="none"
      />
      <path d="M29 30 20 60l17-28 19-11Z" fill="#4425c9" stroke="none" />
      <path d="M35 4 8 37l9-5Zm-6 26 27-9H38Z" fill="#e1fbff" stroke="none" />
      {gleam(15, 14, 9, "#9964f7")}
      {gleam(49, 46, 8, "#48adf3")}
    </>
  ),
  light: (p) => (
    <g transform="rotate(-8 32 32)">
      <path
        d="M19 48Q6 46 10 37C-1-5 65-5 54 37q4 9-9 11v6q-13 8-26 0Z"
        fill={p.pearl}
        stroke="#442867"
        strokeWidth="2.3"
      />
      <path d="M15 25q3-14 17-14" stroke="#fff" strokeWidth="4" fill="none" />
      <path
        d="M15 29q4-6 14 2 0 11-10 10-7-1-4-12Zm34 0q-4-6-14 2 0 11 10 10 7-1 4-12ZM32 39l-3 7 3-1 3 1Z"
        fill={p.ink}
      />
      <path d="M26 51v5m6-4v5m6-6v5" stroke="#65528f" strokeWidth="2.5" />
      {gleam(22, 34, 5, "#e497ff")}
      {gleam(42, 34, 5, "#e497ff")}
    </g>
  ),
  hard: (p) => (
    <>
      {flame(p)}
      <g transform="translate(15 28) scale(.53)">{ruby(p)}</g>
    </>
  ),
  "18plus": (p) => (
    <>
      <g transform="translate(-1 4) rotate(-17 24 24) scale(.76)">{ruby(p)}</g>
      <g transform="translate(22 20) rotate(15 16 20) scale(.59)">
        <path
          d="M32 56 6 31 4 18 12 9 23 8 32 15 41 8 52 9 60 18 58 31Z"
          fill={p.gold}
          stroke="#924214"
          strokeWidth="3"
        />
        <path d="m12 9 20 6 20-6-20 23Z" fill={ivory} stroke="none" />
        <path d="m32 32 26-1-26 25Z" fill="#df6815" stroke="none" />
        {gleam(47, 22, 10, "#fff")}
      </g>
    </>
  ),
  intim: (p) => (
    <g transform="rotate(18 32 32)">
      <path
        d="M32 57Q31 39 11 42q4 13 21 15Zm1-3q3-16 19-17-1 15-19 17Z"
        fill={p.jade}
        stroke="#034853"
      />
      <path d="M32 40v18" stroke="#055e47" strokeWidth="3" />
      <path
        d="M14 30Q1 14 19 12q6-10 19-6 12 1 13 12 10 7-2 18-5 11-20 7-13 2-15-13Z"
        fill={p.crimson}
        stroke="#701432"
      />
      <path
        d="M13 18q2 14 21 11 12-2 17-10 3 18-18 17-17 3-20-18Z"
        fill={p.pink}
        stroke="#911435"
      />
      <path
        d="M20 12q-1 14 13 15 13-2 9-12-5-9-22-3Z"
        fill={p.crimson}
        stroke="#9e1034"
      />
      <path
        d="M20 13q10-6 17 0 7 8-6 9-6 0-4-6l6 1"
        fill="none"
        stroke="#ffaaa2"
        strokeWidth="2.4"
      />
      <path d="M21 27q7 5 20 1" fill="none" stroke="#ffcbc9" strokeWidth="2" />
    </g>
  ),
  "russian-life": (p) => (
    <>
      <path d="M43 26V9h9v18Z" fill={p.brass} />
      <path d="M11 28 32 9l21 19v27H11Z" fill={p.gold} />
      <path d="M11 34h42m-42 9h42m-42 9h42" stroke="#ab642c" />
      <path d="M4 28 32 5l28 23-5 5-23-18L9 33Z" fill={p.crimson} />
      <path
        d="M10 26 32 8l13 11"
        stroke="#ffe0bf"
        fill="none"
        strokeWidth="2"
      />
      <rect
        x="17"
        y="33"
        width="13"
        height="13"
        rx="1"
        fill={p.blue}
        stroke={ivory}
        strokeWidth="2"
      />
      <path d="M23.5 33v13M17 39.5h13" stroke={ivory} strokeWidth="1.5" />
      <rect x="35" y="31" width="12" height="24" rx="2" fill={p.brass} />
      <circle cx="39" cy="44" r="1.5" stroke="none" fill={ivory} />
      <path d="M7 56h50" stroke="#6b3b32" strokeWidth="4" />
    </>
  ),
  "dubious-luxury": (p) => (
    <g transform="rotate(-8 32 32)">
      <path
        d="m5 25 12-14h30l12 14-27 32Z"
        fill={p.lagoon}
        stroke="#093858"
        strokeWidth="2"
      />
      <path d="m6 25 14-1 12 32Z" fill="#087ea9" stroke="none" />
      <path d="M44 24h14L32 56Z" fill="#005283" stroke="none" />
      <path d="m17 11 3 13 12-13 12 13 3-13Z" fill={p.blue} stroke="none" />
      <path d="m32 11-12 13h24Z" fill="#b9fff8" stroke="none" />
      <path
        d="M6 25h52M17 12l3 13 12 31 12-31 3-13"
        stroke="#c3ffff"
        fill="none"
        strokeWidth="1.35"
      />
      {gleam(17, 21, 11, "#fff")}
      {gleam(53, 9, 7, "#fb9c2c")}
    </g>
  ),
  "body-health": (p) => (
    <g transform="translate(4 4) rotate(32 28 28) scale(.875)">
      <path
        d="M15 10h34M21 19h22M23 44h18M15 53h34"
        stroke="#362c53"
        fill="none"
        strokeWidth="6"
      />
      <path
        d="M15 10h34M21 19h22M23 44h18M15 53h34"
        stroke={p.gold}
        fill="none"
        strokeWidth="3.3"
      />
      <path
        d="M15 5C15 32 49 32 49 59"
        stroke="#302055"
        fill="none"
        strokeWidth="10"
      />
      <path
        d="M15 5C15 32 49 32 49 59"
        stroke={p.violet}
        fill="none"
        strokeWidth="7"
      />
      <path
        d="M49 5C49 32 15 32 15 59"
        stroke="#063858"
        fill="none"
        strokeWidth="10"
      />
      <path
        d="M49 5C49 32 15 32 15 59"
        stroke={p.lagoon}
        fill="none"
        strokeWidth="7"
      />
      <path
        d="M47 6q0 12-12 21M14 56q0-12 11-18"
        fill="none"
        stroke="#bbfff5"
        strokeWidth="2"
      />
    </g>
  ),
  "lame-superpowers": (p) => (
    <>
      <path
        d="M32 4Q45 13 57 13q0 33-25 46Q7 46 7 13 19 13 32 4Z"
        fill={p.gold}
      />
      <path
        d="M32 10q9 6 19 8-2 23-19 35Q15 41 13 18q10-2 19-8Z"
        fill={p.blue}
      />
      <path
        d="M32 10v43q17-12 19-35-10-2-19-8Z"
        fill={p.violet}
        stroke="none"
      />
      <path
        d="M33 16 21 34h10l-4 12 16-20h-9l7-10Z"
        fill={p.gold}
        stroke="#873f26"
        strokeWidth="1.4"
      />
      {gleam(14, 16, 8, "#fff")}
    </>
  ),
  "digital-curse": (p) => (
    <>
      <rect x="6" y="8" width="52" height="39" rx="6" fill={p.pearl} />
      <rect x="11" y="13" width="42" height="29" rx="3" fill={p.ink} />
      <path d="M12 14h37L12 34Z" fill="#c1bcef" opacity=".18" stroke="none" />
      <path
        d="m20 21 5 5m0-5-5 5m19-5 5 5m0-5-5 5M24 35v-3h16v3"
        stroke="#7cf4d6"
        fill="none"
        strokeWidth="3"
      />
      <path d="M27 47h10l1 7 7 1v3H19v-3l7-1Z" fill={p.pearl} />
      <path d="M4 20h9m36 13h11m-54 4h6" stroke="#f11c72" strokeWidth="3.5" />
    </>
  ),
  "social-relations": (p) => (
    <g transform="rotate(-9 32 32)">
      <path
        d="M7 18q0-9 10-9h30q10 0 10 9v20q0 10-10 10h-7L26 59V48h-9Q7 48 7 38Z"
        fill={p.violet}
      />
      <path
        d="M11 22v-3q0-6 7-6h17"
        fill="none"
        stroke="#efccff"
        strokeWidth="2.4"
      />
      <path
        d="M32 41 20 30c-7-10 6-16 12-8 6-8 19-2 12 8Z"
        fill={p.crimson}
        stroke="#fff1df"
        strokeWidth="2"
      />
      {gleam(23, 25, 5, "#fff")}
    </g>
  ),
  "things-with-history": (p) => (
    <>
      <path d="M7 33V20q0-11 11-11h28q11 0 11 11v13Z" fill={p.brass} />
      <rect x="7" y="29" width="50" height="25" rx="3" fill={p.brass} />
      <path d="M9 21h46M9 41h46" stroke="#713533" />
      <path d="M11 14q0-6 9-5v46h-9ZM53 14q0-6-9-5v46h9Z" fill={p.gold} />
      <path d="M5 25h54v8H5ZM6 50h52v6H6Z" fill={p.gold} />
      <rect x="25" y="24" width="14" height="17" rx="3" fill={p.gold} />
      <path d="M32 31v5" strokeWidth="3" />
      <circle cx="32" cy="31" r="3" fill={border} stroke="none" />
      {gleam(48, 18, 8, "#fff")}
    </>
  ),
  "money-career": (p) => (
    <>
      <path
        d="m4 27 16-14 11 7L42 11l-5-5 19-1-2 18-6-6-17 13-11-7-11 10Z"
        fill={p.jade}
        stroke="#08524d"
      />
      {[53, 46, 39, 32].map((y) => (
        <g key={y} transform={"translate(43 " + y + ")"}>
          <path d="M-14 0v-6h28v6q-14 6-28 0Z" fill={p.gold} stroke="#9e4620" />
          <ellipse cy="-6" rx="14" ry="3" fill={p.gold} stroke="#9e4620" />
        </g>
      ))}
      {coin(p, 20, 45)}
      {gleam(12, 40, 7, "#fff")}
    </>
  ),
  existential: (p) => (
    <g transform="rotate(12 32 32)">
      <path
        d="M16 11h32q0 12-12 21 12 8 12 21H16q0-12 12-21-12-9-12-21Z"
        fill={p.lagoon}
      />
      <path
        d="M21 18h22q-5 9-11 12-8-4-11-12ZM18 52q6-7 14-10 8 3 14 10Z"
        fill={p.gold}
        stroke="none"
      />
      <path
        d="M32 28v16"
        stroke="#ffce6c"
        strokeWidth="2"
        strokeDasharray="2 3"
      />
      <rect x="11" y="5" width="42" height="8" rx="4" fill={p.gold} />
      <rect x="11" y="51" width="42" height="8" rx="4" fill={p.gold} />
      <path d="M20 17q2 6 5 8" stroke="#fffdeb" strokeWidth="3" fill="none" />
      {gleam(48, 32, 8, "#ffc250")}
    </g>
  ),
  "pure-chaos": (p) => (
    <>
      <path
        d="M18 32C2 4 46-5 43 23l-5 10q14 1 20-6 5 27-25 29Q4 56 18 32Z"
        fill={p.gold}
        stroke="#874127"
      />
      <path d="M8 22q3 3 12 2l2 5Q4 36 4 25Z" fill={p.coral} stroke="#9c351e" />
      <path d="M10 17h36v3l-3 1q-3 14-16 5l-1-5h-3q-7 10-12 0Z" fill={p.ink} />
      <path d="m17 19-3 4m20-4-5 6m11-6-7 8" stroke="#8780bb" strokeWidth="2" />
      <path
        d="M26 41q5-7 12-4 7 2 13-1-3 12-17 12"
        fill={p.gold}
        stroke="#b86014"
      />
      <path
        d="M17 14q4-6 11-5M20 38q-3 6 4 11"
        stroke={ivory}
        fill="none"
        strokeWidth="2.7"
      />
    </>
  ),
};

export function StageIcon({
  topic,
  size = 42,
}: {
  topic: string;
  size?: number;
}) {
  const prefix = "pin" + useId().replace(/[^a-zA-Z0-9_-]/g, "") + "-";
  const paints = Object.fromEntries(
    Object.keys(enamel).map((key) => [key, "url(#" + prefix + key + ")"]),
  ) as Paints;
  const draw = Object.prototype.hasOwnProperty.call(art, topic) ? art[topic] : art.basic;
  return (
    <svg
      className="stage-icon"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      style={{ filter: "drop-shadow(0 1.6px 1.2px rgba(45,12,65,.2))" }}
      stroke={border}
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {Object.entries(enamel).map(([key, stops]) => (
          <linearGradient
            key={key}
            id={prefix + key}
            x1="25%"
            x2="65%"
            y1="0%"
            y2="100%"
          >
            {stops.map((color, i) => (
              <stop
                key={color}
                offset={[0, 0.36, 0.72, 1][i]}
                stopColor={color}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
      {draw(paints)}
    </svg>
  );
}
