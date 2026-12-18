import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Flame, Heart, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import type { VocabCard } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { speakAnswer } from "../lib/audioPref";
import { playSfxCorrect, playSfxLaser, playSfxWrong } from "../lib/gameSfx";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import { GROUND, drawFighter, type Fighter } from "../lib/stickRender";
import {
  BAND_LABEL,
  DUCK_DUR,
  JUMP_DUR,
  bandForPosture,
  buildGateQuestion,
  gateGapFor,
  jumpLift,
  pickGateCard,
  scoreForGate,
  speedForCount,
  type Band,
  type GateQuestion,
  type Posture,
} from "../lib/streetRun";
import { AutoSpeakSwitch, PinyinSwitch } from "./LearnerControls";
import { spareLifeFor } from "../lib/practiceMix";

export interface StreetRunGameProps {
  pool: VocabCard[];
  allCards: VocabCard[];
  autoAudio: boolean;
  getCardStatus: (cardId: string) => "wrong" | "mastered" | "new";
  onCorrect: (card: VocabCard, xp: number, label: string) => void;
  onWrong: (card: VocabCard) => void;
  onFinish?: (score: number) => void;
}

const W = 360;
const H = 470;
const GROUND_Y = 392;
const RUNNER_X = 92;
const SCALE = 0.86;
const START_HEARTS = 3;
const GATE_SPAWN_X = W + 70;
const BEST_KEY = "hanngu-streetrun-best-v1";
const BAND_Y = [150, 230, 310] as const;
const PANEL_W = 104;
const PANEL_H = 76;
const BAND_STYLE = [
  { fill: "#DBEAFE", stroke: "#3B82F6", ink: "#1D4ED8", mark: "↑" },
  { fill: "#DCFCE7", stroke: "#16A34A", ink: "#15803D", mark: "→" },
  { fill: "#FEF3C7", stroke: "#D97706", ink: "#B45309", mark: "↓" },
] as const;
const FONT_FAMILY = '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif';

interface Gate {
  id: number;
  x: number;
  q: GateQuestion;
  result: "pending" | "right" | "wrong";
  chosen: Band | null;
  fade: number;
}
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
interface Pop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}
interface Sim {
  gates: Gate[];
  sparks: Spark[];
  pops: Pop[];
  posture: Posture;
  queued: { action: "jump" | "duck"; expire: number } | null;
  hurt: number;
  flash: number;
  nextGateX: number;
  nextId: number;
  dist: number;
  speed: number;
  hearts: number;
  score: number;
  combo: number;
  bestCombo: number;
  correct: number;
  wrong: number;
  recent: string[];
  time: number;
}

function createSim(): Sim {
  return {
    gates: [],
    sparks: [],
    pops: [],
    posture: { action: "run", t: 0 },
    queued: null,
    hurt: 0,
    flash: 0,
    nextGateX: GATE_SPAWN_X + 60,
    nextId: 1,
    dist: 0,
    speed: speedForCount(0),
    hearts: START_HEARTS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    correct: 0,
    wrong: 0,
    recent: [],
    time: 0,
  };
}

function storedBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

/* ───────────────────────── Nền phố (vẽ sẵn, cuộn theo tầng) ───────────────────────── */

function makeTile(dpr: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = h * dpr;
  const g = c.getContext("2d");
  if (g) {
    g.scale(dpr, dpr);
    paint(g);
  }
  return c;
}

