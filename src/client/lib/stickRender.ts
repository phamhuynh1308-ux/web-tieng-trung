/**
 * Võ Đài Người Que — vẽ người que bằng canvas 2D (không phụ thuộc React).
 * Mọi tọa độ là "logic" 640×300; component lo việc co giãn theo màn hình + DPR.
 */
import type { Weapon } from "./stickFight";

export const LW = 640;
export const LH = 300;
export const GROUND = 254;

export type Anim =
  | "idle"
  | "punch"
  | "kick"
  | "super"
  | "windupHigh"
  | "windupLow"
  | "strikeHigh"
  | "strikeLow"
  | "jump"
  | "duck"
  | "hit"
  | "ko"
  | "win"
  | "stumble"
  | "run";

export type Hat = "band" | "straw" | "bald" | "ninja" | "beard" | "leaf";

export interface Fighter {
  x: number;
  facing: 1 | -1;
  scale: number;
  color: string;
  accent: string;
  weapon: Weapon;
  hat: Hat;
  anim: Anim;
  /** Thời gian đã chạy của anim (giây). */
  t: number;
  /** Độ dài anim (giây); 0 = lặp/giữ. */
  dur: number;
  /** Độ lao tới phía đối thủ (px logic). */
  lunge: number;
  /** 0..1 nháy trắng khi trúng đòn. */
  flash: number;
  /** 0..1 hào quang khi có combo. */
  aura: number;
  rage: boolean;
}

