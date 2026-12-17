import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, Heart, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakAnswer } from "../lib/audioPref";
import { speakChinese } from "../lib/speechEngine";
import { playSfxCorrect, playSfxTick, playSfxVictory, playSfxWrong } from "../lib/gameSfx";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import {
  BURN_AFTER_SEC,
  COOK_SEC,
  SEATS,
  SHELF_SIZE,
  SHIFT_CUSTOMERS,
  START_HEARTS,
  createKitchen,
  pickTile,
  shortMeaning,
  step,
  takeBurner,
  tapSeat,
  xpForOrder,
  type KEvent,
  type Kitchen,
} from "../lib/chaosKitchen";
import { AutoSpeakSwitch, PinyinHint, PinyinSwitch } from "./LearnerControls";

export interface ChaosKitchenGameProps {
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onFinish?: (victory: boolean, score: number) => void;
}

const BEST_KEY = "hanngu-chaoskitchen-best-v1";
const FACES = ["😀", "👵", "🧑‍🦱", "🤠", "👨‍🦳", "👧", "🧔", "👩‍🦰"];

type Phase = "ready" | "playing" | "paused" | "over";

interface Summary {
  victory: boolean;
  score: number;
  best: number;
  newBest: boolean;
  served: number;
  bestCombo: number;
  wrongPicks: number;
  burns: number;
  missed: VocabCard[];
}
interface Pop {
  id: number;
  seat: number;
  text: string;
  good: boolean;
}

function storedBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function hanziSize(text: string): string {
  return Array.from(text).length >= 3 ? "text-2xl" : "text-3xl";
}