function makeLayers(dpr: number) {
  const far = makeTile(dpr, 200, (g) => {
    g.fillStyle = "#A7C4BC";
    g.beginPath();
    g.moveTo(0, 200);
    for (let x = 0; x <= W; x += 6) g.lineTo(x, 120 - 42 * Math.sin((x / W) * Math.PI * 4 + 0.6) - 18 * Math.sin((x / W) * Math.PI * 8));
    g.lineTo(W, 200);
    g.fill();
    // chùa xa
    g.fillStyle = "#7FA399";
    for (const px of [70, 250]) {
      for (let k = 0; k < 3; k += 1) {
        const w = 44 - k * 10;
        const y = 100 - k * 20;
        g.fillRect(px - w / 2 + 4, y, w - 8, 14);
        g.beginPath();
        g.moveTo(px - w / 2 - 6, y);
        g.lineTo(px, y - 11);
        g.lineTo(px + w / 2 + 6, y);
        g.fill();
      }
    }
  });
  const mid = makeTile(dpr, 230, (g) => {
    const shops = [
      { x: 0, w: 120, h: 130, wall: "#F5E6C8", roof: "#9B2C2C" },
      { x: 120, w: 100, h: 160, wall: "#EBD3A0", roof: "#7C2D12" },
      { x: 220, w: 140, h: 120, wall: "#F3DDB6", roof: "#9B2C2C" },
    ];
    for (const s of shops) {
      const top = 230 - s.h;
      g.fillStyle = s.wall;
      g.fillRect(s.x + 2, top, s.w - 4, s.h);
      g.fillStyle = s.roof;
      g.beginPath();
      g.moveTo(s.x - 4, top + 6);
      g.lineTo(s.x + s.w / 2, top - 22);
      g.lineTo(s.x + s.w + 4, top + 6);
      g.closePath();
      g.fill();
      g.fillStyle = "rgba(120,53,15,0.35)";
      for (let wx = s.x + 14; wx < s.x + s.w - 26; wx += 34) g.fillRect(wx, top + 30, 20, 30);
      g.fillStyle = "#7C2D12";
      g.fillRect(s.x + s.w / 2 - 14, 230 - 46, 28, 46);
      // đèn lồng đỏ
      for (const lx of [s.x + 18, s.x + s.w - 18]) {
        g.strokeStyle = "#7C2D12";
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(lx, top + 8);
        g.lineTo(lx, top + 18);
        g.stroke();
        g.fillStyle = "#DC2626";
        g.beginPath();
        g.ellipse(lx, top + 28, 8, 10, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  const road = makeTile(dpr, H - GROUND_Y, (g) => {
    g.fillStyle = "#6B7280";
    g.fillRect(0, 0, W, H - GROUND_Y);
    g.fillStyle = "#9CA3AF";
    g.fillRect(0, 0, W, 8);
    g.fillStyle = "rgba(255,255,255,0.5)";
    for (let x = 10; x < W; x += 60) g.fillRect(x, 44, 34, 5);
    g.fillStyle = "rgba(0,0,0,0.12)";
    for (let x = 0; x < W; x += 90) g.fillRect(x, 8, 2, 20);
  });
  return { far, mid, road };
}

function drawTiled(g: CanvasRenderingContext2D, tile: HTMLCanvasElement, y: number, h: number, offset: number) {
  const o = ((offset % W) + W) % W;
  g.drawImage(tile, -o, y, W, h);
  g.drawImage(tile, W - o, y, W, h);
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawGate(g: CanvasRenderingContext2D, gate: Gate, showPinyin: boolean) {
  const cx = gate.x;
  const alpha = gate.result === "pending" ? 1 : Math.max(0, gate.fade);
  g.save();
  g.globalAlpha = alpha;
  // cột + mái
  g.fillStyle = "#9B2C2C";
  g.fillRect(cx - 66, 112, 10, GROUND_Y - 112);
  g.fillRect(cx + 56, 112, 10, GROUND_Y - 112);
  g.fillStyle = "#7C2D12";
  g.fillRect(cx - 70, 126, 140, 10);
  g.fillStyle = "#1F2937";
  g.beginPath();
  g.moveTo(cx - 86, 118);
  g.quadraticCurveTo(cx, 84, cx + 86, 118);
  g.lineTo(cx + 70, 126);
  g.lineTo(cx - 70, 126);
  g.closePath();
  g.fill();
  g.fillStyle = "#FBBF24";
  g.fillRect(cx - 86, 116, 172, 3);
  // đèn lồng treo
  g.fillStyle = "#DC2626";
  g.beginPath();
  g.ellipse(cx, 140, 7, 9, 0, 0, Math.PI * 2);
  g.fill();

  for (let b = 0; b < 3; b += 1) {
    const band = b as Band;
    const st = BAND_STYLE[band];
    const opt = gate.q.options[band];
    const px = cx - PANEL_W / 2;
    const py = BAND_Y[band];
    const isCorrect = band === gate.q.correctBand;
    let fill: string = st.fill;
    let stroke: string = st.stroke;
    let lw = 3;
    if (gate.result !== "pending") {
      if (isCorrect) {
        fill = "#BBF7D0";
        stroke = "#16A34A";
        lw = 5;
      } else if (gate.chosen === band) {
        fill = "#FECACA";
        stroke = "#DC2626";
        lw = 5;
      }
    }
    g.fillStyle = fill;
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    roundRect(g, px, py, PANEL_W, PANEL_H, 12);
    g.fill();
    g.stroke();
    // dấu hướng
    g.fillStyle = st.ink;
    g.font = `800 15px ${FONT_FAMILY}`;
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText(st.mark, px + 8, py + 5);
    // chữ Hán
    const len = Array.from(opt.hanzi).length;
    const size = len <= 2 ? 46 : len === 3 ? 34 : 27;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#111827";
    g.font = `800 ${size}px ${FONT_FAMILY}`;
    g.fillText(opt.hanzi, cx, py + (showPinyin ? 31 : PANEL_H / 2));
    if (showPinyin) {
      g.font = '700 13px ui-monospace, "SF Mono", Menlo, monospace';
      g.fillStyle = st.ink;
      g.fillText(opt.pinyin, cx, py + 62);
    }
  }
  g.restore();
}

/* ───────────────────────── Component ───────────────────────── */

type Phase = "ready" | "playing" | "paused" | "over";

interface Hud {
  hearts: number;
  score: number;
  combo: number;
  speed: number;
}
interface Summary {
  score: number;
  best: number;
  newBest: boolean;
  correct: number;
  wrong: number;
  bestCombo: number;
  meters: number;
}

export default function StreetRunGame({ pool, allCards, getCardStatus, onCorrect, onWrong, onFinish }: StreetRunGameProps) {
  const [showPinyin] = useShowPinyin();
  const showPinyinRef = useRef(showPinyin);
  showPinyinRef.current = showPinyin;

  const usable = useMemo(() => {
    const base = pool.length >= 6 ? pool : allCards;
    return base.filter((c) => c.hanzi && c.vietnamese && Array.from(c.hanzi).length <= 4);
  }, [pool, allCards]);
  const poolRef = useRef(usable);
  poolRef.current = usable;
  const allRef = useRef(allCards);
  allRef.current = allCards;
  const statusRef = useRef(getCardStatus);
  statusRef.current = getCardStatus;
  const cbRef = useRef({ onCorrect, onWrong, onFinish });
  cbRef.current = { onCorrect, onWrong, onFinish };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<Sim>(createSim());
  const phaseRef = useRef<Phase>("ready");
  const gestureRef = useRef<{ y: number; fired: boolean } | null>(null);
  const fighterRef = useRef<Fighter>({
    x: RUNNER_X,
    facing: 1,
    scale: SCALE,
    color: "#111827",
    accent: "#DC2626",
    weapon: "none",
    hat: "band",
    anim: "run",
    t: 0,
    dur: 0,
    lunge: 0,
    flash: 0,
    aura: 0,
    rage: false,
  });

  const [phase, setPhaseState] = useState<Phase>("ready");
  const [hud, setHud] = useState<Hud>({ hearts: START_HEARTS, score: 0, combo: 0, speed: speedForCount(0) });
  const [prompt, setPrompt] = useState<GateQuestion | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [best, setBest] = useState(storedBest);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const syncHud = useCallback(() => {
    const s = simRef.current;
    setHud({ hearts: s.hearts, score: s.score, combo: s.combo, speed: s.speed });
  }, []);
  const syncPrompt = useCallback(() => {
    const g = simRef.current.gates.find((x) => x.result === "pending") ?? null;
    setPrompt((old) => (old === (g?.q ?? null) ? old : g?.q ?? null));
  }, []);

  const spawnGate = useCallback(() => {
    const sim = simRef.current;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const card = pickGateCard(poolRef.current, statusRef.current, sim.recent);
      if (!card) return false;
      const kind = Math.random() < 0.25 ? "listen" : "meaning";
      const q = buildGateQuestion(card, allRef.current, kind);
      if (!q) {
        sim.recent.push(card.id);
        continue;
      }
      sim.recent.push(card.id);
      if (sim.recent.length > 10) sim.recent.shift();
      sim.gates.push({ id: sim.nextId++, x: GATE_SPAWN_X, q, result: "pending", chosen: null, fade: 1 });
      if (q.kind === "listen" && sim.gates.filter((x) => x.result === "pending").length === 1) void speakChinese(card.hanzi, 0.9);
      return true;
    }
    return false;
  }, []);

  const endGame = useCallback(() => {
    const sim = simRef.current;
    const prev = storedBest();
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
      wrong: sim.wrong,
      bestCombo: sim.bestCombo,
      meters: Math.round(sim.dist / 36),
    });
    setPhase("over");
    cbRef.current.onFinish?.(sim.score);
  }, [setPhase]);

  const startGame = useCallback(() => {
    simRef.current = createSim();
    fighterRef.current.anim = "run";
    fighterRef.current.aura = 0;
    fighterRef.current.flash = 0;
    setSummary(null);
    setPrompt(null);
    syncHud();
    setPhase("playing");
  }, [setPhase, syncHud]);

  /** Nhận lệnh nhảy/cúi (có bộ đệm ngắn để bấm sớm không bị mất). */
  const doAction = useCallback((action: "jump" | "duck") => {
    if (phaseRef.current !== "playing") return;
    const sim = simRef.current;
    if (sim.hurt > 0.25) return;
    if (sim.posture.action === "run") {
      sim.posture = { action, t: 0 };
      sim.queued = null;
      playSfxLaser();
    } else {
      sim.queued = { action, expire: sim.time + 0.3 };
    }
  }, []);

  /** Cổng đi ngang qua người chạy: chấm tầng đã chọn. */
  const resolveGate = useCallback(
    (gate: Gate) => {
      const sim = simRef.current;
      const chosen = bandForPosture(sim.posture);
      gate.chosen = chosen;
      const right = chosen === gate.q.correctBand;
      gate.result = right ? "right" : "wrong";
      const card = gate.q.card;
      speakAnswer(card.hanzi, 0.9);
      const px = RUNNER_X;
      if (right) {
        const pts = scoreForGate(sim.combo);
        sim.score += pts;
        sim.combo += 1;
        sim.bestCombo = Math.max(sim.bestCombo, sim.combo);
        sim.correct += 1;
        sim.speed = speedForCount(sim.correct);
        sim.pops.push({ x: px + 30, y: GROUND_Y - 150, text: `+${pts}`, color: "#16A34A", life: 0 });
        for (let i = 0; i < 18; i += 1) {
          const a = Math.random() * Math.PI * 2;
          sim.sparks.push({ x: px + 10, y: GROUND_Y - 70, vx: Math.cos(a) * (60 + Math.random() * 200), vy: Math.sin(a) * (60 + Math.random() * 200) - 80, life: 0, max: 0.5 + Math.random() * 0.4, color: ["#FDE047", "#4ADE80", "#38BDF8"][i % 3], size: 2 + Math.random() * 3 });
        }
        playSfxCorrect(sim.combo);
        cbRef.current.onCorrect(card, 8, `Chạy phố · ${card.hanzi} · +8 XP`);
      } else {
        sim.combo = 0;
        sim.wrong += 1;
        sim.hurt = 0.5;
        sim.flash = 0.35;
        const spared = spareLifeFor(card.id);
        if (!spared) sim.hearts = Math.max(0, sim.hearts - 1);
        sim.pops.push({ x: px + 30, y: GROUND_Y - 150, text: `Đúng là: ${card.hanzi}`, color: "#DC2626", life: 0 });
        if (spared) sim.pops.push({ x: px + 30, y: GROUND_Y - 178, text: "Từ mới, chưa mất tim", color: "#2563EB", life: 0 });
        playSfxWrong();
        cbRef.current.onWrong(card);
      }
      syncHud();
      syncPrompt();
      if (!right && sim.hearts <= 0) endGame();
    },
    [endGame, syncHud, syncPrompt]
  );

  /* Vòng lặp bằng requestAnimationFrame: cập nhật + vẽ canvas, không setInterval */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const g = canvas.getContext("2d");
    if (!g) return;
    const layers = makeLayers(dpr);
    const clouds = [
      { x: 40, y: 50, s: 1 },
      { x: 210, y: 86, s: 0.7 },
      { x: 320, y: 34, s: 0.85 },
    ];
    let raf = 0;
    let last = performance.now();

    const update = (dt: number) => {
      const sim = simRef.current;
      const f = fighterRef.current;
      sim.time += dt;
      sim.dist += sim.speed * dt;
      // tư thế
      if (sim.posture.action !== "run") {
        sim.posture.t += dt;
        const dur = sim.posture.action === "jump" ? JUMP_DUR : DUCK_DUR;
        if (sim.posture.t >= dur) {
          sim.posture = { action: "run", t: 0 };
          if (sim.queued && sim.queued.expire > sim.time) {
            sim.posture = { action: sim.queued.action, t: 0 };
          }
          sim.queued = null;
        }
      }
      sim.hurt = Math.max(0, sim.hurt - dt);
      sim.flash = Math.max(0, sim.flash - dt);
      // cổng
      sim.nextGateX -= sim.speed * dt;
      if (sim.nextGateX <= GATE_SPAWN_X && sim.gates.filter((x) => x.result === "pending").length === 0) {
        if (spawnGate()) {
          sim.nextGateX = GATE_SPAWN_X + gateGapFor(sim.speed);
          syncPrompt();
        } else {
          sim.nextGateX = GATE_SPAWN_X + 200;
        }
      }
      for (const gate of [...sim.gates]) {
        gate.x -= sim.speed * dt;
        if (gate.result === "pending" && gate.x <= RUNNER_X) {
          resolveGate(gate);
          if (phaseRef.current !== "playing") return;
        }
        if (gate.result !== "pending") gate.fade -= dt * 0.9;
      }
      sim.gates = sim.gates.filter((x) => x.x > -120 && x.fade > 0);
      for (const s of sim.sparks) {
        s.life += dt;
        s.vy += 420 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      sim.sparks = sim.sparks.filter((s) => s.life < s.max);
      for (const p of sim.pops) {
        p.life += dt;
        p.y -= 30 * dt;
      }
      sim.pops = sim.pops.filter((p) => p.life < 1.1);
      // người chạy
      f.aura = sim.combo >= 5 ? 1 : 0;
      f.flash = sim.hurt > 0 ? 0.6 : 0;
      if (sim.hurt > 0) {
        f.anim = "stumble";
        f.dur = 0.5;
        f.t = 0.5 - sim.hurt;
      } else if (sim.posture.action === "jump") {
        f.anim = "jump";
        f.dur = JUMP_DUR;
        f.t = sim.posture.t;
      } else if (sim.posture.action === "duck") {
        f.anim = "duck";
        f.dur = DUCK_DUR;
        f.t = sim.posture.t;
      } else {
        f.anim = "run";
        f.dur = 0;
        f.t = 0;
      }
    };

    const draw = () => {
      const sim = simRef.current;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, "#7DD3FC");
      sky.addColorStop(1, "#FEF3C7");
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      // mặt trời
      g.fillStyle = "rgba(254,240,138,0.9)";
      g.beginPath();
      g.arc(286, 70, 26, 0, Math.PI * 2);
      g.fill();
      // mây
      g.fillStyle = "rgba(255,255,255,0.85)";
      for (const c of clouds) {
        const cx = (((c.x - sim.dist * 0.05 * c.s) % (W + 120)) + (W + 120)) % (W + 120) - 60;
        g.beginPath();
        g.ellipse(cx, c.y, 34 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
        g.ellipse(cx + 18 * c.s, c.y - 8 * c.s, 22 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
        g.fill();
      }
      drawTiled(g, layers.far, GROUND_Y - 200, 200, sim.dist * 0.12);
      drawTiled(g, layers.mid, GROUND_Y - 230, 230, sim.dist * 0.4);
      drawTiled(g, layers.road, GROUND_Y, H - GROUND_Y, sim.dist);

      // cổng phía sau người chạy được vẽ trước, người chạy đi xuyên qua
      for (const gate of sim.gates) drawGate(g, gate, showPinyinRef.current);

      // vệt gió khi nhanh
      if (sim.speed > 150) {
        g.strokeStyle = "rgba(255,255,255,0.35)";
        g.lineWidth = 2;
        for (let i = 0; i < 5; i += 1) {
          const y = 180 + ((i * 53 + sim.dist * 0.3) % 190);
          const x = W - ((sim.dist * 1.4 + i * 97) % (W + 60)) + 30;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 34, y);
          g.stroke();
        }
      }

      const f = fighterRef.current;
      const lift = sim.posture.action === "jump" && sim.hurt <= 0 ? 58 * jumpLift(sim.posture.t / JUMP_DUR) : 0;
      g.save();
      g.translate(0, GROUND_Y - GROUND);
      drawFighter(g, f, sim.time, lift);
      g.restore();

      for (const s of sim.sparks) {
        g.globalAlpha = Math.max(0, 1 - s.life / s.max);
        g.fillStyle = s.color;
        g.beginPath();
        g.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      for (const p of sim.pops) {
        g.save();
        g.globalAlpha = Math.max(0, 1 - Math.max(0, p.life - 0.6) / 0.5);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `800 26px ${FONT_FAMILY}`;
        g.lineWidth = 5;
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.strokeText(p.text, Math.min(W - 70, Math.max(70, p.x + 20)), p.y);
        g.fillStyle = p.color;
        g.fillText(p.text, Math.min(W - 70, Math.max(70, p.x + 20)), p.y);
        g.restore();
      }
      if (sim.flash > 0) {
        g.fillStyle = `rgba(239,68,68,${(sim.flash * 0.5).toFixed(3)})`;
        g.fillRect(0, 0, W, H);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (phaseRef.current === "playing") update(dt);
      else if (phaseRef.current === "ready") {
        // màn chờ: người chạy tại chỗ, phố vẫn trôi nhẹ
        simRef.current.time += dt;
        simRef.current.dist += 40 * dt;
      }
      draw();
      raf = window.requestAnimationFrame(frame);
    };
    raf = window.requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden && phaseRef.current === "playing") setPhase("paused");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === " " || e.key === "w" || e.key === "W") {
        if (phaseRef.current === "playing") {
          e.preventDefault();
          doAction("jump");
        }
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        if (phaseRef.current === "playing") {
          e.preventDefault();
          doAction("duck");
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
    };
  }, [spawnGate, resolveGate, syncPrompt, doAction, setPhase]);

  /* Vuốt lên/xuống hoặc chạm trên canvas */
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== "playing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gestureRef.current = { y: e.clientY, fired: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const gst = gestureRef.current;
    if (!gst || gst.fired) return;
    const dy = e.clientY - gst.y;
    if (dy < -22) {
      gst.fired = true;
      doAction("jump");
    } else if (dy > 22) {
      gst.fired = true;
      doAction("duck");
    }
  };
  const onPointerUp = () => {
    const gst = gestureRef.current;
    gestureRef.current = null;
    if (gst && !gst.fired) doAction("jump"); // chạm = nhảy
  };

  const canPlay = usable.length >= 6;

  return (
    <div className="studio-card flex flex-col gap-3 rounded-3xl p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5" aria-label={`${hud.hearts} mạng`}>
          {Array.from({ length: START_HEARTS }, (_, i) => (
            <Heart key={i} className={`h-7 w-7 ${i < hud.hearts ? "fill-[#FB7185] text-[#FB7185]" : "text-black/15"}`} aria-hidden="true" />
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

      {/* Câu hỏi của cổng đang tới */}
      <div className="flex min-h-[76px] items-center justify-between gap-3 rounded-2xl bg-[#FFF7E6] px-4 py-2.5 ring-1 ring-[#F4B942]/40">
        {phase === "ready" || !prompt ? (
          <p className="text-base font-bold text-[#7A4B0B]">{phase === "playing" ? "Chuẩn bị, cổng tiếp theo đang tới…" : "Chạy qua đúng tầng của chữ Hán đúng nghĩa."}</p>
        ) : prompt.kind === "meaning" ? (
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wide text-[#B45309]">Chọn chữ Hán có nghĩa</p>
            <p className="vi-text text-2xl font-extrabold leading-tight text-[#17181C]">{prompt.card.vietnamese}</p>
          </div>
        ) : (
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wide text-[#B45309]">Nghe và chọn chữ Hán</p>
            <p className="text-2xl font-extrabold leading-tight text-[#17181C]">Từ vừa đọc là gì?</p>
          </div>
        )}
        {prompt && phase === "playing" && (
          <button
            type="button"
            onClick={() => void speakChinese(prompt.card.hanzi, 0.9)}
            aria-label="Nghe lại"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#D93829] shadow-xs ring-1 ring-black/10"
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-[430px] overflow-hidden rounded-2xl bg-[#7DD3FC] shadow-lg ring-1 ring-black/15">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="block w-full select-none"
          style={{ aspectRatio: `${W} / ${H}`, touchAction: "none", WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
          aria-label="Con phố: nhảy, chạy hoặc cúi để chọn tầng đáp án"
        />
        {phase === "playing" && (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/35 px-2.5 py-0.5 text-xs font-bold text-white/90">
            Tốc độ ×{(hud.speed / 110).toFixed(1)}
          </span>
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 flex flex-col bg-[#0F172A]/80 text-center text-white">
            <div className="flex min-h-0 flex-1 flex-col items-center gap-2.5 overflow-y-auto p-3.5">
              <p className="text-xs font-black uppercase tracking-widest text-[#FDE68A]">Người Que Chạy Phố</p>
              <p className="text-base font-extrabold leading-snug">Cổng gỗ có 3 tầng chữ Hán. Chọn đúng tầng của chữ có nghĩa được hỏi!</p>
              {canPlay ? (
                <>
                  <ul className="w-full space-y-1.5">
                    {([0, 1, 2] as Band[]).map((b) => (
                      <li key={b} className="flex items-center gap-3 rounded-xl bg-white/12 px-3 py-1.5 text-left">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl font-black"
                          style={{ background: BAND_STYLE[b].fill, color: BAND_STYLE[b].ink }}
                        >
                          {BAND_STYLE[b].mark}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-black leading-tight">Tầng {b === 0 ? "trên" : b === 1 ? "giữa" : "dưới"}: {BAND_LABEL[b]}</span>
                          <span className="block text-sm leading-tight text-white/80">
                            {b === 0 ? "Vuốt lên hoặc chạm màn hình" : b === 1 ? "Không cần làm gì, cứ chạy" : "Vuốt xuống hoặc bấm nút Cúi"}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <PinyinSwitch compact />
                    <AutoSpeakSwitch />
                  </div>
                  <p className="text-xs leading-snug text-white/75">Cổng sau sẽ nhanh dần. Chọn sai tầng mất 1 trong 3 mạng.</p>
                </>
              ) : (
                <p className="rounded-xl bg-white/12 p-3 text-base">Bộ từ này chưa đủ từ để chơi. Hãy chọn bộ từ HSK khác.</p>
              )}
            </div>
            {canPlay && (
              <div className="shrink-0 px-3.5 pb-3.5 pt-1">
                <button
                  type="button"
                  onClick={startGame}
                  className="btn-3d btn-3d-green inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
                >
                  <Play className="h-5 w-5" aria-hidden="true" /> Bắt đầu chạy
                </button>
              </div>
            )}
          </div>
        )}

        {phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0F172A]/85 p-4 text-center text-white">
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
            <button type="button" onClick={startGame} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/12 px-5 py-2 text-base font-bold">
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Chạy lại từ đầu
            </button>
          </div>
        )}

        {phase === "over" && summary && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 overflow-y-auto bg-[#0F172A]/88 p-4 text-center text-white">
            <p className="text-sm font-black uppercase tracking-widest text-[#FCA5A5]">Hết mạng</p>
            <p className="font-mono-code text-5xl font-black text-[#FDE047]">{summary.score}</p>
            <p className="text-sm font-bold text-white/85">{summary.newBest ? "🏆 Kỷ lục mới!" : `Kỷ lục: ${summary.best}`}</p>
            <ul className="grid w-full grid-cols-3 gap-2">
              <li className="rounded-xl bg-white/12 px-1 py-2">
                <span className="font-mono-code block text-2xl font-black">{summary.meters}m</span>
                <span className="text-xs text-white/75">Quãng đường</span>
              </li>
              <li className="rounded-xl bg-white/12 px-1 py-2">
                <span className="font-mono-code block text-2xl font-black">
                  {summary.correct}/{summary.correct + summary.wrong}
                </span>
                <span className="text-xs text-white/75">Cổng đúng</span>
              </li>
              <li className="rounded-xl bg-white/12 px-1 py-2">
                <span className="font-mono-code block text-2xl font-black">x{summary.bestCombo}</span>
                <span className="text-xs text-white/75">Combo cao nhất</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={startGame}
              className="btn-3d btn-3d-green mt-1 inline-flex min-h-[52px] items-center gap-2 rounded-2xl px-8 py-3 text-lg font-extrabold"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" /> Chạy lại
            </button>
          </div>
        )}
      </div>

      {/* Nút điều khiển cho ngón cái */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doAction("jump");
          }}
          disabled={phase !== "playing"}
          className="btn-3d btn-3d-blue flex min-h-[60px] items-center justify-center gap-2 rounded-2xl text-xl font-extrabold disabled:opacity-50"
        >
          <ArrowUp className="h-6 w-6" aria-hidden="true" /> Nhảy
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            doAction("duck");
          }}
          disabled={phase !== "playing"}
          className="btn-3d btn-3d-amber flex min-h-[60px] items-center justify-center gap-2 rounded-2xl text-xl font-extrabold disabled:opacity-50"
        >
          <ArrowDown className="h-6 w-6" aria-hidden="true" /> Cúi
        </button>
      </div>
      <p className="text-center text-xs text-[#5A616E]">Kỷ lục của bạn: {best} · Bàn phím: ↑ nhảy, ↓ cúi</p>
    </div>
  );
}
