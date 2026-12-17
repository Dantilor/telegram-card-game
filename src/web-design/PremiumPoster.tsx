import { PremiumReel } from "./PremiumReel"

export default function PremiumPoster() {
  const artwork = (
    <>
      <div aria-hidden="true" className="nightDust">
        {Array.from({ length: 21 }, (_, n) => (
          <i
            key={n}
            style={{
              left: ((n * 37 + 7) % 100) + "%",
              top: ((n * 53 + 10) % 90) + "%",
              animationDelay: -((n * 1.7) % 6) + "s",
              animationDuration: 4 + (n % 4) + "s",
            }}
          />
        ))}
      </div>
      <div className="nightMotto">
        Один Premium
        <span>
          на всю компанию
          <svg aria-hidden="true" viewBox="0 0 300 18">
            <path pathLength="1" d="M5 14 Q143 -3 292 9 Q236 6 214 12" />
          </svg>
        </span>
      </div>
    </>
  );

    return <PremiumReel motion>{artwork}</PremiumReel>;
}
