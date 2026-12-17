import {
  Bird,
  Blend,
  BookOpenText,
  BriefcaseBusiness,
  CircleOff,
  Clapperboard,
  CloudMoon,
  Compass,
  Drama,
  Dice5,
  Dices,
  Eye,
  EyeOff,
  Feather,
  Fingerprint,
  Flame,
  Gavel,
  Gem,
  HandHeart,
  Heart,
  HeartPulse,
  House,
  KeyRound,
  Laugh,
  Leaf,
  Link2,
  LockKeyhole,
  MessageCircleHeart,
  MessageCircleQuestion,
  MessageCircleWarning,
  MessageSquareDashed,
  MoonStar,
  NotebookPen,
  Rocket,
  RotateCcw,
  Scale,
  ScanFace,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Shuffle,
  Sparkle,
  Sparkles,
  Sprout,
  StepForward,
  Sun,
  Target,
  TrendingUp,
  UsersRound,
  Vote,
  Wallet,
  WandSparkles,
  Wine,
  Zap,
  type LucideIcon,
} from "lucide-react";
import "./actionGlyph.css";

type ActionGlyphProps = {
  icon: LucideIcon;
  size?: number;
  tone?: "plum" | "ink" | "gold" | "pine";
};

/** Decorative symbols only. Accessible text belongs to the surrounding control. */
export function ActionGlyph({
  icon: Icon,
  size = 20,
  tone = "plum",
}: ActionGlyphProps) {
  return (
    <Icon
      aria-hidden
      className={`ws-glyph ws-glyph--${tone}`}
      size={size}
      strokeWidth={size >= 28 ? 1.65 : 2}
    />
  );
}

export function ReplayGlyph() {
  return (
    <RotateCcw
      className="ws-glyph ws-glyph--replay"
      aria-hidden
      size={19}
      strokeWidth={2.25}
    />
  );
}

// Both the complete library and individual modes use these same card faces.
const deckFaces: Record<string, LucideIcon> = {
  aboutUs: Blend,
  feelings: HeartPulse,
  past: ScrollText,
  future: BookOpenText,
  conflictsHonesty: MessageSquareDashed,
  desiresDreams: Rocket,
  iUnderstandYou: MessageCircleHeart,
  sparkFirstImpression: Sparkle,
  lightFlirt: Wine,
  genuineInterest: Search,
  emotionsCloseness: HandHeart,
  personalLight: Leaf,
  whatIfIntrigue: MessageCircleQuestion,
  sincereFinal: MoonStar,
  mostLikely: Dice5,
  factsAboutUs: UsersRound,
  lifeStories: NotebookPen,
  awkwardSituations: EyeOff,
  funnyAccusations: Gavel,
  voting: Vote,
  noFilter: MessageCircleWarning,
  absurdHumor: Laugh,
  finalRound: Flame,
  fantasies: WandSparkles,
  taboo: CircleOff,
  experience: KeyRound,
  boundaries: Shield,
  desires: Heart,
  roleplay: Drama,
  provocations: Zap,
  honestlyOrSkip: StepForward,
  intimateWithoutWords: Eye,
  whatIfScenarios: Clapperboard,
  fears: LockKeyhole,
  confidence: ShieldCheck,
  values: Gem,
  choices: Shuffle,
  personalBoundaries: Fingerprint,
  innerChild: Sprout,
  fatigue: CloudMoon,
  wishes: Sparkles,
  selfHonesty: ScanFace,
  growth: TrendingUp,
  career: BriefcaseBusiness,
  money: Wallet,
  relationships: Link2,
  freedom: Bird,
  responsibility: Scale,
  risk: Dices,
  comfort: House,
  happiness: Sun,
  meaning: Compass,
  decisiveChoice: Target,
};

export function DeckGlyph({ id }: { id: string }) {
  const Face = deckFaces[id] ?? Feather;
  return (
    <svg
      aria-hidden
      className="ws-deck-glyph"
      viewBox="0 0 36 40"
      width="32"
      height="36"
    >
      <g transform="rotate(-13 14 20)">
        <rect
          x="4"
          y="4"
          width="22"
          height="30"
          rx="4"
          fill="#61349d"
          stroke="#351c60"
          strokeWidth="1.5"
        />
        <path
          d="M7.5 26V9a1.5 1.5 0 011.5-1.5h8"
          stroke="#f8d689"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(8 21 21)">
        <rect
          x="9.5"
          y="5"
          width="23.5"
          height="31.5"
          rx="4"
          fill="#fffbf6"
          stroke="#382053"
          strokeWidth="1.6"
        />
        <path
          d="M13.5 9h4m7.5 23.5h4"
          stroke="#ba721b"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <Face x="12.25" y="11.75" size={18} strokeWidth={2.1} color="#572390" />
      </g>
    </svg>
  );
}
