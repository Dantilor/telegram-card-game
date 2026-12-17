import { useId } from "react";

// Two stamped enamel pins. We mount a pin only after the player reveals their role.
export function WorkshopPin({ saboteur }: { saboteur: boolean }) {
  const uid = useId();
  return (
    <svg
      className="workshop-pin"
      width="92"
      height="92"
      viewBox="0 0 96 96"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={uid} x1="0" x2=".6" y1="0" y2="1">
          <stop stopColor="#fff5c1" />
          <stop offset=".37" stopColor="#faca62" />
          <stop offset=".65" stopColor="#ffe99e" />
          <stop offset="1" stopColor="#b87026" />
        </linearGradient>
        <linearGradient id={uid + "a"} x1="0" x2=".34" y1="0" y2="1">
          <stop stopColor={saboteur ? "#ea5732" : "#37b9b6"} />
          <stop offset="1" stopColor={saboteur ? "#831f38" : "#1f335f"} />
        </linearGradient>
      </defs>
      <path
        d={
          Array.from({ length: 12 }, (_, i) =>
            [
              [-15, 38],
              [-10, 38],
              [-7, 45],
              [7, 45],
              [10, 38],
            ]
              .map(([a, r]) => {
                const angle = ((a + 30 * i) * Math.PI) / 180;
                return (
                  (i === 0 && a === -15 ? "M" : "L") +
                  (48 + Math.cos(angle) * r).toFixed(2) +
                  " " +
                  (48 + Math.sin(angle) * r).toFixed(2)
                );
              })
              .join(""),
          ).join("") + "Z"
        }
        stroke="#6b3b24"
        strokeWidth="2"
        fill={"url(#" + uid + ")"}
      />
      <circle
        cx="48"
        cy="48"
        r="32.5"
        stroke="#573821"
        strokeWidth="2"
        fill={"url(#" + uid + "a)"}
      />
      <circle
        cx="48"
        cy="48"
        r="29"
        stroke="#fff4ba"
        strokeDasharray="1 3"
        fill="none"
      />
      {saboteur ? (
        <g strokeLinejoin="round" stroke="#542637" strokeWidth="2">
          <path
            d="M66 39a12 12 0 0 1-15 9L35 65a5 5 0 1 1-6-7l16-16a12 12 0 0 1 11-16l-7 8 2 5 7 2Z"
            fill="#e2ecfe"
          />
          <path d="m47 45-14 15m-2 2 1-1" stroke="#7383ad" />
          <path
            d="m48 28-1-8m-8 12-6-5m6 11-9-1"
            stroke="#ffdf87"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g stroke="#203054" fill={"url(#" + uid + ")"} strokeWidth="1.8">
          <path d="M25 57a11 11 0 0 1 23 0v3H25Zm23 0a11 11 0 0 1 23 0v3H48Z" />
          <circle cx="36" cy="41" r="6" />
          <circle cx="60" cy="41" r="6" />
          <path d="M33 62a15 15 0 0 1 30 0v2H33Z" fill="#ffefb9" />
          <circle cx="48" cy="37" r="8" fill="#ffefb9" />
        </g>
      )}
    </svg>
  );
}
