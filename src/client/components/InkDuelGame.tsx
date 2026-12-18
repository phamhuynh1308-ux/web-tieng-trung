import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import { Heart, Play, RotateCcw, SkipForward, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakAnswer } from "../lib/audioPref";
import { speakChinese } from "../lib/speechEngine";
import { playSfxCorrect, playSfxLaser, playSfxVictory, playSfxWrong } from "../lib/gameSfx";
import { LH, LW, THEMES, drawBackground, drawFighter, type Anim, type Fighter } from "../lib/stickRender";
import {
  MISTAKE_TIME_PENALTY_SEC,
  ROUNDS_PER_BOUT,
  START_HEARTS,
  pickWriteCards,
  scoreForRound,
  timeLimitFor,
  xpForRound,
} from "../lib/inkDuel";
import { AutoSpeakSwitch, PinyinHint, PinyinSwitch } from "./LearnerControls";
import { spareLifeFor } from "../lib/practiceMix";

export interface InkDuelGameProps {
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onFinish?: (victory: boolean, score: number) => void;
}

const BEST_KEY = "hanngu-inkduel-best-v1";
const BOARD = 280;

function storedBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function makeFighter(over: Partial<Fighter>): Fighter {
  return {
    x: 0,
    facing: 1,
    scale: 1,
    color: "#1E293B",
    accent: "#F59E0B",
    weapon: "none",
    hat: "band",
    anim: "idle",
    t: 0,
    dur: 0,
    lunge: 0,
    flash: 0,
    aura: 0,
    rage: false,
    ...over,
  };
}
function setAnim(f: Fighter, anim: Anim, dur: number) {
  f.anim = anim;
  f.dur = dur;
  f.t = 0;
}

type Phase = "ready" | "loading" | "writing" | "between" | "over";

interface Run {
  cards: VocabCard[];
  roundIdx: number;
  hearts: number;
  score: number;
  combo: number;
  bestCombo: number;
  done: number;
  mistakes: number;
  totalMistakes: number;
  limitMs: number;
  baseLimitMs: number;
  startedAt: number;
  running: boolean;
  token: number;
}
interface Hud {
  hearts: number;
  score: number;
  combo: number;
  done: number;
  round: number;
}
interface Summary {
  victory: boolean;
  score: number;
  best: number;
  newBest: boolean;
  done: number;
  totalMistakes: number;
  bestCombo: number;
}

function newRun(cards: VocabCard[]): Run {
  return {
    cards,
    roundIdx: 0,
    hearts: START_HEARTS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    done: 0,
    mistakes: 0,
    totalMistakes: 0,
    limitMs: 0,
    baseLimitMs: 0,
    startedAt: 0,
    running: false,
    token: 0,
  };
}