export interface Pose {
  drop: number;
  jump: number;
  lean: number;
  hipDx: number;
  tilt: number;
  fF: [number, number];
  fB: [number, number];
  hF: [number, number];
  hB: [number, number];
  wAng: number;
  slash: number;
  rot: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const easeOut = (k: number) => 1 - (1 - k) * (1 - k) * (1 - k);
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const mixV = (a: [number, number], b: [number, number], k: number): [number, number] => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

const GUARD_HF: [number, number] = [32, 4];
const GUARD_HB: [number, number] = [20, -2];
const STAND_FF: [number, number] = [24, 0];
const STAND_FB: [number, number] = [-18, 0];

function basePose(): Pose {
  return {
    drop: 8,
    jump: 0,
    lean: 0.08,
    hipDx: 0,
    tilt: 0,
    fF: [...STAND_FF],
    fB: [...STAND_FB],
    hF: [...GUARD_HF],
    hB: [...GUARD_HB],
    wAng: 1.0,
    slash: 0,
    rot: 0,
  };
}

/** Tư thế của một người que ở thời điểm hiện tại. `time` = đồng hồ toàn cục (giây) cho chuyển động lặp. */
export function poseFor(f: Fighter, time: number): Pose {
  const p = basePose();
  const u = f.dur > 0 ? clamp01(f.t / f.dur) : 0;
  const bob = Math.sin(time * 5.2 + (f.facing === 1 ? 0 : 1.7)) * 2.4;
  switch (f.anim) {
    case "idle": {
      p.drop = 9 + bob;
      p.hF = [GUARD_HF[0] + Math.sin(time * 5.2) * 2, GUARD_HF[1] + Math.cos(time * 5.2) * 2];
      if (f.rage) p.drop += Math.sin(time * 22) * 1.8;
      break;
    }
    case "punch": {
      const pull = easeOut(seg(u, 0, 0.3));
      const hit = easeOut(seg(u, 0.3, 0.55));
      const back = easeInOut(seg(u, 0.62, 1));
      p.hF = mixV(mixV(GUARD_HF, [4, -2], pull), [72, 4], hit);
      p.hF = mixV(p.hF, GUARD_HF, back);
      p.lean = 0.08 + 0.3 * hit * (1 - back) - 0.1 * pull * (1 - hit);
      p.hB = mixV(GUARD_HB, [-4, 8], hit * (1 - back));
      p.drop = 10 + 4 * hit * (1 - back);
      p.wAng = 0.9 - 1.1 * hit * (1 - back);
      p.slash = hit * (1 - back);
      break;
    }
    case "kick": {
      const chamber = easeOut(seg(u, 0, 0.3));
      const strike = easeOut(seg(u, 0.3, 0.55));
      const back = easeInOut(seg(u, 0.65, 1));
      p.fF = mixV(mixV(STAND_FF, [22, 36], chamber), [78, 44], strike);
      p.fF = mixV(p.fF, STAND_FF, back);
      p.fB = [-10, 0];
      p.lean = 0.08 - 0.34 * strike * (1 - back);
      p.hB = mixV(GUARD_HB, [-26, 10], strike * (1 - back));
      p.hF = mixV(GUARD_HF, [-6, 26], strike * (1 - back));
      p.drop = 10;
      p.slash = strike * (1 - back);
      break;
    }
    case "super": {
      const rise = easeOut(seg(u, 0, 0.3));
      const fall = easeInOut(seg(u, 0.72, 1));
      p.jump = 44 * rise * (1 - fall);
      p.fF = mixV(STAND_FF, [86, 52 + 20 * rise], easeOut(seg(u, 0.1, 0.45)));
      p.fF = mixV(p.fF, STAND_FF, fall);
      p.fB = mixV(STAND_FB, [-26, 28], rise * (1 - fall));
      p.lean = 0.08 - 0.5 * rise * (1 - fall);
      p.hF = mixV(GUARD_HF, [-18, 36], rise * (1 - fall));
      p.hB = mixV(GUARD_HB, [-30, 22], rise * (1 - fall));
      p.drop = 4;
      p.slash = clamp01(seg(u, 0.25, 0.5)) * (1 - seg(u, 0.65, 0.9));
      break;
    }
    case "windupHigh": {
      const k = easeOut(seg(u, 0, 0.7));
      const tremble = u > 0.7 ? Math.sin(time * 60) * 1.8 * (u - 0.7) / 0.3 : 0;
      p.hF = mixV(GUARD_HF, [-4, 66], k);
      p.hB = mixV(GUARD_HB, [8, 56], k);
      p.lean = 0.08 - 0.22 * k;
      p.hipDx = -6 * k + tremble;
      p.drop = 6 - 2 * k;
      p.wAng = lerp(0.9, 2.5, k);
      break;
    }
    case "windupLow": {
      const k = easeOut(seg(u, 0, 0.7));
      const tremble = u > 0.7 ? Math.sin(time * 60) * 1.8 * (u - 0.7) / 0.3 : 0;
      p.drop = 9 + 26 * k;
      p.lean = 0.08 + 0.4 * k;
      p.fB = mixV(STAND_FB, [-52, 6], k);
      p.fF = mixV(STAND_FF, [16, 0], k);
      p.hF = mixV(GUARD_HF, [26, 12], k);
      p.hB = mixV(GUARD_HB, [8, 6], k);
      p.hipDx = tremble;
      p.wAng = lerp(0.9, -0.5, k);
      break;
    }
    case "strikeHigh": {
      const k = easeOut(seg(u, 0, 0.55));
      const back = seg(u, 0.7, 1);
      p.hF = mixV(mixV([-4, 66], [76, -6], k), GUARD_HF, back);
      p.hB = mixV([8, 56], [-6, 20], k);
      p.lean = 0.5 * k * (1 - back) - 0.14 * (1 - k);
      p.drop = 10 + 8 * k;
      p.wAng = lerp(2.5, -0.55, k);
      p.slash = k * (1 - back);
      break;
    }
    case "strikeLow": {
      const k = easeOut(seg(u, 0, 0.5));
      const back = seg(u, 0.7, 1);
      p.drop = 34 * (1 - back * 0.7);
      p.lean = 0.52 - 0.1 * back;
      p.fB = mixV(mixV([-52, 6], [82, 6], k), STAND_FB, back);
      p.fF = [14, 0];
      p.hF = [18, 4];
      p.hB = [-8, 6];
      p.wAng = lerp(-0.5, -0.05, k);
      p.slash = k * (1 - back);
      break;
    }
    case "jump": {
      // cất cánh nhanh, giữ độ cao, rồi hạ xuống
      const rise = easeOut(seg(u, 0, 0.25));
      const fall = easeInOut(seg(u, 0.72, 1));
      const j = 66 * rise * (1 - fall);
      p.jump = j;
      p.fF = [26, 0.5 * j + 12];
      p.fB = [-4, 0.5 * j + 6];
      p.hF = [26, 22];
      p.hB = [8, 28];
      p.lean = 0.0;
      p.drop = 0;
      break;
    }
    case "duck": {
      const down = easeOut(seg(u, 0, 0.2));
      const up = easeInOut(seg(u, 0.78, 1));
      const d = down * (1 - up);
      p.drop = 9 + 34 * d;
      p.lean = 0.08 + 0.62 * d;
      p.fF = [34, 0];
      p.fB = [-26, 0];
      p.hF = mixV(GUARD_HF, [30, 24], d);
      p.hB = mixV(GUARD_HB, [14, 24], d);
      p.tilt = 0.1 * d;
      break;
    }
    case "hit": {
      const k = 1 - easeOut(u);
      p.lean = 0.08 - 0.62 * k;
      p.hipDx = -16 * k;
      p.tilt = -0.55 * k;
      p.hF = mixV(GUARD_HF, [14, 40], k);
      p.hB = mixV(GUARD_HB, [-20, 34], k);
      p.drop = 9 + 8 * k;
      p.jump = 6 * k;
      p.fF = mixV(STAND_FF, [32, 6], k);
      p.fB = mixV(STAND_FB, [-30, 2], k);
      break;
    }
    case "ko": {
      const k = easeOut(clamp01(f.t / 0.6));
      p.rot = 1.48 * k;
      p.jump = 26 * Math.sin(Math.PI * clamp01(f.t / 0.5));
      p.hipDx = -10 * k;
      p.hF = [20, 40];
      p.hB = [-14, 36];
      p.fF = [30, 6];
      p.fB = [-26, 4];
      p.lean = -0.1;
      p.drop = 6;
      break;
    }
    case "win": {
      const hop = Math.abs(Math.sin(time * 7)) * 14;
      p.jump = hop;
      p.hF = [16, 72 + Math.sin(time * 14) * 5];
      p.hB = [-14, 72 + Math.cos(time * 14) * 5];
      p.fF = [20, hop * 0.4 + 2];
      p.fB = [-16, hop * 0.4];
      p.lean = 0;
      p.drop = 4;
      p.wAng = 2.2;
      break;
    }
    case "run": {
      // chạy bộ: hai chân đảo nhịp, tay vung ngược chân, thân nghiêng về trước
      const ph = time * (f.aura > 0.5 ? 15 : 12);
      const cf = Math.cos(ph);
      const cb = Math.cos(ph + Math.PI);
      p.lean = 0.3;
      p.drop = 8 + Math.abs(Math.sin(ph)) * 5;
      p.fF = [26 * Math.sin(ph), 22 * Math.max(0, cf)];
      p.fB = [26 * Math.sin(ph + Math.PI), 22 * Math.max(0, cb)];
      p.hF = [14 + 20 * Math.sin(ph + Math.PI), -20 + 8 * cf];
      p.hB = [14 + 20 * Math.sin(ph), -20 + 8 * cb];
      break;
    }
    case "stumble": {
      const k = 1 - easeOut(u);
      p.lean = 0.08 + 0.55 * k;
      p.hipDx = 14 * k;
      p.drop = 9 + 14 * k;
      p.hF = mixV(GUARD_HF, [52, -30], k);
      p.hB = mixV(GUARD_HB, [38, -40], k);
      p.fF = mixV(STAND_FF, [44, 0], k);
      break;
    }
  }
  return p;
}

// ───────────── hình học (IK 2 đốt) ─────────────
type V2 = [number, number];

function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, dir: number): V2 {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxd = l1 + l2 - 0.01;
  if (d > maxd) {
    dx *= maxd / d;
    dy *= maxd / d;
    d = maxd;
  }
  if (d < 0.001) d = 0.001;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [ax + (dx * a) / d + dir * h * (-dy / d), ay + (dy * a) / d + dir * h * (dx / d)];
}

