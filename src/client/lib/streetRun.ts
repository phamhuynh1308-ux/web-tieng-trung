/**
 * Logic thuần cho "Người Que Chạy Phố": tư thế người chạy khi qua cổng, tốc độ, và dựng câu hỏi cho từng cổng.
 *
 * Mỗi cổng có 3 tầng đáp án: tầng TRÊN (nhảy qua), tầng GIỮA (cứ chạy), tầng DƯỚI (cúi xuống).
 */
import type { VocabCard } from "../../shared/types";
import { pickDistractors } from "./distractors";

export type Band = 0 | 1 | 2; // 0 = trên (nhảy), 1 = giữa (chạy), 2 = dưới (cúi)
export const BAND_LABEL: Record<Band, string> = { 0: "Nhảy", 1: "Chạy", 2: "Cúi" };

export const JUMP_DUR = 0.85;
export const DUCK_DUR = 0.7;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const easeOut = (k: number) => 1 - (1 - k) * (1 - k) * (1 - k);
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/** Độ cao bật nhảy 0..1 theo tiến độ u của cú nhảy (khớp với anim "jump" của bộ vẽ người que). */
export function jumpLift(u: number): number {
  return easeOut(seg(u, 0, 0.25)) * (1 - easeInOut(seg(u, 0.72, 1)));
}

/** Độ cúi 0..1 theo tiến độ u của cú cúi (khớp với anim "duck"). */
export function duckDepth(u: number): number {
  return easeOut(seg(u, 0, 0.2)) * (1 - easeInOut(seg(u, 0.78, 1)));
}

export interface Posture {
  action: "run" | "jump" | "duck";
  /** Thời gian đã trôi qua của hành động (giây). */
  t: number;
}

/** Người chơi đang chọn tầng nào khi cổng đi ngang qua. */
export function bandForPosture(p: Posture): Band {
  if (p.action === "jump" && jumpLift(p.t / JUMP_DUR) > 0.42) return 0;
  if (p.action === "duck" && duckDepth(p.t / DUCK_DUR) > 0.5) return 2;
  return 1;
}

export function speedForCount(correct: number): number {
  return Math.min(220, 110 + correct * 4);
}

/** Khoảng cách giữa hai cổng (px thế giới); nhanh hơn thì xa hơn để vẫn đủ thời gian đọc. */
export function gateGapFor(speed: number): number {
  return Math.round(speed * 1.9 + 150);
}

export type QuestionKind = "meaning" | "listen";

export interface GateQuestion {
  card: VocabCard;
  kind: QuestionKind;
  /** Đúng 3 đáp án, theo thứ tự tầng trên, giữa, dưới. */
  options: VocabCard[];
  correctBand: Band;
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Dựng câu hỏi cho một cổng; trả về null nếu không đủ thẻ để có 3 đáp án khác nhau. */
export function buildGateQuestion(
  card: VocabCard,
  allCards: VocabCard[],
  kind: QuestionKind,
  rand: () => number = Math.random
): GateQuestion | null {
  const distractors = pickDistractors(card, allCards, 2, { uniquePinyin: true });
  const uniq = new Map<string, VocabCard>();
  for (const d of distractors) if (d.id !== card.id && d.hanzi !== card.hanzi) uniq.set(d.hanzi, d);
  const picked = [...uniq.values()].slice(0, 2);
  if (picked.length < 2) return null;
  const options = shuffle([card, ...picked], rand);
  const correctBand = options.findIndex((o) => o.id === card.id) as Band;
  return { card, kind, options, correctBand };
}

/** Chọn thẻ cho cổng kế tiếp: ưu tiên từ đang sai, rồi từ mới, tránh lặp lại gần đây. */
export function pickGateCard(
  pool: VocabCard[],
  getStatus: (id: string) => "wrong" | "mastered" | "new",
  recent: readonly string[],
  rand: () => number = Math.random
): VocabCard | null {
  if (pool.length === 0) return null;
  const fresh = pool.filter((c) => !recent.includes(c.id));
  const source = fresh.length > 0 ? fresh : pool;
  const weights = source.map((c) => {
    const st = getStatus(c.id);
    return st === "wrong" ? 3 : st === "new" ? 2 : 1;
  });
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < source.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return source[i];
  }
  return source[source.length - 1];
}

export function scoreForGate(combo: number): number {
  return 10 + Math.min(combo, 10) * 3;
}
