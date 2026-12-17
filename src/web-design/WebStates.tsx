/** Presentational reference. The live WEB controllers own all state, actions and copy. */
import { type ReactNode } from "react";
import {
  ArrowRight,
  ArrowLeft,
  type LucideIcon,
} from "lucide-react";
import { asset } from "./assets";
import "./webStates.css";

type Tone = "good" | "waiting" | "alert" | "default";
type Props = {
  art: string;
  title: string;
  description: string;
  icon: LucideIcon;
  kicker: string;
  tone?: Tone;
  children?: ReactNode;
  action?: string;
  onAction?: () => void;
  secondary?: string;
  onSecondary?: () => void;
  notice?: string;
};

export function StateLabel({
  icon: Icon,
  children,
  tone = "default",
}: {
  icon: LucideIcon;
  children: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className={"gState-label gState-" + tone}>
      <Icon aria-hidden="true" />
      {children}
    </div>
  );
}

export function StatePanel({
  art,
  title,
  description,
  icon,
  kicker,
  tone,
  children,
  action,
  onAction,
  secondary,
  onSecondary,
  notice,
}: Props) {
  return (
    <article className="gState-panel">
      <div className="gState-scene" data-art={art}>
        <img src={asset("/art/" + art + ".webp")} alt="" />
      </div>
      <div className="gState-body">
        <StateLabel icon={icon} tone={tone}>
          {kicker}
        </StateLabel>
        <div role="status" aria-atomic="true">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {children}
        {(action || secondary) && (
          <div className="gState-actions">
            {action && (
              <button className="primary" type="button" onClick={onAction}>
                {action}
                <ArrowRight aria-hidden="true" />
              </button>
            )}
            {secondary && (
              <button
                type="button"
                className="gState-link"
                onClick={onSecondary}
              >
                {secondary}
              </button>
            )}
          </div>
        )}
        {notice && <small className="gState-note">{notice}</small>}
      </div>
    </article>
  );
}

export function StateBack({
  onBack,
  children,
}: {
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <button className="gState-back" onClick={onBack}>
      <ArrowLeft aria-hidden="true" />
      {children}
    </button>
  );
}
