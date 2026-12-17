import { collection } from "./data";
import { InkHeading } from "./InkHeading";
import { asset } from "./assets";
import { Sparkle, Users, LayoutGrid } from "lucide-react";
import { Vista } from "./Front";

function Sparks() {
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
export function Start({
  modes,
  catalog,
  draw,
  wheel,
  motion,
  select,
}: {
  modes: React.ReactNode;
  catalog: () => void;
  draw: () => void;
  wheel: () => void;
  motion: boolean;
  select: (id: number) => void;
}) {
  return (
    <div className="landing">
      <Vista
        draw={draw}
        wheel={wheel}
        catalog={catalog}
        sparks={motion ? <Sparks /> : null}
      />
      {modes}
      <section className="wrap hits">
        <div className="heading">
          <InkHeading kind="popular" />
          <button className="link" onClick={catalog}>
            <LayoutGrid />
            Весь каталог
          </button>
        </div>
        <div className="boxes">
          {[13, 1, 0, 12].map((id, i) => {
            const g = collection[id];
            return (
              <article className={"box box" + i} key={id}>
                <button
                  className="boxOpen"
                  aria-label={"Открыть — " + g.title}
                  onClick={() => select(id)}
                >
                  <span className="package">
                    <img
                      src={asset(
                        id === 0 ? "/art/box2.webp" : "/art/g" + id + ".webp",
                      )}
                      alt={g.title}
                      width="627"
                      height="627"
                      loading="lazy"
                    />
                    {id !== 0 && (
                      <span className="boxTitle" aria-hidden="true">
                        {id === 13 ? (
                          <>
                            МАФИЯ<small>ТЕНИ ГОРОДА</small>
                          </>
                        ) : id === 1 ? (
                          <>
                            ТЫ ВООБЩЕ <b>В ТЕМЕ?</b>
                          </>
                        ) : (
                          <>СЛЕД</>
                        )}
                      </span>
                    )}
                  </span>
                  <span className="players">
                    <Users />
                    {g.people}
                    <b>·</b>
                    {g.type}
                  </span>
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