export default function InkDuelGame({ pool, allCards, getCardStatus, onCorrect, onWrong, onFinish }: InkDuelGameProps) {
  const [outline, setOutline] = useState(true);
  const outlineRef = useRef(outline);
  outlineRef.current = outline;

  const poolRef = useRef(pool);
  poolRef.current = pool;
  const allRef = useRef(allCards);
  allRef.current = allCards;
  const statusRef = useRef(getCardStatus);
  statusRef.current = getCardStatus;
  const cbRef = useRef({ onCorrect, onWrong, onFinish });
  cbRef.current = { onCorrect, onWrong, onFinish };

  const boardRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef<Run>(newRun([]));
  const phaseRef = useRef<Phase>("ready");
  const timeoutsRef = useRef<number[]>([]);
  const playerRef = useRef<Fighter>(makeFighter({ x: 175, facing: 1, weapon: "sword", hat: "band", color: "#1E293B", accent: "#F59E0B" }));
  const enemyRef = useRef<Fighter>(makeFighter({ x: 465, facing: -1, hat: "ninja", color: "#4C1D95", accent: "#A78BFA", aura: 0.5 }));
  const popsRef = useRef<{ x: number; y: number; text: string; color: string; life: number }[]>([]);

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [hud, setHud] = useState<Hud>({ hearts: START_HEARTS, score: 0, combo: 0, done: 0, round: 0 });
  const [current, setCurrent] = useState<VocabCard | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [best, setBest] = useState(storedBest);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const syncHud = useCallback(() => {
    const r = runRef.current;
    setHud({ hearts: r.hearts, score: r.score, combo: r.combo, done: r.done, round: r.roundIdx });
  }, []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    timeoutsRef.current.push(id);
  }, []);
  const pop = (x: number, y: number, text: string, color: string) => {
    popsRef.current.push({ x, y, text, color, life: 0 });
  };

  const finish = useCallback(
    (victory: boolean) => {
      const r = runRef.current;
      r.running = false;
      const prev = storedBest();
      const newBest = r.score > prev;
      if (newBest) {
        try {
          localStorage.setItem(BEST_KEY, String(r.score));
        } catch {
          /* bỏ qua */
        }
      }
      setBest(Math.max(prev, r.score));
      setSummary({ victory, score: r.score, best: Math.max(prev, r.score), newBest, done: r.done, totalMistakes: r.totalMistakes, bestCombo: r.bestCombo });
      setPhase("over");
      if (victory) playSfxVictory();
      else setAnim(playerRef.current, "ko", 0.7);
      cbRef.current.onFinish?.(victory, r.score);
    },
    [setPhase]
  );

  const clearBoard = useCallback(() => {
    try {
      writerRef.current?.cancelQuiz();
    } catch {
      /* chưa có quiz */
    }
    writerRef.current = null;
    if (boardRef.current) boardRef.current.innerHTML = "";
  }, []);

  // beginRound và goNext gọi nhau: giữ bản mới nhất của beginRound trong ref để không bị dùng bản cũ
  const beginRef = useRef<(idx: number) => void>(() => undefined);
  const goNext = useCallback((r: Run) => {
    r.roundIdx += 1;
    beginRef.current(r.roundIdx);
  }, []);

  const handleTimeout = useCallback(() => {
    const r = runRef.current;
    if (phaseRef.current !== "writing") return;
    r.running = false;
    setPhase("between");
    const card = r.cards[r.roundIdx];
    const spared = spareLifeFor(card.id);
    if (!spared) r.hearts = Math.max(0, r.hearts - 1);
    r.combo = 0;
    syncHud();
    playSfxWrong();
    cbRef.current.onWrong(card);
    speakAnswer(card.hanzi, 0.9);
    setAnim(enemyRef.current, "punch", 0.4);
    enemyRef.current.lunge = 40;
    setAnim(playerRef.current, "hit", 0.5);
    playerRef.current.flash = 1;
    pop(175, 90, "Hết giờ!", "#FCA5A5");
    setFeedback({
      text: `Hết giờ. Chữ đúng là ${card.hanzi}, xem lại thứ tự nét.${spared ? " Từ mới nên chưa mất tim." : ""}`,
      ok: false,
    });
    try {
      writerRef.current?.cancelQuiz();
      void writerRef.current?.animateCharacter();
    } catch {
      /* bỏ qua */
    }
    if (r.hearts <= 0) {
      later(() => finish(false), 2400);
    } else {
      later(() => goNext(r), 2600);
    }
  }, [finish, goNext, later, setPhase, syncHud]);

  const handleComplete = useCallback(
    (totalMistakes: number) => {
      const r = runRef.current;
      if (phaseRef.current !== "writing") return;
      r.running = false;
      setPhase("between");
      const card = r.cards[r.roundIdx];
      const ratio = (r.limitMs - (performance.now() - r.startedAt)) / r.baseLimitMs;
      const pts = scoreForRound({ mistakes: totalMistakes, timeLeftRatio: ratio, combo: r.combo, hard: !outlineRef.current });
      r.score += pts;
      r.combo += 1;
      r.bestCombo = Math.max(r.bestCombo, r.combo);
      r.done += 1;
      r.totalMistakes += totalMistakes;
      syncHud();
      playSfxCorrect(r.combo);
      cbRef.current.onCorrect(card, xpForRound(totalMistakes), `Kiếm thư pháp · ${card.hanzi} · +${xpForRound(totalMistakes)} XP`);
      speakAnswer(card.hanzi, 0.9);
      setAnim(playerRef.current, "super", 0.7);
      setAnim(enemyRef.current, "hit", 0.6);
      enemyRef.current.flash = 1;
      pop(465, 80, `-1 · +${pts}`, "#FDE047");
      setFeedback({ text: totalMistakes === 0 ? `Chuẩn từng nét! +${pts}` : `Xong chữ ${card.hanzi}, sai ${totalMistakes} nét. +${pts}`, ok: true });
      if (r.done >= ROUNDS_PER_BOUT || r.roundIdx + 1 >= r.cards.length) {
        later(() => {
          setAnim(enemyRef.current, "ko", 0.7);
          setAnim(playerRef.current, "win", 0);
        }, 500);
        later(() => finish(true), 2200);
      } else {
        later(() => goNext(r), 1700);
      }
    },
    [finish, goNext, later, setPhase, syncHud]
  );

  const startQuiz = useCallback(
    (token: number) => {
      const r = runRef.current;
      const writer = writerRef.current;
      if (!writer || r.token !== token) return;
      setPhase("writing");
      r.startedAt = performance.now();
      r.running = true;
      const hard = !outlineRef.current;
      void writer.quiz({
        leniency: 1.25,
        showHintAfterMisses: hard ? 3 : 2,
        highlightOnComplete: true,
        onCorrectStroke: () => {
          if (r.token !== token) return;
          setAnim(playerRef.current, r.done % 2 === 0 ? "punch" : "kick", 0.32);
          setAnim(enemyRef.current, "hit", 0.28);
          enemyRef.current.flash = 0.7;
          playSfxLaser();
        },
        onMistake: () => {
          if (r.token !== token) return;
          r.mistakes += 1;
          r.limitMs -= MISTAKE_TIME_PENALTY_SEC * 1000;
          r.combo = 0;
          setAnim(playerRef.current, "stumble", 0.45);
          pop(175, 90, "Sai nét", "#FCA5A5");
          syncHud();
        },
        onComplete: (summaryData) => {
          if (r.token !== token) return;
          handleComplete(summaryData.totalMistakes);
        },
      });
    },
    [handleComplete, setPhase, syncHud]
  );

  const beginRound = useCallback(
    (idx: number) => {
      const r = runRef.current;
      const card = r.cards[idx];
      if (!card) {
        finish(r.done > 0);
        return;
      }
      r.token += 1;
      const token = r.token;
      r.roundIdx = idx;
      r.mistakes = 0;
      r.running = false;
      const hard = !outlineRef.current;
      r.baseLimitMs = timeLimitFor(card.strokeCount, hard) * 1000;
      r.limitMs = r.baseLimitMs;
      setCurrent(card);
      setFeedback(null);
      setLoadError(false);
      setPhase("loading");
      syncHud();
      clearBoard();
      const container = boardRef.current;
      if (!container) return;
      setAnim(playerRef.current, "idle", 0);
      setAnim(enemyRef.current, "idle", 0);
      enemyRef.current.lunge = 0;
      writerRef.current = HanziWriter.create(container, card.hanzi, {
        width: BOARD,
        height: BOARD,
        padding: 16,
        showOutline: !hard,
        showCharacter: false,
        strokeAnimationSpeed: 1.1,
        delayBetweenStrokes: 200,
        strokeColor: "#181A1F",
        radicalColor: "#D93829",
        outlineColor: "#D9D2C5",
        highlightColor: "#0F8B6D",
        drawingColor: "#1E3A5F",
        drawingWidth: 20,
        onLoadCharDataSuccess: () => startQuiz(token),
        onLoadCharDataError: () => {
          if (runRef.current.token === token) setLoadError(true);
        },
      });
    },
    [clearBoard, finish, setPhase, startQuiz, syncHud]
  );

  beginRef.current = beginRound;

  const startGame = useCallback(() => {
    const cards = pickWriteCards(poolRef.current, allRef.current, statusRef.current, ROUNDS_PER_BOUT);
    if (cards.length === 0) return;
    for (const id of timeoutsRef.current) window.clearTimeout(id);
    timeoutsRef.current = [];
    runRef.current = newRun(cards);
    setSummary(null);
    popsRef.current = [];
    setAnim(playerRef.current, "idle", 0);
    setAnim(enemyRef.current, "idle", 0);
    enemyRef.current.lunge = 0;
    beginRound(0);
  }, [beginRound]);

  const skipRound = () => {
    // Không tải được dữ liệu nét: bỏ qua chữ này, không phạt.
    const r = runRef.current;
    r.cards.splice(r.roundIdx, 1);
    if (r.cards.length <= r.roundIdx) {
      finish(r.done > 0);
      return;
    }
    beginRound(r.roundIdx);
  };

  /* Sân đấu + thanh thời gian: một vòng requestAnimationFrame, không setInterval */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = LW * dpr;
    canvas.height = LH * dpr;
    const g = canvas.getContext("2d");
    if (!g) return;
    const bg = document.createElement("canvas");
    bg.width = LW * dpr;
    bg.height = LH * dpr;
    const bctx = bg.getContext("2d");
    if (bctx) {
      bctx.scale(dpr, dpr);
      drawBackground(bctx, THEMES[3]);
    }
    let raf = 0;
    let last = performance.now();
    let clock = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      clock += dt;
      for (const f of [playerRef.current, enemyRef.current]) {
        f.t += dt;
        if (f.dur > 0 && f.t >= f.dur && f.anim !== "ko" && f.anim !== "win") {
          f.anim = "idle";
          f.dur = 0;
        }
        f.flash = Math.max(0, f.flash - dt * 3);
        if (f.lunge > 0) f.lunge = Math.max(0, f.lunge - dt * 160);
      }
      // thời gian
      const r = runRef.current;
      if (r.running) {
        const left = r.limitMs - (now - r.startedAt);
        const ratio = Math.max(0, Math.min(1, left / r.baseLimitMs));
        if (timerBarRef.current) {
          timerBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
          timerBarRef.current.style.background = ratio < 0.25 ? "#EF4444" : ratio < 0.5 ? "#F59E0B" : "#10B981";
        }
        if (left <= 0) handleTimeout();
      } else if (phaseRef.current !== "writing" && timerBarRef.current && phaseRef.current !== "between") {
        timerBarRef.current.style.transform = "scaleX(1)";
        timerBarRef.current.style.background = "#10B981";
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.drawImage(bg, 0, 0, LW, LH);
      drawFighter(g, enemyRef.current, clock);
      drawFighter(g, playerRef.current, clock);
      for (const p of popsRef.current) {
        p.life += dt;
        p.y -= 26 * dt;
        g.save();
        g.globalAlpha = Math.max(0, 1 - p.life / 1.1);
        g.textAlign = "center";
        g.font = '800 30px "Noto Sans SC", "Be Vietnam Pro", system-ui, sans-serif';
        g.lineWidth = 6;
        g.strokeStyle = "rgba(2,6,23,0.85)";
        g.strokeText(p.text, p.x, p.y);
        g.fillStyle = p.color;
        g.fillText(p.text, p.x, p.y);
        g.restore();
      }
      popsRef.current = popsRef.current.filter((p) => p.life < 1.1);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [handleTimeout]);

  useEffect(
    () => () => {
      for (const id of timeoutsRef.current) window.clearTimeout(id);
      try {
        writerRef.current?.cancelQuiz();
      } catch {
        /* bỏ qua */
      }
    },
    []
  );

  const writable = useMemo(() => pickWriteCards(pool, allCards, getCardStatus, ROUNDS_PER_BOUT).length >= ROUNDS_PER_BOUT, [pool, allCards, getCardStatus]);
  const playing = phase === "loading" || phase === "writing" || phase === "between";
  const enemyHp = Math.max(0, ROUNDS_PER_BOUT - hud.done);

  return (
    <div className="studio-card flex flex-col gap-3 rounded-3xl p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5" aria-label={`${hud.hearts} mạng`}>
          {Array.from({ length: START_HEARTS }, (_, i) => (
            <Heart key={i} className={`h-7 w-7 ${i < hud.hearts ? "fill-[#FB7185] text-[#FB7185]" : "text-black/15"}`} aria-hidden="true" />
          ))}
        </div>
        <span className="font-mono-code rounded-full bg-[#EEF2FF] px-3 py-1 text-base font-black text-[#3730A3]">{hud.score}</span>
        <div className="flex items-center gap-1" aria-label={`Mực Quỷ còn ${enemyHp} máu`}>
          <span className="mr-1 text-xs font-black text-[#6D28D9]">Mực Quỷ</span>
          {Array.from({ length: ROUNDS_PER_BOUT }, (_, i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < enemyHp ? "bg-[#7C3AED]" : "bg-black/12"}`} />
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="block w-full rounded-2xl bg-[#1E1B4B] shadow-md ring-1 ring-black/15"
        style={{ aspectRatio: `${LW} / ${LH}` }}
        aria-label="Sân đấu: người que đấu với Mực Quỷ"
      />

      {phase === "ready" && (
        <div className="rounded-2xl bg-[#F5F3FF] p-4 text-center ring-1 ring-[#7C3AED]/20">
          <p className="text-xs font-black uppercase tracking-widest text-[#6D28D9]">Kiếm Thư Pháp</p>
          <p className="mt-1 text-lg font-extrabold leading-snug text-[#17181C]">Viết đúng thứ tự nét của chữ Hán để chém Mực Quỷ!</p>
          {writable ? (
            <>
              <ul className="mx-auto mt-3 max-w-sm space-y-1.5 text-left text-base text-[#3B2A7A]">
                <li>• Đề cho nghĩa tiếng Việt, bạn viết chữ Hán đó bằng ngón tay.</li>
                <li>• Mỗi nét đúng là một nhát kiếm. Nét sai bị trừ thời gian.</li>
                <li>• Viết xong {ROUNDS_PER_BOUT} chữ trước khi hết giờ để hạ Mực Quỷ. Hết giờ mất 1 trong {START_HEARTS} mạng.</li>
              </ul>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <PinyinSwitch compact />
                <AutoSpeakSwitch />
                <button
                  type="button"
                  role="switch"
                  aria-checked={outline}
                  onClick={() => setOutline((v) => !v)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ring-1 ${outline ? "bg-[#EEF2FF] text-[#3730A3] ring-[#C7D2FE]" : "bg-[#FEF3C7] text-[#92400E] ring-[#FCD34D]"}`}
                >
                  Chữ mờ gợi ý: {outline ? "Bật" : "Tắt · khó ×1.5"}
                </button>
              </div>
              <button
                type="button"
                onClick={startGame}
                className="btn-3d btn-3d-green mt-4 inline-flex min-h-[52px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
              >
                <Play className="h-5 w-5" aria-hidden="true" /> Bắt đầu quyết đấu
              </button>
            </>
          ) : (
            <p className="mt-3 text-base text-[#3B2A7A]">Bộ từ này chưa đủ chữ đơn để viết. Hãy chọn bộ từ HSK khác.</p>
          )}
        </div>
      )}

      {playing && current && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFF7E6] px-4 py-2.5 ring-1 ring-[#F4B942]/40">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-wide text-[#B45309]">
                Chữ {Math.min(hud.round + 1, ROUNDS_PER_BOUT)}/{ROUNDS_PER_BOUT} · Viết chữ Hán có nghĩa
              </p>
              <p className="vi-text text-2xl font-extrabold leading-tight text-[#17181C]">{current.vietnamese}</p>
              <PinyinHint text={current.pinyin} className="mt-0.5 !text-base !font-bold text-[#4338CA]" />
            </div>
            <button
              type="button"
              onClick={() => void speakChinese(current.hanzi, 0.9)}
              aria-label="Nghe phát âm"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#D93829] shadow-xs ring-1 ring-black/10"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-black/10" aria-hidden="true">
            <div ref={timerBarRef} className="h-full w-full origin-left rounded-full bg-[#10B981]" style={{ transform: "scaleX(1)" }} />
          </div>
        </>
      )}

      <div className={`flex flex-col items-center gap-2 ${playing ? "" : "hidden"}`}>
        <div className="relative">
          <div ref={boardRef} className="mizige-grid touch-none overflow-hidden rounded-2xl border-2 border-[#7C3AED]/35 shadow-inner" style={{ width: BOARD, height: BOARD }} />
          {phase === "loading" && !loadError && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/70 text-base font-bold text-[#5A616E]">Đang tải nét chữ…</div>
          )}
          {loadError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white/92 p-4 text-center">
              <p className="text-base font-bold text-[#5A616E]">Không tải được dữ liệu nét của chữ này (kiểm tra mạng).</p>
              <button
                type="button"
                onClick={skipRound}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#17181C] px-5 text-base font-black text-white"
              >
                <SkipForward className="h-5 w-5" aria-hidden="true" /> Bỏ qua chữ này
              </button>
            </div>
          )}
        </div>
        <p
          className={`min-h-[28px] text-center text-lg font-black ${feedback ? (feedback.ok ? "text-[#0B6650]" : "text-[#B42619]") : "text-transparent"}`}
          aria-live="polite"
        >
          {feedback?.text ?? "…"}
        </p>
      </div>

      {phase === "over" && summary && (
        <div className="rounded-2xl bg-[#0F172A] p-4 text-center text-white">
          <p className={`text-sm font-black uppercase tracking-widest ${summary.victory ? "text-[#86EFAC]" : "text-[#FCA5A5]"}`}>
            {summary.victory ? "Hạ gục Mực Quỷ!" : "Mực Quỷ thắng"}
          </p>
          <p className="font-mono-code mt-1 text-5xl font-black text-[#FDE047]">{summary.score}</p>
          <p className="mt-1 text-sm font-bold text-white/85">{summary.newBest ? "🏆 Kỷ lục mới!" : `Kỷ lục: ${summary.best}`}</p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-2xl font-black">
                {summary.done}/{ROUNDS_PER_BOUT}
              </span>
              <span className="text-xs text-white/75">Chữ viết xong</span>
            </li>
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-2xl font-black">{summary.totalMistakes}</span>
              <span className="text-xs text-white/75">Nét sai</span>
            </li>
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-2xl font-black">x{summary.bestCombo}</span>
              <span className="text-xs text-white/75">Combo cao nhất</span>
            </li>
          </ul>
          <button
            type="button"
            onClick={startGame}
            className="btn-3d btn-3d-green mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" /> Đấu lại
          </button>
        </div>
      )}
      <p className="text-center text-xs text-[#5A616E]">Kỷ lục của bạn: {best}</p>
    </div>
  );
}
