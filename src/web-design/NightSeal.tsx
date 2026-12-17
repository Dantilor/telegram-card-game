import { memo, useId } from "react"
// The seal is identical for every player. No information from the deal is used here.
const NightSeal = memo(function NightSeal() {
  const id = useId();
  const foil = "url(#" + id + ")";
  return (
    <svg
      className="night-seal"
      viewBox="0 0 300 110"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id={id} x1=".03" x2="1" y1=".9" y2=".1">
          <stop stopColor="#98562a" />
          <stop offset=".23" stopColor="#ffc569" />
          <stop offset=".38" stopColor="#fff5bf" />
          <stop offset=".54" stopColor="#d59244" />
          <stop offset=".7" stopColor="#fff1b1" />
          <stop offset="1" stopColor="#bd7036" />
        </linearGradient>
      </defs>
      <g stroke={foil} strokeWidth=".95">
        <circle cx="150" cy="55" r="52" strokeOpacity=".44" />
        <circle cx="150" cy="55" r="48" />
        <circle cx="150" cy="55" r="43" strokeDasharray="1 3.1" />
        {[-1, 1].map((s) => (
          <g key={s} transform={"translate(150 52) scale(" + s + " 1)"}>
            <path
              d="M38-33 48-33 77-4h52M43-39h7L80-9h32M34 38h15L74 13h43M42 43h10L77 18h19M54 4h78"
              strokeOpacity=".68"
            />
            <path
              d="m87-19 2-6 2 6 5 1-5 1-2 6-2-6-5-1ZM125 4l5-3 5 3-5 3ZM71 28l3 4-3 4-3-4Z"
              fill={foil}
              stroke="none"
            />
            <path
              d="M0-12q19-22 52-13l18-7-7 12C63 11 31 30 12 23L0 35"
              fill="#14142a"
              strokeWidth="2"
            />
            <path d="M0-8Q18-28 55-20l8-5C53 13 27 23 11 19L0 30" fill={foil} />
            <path
              d="M8 3Q23-14 47-8 29 15 9 8Z"
              fill="#17132b"
              stroke="#57321e"
              strokeWidth="1.5"
            />
            <path d="M7-5Q28-21 51-16M23 15Q43 10 54-9" stroke="#75411b" />
            <path d="m11-18 5-12 9 5-7 2Z" fill={foil} />
          </g>
        ))}
        <path d="m150 18 7 11-7 11-7-11Z" fill={foil} />
        <path d="M150 40v40" stroke="#75411b" />
        <path d="m150 44 5 10-5 14-5-14Z" fill="#b02e40" />
      </g>
    </svg>
  );
});


export default NightSeal
