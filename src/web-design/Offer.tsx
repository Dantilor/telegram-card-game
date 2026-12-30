import { ArrowRight } from "lucide-react";
import { asset } from "./assets";

function PearlCards() {
  return (
    <img alt="" className="pearlCards" src={asset("/art/pearl-cards.webp")} />
  );
}
export function Offer({ label, open }: { label: string; open: () => void }) {
  return (
    <section className="pass">
      <PearlCards />
      <div>
        <h2>
          GameNight <span>Premium</span>
        </h2>
        <p>Все игры и комиксы, подборки кино, идеи для встреч и рецепты на компанию.</p>
        <button className="champagne" onClick={open}>
          {label} <ArrowRight />
        </button>
      </div>
    </section>
  );
}
