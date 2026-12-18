import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flame, Heart, Pause, Play, RotateCcw } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakAnswer } from "../lib/audioPref";
import { playSfxCorrect, playSfxLaser, playSfxWrong } from "../lib/gameSfx";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import {
  MIN_STROKE_LEN,
  TARGET_R,
  WORLD_H,
  WORLD_W,
  classifyStroke,
  hasFallenOut,
  launchFlight,
  maxOnScreen,
  scoreForHit,
  spawnIntervalSec,
  stepFlight,
  strokeHitsCircle,
  waveForCount,
  type Flight,
  type Pt,
  type SlashTone,
} from "../lib/slashTone";
import ToneContour, { TONE_COLOR } from "./ToneContour";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";
import { spareLifeFor } from "../lib/practiceMix";

export interface ToneSlashGameProps {
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onFinish?: (score: number) => void;
}

const BEST_KEY = "hanngu-toneslash-best-v1";
const START_HEARTS = 5;
const STROKE_FADE_MS = 260;
const FONT_HANZI = '800 58px "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif';
const FONT_MONO = '700 16px ui-monospace, "SF Mono", Menlo, monospace';

const GESTURES: { tone: SlashTone; label: string; how: string }[] = [
  { tone: 1, label: "Thanh 1 · Cao", how: "Vuốt ngang" },
  { tone: 2, label: "Thanh 2 · Lên", how: "Vuốt chéo lên" },
  { tone: 3, label: "Thanh 3 · Trầm", how: "Vuốt võng: xuống rồi lên" },
  { tone: 4, label: "Thanh 4 · Rơi", how: "Chém chéo xuống" },
  { tone: 5, label: "Thanh nhẹ", how: "Chạm nhanh" },
];

interface Target {
  id: number;
  card: VocabCard;
  tone: SlashTone;
  f: Flight;
  spin: number;
  shake: number;
}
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
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  max: number;
  size: number;
}
interface Slice {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number;
  side: -1 | 1;
  hanzi: string;
  wrong: boolean;
}
interface Reveal {
  x: number;
  y: number;
  tone: SlashTone;
  life: number;
}
interface TrailPt {
  x: number;
  y: number;
  t: number;
}
interface ToneStat {
  hit: number;
  tries: number;
}
interface Sim {
  targets: Target[];
  particles: Particle[];
  texts: FloatText[];
  slices: Slice[];
  reveals: Reveal[];
  trail: TrailPt[];
  spawnTimer: number;
  queuedSpawns: number;
  nextId: number;
  hearts: number;
  score: number;
  combo: number;
  bestCombo: number;
  correct: number;
  wave: number;
  flash: number;
  recent: string[];
  byTone: Record<SlashTone, ToneStat>;
}

const emptyStats = (): Record<SlashTone, ToneStat> => ({
  1: { hit: 0, tries: 0 },
  2: { hit: 0, tries: 0 },
  3: { hit: 0, tries: 0 },
  4: { hit: 0, tries: 0 },
  5: { hit: 0, tries: 0 },
});

function createSim(): Sim {
  return {
    targets: [],
    particles: [],
    texts: [],
    slices: [],
    reveals: [],
    trail: [],
    spawnTimer: 0.6,
    queuedSpawns: 0,
    nextId: 1,
    hearts: START_HEARTS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    correct: 0,
    wave: 1,
    flash: 0,
    recent: [],
    byTone: emptyStats(),
  };
}

type Deck = Record<SlashTone, VocabCard[]>;

/** Chỉ dùng chữ đơn (một âm tiết) để thanh điệu rõ ràng; thiếu thì bổ sung từ kho từ chung. */
function buildDeck(pool: VocabCard[], allCards: VocabCard[]): { deck: Deck; total: number } {
  const isSingle = (c: VocabCard) => Array.from(c.hanzi).length === 1 && c.tones?.length === 1 && c.tones[0] >= 1;
  const take = (cards: VocabCard[], deck: Deck, seen: Set<string>) => {
    for (const c of cards) {
      if (!isSingle(c) || seen.has(c.hanzi)) continue;
      seen.add(c.hanzi);
      deck[c.tones[0] as SlashTone].push(c);
    }
  };
  const deck: Deck = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const seen = new Set<string>();
  take(pool, deck, seen);
  let total = seen.size;
  if (total < 10) {
    take(allCards, deck, seen);
    total = seen.size;
  }
  return { deck, total };
}