export default function ChaosKitchenGame({ pool, allCards, getCardStatus, onCorrect, onWrong, onFinish }: ChaosKitchenGameProps) {
  const [showPinyin] = useShowPinyin();
  const showRef = useRef(showPinyin);
  showRef.current = showPinyin;

  const poolRef = useRef(pool);
  poolRef.current = pool;
  const allRef = useRef(allCards);
  allRef.current = allCards;
  const statusRef = useRef(getCardStatus);
  statusRef.current = getCardStatus;
  const cbRef = useRef({ onCorrect, onWrong, onFinish });
  cbRef.current = { onCorrect, onWrong, onFinish };

  const kRef = useRef<Kitchen | null>(null);
  const phaseRef = useRef<Phase>("ready");
  const missedRef = useRef<Map<string, VocabCard>>(new Map());
  const timersRef = useRef<number[]>([]);
  const seatBars = useRef<(HTMLElement | null)[]>([]);
  const burnerBars = useRef<(HTMLElement | null)[]>([]);
  const popId = useRef(1);

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [, setTick] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [tileFlash, setTileFlash] = useState<{ idx: number; kind: "ok" | "bad" | "hint" } | null>(null);
  const [burnerShake, setBurnerShake] = useState(false);
  const [pops, setPops] = useState<Pop[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [best, setBest] = useState(storedBest);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const rerender = useCallback(() => setTick((t) => (t + 1) % 1_000_000), []);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const addPop = useCallback(
    (seat: number, text: string, good: boolean) => {
      const id = popId.current++;
      setPops((p) => [...p, { id, seat, text, good }]);
      later(() => setPops((p) => p.filter((x) => x.id !== id)), 1100);
    },
    [later]
  );
  const flashTile = useCallback(
    (idx: number, kind: "ok" | "bad" | "hint", ms = 600) => {
      setTileFlash({ idx, kind });
      later(() => setTileFlash((f) => (f && f.idx === idx && f.kind === kind ? null : f)), ms);
    },
    [later]
  );

  const finish = useCallback(
    (victory: boolean) => {
      const k = kRef.current;
      if (!k) return;
      const prev = storedBest();
      const newBest = k.score > prev;
      if (newBest) {
        try {
          localStorage.setItem(BEST_KEY, String(k.score));
        } catch {
          /* bỏ qua */
        }
      }
      const bestNow = Math.max(prev, k.score);
      setBest(bestNow);
      setSummary({
        victory,
        score: k.score,
        best: bestNow,
        newBest,
        served: k.served,
        bestCombo: k.bestCombo,
        wrongPicks: k.wrongPicks,
        burns: k.burns,
        missed: Array.from(missedRef.current.values()).slice(0, 8),
      });
      setPhase("over");
      if (victory) playSfxVictory();
      cbRef.current.onFinish?.(victory, k.score);
    },
    [setPhase]
  );

  const playOrderAudio = useCallback(
    (seat: number, delayMs: number) => {
      const run = () => {
        const k = kRef.current;
        const c = k?.seats[seat];
        if (!k || !c || c.kind !== "listen" || c.state !== "waiting" || k.focus !== seat || phaseRef.current !== "playing") return;
        void speakChinese(c.card.hanzi, 0.9);
      };
      if (delayMs <= 0) run();
      else later(run, delayMs);
    },
    [later]
  );

  const handle = useCallback(
    (events: KEvent[], fromPlayer: boolean) => {
      const k = kRef.current;
      if (!k || events.length === 0) return;
      for (const e of events) {
        switch (e.type) {
          case "focus":
            playOrderAudio(e.seat, fromPlayer && events.length === 1 ? 0 : 1400);
            break;
          case "pick-ok": {
            playSfxCorrect(Math.max(1, k.combo));
            cbRef.current.onCorrect(e.card, xpForOrder(e.kind), `Quán ăn · ${e.card.hanzi} · +${xpForOrder(e.kind)} XP`);
            speakAnswer(e.card.hanzi, 0.9);
            const idx = k.shelf.findIndex((t) => t.id === e.card.id);
            if (idx >= 0) flashTile(idx, "ok");
            setFeedback({ text: `Đúng rồi! ${e.card.hanzi} · ${e.card.pinyin}. Món vào bếp ${e.burner + 1}.`, good: true });
            break;
          }
          case "pick-wrong": {
            playSfxWrong();
            cbRef.current.onWrong(e.order);
            missedRef.current.set(e.order.id, e.order);
            speakAnswer(e.order.hanzi, 0.9);
            const wrongIdx = k.shelf.findIndex((t) => t.id === e.tapped.id);
            if (wrongIdx >= 0) flashTile(wrongIdx, "bad");
            const rightIdx = k.shelf.findIndex((t) => t.id === e.order.id);
            if (rightIdx >= 0) later(() => flashTile(rightIdx, "hint", 1400), 250);
            addPop(e.seat, "Sai món!", false);
            setFeedback({ text: `Chưa đúng. Khách gọi ${e.order.hanzi} · ${e.order.pinyin}.`, good: false });
            break;
          }
          case "no-burner":
            setBurnerShake(true);
            later(() => setBurnerShake(false), 500);
            setFeedback({ text: "Hai bếp đang bận. Bưng món chín ra trước.", good: false });
            break;
          case "no-order":
            setFeedback({ text: k.seats.some(Boolean) ? "Chạm vào một khách đang chờ để chọn món." : "Chưa có khách. Chờ một chút.", good: false });
            break;
          case "ready":
            playSfxTick();
            break;
          case "serve":
            playSfxCorrect(Math.max(1, k.combo));
            addPop(e.seat, `+${e.points}`, true);
            setFeedback({ text: `Khách hài lòng! +${e.points}${k.combo >= 3 ? ` · combo x${k.combo}` : ""}`, good: true });
            break;
          case "burn":
            playSfxWrong();
            setBurnerShake(true);
            later(() => setBurnerShake(false), 500);
            setFeedback({ text: `Cháy mất rồi! Chạm bếp ${e.burner + 1} để dọn, khách phải chờ lại.`, good: false });
            break;
          case "clear":
            playSfxTick();
            break;
          case "leave":
            playSfxWrong();
            addPop(e.seat, "Bỏ về!", false);
            if (!e.knew) {
              cbRef.current.onWrong(e.card);
              missedRef.current.set(e.card.id, e.card);
            }
            speakAnswer(e.card.hanzi, 0.9);
            setFeedback({ text: `Khách bỏ về! Món đó là ${e.card.hanzi} · ${e.card.pinyin} (${shortMeaning(e.card, 24)}).`, good: false });
            break;
          case "end":
            later(() => finish(e.victory), e.victory ? 700 : 900);
            break;
          default:
            break;
        }
      }
      rerender();
    },
    [addPop, finish, flashTile, later, playOrderAudio, rerender]
  );

  const startGame = useCallback(() => {
    const k = createKitchen(poolRef.current, allRef.current, statusRef.current);
    if (k.shelf.length < SHELF_SIZE) return;
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    missedRef.current = new Map();
    kRef.current = k;
    setSummary(null);
    setFeedback(null);
    setPops([]);
    setTileFlash(null);
    setPhase("playing");
    rerender();
  }, [rerender, setPhase]);

  // Vòng lặp chính: requestAnimationFrame, thanh kiên nhẫn và thanh nấu cập nhật trực tiếp trên DOM
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = kRef.current;
      if (k && phaseRef.current === "playing" && !k.over) {
        k.hard = !showRef.current;
        handle(step(k, dt), false);
        k.seats.forEach((c, i) => {
          const el = seatBars.current[i];
          if (!el) return;
          const r = c ? Math.max(0, Math.min(1, c.patience / c.maxPatience)) : 0;
          el.style.transform = `scaleX(${r.toFixed(4)})`;
          el.style.background = r < 0.25 ? "#EF4444" : r < 0.55 ? "#F59E0B" : "#10B981";
        });
        k.burners.forEach((b, i) => {
          const el = burnerBars.current[i];
          if (!el) return;
          if (b.state === "cooking") {
            el.style.transform = `scaleX(${Math.min(1, b.t / COOK_SEC).toFixed(4)})`;
            el.style.background = "#F59E0B";
          } else if (b.state === "ready") {
            const r = Math.max(0, 1 - b.t / BURN_AFTER_SEC);
            el.style.transform = `scaleX(${r.toFixed(4)})`;
            el.style.background = r < 0.4 ? "#EF4444" : "#10B981";
          } else {
            el.style.transform = "scaleX(0)";
          }
        });
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [handle]);

  // Tự tạm dừng khi rời tab
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && phaseRef.current === "playing") setPhase("paused");
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [setPhase]);

  useEffect(
    () => () => {
      for (const id of timersRef.current) window.clearTimeout(id);
    },
    []
  );

  const act = (fn: (k: Kitchen) => KEvent[]) => {
    const k = kRef.current;
    if (!k || phaseRef.current !== "playing") return;
    k.hard = !showRef.current;
    handle(fn(k), true);
  };

  const k = kRef.current;
  const playing = phase === "playing" || phase === "paused";
  const ready = !k || k.shelf.length >= SHELF_SIZE;

  return (
    <div className="studio-card flex flex-col gap-3 rounded-3xl p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5" aria-label={`${k?.hearts ?? START_HEARTS} tim uy tín`}>
          {Array.from({ length: START_HEARTS }, (_, i) => (
            <Heart key={i} className={`h-7 w-7 ${i < (k?.hearts ?? START_HEARTS) ? "fill-[#FB7185] text-[#FB7185]" : "text-black/15"}`} aria-hidden="true" />
          ))}
        </div>
        <span className="font-mono-code rounded-full bg-[#EEF2FF] px-3 py-1 text-base font-black text-[#3730A3]">{k?.score ?? 0}</span>
        <span className="text-sm font-extrabold text-[#5A616E]">
          Khách {Math.min(k?.resolved ?? 0, SHIFT_CUSTOMERS)}/{SHIFT_CUSTOMERS}
        </span>
        {playing && (
          <button
            type="button"
            onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}
            aria-label={phase === "paused" ? "Tiếp tục" : "Tạm dừng"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#464D59] shadow-xs ring-1 ring-black/10"
          >
            {phase === "paused" ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
          </button>
        )}
      </div>

      {phase === "ready" && (
        <div className="rounded-2xl bg-[#FFF7ED] p-4 text-center ring-1 ring-[#F97316]/25">
          <p className="text-xs font-black uppercase tracking-widest text-[#C2410C]">Quán Ăn Hỗn Loạn</p>
          <p className="mt-1 text-lg font-extrabold leading-snug text-[#17181C]">Nghe hoặc đọc món khách gọi, lấy đúng nguyên liệu chữ Hán, nấu và bưng ra kịp lúc!</p>
          {ready ? (
            <>
              <ol className="mx-auto mt-3 max-w-sm space-y-1.5 text-left text-base text-[#7C2D12]">
                <li>1. Khách gọi món bằng nghĩa tiếng Việt hoặc bằng giọng đọc. Chạm khách để chọn hoặc nghe lại.</li>
                <li>2. Chạm đúng chữ Hán trên kệ. Chọn sai thì tay bị khựng, khách bớt kiên nhẫn.</li>
                <li>3. Món tự vào bếp. Khi chín, chạm bếp để bưng. Để quá lâu sẽ cháy!</li>
                <li>
                  4. Phục vụ {SHIFT_CUSTOMERS} khách. Khách chờ quá lâu bỏ về thì mất 1 trong {START_HEARTS} tim.
                </li>
              </ol>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <PinyinSwitch compact />
                <AutoSpeakSwitch />
              </div>
              <p className="mt-2 text-sm text-[#9A3412]">Tắt pinyin thì điểm nhân 1,5.</p>
              <button
                type="button"
                onClick={startGame}
                className="btn-3d btn-3d-green mt-4 inline-flex min-h-[52px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
              >
                <Play className="h-5 w-5" aria-hidden="true" /> Mở cửa quán
              </button>
            </>
          ) : (
            <p className="mt-3 text-base text-[#7C2D12]">Bộ từ này chưa đủ từ ngắn. Hãy chọn bộ từ HSK khác.</p>
          )}
        </div>
      )}

      {playing && k && (
        <div className="relative flex flex-col gap-3">
          <p
            className={`min-h-[26px] text-center text-base font-black ${feedback ? (feedback.good ? "text-[#0B6650]" : "text-[#B42619]") : "text-[#5A616E]"}`}
            aria-live="polite"
          >
            {feedback?.text ?? "Chạm vào khách để chọn món"}
          </p>

          {/* Khách */}
          <div className="flex flex-col gap-2" aria-label="Khách hàng">
            {Array.from({ length: SEATS }, (_, seat) => {
              const c = k.seats[seat];
              const focused = k.focus === seat && !!c && c.state === "waiting";
              const seatPops = pops.filter((p) => p.seat === seat);
              return (
                <div key={seat} className="relative">
                  {c ? (
                    <button
                      type="button"
                      onClick={() => act((kk) => tapSeat(kk, seat))}
                      className={`relative flex min-h-[76px] w-full items-center gap-3 overflow-hidden rounded-2xl px-3 py-2 pb-3 text-left ring-2 transition ${
                        focused ? "bg-[#FFF7E6] ring-[#F59E0B]" : c.state === "cooking" ? "bg-[#ECFDF5] ring-[#10B981]/40" : "bg-white ring-black/10"
                      }`}
                    >
                      <span className="text-4xl leading-none" aria-hidden="true">
                        {FACES[c.face % FACES.length]}
                      </span>
                      <span className="min-w-0 flex-1">
                        {c.state === "waiting" ? (
                          c.kind === "listen" ? (
                            <span className="flex items-center gap-2 text-xl font-extrabold text-[#17181C]">
                              <Volume2 className="h-6 w-6 shrink-0 text-[#D93829]" aria-hidden="true" />
                              <span className="leading-tight">
                                Nghe món
                                <span className="block text-xs font-bold text-[#5A616E]">Chạm để nghe lại</span>
                              </span>
                            </span>
                          ) : (
                            <span className="vi-text block text-xl font-extrabold leading-tight text-[#17181C]">{shortMeaning(c.card)}</span>
                          )
                        ) : (
                          <span className="flex items-center gap-2">
                            <span className="text-3xl font-black text-[#17181C]">{c.card.hanzi}</span>
                            <span className="text-sm font-extrabold leading-tight text-[#0B6650]">
                              {c.burner !== null && k.burners[c.burner].state === "ready" ? "Chín rồi! Chạm để bưng" : `Đang nấu ở bếp ${(c.burner ?? 0) + 1}`}
                            </span>
                          </span>
                        )}
                      </span>
                      <span className="absolute inset-x-0 bottom-0 h-2 bg-black/8" aria-hidden="true">
                        <span
                          ref={(el) => {
                            seatBars.current[seat] = el;
                          }}
                          className="block h-full w-full origin-left bg-[#10B981]"
                        />
                      </span>
                    </button>
                  ) : (
                    <div className="flex min-h-[76px] items-center justify-center rounded-2xl border-2 border-dashed border-black/12 text-sm font-bold text-[#9AA1AD]">Ghế trống</div>
                  )}
                  {seatPops.map((p) => (
                    <span
                      key={p.id}
                      className={`pointer-events-none absolute right-3 top-1 animate-bounce text-2xl font-black drop-shadow ${p.good ? "text-[#0F8B6D]" : "text-[#DC2626]"}`}
                    >
                      {p.text}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Bếp */}
          <div className={`grid grid-cols-2 gap-2 ${burnerShake ? "animate-pulse" : ""}`} aria-label="Bếp">
            {k.burners.map((b, i) => (
              <button
                key={i}
                type="button"
                onClick={() => act((kk) => takeBurner(kk, i))}
                className={`relative flex min-h-[84px] flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl px-2 pb-3 pt-1.5 ring-2 transition ${
                  b.state === "ready"
                    ? "bg-[#FEF3C7] ring-[#F59E0B] shadow-md"
                    : b.state === "burnt"
                      ? "bg-[#FEE2E2] ring-[#EF4444]"
                      : b.state === "cooking"
                        ? "bg-[#FFF7ED] ring-[#FDBA74]"
                        : "bg-[#F3F4F6] ring-black/10"
                }`}
              >
                <span className="text-[11px] font-black uppercase tracking-wide text-[#5A616E]">Bếp {i + 1}</span>
                {b.state === "empty" && <span className="text-base font-bold text-[#9AA1AD]">Trống</span>}
                {(b.state === "cooking" || b.state === "ready") && b.card && (
                  <>
                    <span className="text-3xl font-black leading-none text-[#17181C]">{b.card.hanzi}</span>
                    <span className={`text-xs font-extrabold ${b.state === "ready" ? "text-[#B45309]" : "text-[#C2410C]"}`}>
                      {b.state === "ready" ? "Chín! Chạm để bưng" : "Đang nấu…"}
                    </span>
                  </>
                )}
                {b.state === "burnt" && (
                  <>
                    <span className="text-2xl leading-none" aria-hidden="true">
                      💨
                    </span>
                    <span className="text-xs font-extrabold text-[#B91C1C]">Cháy! Chạm để dọn</span>
                  </>
                )}
                <span className="absolute inset-x-0 bottom-0 h-2 bg-black/8" aria-hidden="true">
                  <span
                    ref={(el) => {
                      burnerBars.current[i] = el;
                    }}
                    className="block h-full w-full origin-left"
                    style={{ transform: "scaleX(0)" }}
                  />
                </span>
              </button>
            ))}
          </div>

          {/* Kệ nguyên liệu */}
          <div>
            <p className="mb-1.5 flex items-center gap-1 text-xs font-black uppercase tracking-wide text-[#5A616E]">
              <Flame className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" /> Kệ nguyên liệu
              {k.combo >= 2 && <span className="ml-auto rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[#B45309]">combo x{k.combo}</span>}
            </p>
            <div className="grid grid-cols-4 gap-1.5" aria-label="Kệ nguyên liệu">
              {k.shelf.map((t, i) => {
                const f = tileFlash && tileFlash.idx === i ? tileFlash.kind : null;
                return (
                  <button
                    key={`${i}-${t.id}`}
                    type="button"
                    onClick={() => act((kk) => pickTile(kk, i))}
                    className={`flex min-h-[80px] flex-col items-center justify-center rounded-xl px-0.5 py-1 text-center ring-2 transition active:scale-95 ${
                      f === "ok"
                        ? "bg-[#D1FAE5] ring-[#10B981]"
                        : f === "bad"
                          ? "animate-pulse bg-[#FEE2E2] ring-[#EF4444]"
                          : f === "hint"
                            ? "bg-[#DBEAFE] ring-[#3B82F6]"
                            : k.lock > 0
                              ? "bg-[#F3F4F6] opacity-60 ring-black/10"
                              : "bg-white ring-black/12"
                    }`}
                  >
                    <span className={`${hanziSize(t.hanzi)} font-black leading-none tracking-tight text-[#17181C]`}>{t.hanzi}</span>
                    <PinyinHint text={t.pinyin} className="mt-1 !text-xs text-[#4338CA]" />
                  </button>
                );
              })}
            </div>
          </div>

          {phase === "paused" && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white/92 p-4 text-center">
              <p className="text-xl font-extrabold text-[#17181C]">Tạm dừng</p>
              <button
                type="button"
                onClick={() => setPhase("playing")}
                className="btn-3d btn-3d-green inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
              >
                <Play className="h-5 w-5" aria-hidden="true" /> Tiếp tục
              </button>
            </div>
          )}
        </div>
      )}

      {phase === "over" && summary && (
        <div className="rounded-2xl bg-[#1C1917] p-4 text-center text-white">
          <p className={`text-sm font-black uppercase tracking-widest ${summary.victory ? "text-[#86EFAC]" : "text-[#FCA5A5]"}`}>
            {summary.victory ? "Ca làm hoàn thành!" : "Quán đóng cửa vì mất uy tín"}
          </p>
          <p className="font-mono-code mt-1 text-5xl font-black text-[#FDE047]">{summary.score}</p>
          <p className="mt-1 text-sm font-bold text-white/85">{summary.newBest ? "🏆 Kỷ lục mới!" : `Kỷ lục: ${summary.best}`}</p>
          <ul className="mt-3 grid grid-cols-4 gap-1.5">
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-xl font-black">
                {summary.served}/{SHIFT_CUSTOMERS}
              </span>
              <span className="text-[11px] text-white/75">Đã phục vụ</span>
            </li>
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-xl font-black">x{summary.bestCombo}</span>
              <span className="text-[11px] text-white/75">Combo</span>
            </li>
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-xl font-black">{summary.wrongPicks}</span>
              <span className="text-[11px] text-white/75">Chọn sai</span>
            </li>
            <li className="rounded-xl bg-white/12 px-1 py-2">
              <span className="font-mono-code block text-xl font-black">{summary.burns}</span>
              <span className="text-[11px] text-white/75">Cháy</span>
            </li>
          </ul>
          {summary.missed.length > 0 && (
            <div className="mt-3 text-left">
              <p className="mb-1.5 text-xs font-black uppercase tracking-wide text-white/70">Từ cần ôn lại</p>
              <ul className="flex flex-wrap gap-2">
                {summary.missed.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => void speakChinese(c.hanzi, 0.9)}
                      className="flex flex-col items-start rounded-xl bg-white/12 px-3 py-1.5 text-left"
                      aria-label={`Nghe ${c.hanzi}`}
                    >
                      <span className="text-2xl font-black leading-tight">{c.hanzi}</span>
                      <span className="font-mono-code text-xs text-[#C7D2FE]">{c.pinyin}</span>
                      <span className="vi-text text-xs text-white/80">{shortMeaning(c, 22)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={startGame}
            className="btn-3d btn-3d-green mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" /> Mở ca mới
          </button>
        </div>
      )}
      <p className="text-center text-xs text-[#5A616E]">Kỷ lục của bạn: {best}</p>
    </div>
  );
}
