import { InkHeading } from "./InkHeading";
import { type ReactNode } from "react";
import { Gem, BookOpen, Play, Disc3 as WheelIcon } from "lucide-react";
import { MODES, type ModeId } from "../data/modes";
import { isModeLocked } from "../utils/access";
import { asset } from "./assets";

export function Vista({
  catalog,
  draw,
  wheel,
  sparks,
}: {
  catalog: () => void;
  draw: () => void;
  wheel: () => void;
  sparks: ReactNode;
}) {
  return (
    <section className="vista">
      <div className="viewArt">
        <picture>
          <source
            media="(max-width:680px)"
            srcSet={asset("/art/view-mobile.webp")}
          />
          <img
            {...{ fetchpriority: "high" }}
            src={asset("/art/view-desktop.webp")}
            alt=""
          />
        </picture>
        <button
          className="gate"
          aria-label="Вытянуть игру из портала"
          onClick={draw}
        >
          <span className="vortex" />
          <span className="ring" />
          <span className="prompt">Вытянуть игру</span>
        </button>
      </div>
      {sparks}
      <div className="wrap vistaCopy">
        <h1 aria-label="Игры для компании, друзей и незабываемых вечеров">
          GameNight
          <br />
          <em>
            Host
            <svg viewBox="0 0 345 29" className="underline" aria-hidden="true">
              <path d="M5 22Q146 -5 335 13M74 25Q213 9 309 22" />
            </svg>
          </em>
        </h1>
        <p>
          Игры для компании, друзей <br />и незабываемых вечеров
        </p>
        <div className="actions launch">
          <button className="press violet" onClick={catalog}>
            <Play fill="currentColor" />
            Начать игру
          </button>
          <button className="press white" onClick={wheel}>
            <WheelIcon />
            Колесо игр
          </button>
        </div>
      </div>
      <svg
        className="slope"
        viewBox="0 0 1440 55"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M-1 13 Q390 76 871 26 T1450 31 V60 H-1Z" />
      </svg>
    </section>
  );
}
function TalkIcon({ i }: { i: number }) {
  return (
    <span aria-hidden="true" className={"talkIcon color" + i}>
      <span
        className="talkObject"
        style={{
          backgroundImage: "url(" + asset("/art/talk-glass.webp") + ")",
          backgroundPosition:
            [0, 50, 100][i % 3] + "% " + (i < 3 ? 0 : 100) + "%",
        }}
      />
    </span>
  );
}

export function Modes({
  select,
  comics,
  premium,
}: {
  select: (id: ModeId) => void;
  comics: () => void;
  premium: boolean;
}) {
  return (
    <section className="wrap modes">
      <div className="heading">
        <InkHeading kind="talk" />
        <button className="link" onClick={comics}>
          <BookOpen />
          Комиксы
        </button>
      </div>
      <div className="modeList">
        {MODES.map(({title,id}, i) => (
          <button key={title} onClick={() => select(id)}>
            <span className="talkWrap">
              <TalkIcon i={i} />
              {isModeLocked(id, premium) && <Gem aria-label="Premium" />}
            </span>
            <span className="themeName">{title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
export function ComicInvite({ comics }: { comics: () => void }) {
  return (
    <button
      className="invite"
      onClick={comics}
      style={{ backgroundImage: "url(" + asset("/art/library.webp") + ")" }}
    >
      <span>
        Комиксы
        <br />
        <em>с Хостиком</em>
        <b>
          <BookOpen />
          Все 10 серий
        </b>
      </span>
      <img loading="lazy" src={asset("/art/hostik-sm.webp")} alt="" />
    </button>
  );
}
