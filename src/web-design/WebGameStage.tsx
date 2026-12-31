import { asset } from "./assets";
import { type ReactNode, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import {
  Club,
  ScrollText,
  Drama,
  Brain,
  Flag,
  Lightbulb,
  Compass,
  Feather,
  Mic2,
  Gift,
  PartyPopper,
  Heart,
  Wrench,
  Check,
  Sparkles,
  MoonStar,
  Vote,
  UserRound,
  VenetianMask,
  LayoutGrid,
  Sun,
  Scroll,
  UsersRound,
} from "lucide-react";
import "./gameStage.css";
import "./tableArt.css";
import { StageIcon } from "./StageIcon";
const scenes: Record<string, typeof Check> = {
  vote: Vote,
  voting: Vote,
  roles: VenetianMask,
  role: VenetianMask,
  day: Sun,
  play: LayoutGrid,
  turn: UserRound,
  task: Scroll,
  card: Scroll,
};

const games = {
  mafia: [
    2,
    "Мафия Lite",
    "Скрытые роли",
    Drama,
    "Город засыпает. Утром каждому понадобится алиби.",
  ],
  alias: [
    3,
    "Ассоциации",
    "Игра на время",
    Feather,
    "Объясни слово так, чтобы свои поняли с полуслова.",
  ],
  activity: [
    4,
    "Активитус",
    "Импровизация",
    PartyPopper,
    "Иногда одного жеста хватает, чтобы рассмешить всех.",
  ],
  sabotage: [
    5,
    "Саботаж",
    "Дедукция",
    Wrench,
    "У команды общее дело. У одного из вас — свой план.",
  ],
  quiz: [
    6,
    "Битва умов",
    "Викторина",
    Brain,
    "Кто из вас знает больше и не растеряется под давлением времени?",
  ],
  "truth-dare": [
    7,
    "Правда или действие",
    "Вызовы",
    Heart,
    "Рассказать секрет или рискнуть и взять задание?",
  ],
  "who-is-who": [
    8,
    "Кто тут кто?",
    "Ситуации",
    ScrollText,
    "В каждой истории есть роль для каждого из вас.",
  ],
  "phrase-translator": [
    9,
    "Переводчик фраз",
    "Импровизация",
    Mic2,
    "Что на самом деле скрывается за знакомой фразой?",
  ],
  "freebie-trash": [
    10,
    "Фигня но бесплатно",
    "Абсурдные подарки",
    Gift,
    "Подарок мечты. Если не считать одного условия.",
  ],
  "russia-travel": [
    11,
    "Где мы?",
    "Путешествие",
    Compass,
    "Узнай место по подсказкам и собери свой маршрут.",
  ],
  card: [
    16,
    "GameNight Cards",
    "Карточки с вопросами",
    Club,
    "Иногда для хорошего разговора хватает одной карты.",
  ],
} as const;
const paths: Record<string, Record<string, string>> = {
  mafia: {
    "": "Участники",
    roles: "Раздача ролей",
    night: "Ночь",
    day: "День",
    voting: "Голосование",
    result: "Финал",
  },
  alias: { "": "Команды", play: "Раунд", result: "Итоги" },
  activity: { "": "Команды", play: "Раунд", result: "Итоги" },
  sabotage: {
    "": "Участники",
    role: "Секретные роли",
    task: "Задание",
    vote: "Голосование",
    result: "Развязка",
  },
  quiz: {
    "": "Настройка игры",
    play: "Вопрос",
    result: "Ответы",
    "mini-summary": "Таблица лидеров",
    final: "Финал",
  },
  "truth-dare": {
    "": "Участники",
    turn: "Выбор",
    card: "Карточка",
    vote: "Голосование",
    result: "Итоги",
  },
  card: { "": "Темы", mode: "Колоды", play: "Вопросы" },
  "russia-travel": { "": "Маршруты", play: "В пути" },
};
export function WebGameStage({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [, root, sub = "", detail] = pathname.split("/");
  const savedQuestions =
    root === "favorites" || (root === "decks" && sub === "custom" && !detail);
  const isDeck =
    root === "mode" ||
    root === "play" ||
    savedQuestions ||
    (root === "decks" && !sub);
  const slug = isDeck ? "card" : root;
  const kind = isDeck ? (root === "play" ? "play" : "mode") : sub;
  const meta = Object.prototype.hasOwnProperty.call(games, slug)
    ? games[slug as keyof typeof games]
    : null;
  const steps = paths[slug];
  const enabled =
    !!meta &&
    (!steps || Object.prototype.hasOwnProperty.call(steps, kind)) &&
    (steps || !kind) &&
    (root !== "card" || !sub);
  if (!meta || !enabled) return <>{children}</>;
  const [id, title, tag, Symbol, caption] = meta;
  const final =
    kind === "final" ||
    (kind === "result" && slug !== "quiz" && slug !== "alias");
  const night = kind === "night";
  const Phase = night
    ? MoonStar
    : final
      ? Flag
      : (scenes[kind] ??
        (kind
          ? Sparkles
          : slug === "mafia" || slug === "truth-dare"
            ? UsersRound
            : Lightbulb));
  const phase = savedQuestions ? "Избранное" : steps?.[kind];
  return (
    <div
      className="webStage"
      data-stage={slug}
      data-scene={kind || "start"}
      data-finale={final || undefined}
    >
      <div className="ws-frame">
        <aside className="ws-aside">
          <div className="ws-poster">
            <img src={asset("/art/g" + id + ".webp")} alt="" />
            <div className="ws-copy">
              <div className="ws-genre">
                <Symbol aria-hidden size={17} />
                {tag}
              </div>
              <h1 className="ws-title">{title}</h1>
              <p>{caption}</p>
            </div>
          </div>
          {steps && (
            <div className="ws-flow" aria-label="Этапы игры">
              {Object.entries(steps).map(([key, label], i) => {
                const past =
                  i < Object.keys(steps).indexOf(kind) &&
                  !(slug === "quiz" && key === "mini-summary");
                return (
                  <div
                    key={key}
                    aria-current={key === kind ? "step" : undefined}
                  >
                    <span>
                      {past ? <Check size={16} strokeWidth={3} /> : i + 1}
                    </span>
                    {label}
                  </div>
                );
              })}
            </div>
          )}
        </aside>
        <div className="ws-board">
          {final && slug !== "mafia" && (
            <div aria-hidden className="ws-award">
              <StageIcon topic="sport" size={76} />
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} style={{ "--i": i } as CSSProperties} />
              ))}
            </div>
          )}
          {phase ? (
            <div className="ws-phase">
              <Phase aria-hidden size={19} />
              {phase}
            </div>
          ) : (
            <div className="ws-phase ws-phase--brand">GameNight Host</div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
