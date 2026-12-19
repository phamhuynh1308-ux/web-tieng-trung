import { hanVietLabel } from "../lib/hanViet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Flame, Volume2, X } from "lucide-react";
import type { SRSRating, VocabCard } from "../../shared/types";
import { LEGEND_PASS_RATIO, LESSON_PASS_RATIO } from "../../shared/pathPlan";
import { speakChinese } from "../lib/speechEngine";
import { maskPinyin } from "../lib/pinyinPref";
import { speakAnswer } from "../lib/audioPref";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import { AutoSpeakSwitch, PinyinSwitch, SpeakButton } from "./LearnerControls";
import { playSfxCorrect, playSfxVictory, playSfxWrong } from "../lib/gameSfx";
import { useCountUp } from "../lib/useCountUp";
import Confetti from "./Confetti";
import FontScaleButton from "./FontScaleButton";
import Mascot from "./Mascot";
import { MatchPairs, OrderSentence, QuickCheck } from "./LessonExtras";
import { checkTypedPinyin, joinedPinyin, sentenceTiles, toneVariants, type QuestionKind } from "../lib/lessonQuestions";

export type SessionMode = "lesson" | "boss";
/** Kiểu phiên: kiểm tra chặng, ôn tập giữa các bài, hoặc thử thách Huyền thoại (khó hơn, không gợi ý). */
export type SessionVariant = "test" | "review" | "legend";

export interface SessionResult {
  passed: boolean;
  known: number;
  total: number;
  firstTryCorrect: number;
}

interface LessonSessionProps {
  mode: SessionMode;
  variant?: SessionVariant;
  title: string;
  subtitle: string;
  /** Từ của bài (hoặc 15 từ ngẫu nhiên của chặng khi đánh Boss). */
  cards: VocabCard[];
  /** Thẻ đến hạn ôn, dùng cho bước khởi động. */
  dueCards: VocabCard[];
  /** Kho từ cùng cấp để lấy đáp án gây nhiễu. */
  pool: VocabCard[];
  onRate: (cardId: string, rating: SRSRating) => void;
  onFinish: (result: SessionResult) => void;
  onClose: () => void;
  /** XP sẽ nhận khi hoàn thành (hiện ở màn kết quả). */
  xpReward?: number;
  /** Ẩn pinyin dưới đáp án ở câu nghe (từ bài 5 trở đi), để câu nghe luyện tai chứ không phải so pinyin. */
  hideListenPinyin?: boolean;
}

type StepId = "warmup" | "learn" | "play" | "wrap" | "done";

interface Question {
  card: VocabCard;
  kind: QuestionKind;
  options: VocabCard[];
}

/** Thứ tự xoay vòng các dạng câu hỏi trong phần "Chơi để nhớ". */
const KIND_CYCLE: QuestionKind[] = ["listen", "meaning", "reverse", "tone", "pinyin", "type"];

const KIND_LABEL: Record<QuestionKind, string> = {
  listen: "Luyện: Nghe",
  meaning: "Luyện: Nghĩa",
  reverse: "Luyện: Nhận chữ",
  tone: "Luyện: Thanh điệu",
  pinyin: "Luyện: Cách đọc",
  type: "Luyện: Gõ pinyin",
  dictate: "Luyện: Nghe và gõ",
};