function bestStored(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

/* ───────────────────────── Vẽ ───────────────────────── */

function makeBackground(dpr: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = WORLD_W * dpr;
  c.height = WORLD_H * dpr;
  const g = c.getContext("2d");
  if (!g) return c;
  g.scale(dpr, dpr);
  const sky = g.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, "#1E1B4B");
  sky.addColorStop(0.55, "#312E81");
  sky.addColorStop(1, "#0F172A");
  g.fillStyle = sky;
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  // Trăng
  const moon = g.createRadialGradient(262, 92, 6, 262, 92, 70);
  moon.addColorStop(0, "rgba(254,243,199,0.95)");
  moon.addColorStop(0.35, "rgba(253,230,138,0.35)");
  moon.addColorStop(1, "rgba(253,230,138,0)");
  g.fillStyle = moon;
  g.fillRect(180, 10, 170, 170);
  g.fillStyle = "#FEF3C7";
  g.beginPath();
  g.arc(262, 92, 26, 0, Math.PI * 2);
  g.fill();
  // Núi xa
  g.fillStyle = "rgba(15,23,42,0.55)";
  g.beginPath();
  g.moveTo(0, 430);
  for (let x = 0; x <= WORLD_W; x += 30) g.lineTo(x, 400 - 28 * Math.abs(Math.sin(x * 0.021 + 1)));
  g.lineTo(WORLD_W, WORLD_H);
  g.lineTo(0, WORLD_H);
  g.fill();
  // Tre
  g.strokeStyle = "rgba(2,6,23,0.55)";
  g.lineCap = "round";
  for (const [x, h, w] of [[26, 300, 7], [52, 360, 5], [318, 330, 7], [342, 390, 5]] as const) {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, WORLD_H);
    g.lineTo(x + 2, WORLD_H - h);
    g.stroke();
    g.lineWidth = 2;
    for (let k = 1; k < 5; k += 1) {
      const yy = WORLD_H - (h * k) / 5;
      g.beginPath();
      g.moveTo(x - 7, yy);
      g.lineTo(x + 9, yy);
      g.stroke();
    }
  }
  // Sương
  for (let i = 0; i < 4; i += 1) {
    const y = 330 + i * 52;
    const mist = g.createLinearGradient(0, y - 18, 0, y + 18);
    mist.addColorStop(0, "rgba(199,210,254,0)");
    mist.addColorStop(0.5, "rgba(199,210,254,0.07)");
    mist.addColorStop(1, "rgba(199,210,254,0)");
    g.fillStyle = mist;
    g.fillRect(0, y - 18, WORLD_W, 36);
  }
  return c;
}

function contourPath(g: CanvasRenderingContext2D, tone: SlashTone, cx: number, cy: number, s: number) {
  g.beginPath();
  if (tone === 1) {
    g.moveTo(cx - s, cy - s * 0.3);
    g.lineTo(cx + s, cy - s * 0.3);
  } else if (tone === 2) {
    g.moveTo(cx - s, cy + s * 0.4);
    g.lineTo(cx + s, cy - s * 0.5);
  } else if (tone === 3) {
    g.moveTo(cx - s, cy - s * 0.2);
    g.quadraticCurveTo(cx, cy + s * 1.1, cx + s, cy - s * 0.3);
  } else if (tone === 4) {
    g.moveTo(cx - s, cy - s * 0.5);
    g.lineTo(cx + s, cy + s * 0.5);
  } else {
    g.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
  }
}

function drawContour(g: CanvasRenderingContext2D, tone: SlashTone, cx: number, cy: number, s: number, alpha: number) {
  g.save();
  g.globalAlpha = alpha;
  g.strokeStyle = TONE_COLOR[tone];
  g.fillStyle = TONE_COLOR[tone];
  g.lineWidth = 8;
  g.lineCap = "round";
  g.lineJoin = "round";
  contourPath(g, tone, cx, cy, s);
  if (tone === 5) g.fill();
  else g.stroke();
  g.restore();
}