function shade(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = Math.round(((n >> 16) & 255) * k);
  const g = Math.round(((n >> 8) & 255) * k);
  const b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}

export interface Skeleton {
  hip: V2;
  neck: V2;
  shoulder: V2;
  head: V2;
  headR: number;
  kneeF: V2;
  footF: V2;
  kneeB: V2;
  footB: V2;
  elbowF: V2;
  handF: V2;
  elbowB: V2;
  handB: V2;
  s: number;
}

/** Tính khung xương trong hệ tọa độ cục bộ (gốc = chân đứng, +x = hướng đối thủ, +y = xuống). */
export function skeleton(f: Fighter, p: Pose): Skeleton {
  const s = f.scale;
  const fx = (v: number) => v * s;
  const hipY = -(70 - p.drop + p.jump) * s;
  const hip: V2 = [fx(p.hipDx), hipY];
  const ln = p.lean;
  const neck: V2 = [hip[0] + Math.sin(ln) * 50 * s, hip[1] - Math.cos(ln) * 50 * s];
  const shoulder: V2 = [hip[0] + Math.sin(ln) * 45 * s, hip[1] - Math.cos(ln) * 45 * s];
  const ha = ln + p.tilt;
  const headR = 13 * s;
  const head: V2 = [neck[0] + Math.sin(ha) * (headR + 3 * s), neck[1] - Math.cos(ha) * (headR + 3 * s)];
  const footFt: V2 = [hip[0] + fx(p.fF[0]) - fx(p.hipDx), -fx(p.fF[1])];
  const footBt: V2 = [hip[0] + fx(p.fB[0]) - fx(p.hipDx), -fx(p.fB[1])];
  const L = 36 * s;
  const kneeF = ik(hip[0], hip[1], footFt[0], footFt[1], L, L, -1);
  const kneeB = ik(hip[0], hip[1], footBt[0], footBt[1], L, L, -1);
  const handFt: V2 = [shoulder[0] + fx(p.hF[0]), shoulder[1] - fx(p.hF[1])];
  const handBt: V2 = [shoulder[0] + fx(p.hB[0]), shoulder[1] - fx(p.hB[1])];
  const A = 27 * s;
  const elbowF = ik(shoulder[0], shoulder[1], handFt[0], handFt[1], A, A, 1);
  const elbowB = ik(shoulder[0], shoulder[1], handBt[0], handBt[1], A, A, 1);
  const clampHand = (t: V2): V2 => {
    const dx = t[0] - shoulder[0];
    const dy = t[1] - shoulder[1];
    const d = Math.hypot(dx, dy);
    const m = 2 * A - 0.01;
    return d > m ? [shoulder[0] + (dx * m) / d, shoulder[1] + (dy * m) / d] : [t[0], t[1]];
  };
  const clampFoot = (t: V2): V2 => {
    const dx = t[0] - hip[0];
    const dy = t[1] - hip[1];
    const d = Math.hypot(dx, dy);
    const m = 2 * L - 0.01;
    return d > m ? [hip[0] + (dx * m) / d, hip[1] + (dy * m) / d] : [t[0], t[1]];
  };
  return {
    hip,
    neck,
    shoulder,
    head,
    headR,
    kneeF,
    footF: clampFoot(footFt),
    kneeB,
    footB: clampFoot(footBt),
    elbowF,
    handF: clampHand(handFt),
    elbowB,
    handB: clampHand(handBt),
    s,
  };
}

