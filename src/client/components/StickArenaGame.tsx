import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Flame, Lock, Pause, Play, RotateCcw, Star, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { playSfxBossHit, playSfxCorrect, playSfxLaser, playSfxTick, playSfxVictory, playSfxWrong } from "../lib/gameSfx";
import {
  BOTS,
  DODGE_WINDOW,
  PLAYER_MAX_HP,
  answer as simAnswer,
  createSim,
  dodge as simDodge,
  drainEvents,
  requiredDodge,
  step as simStep,
  winBonusXp,
  type BotConfig,
  type DodgeKind,
  type Sim,
  type SimEvent,
} from "../lib/stickFight";
import {
  GROUND,
  LH,
  LW,
  THEMES,
  drawBackground,
  drawFighter,
  drawSlash,
  poseFor,
  type Anim,
  type Fighter,
  type Hat,
} from "../lib/stickRender";
import { buildQuestion, KIND_LABEL, type Bot, type Option, type Question } from "./CampaignGame";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";
import { useShowPinyin } from "../lib/useLearnerPrefs";

export interface StickArenaGameProps {
  /** Bộ từ đang chọn ở màn chọn game. */
  pool: VocabCard[];
  /** Toàn bộ từ (dự phòng khi bộ từ quá ít). */
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onEarnXp: (xp: number, message: string) => void;
  /** Sao đã lưu (đồng bộ D1 qua progress). */
  stars?: Record<string, number>;
  onStars?: (key: string, stars: number) => void;
  onFinish?: (victory: boolean) => void;
}

const STORAGE_KEY = "hanngu-stickarena-v1";
const HATS: Record<string, Hat> = {
  "tieu-moc": "leaf",
  "kiem-khach": "straw",
  "thieu-lam": "bald",
  "nhan-gia": "ninja",
  "dai-su": "beard",
};
const PLAYER_X = 235;
const BOT_X = 405;
const MIN_CARDS = 8;
/** Phóng to người que cho dễ nhìn trên màn hình nhỏ. */
const FIGHTER_SCALE = 1.14;

type StarMap = Record<string, number>;
const starKey = (b: BotConfig) => `stick-${b.id}`;

function loadStars(): StarMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StarMap) : {};
  } catch {
    return {};
  }
}
function saveStars(m: StarMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
  } catch {
    // bộ nhớ đầy / chế độ riêng tư: bỏ qua, sao vẫn được lưu lên D1
  }
}

interface FightResult {
  win: boolean;
  stars: number;
  xp: number;
  first: boolean;
  hpLeft: number;
  bestCombo: number;
  dodges: number;
  hits: number;
  supers: number;
  strikes: number;
  wrongs: number;
  seconds: number;
  missed: VocabCard[];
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

function setAnim(f: Fighter, anim: Anim, dur: number, t = 0) {
  f.anim = anim;
  f.dur = dur;
  f.t = t;
}

function botFighter(cfg: BotConfig): Fighter {
  return makeFighter({
    x: BOT_X,
    facing: -1,
    scale: cfg.scale * FIGHTER_SCALE,
    color: cfg.color,
    accent: cfg.accent,
    weapon: cfg.weapon,
    hat: HATS[cfg.id] ?? "bald",
  });
}

const playerFighter = (): Fighter => makeFighter({ x: PLAYER_X, facing: 1, scale: FIGHTER_SCALE, color: "#1E293B", accent: "#F59E0B", hat: "band" });

// ───────────────────────── xem trước đối thủ (màn chọn) ─────────────────────────
function BotPreview({ cfg, locked }: { cfg: BotConfig; locked: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = 64;
    const H = 72;
    c.width = W * dpr;
    c.height = H * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const k = 0.4 / cfg.scale;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W / 2 - BOT_X * k), dpr * (H - 6 - GROUND * k));
    const f = botFighter(cfg);
    f.x = BOT_X;
    f.facing = -1;
    drawFighter(ctx, f, 0.4);
  }, [cfg]);
  return <canvas ref={ref} className={`h-[72px] w-16 ${locked ? "opacity-30 grayscale" : ""}`} aria-hidden="true" />;
}

// ───────────────────────── trận đấu ─────────────────────────
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
interface FloatText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  hanzi?: boolean;
}
interface Ring {
  x: number;
  y: number;
  r: number;
  max: number;
  life: number;
  total: number;
  color: string;
}
interface Vis {
  time: number;
  shake: number;
  hitstop: number;
  slow: number;
  player: Fighter;
  bot: Fighter;
  particles: Particle[];
  texts: FloatText[];
  rings: Ring[];
  impact: { at: number; dmg: number; isSuper: boolean; word: VocabCard } | null;
  big: { text: string; sub: string; tag?: string; t: number; dur: number } | null;
  countdown: number;
  started: boolean;
  endAt: number | null;
  attackKind: "high" | "low" | null;
}

interface FightProps {
  cfg: BotConfig;
  botIndex: number;
  cards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onEnd: (r: { win: boolean; sim: Sim; missed: VocabCard[] }) => void;
  onQuit: () => void;
}

