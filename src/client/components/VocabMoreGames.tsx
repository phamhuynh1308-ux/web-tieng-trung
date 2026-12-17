import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Flame,
  Heart,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { pickDistractors } from "../lib/distractors";
import { PinyinHint } from "./LearnerControls";

export type MoreGameMode = "bubbles" | "scramble" | "blitz";

export interface VocabMoreGamesProps {
  mode: MoreGameMode;
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  /** Có "Trái tim dự phòng" từ cửa hàng. */
  bonusLife?: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickSmartCard(
  pool: VocabCard[],
  allCards: VocabCard[],
  getCardStatus: (id: string) => "wrong" | "mastered" | "new",
  excludeId?: string
): VocabCard {
  const source = pool.length > 0 ? pool : allCards;
  const candidates = source.filter((c) => c.id !== excludeId);
  const usable = candidates.length > 0 ? candidates : source;
  const wrong = usable.filter((c) => getCardStatus(c.id) === "wrong");
  if (wrong.length > 0 && Math.random() < 0.45) {
    return wrong[Math.floor(Math.random() * wrong.length)];
  }
  const fresh = usable.filter((c) => getCardStatus(c.id) === "new");
  if (fresh.length > 0 && Math.random() < 0.7) {
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  return usable[Math.floor(Math.random() * usable.length)];
}

function statusPill(status: "wrong" | "mastered" | "new") {
  if (status === "wrong") {
    return { text: "🔁 Cần ôn lại", cls: "bg-[#FDECEB] text-[#A12317]" };
  }
  if (status === "mastered") {
    return { text: "✓ Đã nhớ", cls: "bg-[#E6F5F0] text-[#0B6650]" };
  }
  return { text: "✨ Từ mới", cls: "bg-[#EEF2FF] text-[#4338CA]" };
}

const FLOATING_COLORS = [
  "from-[#06B6D4] to-[#0284C7]",
  "from-[#8B5CF6] to-[#6366F1]",
  "from-[#EC4899] to-[#E11D48]",
  "from-[#10B981] to-[#0D9488]",
];

interface FloatingBubble {
  card: VocabCard;
  lanePct: number;
  startY: number;
  speedPxPerSec: number;
  phase: number;
  colorCls: string;
}

interface BubbleWave {
  target: VocabCard;
  bubbles: FloatingBubble[];
}

interface ScrambleRound {
  card: VocabCard;
  chars: string[];
  bank: { id: string; char: string }[];
}

interface BlitzRound {
  target: VocabCard;
  options: VocabCard[];
}

const ARENA_HEIGHT = 440;

export function VocabMoreGames({
  mode,
  pool,
  allCards,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  bonusLife,
}: VocabMoreGamesProps) {
  const maxHearts = bonusLife ? 4 : 3;
  const buildBubbleWave = (excludeId?: string): BubbleWave => {
    const target = pickSmartCard(pool, allCards, getCardStatus, excludeId);
    const distractors = pickDistractors(target, allCards, 3);
    const four = shuffle([target, ...distractors]);
    const lanes = [5, 28, 51, 74];
    const colors = shuffle(FLOATING_COLORS);
    return {
      target,
      bubbles: four.map((card, i) => ({
        card,
        lanePct: lanes[i],
        startY: ARENA_HEIGHT - 64 + i * 16,
        speedPxPerSec: 26 + (i % 2) * 5,
        phase: i * 1.4,
        colorCls: colors[i],
      })),
    };
  };

  const buildScrambleRound = (excludeId?: string): ScrambleRound => {
    const multiPool = pool.filter(
      (c) => c.id !== excludeId && Array.from(c.hanzi).length >= 2 && Array.from(c.hanzi).length <= 4
    );
    const fallbackMulti = allCards.filter(
      (c) => c.id !== excludeId && Array.from(c.hanzi).length >= 2 && Array.from(c.hanzi).length <= 4
    );
    const card =
      multiPool.length > 0
        ? pickSmartCard(multiPool, fallbackMulti, getCardStatus, excludeId)
        : fallbackMulti[Math.floor(Math.random() * fallbackMulti.length)] ?? allCards[0];
    const chars = Array.from(card.hanzi);
    const distractorChars: string[] = [];
    const shuffledOthers = shuffle(allCards.filter((c) => c.id !== card.id));
    for (const oc of shuffledOthers) {
      for (const ch of Array.from(oc.hanzi)) {
        if (!chars.includes(ch) && !distractorChars.includes(ch)) {
          distractorChars.push(ch);
          break;
        }
      }
      if (distractorChars.length >= 2) break;
    }
    const bank = shuffle(
      [...chars, ...distractorChars].map((char, idx) => ({ id: `${idx}-${char}`, char }))
    );
    return { card, chars, bank };
  };

  const buildBlitzRound = (excludeId?: string): BlitzRound => {
    const target = pickSmartCard(pool, allCards, getCardStatus, excludeId);
    const distractors = pickDistractors(target, allCards, 3);
    return { target, options: shuffle([target, ...distractors]) };
  };

  // --- Game 8: 60 FPS Floating Bubble Pop ---
  const [wave, setWave] = useState<BubbleWave>(() => buildBubbleWave());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bubbleHearts, setBubbleHearts] = useState(maxHearts);
  const [bubblePopped, setBubblePopped] = useState(0);
  const [bubbleFlash, setBubbleFlash] = useState<"hit" | "miss" | null>(null);
  const [bubbleOver, setBubbleOver] = useState(false);

  // --- Game 9: Character Scramble Builder ---
  const [scramble, setScramble] = useState<ScrambleRound>(() => buildScrambleRound());
  const [pickedBankIds, setPickedBankIds] = useState<string[]>([]);
  const [scrambleStatus, setScrambleStatus] = useState<"idle" | "correct" | "wrong">("idle");

  // --- Game 10: 45s Speed Rush (60 FPS rAF timer) ---
  const [blitz, setBlitz] = useState<BlitzRound>(() => buildBlitzRound());
  const [blitzMsLeft, setBlitzMsLeft] = useState(45000);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<"hit" | "miss" | null>(null);
  const [blitzOver, setBlitzOver] = useState(false);
  const [blitzBest, setBlitzBest] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("hanngu_blitz_best") || "0") || 0;
    } catch {
      return 0;
    }
  });

  const rafRef = useRef<number | null>(null);

  // Reset on mode or pool switch
  useEffect(() => {
    if (mode === "bubbles") {
      setWave(buildBubbleWave());
      setElapsedSec(0);
      setBubbleHearts(maxHearts);
      setBubblePopped(0);
      setBubbleFlash(null);
      setBubbleOver(false);
    } else if (mode === "scramble") {
      setScramble(buildScrambleRound());
      setPickedBankIds([]);
      setScrambleStatus("idle");
    } else if (mode === "blitz") {
      setBlitz(buildBlitzRound());
      setBlitzMsLeft(45000);
      setBlitzScore(0);
      setBlitzStreak(0);
      setBlitzFeedback(null);
      setBlitzOver(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pool.length]);

  // Auto-play audio on new question across all 3 games!
  useEffect(() => {
    if (!autoAudio) return;
    if (mode === "bubbles" && !bubbleOver && bubbleFlash === null) {
      void speakChinese(wave.target.hanzi, 0.92);
    } else if (mode === "scramble" && scrambleStatus === "idle") {
      void speakChinese(scramble.card.hanzi, 0.9);
    } else if (mode === "blitz" && !blitzOver && blitzFeedback === null) {
      void speakChinese(blitz.target.hanzi, 0.95);
    }
  }, [
    autoAudio,
    mode,
    wave.target.id,
    wave.target.hanzi,
    bubbleOver,
    bubbleFlash,
    scramble.card.id,
    scramble.card.hanzi,
    scrambleStatus,
    blitz.target.id,
    blitz.target.hanzi,
    blitzOver,
    blitzFeedback,
  ]);

  // 60 FPS requestAnimationFrame loop for Floating Bubble Pop
  useEffect(() => {
    if (mode !== "bubbles" || bubbleOver || bubbleFlash !== null) return;
    let lastTs = performance.now();
    let accSec = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      accSec += dt;
      setElapsedSec(accSec);

      // Check if target bubble escaped above top edge
      const targetB = wave.bubbles.find((b) => b.card.id === wave.target.id);
      const targetY = targetB ? targetB.startY - accSec * targetB.speedPxPerSec : 100;
      if (targetY <= -12) {
        setBubbleFlash("miss");
        onWrong(wave.target);
        setBubbleHearts((h) => {
          const next = Math.max(0, h - 1);
          if (next === 0) setBubbleOver(true);
          return next;
        });
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bubbleOver, bubbleFlash, wave.target.id]);

  // Spawn next bubble wave after flash
  useEffect(() => {
    if (mode !== "bubbles" || bubbleFlash === null || bubbleOver) return;
    const timer = window.setTimeout(() => {
      setWave(buildBubbleWave(wave.target.id));
      setElapsedSec(0);
      setBubbleFlash(null);
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bubbleFlash, bubbleOver]);

  // 60 FPS requestAnimationFrame countdown for 45s Speed Rush
  useEffect(() => {
    if (mode !== "blitz" || blitzOver) return;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dtMs = Math.min(50, now - lastTs);
      lastTs = now;
      setBlitzMsLeft((prev) => {
        const next = Math.max(0, prev - dtMs);
        if (next === 0) {
          setBlitzOver(true);
          return 0;
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [mode, blitzOver]);

  const handlePopBubble = (card: VocabCard) => {
    if (bubbleOver || bubbleFlash !== null) return;
    void speakChinese(wave.target.hanzi, 0.9);
    if (card.id === wave.target.id) {
      setBubbleFlash("hit");
      setBubblePopped((p) => p + 1);
      onCorrect(wave.target, 10, `Bắn trúng “${wave.target.hanzi}” · +10 XP!`);
    } else {
      setBubbleFlash("miss");
      onWrong(wave.target);
      setBubbleHearts((h) => {
        const next = Math.max(0, h - 1);
        if (next === 0) setBubbleOver(true);
        return next;
      });
    }
  };

  const handlePickScrambleTile = (tileId: string) => {
    if (scrambleStatus !== "idle" || pickedBankIds.includes(tileId)) return;
    const nextIds = [...pickedBankIds, tileId];
    setPickedBankIds(nextIds);
    if (nextIds.length === scramble.chars.length) {
      const built = nextIds
        .map((id) => scramble.bank.find((b) => b.id === id)?.char ?? "")
        .join("");
      const isRight = built === scramble.card.hanzi;
      setScrambleStatus(isRight ? "correct" : "wrong");
      void speakChinese(scramble.card.hanzi, 0.9);
      if (isRight) {
        onCorrect(scramble.card, 12, `Ghép chuẩn “${scramble.card.hanzi}” · +12 XP!`);
        window.setTimeout(() => {
          setScramble(buildScrambleRound(scramble.card.id));
          setPickedBankIds([]);
          setScrambleStatus("idle");
        }, 850);
      } else {
        onWrong(scramble.card);
      }
    }
  };

  const handleBlitzPick = (opt: VocabCard) => {
    if (blitzOver || blitzFeedback !== null) return;
    const isRight = opt.id === blitz.target.id;
    setBlitzFeedback(isRight ? "hit" : "miss");
    if (isRight) {
      const nextScore = blitzScore + 10 + blitzStreak * 2;
      setBlitzScore(nextScore);
      setBlitzStreak((s) => s + 1);
      if (nextScore > blitzBest) {
        setBlitzBest(nextScore);
        try {
          localStorage.setItem("hanngu_blitz_best", String(nextScore));
        } catch {
          // Ignore storage errors
        }
      }
      onCorrect(blitz.target, 6, `Tốc độ +1 · ${blitz.target.hanzi}`);
    } else {
      setBlitzStreak(0);
      onWrong(blitz.target);
    }
    window.setTimeout(() => {
      setBlitz(buildBlitzRound(blitz.target.id));
      setBlitzFeedback(null);
    }, isRight ? 320 : 650);
  };

  // ==================== GAME 8: BẮN BONG BÓNG (60 FPS FLOATING POP) ====================
  if (mode === "bubbles") {
    const pill = statusPill(getCardStatus(wave.target.id));
    return (
      <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: maxHearts }, (_, i) => i).map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 ${
                  i < bubbleHearts ? "fill-[#E11D48] text-[#E11D48]" : "text-black/15"
                }`}
                aria-hidden="true"
              />
            ))}
            <span className="ml-1 rounded-full bg-[#E6F5F0] px-2.5 py-0.5 text-xs font-extrabold text-[#0B6650]">
              Đã bắn: {bubblePopped}
            </span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pill.cls}`}>
            {pill.text}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#0D9488]/25 bg-[#E6F7F5]/75 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B6650]">
              Bắn bong bóng khớp nghĩa:
            </p>
            <p className="truncate text-base font-extrabold text-[#181A1F]">
              {wave.target.vietnamese}{" "}
              <span className="font-mono-code text-sm font-bold text-[#1E3A5F]">
                ({wave.target.pinyin})
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void speakChinese(wave.target.hanzi, 0.9)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#D93829] shadow-xs ring-1 ring-black/10"
            aria-label="Nghe lại từ mục tiêu"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className="relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-t from-[#0f172a] via-[#134e4a] to-[#1e1b4b] shadow-inner select-none"
          style={{ minHeight: `${ARENA_HEIGHT}px` }}
        >
          {bubbleOver ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-white">
              <Sparkles className="h-10 w-10 text-[#F4B942]" aria-hidden="true" />
              <p className="text-xl font-extrabold">Bắn được {bubblePopped} bong bóng!</p>
              <button
                type="button"
                onClick={() => {
                  setWave(buildBubbleWave());
                  setElapsedSec(0);
                  setBubbleHearts(maxHearts);
                  setBubblePopped(0);
                  setBubbleFlash(null);
                  setBubbleOver(false);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0F8B6D] px-6 py-2.5 text-sm font-extrabold text-white shadow-md"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Chơi lại ngay
              </button>
            </div>
          ) : (
            <>
              {/* 4 Strict Non-Overlapping Lanes for 60 FPS Rising Bubbles */}
              <div className="grid h-full grid-cols-4 gap-2 px-2">
                {wave.bubbles.map((b) => {
                  const yPx = Math.max(-16, b.startY - elapsedSec * b.speedPxPerSec);
                  const isTarget = b.card.id === wave.target.id;
                  const charLen = b.card.hanzi.length;
                  return (
                    <div key={b.card.id} className="relative h-full">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          handlePopBubble(b.card);
                        }}
                        lang="zh-Hans"
                        style={{
                          transform: `translate3d(0, ${yPx.toFixed(1)}px, 0)`,
                          willChange: "transform",
                        }}
                        className={`flex min-h-[70px] w-full items-center justify-center rounded-3xl border-2 border-b-4 border-white/35 bg-gradient-to-br px-1 py-2 text-center font-hanzi font-extrabold leading-tight text-white shadow-xl ${
                          charLen >= 4
                            ? "text-base sm:text-xl"
                            : charLen === 3
                              ? "text-lg sm:text-2xl"
                              : "text-2xl sm:text-3xl"
                        } ${
                          bubbleFlash === "hit" && isTarget
                            ? "from-[#10B981] to-[#059669] ring-2 ring-white"
                            : bubbleFlash === "miss" && isTarget
                              ? "from-[#10B981] to-[#059669] ring-2 ring-[#F4B942]"
                              : b.colorCls
                        }`}
                      >
                        {b.card.hanzi}
                      </button>
                    </div>
                  );
                })}
              </div>

              {bubbleFlash && (
                <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold text-white shadow-md ${
                      bubbleFlash === "hit" ? "bg-[#0F8B6D]" : "bg-[#D93829]"
                    }`}
                  >
                    {bubbleFlash === "hit"
                      ? `🎯 Trúng phóc: ${wave.target.hanzi} (${wave.target.pinyin})`
                      : `✗ Đáp án: ${wave.target.hanzi} (${wave.target.pinyin})`}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // ==================== GAME 9: GHÉP CHỮ HÁN (COMPOUND WORD BUILDER) ====================
  if (mode === "scramble") {
    const pill = statusPill(getCardStatus(scramble.card.id));
    return (
      <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 text-center sm:p-7">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[#4338CA]">
              HSK {scramble.card.hsk}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 ${pill.cls}`}>{pill.text}</span>
          </div>
          <button
            type="button"
            onClick={() => void speakChinese(scramble.card.hanzi, 0.85)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
          >
            <Volume2 className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
            Nghe từ
          </button>
        </div>

        <div className="rounded-2xl bg-[#FAF8F4] p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
            Ghép chữ Hán cho nghĩa:
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#0F8B6D]">
            {scramble.card.vietnamese}
          </p>
          <p className="mt-0.5 font-mono-code text-base font-bold text-[#1E3A5F]">
            {scramble.card.pinyin}
          </p>

          {/* Character Slots */}
          <div className="mt-4 flex items-center justify-center gap-2.5">
            {scramble.chars.map((_, slotIdx) => {
              const pickedId = pickedBankIds[slotIdx];
              const pickedChar = pickedId
                ? scramble.bank.find((b) => b.id === pickedId)?.char ?? ""
                : "";
              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={!pickedId || scrambleStatus !== "idle"}
                  onClick={() =>
                    setPickedBankIds((prev) => prev.filter((_, i) => i !== slotIdx))
                  }
                  lang="zh-Hans"
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 font-hanzi text-3xl font-extrabold transition ${
                    scrambleStatus === "correct"
                      ? "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]"
                      : scrambleStatus === "wrong"
                        ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                        : pickedChar
                          ? "border-[#4F46E5] bg-[#EEF2FF] text-[#181A1F]"
                          : "border-dashed border-black/20 bg-white text-black/20"
                  }`}
                >
                  {pickedChar || "?"}
                </button>
              );
            })}
          </div>
        </div>

        {/* Character Tile Bank */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {scramble.bank.map((tile) => {
            const used = pickedBankIds.includes(tile.id);
            return (
              <button
                key={tile.id}
                type="button"
                disabled={used || scrambleStatus !== "idle"}
                onClick={() => handlePickScrambleTile(tile.id)}
                lang="zh-Hans"
                className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 font-hanzi text-3xl font-extrabold transition active:scale-95 ${
                  used
                    ? "border-dashed border-black/10 bg-black/5 text-transparent"
                    : "border-black/12 bg-white text-[#181A1F] shadow-xs hover:border-[#4F46E5]"
                }`}
              >
                {tile.char}
              </button>
            );
          })}
        </div>

        {scrambleStatus === "wrong" && (
          <div className="space-y-2">
            <p className="text-sm font-extrabold text-[#A12317]">
              Đáp án chuẩn:{" "}
              <span lang="zh-Hans" className="font-hanzi text-2xl text-[#0B6650]">
                {scramble.card.hanzi}
              </span>{" "}
              ({scramble.card.pinyin})
            </p>
            <button
              type="button"
              onClick={() => {
                setScramble(buildScrambleRound(scramble.card.id));
                setPickedBankIds([]);
                setScrambleStatus("idle");
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#181A1F] px-5 py-2.5 text-sm font-bold text-white"
            >
              <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
              Đã lưu vào Cần ôn · Từ tiếp theo →
            </button>
          </div>
        )}
      </div>
    );
  }

  // ==================== GAME 10: CHẠY ĐUA 45s (60 FPS SPEED RUSH) ====================
  const secLeft = (blitzMsLeft / 1000).toFixed(1);
  const pctLeft = (blitzMsLeft / 45000) * 100;

  return (
    <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 text-center sm:p-7">
      <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E3] px-2.5 py-1 text-[#9A5511]">
            <Flame className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
            Chuỗi x{blitzStreak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[#4338CA]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            {blitzScore} (Kỷ lục: {blitzBest})
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 font-mono-code text-sm ${
            blitzMsLeft < 10000 ? "text-[#D93829]" : "text-[#181A1F]"
          }`}
        >
          <Timer className="h-4 w-4" aria-hidden="true" />
          {secLeft}s
        </span>
      </div>

      {/* Smooth 60 FPS Countdown Bar */}
      <div className="h-2.5 overflow-hidden rounded-full bg-black/8">
        <div
          className={`h-full rounded-full ${
            blitzMsLeft < 10000
              ? "bg-[#D93829]"
              : "bg-gradient-to-r from-[#4F46E5] via-[#06B6D4] to-[#10B981]"
          }`}
          style={{ width: `${pctLeft}%` }}
        />
      </div>

      {blitzOver ? (
        <div className="space-y-3 rounded-2xl bg-[#FAF8F4] p-6">
          <Trophy className="mx-auto h-12 w-12 text-[#D9821E]" aria-hidden="true" />
          <h3 className="text-xl font-extrabold text-[#181A1F]">
            Hết giờ! Bạn đạt {blitzScore} điểm
          </h3>
          <p className="text-sm text-[#5A616E]">
            Kỷ lục cá nhân: <strong className="text-[#4F46E5]">{blitzBest} điểm</strong> · Toàn bộ từ đúng/sai đã đồng bộ SRS!
          </p>
          <button
            type="button"
            onClick={() => {
              setBlitz(buildBlitzRound());
              setBlitzMsLeft(45000);
              setBlitzScore(0);
              setBlitzStreak(0);
              setBlitzFeedback(null);
              setBlitzOver(false);
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-6 py-3 text-sm font-extrabold text-white shadow-md"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Đua lượt 45s mới!
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-1 flex-col items-center justify-center rounded-3xl bg-[#FAF8F4] px-4 py-6">
            <p lang="zh-Hans" className="font-hanzi text-7xl font-extrabold leading-tight text-[#181A1F]">
              {blitz.target.hanzi}
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <PinyinHint text={blitz.target.pinyin} className="!text-xl !font-bold !opacity-100 text-[#1E3A5F]" />
              <button
                type="button"
                onClick={() => void speakChinese(blitz.target.hanzi, 0.95)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#D93829] ring-1 ring-black/10"
                aria-label={`Nghe ${blitz.target.hanzi}`}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div key={blitz.target.id} className="grid grid-cols-2 gap-3">
            {blitz.options.map((opt) => {
              const isRight = opt.id === blitz.target.id;
              let cls = "btn-3d-white text-[#181A1F]";
              if (blitzFeedback !== null) {
                if (isRight) cls = "btn-3d-green";
                else cls = "border-black/8 bg-white opacity-55";
              }
              return (
                <button
                  key={`${blitz.target.id}-${opt.id}`}
                  type="button"
                  disabled={blitzFeedback !== null}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleBlitzPick(opt);
                  }}
                  className={`btn-3d flex min-h-[78px] items-center justify-center rounded-2xl border-2 px-3 py-3 text-center text-base font-extrabold leading-snug ${cls}`}
                >
                  {blitzFeedback === "hit" && isRight && (
                    <CheckCircle2 className="mr-1.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{opt.vietnamese}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default VocabMoreGames;