/** Điểm (toàn cục) của tay trước / chân trước để hiệu ứng bám theo. */
export function worldPoint(f: Fighter, local: V2): V2 {
  return [f.x + f.facing * (f.lunge + local[0]), GROUND + local[1]];
}

function limb(ctx: CanvasRenderingContext2D, pts: V2[], w: number, color: string, halo: boolean) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  if (halo) {
    ctx.lineWidth = w + 4;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.stroke();
  }
  ctx.lineWidth = w;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawWeapon(ctx: CanvasRenderingContext2D, f: Fighter, sk: Skeleton, p: Pose) {
  if (f.weapon === "none") return;
  const [hx, hy] = sk.handF;
  const ang = p.wAng;
  const s = sk.s;
  const dx = Math.cos(ang);
  const dy = -Math.sin(ang);
  ctx.lineCap = "round";
  if (f.weapon === "sword") {
    const len = 54 * s;
    const bx = hx + dx * 4 * s;
    const by = hy + dy * 4 * s;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + dx * len, by + dy * len);
    ctx.lineWidth = 5 * s + 3;
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.stroke();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = "#E5E7EB";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hx - dy * 8 * s, hy + dx * 8 * s);
    ctx.lineTo(hx + dy * 8 * s, hy - dx * 8 * s);
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = f.accent;
    ctx.stroke();
  } else if (f.weapon === "staff") {
    const len = 60 * s;
    ctx.beginPath();
    ctx.moveTo(hx - dx * len, hy - dy * len);
    ctx.lineTo(hx + dx * len, hy + dy * len);
    ctx.lineWidth = 6 * s + 3;
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.stroke();
    ctx.lineWidth = 5 * s;
    ctx.strokeStyle = "#92400E";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx + dx * len, hy + dy * len, 3.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = f.accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx - dx * len, hy - dy * len, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // blades: hai dao găm ở hai tay
    for (const [px, py] of [sk.handF, sk.handB] as V2[]) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dx * 22 * s, py + dy * 22 * s);
      ctx.lineWidth = 3.6 * s;
      ctx.strokeStyle = "#E5E7EB";
      ctx.stroke();
    }
  }
}