function StickFight({ cfg, botIndex, cards, autoAudio, getCardStatus, onCorrect, onWrong, onEnd, onQuit }: FightProps) {
  const [showPinyin] = useShowPinyin();
  const simRef = useRef<Sim | null>(null);
  if (!simRef.current) simRef.current = createSim(cfg);
  const visRef = useRef<Vis | null>(null);
  if (!visRef.current) {
    visRef.current = {
      time: 0,
      shake: 0,
      hitstop: 0,
      slow: 0,
      player: playerFighter(),
      bot: botFighter(cfg),
      particles: [],
      texts: [],
      rings: [],
      impact: null,
      big: null,
      countdown: 2.4,
      started: false,
      endAt: null,
      attackKind: null,
    };
  }
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const recentRef = useRef<Set<string>>(new Set());
  const missedRef = useRef<Map<string, VocabCard>>(new Map());
  const qStartRef = useRef(0);
  const lockedRef = useRef(true);
  const pausedRef = useRef(false);
  const endedRef = useRef(false);
  const doneRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const qRef = useRef<Question | null>(null);
  const strikeCountRef = useRef(0);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  const botAdapter = useMemo<Bot>(
    () => ({ id: cfg.id, name: cfg.name, emoji: "", tagline: "", replyMs: [0, 0], accuracy: 1, kinds: cfg.kinds }),
    [cfg]
  );

  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [locked, setLocked] = useState(true);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [hud, setHud] = useState({ php: PLAYER_MAX_HP, bhp: cfg.hp, combo: 0, rage: false });
  const [attackHint, setAttackHint] = useState<"high" | "low" | null>(null);
  const [urgent, setUrgent] = useState(false);

  // ── câu hỏi ──
  const nextQuestion = useCallback(() => {
    const nq = buildQuestion(cards, 2 + botIndex * 2, botAdapter, getCardStatus, recentRef.current);
    qRef.current = nq;
    setQ(nq);
    setPicked(null);
    setMsg(null);
    lockedRef.current = false;
    setLocked(false);
    qStartRef.current = performance.now();
    if (nq && nq.kind === "listen") void speakChinese(nq.card.hanzi, 0.85);
  }, [cards, botIndex, botAdapter, getCardStatus]);

  // ── hiệu ứng ──
  const burst = useCallback((x: number, y: number, n: number, color: string, speed: number) => {
    const v = visRef.current!;
    for (let i = 0; i < n && v.particles.length < 140; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      v.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - speed * 0.25, life: 0.45 + Math.random() * 0.35, max: 0.8, color, size: 2 + Math.random() * 3 });
    }
  }, []);
  const floatText = useCallback((text: string, x: number, y: number, color: string, size: number, hanzi = false) => {
    const v = visRef.current!;
    if (v.texts.length > 18) v.texts.shift();
    v.texts.push({ text, x, y, vy: -46, life: 1, max: 1, color, size, hanzi });
  }, []);
  const ring = useCallback((x: number, y: number, color: string, max: number) => {
    visRef.current!.rings.push({ x, y, r: 6, max, life: 0.4, total: 0.4, color });
  }, []);

  const handleEvents = useCallback(
    (events: SimEvent[]) => {
      const v = visRef.current!;
      const sim = simRef.current!;
      for (const e of events) {
        switch (e.type) {
          case "telegraph": {
            setAnim(v.bot, e.kind === "high" ? "windupHigh" : "windupLow", e.windup);
            v.attackKind = e.kind;
            setAttackHint(e.kind);
            break;
          }
          case "botStrike": {
            setAnim(v.bot, e.kind === "high" ? "strikeHigh" : "strikeLow", 0.26);
            v.attackKind = null;
            setAttackHint(null);
            setUrgent(false);
            break;
          }
          case "hit": {
            setAnim(v.player, "hit", 0.4);
            v.player.flash = 1;
            v.shake = Math.max(v.shake, 9);
            const hx = PLAYER_X;
            const hy = GROUND - 88;
            burst(hx, hy, 14, "#FCA5A5", 230);
            ring(hx, hy, "#EF4444", 52);
            floatText(`-${e.dmg}`, hx, hy - 24, "#EF4444", 30);
            playSfxWrong();
            setHud((h) => ({ ...h, php: sim.player.hp, combo: 0 }));
            break;
          }
          case "dodge": {
            const p = v.player;
            const kind: DodgeKind = e.with;
            setAnim(p, kind === "jump" ? "jump" : "duck", DODGE_WINDOW, 0.4 * DODGE_WINDOW);
            setAnim(v.bot, "stumble", 0.55);
            floatText("NÉ ĐƯỢC!", PLAYER_X + 10, GROUND - 205, "#0F8B6D", 26);
            burst(PLAYER_X + 30, GROUND - 70, 10, "#86EFAC", 170);
            playSfxTick();
            break;
          }
          case "whiff": {
            if (v.player.anim === "jump" || v.player.anim === "duck") setAnim(v.player, "idle", 0);
            break;
          }
          case "wrong": {
            floatText(`-${e.hpLost}`, PLAYER_X + 34, GROUND - 170, "#F59E0B", 22);
            setHud((h) => ({ ...h, php: sim.player.hp, combo: 0 }));
            break;
          }
          case "playerStrike": {
            strikeCountRef.current += 1;
            const p = v.player;
            if (e.isSuper) setAnim(p, "super", 0.64);
            else if (strikeCountRef.current % 2 === 0) setAnim(p, "kick", 0.36);
            else setAnim(p, "punch", 0.3);
            const impactDelay = e.isSuper ? 0.32 : 0.14;
            v.impact = { at: v.time + impactDelay, dmg: e.dmg, isSuper: e.isSuper, word: qRef.current!.card };
            p.aura = Math.min(1, sim.combo / 5);
            setHud((h) => ({ ...h, combo: sim.combo }));
            if (e.isSuper) {
              v.big = { text: qRef.current!.card.hanzi, sub: `${qRef.current!.card.pinyin} · ${qRef.current!.card.vietnamese}`, tag: "SIÊU CHIÊU!", t: 0, dur: 1.1 };
            } else if (e.combo >= 2) {
              floatText(`x${e.combo}`, PLAYER_X - 50, GROUND - 122, "#F59E0B", 24);
            }
            if (e.perfect && !e.isSuper) floatText("NÉ HOÀN HẢO +", PLAYER_X - 6, GROUND - 190, "#0F8B6D", 18);
            break;
          }
          case "rage": {
            v.bot.rage = true;
            v.shake = Math.max(v.shake, 7);
            floatText("PHẪN NỘ!", BOT_X, GROUND - 190, "#DC2626", 30);
            ring(BOT_X, GROUND - 90, "#DC2626", 90);
            setHud((h) => ({ ...h, rage: true }));
            break;
          }
          case "win":
          case "lose": {
            endedRef.current = true;
            lockedRef.current = true;
            setLocked(true);
            v.endAt = v.time + 1.9;
            break;
          }
        }
      }
    },
    [burst, floatText, ring]
  );

  // ── trả lời ──
  const choose = useCallback(
    (o: Option) => {
      const cur = qRef.current;
      const v = visRef.current!;
      const sim = simRef.current!;
      if (!cur || lockedRef.current || !v.started || endedRef.current || pausedRef.current) return;
      lockedRef.current = true;
      setLocked(true);
      setPicked(o.key);
      const elapsed = performance.now() - qStartRef.current;
      const ok = o.correct;
      if (ok) {
        simAnswer(sim, true, elapsed);
        handleEvents(drainEvents(sim));
        onCorrect(cur.card, 6, `Võ Đài · ${cur.card.hanzi}`);
        playSfxCorrect(sim.combo);
        setMsg({ ok: true, text: `${cur.card.hanzi} · ${cur.card.pinyin} · ${cur.card.vietnamese}` });
      } else {
        simAnswer(sim, false, elapsed);
        handleEvents(drainEvents(sim));
        onWrong(cur.card);
        missedRef.current.set(cur.card.id, cur.card);
        const right = cur.options.find((x) => x.correct);
        setMsg({ ok: false, text: `Đáp án: ${right?.label ?? ""} — ${cur.card.hanzi} (${cur.card.pinyin})` });
      }
      // Đọc đáp án ĐÚNG sau khi chọn (cả khi chọn sai) để người học nghe được cách đọc.
      if (autoAudio) void speakChinese(cur.card.hanzi, 0.9);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(
        () => {
          if (endedRef.current) return;
          nextQuestion();
        },
        ok ? 480 : 1500
      );
    },
    [autoAudio, handleEvents, nextQuestion, onCorrect, onWrong]
  );
  const chooseRef = useRef(choose);
  useEffect(() => {
    chooseRef.current = choose;
  }, [choose]);

  const doDodge = useCallback((kind: DodgeKind) => {
    const v = visRef.current!;
    if (!v.started || endedRef.current || pausedRef.current) return;
    if (simDodge(simRef.current!, kind)) setAnim(v.player, kind === "jump" ? "jump" : "duck", DODGE_WINDOW);
  }, []);

  const togglePause = useCallback(() => {
    if (!visRef.current!.started || endedRef.current) return;
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    if (!next) qStartRef.current = performance.now();
  }, []);

  // ── vòng lặp chính (requestAnimationFrame) ──
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const theme = THEMES[botIndex % THEMES.length];
    let bg: HTMLCanvasElement | null = null;
    let scale = 1;
    let viewX0 = 0;
    let viewW = LW;

    const resize = () => {
      const w = Math.max(240, Math.floor(wrap.clientWidth));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      viewW = w < 520 ? 480 : LW;
      viewX0 = (LW - viewW) / 2;
      const cssH = Math.round((w * LH) / viewW);
      canvas.style.height = `${cssH}px`;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / viewW;
      const b = document.createElement("canvas");
      b.width = Math.round(LW * scale);
      b.height = Math.round(LH * scale);
      const bctx = b.getContext("2d");
      if (bctx) {
        bctx.scale(scale, scale);
        drawBackground(bctx, theme);
      }
      bg = b;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const v = visRef.current!;
    const sim = simRef.current!;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let raf = 0;
    let last = performance.now();

    const lungeTarget = (f: Fighter): number => {
      const u = f.dur > 0 ? Math.min(1, f.t / f.dur) : 0;
      switch (f.anim) {
        case "punch":
          return u > 0.2 && u < 0.72 ? 72 : 0;
        case "kick":
          return u > 0.22 && u < 0.7 ? 80 : 0;
        case "super":
          return u > 0.12 && u < 0.8 ? 128 : 0;
        case "strikeHigh":
        case "strikeLow":
          return u < 0.8 ? 74 : 0;
        case "windupHigh":
        case "windupLow":
          return -8;
        case "hit":
          return -10 * (1 - u);
        case "ko":
          return 70;
        default:
          return 0;
      }
    };

    const endFight = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onEndRef.current({ win: sim.result === "win", sim, missed: Array.from(missedRef.current.values()) });
    };

    const resolveImpact = () => {
      const im = v.impact;
      if (!im || v.time < im.at) return;
      v.impact = null;
      const b = v.bot;
      const hx = BOT_X;
      const hy = GROUND - 92 * b.scale;
      if (sim.result === "win") {
        setAnim(b, "ko", 0);
        v.slow = 0.7;
        v.shake = Math.max(v.shake, 14);
        v.big = { text: "KO!", sub: "", t: 0, dur: 1.2 };
        setAnim(v.player, "win", 0);
      } else {
        setAnim(b, "hit", 0.34);
      }
      b.flash = 1;
      v.hitstop = im.isSuper ? 0.11 : 0.05;
      v.shake = Math.max(v.shake, im.isSuper ? 13 : 6);
      burst(hx, hy, im.isSuper ? 30 : 14, im.isSuper ? "#FDE68A" : "#FFFFFF", im.isSuper ? 340 : 230);
      ring(hx, hy, im.isSuper ? "#F59E0B" : "#FFFFFF", im.isSuper ? 110 : 60);
      floatText(`-${im.dmg}`, hx, hy - 30, im.isSuper ? "#F59E0B" : "#FFFFFF", im.isSuper ? 40 : 28);
      if (!im.isSuper) floatText(im.word.hanzi, hx + 6, hy - 62, "#FFFFFF", 26, true);
      if (im.isSuper) playSfxBossHit(true);
      else playSfxBossHit(false);
      setHud((h) => ({ ...h, bhp: sim.bot.hp }));
    };

    const update = (rawDt: number) => {
      const dt = Math.min(0.05, rawDt);
      v.time += dt;
      // trận đã kết thúc: chạy nốt diễn hoạt rồi báo kết quả
      if (!v.started) {
        v.countdown -= dt;
        if (v.countdown <= 0) {
          v.started = true;
          setStarted(true);
          nextQuestion();
        }
      } else if (!pausedRef.current) {
        const animDt = v.hitstop > 0 && !calm ? 0 : dt * (v.slow > 0 && !calm ? 0.35 : 1);
        if (v.hitstop > 0) v.hitstop -= dt;
        if (v.slow > 0) v.slow -= dt;
        if (!endedRef.current) {
          simStep(sim, dt);
          const ev = drainEvents(sim);
          if (ev.length) handleEvents(ev);
        }
        resolveImpact();
        if (v.endAt !== null && !v.impact) {
          if (sim.result === "lose" && v.player.anim !== "ko") {
            setAnim(v.player, "ko", 0);
            setAnim(v.bot, "win", 0);
            v.slow = 0.5;
            v.shake = Math.max(v.shake, 12);
            v.big = { text: "THUA", sub: "", t: 0, dur: 1.2 };
          }
          if (v.time >= v.endAt) endFight();
        }
        // diễn hoạt
        for (const f of [v.player, v.bot]) {
          f.t += animDt;
          if (f.dur > 0 && f.t >= f.dur) {
            if (f.anim === "windupHigh" || f.anim === "windupLow") f.t = f.dur;
            else if (f.anim !== "ko" && f.anim !== "win") {
              f.anim = "idle";
              f.dur = 0;
              f.t = 0;
            }
          }
          const k = Math.min(1, dt * 20);
          f.lunge += (lungeTarget(f) - f.lunge) * k;
          if (f.flash > 0) f.flash = Math.max(0, f.flash - dt * 6);
        }
        // người chơi: giữ tư thế né đúng với trạng thái mô phỏng
        if (sim.player.dodge && v.player.anim !== "hit") {
          const want: Anim = sim.player.dodge === "jump" ? "jump" : "duck";
          if (v.player.anim !== want) setAnim(v.player, want, DODGE_WINDOW);
        }
        // cảnh báo gấp khi vào cửa sổ né
        if (sim.attack) {
          const remain = sim.attack.windup - sim.attack.t;
          setUrgent((u) => {
            const now = remain <= DODGE_WINDOW;
            return u === now ? u : now;
          });
        }
        if (v.player.aura > 0 && sim.combo === 0) v.player.aura = Math.max(0, v.player.aura - dt * 2);
        // hạt, chữ nổi, vòng sóng
        for (let i = v.particles.length - 1; i >= 0; i -= 1) {
          const p = v.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            v.particles.splice(i, 1);
            continue;
          }
          p.vy += 520 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        for (let i = v.texts.length - 1; i >= 0; i -= 1) {
          const t = v.texts[i];
          t.life -= dt * 0.95;
          t.y += t.vy * dt;
          t.vy *= 0.94;
          if (t.life <= 0) v.texts.splice(i, 1);
        }
        for (let i = v.rings.length - 1; i >= 0; i -= 1) {
          const r = v.rings[i];
          r.life -= dt;
          r.r += (r.max - r.r) * Math.min(1, dt * 12);
          if (r.life <= 0) v.rings.splice(i, 1);
        }
        if (v.big) {
          v.big.t += dt;
          if (v.big.t >= v.big.dur) v.big = null;
        }
        v.shake *= Math.exp(-dt * 11);
      }
    };

    const draw = () => {
      if (!bg) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bg, viewX0 * scale, 0, viewW * scale, LH * scale, 0, 0, canvas.width, canvas.height);
      const shk = calm ? 0.2 : 1;
      const sx = (Math.random() - 0.5) * v.shake * shk;
      const sy = (Math.random() - 0.5) * v.shake * shk;
      ctx.setTransform(scale, 0, 0, scale, -viewX0 * scale + sx * scale * 0.5, sy * scale * 0.5);

      // nguy hiểm: dải đỏ ở độ cao đòn đánh khi vào cửa sổ né
      const atk = sim.attack;
      if (atk && !endedRef.current) {
        const remain = atk.windup - atk.t;
        if (remain <= DODGE_WINDOW) {
          const y = atk.kind === "high" ? GROUND - 96 : GROUND - 16;
          const h = atk.kind === "high" ? 34 : 24;
          const pulse = 0.3 + 0.14 * Math.sin(v.time * 26);
          ctx.fillStyle = `rgba(239,68,68,${pulse})`;
          ctx.fillRect(PLAYER_X - 20, y - h / 2, BOT_X - PLAYER_X + 20, h);
        }
      }

      drawFighter(ctx, v.bot, v.time);
      drawFighter(ctx, v.player, v.time);
      if (v.bot.anim === "strikeHigh" || v.bot.anim === "strikeLow") {
        const pose = poseFor(v.bot, v.time);
        drawSlash(ctx, v.bot, v.bot.anim === "strikeHigh" ? "high" : "low", pose.slash, v.time);
      }

      // báo hiệu đòn đánh: vòng đếm ngược + nhãn CÚI/NHẢY
      if (atk && !endedRef.current) {
        const remain = atk.windup - atk.t;
        const prog = Math.min(1, atk.t / atk.windup);
        const inWin = remain <= DODGE_WINDOW;
        const bx = BOT_X;
        const by = GROUND - 150 * v.bot.scale;
        ctx.save();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.arc(bx, by, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = inWin ? "#EF4444" : "#F59E0B";
        ctx.beginPath();
        ctx.arc(bx, by, 17, -Math.PI / 2, -Math.PI / 2 + (1 - prog) * Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = inWin ? "#EF4444" : "#F59E0B";
        ctx.font = "900 22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", bx, by + 1);
        const label = atk.kind === "high" ? "CÚI ↓" : "NHẢY ↑";
        const ly = GROUND - 196;
        const pop = inWin ? 1 + 0.08 * Math.sin(v.time * 24) : 0.9;
        ctx.translate(PLAYER_X + 8, ly);
        ctx.scale(pop, pop);
        ctx.font = "900 26px 'Be Vietnam Pro', sans-serif";
        ctx.lineJoin = "round";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(255,255,255,0.95)";
        ctx.strokeText(label, 0, 0);
        ctx.fillStyle = inWin ? "#DC2626" : "#B45309";
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }

      // vòng sóng + hạt
      for (const r of v.rings) {
        ctx.globalAlpha = Math.max(0, r.life / r.total);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const p of v.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.4));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const t of v.texts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.6));
        ctx.font = t.hanzi
          ? `900 ${t.size}px "Noto Sans SC", "PingFang SC", sans-serif`
          : `900 ${t.size}px 'Be Vietnam Pro', sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = 6;
        ctx.strokeStyle = "rgba(17,24,39,0.85)";
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;

      // chữ khổng lồ khi siêu chiêu / KO
      if (v.big) {
        const k = Math.min(1, v.big.t / v.big.dur);
        const pop = k < 0.15 ? k / 0.15 : 1;
        ctx.save();
        ctx.globalAlpha = k > 0.7 ? Math.max(0, 1 - (k - 0.7) / 0.3) : 1;
        ctx.translate(LW / 2, 98);
        ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const isHanzi = /[\u4e00-\u9fff]/.test(v.big.text);
        ctx.font = isHanzi
          ? `900 96px "Noto Sans SC", "PingFang SC", sans-serif`
          : `900 84px 'Be Vietnam Pro', sans-serif`;
        ctx.lineJoin = "round";
        ctx.lineWidth = 12;
        ctx.strokeStyle = "rgba(17,24,39,0.8)";
        ctx.strokeText(v.big.text, 0, 0);
        ctx.fillStyle = "#FDE68A";
        ctx.fillText(v.big.text, 0, 0);
        if (v.big.tag) {
          ctx.font = "900 24px 'Be Vietnam Pro', sans-serif";
          ctx.lineWidth = 7;
          ctx.strokeText(v.big.tag, 0, -66);
          ctx.fillStyle = "#FB923C";
          ctx.fillText(v.big.tag, 0, -66);
        }
        if (v.big.sub) {
          ctx.font = "800 22px 'Be Vietnam Pro', sans-serif";
          ctx.lineWidth = 6;
          ctx.strokeText(v.big.sub, 0, 62);
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(v.big.sub, 0, 62);
        }
        ctx.restore();
      }

      // đếm ngược mở màn
      if (!v.started) {
        const n = Math.ceil(v.countdown);
        const frac = v.countdown - Math.floor(v.countdown);
        const label = n >= 3 ? "3" : n === 2 ? "2" : n === 1 ? "1" : "CHIẾN!";
        ctx.save();
        ctx.translate(LW / 2, 110);
        const sc = 0.8 + 0.5 * frac;
        ctx.scale(sc, sc);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "900 78px 'Be Vietnam Pro', sans-serif";
        ctx.lineJoin = "round";
        ctx.lineWidth = 12;
        ctx.strokeStyle = "rgba(17,24,39,0.8)";
        ctx.strokeText(label, 0, 0);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = (now - last) / 1000;
      last = now;
      update(dt);
      draw();
    };
    raf = requestAnimationFrame(loop);

    const onVis = () => {
      if (document.hidden && v.started && !endedRef.current && !pausedRef.current) {
        pausedRef.current = true;
        setPaused(true);
      }
      last = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // Vòng lặp chỉ dựng một lần cho mỗi trận; các hàm bên trong đọc trạng thái qua ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── bàn phím ──
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === "ArrowUp" || k === "w" || k === "W" || k === " ") {
        e.preventDefault();
        doDodge("jump");
      } else if (k === "ArrowDown" || k === "s" || k === "S") {
        e.preventDefault();
        doDodge("duck");
      } else if (k >= "1" && k <= "4") {
        const o = qRef.current?.options[Number(k) - 1];
        if (o) chooseRef.current(o);
      } else if (k === "p" || k === "P" || k === "Escape") {
        togglePause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doDodge, togglePause]);

  const botPct = Math.max(0, Math.round((hud.bhp / cfg.hp) * 100));
  const mePct = Math.max(0, Math.round((hud.php / PLAYER_MAX_HP) * 100));
  const need = attackHint ? requiredDodge(attackHint) : null;

  return (
    <div className="studio-card space-y-2.5 rounded-3xl p-2.5 sm:p-4">
      {/* HUD */}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-sm font-extrabold text-[#17181C]">
            <span>Bạn</span>
            <span className="tabular-nums text-[#4338CA]">{hud.php}</span>
          </div>
          <div className="mt-0.5 h-3.5 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-label="Máu của bạn" aria-valuenow={hud.php} aria-valuemin={0} aria-valuemax={PLAYER_MAX_HP}>
            <div className={`h-full rounded-full transition-[width] duration-300 ${mePct <= 30 ? "bg-[#D93829]" : "bg-[#4F46E5]"}`} style={{ width: `${mePct}%` }} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-center px-0.5">
          <span className="font-hanzi text-2xl font-black leading-none text-[#17181C]" lang="zh-Hans">
            {cfg.hanzi}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-sm font-extrabold text-[#17181C]">
            <span className="tabular-nums text-[#A12317]">{hud.bhp}</span>
            <span className="truncate">
              {cfg.name}
              {hud.rage && <span className="ml-1 text-[#DC2626]">🔥</span>}
            </span>
          </div>
          <div className="mt-0.5 h-3.5 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-label={`Máu của ${cfg.name}`} aria-valuenow={hud.bhp} aria-valuemin={0} aria-valuemax={cfg.hp}>
            <div className="ml-auto h-full rounded-full bg-[#D93829] transition-[width] duration-300" style={{ width: `${botPct}%` }} />
          </div>
        </div>
      </div>

      {/* Sàn đấu */}
      <div ref={wrapRef} className="relative mx-auto w-full max-w-[700px] overflow-hidden rounded-2xl ring-2 ring-black/10">
        <canvas ref={canvasRef} className="block w-full touch-none" role="img" aria-label={`Võ đài: bạn đấu với ${cfg.name}`} />
        <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-black ${hud.combo >= 2 ? "bg-[#FEF3C7] text-[#B45309]" : "bg-white/80 text-[#5A616E]"}`}>
            <Flame className="h-4 w-4" aria-hidden="true" />
            {hud.combo}/5
          </span>
        </div>
        <div className="absolute right-2 top-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePause}
            disabled={!started}
            aria-label={paused ? "Tiếp tục" : "Tạm dừng"}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#17181C] shadow-sm ring-1 ring-black/10 disabled:opacity-40"
          >
            {paused ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        {/* Màn hình thấp: nút né nằm chồng lên sàn đấu để không phải cuộn */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doDodge("jump");
          }}
          disabled={!started}
          aria-label="Nhảy để né đòn quét chân"
          className={`absolute bottom-2 left-2 hidden h-14 w-[72px] touch-none select-none flex-col items-center justify-center rounded-2xl text-[13px] font-black text-white shadow-md ring-2 ring-white/70 active:scale-95 [@media(max-height:780px)]:flex ${
            need === "jump" && urgent ? "animate-pulse bg-[#DC2626]" : "bg-[#0284C7]/90"
          } disabled:opacity-50`}
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
          NHẢY
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doDodge("duck");
          }}
          disabled={!started}
          aria-label="Cúi để né đòn đánh đầu"
          className={`absolute bottom-2 right-2 hidden h-14 w-[72px] touch-none select-none flex-col items-center justify-center rounded-2xl text-[13px] font-black text-white shadow-md ring-2 ring-white/70 active:scale-95 [@media(max-height:780px)]:flex ${
            need === "duck" && urgent ? "animate-pulse bg-[#DC2626]" : "bg-[#EA580C]/90"
          } disabled:opacity-50`}
        >
          <ArrowDown className="h-5 w-5" aria-hidden="true" />
          CÚI
        </button>
        {paused && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/55 text-white">
            <p className="text-2xl font-black">Tạm dừng</p>
            <div className="flex flex-wrap justify-center gap-2">
              <AutoSpeakSwitch />
              <PinyinSwitch />
            </div>
            <button type="button" onClick={togglePause} className="btn-3d btn-3d-green min-h-[52px] rounded-2xl px-6 text-lg font-extrabold">
              Tiếp tục
            </button>
            <button type="button" onClick={onQuit} className="min-h-[44px] rounded-2xl px-4 text-base font-bold text-white/90 underline">
              Rút lui
            </button>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="assertive">
        {attackHint === "high" ? "Đòn đánh đầu: bấm Cúi" : attackHint === "low" ? "Đòn quét chân: bấm Nhảy" : ""}
      </p>

      {/* Câu hỏi + đáp án */}
      {q ? (
        <div className="rounded-2xl border border-black/10 bg-[#FAF8F4] p-2.5 sm:p-3">
          <p className="text-center text-sm font-bold text-[#5A616E]">{KIND_LABEL[q.kind]}</p>
          <div className="text-center">
            {q.kind === "listen" ? (
              <button
                type="button"
                onClick={() => void speakChinese(q.card.hanzi, 0.8)}
                className="mx-auto mt-1 flex h-16 w-16 items-center justify-center rounded-full bg-[#0284C7] text-white active:scale-95"
                aria-label="Nghe lại"
              >
                <Volume2 className="h-8 w-8" aria-hidden="true" />
              </button>
            ) : q.kind === "meaning" ? (
              <p className="mt-0.5 text-3xl font-extrabold leading-tight text-[#17181C]">{q.prompt}</p>
            ) : (
              <>
                <p className="font-hanzi mt-0.5 text-6xl font-bold leading-tight text-[#17181C] sm:text-7xl" lang="zh-Hans">
                  {q.prompt}
                </p>
                {q.kind === "read" && q.sub && <p className="text-xl font-bold text-[#4338CA]">{q.sub}</p>}
                {q.kind === "tone" && <p className="text-lg font-bold text-[#5A616E]">{q.sub}</p>}
              </>
            )}
          </div>
          <p
            className={`mt-1 min-h-[28px] text-center text-base font-bold ${msg ? (msg.ok ? "text-[#0B6650]" : "text-[#A12317]") : "text-transparent"}`}
            aria-live="polite"
          >
            {msg ? (msg.ok ? "✓ " : "✗ ") + msg.text : "."}
          </p>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {q.options.map((o, i) => {
              const show = locked && picked !== null;
              const isRight = show && o.correct;
              const isWrong = picked === o.key && !o.correct;
              return (
                <button
                  key={o.key}
                  type="button"
                  disabled={locked || !started}
                  onClick={() => choose(o)}
                  className={`relative min-h-[68px] rounded-2xl px-2 py-1.5 font-bold shadow-sm ring-1 transition active:scale-95 ${
                    o.hanzi ? "font-hanzi text-4xl" : q.kind === "tone" ? "text-2xl" : "text-xl leading-snug"
                  } ${
                    isRight
                      ? "anim-pop bg-[#E6F5F0] text-[#0B6650] ring-[#0F8B6D]"
                      : isWrong
                        ? "anim-shake bg-[#FDECEB] text-[#A12317] ring-[#D93829]"
                        : "bg-white text-[#17181C] ring-black/10"
                  }`}
                >
                  <span className="absolute left-2 top-1 hidden text-xs font-black text-[#8A8F99] sm:inline" aria-hidden="true">
                    {i + 1}
                  </span>
                  {o.label}
                  {showPinyin && o.pinyin && (
                    <span className="font-mono-code mt-0.5 block text-sm font-semibold leading-none text-[#4338CA]">{o.pinyin}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-black/10 bg-[#FAF8F4] p-6 text-center text-lg font-bold text-[#5A616E]">
          {started ? "Không đủ từ để ra câu hỏi — chọn bộ từ lớn hơn nhé." : "Chuẩn bị…"}
        </div>
      )}

      {/* Nút né */}
      <div className="grid grid-cols-2 gap-2.5 [@media(max-height:780px)]:hidden">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doDodge("jump");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") doDodge("jump");
          }}
          disabled={!started}
          aria-label="Nhảy để né đòn quét chân"
          className={`flex min-h-[64px] touch-none select-none flex-col items-center justify-center rounded-2xl text-lg font-black text-white shadow-md transition active:scale-95 ${
            need === "jump" && urgent ? "animate-pulse bg-[#DC2626] ring-4 ring-[#FCA5A5]" : "bg-[#0284C7]"
          } disabled:opacity-50`}
        >
          <ArrowUp className="h-6 w-6" aria-hidden="true" />
          NHẢY
          <span className="text-[11px] font-bold opacity-90">né đòn quét chân</span>
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doDodge("duck");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") doDodge("duck");
          }}
          disabled={!started}
          aria-label="Cúi để né đòn đánh đầu"
          className={`flex min-h-[64px] touch-none select-none flex-col items-center justify-center rounded-2xl text-lg font-black text-white shadow-md transition active:scale-95 ${
            need === "duck" && urgent ? "animate-pulse bg-[#DC2626] ring-4 ring-[#FCA5A5]" : "bg-[#EA580C]"
          } disabled:opacity-50`}
        >
          <ArrowDown className="h-6 w-6" aria-hidden="true" />
          CÚI
          <span className="text-[11px] font-bold opacity-90">né đòn đánh đầu</span>
        </button>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" onClick={onQuit} className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-[#5A616E] ring-1 ring-black/10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Rút lui
        </button>
        <p className="hidden text-xs font-bold text-[#8A8F99] sm:block">Phím: W/↑ nhảy · S/↓ cúi · 1–4 chọn · P tạm dừng</p>
      </div>
    </div>
  );
}

// ───────────────────────── màn chính ─────────────────────────
type Phase = "lobby" | "fight" | "result";

export default function StickArenaGame({
  pool,
  allCards,
  autoAudio,
  getCardStatus,
  onCorrect,
  onWrong,
  onEarnXp,
  stars: cloudStars,
  onStars,
  onFinish,
}: StickArenaGameProps) {
  const [localStars, setLocalStars] = useState<StarMap>(loadStars);
  const stars = useMemo<StarMap>(() => {
    const m: StarMap = { ...localStars };
    for (const [k, v] of Object.entries(cloudStars ?? {})) {
      if (k.startsWith("stick-")) m[k] = Math.max(m[k] ?? 0, v);
    }
    return m;
  }, [localStars, cloudStars]);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [botIndex, setBotIndex] = useState(0);
  const [session, setSession] = useState(0);
  const [result, setResult] = useState<FightResult | null>(null);

  const cards = useMemo(() => (pool.length >= 12 ? pool : allCards), [pool, allCards]);
  const enough = cards.length >= MIN_CARDS;
  const cfg = BOTS[botIndex];
  const unlocked = (i: number) => i === 0 || (stars[starKey(BOTS[i - 1])] ?? 0) >= 1;

  const start = (i: number) => {
    setBotIndex(i);
    setSession((s) => s + 1);
    setResult(null);
    setPhase("fight");
    window.scrollTo({ top: 0 });
  };

  const handleEnd = useCallback(
    ({ win, sim, missed }: { win: boolean; sim: Sim; missed: VocabCard[] }) => {
      const key = starKey(cfg);
      const prev = stars[key] ?? 0;
      const hpLeft = sim.player.hp;
      const st = win ? (hpLeft >= 70 ? 3 : hpLeft >= 35 ? 2 : 1) : 0;
      let xp = 0;
      if (win) {
        xp = winBonusXp(botIndex, sim.stats.hits === 0);
        if (prev === 0) xp *= 2;
        playSfxVictory();
        onEarnXp(xp, `Hạ ${cfg.name} · +${xp} XP!`);
        if (st > prev) {
          const next = { ...localStars, [key]: st };
          setLocalStars(next);
          saveStars(next);
          onStars?.(key, st);
        }
      } else {
        playSfxLaser();
      }
      setResult({
        win,
        stars: st,
        xp,
        first: prev === 0,
        hpLeft,
        bestCombo: sim.bestCombo,
        dodges: sim.stats.dodges,
        hits: sim.stats.hits,
        supers: sim.stats.supers,
        strikes: sim.stats.strikes,
        wrongs: sim.stats.wrongs,
        seconds: Math.round(sim.time),
        missed,
      });
      setPhase("result");
      onFinish?.(win);
    },
    [botIndex, cfg, localStars, onEarnXp, onFinish, onStars, stars]
  );

  // ───── trận đấu ─────
  if (phase === "fight") {
    return (
      <StickFight
        key={`fight-${session}`}
        cfg={cfg}
        botIndex={botIndex}
        cards={cards}
        autoAudio={autoAudio}
        getCardStatus={getCardStatus}
        onCorrect={onCorrect}
        onWrong={onWrong}
        onEnd={handleEnd}
        onQuit={() => setPhase("lobby")}
      />
    );
  }

  // ───── kết quả ─────
  if (phase === "result" && result) {
    const acc = result.strikes + result.wrongs > 0 ? Math.round((result.strikes / (result.strikes + result.wrongs)) * 100) : 100;
    return (
      <div className="studio-card anim-sheet rounded-3xl p-5 text-center">
        <p className="text-6xl" aria-hidden="true">
          {result.win ? "🏆" : "💫"}
        </p>
        <h2 className="mt-2 text-2xl font-extrabold text-[#17181C]">{result.win ? `Bạn đã hạ ${cfg.name}!` : `${cfg.name} thắng rồi`}</h2>
        {result.win && (
          <div className="mt-2 flex justify-center gap-1">
            {[1, 2, 3].map((k) => (
              <Star
                key={k}
                style={{ animationDelay: `${k * 140}ms` }}
                className={`anim-pop h-10 w-10 ${k <= result.stars ? "fill-[#FBBF24] text-[#FBBF24]" : "text-black/15"}`}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
        <p className="mt-2 text-base font-bold text-[#5A616E]">
          {result.win ? `+${result.xp} XP${result.first ? " (thưởng lần đầu x2)" : ""}` : "Thua cũng không sao — ôn mấy từ vừa sai rồi đấu lại nhé."}
        </p>
        <dl className="mx-auto mt-3 grid max-w-sm grid-cols-3 gap-2 text-center">
          {[
            ["Chính xác", `${acc}%`],
            ["Combo cao nhất", String(result.bestCombo)],
            ["Né được", String(result.dodges)],
            ["Chiêu cuối", String(result.supers)],
            ["Bị trúng", String(result.hits)],
            ["Thời gian", `${result.seconds}s`],
          ].map(([label, val]) => (
            <div key={label} className="rounded-2xl bg-[#FAF8F4] p-2 ring-1 ring-black/5">
              <dd className="text-xl font-black text-[#17181C]">{val}</dd>
              <dt className="text-xs font-bold text-[#5A616E]">{label}</dt>
            </div>
          ))}
        </dl>
        {result.missed.length > 0 && (
          <div className="mt-3 rounded-2xl bg-[#FDECEB] p-3 text-left">
            <p className="text-sm font-extrabold text-[#A12317]">Từ cần ôn lại ({result.missed.length})</p>
            <ul className="mt-1.5 space-y-1.5">
              {result.missed.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <span className="font-hanzi text-3xl font-bold text-[#17181C]" lang="zh-Hans">
                    {c.hanzi}
                  </span>
                  <span className="min-w-0 flex-1 text-base">
                    <span className="block font-bold text-[#4338CA]">{c.pinyin}</span>
                    <span className="block text-[#5A616E]">{c.vietnamese}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void speakChinese(c.hanzi, 0.85)}
                    aria-label={`Nghe ${c.hanzi}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-black/10"
                  >
                    <Volume2 className="h-4 w-4 text-[#0E7490]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2">
          {result.win && botIndex < BOTS.length - 1 && (
            <button type="button" onClick={() => start(botIndex + 1)} className="btn-3d btn-3d-green min-h-[52px] rounded-2xl px-4 py-3 text-lg font-extrabold">
              Đối thủ kế tiếp: {BOTS[botIndex + 1].name} →
            </button>
          )}
          <button type="button" onClick={() => start(botIndex)} className="btn-3d btn-3d-white inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-base font-extrabold text-[#3730A3]">
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Đấu lại {cfg.name}
          </button>
          <button type="button" onClick={() => setPhase("lobby")} className="min-h-[44px] rounded-2xl text-base font-bold text-[#5A616E]">
            Về danh sách đối thủ
          </button>
        </div>
      </div>
    );
  }

  // ───── chọn đối thủ ─────
  return (
    <div className="studio-card space-y-3 rounded-3xl p-3 sm:p-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#17181C]">Võ Đài Người Que</h2>
        <p className="text-base text-[#5A616E]">Trả lời đúng để ra đòn — né đòn của đối thủ để khỏi mất máu.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <AutoSpeakSwitch />
          <PinyinSwitch />
        </div>
      </div>
      <ul className="grid gap-2.5 rounded-2xl bg-[#FAF8F4] p-3 text-base font-semibold text-[#17181C] ring-1 ring-black/5">
        <li className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F5F0] text-lg" aria-hidden="true">⚔️</span>
          <span className="min-w-0 flex-1">
            Chọn đúng từ → người que của bạn ra đòn. Đúng liên tiếp 5 lần để tung <b>siêu chiêu</b>.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FDECEB] text-[#DC2626]">
            <ArrowDown className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            Địch giơ đòn lên đầu → bấm <b>CÚI</b>.
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0284C7]">
            <ArrowUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            Địch quét chân → bấm <b>NHẢY</b>. Né đúng thì đòn kế tiếp của bạn mạnh hơn.
          </span>
        </li>
      </ul>
      {!enough && (
        <p className="rounded-2xl bg-[#FEF3C7] p-3 text-base font-bold text-[#92400E]">
          Bộ từ đang chọn chỉ có {cards.length} từ, cần ít nhất {MIN_CARDS} từ. Hãy chọn bộ từ lớn hơn ở màn chọn game.
        </p>
      )}
      <div className="grid gap-2">
        {BOTS.map((b, i) => {
          const open = unlocked(i) && enough;
          const s = stars[starKey(b)] ?? 0;
          return (
            <button
              key={b.id}
              type="button"
              disabled={!open}
              onClick={() => start(i)}
              className={`flex min-h-[84px] items-center gap-3 rounded-2xl px-3 py-2 text-left ring-1 transition active:scale-[0.99] ${
                open ? "bg-white ring-black/10" : "bg-[#F3F4F6] ring-black/5"
              }`}
            >
              <span className="relative flex h-[72px] w-16 shrink-0 items-end justify-center overflow-hidden rounded-xl bg-[#FAF8F4]">
                <BotPreview cfg={b} locked={!unlocked(i)} />
                {!unlocked(i) && <Lock className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-[#5A616E]" aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-1.5">
                  <span className="font-hanzi text-2xl font-black text-[#17181C]" lang="zh-Hans">
                    {b.hanzi}
                  </span>
                  <span className="truncate text-lg font-extrabold text-[#17181C]">{b.name}</span>
                </span>
                <span className="block text-base text-[#5A616E]">{b.tagline}</span>
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-bold text-[#8A8F99]" aria-label={`Độ khó ${b.level} trên 5`}>
                  {Array.from({ length: 5 }, (_, k) => (
                    <Flame key={k} className={`h-3.5 w-3.5 ${k < b.level ? "text-[#EA580C]" : "text-black/15"}`} aria-hidden="true" />
                  ))}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5" aria-label={`${s} trên 3 sao`}>
                {[1, 2, 3].map((k) => (
                  <Star key={k} className={`h-5 w-5 ${k <= s ? "fill-[#F59E0B] text-[#F59E0B]" : "text-black/15"}`} aria-hidden="true" />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-center text-sm font-semibold text-[#8A8F99]">Bộ từ hiện tại: {cards.length} từ · thắng đối thủ trước để mở khóa đối thủ sau</p>
    </div>
  );
}
