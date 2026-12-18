import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import type { VocabCard } from "../../shared/types";
import type { GameCardStatus, GameDeckCard } from "../lib/gameDeck";
import { buildGameSessionDeck, sessionStatusLabel } from "../lib/gameDeck";
import { speakChinese } from "../lib/speechEngine";
import { pickDistractors } from "../lib/distractors";
import { PinyinHint } from "./LearnerControls";
import { spareLifeFor } from "../lib/practiceMix";

const INITIAL_LIMIT_MS = 8000;
const MIN_LIMIT_MS = 2000;
const LIMIT_STEP_MS = 500;
const START_LIVES = 3;
const SESSION_DECK_SIZE = 90;

export interface SpeedLadderGameProps {
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => GameCardStatus;
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  bestScore?: number;
  startLives?: number;
  onReplay?: () => void;
}

interface SpeedRound {
  card: GameDeckCard;
  options: VocabCard[];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeOptions(target: GameDeckCard, allCards: VocabCard[]): VocabCard[] {
  const distractors = pickDistractors(target, allCards, 3);
  return shuffle([target, ...distractors]);
}

export function SpeedLadderGame({
  pool,
  allCards,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  bestScore = 0,
  startLives = START_LIVES,
  onReplay,
}: SpeedLadderGameProps) {
  const initialLives = Math.max(1, startLives);
  const deckRef = useRef<GameDeckCard[] | null>(null);
  if (deckRef.current === null) {
    deckRef.current = buildGameSessionDeck(pool, getCardStatus, SESSION_DECK_SIZE);
  }
  const deckIndexRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const transitionRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const startedRef = useRef(false);

  const [round, setRound] = useState<SpeedRound | null>(null);
  const [roundSerial, setRoundSerial] = useState(0);
  const [status, setStatus] = useState<"playing" | "feedback" | "over">("playing");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | "timeout" | null>(null);
  const [lives, setLives] = useState(initialLives);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [timeLimitMs, setTimeLimitMs] = useState(INITIAL_LIMIT_MS);
  const [msLeft, setMsLeft] = useState(INITIAL_LIMIT_MS);
  const [overReason, setOverReason] = useState<"lives" | "done" | null>(null);

  const speedLevel = Math.max(
    1,
    1 + Math.round((INITIAL_LIMIT_MS - timeLimitMs) / LIMIT_STEP_MS)
  );

  const scheduleTransition = (fn: () => void, delayMs: number) => {
    if (transitionRef.current !== null) {
      window.clearTimeout(transitionRef.current);
    }
    transitionRef.current = window.setTimeout(() => {
      transitionRef.current = null;
      if (mountedRef.current) fn();
    }, delayMs);
  };

  const nextRound = (limit: number) => {
    const deck = deckRef.current ?? [];
    if (deckIndexRef.current >= deck.length) {
      setStatus("over");
      setOverReason("done");
      return;
    }
    const card = deck[deckIndexRef.current];
    deckIndexRef.current += 1;
    setRound({ card, options: makeOptions(card, allCards) });
    setFeedback(null);
    setStatus("playing");
    setMsLeft(limit);
    setRoundSerial((value) => value + 1);
  };

  const handleMiss = (kind: "wrong" | "timeout") => {
    if (status !== "playing" || !round) return;
    // Lần sai đầu với từ mới của lượt thì chưa trừ mạng (từ vừa được giới thiệu).
    const nextLives = spareLifeFor(round.card.id) ? lives : Math.max(0, lives - 1);
    setLives(nextLives);
    setStreak(0);
    setFeedback(kind);
    setStatus("feedback");
    onWrong(round.card);

    if (nextLives <= 0) {
      scheduleTransition(() => {
        setStatus("over");
        setOverReason("lives");
      }, 700);
    } else {
      scheduleTransition(() => nextRound(timeLimitMs), 700);
    }
  };

  const handleAnswer = (option: VocabCard) => {
    if (status !== "playing" || !round) return;
    if (option.id !== round.card.id) {
      handleMiss("wrong");
      return;
    }

    const nextStreak = streak + 1;
    const nextCorrect = correctCount + 1;
    const nextLimit =
      nextCorrect % 3 === 0
        ? Math.max(MIN_LIMIT_MS, timeLimitMs - LIMIT_STEP_MS)
        : timeLimitMs;
    const points = 10 + Math.min(streak, 10) * 2;

    setScore((value) => value + points);
    setStreak(nextStreak);
    setBestStreak((value) => Math.max(value, nextStreak));
    setCorrectCount(nextCorrect);
    if (round.card.sessionStatus === "new") {
      setNewCount((value) => value + 1);
    } else {
      setReviewCount((value) => value + 1);
    }
    setTimeLimitMs(nextLimit);
    setFeedback("correct");
    setStatus("feedback");
    onCorrect(round.card, 6, `Tốc độ · ${round.card.hanzi} · +${points}`);
    scheduleTransition(() => nextRound(nextLimit), 280);
  };

  const internalRestart = () => {
    deckRef.current = buildGameSessionDeck(pool, getCardStatus, SESSION_DECK_SIZE);
    deckIndexRef.current = 0;
    setLives(initialLives);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setNewCount(0);
    setReviewCount(0);
    setTimeLimitMs(INITIAL_LIMIT_MS);
    setMsLeft(INITIAL_LIMIT_MS);
    setOverReason(null);
    setFeedback(null);
    setRound(null);
    setStatus("playing");
    nextRound(INITIAL_LIMIT_MS);
  };

  useEffect(() => {
    mountedRef.current = true;
    if (!startedRef.current) {
      startedRef.current = true;
      nextRound(INITIAL_LIMIT_MS);
    }
    return () => {
      mountedRef.current = false;
      if (transitionRef.current !== null) window.clearTimeout(transitionRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
    // The deck is intentionally created once when this game mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 60 FPS countdown with transform-friendly progress, cleanup on unmount/feedback.
  useEffect(() => {
    if (status !== "playing" || !round) return;
    const start = performance.now();
    const duration = timeLimitMs;

    const tick = (now: number) => {
      const left = Math.max(0, duration - (now - start));
      setMsLeft(left);
      if (left <= 0) {
        rafRef.current = null;
        handleMiss("timeout");
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
    // roundSerial starts a new countdown; status pauses it during feedback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundSerial, status]);

  useEffect(() => {
    if (!autoAudio || !round || status !== "playing") return;
    void speakChinese(round.card.hanzi, 0.95);
  }, [autoAudio, round, status]);

  const handleReplay = () => {
    if (onReplay) {
      onReplay();
    } else {
      internalRestart();
    }
  };

  if (status === "over") {
    const done = overReason === "done";
    return (
      <div className="studio-card flex min-h-[68dvh] flex-col items-center justify-center gap-4 rounded-3xl p-5 text-center sm:p-8">
        <span className="text-6xl" aria-hidden="true">
          {done ? "🏁" : "💥"}
        </span>
        <h3 className="text-2xl font-extrabold text-[#181A1F]">
          {done ? "Đã học hết bộ từ" : `Hết ${initialLives} mạng`}
        </h3>
        <p className="max-w-sm text-sm font-semibold text-[#5A616E]">
          {done
            ? "Bạn đã đi qua toàn bộ từ trong phiên này. Đổi bộ từ để học tiếp nhé!"
            : "Từ vừa sai đã được đưa vào lịch ôn chung của tất cả game. Thử lại để phá kỷ lục!"}
        </p>
        <div className="grid w-full max-w-md grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#EEF2FF] p-3">
            <p className="font-mono-code text-2xl font-extrabold text-[#3730A3]">{score}</p>
            <p className="text-[10px] font-bold text-[#3730A3]/80">Điểm ván</p>
          </div>
          <div className="rounded-2xl bg-[#E6F5F0] p-3">
            <p className="font-mono-code text-2xl font-extrabold text-[#0B6650]">
              {correctCount}
            </p>
            <p className="text-[10px] font-bold text-[#0B6650]/80">Từ đúng</p>
          </div>
          <div className="rounded-2xl bg-[#FDF3E3] p-3">
            <p className="font-mono-code text-2xl font-extrabold text-[#9A5511]">
              {newCount} · {reviewCount}
            </p>
            <p className="text-[10px] font-bold text-[#9A5511]/80">Từ mới · Ôn lại</p>
          </div>
          <div className="rounded-2xl bg-[#FDECEB] p-3">
            <p className="font-mono-code text-2xl font-extrabold text-[#A12317]">
              x{bestStreak}
            </p>
            <p className="text-[10px] font-bold text-[#A12317]/80">Chuỗi dài nhất</p>
          </div>
        </div>
        <p className="text-xs font-bold text-[#5A616E]">
          Kỷ lục hiện tại: <span className="text-[#0B6650]">{Math.max(bestScore, score)}</span>
        </p>
        <button
          type="button"
          onClick={handleReplay}
          className="btn-3d btn-3d-green inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
          Chơi lại
        </button>
      </div>
    );
  }

  if (!round) {
    return (
      <div className="studio-card flex min-h-[68dvh] items-center justify-center rounded-3xl p-6 text-center text-sm font-bold text-[#5A616E]">
        Đang chia bộ từ...
      </div>
    );
  }

  const pct = timeLimitMs > 0 ? Math.max(0, Math.min(1, msLeft / timeLimitMs)) : 0;

  return (
    <div className="studio-card flex min-h-[68dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#181A1F] px-3 py-2.5 text-white">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: initialLives }).map((_, index) => (
              <Heart
                key={index}
                className={`h-5 w-5 ${index < lives ? "fill-[#F87171] text-[#F87171]" : "text-white/25"}`}
                aria-hidden="true"
              />
            ))}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-extrabold">
            <span className="inline-flex items-center gap-1 text-[#FDE68A]">
              <Timer className="h-4 w-4" aria-hidden="true" />
              {(msLeft / 1000).toFixed(1)}s
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
              Cấp {speedLevel}
            </span>
          </div>
        </div>

        <div
          className="h-2 w-full overflow-hidden rounded-full bg-black/8"
          aria-label={`Thời gian còn ${(msLeft / 1000).toFixed(1)} giây`}
        >
          <div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#0F8B6D] via-[#F59E0B] to-[#D93829]"
            style={{ transform: `scaleX(${pct})` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
          <span
            className={`rounded-full px-2.5 py-1 ${
              round.card.sessionStatus === "new"
                ? "bg-[#EEF2FF] text-[#4338CA]"
                : "bg-[#FDECEB] text-[#A12317]"
            }`}
          >
            {sessionStatusLabel(round.card.sessionStatus)}
          </span>
          <span className="inline-flex items-center gap-1 text-[#5A616E]">
            <Flame className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
            Chuỗi x{streak} · Đúng {correctCount}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-2 text-center">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#5A616E]">
          <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
          HSK {round.card.hsk} · {round.card.topic}
        </div>
        <p lang="zh-Hans" className="font-hanzi text-6xl font-black leading-tight text-[#181A1F] sm:text-7xl">
          {round.card.hanzi}
        </p>
        <PinyinHint text={round.card.pinyin} className="!text-lg !font-bold !opacity-100 text-[#4F46E5]" />
        <p className="text-xs font-semibold text-[#5A616E]">Chọn nghĩa tiếng Việt đúng</p>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold ${
              feedback === "correct"
                ? "bg-[#E6F5F0] text-[#0B6650]"
                : "bg-[#FDECEB] text-[#A12317]"
            }`}
          >
            {feedback === "correct" ? (
              <>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Chính xác!
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" aria-hidden="true" />
                {feedback === "timeout" ? "Hết giờ! " : "Sai! "}Đáp án: {round.card.vietnamese}
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {round.options.map((option) => {
          const isCorrect = option.id === round.card.id;
          const showCorrect = feedback !== null && isCorrect;
          return (
            <button
              key={option.id}
              type="button"
              disabled={status !== "playing"}
              onClick={() => handleAnswer(option)}
              className={`btn-3d flex min-h-[70px] items-center justify-center rounded-2xl border-2 px-3 py-3 text-center text-base font-extrabold leading-snug ${
                showCorrect
                  ? "btn-3d-green"
                  : feedback !== null
                    ? "border-black/8 bg-white opacity-55"
                    : "btn-3d-white text-[#181A1F]"
              }`}
            >
              {option.vietnamese}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] font-bold text-[#5A616E]">
        <span>Ở mỗi 3 câu đúng, thời gian giảm 0,5 giây (tối thiểu 2 giây).</span>
        <span className="inline-flex items-center gap-1">
          <Trophy className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
          Kỷ lục {Math.max(bestScore, score)}
        </span>
      </div>
    </div>
  );
}

export default SpeedLadderGame;
