import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  Blocks,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Crosshair,
  Flame,
  CookingPot,
  Footprints,
  Gamepad2,
  Headphones,
  Music,
  Puzzle,
  Rocket,
  Search,
  Shuffle,
  PenLine,
  Slice,
  SlidersHorizontal,
  Sparkles,
  Star,
  Zap,
  Swords,
  Map as MapIcon,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from "lucide-react";
import type {
  GameScoreRecord,
  SRSCardState,
  SRSRating,
  VocabCard,
} from "../../shared/types";
import type { GameMetaEvent, GameMetaState } from "../../shared/gameMeta";
import { THEMATIC_VOCAB_PACKS } from "../../shared/thematicVocab";
import { speakChinese } from "../lib/speechEngine";
import { useAutoSpeak, useShowPinyin } from "../lib/useLearnerPrefs";
import { PinyinSwitch } from "./LearnerControls";
import {
  getSfxEnabled,
  playSfxCorrect,
  playSfxWrong,
  setSfxEnabled,
} from "../lib/gameSfx";
import GameRoundSummaryModal from "./GameRoundSummaryModal";
import FontScaleButton from "./FontScaleButton";
import ToneContour, { TONE_COLOR, asToneNum, tonesFromPinyin } from "./ToneContour";
import type { ExtraGameMode } from "./VocabExtraGames";
import type { MoreGameMode } from "./VocabMoreGames";
import SpinReward from "./SpinReward";
import type { SentenceGameMode } from "./VocabSentenceGames";
import GameMetaHub from "./GameMetaHub";
import { GameArt } from "./GameArt";
import NewWordsIntro from "./NewWordsIntro";
import {
  adaptiveNewCap,
  beginPracticeRound,
  buildSmartSample,
  loadIntroSeen,
  markIntroduced,
  preparePractice,
  recordPracticeAnswer,
  type PracticeContext,
} from "../lib/practiceMix";
import { gameUsage, hotIndexes, rankGames, type GameSortMode } from "../lib/gameRanking";
import BattleGameFrame from "./BattleGameFrame";
import type { ProGameMode } from "./VocabArcadeProGames";
import { pickDistractors, toneVariants } from "../lib/distractors";

// Mỗi game tách thành gói riêng, chỉ tải khi người học mở game đó.
const CampaignGame = lazy(() => import("./CampaignGame"));
const JourneyGame = lazy(() => import("./JourneyGame"));
const StickArenaGame = lazy(() => import("./StickArenaGame"));
const ToneSlashGame = lazy(() => import("./ToneSlashGame"));
const InkDuelGame = lazy(() => import("./InkDuelGame"));
const ChaosKitchenGame = lazy(() => import("./ChaosKitchenGame"));
const StreetRunGame = lazy(() => import("./StreetRunGame"));
const SpeedLadderGame = lazy(() => import("./SpeedLadderGame"));
const VocabExtraGames = lazy(() => import("./VocabExtraGames"));
const VocabMoreGames = lazy(() => import("./VocabMoreGames"));
const VocabSentenceGames = lazy(() => import("./VocabSentenceGames"));
const VocabArcadeProGames = lazy(() => import("./VocabArcadeProGames"));

export interface VocabGameStudioProps {
  globalHskLevel?: 0 | 1 | 2 | 3 | 4;
  cards: VocabCard[];
  srsState: Record<string, SRSCardState>;
  wrongWordIds: string[];
  gameStats?: Record<string, GameScoreRecord>;
  campaignStars?: Record<string, number>;
  journeyStars?: Record<string, number>;
  onJourneyStars?: (key: string, stars: number) => void;
  onCampaignStars?: (key: string, stars: number) => void;
  gameMeta?: GameMetaState;
  onRecordGameScore?: (
    gameId: string,
    payload: {
      pointsDelta: number;
      sessionScore: number;
      combo: number;
      isCorrect: boolean;
    }
  ) => void;
  onGameMetaEvent?: (event: GameMetaEvent) => void;
  onUnlockGamePerk?: (unlockId: string, cost: number) => void;
  onRateCard: (cardId: string, rating: SRSRating) => void;
  onEarnXp: (xp: number, message: string) => void;
  onMarkWrongWord?: (card: VocabCard) => void;
  onResolveWrongWord?: (cardId: string) => void;
  initialGame?: GameMode | null;
  /** Từ của bài đang học trong Lộ trình (dùng làm bộ từ mặc định). */
  lessonCards?: VocabCard[];
  lessonTitle?: string;
}

export type GameMode =
  | "match"
  | "meaning"
  | "listen"
  | "tone"
  | "battle"
  | "campaign"
  | "journey"
  | "stick"
  | "slash"
  | "ink"
  | "kitchen"
  | "run"
  | ExtraGameMode
  | SentenceGameMode
  | MoreGameMode
  | ProGameMode;

type GameCategory = "all" | GameSkill;
type MatchTargetType = "pinyin" | "vi";
type PoolFilter =
  | 0
  | 1
  | 2
  | 3
  | 4
  | "new"
  | "review"
  | "mastered"
  | "lesson"
  | "thematic:all"
  | `thematic:${string}`;

/**
 * Độ chắc của bằng chứng "đã nhớ" mà mỗi game cung cấp.
 * - strong: phải tự dựng/ghép (ít đoán may) → ghi nhớ đầy đủ.
 * - medium: chọn 1 trong 4 → lần đầu chỉ hẹn ôn lại sớm, chỉ kéo dài lịch khi từ đã có trong SRS.
 * - light: đoán được (đúng/sai, quay thưởng, bắn nhanh) → chỉ cộng điểm, không đổi lịch ôn.
 */
type GameEvidence = "strong" | "medium" | "light";
const GAME_EVIDENCE: Record<GameMode, GameEvidence> = {
  match: "strong",
  scramble: "strong",
  sentence: "strong",
  dictation: "strong",
  confusing: "medium",
  dialogue: "medium",
  radical: "medium",
  translate: "medium",
  listenvi: "medium",
  errorhunt: "strong",
  speak: "medium",
  meaning: "medium",
  listen: "medium",
  tone: "medium",
  cloze: "medium",
  battle: "medium",
  campaign: "medium",
  journey: "medium",
  stick: "medium",
  slash: "medium",
  ink: "strong",
  kitchen: "medium",
  run: "medium",
  boss: "medium",
  blitz: "medium",
  truefalse: "light",
  wheel: "light",
  rain: "light",
  bubbles: "light",
  shooter: "light",
};

type GameSkill = "Nghe" | "Thanh điệu" | "Mặt chữ" | "Ngữ cảnh" | "Phản xạ";
const GAME_SKILL: Record<GameMode, GameSkill> = {
  match: "Mặt chữ",
  meaning: "Mặt chữ",
  battle: "Mặt chữ",
  campaign: "Phản xạ",
  journey: "Ngữ cảnh",
  stick: "Phản xạ",
  slash: "Thanh điệu",
  ink: "Mặt chữ",
  kitchen: "Phản xạ",
  run: "Phản xạ",
  listen: "Nghe",
  tone: "Thanh điệu",
  boss: "Thanh điệu",
  cloze: "Ngữ cảnh",
  scramble: "Ngữ cảnh",
  sentence: "Ngữ cảnh",
  dictation: "Nghe",
  confusing: "Ngữ cảnh",
  dialogue: "Ngữ cảnh",
  radical: "Mặt chữ",
  translate: "Ngữ cảnh",
  listenvi: "Nghe",
  errorhunt: "Ngữ cảnh",
  speak: "Thanh điệu",
  truefalse: "Phản xạ",
  wheel: "Phản xạ",
  rain: "Phản xạ",
  bubbles: "Phản xạ",
  shooter: "Phản xạ",
  blitz: "Phản xạ",
};
/** Thời lượng ước tính mỗi ván (phút) hiện trên thẻ game. */
const GAME_MINUTES: Partial<Record<GameMode, string>> = {
  match: "~2 phút",
  meaning: "~2 phút",
  listen: "~2 phút",
  tone: "~2 phút",
  battle: "~4 phút",
  campaign: "~3 phút/cửa",
  journey: "~3 phút/chặng",
  stick: "~3 phút/trận",
  slash: "~2 phút",
  ink: "~4 phút",
  kitchen: "~4 phút",
  run: "~3 phút",
  boss: "~3 phút",
  blitz: "~2 phút",
  cloze: "~3 phút",
  scramble: "~3 phút",
  sentence: "~3 phút",
  dictation: "~3 phút",
  confusing: "~2 phút",
  dialogue: "~3 phút",
  radical: "~2 phút",
  translate: "~2 phút",
  listenvi: "~3 phút",
  errorhunt: "~3 phút",
  speak: "~3 phút",
  rain: "~2 phút",
  shooter: "~2 phút",
};
const SKILL_ORDER: GameSkill[] = ["Nghe", "Thanh điệu", "Mặt chữ", "Ngữ cảnh", "Phản xạ"];

/** Số câu mỗi ván cho các game chọn đáp án (Nhìn nghĩa, Nghe chọn, Săn Pinyin). */
const QUIZ_ROUND_LENGTH = 12;
const QUIZ_GAMES: GameMode[] = ["meaning", "listen", "tone"];
/** Số câu mỗi ván cho các game chạy riêng (Boss, Đấu Trường, Chạy đua có hồi kết riêng). */
const ROUND_CAP: Partial<Record<GameMode, number>> = {
  truefalse: 15,
  cloze: 10,
  rain: 15,
  bubbles: 15,
  scramble: 8,
  sentence: 8,
  dictation: 10,
  confusing: 10,
  dialogue: 8,
  radical: 10,
  translate: 8,
  listenvi: 8,
  errorhunt: 8,
  speak: 8,
  shooter: 12,
  wheel: 8,
};
/** Ba game rơi chữ gộp thành một thẻ "Rơi Chữ" trên màn chọn game. */
const FALLING_GAMES: GameMode[] = ["rain", "shooter"];