function drawLantern(g: CanvasRenderingContext2D, t: Target, showPinyin: boolean, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  const body = g.createRadialGradient(-12, -16, 6, 0, 0, TARGET_R);
  body.addColorStop(0, "#FFFBEB");
  body.addColorStop(0.7, "#FDE68A");
  body.addColorStop(1, "#F59E0B");
  g.fillStyle = body;
  g.strokeStyle = "#B45309";
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, TARGET_R, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // Vân đèn lồng
  g.strokeStyle = "rgba(180,83,9,0.28)";
  g.lineWidth = 2;
  for (const k of [0.62, 0.3]) {
    g.beginPath();
    g.ellipse(0, 0, TARGET_R * k, TARGET_R - 2, 0, 0, Math.PI * 2);
    g.stroke();
  }
  // Nắp và tua
  g.fillStyle = "#7C2D12";
  g.fillRect(-14, -TARGET_R - 6, 28, 8);
  g.fillRect(-10, TARGET_R - 2, 20, 6);
  g.strokeStyle = "#DC2626";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, TARGET_R + 4);
  g.lineTo(0, TARGET_R + 16);
  g.stroke();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#1F2937";
  g.font = FONT_HANZI;
  g.fillText(t.card.hanzi, 0, showPinyin ? -8 : 0);
  if (showPinyin) {
    g.font = FONT_MONO;
    g.fillStyle = "#4338CA";
    g.fillText(t.card.pinyin, 0, 32);
  }
  g.restore();
}

const burst = (sim: Sim, x: number, y: number, color: string, n: number) => {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 90 + Math.random() * 260;
    sim.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0, max: 0.5 + Math.random() * 0.4, color, size: 2 + Math.random() * 4 });
  }
  if (sim.particles.length > 160) sim.particles.splice(0, sim.particles.length - 160);
};
const floatText = (sim: Sim, x: number, y: number, text: string, color: string, size = 26, max = 0.9) => {
  sim.texts.push({ x: Math.max(105, Math.min(WORLD_W - 105, x)), y, text, color, life: 0, max, size });
};

/* ───────────────────────── Component ───────────────────────── */

type Phase = "ready" | "playing" | "paused" | "over";

interface Hud {
  hearts: number;
  score: number;
  combo: number;
  wave: number;
}

interface Summary {
  score: number;
  best: number;
  newBest: boolean;
  correct: number;
  bestCombo: number;
  wave: number;
  byTone: Record<SlashTone, ToneStat>;
}

