/**
 * Logic thuần cho game "Kiếm Khí Thanh Điệu": nhận dạng nét vuốt thành thanh điệu, kiểm tra nét có chém trúng chữ không,
 * và vật lý bay của chữ. Tách riêng khỏi canvas để kiểm thử được.
 *
 * Quy ước: toạ độ màn hình (y hướng xuống). Nét vuốt được hiểu theo hình dạng, không phụ thuộc chiều trái/phải:
 *  - Thanh 1 (cao, phẳng): vuốt gần như ngang
 *  - Thanh 2 (lên): vuốt chéo hoặc thẳng lên
 *  - Thanh 3 (trầm): vuốt võng, đi xuống rồi vòng lên
 *  - Thanh 4 (rơi): chém xuống
 *  - Thanh nhẹ: chạm nhanh
 */

export interface Pt {
  x: number;
  y: number;
  /** Mốc thời gian (ms). */
  t: number;
}

export type SlashTone = 1 | 2 | 3 | 4 | 5;

export interface StrokeResult {
  /** `null` khi nét không rõ hình dạng (không phạt người chơi). */
  tone: SlashTone | null;
  length: number;
}

/** Nét ngắn hơn mức này (px logic) và đủ nhanh thì tính là một cú chạm. */
export const TAP_MAX_LEN = 22;
export const TAP_MAX_MS = 380;
/** Nét ngắn hơn mức này (và không phải chạm) bị coi là chưa vuốt. */
export const MIN_STROKE_LEN = 40;

export function strokeLength(pts: readonly Pt[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i += 1) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return len;
}

/** Lấy mẫu lại nét thành `n` điểm cách đều theo độ dài cung. */
export function resampleStroke(pts: readonly Pt[], n = 9): { x: number; y: number }[] {
  if (pts.length === 0) return [];
  const total = strokeLength(pts);
  if (total === 0 || pts.length === 1) return Array.from({ length: n }, () => ({ x: pts[0].x, y: pts[0].y }));
  const out: { x: number; y: number }[] = [{ x: pts[0].x, y: pts[0].y }];
  const step = total / (n - 1);
  let acc = 0;
  let target = step;
  for (let i = 1; i < pts.length && out.length < n; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    while (seg > 0 && acc + seg >= target && out.length < n) {
      const f = (target - acc) / seg;
      out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      target += step;
    }
    acc += seg;
  }
  while (out.length < n) out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
}

/** Nhận dạng một nét vuốt đã kết thúc. */
export function classifyStroke(pts: readonly Pt[]): StrokeResult {
  const length = strokeLength(pts);
  if (pts.length === 0) return { tone: null, length: 0 };
  const duration = pts[pts.length - 1].t - pts[0].t;
  if (length <= TAP_MAX_LEN) {
    return { tone: duration <= TAP_MAX_MS ? 5 : null, length };
  }
  if (length < MIN_STROKE_LEN) return { tone: null, length };

  const rs = resampleStroke(pts, 9);
  // Làm mượt nhẹ để bớt rung tay, rồi đổi sang trục "lên là dương".
  const u = rs.map((p, i) => {
    const prev = rs[Math.max(0, i - 1)];
    const next = rs[Math.min(rs.length - 1, i + 1)];
    return -(prev.y + 2 * p.y + next.y) / 4;
  });
  u[0] = -rs[0].y;
  u[u.length - 1] = -rs[rs.length - 1].y;

  const xs = rs.map((p) => p.x);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...u) - Math.min(...u);
  const first = u[0];
  const last = u[u.length - 1];
  let iMin = 0;
  for (let i = 1; i < u.length; i += 1) if (u[i] < u[iMin]) iMin = i;
  const uMin = u[iMin];

  // Thanh 3: đáy nằm ở giữa nét, hai đầu đều cao hơn đáy.
  if (iMin >= 2 && iMin <= u.length - 3 && first - uMin >= 0.14 * length && last - uMin >= 0.14 * length) {
    return { tone: 3, length };
  }
  const slope = (last - first) / length;
  if (slope >= 0.3) return { tone: 2, length };
  if (slope <= -0.3) return { tone: 4, length };
  if (Math.abs(slope) < 0.3 && height <= 0.3 * length && width >= 0.6 * length) return { tone: 1, length };
  return { tone: null, length };
}

/** Khoảng cách từ điểm (px,py) tới đoạn thẳng a–b. */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Nét vuốt có đi qua hình tròn (cx, cy, r) không. */
export function strokeHitsCircle(pts: readonly Pt[], cx: number, cy: number, r: number): boolean {
  if (pts.length === 0) return false;
  if (pts.length === 1) return Math.hypot(pts[0].x - cx, pts[0].y - cy) <= r;
  for (let i = 1; i < pts.length; i += 1) {
    if (distToSegment(cx, cy, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) <= r) return true;
  }
  return false;
}

/* ───────────────────────── Vật lý & nhịp game ───────────────────────── */

export interface Flight {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Gia tốc rơi (px/s²). */
  g: number;
}

export const WORLD_W = 360;
export const WORLD_H = 520;
export const TARGET_R = 54;

export function waveForCount(correct: number): number {
  return 1 + Math.floor(correct / 8);
}

export function gravityForWave(wave: number): number {
  return Math.min(700, 360 + (wave - 1) * 22);
}

export function spawnIntervalSec(wave: number): number {
  return Math.max(0.85, 2.1 - (wave - 1) * 0.12);
}

/** Số chữ tối đa trên màn hình cùng lúc. */
export function maxOnScreen(wave: number): number {
  return Math.min(4, 2 + Math.floor((wave - 1) / 3));
}

/**
 * Tạo quỹ đạo bay: phóng từ dưới màn hình, đạt đỉnh trong khung nhìn rồi rơi xuống.
 * `rand` trả về số trong [0,1) để test được.
 */
export function launchFlight(rand: () => number, wave: number, w = WORLD_W, h = WORLD_H): Flight {
  const g = gravityForWave(wave);
  const margin = TARGET_R + 10;
  const apexX = margin + rand() * (w - 2 * margin);
  // Điểm xuất phát chọn sao cho cả điểm bắt đầu lẫn điểm rơi đều nằm trong lề (quỹ đạo đối xứng quanh đỉnh).
  const lo = Math.max(margin, 2 * apexX - (w - margin));
  const hi = Math.min(w - margin, 2 * apexX - margin);
  const startX = lo + rand() * Math.max(0, hi - lo);
  const apexY = h * (0.28 + rand() * 0.27); // vị trí đỉnh quỹ đạo (từ mép trên màn hình)
  const apexH = h + TARGET_R - apexY;
  const vy = -Math.sqrt(2 * g * apexH);
  const tApex = -vy / g;
  const vx = (apexX - startX) / tApex;
  return { x: startX, y: h + TARGET_R, vx, vy, g };
}

export function stepFlight(f: Flight, dt: number): void {
  f.vy += f.g * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
}

/** Chữ đã rơi khỏi đáy màn hình (đang đi xuống). */
export function hasFallenOut(f: Flight, h = WORLD_H): boolean {
  return f.vy > 0 && f.y > h + TARGET_R;
}

export function scoreForHit(combo: number, hardMode: boolean): number {
  const base = 10 + Math.min(combo, 12) * 2;
  return Math.round(base * (hardMode ? 1.5 : 1));
}
