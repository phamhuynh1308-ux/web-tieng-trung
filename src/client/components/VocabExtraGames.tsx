import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Heart,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  XCircle,
  Zap,
} from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { speakAnswer } from "../lib/audioPref";
import { pickDistractors } from "../lib/distractors";
import { PinyinHint } from "./LearnerControls";
import { maskPinyin } from "../lib/pinyinPref";

export type ExtraGameMode = "truefalse" | "cloze" | "rain";

export interface VocabExtraGamesProps {
  mode: ExtraGameMode;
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
    return {
      text: "🔁 Cần ôn lại",
      cls: "bg-[#FDECEB] text-[#A12317]",
    };
  }
  if (status === "mastered") {
    return {
      text: "✓ Đã nhớ",
      cls: "bg-[#E6F5F0] text-[#0B6650]",
    };
  }
  return {
    text: "✨ Từ mới",
    cls: "bg-[#EEF2FF] text-[#4338CA]",
  };
}

interface TrueFalseState {
  card: VocabCard;
  shownMeaning: string;
  isTrueMatch: boolean;
}

interface ClozeState {
  card: VocabCard;
  maskedSentence: string;
  options: VocabCard[];
}

interface RainBubble {
  card: VocabCard;
  leftPct: number;
  offsetY: number;
  colorCls: string;
}

interface RainState {
  target: VocabCard;
  bubbles: RainBubble[];
}

const BUBBLE_COLORS = [
  "from-[#4F46E5] to-[#6366F1]",
  "from-[#0D9488] to-[#06B6D4]",
  "from-[#D97706] to-[#F59E0B]",
  "from-[#E11D48] to-[#F43F5E]",
];