function drawHat(ctx: CanvasRenderingContext2D, f: Fighter, sk: Skeleton, time: number) {
  const [x, y] = sk.head;
  const r = sk.headR;
  const fc = f.facing;
  switch (f.hat) {
    case "band": {
      ctx.beginPath();
      ctx.moveTo(x - r, y - r * 0.25);
      ctx.lineTo(x + r, y - r * 0.25);
      ctx.lineWidth = 4 * sk.s;
      ctx.strokeStyle = "#DC2626";
      ctx.stroke();
      const wave = Math.sin(time * 9) * 3;
      ctx.beginPath();
      ctx.moveTo(x - fc * r, y - r * 0.25);
      ctx.quadraticCurveTo(x - fc * (r + 12 * sk.s), y - r * 0.5 + wave, x - fc * (r + 22 * sk.s), y + wave * 1.5);
      ctx.lineWidth = 3 * sk.s;
      ctx.stroke();
      break;
    }
    case "straw": {
      ctx.beginPath();
      ctx.moveTo(x - r * 1.5, y - r * 0.55);
      ctx.lineTo(x, y - r * 1.75);
      ctx.lineTo(x + r * 1.5, y - r * 0.55);
      ctx.closePath();
      ctx.fillStyle = "#D6A94B";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#92400E";
      ctx.stroke();
      break;
    }
    case "bald": {
      ctx.fillStyle = f.accent;
      for (const dx of [-0.35, 0, 0.35]) {
        ctx.beginPath();
        ctx.arc(x + dx * r, y - r * 0.95, 1.7 * sk.s, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "ninja": {
      ctx.fillStyle = "#312E81";
      ctx.beginPath();
      ctx.rect(x - r, y - r * 0.55, r * 2, r * 0.7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - fc * r, y - r * 0.2);
      const wave = Math.sin(time * 10) * 3;
      ctx.quadraticCurveTo(x - fc * (r + 14 * sk.s), y - r * 0.4 + wave, x - fc * (r + 26 * sk.s), y + wave * 1.4);
      ctx.lineWidth = 4 * sk.s;
      ctx.strokeStyle = "#4C1D95";
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillRect(x + fc * r * 0.1 - 1, y - r * 0.38, r * 0.6 * fc, 2.4);
      break;
    }
    case "beard": {
      ctx.strokeStyle = "#F3F4F6";
      ctx.lineWidth = 3 * sk.s;
      ctx.beginPath();
      ctx.moveTo(x + fc * r * 0.25, y + r * 0.7);
      ctx.quadraticCurveTo(x + fc * r * 0.2, y + r * 2.2, x - fc * r * 0.1, y + r * 2.4);
      ctx.stroke();
      ctx.strokeStyle = "#B91C1C";
      ctx.lineWidth = 3.6 * sk.s;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.95, y - r * 0.7);
      ctx.lineTo(x + r * 0.95, y - r * 0.7);
      ctx.stroke();
      ctx.fillStyle = "#FBBF24";
      ctx.beginPath();
      ctx.arc(x, y - r * 1.15, 3 * sk.s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "leaf": {
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.ellipse(x + fc * 3, y - r * 1.2, 7 * sk.s, 3.4 * sk.s, fc * -0.7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

/** Vẽ một người que (gồm bóng, hào quang, vũ khí). */
/** `lift` = độ cao nhấc thêm (px) so với tư thế nhảy, bóng dưới đất vẫn ở mặt đất. */
export function drawFighter(ctx: CanvasRenderingContext2D, f: Fighter, time: number, lift = 0): void {
  const p = poseFor(f, time);
  const sk = skeleton(f, p);
  const fc = f.facing;
  const s = sk.s;
  const gx = f.x + fc * f.lunge;

  // bóng dưới đất (không xoay)
  const airborne = Math.min(1, (p.jump + lift / Math.max(0.01, f.scale)) / 70);
  ctx.save();
  ctx.globalAlpha = 0.28 - 0.12 * airborne;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(gx, GROUND + 3, (30 - 8 * airborne) * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(gx, GROUND - lift);
  if (p.rot) ctx.rotate(-fc * p.rot);
  ctx.scale(fc, 1);
  // (đã lật theo hướng nhìn: từ đây +x luôn là phía trước)
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (f.aura > 0.05) {
    const g = ctx.createRadialGradient(sk.hip[0], sk.hip[1] - 30 * s, 6, sk.hip[0], sk.hip[1] - 30 * s, 96 * s);
    g.addColorStop(0, `rgba(251,191,36,${0.42 * f.aura})`);
    g.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sk.hip[0], sk.hip[1] - 30 * s, 96 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.rage) {
    ctx.fillStyle = "rgba(220,38,38,0.16)";
    ctx.beginPath();
    ctx.arc(sk.hip[0], sk.hip[1] - 28 * s, 74 * s + Math.sin(time * 12) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const body = f.flash > 0.05 ? mixToWhite(f.color, f.flash) : f.color;
  const back = f.flash > 0.05 ? mixToWhite(shade(f.color, 0.72), f.flash) : shade(f.color, 0.72);
  const w = 6.2 * s;

  // chi sau → thân → chi trước → đầu
  limb(ctx, [sk.hip, sk.kneeB, sk.footB], w, back, true);
  limb(ctx, [sk.shoulder, sk.elbowB, sk.handB], w * 0.9, back, true);
  limb(ctx, [sk.hip, sk.shoulder, sk.neck], w * 1.05, body, true);
  limb(ctx, [sk.hip, sk.kneeF, sk.footF], w, body, true);
  // đai võ
  ctx.beginPath();
  ctx.moveTo(sk.hip[0] - 4 * s, sk.hip[1] - 2 * s);
  ctx.lineTo(sk.hip[0] + 5 * s, sk.hip[1] - 2 * s);
  ctx.lineWidth = 4.2 * s;
  ctx.strokeStyle = f.accent;
  ctx.stroke();
  limb(ctx, [sk.shoulder, sk.elbowF, sk.handF], w * 0.95, body, true);
  // nắm đấm
  for (const [hx, hy] of [sk.handF, sk.handB] as V2[]) {
    ctx.beginPath();
    ctx.arc(hx, hy, 3.3 * s, 0, Math.PI * 2);
    ctx.fillStyle = f.flash > 0.05 ? "#fff" : f.accent;
    ctx.fill();
  }
  drawWeapon(ctx, f, sk, p);

  // đầu
  ctx.beginPath();
  ctx.arc(sk.head[0], sk.head[1], sk.headR, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 5 * s;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
  ctx.lineWidth = 4.2 * s;
  ctx.strokeStyle = body;
  ctx.stroke();
  // mắt
  const hurt = f.anim === "hit" || f.anim === "ko" || f.anim === "stumble";
  ctx.strokeStyle = "#1F2937";
  ctx.fillStyle = "#1F2937";
  ctx.lineWidth = 1.8 * s;
  const ex = sk.head[0] + 5 * s;
  const ey = sk.head[1] - 1.5 * s;
  if (hurt) {
    ctx.beginPath();
    ctx.moveTo(ex - 2.4 * s, ey - 2.4 * s);
    ctx.lineTo(ex + 2.4 * s, ey + 2.4 * s);
    ctx.moveTo(ex + 2.4 * s, ey - 2.4 * s);
    ctx.lineTo(ex - 2.4 * s, ey + 2.4 * s);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(ex, ey, 1.9 * s, 0, Math.PI * 2);
    ctx.fill();
    if (f.rage) {
      ctx.beginPath();
      ctx.moveTo(ex - 5 * s, ey - 5 * s);
      ctx.lineTo(ex + 3 * s, ey - 2 * s);
      ctx.stroke();
    }
  }
  drawHat(ctx, { ...f, facing: 1 }, sk, time);
  ctx.restore();
}

function mixToWhite(color: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(color);
  const rgb = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(color);
  let r = 0;
  let g = 0;
  let b = 0;
  if (m) {
    const n = parseInt(m[1], 16);
    r = (n >> 16) & 255;
    g = (n >> 8) & 255;
    b = n & 255;
  } else if (rgb) {
    r = Number(rgb[1]);
    g = Number(rgb[2]);
    b = Number(rgb[3]);
  } else return color;
  const mx = (c: number) => Math.round(c + (255 - c) * Math.min(1, k));
  return `rgb(${mx(r)},${mx(g)},${mx(b)})`;
}

/** Vòng cung chém: `strength` 0..1. Trả về tâm để hiệu ứng khác dùng. */
export function drawSlash(ctx: CanvasRenderingContext2D, f: Fighter, kind: "high" | "low", strength: number, time: number): void {
  if (strength <= 0.02) return;
  const s = f.scale;
  const fc = f.facing;
  const gx = f.x + fc * f.lunge;
  const cy = kind === "high" ? GROUND - 112 * s : GROUND - 16 * s;
  const cx = gx + fc * 4 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(fc, 1);
  ctx.globalAlpha = Math.min(1, strength * 1.3);
  const R = (kind === "high" ? 96 : 100) * s;
  const a0 = kind === "high" ? -1.5 : -0.35;
  const a1 = kind === "high" ? 0.45 : 0.28;
  const grad = ctx.createLinearGradient(0, -R, R, 0);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(1, kind === "high" ? "rgba(248,113,113,0.95)" : "rgba(251,191,36,0.95)");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 12 * s * strength + 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, R, a0, a1);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(0, 0, R, a0 + 0.25, a1);
  ctx.stroke();
  void time;
  ctx.restore();
}

// ───────────── nền ─────────────
export interface Theme {
  sky: [string, string];
  sun: string;
  far: string;
  near: string;
  floor: string;
  floorLine: string;
  stage: string;
  night: boolean;
}

export const THEMES: Theme[] = [
  { sky: ["#DFF7E8", "#B7EBC9"], sun: "#FDE68A", far: "#9FD8B5", near: "#6CBF92", floor: "#C9A66B", floorLine: "#A9864D", stage: "#E7D3A6", night: false },
  { sky: ["#DBEAFE", "#BFDBFE"], sun: "#FFFFFF", far: "#9DBDE8", near: "#6F9BD6", floor: "#C8B28C", floorLine: "#A58F68", stage: "#E8DDC4", night: false },
  { sky: ["#FED7AA", "#FDBA74"], sun: "#FEF3C7", far: "#F59E6C", near: "#D9794A", floor: "#B98B5E", floorLine: "#966B40", stage: "#E3C79A", night: false },
  { sky: ["#312E81", "#5B3FA6"], sun: "#E0E7FF", far: "#4C3A8F", near: "#35286E", floor: "#7B6A9E", floorLine: "#5B4B80", stage: "#A99BC9", night: true },
  { sky: ["#7F1D1D", "#DC2626"], sun: "#FDE68A", far: "#A32A2A", near: "#7C1D1D", floor: "#8A5A44", floorLine: "#6B4331", stage: "#C99A7A", night: true },
];

function mountain(ctx: CanvasRenderingContext2D, base: number, amp: number, seed: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(0, LH);
  ctx.lineTo(0, base);
  for (let x = 0; x <= LW; x += 16) {
    const y = base - amp * (0.55 + 0.45 * Math.sin(x * 0.012 + seed) * Math.cos(x * 0.006 + seed * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(LW, LH);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function pagoda(ctx: CanvasRenderingContext2D, x: number, base: number, s: number, color: string) {
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i += 1) {
    const w = (46 - i * 10) * s;
    const y = base - i * 22 * s;
    ctx.beginPath();
    ctx.moveTo(x - w - 8 * s, y - 14 * s);
    ctx.quadraticCurveTo(x, y - 24 * s, x + w + 8 * s, y - 14 * s);
    ctx.lineTo(x + w, y - 8 * s);
    ctx.lineTo(x - w, y - 8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - w + 6 * s, y - 8 * s, (w - 6 * s) * 2, 14 * s);
  }
  ctx.fillRect(x - 1.5 * s, base - 3 * 22 * s - 18 * s, 3 * s, 20 * s);
}

/** Vẽ nền tĩnh (gọi một lần mỗi lần đổi kích thước/đối thủ vào canvas phụ). */
export function drawBackground(ctx: CanvasRenderingContext2D, theme: Theme): void {
  const g = ctx.createLinearGradient(0, 0, 0, LH);
  g.addColorStop(0, theme.sky[0]);
  g.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LW, LH);
  if (theme.night) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 28; i += 1) {
      const x = (i * 97) % LW;
      const y = (i * 53) % 120;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
  }
  ctx.beginPath();
  ctx.arc(520, 62, 30, 0, Math.PI * 2);
  ctx.fillStyle = theme.sun;
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.globalAlpha = 1;
  mountain(ctx, 168, 70, 1.3, theme.far);
  pagoda(ctx, 118, 190, 0.95, shade(theme.near, 0.78));
  mountain(ctx, 206, 44, 4.1, theme.near);
  // tre
  ctx.strokeStyle = shade(theme.near, 0.62);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const bx of [28, 52, 590, 616]) {
    ctx.beginPath();
    ctx.moveTo(bx, LH);
    ctx.lineTo(bx + 3, 120);
    ctx.stroke();
    for (const by of [150, 190, 230]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + (bx < 300 ? 16 : -16), by - 10);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.lineWidth = 4;
    }
  }
  // sàn
  ctx.fillStyle = theme.floor;
  ctx.fillRect(0, GROUND - 6, LW, LH - GROUND + 6);
  ctx.strokeStyle = theme.floorLine;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i += 1) {
    const y = GROUND - 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LW, y);
    ctx.stroke();
  }
  // võ đài (sàn nổi)
  ctx.fillStyle = theme.stage;
  ctx.beginPath();
  ctx.moveTo(110, GROUND - 6);
  ctx.lineTo(530, GROUND - 6);
  ctx.lineTo(560, GROUND + 14);
  ctx.lineTo(80, GROUND + 14);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.stroke();
  ctx.strokeStyle = "rgba(220,38,38,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, GROUND + 8);
  ctx.lineTo(490, GROUND + 8);
  ctx.stroke();
}
