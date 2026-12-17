import { Sparkle } from "lucide-react";

export function Sparks() {
  return (
    <div className="sparks" aria-hidden="true">
      {Array.from({ length: 15 }, (_, i) => (
        <Sparkle
          key={i}
          style={{
            left: ((i * 37 + 3) % 100) + "%",
            top: ((i * 59 + 2) % 100) + "%",
            animationDelay: -i * 0.72 + "s",
          }}
        />
      ))}
    </div>
  );
}