export default function ToneSlashGame({
  pool,
  allCards,
  getCardStatus,
  onCorrect,
  onWrong,
  onFinish,
}: ToneSlashGameProps) {
  const [showPinyin] = useShowPinyin();
  const showPinyinRef = useRef(showPinyin);
  showPinyinRef.current = showPinyin;

  const { deck, total } = useMemo(() => buildDeck(pool, allCards), [pool, allCards]);
  const deckRef = useRef(deck);
  deckRef.current = deck;
  const statusRef = useRef(getCardStatus);
  statusRef.current = getCardStatus;
  const cbRef = useRef({ onCorrect, onWrong, onFinish });
  cbRef.current = { onCorrect, onWrong, onFinish };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>(createSim());
  const phaseRef = useRef<Phase>("ready");
  const strokeRef = useRef<Pt[]>([]);
  const downRef = useRef(false);

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [hud, setHud] = useState<Hud>({ hearts: START_HEARTS, score: 0, combo: 0, wave: 1 });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [best, setBest] = useState(bestStored);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const syncHud = useCallback(() => {
    const s = simRef.current;
    setHud({ hearts: s.hearts, score: s.score, combo: s.combo, wave: s.wave });
  }, []);

  const pickCard = useCallback((): { card: VocabCard; tone: SlashTone } | null => {
    const d = deckRef.current;
    const tones = ([1, 2, 3, 4, 5] as SlashTone[]).filter((t) => d[t].length > 0);
    if (tones.length === 0) return null;
    const weights = tones.map((t) => (t === 5 ? 0.55 : 1));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let tone = tones[0];
    for (let i = 0; i < tones.length; i += 1) {
      r -= weights[i];
      if (r <= 0) {
        tone = tones[i];
        break;
      }
    }
    const sim = simRef.current;
    const onScreen = new Set(sim.targets.map((t) => t.card.id));
    const group = d[tone];
    const fresh = group.filter((c) => !sim.recent.includes(c.id) && !onScreen.has(c.id));
    const source = fresh.length > 0 ? fresh : group;
    const w = source.map((c) => {
      const st = statusRef.current(c.id);
      return st === "wrong" ? 3 : st === "new" ? 2 : 1;
    });
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    let card = source[0];
    for (let i = 0; i < source.length; i += 1) {
      x -= w[i];
      if (x <= 0) {
        card = source[i];
        break;
      }
    }
    sim.recent.push(card.id);
    if (sim.recent.length > 8) sim.recent.shift();
    return { card, tone };
  }, []);

  const spawn = useCallback(() => {
    const sim = simRef.current;
    const pick = pickCard();
    if (!pick) return;
    sim.targets.push({
      id: sim.nextId++,
      card: pick.card,
      tone: pick.tone,
      f: launchFlight(Math.random, sim.wave),
      spin: Math.random() * 6,
      shake: 0,
    });
  }, [pickCard]);

  const endGame = useCallback(() => {
    const sim = simRef.current;
    const prev = bestStored();
    const newBest = sim.score > prev;
    if (newBest) {
      try {
        localStorage.setItem(BEST_KEY, String(sim.score));
      } catch {
        /* bỏ qua */
      }
    }
    setBest(Math.max(prev, sim.score));
    setSummary({
      score: sim.score,
      best: Math.max(prev, sim.score),
      newBest,
      correct: sim.correct,
      bestCombo: sim.bestCombo,
      wave: sim.wave,
      byTone: sim.byTone,
    });
    setPhase("over");
    cbRef.current.onFinish?.(sim.score);
  }, [setPhase]);

  const loseHeart = useCallback((cardId?: string) => {
    const sim = simRef.current;
    // Lần sai đầu với từ mới của lượt thì chưa trừ tim.
    if (!(cardId && spareLifeFor(cardId))) sim.hearts = Math.max(0, sim.hearts - 1);
    sim.combo = 0;
    sim.flash = 0.35;
    playSfxWrong();
    syncHud();
    if (sim.hearts <= 0) endGame();
  }, [endGame, syncHud]);

  const startGame = useCallback(() => {
    simRef.current = createSim();
    strokeRef.current = [];
    downRef.current = false;
    setSummary(null);
    syncHud();
    setPhase("playing");
  }, [setPhase, syncHud]);

  /** Chấm một nét vuốt đã kết thúc. */
  const judge = useCallback(
    (pts: Pt[]) => {
      const sim = simRef.current;
      if (pts.length === 0) return;
      const res = classifyStroke(pts);
      const slop = res.tone === 5 ? 10 : 4;
      const hits = sim.targets.filter((t) => strokeHitsCircle(pts, t.f.x, t.f.y, TARGET_R + slop));
      if (hits.length === 0) {
        if (res.length >= MIN_STROKE_LEN) playSfxLaser();
        return;
      }
      if (res.tone === null) {
        for (const t of hits) {
          t.shake = 0.35;
        }
        floatText(sim, hits[0].f.x, hits[0].f.y - 70, "Vuốt rõ hơn", "#E2E8F0", 22);
        return;
      }
      playSfxLaser();
      let ok = 0;
      for (const t of hits) {
        const stat = sim.byTone[t.tone];
        stat.tries += 1;
        sim.targets = sim.targets.filter((x) => x.id !== t.id);
        const right = t.tone === res.tone;
        const color = right ? TONE_COLOR[t.tone] : "#EF4444";
        for (const side of [-1, 1] as const) {
          sim.slices.push({
            x: t.f.x,
            y: t.f.y,
            vx: side * (80 + Math.random() * 60) + t.f.vx * 0.4,
            vy: t.f.vy * 0.3 - 40,
            rot: 0,
            vr: side * (1.5 + Math.random()),
            life: 0,
            side,
            hanzi: t.card.hanzi,
            wrong: !right,
          });
        }
        burst(sim, t.f.x, t.f.y, color, right ? 16 : 10);
        speakAnswer(t.card.hanzi, 0.9);
        if (right) {
          ok += 1;
          stat.hit += 1;
          const pts2 = scoreForHit(sim.combo, !showPinyinRef.current);
          sim.score += pts2;
          sim.combo += 1;
          sim.bestCombo = Math.max(sim.bestCombo, sim.combo);
          sim.correct += 1;
          sim.reveals.push({ x: t.f.x, y: t.f.y - 4, tone: t.tone, life: 0 });
          floatText(sim, t.f.x, t.f.y - 66, `+${pts2}`, color, 28);
          playSfxCorrect(sim.combo);
          cbRef.current.onCorrect(t.card, 6, `Kiếm khí · ${t.card.hanzi} · +6 XP`);
        } else {
          sim.reveals.push({ x: t.f.x, y: t.f.y - 4, tone: t.tone, life: 0 });
          floatText(sim, t.f.x, t.f.y - 66, `Đúng là thanh ${t.tone}`, "#FCA5A5", 22, 1.4);
          cbRef.current.onWrong(t.card);
          loseHeart(t.card.id);
          if (phaseRef.current !== "playing") return;
        }
      }
      if (ok >= 2) {
        const bonus = 10 * ok;
        sim.score += bonus;
        floatText(sim, WORLD_W / 2, 120, `Chém ${ok} chữ! +${bonus}`, "#FDE047", 30, 1.2);
      }
      const nextWave = waveForCount(sim.correct);
      if (nextWave > sim.wave) {
        sim.wave = nextWave;
        floatText(sim, WORLD_W / 2, 170, `Đợt ${nextWave}`, "#A5F3FC", 34, 1.3);
      }
      syncHud();
    },
    [loseHeart, syncHud]
  );

  /* Vòng lặp: cập nhật + vẽ bằng requestAnimationFrame (GPU canvas, không setInterval). */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;
    const g = canvas.getContext("2d");
    if (!g) return;
    const bg = makeBackground(dpr);
    let raf = 0;
    let last = performance.now();

    const update = (dt: number) => {
      const sim = simRef.current;
      sim.spawnTimer -= dt;
      if (sim.targets.length === 0 && sim.spawnTimer > 0.35) sim.spawnTimer = 0.35;
      if (sim.spawnTimer <= 0 && sim.targets.length < maxOnScreen(sim.wave)) {
        spawn();
        if (sim.wave >= 3 && Math.random() < 0.3 && sim.targets.length < maxOnScreen(sim.wave)) spawn();
        sim.spawnTimer = spawnIntervalSec(sim.wave) * (0.8 + Math.random() * 0.4);
      }
      for (const t of [...sim.targets]) {
        stepFlight(t.f, dt);
        t.spin += dt * 1.4;
        t.shake = Math.max(0, t.shake - dt);
        if (hasFallenOut(t.f)) {
          sim.targets = sim.targets.filter((x) => x.id !== t.id);
          floatText(sim, t.f.x, WORLD_H - 56, `Trượt · thanh ${t.tone}`, "#FCA5A5", 20, 1.3);
          loseHeart(t.card.id);
          if (phaseRef.current !== "playing") return;
        }
      }
      for (const p of sim.particles) {
        p.life += dt;
        p.vy += 520 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      sim.particles = sim.particles.filter((p) => p.life < p.max);
      for (const s of sim.slices) {
        s.life += dt;
        s.vy += 700 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vr * dt;
      }
      sim.slices = sim.slices.filter((s) => s.life < 0.7);
      for (const t of sim.texts) {
        t.life += dt;
        t.y -= 34 * dt;
      }
      sim.texts = sim.texts.filter((t) => t.life < t.max);
      for (const r of sim.reveals) r.life += dt;
      sim.reveals = sim.reveals.filter((r) => r.life < 0.9);
      sim.flash = Math.max(0, sim.flash - dt);
    };

    const draw = (now: number) => {
      const sim = simRef.current;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, WORLD_W, WORLD_H);
      g.drawImage(bg, 0, 0, WORLD_W, WORLD_H);

      for (const t of sim.targets) {
        g.save();
        const wob = t.shake > 0 ? Math.sin(t.shake * 60) * 6 : 0;
        g.translate(t.f.x + wob, t.f.y);
        // quầng sáng
        const glow = g.createRadialGradient(0, 0, TARGET_R * 0.8, 0, 0, TARGET_R * 1.7);
        glow.addColorStop(0, "rgba(253,224,71,0.28)");
        glow.addColorStop(1, "rgba(253,224,71,0)");
        g.fillStyle = glow;
        g.beginPath();
        g.arc(0, 0, TARGET_R * 1.7, 0, Math.PI * 2);
        g.fill();
        drawLantern(g, t, showPinyinRef.current);
        g.restore();
      }

      for (const s of sim.slices) {
        const a = 1 - s.life / 0.7;
        g.save();
        g.translate(s.x, s.y);
        g.rotate(s.rot);
        g.beginPath();
        if (s.side < 0) g.rect(-TARGET_R - 8, -TARGET_R - 12, TARGET_R + 8, TARGET_R * 2 + 36);
        else g.rect(0, -TARGET_R - 12, TARGET_R + 8, TARGET_R * 2 + 36);
        g.clip();
        drawLantern(
          g,
          { id: 0, card: { hanzi: s.hanzi, pinyin: "" } as VocabCard, tone: 1, f: { x: 0, y: 0, vx: 0, vy: 0, g: 0 }, spin: 0, shake: 0 },
          false,
          a
        );
        if (s.wrong) {
          g.globalAlpha = a * 0.35;
          g.fillStyle = "#EF4444";
          g.fillRect(-TARGET_R - 8, -TARGET_R - 12, TARGET_R * 2 + 16, TARGET_R * 2 + 36);
        }
        g.restore();
      }

      for (const p of sim.particles) {
        g.globalAlpha = Math.max(0, 1 - p.life / p.max);
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;

      for (const r of sim.reveals) {
        const a = Math.max(0, 1 - r.life / 0.9);
        g.save();
        g.globalAlpha = a * 0.5;
        g.fillStyle = "#0F172A";
        g.beginPath();
        g.arc(r.x, r.y, 38, 0, Math.PI * 2);
        g.fill();
        g.restore();
        drawContour(g, r.tone, r.x, r.y, 20, a);
      }

      // Vệt kiếm
      const trail = sim.trail;
      if (trail.length >= 2) {
        for (let i = 1; i < trail.length; i += 1) {
          const age = downRef.current ? 0 : now - trail[i].t;
          const a = downRef.current ? 0.35 + 0.65 * (i / trail.length) : 1 - age / STROKE_FADE_MS;
          if (a <= 0) continue;
          g.lineCap = "round";
          g.strokeStyle = `rgba(125,211,252,${(a * 0.28).toFixed(3)})`;
          g.lineWidth = 16;
          g.beginPath();
          g.moveTo(trail[i - 1].x, trail[i - 1].y);
          g.lineTo(trail[i].x, trail[i].y);
          g.stroke();
          g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
          g.lineWidth = 4.5;
          g.stroke();
        }
      }

      for (const t of sim.texts) {
        const a = Math.max(0, 1 - Math.max(0, t.life - t.max * 0.55) / (t.max * 0.45));
        g.save();
        g.globalAlpha = a;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `800 ${t.size}px "Noto Sans SC", "Be Vietnam Pro", system-ui, sans-serif`;
        g.lineWidth = 5;
        g.strokeStyle = "rgba(2,6,23,0.85)";
        g.strokeText(t.text, t.x, t.y);
        g.fillStyle = t.color;
        g.fillText(t.text, t.x, t.y);
        g.restore();
      }

      if (sim.flash > 0) {
        g.fillStyle = `rgba(239,68,68,${(sim.flash * 0.55).toFixed(3)})`;
        g.fillRect(0, 0, WORLD_W, WORLD_H);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (phaseRef.current === "playing") update(dt);
      // Dọn vệt đã mờ
      const sim = simRef.current;
      if (!downRef.current && sim.trail.length > 0 && now - sim.trail[sim.trail.length - 1].t > STROKE_FADE_MS) sim.trail = [];
      draw(now);
      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden && phaseRef.current === "playing") setPhase("paused");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [spawn, loseHeart, setPhase]);

  /* Con trỏ: bắt nét vuốt */
  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
      y: ((e.clientY - rect.top) / rect.height) * WORLD_H,
      t: performance.now(),
    };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== "playing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    downRef.current = true;
    const p = toWorld(e);
    strokeRef.current = [p];
    simRef.current.trail = [{ x: p.x, y: p.y, t: p.t }];
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!downRef.current) return;
    const p = toWorld(e);
    const pts = strokeRef.current;
    const lastPt = pts[pts.length - 1];
    if (lastPt && Math.hypot(p.x - lastPt.x, p.y - lastPt.y) < 1.5) return;
    if (pts.length < 240) pts.push(p);
    const trail = simRef.current.trail;
    trail.push({ x: p.x, y: p.y, t: p.t });
    if (trail.length > 60) trail.shift();
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!downRef.current) return;
    downRef.current = false;
    const p = toWorld(e);
    const pts = strokeRef.current;
    if (pts.length > 0) pts.push(p);
    strokeRef.current = [];
    simRef.current.trail = simRef.current.trail.map((q) => ({ ...q, t: performance.now() }));
    if (phaseRef.current === "playing") judge(pts);
  };

  const hardMode = !showPinyin;
  const gameReady = total >= 3;

  return (
    <div className="studio-card flex flex-col gap-3 rounded-3xl p-3 sm:p-4">
      {/* HUD */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5" aria-label={`${hud.hearts} mạng`}>
          {Array.from({ length: START_HEARTS }, (_, i) => (
            <Heart
              key={i}
              className={`h-6 w-6 ${i < hud.hearts ? "fill-[#FB7185] text-[#FB7185]" : "text-black/15"}`}
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          {hud.combo >= 2 && (
            <span className="flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-1 text-sm font-black text-[#C2410C]">
              <Flame className="h-4 w-4" aria-hidden="true" /> x{hud.combo}
            </span>
          )}
          <span className="font-mono-code rounded-full bg-[#EEF2FF] px-3 py-1 text-base font-black text-[#3730A3]">{hud.score}</span>
          <button
            type="button"
            onClick={() => phaseRef.current === "playing" && setPhase("paused")}
            disabled={phase !== "playing"}
            aria-label="Tạm dừng"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#17181C] shadow-xs ring-1 ring-black/10 disabled:opacity-40"
          >
            <Pause className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative mx-auto w-full max-w-[430px] overflow-hidden rounded-2xl bg-[#0F172A] shadow-lg ring-1 ring-black/20">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="block w-full select-none"
          style={{ aspectRatio: `${WORLD_W} / ${WORLD_H}`, touchAction: "none", cursor: "crosshair", WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
          aria-label="Sân chém chữ: vuốt theo đường thanh điệu của chữ"
        />
        {phase === "playing" && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-bold text-white/85">
            Đợt {hud.wave}
            {hardMode ? " · Ẩn pinyin ×1.5" : ""}
          </span>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col bg-[#0F172A]/92 text-center text-white">
            <div className="flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto p-3.5">
              <p className="text-xs font-black uppercase tracking-widest text-[#A5F3FC]">Kiếm Khí Thanh Điệu</p>
              <p className="text-base font-extrabold leading-snug">Chữ Hán bay lên. Vuốt đúng đường thanh điệu để chém!</p>
              {gameReady ? (
                <>
                  <ul className="w-full space-y-1">
                    {GESTURES.map((gst) => (
                      <li key={gst.tone} className="flex items-center gap-3 rounded-xl bg-white/10 px-2.5 py-1 text-left">
                        <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-white">
                          <ToneContour tone={gst.tone} size={32} color={TONE_COLOR[gst.tone]} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-black leading-tight">{gst.label}</span>
                          <span className="block text-sm leading-tight text-white/80">{gst.how}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <PinyinSwitch compact />
                    <AutoSpeakSwitch />
                  </div>
                  <p className="text-xs leading-snug text-white/70">Tắt Pinyin = chế độ khó (không thấy dấu thanh), điểm ×1.5.</p>
                </>
              ) : (
                <p className="rounded-xl bg-white/10 p-3 text-base">
                  Bộ từ này chưa đủ chữ đơn (một âm tiết) để chơi. Hãy chọn bộ từ HSK khác.
                </p>
              )}
            </div>
            {gameReady && (
              <div className="shrink-0 px-3.5 pb-3.5 pt-1">
                <button
                  type="button"
                  onClick={startGame}
                  className="btn-3d btn-3d-green inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
                >
                  <Play className="h-5 w-5" aria-hidden="true" /> Bắt đầu chém
                </button>
              </div>
            )}
          </div>
        )}

        {phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0F172A]/88 p-4 text-center text-white">
            <p className="text-2xl font-extrabold">Tạm dừng</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <PinyinSwitch compact />
              <AutoSpeakSwitch />
            </div>
            <button
              type="button"
              onClick={() => setPhase("playing")}
              className="btn-3d btn-3d-green inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
            >
              <Play className="h-5 w-5" aria-hidden="true" /> Tiếp tục
            </button>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/12 px-5 py-2 text-base font-bold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Chơi lại từ đầu
            </button>
          </div>
        )}

        {phase === "over" && summary && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 overflow-y-auto bg-[#0F172A]/92 p-4 text-center text-white">
            <p className="text-sm font-black uppercase tracking-widest text-[#FCA5A5]">Hết mạng</p>
            <p className="font-mono-code text-5xl font-black text-[#FDE047]">{summary.score}</p>
            <p className="text-sm font-bold text-white/80">
              {summary.newBest ? "🏆 Kỷ lục mới!" : `Kỷ lục: ${summary.best}`} · Chém đúng {summary.correct} chữ · Combo cao nhất x{summary.bestCombo}
            </p>
            <ul className="grid w-full grid-cols-5 gap-1.5">
              {GESTURES.map((gst) => {
                const st = summary.byTone[gst.tone];
                return (
                  <li key={gst.tone} className="rounded-xl bg-white/10 px-1 py-1.5">
                    <span className="mx-auto flex h-8 w-10 items-center justify-center rounded-md bg-white">
                      <ToneContour tone={gst.tone} size={28} color={TONE_COLOR[gst.tone]} />
                    </span>
                    <span className="font-mono-code mt-1 block text-sm font-black">{st.tries === 0 ? "–" : `${st.hit}/${st.tries}`}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-white/70">Số chữ chém đúng trên số lần chém, theo từng thanh. Thanh nào thấp thì luyện thêm.</p>
            <button
              type="button"
              onClick={startGame}
              className="btn-3d btn-3d-green mt-1 inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" /> Chơi lại
            </button>
          </div>
        )}
      </div>

      {/* Chú giải cử chỉ luôn hiện để vừa chơi vừa nhớ */}
      <ul className="grid grid-cols-5 gap-1.5" aria-label="Cách vuốt từng thanh">
        {GESTURES.map((gst) => (
          <li key={gst.tone} className="flex flex-col items-center rounded-xl bg-[#FAF8F4] px-1 py-1.5 text-center ring-1 ring-black/8">
            <ToneContour tone={gst.tone} size={30} color={TONE_COLOR[gst.tone]} />
            <span className="mt-0.5 text-xs font-extrabold leading-tight text-[#17181C]">{gst.tone === 5 ? "Nhẹ" : `Thanh ${gst.tone}`}</span>
            <span className="text-xs leading-tight text-[#5A616E]">{gst.how.split(":")[0]}</span>
          </li>
        ))}
      </ul>
      <p className="text-center text-xs text-[#5A616E]">Kỷ lục của bạn: {best}</p>
    </div>
  );
}