export function VocabExtraGames({
  mode,
  pool,
  allCards,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  bonusLife,
}: VocabExtraGamesProps) {
  const maxHearts = bonusLife ? 4 : 3;
  const buildTrueFalse = (excludeId?: string): TrueFalseState => {
    const card = pickSmartCard(pool, allCards, getCardStatus, excludeId);
    const isTrueMatch = Math.random() < 0.5;
    if (isTrueMatch) {
      return { card, shownMeaning: card.vietnamese, isTrueMatch: true };
    }
    const fake = pickDistractors(card, allCards, 1)[0] ?? card;
    return {
      card,
      shownMeaning: fake.vietnamese,
      isTrueMatch: fake.vietnamese === card.vietnamese,
    };
  };

  const buildCloze = (excludeId?: string): ClozeState => {
    const withEx = pool.filter(
      (c) => c.id !== excludeId && c.exampleHanzi.includes(c.hanzi)
    );
    const fallbackEx = allCards.filter(
      (c) => c.id !== excludeId && c.exampleHanzi.includes(c.hanzi)
    );
    const card =
      withEx.length > 0
        ? pickSmartCard(withEx, fallbackEx, getCardStatus, excludeId)
        : fallbackEx[Math.floor(Math.random() * fallbackEx.length)] ?? allCards[0];
    const distractors = pickDistractors(card, allCards, 3);
    return {
      card,
      maskedSentence: card.exampleHanzi.replace(card.hanzi, "【 ___ 】"),
      options: shuffle([card, ...distractors]),
    };
  };

  const buildRainWave = (excludeId?: string): RainState => {
    const target = pickSmartCard(pool, allCards, getCardStatus, excludeId);
    const distractors = pickDistractors(target, allCards, 3);
    const four = shuffle([target, ...distractors]);
    const lanes = [6, 29, 52, 75];
    const offsets = shuffle([0, 7, 13, 4]);
    const colors = shuffle(BUBBLE_COLORS);
    return {
      target,
      bubbles: four.map((card, i) => ({
        card,
        leftPct: lanes[i],
        offsetY: offsets[i],
        colorCls: colors[i],
      })),
    };
  };

  // --- Game 5: True / False Speed ---
  const [tf, setTf] = useState<TrueFalseState>(() => buildTrueFalse());
  const [tfTicks, setTfTicks] = useState(80); // 8.0s
  const [tfFeedback, setTfFeedback] = useState<"correct" | "wrong" | null>(null);

  // --- Game 6: Cloze Context ---
  const [cloze, setCloze] = useState<ClozeState>(() => buildCloze());
  const [clozePickedId, setClozePickedId] = useState<string | null>(null);

  // --- Game 7: Falling Hanzi Rain ---
  const [rain, setRain] = useState<RainState>(() => buildRainWave());
  const [rainProgress, setRainProgress] = useState(0); // 0..76
  const [rainHearts, setRainHearts] = useState(maxHearts);
  const [rainCaught, setRainCaught] = useState(0);
  const [rainFlash, setRainFlash] = useState<"hit" | "miss" | null>(null);
  const [rainGameOver, setRainGameOver] = useState(false);

  // Reset active game cleanly when switching modes or filter pool
  useEffect(() => {
    if (mode === "truefalse") {
      setTf(buildTrueFalse());
      setTfTicks(80);
      setTfFeedback(null);
    } else if (mode === "cloze") {
      setCloze(buildCloze());
      setClozePickedId(null);
    } else if (mode === "rain") {
      setRain(buildRainWave());
      setRainProgress(0);
      setRainHearts(maxHearts);
      setRainCaught(0);
      setRainFlash(null);
      setRainGameOver(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pool.length]);

  // Auto-play audio on every new question when autoAudio is enabled!
  useEffect(() => {
    if (!autoAudio) return;
    if (mode === "truefalse" && tfFeedback === null) {
      void speakChinese(tf.card.hanzi, 0.92);
    } else if (mode === "cloze" && clozePickedId === null) {
      void speakChinese(cloze.card.exampleHanzi, 0.88);
    } else if (mode === "rain" && !rainGameOver && rainFlash === null) {
      void speakChinese(rain.target.hanzi, 0.92);
    }
  }, [
    autoAudio,
    mode,
    tf.card.id,
    tf.card.hanzi,
    tfFeedback,
    cloze.card.id,
    cloze.card.exampleHanzi,
    clozePickedId,
    rain.target.id,
    rain.target.hanzi,
    rainGameOver,
    rainFlash,
  ]);

  // Smooth 60 FPS requestAnimationFrame countdown for True/False
  useEffect(() => {
    if (mode !== "truefalse" || tfFeedback !== null) return;
    let lastTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dtTicks = Math.min(0.5, (now - lastTs) / 100);
      lastTs = now;
      setTfTicks((prev) => {
        const next = Math.max(0, prev - dtTicks);
        if (next === 0) {
          setTfFeedback("wrong");
          onWrong(tf.card);
          return 0;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tfFeedback, tf.card.id]);

  // Smooth 60 FPS requestAnimationFrame falling animation for Rain game
  useEffect(() => {
    if (mode !== "rain" || rainGameOver || rainFlash !== null) return;
    let lastTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dtSec = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setRainProgress((prev) => {
        const next = prev + dtSec * 14.5;
        if (next >= 74) {
          setRainFlash("miss");
          onWrong(rain.target);
          setRainHearts((h) => {
            const nextH = Math.max(0, h - 1);
            if (nextH === 0) setRainGameOver(true);
            return nextH;
          });
          return 74;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rainGameOver, rainFlash, rain.target.id]);

  // Auto-spawn next Rain wave after short flash
  useEffect(() => {
    if (mode !== "rain" || rainFlash === null || rainGameOver) return;
    const timer = window.setTimeout(() => {
      setRain(buildRainWave(rain.target.id));
      setRainProgress(0);
      setRainFlash(null);
    }, 850);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, rainFlash, rainGameOver]);

  const handleTrueFalsePick = (userSaysTrue: boolean) => {
    if (tfFeedback !== null) return;
    const isRight = userSaysTrue === tf.isTrueMatch;
    setTfFeedback(isRight ? "correct" : "wrong");
    speakAnswer(tf.card.hanzi, 0.9);
    if (isRight) {
      onCorrect(tf.card, 8, `Phản xạ chuẩn “${tf.card.hanzi}” · +8 XP!`);
      window.setTimeout(() => {
        setTf(buildTrueFalse(tf.card.id));
        setTfTicks(80);
        setTfFeedback(null);
      }, 800);
    } else {
      onWrong(tf.card);
    }
  };

  const handleClozePick = (opt: VocabCard) => {
    if (clozePickedId !== null) return;
    setClozePickedId(opt.id);
    const isRight = opt.id === cloze.card.id;
    speakAnswer(cloze.card.exampleHanzi, 0.9);
    if (isRight) {
      onCorrect(cloze.card, 10, `Điền đúng “${cloze.card.hanzi}” · +10 XP!`);
      window.setTimeout(() => {
        setCloze(buildCloze(cloze.card.id));
        setClozePickedId(null);
      }, 950);
    } else {
      onWrong(cloze.card);
    }
  };

  const handleRainBubbleTap = (bubbleCard: VocabCard) => {
    if (rainGameOver || rainFlash !== null) return;
    speakAnswer(rain.target.hanzi, 0.9);
    if (bubbleCard.id === rain.target.id) {
      setRainFlash("hit");
      setRainCaught((c) => c + 1);
      onCorrect(rain.target, 10, `Bắt chuẩn “${rain.target.hanzi}” · +10 XP!`);
    } else {
      setRainFlash("miss");
      onWrong(rain.target);
      setRainHearts((h) => {
        const nextH = Math.max(0, h - 1);
        if (nextH === 0) setRainGameOver(true);
        return nextH;
      });
    }
  };

  // ==================== GAME 5: ĐÚNG HAY SAI (SPEED JUDGMENT) ====================
  if (mode === "truefalse") {
    const pill = statusPill(getCardStatus(tf.card.id));
    const secStr = (tfTicks / 10).toFixed(1);
    return (
      <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 text-center sm:p-7">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[#4338CA]">
              HSK {tf.card.hsk}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 ${pill.cls}`}>{pill.text}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 font-mono-code ${
              tfTicks <= 25 ? "text-[#D93829]" : "text-[#5A616E]"
            }`}
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            {secStr}s
          </span>
        </div>

        {/* Countdown Progress Bar (no CSS transition on 60 FPS rAF width!) */}
        <div className="h-2.5 overflow-hidden rounded-full bg-black/8">
          <div
            className={`h-full rounded-full ${
              tfTicks <= 25
                ? "bg-[#D93829]"
                : "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4]"
            }`}
            style={{ width: `${(tfTicks / 80) * 100}%` }}
          />
        </div>

        {/* Word + Candidate Meaning */}
        <div className="flex flex-1 flex-col justify-center rounded-3xl bg-[#FAF8F4] px-4 py-6">
          <p lang="zh-Hans" className="font-hanzi text-6xl font-extrabold text-[#181A1F] sm:text-7xl">
            {tf.card.hanzi}
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            <PinyinHint text={tf.card.pinyin} className="!text-xl !font-bold !opacity-100 text-[#1E3A5F]" />
            <button
              type="button"
              onClick={() => void speakChinese(tf.card.hanzi, 0.9)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#D93829] ring-1 ring-black/10"
              aria-label={`Nghe ${tf.card.hanzi}`}
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div
            className={`mt-4 rounded-2xl border-2 px-4 py-4 transition ${
              tfFeedback === "correct"
                ? "border-[#0F8B6D] bg-[#E6F5F0] text-[#0B6650]"
                : tfFeedback === "wrong"
                  ? "border-[#D93829] bg-[#FDECEB] text-[#A12317]"
                  : "border-black/10 bg-white text-[#181A1F]"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A616E]">
              Nghĩa này đúng hay sai?
            </p>
            <p className="mt-1.5 text-2xl font-extrabold">{tf.shownMeaning}</p>
            {tfFeedback === "wrong" && (
              <p className="mt-1.5 text-sm font-bold text-[#0B6650]">
                Nghĩa chuẩn: {tf.card.vietnamese} ({tf.card.hanViet})
              </p>
            )}
          </div>
        </div>

        {/* 2 Big Speed Buttons */}
        {tfFeedback === "wrong" ? (
          <button
            type="button"
            onClick={() => {
              setTf(buildTrueFalse(tf.card.id));
              setTfTicks(80);
              setTfFeedback(null);
            }}
            className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#181A1F] px-4 py-3 text-base font-extrabold text-white"
          >
            <Zap className="h-5 w-5 text-[#F4B942]" aria-hidden="true" />
            Đã lưu vào Cần ôn · Câu tiếp theo →
          </button>
        ) : (
          <div key={tf.card.id} className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={tfFeedback !== null}
              onClick={(e) => {
                e.currentTarget.blur();
                handleTrueFalsePick(false);
              }}
              className="btn-3d btn-3d-red inline-flex min-h-[76px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-extrabold"
            >
              <XCircle className="h-6 w-6" aria-hidden="true" />
              SAI
            </button>
            <button
              type="button"
              disabled={tfFeedback !== null}
              onClick={(e) => {
                e.currentTarget.blur();
                handleTrueFalsePick(true);
              }}
              className="btn-3d btn-3d-green inline-flex min-h-[76px] items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-extrabold"
            >
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              ĐÚNG
            </button>
          </div>
        )}
      </div>
    );
  }

  // ==================== GAME 6: ĐIỀN TỪ VÀO CÂU (CONTEXT CLOZE) ====================
  if (mode === "cloze") {
    const pill = statusPill(getCardStatus(cloze.card.id));
    const answered = clozePickedId !== null;
    const isRight = clozePickedId === cloze.card.id;

    return (
      <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-4 rounded-3xl p-4 sm:p-7">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <div className="flex items-center gap-1.5">
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[#4338CA]">
              HSK {cloze.card.hsk}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 ${pill.cls}`}>{pill.text}</span>
          </div>
          <button
            type="button"
            onClick={() => void speakChinese(cloze.card.exampleHanzi, 0.88)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-bold text-[#181A1F] ring-1 ring-black/10"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
            Nghe câu
          </button>
        </div>

        {/* Masked Sentence */}
        <div className="rounded-2xl bg-[#FAF8F4] p-4 text-center">
          <p
            lang="zh-Hans"
            className="font-hanzi text-xl font-extrabold leading-relaxed text-[#181A1F] sm:text-2xl"
          >
            {answered ? cloze.card.exampleHanzi : cloze.maskedSentence}
          </p>
          {answered ? (
            <p className="mt-1 font-mono-code text-xs font-semibold text-[#1E3A5F]">{cloze.card.examplePinyin}</p>
          ) : (
            <PinyinHint text={maskPinyin(cloze.card.examplePinyin, cloze.card.pinyin) ?? undefined} className="mt-1 !text-xs text-[#1E3A5F]" />
          )}
          <p className="mt-2 text-sm font-bold text-[#0F8B6D]">{cloze.card.exampleVi}</p>
        </div>

        {/* 4 Choice Tiles */}
        <div key={cloze.card.id} className="grid grid-cols-2 gap-2.5">
          {cloze.options.map((opt) => {
            const picked = clozePickedId === opt.id;
            const correctOpt = opt.id === cloze.card.id;
            let cls = "btn-3d btn-3d-white text-[#181A1F]";
            if (answered) {
              if (correctOpt) cls = "btn-3d btn-3d-green";
              else if (picked) cls = "btn-3d btn-3d-red";
              else cls = "border-2 border-black/8 bg-white opacity-50";
            }
            return (
              <button
                key={`${cloze.card.id}-${opt.id}`}
                type="button"
                disabled={answered}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleClozePick(opt);
                }}
                className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl p-2.5 ${cls}`}
              >
                <span lang="zh-Hans" className="font-hanzi text-2xl font-extrabold">
                  {opt.hanzi}
                </span>
                <PinyinHint text={opt.pinyin} className="mt-0.5 !text-xs !font-bold" />
              </button>
            );
          })}
        </div>

        {answered && !isRight && (
          <button
            type="button"
            onClick={() => {
              setCloze(buildCloze(cloze.card.id));
              setClozePickedId(null);
            }}
            className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#181A1F] px-4 py-2.5 text-sm font-bold text-white"
          >
            <XCircle className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
            Đã lưu “{cloze.card.hanzi}” vào Cần ôn · Câu tiếp →
          </button>
        )}
      </div>
    );
  }

  // ==================== GAME 7: MƯA CHỮ HÁN (FALLING HANZI CATCHER) ====================
  const rainPill = statusPill(getCardStatus(rain.target.id));

  return (
    <div className="studio-card flex min-h-[70dvh] flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5">
      {/* Top Target Banner + Hearts */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: maxHearts }, (_, i) => i).map((i) => (
            <Heart
              key={i}
              className={`h-5 w-5 transition ${
                i < rainHearts ? "fill-[#E11D48] text-[#E11D48]" : "text-black/15"
              }`}
              aria-hidden="true"
            />
          ))}
          <span className="ml-1 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-extrabold text-[#4338CA]">
            Bắt được: {rainCaught}
          </span>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${rainPill.cls}`}>
          {rainPill.text}
        </span>
      </div>

      {/* Target Meaning Prompt */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#4F46E5]/20 bg-[#EEF2FF]/70 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#4338CA]">
            Chạm bong bóng chữ Hán đúng nghĩa:
          </p>
          <p className="truncate text-base font-extrabold text-[#181A1F]">
            {rain.target.vietnamese}{" "}
            <span className="font-mono-code text-sm font-bold text-[#1E3A5F]">
              ({rain.target.pinyin})
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void speakChinese(rain.target.hanzi, 0.9)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#D93829] shadow-xs ring-1 ring-black/10"
          aria-label="Nghe phát âm mục tiêu"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Falling Sky Arena (Expanded >= 52dvh / 440px tall!) */}
      <div className="relative min-h-[440px] flex-1 overflow-hidden rounded-2xl bg-gradient-to-b from-[#1e1b4b] via-[#0f2942] to-[#0f172a] shadow-inner">
        {rainGameOver ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-white">
            <Sparkles className="h-10 w-10 text-[#F4B942]" aria-hidden="true" />
            <div>
              <p className="text-xl font-extrabold">Kết thúc lượt Mưa Chữ Hán!</p>
              <p className="mt-0.5 text-sm text-white/80">
                Bạn đã bắt trúng <strong className="text-[#2dd4bf]">{rainCaught}</strong> từ (các từ hụt đã lưu vào Cần ôn)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRain(buildRainWave());
                setRainProgress(0);
                setRainHearts(maxHearts);
                setRainCaught(0);
                setRainFlash(null);
                setRainGameOver(false);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0F8B6D] px-6 py-2.5 text-sm font-extrabold text-white shadow-md"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Chơi lại ngay
            </button>
          </div>
        ) : (
          <>
            {/* 4 Strict Non-Overlapping Lanes for Falling Rain Bubbles */}
            <div className="grid h-full grid-cols-4 gap-2 px-2 pt-2">
              {rain.bubbles.map((b) => {
                const yPx = Math.min(362, ((rainProgress + b.offsetY) / 100) * 430);
                const isTarget = b.card.id === rain.target.id;
                const charLen = b.card.hanzi.length;
                return (
                  <div key={b.card.id} className="relative h-full">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleRainBubbleTap(b.card);
                      }}
                      lang="zh-Hans"
                      style={{
                        transform: `translate3d(0, ${yPx.toFixed(1)}px, 0)`,
                        willChange: "transform",
                      }}
                      className={`flex min-h-[68px] w-full items-center justify-center rounded-2xl border-2 border-b-4 border-white/30 bg-gradient-to-br px-1 py-2 text-center font-hanzi font-extrabold leading-tight text-white shadow-lg ${
                        charLen >= 4
                          ? "text-base sm:text-xl"
                          : charLen === 3
                            ? "text-lg sm:text-2xl"
                            : "text-2xl sm:text-3xl"
                      } ${
                        rainFlash === "hit" && isTarget
                          ? "from-[#10B981] to-[#059669] ring-2 ring-white"
                          : rainFlash === "miss" && isTarget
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

            {rainFlash && (
              <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
                <span
                  className={`rounded-full px-3.5 py-1 text-xs font-extrabold text-white shadow-md ${
                    rainFlash === "hit" ? "bg-[#0F8B6D]" : "bg-[#D93829]"
                  }`}
                >
                  {rainFlash === "hit"
                    ? `✓ Chuẩn xác: ${rain.target.hanzi} (${rain.target.pinyin})`
                    : `✗ Đáp án đúng: ${rain.target.hanzi} (${rain.target.pinyin})`}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default VocabExtraGames;