interface ClozeQuestion {
  card: VocabCard;
  sentence: string;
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

function pickDistractors(card: VocabCard, pool: VocabCard[], count: number): VocabCard[] {
  const others = pool.filter(
    (c) => c.id !== card.id && c.hanzi !== card.hanzi && c.vietnamese !== card.vietnamese
  );
  const sameTopic = shuffle(others.filter((c) => c.topic === card.topic));
  const rest = shuffle(others.filter((c) => c.topic !== card.topic));
  return [...sameTopic, ...rest].slice(0, count);
}

function buildQuestion(card: VocabCard, kind: Question["kind"], pool: VocabCard[], extra = 0): Question {
  if (kind === "tone") {
    const variants = toneVariants(card, 3);
    if (variants.length >= 2) {
      const right = { ...card, pinyin: joinedPinyin(card) };
      const wrong = variants.map((p, i) => ({ ...card, id: `${card.id}#t${i}`, pinyin: p }));
      return { card, kind, options: shuffle([right, ...wrong]) };
    }
    kind = "meaning";
  }
  if (kind === "type" || kind === "dictate") {
    return { card, kind, options: [] };
  }
  if (kind === "pinyin") {
    const others = pickDistractors(card, pool, 12).filter((c) => c.pinyin !== card.pinyin);
    const seen = new Set<string>([card.pinyin]);
    const picked = others.filter((c) => !seen.has(c.pinyin) && (seen.add(c.pinyin), true)).slice(0, 3 + extra);
    return { card, kind, options: shuffle([card, ...picked]) };
  }
  return {
    card,
    kind,
    options: shuffle([card, ...pickDistractors(card, pool, 3 + extra)]),
  };
}

/** Chọn một câu ví dụ trong bài để xếp lại (3–7 mảnh). */
function pickOrderItem(cards: VocabCard[], pool: VocabCard[]): { card: VocabCard; tiles: string[] } | null {
  const dict = new Set([...pool, ...cards].map((c) => c.hanzi));
  for (const card of shuffle(cards)) {
    const tiles = sentenceTiles(card.exampleHanzi, card.hanzi, dict);
    if (tiles) return { card, tiles };
  }
  return null;
}

function buildClozeQuestions(cards: VocabCard[]): ClozeQuestion[] {
  const usable = cards.filter(
    (c) => c.exampleHanzi.includes(c.hanzi) && c.exampleHanzi.length <= 24
  );
  return shuffle(usable)
    .slice(0, 3)
    .map((card) => ({
      card,
      sentence: card.exampleHanzi.replace(card.hanzi, "＿＿"),
      options: shuffle([
        card,
        ...shuffle(cards.filter((c) => c.id !== card.id && c.hanzi !== card.hanzi)).slice(0, 3),
      ]),
    }));
}

const STEP_LABEL: Record<StepId, string> = {
  warmup: "Khởi động",
  learn: "Học mới",
  play: "Chơi để nhớ",
  wrap: "Chốt",
  done: "Kết quả",
};

const PRAISE = ["Chính xác!", "Tuyệt vời!", "Giỏi lắm!", "Quá chuẩn!", "Đúng rồi!"];

interface FeedbackSheetProps {
  kind: "right" | "wrong";
  title: string;
  children?: React.ReactNode;
  onContinue: () => void;
  extra?: React.ReactNode;
}

/** Bảng phản hồi trượt từ đáy màn hình: xanh khi đúng, đỏ khi sai. */
function FeedbackSheet({ kind, title, children, onContinue, extra }: FeedbackSheetProps) {
  const right = kind === "right";
  return (
    <div className="fixed inset-x-0 bottom-0 z-[70]" role="status" aria-live="assertive">
      <div
        className={`anim-sheet mx-auto w-full max-w-xl rounded-t-3xl px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(15,23,42,0.14)] ${
          right ? "bg-[#DDF6F1]" : "bg-[#FDE4E2]"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ${
              right ? "bg-[#0D9488]" : "bg-[#E11D48]"
            }`}
          >
            {right ? <Check className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" /> : <X className="h-5 w-5" strokeWidth={3.5} aria-hidden="true" />}
          </span>
          <p className={`text-lg font-extrabold ${right ? "text-[#0B6B62]" : "text-[#A12317]"}`}>{title}</p>
        </div>
        {children && <div className="mt-3">{children}</div>}
        <div className="mt-3 flex gap-2">
          {extra}
          <button
            type="button"
            autoFocus
            onClick={onContinue}
            className={`min-h-[52px] flex-1 rounded-2xl text-base font-extrabold text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] active:translate-y-[2px] active:shadow-none ${
              right ? "bg-[#0D9488]" : "bg-[#E11D48]"
            }`}
          >
            Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}

function WordFace({ card, size = "xl" }: { card: VocabCard; size?: "xl" | "lg" }) {
  return (
    <span
      lang="zh-Hans"
      className={`font-hanzi block text-center font-bold leading-tight text-[#181A1F] ${
        size === "xl" ? "text-6xl sm:text-7xl" : "text-5xl"
      }`}
    >
      {card.hanzi}
    </span>
  );
}

export default function LessonSession({
  mode,
  variant,
  title,
  subtitle,
  cards,
  dueCards,
  pool,
  onRate,
  onFinish,
  onClose,
  xpReward = 0,
  hideListenPinyin = false,
}: LessonSessionProps) {
  // Chụp danh sách ôn lại ngay khi vào bài. Nếu tính lại theo thẻ "đến hạn" hiện tại thì sau mỗi lần chấm,
  // thẻ vừa nhớ rời khỏi danh sách: thẻ bị nhảy cách quãng, và khi còn ít thẻ đến hạn màn hình sẽ trống, kẹt ở bước Khởi động.
  const legend = variant === "legend";
  // Huyền thoại: nhiều đáp án hơn (6 chữ khi nghe, 5 nghĩa khi đọc) và không có phiên âm gợi ý.
  const extraFor = (kind: Question["kind"]) => (legend ? (kind === "listen" ? 2 : 1) : 0);
  const [warmupCards] = useState<VocabCard[]>(() => (mode === "lesson" ? dueCards.slice(0, 8) : []));
  // Chụp một lần: `cards` là mảng mới ở mỗi lần App vẽ lại, nếu dùng useMemo thì câu hỏi và đáp án sẽ bị xáo lại giữa chừng.
  const [clozeQuestions] = useState<ClozeQuestion[]>(() => (mode === "lesson" ? buildClozeQuestions(cards) : []));

  // Bài học thường và bài ôn không có "trượt": câu sai quay lại cuối lượt đến khi đúng.
  const noFail = mode === "lesson" || variant === "review";
  const [orderItem] = useState(() => (mode === "lesson" ? pickOrderItem(cards, pool) : null));
  const hasMatch = mode === "lesson" && cards.length >= 3;
  const [wrapPhase, setWrapPhase] = useState<"match" | "cloze" | "order">(
    hasMatch ? "match" : clozeQuestions.length > 0 ? "cloze" : "order"
  );
  const hasWrap = hasMatch || clozeQuestions.length > 0 || !!orderItem;

  const stepOrder = useMemo<StepId[]>(() => {
    const steps: StepId[] = [];
    if (warmupCards.length > 0) steps.push("warmup");
    if (mode === "lesson") steps.push("learn");
    steps.push("play");
    if (hasWrap) steps.push("wrap");
    steps.push("done");
    return steps;
  }, [mode, warmupCards.length, hasWrap]);

  const [stepIndex, setStepIndex] = useState(0);
  const step = stepOrder[stepIndex];
  const goNext = useCallback(() => setStepIndex((i) => Math.min(i + 1, stepOrder.length - 1)), [stepOrder.length]);

  // ---- warmup ----
  const [warmupIndex, setWarmupIndex] = useState(0);
  const [warmupRevealed, setWarmupRevealed] = useState(false);

  // ---- learn ----
  const [learnIndex, setLearnIndex] = useState(0);
  // Học theo cụm 3 từ: hết mỗi cụm có một lượt kiểm tra nhanh trước khi sang cụm sau.
  const [checkChunk, setCheckChunk] = useState<VocabCard[] | null>(null);
  const CHUNK = 3;
  const chunkEnds = (i: number) => cards.length > CHUNK && ((i + 1) % CHUNK === 0 || i + 1 === cards.length);
  const advanceLearn = () => {
    if (chunkEnds(learnIndex) && !checkChunk) {
      setCheckChunk(cards.slice(Math.floor(learnIndex / CHUNK) * CHUNK, learnIndex + 1));
      return;
    }
    setCheckChunk(null);
    if (learnIndex + 1 < cards.length) setLearnIndex((i) => i + 1);
    else goNext();
  };

  // ---- play ----
  const [queue, setQueue] = useState<Question[]>(() =>
    shuffle(cards).map((card, i) => {
      let kind: Question["kind"] = KIND_CYCLE[i % KIND_CYCLE.length];
      if (kind === "type" && hideListenPinyin) kind = "dictate";
      return buildQuestion(card, kind, pool, variant === "legend" ? (kind === "listen" ? 2 : 1) : 0);
    })
  );
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [firstTryIds, setFirstTryIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [retryDone, setRetryDone] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [praise, setPraise] = useState(PRAISE[0]);
  const advanceTimer = useRef<number | undefined>(undefined);
  const current = queue[qIndex];

  // ---- wrap ----
  const [clozeIndex, setClozeIndex] = useState(0);
  const [clozePicked, setClozePicked] = useState<string | null>(null);
  const [clozeCorrect, setClozeCorrect] = useState(0);
  // Pinyin trợ giúp dùng chung toàn app: bật sẵn, người học đổi ở đâu thì mọi màn đổi theo và được nhớ.
  const [showPinyinPref] = useShowPinyin();
  const showPinyin = legend ? false : showPinyinPref;

  const needed = Math.ceil(cards.length * (legend ? LEGEND_PASS_RATIO : LESSON_PASS_RATIO));
  const passed = noFail ? knownIds.length >= cards.length || step === "done" : knownIds.length >= needed;
  const reportedRef = useRef(false);

  useEffect(
    () => () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    },
    []
  );

  // Phát âm tự động ở câu "nghe chọn chữ".
  useEffect(() => {
    if (step === "play" && (current?.kind === "listen" || current?.kind === "tone") && picked === null) {
      void speakChinese(current.card.hanzi, 0.9);
    }
  }, [step, current, picked]);

  useEffect(() => {
    if (step === "done" && !reportedRef.current) {
      reportedRef.current = true;
      if (passed) {
        playSfxVictory();
      }
    }
  }, [step, passed]);

  // Bài học/ôn: câu sai đã được xếp lại vào cuối lượt nên hết hàng đợi là xong. Kiểm tra chặng/Huyền thoại: chấm theo ngưỡng.
  const finishPlay = useCallback(() => goNext(), [goNext]);

  const [typed, setTyped] = useState("");
  const submitTyped = () => {
    if (!current || picked !== null) return;
    const ok = checkTypedPinyin(typed, current.card);
    setTyped("");
    answer(ok ? current.card : { ...current.card, id: `${current.card.id}#wrong` });
  };

  const answer = (option: VocabCard) => {
    if (!current || picked !== null) return;
    const correct = option.id === current.card.id;
    setPicked(option.id);
    const id = current.card.id;
    speakAnswer(current.card.hanzi, 0.9);
    if (correct) {
      playSfxCorrect(combo + 1);
      setCombo((c) => c + 1);
      setBestCombo((b) => Math.max(b, combo + 1));
      setPraise(combo + 1 >= 3 ? `${combo + 1} câu liên tiếp!` : PRAISE[(qIndex + id.length) % PRAISE.length]);
      onRate(id, "good");
      setKnownIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (!retryDone && !missedIds.includes(id)) {
        setFirstTryIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }
      advanceTimer.current = window.setTimeout(() => nextQuestion(), 1300);
    } else {
      playSfxWrong();
      setCombo(0);
      onRate(id, "again");
      setMissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (noFail) {
        // Câu sai quay lại cuối lượt, đổi sang dạng khác để không học vẹt vị trí đáp án.
        const alt: Question["kind"] = current.kind === "meaning" ? "reverse" : "meaning";
        setQueue((q) => [...q, buildQuestion(current.card, alt, pool, extraFor(alt))]);
      }
    }
  };

  const nextQuestion = () => {
    if (advanceTimer.current) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = undefined;
    }
    setPicked(null);
    if (qIndex + 1 < queue.length) {
      setQIndex((i) => i + 1);
    } else {
      finishPlay();
    }
  };

  const answerCloze = (option: VocabCard) => {
    const q = clozeQuestions[clozeIndex];
    if (!q || clozePicked !== null) return;
    setClozePicked(option.id);
    speakAnswer(q.card.exampleHanzi, 0.85);
    if (option.id === q.card.id) {
      playSfxCorrect(1);
      setClozeCorrect((n) => n + 1);
    } else {
      playSfxWrong();
    }
  };

  const nextCloze = () => {
    setClozePicked(null);
    if (clozeIndex + 1 < clozeQuestions.length) setClozeIndex((i) => i + 1);
    else if (orderItem) setWrapPhase("order");
    else goNext();
  };
  const afterMatch = () => {
    if (clozeQuestions.length > 0) setWrapPhase("cloze");
    else if (orderItem) setWrapPhase("order");
    else goNext();
  };

  const replayMissed = () => {
    const unknown = cards.filter((c) => !knownIds.includes(c.id));
    if (unknown.length === 0) return;
    setQueue(
      shuffle(unknown).map((card, i) =>
        buildQuestion(card, i % 2 === 0 ? "meaning" : "listen", pool, extraFor(i % 2 === 0 ? "meaning" : "listen"))
      )
    );
    setQIndex(0);
    setPicked(null);
    setMissedIds([]);
    setRetryDone(true);
    reportedRef.current = false;
    const playAt = stepOrder.indexOf("play");
    setStepIndex(playAt);
  };

  const visibleSteps = stepOrder.filter((s) => s !== "done");
  const stepFrac = (s: StepId): number => {
    const idx = stepOrder.indexOf(s);
    if (step === "done" || idx < stepIndex) return 1;
    if (idx > stepIndex) return 0;
    switch (s) {
      case "warmup":
        return warmupCards.length ? (warmupIndex + (warmupRevealed ? 0.5 : 0)) / warmupCards.length : 1;
      case "learn":
        return cards.length ? learnIndex / cards.length : 1;
      case "play":
        return queue.length ? (qIndex + (current && picked === current.card.id ? 1 : 0)) / queue.length : 1;
      case "wrap": {
        const parts = (hasMatch ? 1 : 0) + clozeQuestions.length + (orderItem ? 1 : 0);
        const doneParts =
          wrapPhase === "match"
            ? 0
            : wrapPhase === "cloze"
              ? (hasMatch ? 1 : 0) + clozeIndex + (clozePicked !== null ? 1 : 0)
              : parts - 1;
        return parts ? doneParts / parts : 1;
      }
      default:
        return 0;
    }
  };
  const overallPct = Math.round(
    (visibleSteps.reduce((sum, s) => sum + stepFrac(s), 0) / Math.max(1, visibleSteps.length)) * 100
  );
  const playSheet = step === "play" && current && picked !== null ? (picked === current.card.id ? "right" : "wrong") : null;
  const clozePinyin = clozeQuestions[clozeIndex] ? maskPinyin(clozeQuestions[clozeIndex].card.examplePinyin, clozeQuestions[clozeIndex].card.pinyin) : null;
  const clozeSheet =
    step === "wrap" && wrapPhase === "cloze" && clozeQuestions[clozeIndex] && clozePicked !== null
      ? clozePicked === clozeQuestions[clozeIndex].card.id
        ? "right"
        : "wrong"
      : null;
  const xpShown = useCountUp(passed && step === "done" ? xpReward : 0, 900, true);

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#F4F7FC]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-4 pb-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Thoát buổi học"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#181A1F] ring-1 ring-black/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <div
              className="flex gap-1.5"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={overallPct}
              aria-label="Tiến độ buổi học"
            >
              {visibleSteps.map((st) => {
                const f = stepFrac(st);
                return (
                  <span key={st} className="h-3 flex-1 overflow-hidden rounded-full bg-[#DFE5F1]">
                    <span
                      key={f >= 1 ? "full" : "part"}
                      className={`block h-full rounded-full transition-[width] duration-300 ${f >= 1 ? "seg-done" : ""} ${
                        step === "done" && passed ? "bg-[#0D9488]" : "bg-[#4F46E5]"
                      }`}
                      style={{ width: `${Math.round(f * 100)}%` }}
                    />
                  </span>
                );
              })}
            </div>
            <div className="mt-1 flex gap-1.5">
              {visibleSteps.map((st) => (
                <span
                  key={st}
                  className={`flex-1 truncate text-center text-[11px] font-bold ${
                    st === step ? "text-[#4338CA]" : stepOrder.indexOf(st) < stepIndex ? "text-[#0B6B62]" : "text-[#8492A8]"
                  }`}
                >
                  {STEP_LABEL[st]}
                </span>
              ))}
            </div>
          </div>
          {step === "play" && combo >= 2 && (
            <span
              key={combo}
              className={`anim-pop inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-extrabold ${
                combo >= 5 ? "combo-hot bg-[#FFEDD5] text-[#C2410C]" : "bg-[#FDF3E3] text-[#9A5511]"
              }`}
              aria-label={`Combo ${combo} câu đúng liên tiếp`}
            >
              <Flame className={`h-4 w-4 ${combo >= 5 ? "flame-flicker" : ""}`} aria-hidden="true" />×{combo}
            </span>
          )}
          <FontScaleButton className="!min-h-[40px] !rounded-full" />
        </div>

        <p className="mt-3 text-center text-xs font-bold text-[#5A616E]">
          {title} · {subtitle}
        </p>

        <div className="mt-4 flex flex-1 flex-col">
          {step === "warmup" && warmupCards[warmupIndex] && (
            <section className="flex flex-1 flex-col justify-center gap-5" aria-live="polite">
              <p className="text-center text-sm font-bold text-[#5A616E]">
                Ôn lại {warmupIndex + 1}/{warmupCards.length}: bạn còn nhớ từ này không?
              </p>
              <WordFace card={warmupCards[warmupIndex]} />
              {warmupRevealed ? (
                <div className="rounded-3xl bg-white p-4 text-center ring-1 ring-black/8">
                  <div className="flex items-center justify-center gap-3">
                    <p className="font-mono-code text-xl font-extrabold text-[#4338CA]">{warmupCards[warmupIndex].pinyin}</p>
                    <button
                      type="button"
                      onClick={() => void speakChinese(warmupCards[warmupIndex].hanzi, 0.88)}
                      aria-label="Nghe lại phát âm"
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CFFAFE] text-[#0E7490] active:scale-95"
                    >
                      <Volume2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="vi-text mt-1 text-lg font-bold text-[#181A1F]">{warmupCards[warmupIndex].vietnamese}</p>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void speakChinese(warmupCards[warmupIndex].hanzi, 0.88)}
                    aria-label="Nghe từ này"
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[#CFFAFE] text-[#0E7490] active:scale-95"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWarmupRevealed(true);
                      // Bấm "Hiện đáp án" là thao tác của người dùng nên trình duyệt cho phép phát âm ngay.
                      speakAnswer(warmupCards[warmupIndex].hanzi, 0.88);
                    }}
                    className="min-h-[48px] rounded-2xl bg-white px-8 text-base font-extrabold text-[#4338CA] ring-1 ring-black/10"
                  >
                    Hiện đáp án
                  </button>
                </div>
              )}
              {warmupRevealed && (
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["again", "Quên", "bg-[#FDECEB] text-[#A12317]"],
                      ["hard", "Khó", "bg-[#FDF3E3] text-[#9A5511]"],
                      ["good", "Nhớ", "bg-[#E6F5F0] text-[#0B6650]"],
                    ] as [SRSRating, string, string][]
                  ).map(([rating, label, cls]) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => {
                        onRate(warmupCards[warmupIndex].id, rating);
                        setWarmupRevealed(false);
                        if (warmupIndex + 1 < warmupCards.length) setWarmupIndex((i) => i + 1);
                        else goNext();
                      }}
                      className={`min-h-[52px] rounded-2xl text-sm font-extrabold ${cls}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {step === "learn" && checkChunk && (
            <QuickCheck key={`qc-${learnIndex}`} cards={checkChunk} pool={cards} onDone={advanceLearn} />
          )}

          {step === "learn" && !checkChunk && cards[learnIndex] && (
            <section className="flex flex-1 flex-col justify-center gap-4">
              <p className="text-center text-sm font-bold text-[#5A616E]">
                Từ mới {learnIndex + 1}/{cards.length}
              </p>
              <WordFace card={cards[learnIndex]} />
              <div className="rounded-3xl bg-white p-4 text-center ring-1 ring-black/8">
                <div className="flex items-center justify-center gap-3">
                  <p className="font-mono-code text-xl font-extrabold text-[#4338CA]">{cards[learnIndex].pinyin}</p>
                  <button
                    type="button"
                    onClick={() => void speakChinese(cards[learnIndex].hanzi, 0.88)}
                    aria-label="Nghe phát âm"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#CFFAFE] text-[#0E7490]"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <p className="vi-text mt-1 text-lg font-bold text-[#181A1F]">{cards[learnIndex].vietnamese}</p>
                <p className="mt-1 text-xs font-bold text-[#5A616E]">{hanVietLabel(cards[learnIndex])}</p>
                {cards[learnIndex].mnemonic && (
                  <p className="vi-text mt-3 rounded-2xl bg-[#EEF2FF] px-3 py-2 text-left text-xs font-semibold leading-relaxed text-[#3730A3]">
                    {cards[learnIndex].mnemonic}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void speakChinese(cards[learnIndex].exampleHanzi, 0.9)}
                aria-label="Nghe câu ví dụ"
                className="flex items-stretch gap-3 rounded-3xl bg-white p-4 text-left ring-1 ring-black/8 active:bg-[#F5F3FF]"
              >
                <span className="min-w-0 flex-1">
                  <span lang="zh-Hans" className="font-hanzi block text-2xl font-bold leading-relaxed text-[#181A1F]">
                    {cards[learnIndex].exampleHanzi}
                  </span>
                  <span className="font-mono-code mt-1 block text-sm font-semibold text-[#4338CA]">{cards[learnIndex].examplePinyin}</span>
                  <span className="vi-text block text-sm font-semibold text-[#5A616E]">{cards[learnIndex].exampleVi}</span>
                </span>
                <span className="flex shrink-0 flex-col items-center justify-center gap-1 border-l border-black/8 pl-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#CCFBF1] text-[#0F766E]">
                    <Volume2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-extrabold text-[#0F766E]">Nghe câu</span>
                </span>
              </button>
              <button
                type="button"
                onClick={advanceLearn}
                className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
              >
                {chunkEnds(learnIndex) ? "Kiểm tra nhanh" : learnIndex + 1 < cards.length ? "Từ tiếp theo" : "Sang phần chơi để nhớ"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>
          )}

          {step === "play" && current && (
            <section className="flex flex-1 flex-col gap-4" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-bold text-[#5A616E]">
                <span>
                  Câu {qIndex + 1}/{queue.length}
                  {retryDone && mode === "lesson" ? " · luyện lại từ sai" : ""}
                  {noFail && qIndex >= cards.length ? " · làm lại câu sai" : ""}
                </span>
                <span className="rounded-full bg-[#CFFAFE] px-3 py-1 text-[#0E7490]">{KIND_LABEL[current.kind]}</span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <AutoSpeakSwitch />
                {legend ? (
                  <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-extrabold text-[#92400E]">Không gợi ý</span>
                ) : (
                  <PinyinSwitch />
                )}
              </div>

              {current.kind === "listen" ? (
                <div className="flex flex-col items-center gap-2 py-3">
                  <p className="text-sm font-bold text-[#5A616E]">Nghe và chọn chữ đúng</p>
                  <button
                    type="button"
                    onClick={() => void speakChinese(current.card.hanzi, 0.9)}
                    aria-label="Nghe lại"
                    className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0891B2] text-white shadow-lg"
                  >
                    <Volume2 className="h-10 w-10" aria-hidden="true" />
                  </button>
                </div>
              ) : current.kind === "reverse" ? (
                <div className="flex flex-col items-center gap-2 py-3">
                  <p className="text-sm font-bold text-[#5A616E]">Chọn chữ Hán có nghĩa:</p>
                  <p className="vi-text text-center text-2xl font-extrabold text-[#181A1F]">{current.card.vietnamese}</p>
                </div>
              ) : current.kind === "tone" ? (
                <div className="flex flex-col items-center gap-1 py-1">
                  <p className="text-sm font-bold text-[#5A616E]">Nghe và chọn đúng thanh điệu</p>
                  <WordFace card={current.card} />
                  <button
                    type="button"
                    onClick={() => void speakChinese(current.card.hanzi, 0.8)}
                    aria-label="Nghe lại"
                    className="mt-1 flex h-12 w-12 items-center justify-center rounded-full bg-[#0891B2] text-white"
                  >
                    <Volume2 className="h-6 w-6" aria-hidden="true" />
                  </button>
                </div>
              ) : current.kind === "type" ? (
                <div className="flex flex-col items-center gap-1 py-1">
                  <p className="text-sm font-bold text-[#5A616E]">Gõ pinyin của chữ này</p>
                  <WordFace card={{ ...current.card, pinyin: "" }} />
                  <p className="vi-text text-base font-bold text-[#4338CA]">{current.card.vietnamese}</p>
                </div>
              ) : current.kind === "dictate" ? (
                <div className="flex flex-col items-center gap-2 py-3">
                  <p className="text-sm font-bold text-[#5A616E]">Nghe và gõ pinyin</p>
                  <button
                    type="button"
                    onClick={() => void speakChinese(current.card.hanzi, 0.8)}
                    aria-label="Nghe lại"
                    className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0891B2] text-white shadow-lg"
                  >
                    <Volume2 className="h-10 w-10" aria-hidden="true" />
                  </button>
                </div>
              ) : current.kind === "pinyin" ? (
                <div className="flex flex-col items-center gap-1 py-1">
                  <p className="text-sm font-bold text-[#5A616E]">Chữ này đọc là gì?</p>
                  <WordFace card={current.card} />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 py-1">
                  <p className="text-sm font-bold text-[#5A616E]">Chữ này nghĩa là gì?</p>
                  <WordFace card={current.card} />
                  {showPinyin && <p className="font-mono-code text-xl font-semibold text-[#4338CA]">{current.card.pinyin}</p>}
                </div>
              )}

              {(current.kind === "type" || current.kind === "dictate") && picked === null && (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitTyped();
                  }}
                >
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    inputMode="text"
                    aria-label="Gõ pinyin"
                    placeholder="ví dụ: shi4 hoặc shi"
                    className="font-mono-code min-h-[56px] w-full rounded-2xl bg-white px-4 text-center text-2xl font-bold text-[#181A1F] ring-2 ring-[#C7D2FE] focus:ring-[#4F46E5] focus:outline-none"
                  />
                  <p className="text-center text-xs font-semibold text-[#5A616E]">
                    Gõ không dấu cũng được; có số thanh (ni3) thì thanh điệu phải đúng.
                  </p>
                  <button
                    type="submit"
                    disabled={!typed.trim()}
                    className="min-h-[56px] rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white disabled:opacity-40"
                  >
                    Kiểm tra
                  </button>
                </form>
              )}

              <div className={`grid gap-3 ${current.kind === "meaning" ? "grid-cols-1" : "grid-cols-2"}`}>
                {current.options.map((option) => {
                  const isPicked = picked === option.id;
                  const isAnswer = option.id === current.card.id;
                  let cls = "bg-white text-[#181A1F] ring-1 ring-black/10";
                  if (picked !== null && isAnswer) cls = "bg-[#E6F7F5] text-[#0B6650] ring-2 ring-[#0D9488] anim-pop";
                  else if (isPicked) cls = "bg-[#FDECEB] text-[#A12317] ring-2 ring-[#E11D48] anim-shake";
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => answer(option)}
                      className={`min-h-[64px] rounded-2xl px-3 py-3 transition ${cls}`}
                    >
                      {current.kind === "listen" || current.kind === "reverse" ? (
                        <span className="block">
                          <span lang="zh-Hans" className="font-hanzi block text-3xl font-bold">
                            {option.hanzi}
                          </span>
                          {current.kind === "listen" && showPinyin && !hideListenPinyin && (
                            <span className="font-mono-code mt-0.5 block text-base font-semibold">{option.pinyin}</span>
                          )}
                        </span>
                      ) : current.kind === "tone" || current.kind === "pinyin" ? (
                        <span className="font-mono-code text-xl font-bold">{option.pinyin}</span>
                      ) : (
                        <span className="vi-text text-base font-bold">{option.vietnamese}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {playSheet && <div aria-hidden="true" className={`shrink-0 ${playSheet === "wrong" ? "h-72" : "h-44"}`} />}
              {playSheet === "right" && (
                <FeedbackSheet kind="right" title={praise} onContinue={() => nextQuestion()}>
                  <div className="flex items-center gap-3">
                    <p className="min-w-0 flex-1 text-base font-extrabold text-[#181A1F]">
                      <span lang="zh-Hans" className="font-hanzi text-2xl">{current.card.hanzi}</span>{" "}
                      <span className="font-mono-code text-[#4338CA]">{current.card.pinyin}</span> ·{" "}
                      <span className="vi-text">{current.card.vietnamese}</span>
                    </p>
                    <SpeakButton text={current.card.hanzi} rate={0.85} label="Nghe lại đáp án" />
                  </div>
                </FeedbackSheet>
              )}
              {playSheet === "wrong" && (
                <FeedbackSheet
                  kind="wrong"
                  title="Chưa đúng"
                  onContinue={() => nextQuestion()}
                  extra={
                    <button
                      type="button"
                      onClick={() => void speakChinese(current.card.hanzi, 0.85)}
                      className="flex min-h-[52px] items-center gap-1.5 rounded-2xl bg-white px-4 text-sm font-extrabold text-[#0E7490] ring-1 ring-black/10"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Nghe lại
                    </button>
                  }
                >
                  <p className="text-xs font-bold text-[#A12317]">Đáp án đúng</p>
                  <div className="mt-1 flex items-center gap-4 rounded-2xl bg-white/80 p-3">
                    <span lang="zh-Hans" className="font-hanzi text-5xl font-bold leading-none text-[#181A1F]">
                      {current.card.hanzi}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-extrabold text-[#181A1F]">
                        <span className="font-mono-code">{current.card.pinyin}</span> ·{" "}
                        <span className="vi-text">{current.card.vietnamese}</span>
                      </p>
                      {current.card.mnemonic && (
                        <p className="mt-1 text-xs font-semibold leading-relaxed text-[#5A616E]">{current.card.mnemonic}</p>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] font-semibold text-[#8A2A20]">
                    Từ này đã vào Sổ lỗi và sẽ được hẹn ôn lại.
                  </p>
                </FeedbackSheet>
              )}
            </section>
          )}

          {step === "wrap" && wrapPhase === "match" && <MatchPairs cards={cards} onDone={afterMatch} />}

          {step === "wrap" && wrapPhase === "order" && orderItem && (
            <OrderSentence card={orderItem.card} tiles={orderItem.tiles} onDone={() => goNext()} />
          )}

          {step === "wrap" && wrapPhase === "cloze" && clozeQuestions[clozeIndex] && (
            <section className="flex flex-1 flex-col gap-4" aria-live="polite">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#5A616E]">
                  Điền từ còn thiếu {clozeIndex + 1}/{clozeQuestions.length}
                </p>
                <div className="flex items-center gap-2">
                  <AutoSpeakSwitch />
                  <PinyinSwitch />
                </div>
              </div>
              <div className="rounded-3xl bg-white p-5 text-center ring-1 ring-black/8">
                <p lang="zh-Hans" className="font-hanzi text-3xl font-bold leading-relaxed text-[#181A1F]">
                  {clozeQuestions[clozeIndex].sentence}
                </p>
                {showPinyin && clozePinyin && <p className="font-mono-code mt-1 text-lg font-semibold leading-snug text-[#4338CA]">{clozePinyin}</p>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {clozeQuestions[clozeIndex].options.map((option) => {
                  const isAnswer = option.id === clozeQuestions[clozeIndex].card.id;
                  const isPicked = clozePicked === option.id;
                  let cls = "bg-white text-[#181A1F] ring-1 ring-black/10";
                  if (clozePicked !== null && isAnswer) cls = "bg-[#E6F7F5] text-[#0B6650] ring-2 ring-[#0D9488] anim-pop";
                  else if (isPicked) cls = "bg-[#FDECEB] text-[#A12317] ring-2 ring-[#E11D48] anim-shake";
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={clozePicked !== null}
                      onClick={() => answerCloze(option)}
                      className={`min-h-[64px] rounded-2xl px-3 py-3 transition ${cls}`}
                    >
                      <span lang="zh-Hans" className="font-hanzi block text-3xl font-bold">
                        {option.hanzi}
                      </span>
                      {showPinyin && <span className="font-mono-code mt-0.5 block text-base font-semibold text-[#4338CA]">{option.pinyin}</span>}
                    </button>
                  );
                })}
              </div>
              {clozeSheet && <div aria-hidden="true" className="h-64 shrink-0" />}
              {clozeSheet && (
                <FeedbackSheet kind={clozeSheet} title={clozeSheet === "right" ? "Chính xác!" : "Chưa đúng"} onContinue={nextCloze}>
                  <div className="flex items-center gap-3 rounded-2xl bg-white/80 p-3">
                    <div className="min-w-0 flex-1">
                      <p lang="zh-Hans" className="font-hanzi text-2xl font-bold leading-relaxed text-[#181A1F]">
                        {clozeQuestions[clozeIndex].card.exampleHanzi}
                      </p>
                      <p className="font-mono-code text-sm font-semibold text-[#4338CA]">{clozeQuestions[clozeIndex].card.examplePinyin}</p>
                      <p className="vi-text text-sm font-semibold text-[#5A616E]">{clozeQuestions[clozeIndex].card.exampleVi}</p>
                    </div>
                    <SpeakButton text={clozeQuestions[clozeIndex].card.exampleHanzi} rate={0.85} label="Nghe lại cả câu" size="lg" />
                  </div>
                </FeedbackSheet>
              )}
            </section>
          )}

          {step === "done" && (
            <section className="relative flex flex-1 flex-col items-center justify-center gap-4 text-center" aria-live="polite">
              {passed && (
                <div className="pointer-events-none fixed inset-x-0 top-20 z-10" aria-hidden="true">
                  <Confetti count={36} />
                </div>
              )}
              <Mascot state={passed ? "cheer" : "sad"} size={150} />
              <h2 className="text-2xl font-extrabold text-[#181A1F]">
                {passed
                  ? variant === "legend"
                    ? "Huyền thoại!"
                    : variant === "review"
                      ? "Ôn tập xong!"
                      : mode === "boss"
                        ? "Đạt kiểm tra chặng!"
                        : "Hoàn thành bài học!"
                  : "Chưa đạt, thử lại nhé"}
              </h2>
              {passed && xpReward > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E0] px-4 py-1.5 text-lg font-extrabold text-[#9A5511] anim-pop">
                  +{xpShown} XP
                </span>
              )}
              <div className="grid w-full max-w-sm grid-cols-3 gap-2">
                <div className="rounded-2xl bg-white px-2 py-3 ring-1 ring-black/8">
                  <div className="text-xl font-extrabold text-[#181A1F]">
                    {knownIds.length}/{cards.length}
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#5A616E]">Từ đã nhớ</div>
                </div>
                <div className="rounded-2xl bg-white px-2 py-3 ring-1 ring-black/8">
                  <div className="text-xl font-extrabold text-[#181A1F]">
                    {cards.length ? Math.round((firstTryIds.length / cards.length) * 100) : 0}%
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#5A616E]">Đúng lần đầu</div>
                </div>
                <div className="rounded-2xl bg-white px-2 py-3 ring-1 ring-black/8">
                  <div className="text-xl font-extrabold text-[#C2410C]">×{bestCombo}</div>
                  <div className="mt-0.5 text-[11px] font-bold text-[#5A616E]">Combo cao nhất</div>
                </div>
              </div>
              {noFail ? (
                <p className="text-sm font-semibold text-[#5A616E]">
                  {missedIds.length > 0
                    ? `${missedIds.length} từ trả lời sai đã được hẹn ôn lại sớm.`
                    : "Không sai câu nào, quá đỉnh!"}
                  {clozeQuestions.length > 0 ? ` · điền câu ${clozeCorrect}/${clozeQuestions.length}` : ""}
                </p>
              ) : (
              <p className="text-sm font-semibold text-[#5A616E]">
                Cần nhớ {needed} từ để {variant === "legend" ? "đạt Huyền thoại" : mode === "boss" ? "qua kiểm tra" : "qua bài"}
                {clozeQuestions.length > 0 ? ` · điền câu ${clozeCorrect}/${clozeQuestions.length}` : ""}
              </p>
              )}
              {!passed && (
                <p className="text-sm font-semibold text-[#5A616E]">
                  Các từ chưa nhớ đã được thêm vào Sổ lỗi để ôn lại.
                </p>
              )}
              <div className="mt-2 flex w-full max-w-sm flex-col gap-2">
                {passed ? (
                  <button
                    type="button"
                    onClick={() =>
                      onFinish({
                        passed: true,
                        known: knownIds.length,
                        total: cards.length,
                        firstTryCorrect: firstTryIds.length,
                      })
                    }
                    className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
                  >
                    <Check className="h-5 w-5" aria-hidden="true" />
                    Xong, lưu tiến độ
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={replayMissed}
                      className="min-h-[52px] rounded-2xl bg-[#4F46E5] text-base font-extrabold text-white"
                    >
                      Luyện lại các từ chưa nhớ
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="min-h-[48px] rounded-2xl bg-white text-sm font-extrabold text-[#5A616E] ring-1 ring-black/10"
                    >
                      Để sau
                    </button>
                  </>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