function GameCardShell({
  gradient,
  art,
  icon: Icon,
  badge,
  title,
  subtitle,
  skill,
  minutes,
  stars,
  record,
  recordActive,
  usage,
  hot,
  easy,
  onClick,
}: {
  gradient: string;
  art: string;
  icon: typeof Gamepad2;
  badge: string;
  title: string;
  subtitle: string;
  skill: string;
  minutes?: string;
  stars: number;
  record: string;
  recordActive: boolean;
  usage: number;
  hot: boolean;
  /** Game người chơi đang trả lời đúng dưới 60%: hiện nhãn "Dễ hơn" (ít đáp án nhiễu). */
  easy?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="studio-card group flex flex-col overflow-hidden rounded-3xl text-left transition hover:-translate-y-0.5 active:scale-[0.98]"
    >
      <span className={`relative block h-[112px] w-full overflow-hidden bg-gradient-to-br ${gradient}`}>
        <GameArt id={art} />
      </span>
      <span className="flex flex-1 flex-col gap-1.5 p-3">
        <span className="flex items-center justify-between gap-1.5">
          <span className="block min-w-0 truncate text-[10px] font-extrabold uppercase tracking-wide text-[#6D28D9]">{badge}</span>
          {hot && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FDE047] px-1.5 py-0.5 text-[10px] font-extrabold text-[#7C2D12]">
              <Flame className="h-3 w-3" aria-hidden="true" />
              Hay chơi
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white ${gradient}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="block text-sm font-extrabold leading-tight text-[#181A1F]">{title}</span>
        </span>
        <span className="line-clamp-2 text-xs leading-snug text-[#5A616E]">{subtitle}</span>
        <span className="mt-auto flex flex-wrap items-center gap-1 pt-0.5">
          <span className="rounded-full bg-[#E6F5F0] px-2 py-0.5 text-[10px] font-extrabold text-[#0B6650]">{skill}</span>
          {minutes && (
            <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-extrabold text-[#5A616E]">⏱ {minutes}</span>
          )}
          {easy && (
            <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#166534]">Chế độ dễ</span>
          )}
          {usage > 0 && (
            <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400E]">
              ▶ {usage} lần
            </span>
          )}
        </span>
      </span>
      <span className="flex items-center justify-between gap-1 border-t border-black/6 px-3 py-2 text-[11px] font-extrabold">
        <span className="inline-flex items-center gap-0.5" aria-label={`${stars} trên 3 sao`}>
          {[1, 2, 3].map((st) => (
            <Star
              key={st}
              className={`h-3 w-3 ${st <= stars ? "fill-[#F59E0B] text-[#F59E0B]" : "text-black/15"}`}
              aria-hidden="true"
            />
          ))}
        </span>
        <span className={recordActive ? "text-[#0B6650]" : "text-[#5A616E]"}>{record}</span>
      </span>
    </button>
  );
}

const GAME_CATALOG: {
  id: GameMode;
  title: string;
  subtitle: string;
  badge: string;
  category: "action" | "audio" | "brain";
  gradient: string;
  icon: typeof Gamepad2;
}[] = [
  {
    id: "journey",
    title: "Hành Trình Trung Hoa",
    subtitle: "5 thành phố, 25 chặng tình huống, chia theo từng cấp HSK",
    badge: "Phiêu lưu",
    category: "brain",
    gradient: "from-[#0891B2] to-[#10B981]",
    icon: MapIcon,
  },
  {
    id: "campaign",
    title: "Vượt Ải",
    subtitle: "Đánh bot qua 10 cửa ải, mỗi cấp HSK một hành trình",
    badge: "Chiến dịch",
    category: "action",
    gradient: "from-[#7C3AED] to-[#F97316]",
    icon: Swords,
  },
  {
    id: "battle",
    title: "Đấu Trường Hán Tự",
    subtitle: "4 nhân vật · kỹ năng · 1v1 học từ",
    badge: "1v1",
    category: "action",
    gradient: "from-[#7C3AED] to-[#EC4899]",
    icon: Swords,
  },
  {
    id: "run",
    title: "Người Que Chạy Phố",
    subtitle: "Chạy, nhảy, cúi qua cổng đúng tầng chữ Hán",
    badge: "CHẠY",
    category: "action",
    gradient: "from-[#F59E0B] to-[#EF4444]",
    icon: Footprints,
  },
  {
    id: "slash",
    title: "Kiếm Khí Thanh Điệu",
    subtitle: "Vuốt đúng đường thanh điệu để chém chữ bay",
    badge: "VUỐT",
    category: "action",
    gradient: "from-[#0EA5E9] to-[#6366F1]",
    icon: Slice,
  },
  {
    id: "ink",
    title: "Kiếm Thư Pháp",
    subtitle: "Viết đúng thứ tự nét để chém Mực Quỷ",
    badge: "VIẾT",
    category: "brain",
    gradient: "from-[#7C3AED] to-[#DB2777]",
    icon: PenLine,
  },
  {
    id: "kitchen",
    title: "Quán Ăn Hỗn Loạn",
    subtitle: "Nghe, đọc món khách gọi, nấu và bưng ra kịp giờ",
    badge: "NẤU",
    category: "action",
    gradient: "from-[#F97316] to-[#EAB308]",
    icon: CookingPot,
  },
  {
    id: "stick",
    title: "Võ Đài Người Que",
    subtitle: "Thời gian thực · nhảy né · ra đòn bằng từ",
    badge: "5 ĐỐI THỦ",
    category: "action",
    gradient: "from-[#F97316] to-[#DC2626]",
    icon: Flame,
  },
  {
    id: "boss",
    title: "Đấu Boss Thanh Điệu",
    subtitle: "Đánh Boss RPG bằng 4 thanh điệu + Siêu đòn Combo",
    badge: "RPG",
    category: "audio",
    gradient: "from-[#DC2626] to-[#F97316]",
    icon: Swords,
  },
  {
    id: "shooter",
    title: "Phi Thuyền Bắn Từ",
    subtitle: "Bắn tia laser 60 FPS phá thiên thạch chữ Hán",
    badge: "60 FPS",
    category: "action",
    gradient: "from-[#0284C7] to-[#4F46E5]",
    icon: Crosshair,
  },
  {
    id: "sentence",
    title: "Xếp Câu",
    subtitle: "Chạm từng từ theo thứ tự để thành câu đúng",
    badge: "Ngữ pháp",
    category: "brain",
    gradient: "from-[#EA580C] to-[#F59E0B]",
    icon: Blocks,
  },
  {
    id: "dictation",
    title: "Nghe – Gõ Pinyin",
    subtitle: "Nghe từ rồi gõ pinyin kèm thanh điệu",
    badge: "Nghe",
    category: "audio",
    gradient: "from-[#0284C7] to-[#06B6D4]",
    icon: Headphones,
  },
  {
    id: "confusing",
    title: "Từ Dễ Nhầm",
    subtitle: "Chọn đúng từ trong cặp hay lẫn (的/得, 会/能…)",
    badge: "Ngữ pháp",
    category: "brain",
    gradient: "from-[#7C3AED] to-[#A855F7]",
    icon: Puzzle,
  },
  {
    id: "dialogue",
    title: "Hội Thoại Đáp Lời",
    subtitle: "Nghe người kia nói, chọn câu đáp tự nhiên",
    badge: "Giao tiếp",
    category: "brain",
    gradient: "from-[#0F8B6D] to-[#34D399]",
    icon: Sparkles,
  },
  {
    id: "radical",
    title: "Nhận Bộ Thủ",
    subtitle: "Chữ này có bộ gì? Chữ nào thuộc bộ này?",
    badge: "Mặt chữ",
    category: "brain",
    gradient: "from-[#B45309] to-[#F59E0B]",
    icon: Blocks,
  },
  {
    id: "translate",
    title: "Phản Xạ Dịch",
    subtitle: "Đọc câu Việt, chọn nhanh câu Trung đúng nghĩa",
    badge: "Dịch",
    category: "brain",
    gradient: "from-[#E11D48] to-[#F472B6]",
    icon: Zap,
  },
  {
    id: "listenvi",
    title: "Nghe Hiểu",
    subtitle: "Nghe một câu hội thoại, chọn nghĩa tiếng Việt",
    badge: "Nghe",
    category: "audio",
    gradient: "from-[#0369A1] to-[#38BDF8]",
    icon: Headphones,
  },
  {
    id: "errorhunt",
    title: "Tìm Lỗi Sai",
    subtitle: "Câu có hai từ đảo chỗ, tìm ra chỗ sai",
    badge: "Ngữ pháp",
    category: "brain",
    gradient: "from-[#B91C1C] to-[#F97316]",
    icon: Puzzle,
  },
  {
    id: "speak",
    title: "Đọc To Chấm Điểm",
    subtitle: "Đọc vào micro, máy nghe và chấm (thử nghiệm)",
    badge: "THỬ NGHIỆM",
    category: "audio",
    gradient: "from-[#6D28D9] to-[#A855F7]",
    icon: Sparkles,
  },
  {
    id: "match",
    title: "Ghép 2 bên",
    subtitle: "Nối nhanh Hán ↔ Pinyin / Nghĩa",
    badge: "Phổ biến",
    category: "brain",
    gradient: "from-[#0F8B6D] to-[#06B6D4]",
    icon: Gamepad2,
  },
  {
    id: "meaning",
    title: "Nhìn Nghĩa Bắn Hán",
    subtitle: "Đọc nghĩa Việt + Hán-Việt → chọn chữ Hán siêu tốc",
    badge: "3D",
    category: "brain",
    gradient: "from-[#4F46E5] to-[#6366F1]",
    icon: Sparkles,
  },
  {
    id: "listen",
    title: "Nghe chọn nhanh",
    subtitle: "Tự phát âm bản xứ → chọn Hán",
    badge: "Tự phát âm",
    category: "audio",
    gradient: "from-[#0284C7] to-[#38BDF8]",
    icon: Headphones,
  },
  {
    id: "tone",
    title: "Săn Pinyin",
    subtitle: "Nhìn Hán chọn đúng thanh điệu",
    badge: "Thanh điệu",
    category: "audio",
    gradient: "from-[#D97706] to-[#F59E0B]",
    icon: Sparkles,
  },
  {
    id: "cloze",
    title: "Điền vào câu",
    subtitle: "Hoàn thành câu ví dụ HSK thật",
    badge: "Ngữ cảnh",
    category: "brain",
    gradient: "from-[#7C3AED] to-[#A855F7]",
    icon: Puzzle,
  },
  {
    id: "rain",
    title: "Mưa Chữ Hán",
    subtitle: "Bắt bong bóng rơi mượt 60 FPS",
    badge: "60 FPS",
    category: "action",
    gradient: "from-[#1E3A8A] to-[#0284C7]",
    icon: CloudRain,
  },
  {
    id: "scramble",
    title: "Ghép Chữ Hán",
    subtitle: "Xếp từ ghép 2–4 chữ chuẩn xác",
    badge: "Tư duy",
    category: "brain",
    gradient: "from-[#EA580C] to-[#F59E0B]",
    icon: Blocks,
  },
  {
    id: "blitz",
    title: "Chạy Đua Tốc Độ",
    subtitle: "3 mạng · 8s → 2s · kỷ lục số từ",
    badge: "3 MẠNG",
    category: "action",
    gradient: "from-[#4338CA] to-[#06B6D4]",
    icon: Rocket,
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMatchRound(
  pool: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new"
) {
  const picked = buildSmartSample(pool, Math.min(5, pool.length), getStatus);
  return { left: shuffleArray(picked), right: shuffleArray(picked) };
}

/** Một game "yếu": đã trả lời ít nhất 10 câu mà đúng dưới 60%. */
const WEAK_ACCURACY = 0.6;
const WEAK_MIN_ANSWERS = 10;
function isWeakGame(rec?: { correctCount: number; wrongCount: number }): boolean {
  if (!rec) return false;
  const n = rec.correctCount + rec.wrongCount;
  return n >= WEAK_MIN_ANSWERS && rec.correctCount / n < WEAK_ACCURACY;
}

function buildQuizRound(
  pool: VocabCard[],
  allCards: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  mode?: GameMode | null,
  /** Ép một từ làm đáp án (dùng để cho từ vừa sai quay lại ở cuối lượt). */
  forcedTarget?: VocabCard,
  /** Chế độ dễ: ít đáp án nhiễu hơn (3 lựa chọn thay vì 4) cho game người chơi đang trả lời đúng ít. */
  easy = false
) {
  const fakeCount = easy ? 2 : 3;
  const picked = forcedTarget ? [forcedTarget] : buildSmartSample(pool, 1, getStatus);
  const target = picked[0] ?? pool[0] ?? allCards[0];

  if (mode === "tone") {
    // Săn Pinyin: 3 đáp án nhiễu chỉ khác dấu thanh so với đáp án đúng.
    const variants = toneVariants(target.pinyin, fakeCount);
    const fakes: VocabCard[] = variants.map((pinyin, i) => ({
      ...target,
      id: `${target.id}~tone${i}`,
      pinyin,
    }));
    if (fakes.length < fakeCount) {
      fakes.push(...pickDistractors(target, allCards, fakeCount - fakes.length, { uniquePinyin: true }));
    }
    return { target, options: shuffleArray([target, ...fakes]) };
  }

  const distractors = pickDistractors(target, allCards, fakeCount, { uniquePinyin: true });
  return { target, options: shuffleArray([target, ...distractors]) };
}

export function VocabGameStudio({
  globalHskLevel,
  cards,
  srsState,
  wrongWordIds,
  gameStats,
  campaignStars,
  journeyStars,
  onJourneyStars,
  onCampaignStars,
  gameMeta,
  onRecordGameScore,
  onGameMetaEvent,
  onUnlockGamePerk,
  onRateCard,
  onEarnXp,
  onMarkWrongWord,
  onResolveWrongWord,
  initialGame = null,
  lessonCards,
  lessonTitle,
}: VocabGameStudioProps) {
  const hasLesson = (lessonCards?.length ?? 0) >= 4;
  const hasBonusLife = !!gameMeta?.unlocked.includes("extra-heart");
  /** Chế độ dễ chỉ áp dụng cho game chọn đáp án (Chọn nghĩa, Nghe chọn chữ, Săn Pinyin). */
  const isEasyGame = (id: GameMode | null): boolean => !!id && QUIZ_GAMES.includes(id) && isWeakGame(gameStats?.[id]);
  const [showFallingPicker, setShowFallingPicker] = useState(false);
  const [activeGame, setActiveGame] = useState<GameMode | null>(initialGame);
  const [gameSession, setGameSession] = useState(0);
  const [gameCategory, setGameCategory] = useState<GameCategory>("all");
  // Kho game chỉ hiện 8 game đầu (xếp theo hay chơi nhất); phần còn lại mở bằng nút "Xem thêm".
  const [showAllGames, setShowAllGames] = useState(false);
  const [poolFilter, setPoolFilter] = useState<PoolFilter>(
    (lessonCards?.length ?? 0) >= 4 ? "lesson" : (globalHskLevel ?? 0)
  );
  const [customPool, setCustomPool] = useState<{ label: string; cards: VocabCard[]; seq: number } | null>(
    null
  );
  const [missedCards, setMissedCards] = useState<VocabCard[]>([]);
  // Tổng kết ván: từ nào mới học đúng, từ nào ôn đúng (không đếm lặp).
  const [learnedIds, setLearnedIds] = useState<string[]>([]);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const [quizAnswered, setQuizAnswered] = useState(0);
  const quizAnsweredRef = useRef(0);
  const globalLevelSeenRef = useRef(false);

  useEffect(() => {
    // Bỏ qua lần chạy đầu để không ghi đè bộ từ "Bài đang học".
    if (!globalLevelSeenRef.current) {
      globalLevelSeenRef.current = true;
      return;
    }
    if (globalHskLevel !== undefined) {
      setCustomPool(null);
      setPoolFilter(globalHskLevel);
    }
  }, [globalHskLevel]);
  const [showDeckPicker, setShowDeckPicker] = useState(false);
  const [deckSearch, setDeckSearch] = useState("");
  const [showSummary, setShowSummary] = useState(false);
  /** Chuỗi học: danh sách game chạy liền, idx là game đang chơi. */
  const [playlist, setPlaylist] = useState<{ games: GameMode[]; idx: number } | null>(null);
  const [matchTargetType, setMatchTargetType] = useState<MatchTargetType>("pinyin");
  const [autoAudio, setAutoAudio] = useAutoSpeak();
  const [showPinyin] = useShowPinyin();
  const [sfxOn, setSfxOn] = useState<boolean>(() => getSfxEnabled());
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [lastPointsDelta, setLastPointsDelta] = useState<number | null>(null);

  const allThematicCards = useMemo<VocabCard[]>(
    () => THEMATIC_VOCAB_PACKS.flatMap((p) => p.cards),
    []
  );

  const allAvailableCards = useMemo<VocabCard[]>(
    () => [...cards, ...allThematicCards],
    [cards, allThematicCards]
  );

  const wrongIdSet = useMemo(() => new Set(wrongWordIds), [wrongWordIds]);

  const syncCounts = useMemo(() => {
    let mastered = 0;
    let review = 0;
    let fresh = 0;
    for (const c of allAvailableCards) {
      const st = srsState[c.id];
      if (wrongIdSet.has(c.id) || (st && st.lastRating === "again")) {
        review += 1;
      } else if (st && st.repetitions >= 1 && st.interval >= 1) {
        mastered += 1;
      } else {
        fresh += 1;
      }
    }
    return { mastered, review, fresh };
  }, [allAvailableCards, srsState, wrongIdSet]);

  const arcadeTotals = useMemo(() => {
    let totalPoints = 0;
    let totalStars = 0;
    let bestCombo = 0;
    for (const g of GAME_CATALOG) {
      const rec = gameStats?.[g.id];
      if (rec) {
        totalPoints += rec.totalScore;
        totalStars += rec.stars;
        bestCombo = Math.max(bestCombo, rec.bestCombo);
      }
    }
    return { totalPoints, totalStars, maxStars: GAME_CATALOG.length * 3, bestCombo };
  }, [gameStats]);

  const getCardStatus = (cardId: string): "wrong" | "mastered" | "new" => {
    const st = srsState[cardId];
    if (wrongIdSet.has(cardId) || (st && st.lastRating === "again")) return "wrong";
    // "Đã nhớ" cần ít nhất một lần nhớ được xác nhận (khoảng ôn ≥ 1 ngày).
    if (st && st.repetitions >= 1 && st.interval >= 1) return "mastered";
    return "new";
  };

  const getPoolShortLabel = (filter: PoolFilter): string => {
    if (filter === 0) return "Tất cả HSK";
    if (filter === 1 || filter === 2 || filter === 3 || filter === 4) return `HSK ${filter}`;
    if (filter === "new") return "Chưa học";
    if (filter === "review") return "Cần ôn";
    if (filter === "mastered") return "Đã nhớ";
    if (filter === "lesson") return lessonTitle ? `📍 ${lessonTitle}` : "📍 Bài đang học";
    if (filter === "thematic:all") return `🌐 ${THEMATIC_VOCAB_PACKS.length} chủ đề`;
    if (typeof filter === "string" && filter.startsWith("thematic:")) {
      const packId = filter.slice("thematic:".length);
      const pack = THEMATIC_VOCAB_PACKS.find((p) => p.id === packId);
      if (pack) return `${pack.icon} ${pack.title.split(",")[0].split("&")[0].trim()}`;
    }
    return "Tất cả HSK";
  };

  const computePool = (filter: PoolFilter): VocabCard[] => {
    if (filter === "thematic:all") {
      return allThematicCards.length >= 4 ? allThematicCards : cards;
    }
    if (typeof filter === "string" && filter.startsWith("thematic:")) {
      const packId = filter.slice("thematic:".length);
      const pack = THEMATIC_VOCAB_PACKS.find((p) => p.id === packId);
      return pack && pack.cards.length >= 4 ? pack.cards : allThematicCards;
    }
    if (filter === "lesson") {
      return lessonCards && lessonCards.length >= 1 ? lessonCards : cards;
    }
    if (filter === "review") {
      const list = allAvailableCards.filter((c) => getCardStatus(c.id) === "wrong");
      return list.length >= 1 ? list : cards;
    }
    if (filter === "mastered") {
      const list = allAvailableCards.filter((c) => getCardStatus(c.id) === "mastered");
      return list.length >= 1 ? list : cards;
    }
    if (filter === "new") {
      const list = cards.filter((c) => getCardStatus(c.id) === "new");
      return list.length >= 1 ? list : cards;
    }
    if (filter === 0) return cards;
    const byHsk = cards.filter((c) => c.hsk === filter);
    return byHsk.length >= 4 ? byHsk : cards;
  };

  // Bộ chơi được tính MỘT LẦN khi mở game (không phụ thuộc srsState) để đang chơi không lọt thêm từ chưa giới thiệu.
  const introContext = (): PracticeContext => ({
    srsState,
    wrongIds: wrongIdSet,
    introSeen: loadIntroSeen(),
  });
  const preparePlay = (gameId: GameMode | null, filter: PoolFilter, newCap: number) =>
    gameId === null || gameId === "journey" || gameId === "campaign"
      ? { cards: computePool(filter), newIds: [] as string[] }
      : preparePractice(computePool(filter), gameId, newCap, introContext());
  const [practice, setPractice] = useState(() => preparePlay(initialGame, poolFilter, adaptiveNewCap()));
  const [pendingIntro, setPendingIntro] = useState<VocabCard[]>(() =>
    initialGame ? practice.cards.filter((c) => practice.newIds.includes(c.id)) : []
  );
  useEffect(() => {
    beginPracticeRound(practice.newIds);
    // chỉ chạy một lần khi mở thẳng vào một game
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const activePool: VocabCard[] = customPool ? customPool.cards : practice.cards;
  const poolKey = customPool ? `custom${customPool.seq}` : String(poolFilter);
  const poolLabel = customPool ? customPool.label : getPoolShortLabel(poolFilter);

  const toggleSfx = () => {
    setSfxOn((prev) => {
      const next = !prev;
      setSfxEnabled(next);
      return next;
    });
  };

  const feverMultiplier = combo >= 10 ? 3 : combo >= 5 ? 2 : 1;

  const recordGameCorrect = (card: VocabCard, xp: number, label: string) => {
    const status = getCardStatus(card.id);
    const evidence: GameEvidence = activeGame ? GAME_EVIDENCE[activeGame] : "medium";
    // Nhiệm vụ chỉ tính ở game đủ chắc, không tính ở game đoán được.
    const isNewWord = status === "new" && evidence !== "light";
    const isReview = status === "wrong" && evidence !== "light";
    const nextCombo = combo + 1;
    const mult = nextCombo >= 10 ? 3 : nextCombo >= 5 ? 2 : 1;
    const pointsDelta = (10 + Math.min(combo, 10) * 2) * mult;
    const nextSessionScore = score + pointsDelta;
    setScore(nextSessionScore);
    setCombo(nextCombo);
    setSessionCorrect((n) => n + 1);
    setLastPointsDelta(pointsDelta);
    playSfxCorrect(nextCombo);
    if (activeGame) {
      onRecordGameScore?.(activeGame, {
        pointsDelta,
        sessionScore: nextSessionScore,
        combo: nextCombo,
        isCorrect: true,
      });
      onGameMetaEvent?.({
        type: "correct",
        gameId: activeGame,
        isNewWord,
        isReview,
        points: pointsDelta,
        combo: nextCombo,
      });
    }
    recordPracticeAnswer(true);
    {
      const baseId = card.id.split("~")[0];
      const bucket = status === "new" ? setLearnedIds : setReviewedIds;
      bucket((list) => (list.includes(baseId) ? list : [...list, baseId]));
    }
    const prev = srsState[card.id];
    const alreadyKnown = !!prev && prev.repetitions >= 1;
    if (evidence === "strong") {
      onResolveWrongWord?.(card.id);
      onRateCard(card.id, "good");
    } else if (evidence === "medium") {
      // Chọn 1/4: lần đầu chỉ hẹn ôn lại sau ít phút; từ đã có trong SRS mới được kéo dài lịch.
      onResolveWrongWord?.(card.id);
      onRateCard(card.id, alreadyKnown ? "good" : "hard");
    }
    // evidence "light": chỉ cộng điểm và XP, không đổi lịch ôn.
    if (xp > 0) onEarnXp(xp, label);
  };

  const recordGameWrong = (card: VocabCard) => {
    recordPracticeAnswer(false);
    setCombo(0);
    setSessionWrong((n) => n + 1);
    setLastPointsDelta(null);
    playSfxWrong();
    if (activeGame) {
      onRecordGameScore?.(activeGame, {
        pointsDelta: 0,
        sessionScore: score,
        combo: 0,
        isCorrect: false,
      });
      onGameMetaEvent?.({
        type: "wrong",
        gameId: activeGame,
      });
    }
    setMissedCards((prev) => (prev.some((c) => c.id === card.id) ? prev : [...prev, card]));
    onMarkWrongWord?.(card);
    if (!activeGame || GAME_EVIDENCE[activeGame] !== "light") {
      onRateCard(card.id, "again");
    }
  };

  const openGame = (gameId: GameMode, opts?: { newCap?: number }) => {
    setActiveGame(gameId);
    setGameSession((value) => value + 1);
    onGameMetaEvent?.({ type: "game-start", gameId });
    setScore(0);
    setCombo(0);
    setSessionCorrect(0);
    setSessionWrong(0);
    setLastPointsDelta(null);
    setPickedQuizId(null);
    setMissedCards([]);
    quizAnsweredRef.current = 0;
    setQuizAnswered(0);
    // Mở game từ màn chọn luôn dùng bộ từ đang chọn, không giữ "Từ vừa sai" của ván trước.
    setCustomPool(null);
    const prepared = preparePlay(gameId, poolFilter, opts?.newCap ?? adaptiveNewCap());
    setPractice(prepared);
    beginPracticeRound(prepared.newIds);
    setPendingIntro(prepared.cards.filter((c) => prepared.newIds.includes(c.id)));
    const freshPool = prepared.cards;
    setQuizRound(buildQuizRound(freshPool, allAvailableCards, getCardStatus, gameId, undefined, isEasyGame(gameId)));
    setMatchRound(buildMatchRound(freshPool, getCardStatus));
    setMatchedIds([]);
    setPickedLeftId(null);
    setPickedRightId(null);
    setShowSummary(false);
    setShowDeckPicker(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!activeGame) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [activeGame]);

  // --- Classic 4 Game States ---
  const [matchRound, setMatchRound] = useState(() =>
    buildMatchRound(activePool, getCardStatus)
  );
  const [pickedLeftId, setPickedLeftId] = useState<string | null>(null);
  const [pickedRightId, setPickedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  const [quizRound, setQuizRound] = useState(() =>
    buildQuizRound(activePool, allAvailableCards, getCardStatus)
  );
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);

  // Auto-play audio for Listening Blitz & Pinyin Sprint when a new question loads!
  useEffect(() => {
    if (!autoAudio) return;
    if (
      activeGame === "listen" &&
      pickedQuizId === null
    ) {
      void speakChinese(quizRound.target.hanzi, 0.9);
    }
  }, [autoAudio, activeGame, quizRound.target.id, quizRound.target.hanzi, pickedQuizId]);

  const resetRoundsForPool = (nextPool: VocabCard[]) => {
    setMatchRound(buildMatchRound(nextPool, getCardStatus));
    setPickedLeftId(null);
    setPickedRightId(null);
    setMatchedIds([]);
    setWrongPair(null);

    setQuizRound(buildQuizRound(nextPool, allAvailableCards, getCardStatus, activeGame, undefined, isEasyGame(activeGame)));
    setPickedQuizId(null);
  };

  const handleChangeFilter = (next: PoolFilter) => {
    setCustomPool(null);
    setPoolFilter(next);
    setShowDeckPicker(false);
    const prepared = preparePlay(activeGame, next, adaptiveNewCap());
    setPractice(prepared);
    beginPracticeRound(prepared.newIds);
    setPendingIntro(prepared.cards.filter((c) => prepared.newIds.includes(c.id)));
    resetRoundsForPool(prepared.cards);
  };

  const handleToggleTargetType = () => {
    const next: MatchTargetType = matchTargetType === "pinyin" ? "vi" : "pinyin";
    setMatchTargetType(next);
  };

  const evaluateMatchPair = (leftId: string, rightId: string) => {
    const leftCard = matchRound.left.find((c) => c.id === leftId);
    if (leftId === rightId && leftCard) {
      const nextMatched = [...matchedIds, leftId];
      setMatchedIds(nextMatched);
      setPickedLeftId(null);
      setPickedRightId(null);
      void speakChinese(leftCard.hanzi, 0.9);
      const isRoundDone = nextMatched.length >= matchRound.left.length;
      recordGameCorrect(leftCard, isRoundDone ? 15 : 0, "Hoàn thành ván Ghép đôi · +15 XP!");
      if (isRoundDone) {
        window.setTimeout(endRound, 350);
      }
    } else {
      setWrongPair({ left: leftId, right: rightId });
      if (leftCard) recordGameWrong(leftCard);
      window.setTimeout(() => {
        setWrongPair(null);
        setPickedLeftId(null);
        setPickedRightId(null);
      }, 520);
    }
  };

  const handlePickLeft = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    setPickedLeftId(id);
    if (pickedRightId) evaluateMatchPair(id, pickedRightId);
  };

  const handlePickRight = (id: string) => {
    if (matchedIds.includes(id) || wrongPair) return;
    setPickedRightId(id);
    if (pickedLeftId) evaluateMatchPair(pickedLeftId, id);
  };

  const handlePickQuizOption = (opt: VocabCard) => {
    if (pickedQuizId !== null) return;
    setPickedQuizId(opt.id);
    const isCorrect = opt.id === quizRound.target.id;
    // Sai thì luôn đọc đáp án đúng, dù tự đọc đang tắt.
    if (autoAudio || !isCorrect) void speakChinese(quizRound.target.hanzi, 0.9);
    quizAnsweredRef.current += 1;
    setQuizAnswered(quizAnsweredRef.current);
    if (isCorrect) {
      recordGameCorrect(quizRound.target, 8, `Chuẩn xác “${quizRound.target.hanzi}” · +8 XP!`);
      window.setTimeout(advanceQuiz, 750);
    } else {
      recordGameWrong(quizRound.target);
    }
  };

  /** Sang câu kế tiếp, hoặc kết thúc ván sau QUIZ_ROUND_LENGTH câu. */
  const endRound = () => {
    if (activeGame) {
      onGameMetaEvent?.({
        type: "game-end",
        gameId: activeGame,
        completed: true,
        perfect: sessionWrong === 0 && sessionCorrect >= 5,
      });
    }
    setShowSummary(true);
  };

  const advanceQuiz = () => {
    if (quizAnsweredRef.current >= QUIZ_ROUND_LENGTH) {
      endRound();
      return;
    }
    // Từ vừa sai quay lại ở câu cuối của lượt để được hỏi lại ngay.
    const comeBack =
      quizAnsweredRef.current === QUIZ_ROUND_LENGTH - 1 && missedCards.length > 0
        ? missedCards.find((c) => c.id !== quizRound.target.id) ?? missedCards[0]
        : undefined;
    setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus, activeGame, comeBack, isEasyGame(activeGame)));
    setPickedQuizId(null);
  };

  // Các game đang chạy riêng (rơi chữ, đúng/sai, điền câu...) cũng có ván cố định.
  const roundCap = activeGame ? ROUND_CAP[activeGame] : undefined;
  useEffect(() => {
    if (!roundCap || showSummary) return;
    if (sessionCorrect + sessionWrong < roundCap) return;
    const timer = window.setTimeout(endRound, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundCap, showSummary, sessionCorrect, sessionWrong]);

  const resetSessionCounters = () => {
    setScore(0);
    setCombo(0);
    setSessionCorrect(0);
    setSessionWrong(0);
    setLastPointsDelta(null);
    setMissedCards([]);
    setLearnedIds([]);
    setReviewedIds([]);
    quizAnsweredRef.current = 0;
    setQuizAnswered(0);
  };

  const handlePlayAgain = () => {
    setShowSummary(false);
    resetSessionCounters();
    beginPracticeRound(customPool ? [] : practice.newIds);
    if (activeGame === "match") {
      setMatchRound(buildMatchRound(activePool, getCardStatus));
      setMatchedIds([]);
      setPickedLeftId(null);
      setPickedRightId(null);
    } else if (activeGame && QUIZ_GAMES.includes(activeGame)) {
      setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus, activeGame, undefined, isEasyGame(activeGame)));
      setPickedQuizId(null);
    } else {
      setGameSession((v) => v + 1);
    }
  };

  /** Luyện lại đúng các từ vừa sai (bù thêm từ cần ôn nếu ít hơn 5). */
  const handlePracticeMissed = () => {
    const missed = [...missedCards];
    const padding = shuffleArray(activePool.filter((c) => !missed.some((m) => m.id === c.id)));
    while (missed.length < 5 && padding.length > 0) missed.push(padding.shift()!);
    setShowSummary(false);
    resetSessionCounters();
    setCustomPool({ label: "🔁 Từ vừa sai", cards: missed, seq: Date.now() });
    beginPracticeRound([]);
    setQuizRound(buildQuizRound(missed, allAvailableCards, getCardStatus, activeGame, undefined, isEasyGame(activeGame)));
    setMatchRound(buildMatchRound(missed, getCardStatus));
    setMatchedIds([]);
    setPickedLeftId(null);
    setPickedRightId(null);
    setPickedQuizId(null);
  };

  const startPlaylist = () => {
    const pickOne = (ids: GameMode[]) => ids[Math.floor(Math.random() * ids.length)];
    // Game đầu là game nhận diện (nơi từ mới được giới thiệu và xuất hiện đầu tiên), 3 game sau chỉ ôn.
    const games: GameMode[] = [
      pickOne(["meaning", "radical", "match"]),
      ...shuffleArray<GameMode>([
        pickOne(["dictation", "listen", "listenvi"]),
        "tone",
        pickOne(["sentence", "dialogue", "translate", "cloze", "confusing", "errorhunt"]),
      ]),
    ];
    setPlaylist({ games, idx: 0 });
    openGame(games[0]);
  };

  const nextInPlaylist = () => {
    if (!playlist || playlist.idx + 1 >= playlist.games.length) return;
    const idx = playlist.idx + 1;
    setPlaylist({ ...playlist, idx });
    openGame(playlist.games[idx], { newCap: 0 });
  };

  // Phím tắt khi chơi: 1–4 chọn đáp án, Space nghe lại, Enter tiếp tục.
  useEffect(() => {
    if (!activeGame || showSummary) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-6]$/.test(e.key)) {
        const btns = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-choice]:not([disabled])"));
        const b = btns[Number(e.key) - 1];
        if (b) {
          e.preventDefault();
          b.click();
        }
      } else if (e.key === " ") {
        const b = document.querySelector<HTMLButtonElement>("[data-replay]");
        if (b) {
          e.preventDefault();
          b.click();
        }
      } else if (e.key === "Enter") {
        const b = document.querySelector<HTMLButtonElement>("[data-next]");
        if (b) {
          e.preventDefault();
          b.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeGame, showSummary]);

  const isExtraGame =
    activeGame === "truefalse" || activeGame === "cloze" || activeGame === "rain";
  const isSentenceGame =
    activeGame === "sentence" ||
    activeGame === "dictation" ||
    activeGame === "confusing" ||
    activeGame === "dialogue" ||
    activeGame === "radical" ||
    activeGame === "translate" ||
    activeGame === "listenvi" ||
    activeGame === "errorhunt" ||
    activeGame === "speak";
  const isMoreGame = activeGame === "bubbles" || activeGame === "scramble";
  const isProGame =
    activeGame === "boss" || activeGame === "shooter" || activeGame === "wheel";

  // Gợi ý "Nên chơi hôm nay": kỹ năng có độ chuẩn thấp nhất (hoặc ít được luyện nhất).
  const recommendation = useMemo(() => {
    const totals = new Map<GameSkill, { correct: number; wrong: number }>();
    for (const skill of SKILL_ORDER) totals.set(skill, { correct: 0, wrong: 0 });
    for (const g of GAME_CATALOG) {
      const rec = gameStats?.[g.id];
      if (!rec) continue;
      const t = totals.get(GAME_SKILL[g.id])!;
      t.correct += rec.correctCount;
      t.wrong += rec.wrongCount;
    }
    const rows = SKILL_ORDER.map((skill) => {
      const t = totals.get(skill)!;
      const n = t.correct + t.wrong;
      return { skill, n, acc: n > 0 ? Math.round((t.correct / n) * 100) : null };
    });
    const measured = rows.filter((r) => r.n >= 10 && r.acc !== null);
    const untouched = rows.filter((r) => r.n < 10);
    let chosen: (typeof rows)[number];
    let reason: string;
    if (untouched.length > 0) {
      chosen = untouched.sort((a, b) => a.n - b.n)[0];
      reason = chosen.n === 0 ? `Kỹ năng ${chosen.skill} bạn chưa luyện lần nào` : `Kỹ năng ${chosen.skill} mới luyện ${chosen.n} câu · đúng ${chosen.acc}%`;
    } else {
      chosen = measured.sort((a, b) => (a.acc ?? 100) - (b.acc ?? 100))[0];
      reason = `Kỹ năng ${chosen.skill} đang thấp nhất: đúng ${chosen.acc}% trong ${chosen.n} câu`;
    }
    // Chỉ gợi ý game người chơi đang làm được (đúng từ 60%); game đang yếu thì để chế độ dễ, không đẩy vào mặt.
    const doable = (id: GameMode) => !isWeakGame(gameStats?.[id]);
    const candidates = GAME_CATALOG.filter(
      (g) => GAME_SKILL[g.id] === chosen.skill && GAME_EVIDENCE[g.id] !== "light" && doable(g.id)
    );
    const sameSkill = GAME_CATALOG.filter((g) => GAME_SKILL[g.id] === chosen.skill);
    const pool = candidates.length > 0 ? candidates : sameSkill.filter((g) => doable(g.id)).length > 0 ? sameSkill.filter((g) => doable(g.id)) : sameSkill;
    const game = [...pool].sort((a, b) =>
      (gameStats?.[a.id]?.lastPlayedAt ?? "").localeCompare(gameStats?.[b.id]?.lastPlayedAt ?? "")
    )[0];
    return game ? { game, reason } : null;
  }, [gameStats]);

  const [gameSort, setGameSort] = useState<GameSortMode>(() => {
    try {
      return window.localStorage.getItem("hanngu_game_sort") === "default" ? "default" : "popular";
    } catch {
      return "popular";
    }
  });
  const toggleGameSort = () => {
    const next: GameSortMode = gameSort === "popular" ? "default" : "popular";
    setGameSort(next);
    try {
      window.localStorage.setItem("hanngu_game_sort", next);
    } catch {
      /* bỏ qua: chỉ là tiện ích nhớ lựa chọn */
    }
  };

  // Các thẻ ở màn chọn game: thẻ "Rơi Chữ" (gộp 2 game) + từng game, lọc theo kỹ năng, rồi xếp theo mức hay chơi.
  type HubItem = {
    key: string;
    game: (typeof GAME_CATALOG)[number] | null;
    usage: number;
    last: string;
  };
  const hubItems = useMemo(() => {
    const items: HubItem[] = [];
    if (gameCategory === "all" || gameCategory === "Phản xạ") {
      items.push({
        key: "falling",
        game: null,
        usage: FALLING_GAMES.reduce((sum, id) => sum + gameUsage(gameStats?.[id]), 0),
        last: FALLING_GAMES.map((id) => gameStats?.[id]?.lastPlayedAt ?? "").sort().pop() ?? "",
      });
    }
    for (const g of GAME_CATALOG) {
      if (FALLING_GAMES.includes(g.id)) continue;
      if (gameCategory !== "all" && GAME_SKILL[g.id] !== gameCategory) continue;
      items.push({ key: g.id, game: g, usage: gameUsage(gameStats?.[g.id]), last: gameStats?.[g.id]?.lastPlayedAt ?? "" });
    }
    return gameSort === "popular" ? rankGames(items) : items;
  }, [gameCategory, gameStats, gameSort]);
  const hotSet = useMemo(
    () => (gameSort === "popular" ? hotIndexes(hubItems) : new Set<number>()),
    [hubItems, gameSort]
  );

  const matchComplete = matchedIds.length >= matchRound.left.length && matchRound.left.length > 0;

  const activeGameBest = activeGame ? (gameStats?.[activeGame]?.highScore ?? 0) : 0;
  const sessionTotal = sessionCorrect + sessionWrong;
  const sessionAccuracy =
    sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 100;

  return (
    <div className="mx-auto max-w-3xl space-y-2.5">
      {/* Ultra-Clean Single-Line Hub Bar (No noisy filter rows outside — HSK/30-Topic picker lives right inside each game!) */}
      {activeGame === null && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white px-3 py-2 text-xs font-extrabold shadow-xs">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-2.5 py-1 text-[11px] text-white">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {arcadeTotals.totalPoints} điểm
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[11px] text-[#9A5511]">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
              {arcadeTotals.totalStars}/{arcadeTotals.maxStars}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <FontScaleButton />
            <button
              type="button"
              aria-pressed={sfxOn}
              aria-label={sfxOn ? "Tắt hiệu ứng âm thanh game" : "Bật hiệu ứng âm thanh game"}
              onClick={toggleSfx}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                sfxOn
                  ? "bg-[#FEF3C7] text-[#B45309]"
                  : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
              }`}
            >
              <Music className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={autoAudio}
              aria-label={autoAudio ? "Tắt tự động phát âm" : "Bật tự động phát âm"}
              onClick={() => setAutoAudio()}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                autoAudio
                  ? "bg-[#EEF2FF] text-[#4338CA]"
                  : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
              }`}
            >
              {autoAudio ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* NATIVE APP ARCADE HUB HOME (14 Synchronized Games + Category Pills + High Scores & Stars) */}
      {activeGame === null ? (
        <div className="space-y-2.5">
          {/* Một thẻ duy nhất: game nên chơi hôm nay + chuỗi học 4 game (trước đây là hai khối to xếp chồng) */}
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#4F46E5] to-[#6D5BF0] text-white shadow-sm">
            {recommendation && (
              <button
                type="button"
                onClick={() => openGame(recommendation.game.id)}
                className="flex w-full items-center gap-3 p-4 text-left transition active:bg-black/10"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-2 ring-white/40 ${recommendation.game.gradient}`}
                >
                  <recommendation.game.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold opacity-85">Nên chơi hôm nay</span>
                  <span className="block text-base font-extrabold leading-tight">
                    {recommendation.game.title}
                  </span>
                  <span className="line-clamp-2 text-xs font-semibold opacity-90">{recommendation.reason}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#4338CA]">
                  Chơi
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={startPlaylist}
              className={`flex w-full items-center gap-2.5 bg-black/12 px-4 py-3 text-left transition active:bg-black/25 ${
                recommendation ? "border-t border-white/20" : ""
              }`}
            >
              <span className="text-xl" aria-hidden="true">🎯</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold">Chuỗi học 4 game · ~10 phút</span>
                <span className="block text-[11px] font-semibold leading-snug opacity-85">
                  Nghe → Thanh điệu → Ngữ cảnh → Mặt chữ
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-extrabold">Bắt đầu</span>
            </button>
          </div>

          <GameMetaHub gameMeta={gameMeta} onUnlockPerk={onUnlockGamePerk} />

          {/* Lọc theo kỹ năng rèn luyện */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [mask-image:linear-gradient(to_right,black_88%,transparent)] pr-6 sm:[mask-image:none]">
            {([{ id: "all" as const, label: "Tất cả" }, ...SKILL_ORDER.map((sk) => ({ id: sk, label: sk }))]).map(
              (cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setGameCategory(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                    gameCategory === cat.id
                      ? "bg-[#181A1F] text-white shadow-2xs"
                      : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
                  }`}
                >
                  {cat.label}
                </button>
              )
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#5A616E]">{hubItems.length} game</span>
            <button
              type="button"
              onClick={toggleGameSort}
              aria-label={gameSort === "popular" ? "Đang xếp theo hay chơi nhất, bấm để về thứ tự mặc định" : "Đang xếp mặc định, bấm để xếp theo hay chơi nhất"}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-extrabold text-[#181A1F] transition active:scale-95"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#5A616E]" aria-hidden="true" />
              {gameSort === "popular" ? "Hay chơi nhất" : "Mặc định"}
            </button>
          </div>

          <div className="stagger grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {(showAllGames || gameCategory !== "all" ? hubItems : hubItems.slice(0, 8)).map((item, index) => {
              const g = item.game;
              if (!g) {
                return (
                  <GameCardShell
                    key={item.key}
                    gradient="from-[#0EA5E9] to-[#6366F1]"
                    art="falling"
                    icon={CloudRain}
                    badge="2 chế độ"
                    title="Rơi Chữ"
                    subtitle="Mưa chữ · Phi thuyền bắn từ"
                    skill="Phản xạ"
                    stars={Math.max(...FALLING_GAMES.map((id) => gameStats?.[id]?.stars ?? 0))}
                    record="Chọn chế độ"
                    recordActive={false}
                    usage={item.usage}
                    hot={hotSet.has(index)}
                    onClick={() => setShowFallingPicker(true)}
                  />
                );
              }
              const rec = gameStats?.[g.id];
              const best = rec?.highScore ?? 0;
              return (
                <GameCardShell
                  key={item.key}
                  gradient={g.gradient}
                  art={g.id}
                  icon={g.icon}
                  badge={g.badge}
                  title={g.title}
                  subtitle={g.subtitle}
                  skill={GAME_SKILL[g.id]}
                  minutes={GAME_MINUTES[g.id] ? String(GAME_MINUTES[g.id]) : undefined}
                  stars={rec?.stars ?? 0}
                  record={best > 0 ? `Kỷ lục: ${best}` : "Chưa chơi"}
                  recordActive={best > 0}
                  usage={item.usage}
                  hot={hotSet.has(index)}
                  easy={isEasyGame(g.id)}
                  onClick={() => openGame(g.id)}
                />
              );
            })}
          </div>
          {gameCategory === "all" && !showAllGames && hubItems.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAllGames(true)}
              className="min-h-[48px] w-full rounded-2xl border border-black/10 bg-white text-sm font-extrabold text-[#4338CA]"
            >
              Xem thêm {hubItems.length - 8} game
            </button>
          )}
        </div>
      ) : pendingIntro.length > 0 ? (
        /* HỌC TỪ MỚI TRƯỚC KHI CHƠI: game chưa chạy (không timer/rAF) khi đang xem thẻ */
        <NewWordsIntro
          key={`intro-${gameSession}`}
          cards={pendingIntro}
          autoAudio={autoAudio}
          gameTitle={GAME_CATALOG.find((g) => g.id === activeGame)?.title}
          onDone={(ids) => {
            markIntroduced(ids);
            setPendingIntro([]);
          }}
          onExit={() => {
            setPendingIntro([]);
            setActiveGame(null);
            setShowDeckPicker(false);
            setShowSummary(false);
            setPlaylist(null);
          }}
        />
      ) : (
        /* FULL-FOCUS GAME SCREEN (>= 2/3 Viewport Height + Unified Single-Line Game HUD!) */
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#FAF8F4] p-2 pb-8 sm:p-4">
          <div className="mx-auto max-w-3xl space-y-2.5">
          {/* Unified Single-Line Native App Game HUD Bar */}
          <div className="flex items-center justify-between gap-1.5 rounded-2xl border-2 border-black/8 bg-white px-2 py-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setActiveGame(null);
                setShowDeckPicker(false);
                setShowSummary(false);
                setPlaylist(null);
              }}
              aria-label="Quay lại Kho Game"
              className="btn-3d btn-3d-white inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold text-[#181A1F]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Kho Game</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeckPicker(true)}
              aria-label="Chọn trình độ HSK hoặc chủ đề"
              className="btn-3d inline-flex min-h-[38px] min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border-2 border-[#4F46E5]/30 border-b-[#4F46E5] bg-[#EEF2FF] px-2.5 py-1 text-xs font-extrabold text-[#3730A3]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{poolLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>

            <div className="flex shrink-0 items-center gap-1 text-[11px] font-extrabold">
              {activeGame && QUIZ_GAMES.includes(activeGame) && (
                <span className="inline-flex min-h-[34px] items-center rounded-xl bg-[#EEF2FF] px-2 py-1 font-mono-code text-xs text-[#3730A3]">
                  {Math.min(quizAnswered + (pickedQuizId === null ? 1 : 0), QUIZ_ROUND_LENGTH)}/{QUIZ_ROUND_LENGTH}
                </span>
              )}
              <span className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#E6F5F0] px-2 py-1 text-[#0B6650]">
                <Trophy className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                <span className="font-mono-code text-xs">{score}</span>
                {lastPointsDelta !== null && (
                  <span className="hidden rounded bg-[#0F8B6D] px-1 text-[10px] text-white sm:inline">
                    +{lastPointsDelta}
                  </span>
                )}
              </span>
              <span
                className={`inline-flex min-h-[34px] items-center gap-0.5 rounded-xl px-2 py-1 ${
                  feverMultiplier >= 2
                    ? "bg-gradient-to-r from-[#EA580C] to-[#E11D48] text-white shadow-xs"
                    : "bg-[#FDECEB] text-[#A12317]"
                }`}
              >
                <Flame
                  className={`h-3.5 w-3.5 ${feverMultiplier >= 2 ? "text-[#FDE047]" : "text-[#D93829]"}`}
                  aria-hidden="true"
                />
                x{combo}
                {feverMultiplier >= 2 && (
                  <span className="ml-0.5 hidden rounded bg-black/25 px-1 text-[9px] font-black sm:inline">
                    FEVER x{feverMultiplier}
                  </span>
                )}
              </span>
              <button
                type="button"
                aria-pressed={sfxOn}
                aria-label={sfxOn ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
                onClick={toggleSfx}
                className={`hidden h-9 w-9 items-center justify-center rounded-xl transition sm:flex ${
                  sfxOn
                    ? "bg-[#FEF3C7] text-[#B45309]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                <Music className="h-4 w-4" aria-hidden="true" />
              </button>
              <PinyinSwitch compact />
              <button
                type="button"
                aria-pressed={autoAudio}
                aria-label={autoAudio ? "Tắt tự động phát âm" : "Bật tự động phát âm"}
                onClick={() => setAutoAudio()}
                className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                  autoAudio
                    ? "bg-[#EEF2FF] text-[#4338CA]"
                    : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
                }`}
              >
                {autoAudio ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <FontScaleButton className="!min-h-[36px] !rounded-xl" />
            </div>
          </div>

          <Suspense fallback={<div className="skeleton min-h-[60dvh] rounded-3xl" role="status" aria-label="Đang tải game" />}>
          {/* 3 NEW INTERACTIVE PRO GAMES (Tone Boss Battle, 60 FPS Space Shooter, Lucky Challenge Wheel) */}
          {isProGame && !showSummary && (
            <VocabArcadeProGames
              key={`${activeGame}-${gameSession}-${poolKey}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              bonusLife={hasBonusLife}
            />
          )}

          {/* SPEED LADDER UPGRADE (id: blitz): 3 lives, 8s -> 2s, shared new/review deck */}
          {activeGame === "blitz" && (
            <SpeedLadderGame
              key={`blitz-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              bestScore={activeGameBest}
              startLives={gameMeta?.unlocked.includes("speed-extra-life") ? 4 : 3}
              onReplay={() => openGame("blitz")}
            />
          )}

          {/* VƯỢT ẢI: chiến dịch đánh bot qua 10 cửa */}
          {activeGame === "journey" && (
            <JourneyGame
              key={`journey-${gameSession}`}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onEarnXp={onEarnXp}
              stars={journeyStars}
              onStars={onJourneyStars}
              onFinish={(victory) => onGameMetaEvent?.({ type: "game-end", gameId: "journey", completed: true, victory })}
            />
          )}

          {/* VÕ ĐÀI NGƯỜI QUE: đánh nhau thời gian thực, trả lời đúng để ra đòn, nhảy/cúi để né */}
          {/* NGƯỜI QUE CHẠY PHỐ: chạy qua cổng 3 tầng, nhảy/cúi để chọn chữ Hán đúng */}
          {activeGame === "run" && (
            <StreetRunGame
              key={`run-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onFinish={() => onGameMetaEvent?.({ type: "game-end", gameId: "run", completed: true, victory: false })}
            />
          )}

          {/* KIẾM KHÍ THANH ĐIỆU: vuốt theo đường thanh điệu để chém chữ Hán bay lên */}
          {activeGame === "slash" && (
            <ToneSlashGame
              key={`slash-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onFinish={() => onGameMetaEvent?.({ type: "game-end", gameId: "slash", completed: true, victory: false })}
            />
          )}

          {/* KIẾM THƯ PHÁP: viết chữ Hán đúng thứ tự nét, mỗi nét đúng là một nhát chém */}
          {activeGame === "ink" && (
            <InkDuelGame
              key={`ink-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onFinish={(victory) => onGameMetaEvent?.({ type: "game-end", gameId: "ink", completed: true, victory })}
            />
          )}

          {/* QUÁN ĂN HỖN LOẠN: khách gọi món, lấy đúng chữ Hán trên kệ, nấu và bưng ra trước khi cháy */}
          {activeGame === "kitchen" && (
            <ChaosKitchenGame
              key={`kitchen-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onFinish={(victory) => onGameMetaEvent?.({ type: "game-end", gameId: "kitchen", completed: true, victory })}
            />
          )}

          {activeGame === "stick" && (
            <StickArenaGame
              key={`stick-${gameSession}-${poolKey}`}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onEarnXp={onEarnXp}
              stars={campaignStars}
              onStars={onCampaignStars}
              onFinish={(victory) => onGameMetaEvent?.({ type: "game-end", gameId: "stick", completed: true, victory })}
            />
          )}

          {activeGame === "campaign" && (
            <CampaignGame
              key={`campaign-${gameSession}`}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onEarnXp={onEarnXp}
              stars={campaignStars}
              onStars={onCampaignStars}
              onFinish={(victory) => onGameMetaEvent?.({ type: "game-end", gameId: "campaign", completed: true, victory })}
            />
          )}

          {/* 1v1 HANZI ARENA: standalone engine bridged to shared vocabulary/SRS */}
          {activeGame === "battle" && (
            <BattleGameFrame
              key={`battle-${gameSession}-${poolKey}`}
              pool={activePool}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              onResult={(victory) => {
                onGameMetaEvent?.({ type: "game-end", gameId: "battle", victory });
                if (victory) {
                  onEarnXp(30, "Chiến thắng Đấu Trường Hán Tự · +30 XP");
                }
              }}
            />
          )}

          {/* 2 NEW 60 FPS GAMES (Bubbles, Scramble) */}
          {isMoreGame && !showSummary && (
            <VocabMoreGames
              key={`${activeGame}-${gameSession}-${poolKey}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              bonusLife={hasBonusLife}
            />
          )}

          {/* Xếp câu, Nghe–gõ pinyin, Từ dễ nhầm, Hội thoại */}
          {isSentenceGame && !showSummary && (
            <VocabSentenceGames
              key={`${activeGame}-${gameSession}-${poolKey}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
            />
          )}

          {/* 3 VIVID 60 FPS GAMES (True/False, Cloze, Rain) */}
          {isExtraGame && !showSummary && (
            <VocabExtraGames
              key={`${activeGame}-${gameSession}-${poolKey}`}
              mode={activeGame}
              pool={activePool}
              allCards={allAvailableCards}
              autoAudio={autoAudio}
              getCardStatus={getCardStatus}
              onCorrect={recordGameCorrect}
              onWrong={recordGameWrong}
              bonusLife={hasBonusLife}
            />
          )}
          </Suspense>

          {/* GAME 1: MATCH MADNESS (2 COLUMNS) */}
          {activeGame === "match" && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleToggleTargetType}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-extrabold text-[#4338CA]"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  {matchTargetType === "pinyin" ? "Hán ↔ Pinyin" : "Hán ↔ Nghĩa Việt"}
                </button>
                <span className="text-xs font-bold text-[#5A616E]">
                  Đã ghép {matchedIds.length}/{matchRound.left.length}
                </span>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-3">
                <div className="flex flex-col justify-between gap-2.5">
                  {matchRound.left.map((card) => {
                    const isDone = matchedIds.includes(card.id);
                    const isPicked = pickedLeftId === card.id;
                    const isWrong = wrongPair?.left === card.id;
                    const st = getCardStatus(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isDone}
                        onClick={() => handlePickLeft(card.id)}
                        lang="zh-Hans"
                        className={`btn-3d relative flex min-h-[74px] flex-1 w-full items-center justify-center rounded-2xl border-2 px-2 py-2.5 font-hanzi text-4xl font-bold ${
                          isDone
                            ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] opacity-55"
                            : isWrong
                              ? "btn-3d-red"
                              : isPicked
                                ? "btn-3d-indigo"
                                : "btn-3d-white text-[#181A1F]"
                        }`}
                      >
                        {st === "wrong" && !isDone && (
                          <span
                            title="Từ cần ôn lại"
                            className="absolute top-1.5 left-2 h-2 w-2 rounded-full bg-[#D93829]"
                          />
                        )}
                        {card.hanzi}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between gap-2.5">
                  {matchRound.right.map((card) => {
                    const isDone = matchedIds.includes(card.id);
                    const isPicked = pickedRightId === card.id;
                    const isWrong = wrongPair?.right === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={isDone}
                        onClick={() => handlePickRight(card.id)}
                        className={`btn-3d flex min-h-[74px] flex-1 w-full items-center justify-center rounded-2xl border-2 px-2.5 py-2.5 text-center font-bold ${
                          matchTargetType === "pinyin"
                            ? "font-mono-code text-base"
                            : "text-sm leading-tight"
                        } ${
                          isDone
                            ? "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650] opacity-55"
                            : isWrong
                              ? "btn-3d-red"
                              : isPicked
                                ? "btn-3d-indigo"
                                : "btn-3d-white text-[#181A1F]"
                        }`}
                      >
                        {matchTargetType === "pinyin" ? card.pinyin : card.vietnamese}
                      </button>
                    );
                  })}
                </div>
              </div>

              {matchComplete && (
                <button
                  type="button"
                  onClick={() => {
                    setMatchRound(buildMatchRound(activePool, getCardStatus));
                    setMatchedIds([]);
                    setPickedLeftId(null);
                    setPickedRightId(null);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F8B6D] px-4 py-3 text-sm font-extrabold text-white shadow-sm"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Xuất sắc! Chơi ván ghép tiếp theo →
                </button>
              )}
            </div>
          )}

          {/* GAME 2: NHÌN NGHĨA BẮN HÁN (DUOLINGO 3D RAPID HANZI RECALL) */}
          {activeGame === "meaning" && quizRound.target && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-5 rounded-3xl p-5 text-center sm:p-8">
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-[#4F46E5]/15 bg-gradient-to-b from-[#EEF2FF]/70 to-white p-6">
                <div className="flex items-center justify-center gap-2">
                  <span className="rounded-full bg-[#4F46E5] px-3 py-1 text-xs font-extrabold text-white">
                    HSK {quizRound.target.hsk}
                  </span>
                  <span className="rounded-full bg-[#FDF3E3] px-3 py-1 text-xs font-extrabold text-[#9A5511]">
                    {quizRound.target.hanViet}
                  </span>
                </div>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#5A616E]">
                  Chọn chữ Hán đúng với nghĩa:
                </p>
                <p className="vi-text mt-1.5 text-3xl font-extrabold leading-snug text-[#181A1F] sm:text-4xl">
                  {quizRound.target.vietnamese}
                </p>
                <p className="mt-2 min-h-[1.5rem] font-mono-code text-base font-bold text-[#1E3A5F]">
                  {pickedQuizId !== null ? quizRound.target.pinyin : ""}
                </p>
              </div>

              <div key={quizRound.target.id} className="grid grid-cols-2 gap-3">
                {quizRound.options.map((opt) => {
                  const isPicked = pickedQuizId === opt.id;
                  const isRight = opt.id === quizRound.target.id;
                  let cls = "btn-3d btn-3d-white text-[#181A1F]";
                  if (pickedQuizId !== null) {
                    if (isRight) cls = "btn-3d btn-3d-green";
                    else if (isPicked) cls = "btn-3d btn-3d-red";
                    else cls = "border-2 border-black/8 bg-white opacity-45";
                  }
                  return (
                    <button
                      key={`${quizRound.target.id}-${opt.id}`}
                      type="button"
                      disabled={pickedQuizId !== null}
                      data-choice
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handlePickQuizOption(opt);
                      }}
                      lang="zh-Hans"
                      className={`flex min-h-[104px] flex-col items-center justify-center rounded-2xl p-3 font-hanzi text-4xl font-extrabold sm:text-5xl ${cls}`}
                    >
                      {opt.hanzi}
                      {showPinyin && <span className="font-mono-code mt-1 text-base font-semibold leading-none opacity-80">{opt.pinyin}</span>}
                    </button>
                  );
                })}
              </div>

              {pickedQuizId !== null && pickedQuizId !== quizRound.target.id && (
                <button
                  type="button"
                  onClick={advanceQuiz}
                  data-next
                  className="btn-3d btn-3d-indigo inline-flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl px-5 py-2.5 text-sm font-extrabold"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Đáp án: {quizRound.target.hanzi} · Câu tiếp →
                </button>
              )}
            </div>
          )}

          {/* GAME 3: LISTENING BLITZ (AUTO-PLAY AUDIO) */}
          {activeGame === "listen" && quizRound.target && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-5 rounded-3xl p-5 text-center sm:p-8">
              <div className="flex items-center justify-center gap-2">
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                  HSK {quizRound.target.hsk}
                </span>
                <span className="text-xs font-bold text-[#5A616E]">
                  {getCardStatus(quizRound.target.id) === "wrong"
                    ? "🔁 Từ cần ôn lại"
                    : getCardStatus(quizRound.target.id) === "mastered"
                      ? "✓ Đã nhớ"
                      : "✨ Từ mới"}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-[#FAF8F4] py-8 px-4">
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
                  className="inline-flex min-h-[60px] items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-8 py-3.5 text-lg font-extrabold text-white shadow-md active:scale-95"
                >
                  <Volume2 className="h-6 w-6" aria-hidden="true" />
                  Nghe lại
                </button>
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.7)}
                  className="inline-flex min-h-[42px] items-center rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-extrabold text-[#181A1F]"
                >
                  Nghe chậm 0.7x
                </button>
              </div>

              <div key={quizRound.target.id} className="grid grid-cols-2 gap-3">
                {quizRound.options.map((opt) => {
                  const isPicked = pickedQuizId === opt.id;
                  const isRight = opt.id === quizRound.target.id;
                  let cls = "btn-3d btn-3d-white text-[#181A1F]";
                  if (pickedQuizId !== null) {
                    if (isRight) cls = "btn-3d btn-3d-green";
                    else if (isPicked) cls = "btn-3d btn-3d-red";
                    else cls = "border-2 border-black/8 bg-white opacity-50";
                  }
                  return (
                    <button
                      key={`${quizRound.target.id}-${opt.id}`}
                      type="button"
                      disabled={pickedQuizId !== null}
                      data-choice
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handlePickQuizOption(opt);
                      }}
                      className={`flex min-h-[108px] flex-col items-center justify-center rounded-2xl p-3 ${cls}`}
                    >
                      <span lang="zh-Hans" className="font-hanzi text-4xl font-extrabold">
                        {opt.hanzi}
                      </span>
                      <span className="mt-1 min-h-[1rem] font-mono-code text-xs font-bold opacity-85">
                        {showPinyin || pickedQuizId !== null ? opt.pinyin : ""}
                      </span>
                      <span className="vi-text mt-0.5 line-clamp-1 min-h-[1rem] text-xs opacity-80">
                        {pickedQuizId !== null ? opt.vietnamese : ""}
                      </span>
                    </button>
                  );
                })}
              </div>

              {pickedQuizId !== null && pickedQuizId !== quizRound.target.id && (
                <button
                  type="button"
                  onClick={advanceQuiz}
                  data-next
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Đã lưu vào Cần ôn · Câu tiếp →
                </button>
              )}
            </div>
          )}

          {/* GAME 4: PINYIN & TONE SPRINT */}
          {activeGame === "tone" && quizRound.target && (
            <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-5 rounded-3xl p-5 text-center sm:p-8">
              <div className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-[#FAF8F4] p-6">
                <div className="flex items-center justify-center gap-2">
                  <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#4338CA]">
                    HSK {quizRound.target.hsk}
                  </span>
                  <span className="text-xs font-bold text-[#5A616E]">
                    {getCardStatus(quizRound.target.id) === "wrong"
                      ? "🔁 Từ cần ôn lại"
                      : getCardStatus(quizRound.target.id) === "mastered"
                        ? "✓ Đã nhớ"
                        : "✨ Từ mới"}
                  </span>
                </div>
                <p lang="zh-Hans" className="mt-3 font-hanzi text-7xl font-extrabold text-[#181A1F]">
                  {quizRound.target.hanzi}
                </p>
                <p className="mt-2 text-lg font-extrabold text-[#0F8B6D]">
                  {quizRound.target.vietnamese}
                </p>
                <button
                  type="button"
                  onClick={() => void speakChinese(quizRound.target.hanzi, 0.9)}
                  className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
                >
                  <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Nghe lại
                </button>
              </div>

              <div key={quizRound.target.id} className="grid grid-cols-2 gap-3">
                {quizRound.options.map((opt) => {
                  const isPicked = pickedQuizId === opt.id;
                  const isRight = opt.id === quizRound.target.id;
                  let cls = "btn-3d btn-3d-white text-[#181A1F]";
                  if (pickedQuizId !== null) {
                    if (isRight) cls = "btn-3d btn-3d-green";
                    else if (isPicked) cls = "btn-3d btn-3d-red";
                    else cls = "border-2 border-black/8 bg-white opacity-50";
                  }
                  return (
                    <button
                      key={`${quizRound.target.id}-${opt.id}`}
                      type="button"
                      disabled={pickedQuizId !== null}
                      data-choice
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handlePickQuizOption(opt);
                      }}
                      className={`flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl px-3 py-3 font-mono-code text-xl font-extrabold ${cls}`}
                    >
                      {opt.pinyin}
                      <span className="flex items-end gap-1.5" aria-hidden="true">
                        {tonesFromPinyin(opt.pinyin)
                          .slice(0, 4)
                          .map((t, i) => (
                            <ToneContour
                              key={i}
                              tone={asToneNum(t)}
                              size={36}
                              color={pickedQuizId === null ? TONE_COLOR[asToneNum(t)] : undefined}
                            />
                          ))}
                      </span>
                    </button>
                  );
                })}
              </div>

              {pickedQuizId !== null && pickedQuizId !== quizRound.target.id && (
                <button
                  type="button"
                  onClick={advanceQuiz}
                  data-next
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
                >
                  <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Đã lưu vào Cần ôn · Câu tiếp →
                </button>
              )}
            </div>
          )}
        </div>
        </div>
      )}

      {showFallingPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chọn chế độ Rơi Chữ"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFallingPicker(false);
          }}
        >
          <div className="w-full max-w-lg rounded-t-3xl bg-[#FAF8F4] p-4 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#181A1F]">Rơi Chữ: chọn chế độ</h2>
              <button
                type="button"
                onClick={() => setShowFallingPicker(false)}
                aria-label="Đóng"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5A616E] ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {FALLING_GAMES.map((id) => {
                const g = GAME_CATALOG.find((x) => x.id === id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setShowFallingPicker(false);
                      openGame(id);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 text-left active:scale-[0.99]"
                  >
                    <span className={`relative block h-14 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${g.gradient}`}>
                      <GameArt id={id} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-extrabold text-[#181A1F]">{g.title}</span>
                      <span className="block text-xs text-[#5A616E]">{g.subtitle}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-extrabold text-[#0B6650]">
                      {(gameStats?.[id]?.highScore ?? 0) > 0
                        ? `Kỷ lục: ${gameStats?.[id]?.highScore}`
                        : "Chưa chơi"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME DECK PICKER SHEET (Switch HSK Level or Thematic Vocab Pack without leaving the game!) */}
      {showDeckPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chọn trình độ HSK hoặc chủ đề từ vựng cho trò chơi"
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDeckPicker(false);
          }}
        >
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[#FAF8F4] p-4 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-[#181A1F]">
                  Chọn bộ từ cho trò chơi
                </h2>
                <p className="text-xs text-[#5A616E]">
                  Đổi ngay sang trình độ HSK hoặc 5 chủ đề thực chiến (đồng bộ SRS)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeckPicker(false)}
                aria-label="Đóng bảng chọn bộ từ"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#5A616E] ring-1 ring-black/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Section 1: HSK Levels & SRS Smart Pools */}
              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
                  Trình độ HSK &amp; Ôn tập thông minh
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    [
                      ...(hasLesson
                        ? [
                            {
                              id: "lesson" as const,
                              title: "📍 Bài đang học",
                              sub: `${lessonTitle ?? "Lộ trình"} · ${lessonCards?.length ?? 0} từ`,
                            },
                          ]
                        : []),
                      { id: 0 as const, title: "Tất cả HSK", sub: `${cards.length} từ` },
                      {
                        id: 1 as const,
                        title: "HSK 1",
                        sub: `${cards.filter((c) => c.hsk === 1).length} từ sơ cấp`,
                      },
                      {
                        id: 2 as const,
                        title: "HSK 2",
                        sub: `${cards.filter((c) => c.hsk === 2).length} từ giao tiếp`,
                      },
                      {
                        id: 3 as const,
                        title: "HSK 3",
                        sub: `${cards.filter((c) => c.hsk === 3).length} từ trung cấp`,
                      },
                      {
                        id: 4 as const,
                        title: "HSK 4",
                        sub: `${cards.filter((c) => c.hsk === 4).length} từ nâng cao`,
                      },
                      { id: "new" as const, title: "✨ Chưa học", sub: `${syncCounts.fresh} từ mới` },
                      ...(syncCounts.review > 0
                        ? [
                            {
                              id: "review" as const,
                              title: "↺ Cần ôn lại",
                              sub: `${syncCounts.review} từ sai`,
                            },
                          ]
                        : []),
                    ]
                  ).map((item) => {
                    const active = !customPool && poolFilter === item.id;
                    return (
                      <button
                        key={String(item.id)}
                        type="button"
                        onClick={() => handleChangeFilter(item.id)}
                        className={`rounded-2xl border p-3 text-left transition active:scale-[0.98] ${
                          active
                            ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-xs"
                            : "border-black/10 bg-white text-[#181A1F] hover:border-[#4F46E5]/50"
                        }`}
                      >
                        <p className="text-sm font-extrabold">{item.title}</p>
                        <p
                          className={`mt-0.5 text-[11px] font-semibold ${
                            active ? "text-white/85" : "text-[#5A616E]"
                          }`}
                        >
                          {item.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: 30 Real-life Thematic Packs with Instant Search */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
                    Học theo {THEMATIC_VOCAB_PACKS.length} Chủ đề ({allThematicCards.length} từ)
                  </p>
                </div>
                <div className="mb-2.5 flex items-center gap-2 rounded-2xl border border-black/12 bg-white px-3 py-2">
                  <Search className="h-4 w-4 text-[#5A616E]" aria-hidden="true" />
                  <input
                    type="search"
                    value={deckSearch}
                    onChange={(e) => setDeckSearch(e.target.value)}
                    placeholder="Tìm nhanh chủ đề (VD: gia đình, du lịch, sức khỏe...)"
                    className="w-full bg-transparent text-xs font-semibold text-[#181A1F] outline-none placeholder:text-[#5A616E]"
                  />
                </div>
                <div className="space-y-2">
                  {!deckSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => handleChangeFilter("thematic:all")}
                      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                        poolFilter === "thematic:all"
                          ? "border-[#0F8B6D] bg-[#0F8B6D] text-white shadow-xs"
                          : "border-[#0F8B6D]/25 bg-[#E6F5F0]/60 text-[#0B6650]"
                      }`}
                    >
                      <span className="text-sm font-extrabold">
                        🌐 Tất cả {THEMATIC_VOCAB_PACKS.length} chủ đề thực chiến
                      </span>
                      <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-xs font-bold">
                        {allThematicCards.length} từ
                      </span>
                    </button>
                  )}

                  {THEMATIC_VOCAB_PACKS.filter((pack) => {
                    const q = deckSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      pack.title.toLowerCase().includes(q) ||
                      pack.subtitle.toLowerCase().includes(q)
                    );
                  }).map((pack) => {
                    const filterId: PoolFilter = `thematic:${pack.id}`;
                    const active = poolFilter === filterId;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => handleChangeFilter(filterId)}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                          active
                            ? "border-[#0F8B6D] bg-[#0F8B6D] text-white shadow-xs"
                            : "border-black/10 bg-white text-[#181A1F] hover:border-[#0F8B6D]/50"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="text-2xl" aria-hidden="true">
                            {pack.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold">{pack.title}</p>
                            <p
                              className={`truncate text-xs ${
                                active ? "text-white/85" : "text-[#5A616E]"
                              }`}
                            >
                              {pack.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[#EEF2FF] text-[#4338CA]"
                          }`}
                        >
                          {pack.cards.length} từ
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Duolingo-style Round Summary Modal */}
      <GameRoundSummaryModal
        open={showSummary}
        title={playlist && playlist.idx + 1 >= playlist.games.length ? "Xong chuỗi học!" : "Hết ván!"}
        subtitle={
          playlist
            ? `Chuỗi học ${playlist.idx + 1}/${playlist.games.length} · Bộ từ: ${poolLabel}`
            : `Bộ từ: ${poolLabel}`
        }
        reward={<SpinReward key={`spin-${gameSession}-${showSummary}`} answered={sessionCorrect + sessionWrong} onEarnXp={onEarnXp} />}
        onNext={playlist && playlist.idx + 1 < playlist.games.length ? nextInPlaylist : undefined}
        nextLabel={
          playlist && playlist.idx + 1 < playlist.games.length
            ? `Game ${playlist.idx + 2}/${playlist.games.length}: ${GAME_CATALOG.find((g) => g.id === playlist.games[playlist.idx + 1])?.title ?? ""}`
            : undefined
        }
        missed={missedCards}
        onSpeak={(hanzi) => void speakChinese(hanzi, 0.85)}
        onPracticeMissed={missedCards.length > 0 ? handlePracticeMissed : undefined}
        score={score}
        bestScore={Math.max(activeGameBest, score)}
        combo={combo}
        accuracyPct={sessionAccuracy}
        learnedCount={learnedIds.length}
        reviewedCount={reviewedIds.filter((id) => !learnedIds.includes(id)).length}
        onPlayAgain={handlePlayAgain}
        onChangeDeck={() => {
          setShowSummary(false);
          resetSessionCounters();
          setGameSession((v) => v + 1);
          setShowDeckPicker(true);
        }}
        onClose={() => {
          setShowSummary(false);
          resetSessionCounters();
          setGameSession((v) => v + 1);
          if (activeGame && QUIZ_GAMES.includes(activeGame)) {
            setQuizRound(buildQuizRound(activePool, allAvailableCards, getCardStatus, activeGame, undefined, isEasyGame(activeGame)));
            setPickedQuizId(null);
          }
        }}
      />
    </div>
  );
}

export default VocabGameStudio;
