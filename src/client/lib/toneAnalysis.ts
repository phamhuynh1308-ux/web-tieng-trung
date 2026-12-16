import type { ToneNumber } from "../../shared/types";

/**
 * Phân tích đường cong cao độ (F0) của giọng nói để nhận ra thanh điệu tiếng Trung.
 * Không phụ thuộc giọng cao hay thấp: tính bằng nửa cung (semitone) so với chính người nói,
 * và so dạng đường cong (lên, xuống, võng) chứ không so độ cao tuyệt đối.
 */

export const HOP_MS = 25;
const RESAMPLE_POINTS = 12;

export function hzToSemitone(hz: number, ref: number): number {
  return 12 * Math.log2(hz / ref);
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** Sửa lỗi nhảy quãng tám, lọc trung vị 3 điểm và nối các lỗ hổng ngắn (≤ 3 khung). */
export function cleanFrames(frames: (number | null)[]): (number | null)[] {
  const out = [...frames];
  // Nhảy quãng tám: nếu lệch ~12 nửa cung so với láng giềng thì dời về cùng quãng.
  let lastHz: number | null = null;
  for (let i = 0; i < out.length; i++) {
    const hz = out[i];
    if (hz === null) continue;
    if (lastHz !== null) {
      const diff = 12 * Math.log2(hz / lastHz);
      if (diff > 7.5) out[i] = hz / 2;
      else if (diff < -7.5) out[i] = hz * 2;
    }
    lastHz = out[i];
  }
  // Lọc trung vị
  const med = [...out];
  for (let i = 1; i < out.length - 1; i++) {
    const a = out[i - 1];
    const b = out[i];
    const c = out[i + 1];
    if (a !== null && b !== null && c !== null) med[i] = median([a, b, c]);
  }
  // Nối lỗ hổng ngắn
  let i = 0;
  while (i < med.length) {
    if (med[i] !== null) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < med.length && med[j] === null) j += 1;
    const gap = j - i;
    if (i > 0 && j < med.length && gap <= 3) {
      const a = med[i - 1] as number;
      const b = med[j] as number;
      for (let k = 0; k < gap; k++) med[i + k] = a * Math.pow(b / a, (k + 1) / (gap + 1));
    }
    i = j;
  }
  return med;
}

export interface Run {
  start: number;
  end: number; // không gồm
}

/** Các đoạn có giọng liên tục, bỏ đoạn quá ngắn. */
export function voicedRuns(frames: (number | null)[], minFrames = 4): Run[] {
  const runs: Run[] = [];
  let s = -1;
  for (let i = 0; i <= frames.length; i++) {
    const v = i < frames.length ? frames[i] : null;
    if (v !== null && s < 0) s = i;
    if (v === null && s >= 0) {
      if (i - s >= minFrames) runs.push({ start: s, end: i });
      s = -1;
    }
  }
  return runs;
}

/** Chia các đoạn có giọng thành `n` âm tiết (theo thời gian). Có thể trả về ít hơn `n` nếu giọng quá ngắn. */
export function splitSyllables(frames: (number | null)[], n: number): Run[] {
  const runs = voicedRuns(frames);
  if (runs.length === 0) return [];
  if (n <= 1) {
    // Một âm tiết: lấy đoạn dài nhất.
    return [runs.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a))];
  }
  if (runs.length >= n) {
    const longest = [...runs].sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, n);
    return longest.sort((a, b) => a.start - b.start);
  }
  if (runs.length === 1 && n === 2 && runs[0].end - runs[0].start >= 12) {
    const r = runs[0];
    const mid = Math.floor((r.start + r.end) / 2);
    return [
      { start: r.start, end: mid },
      { start: mid, end: r.end },
    ];
  }
  return runs;
}

export function resample(values: number[], n: number = RESAMPLE_POINTS): number[] {
  if (values.length === 0) return [];
  if (values.length === 1) return Array(n).fill(values[0]);
  return Array.from({ length: n }, (_, i) => {
    const pos = (i / (n - 1)) * (values.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(values.length - 1, lo + 1);
    return values[lo] * (1 - (pos - lo)) + values[hi] * (pos - lo);
  });
}

/** Mẫu hình dạng từng thanh theo nửa cung (đã bỏ trung bình). T3 nửa = thanh 3 đứng trước âm khác. */
function shape(fn: (t: number) => number): number[] {
  const v = Array.from({ length: RESAMPLE_POINTS }, (_, i) => fn(i / (RESAMPLE_POINTS - 1)));
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  return v.map((x) => x - mean);
}

const TEMPLATES: { tone: ToneNumber; variant: string; shape: number[] }[] = [
  { tone: 1, variant: "flat", shape: shape(() => 0) },
  { tone: 2, variant: "rise", shape: shape((t) => -2.5 + 5 * t) },
  { tone: 3, variant: "dip", shape: shape((t) => (t <= 0.45 ? 0.5 - (t / 0.45) * 3 : -2.5 + ((t - 0.45) / 0.55) * 4)) },
  { tone: 3, variant: "half", shape: shape((t) => 1 - 3 * t) },
  { tone: 4, variant: "fall", shape: shape((t) => 3.5 - 7 * Math.pow(t, 0.9)) },
];

export interface ToneResult {
  /** Đường cong đã chuẩn hóa: nửa cung so với trung bình của chính âm tiết này (12 điểm). */
  contour: number[];
  amplitude: number;
  heard: ToneNumber;
  variant: string;
  /** Khoảng cách tới mẫu của từng thanh (nhỏ hơn là giống hơn). */
  distances: { tone: ToneNumber; variant: string; d: number }[];
}

function toUnit(c: number[]): number[] {
  const mn = Math.min(...c);
  const mx = Math.max(...c);
  const a = mx - mn || 1;
  return c.map((x) => (x - mn) / a);
}

export function classifySyllable(semitones: number[]): ToneResult | null {
  if (semitones.length < 4) return null;
  const rs = resample(semitones);
  const mean = rs.reduce((a, b) => a + b, 0) / rs.length;
  const contour = rs.map((x) => x - mean);
  const amplitude = Math.max(...rs) - Math.min(...rs);

  // Phẳng: biên độ nhỏ thì là thanh 1, khỏi so dạng.
  const distances = TEMPLATES.map((tpl) => {
    let d: number;
    if (tpl.variant === "flat") {
      d = amplitude < 2.2 ? 0 : Math.min(1, (amplitude - 2.2) / 4);
    } else if (amplitude < 1.6) {
      d = 1;
    } else {
      const u = toUnit(contour);
      const t = toUnit(tpl.shape);
      d = Math.sqrt(u.reduce((s, x, i) => s + (x - t[i]) ** 2, 0) / u.length);
      // Phân biệt thanh 4 (rơi sâu) và thanh 3 nửa (rơi nhẹ) theo biên độ.
      if (tpl.variant === "fall" && amplitude < 3.8) d += 0.25;
      if (tpl.variant === "half" && amplitude > 5.2) d += 0.25;
    }
    return { tone: tpl.tone, variant: tpl.variant, d };
  }).sort((a, b) => a.d - b.d);

  return { contour, amplitude, heard: distances[0].tone, variant: distances[0].variant, distances };
}

/** Điểm 0–100 mức giống thanh mong muốn (với thanh 3 chấp nhận cả dạng võng lẫn nửa thanh 3). */
export function scoreForTone(result: ToneResult, expected: ToneNumber): number {
  const matches = result.distances.filter((x) => x.tone === expected);
  if (matches.length === 0) return 0;
  const best = Math.min(...matches.map((m) => m.d));
  return Math.round(100 * (1 - Math.min(1, best / 0.55)));
}

/** Mẫu đường cong mong muốn (nửa cung, bỏ trung bình) để vẽ đè lên đường của người học. */
export function expectedShape(tone: ToneNumber, preferHalfThird = false): number[] {
  if (tone === 3 && preferHalfThird) return TEMPLATES.find((t) => t.variant === "half")!.shape;
  return (TEMPLATES.find((t) => t.tone === tone) ?? TEMPLATES[0]).shape;
}

const ADVICE: Record<string, string> = {
  "1->2": "Bạn đang đi lên, thanh 1 phải giữ cao và phẳng như hát một nốt.",
  "1->3": "Giọng võng xuống, thanh 1 cần giữ cao đều, không hạ.",
  "1->4": "Giọng đang rơi, thanh 1 phải giữ phẳng ở trên cao.",
  "2->1": "Giọng còn phẳng, thanh 2 cần kéo lên rõ như hỏi 'Hả?'.",
  "2->3": "Giọng võng xuống trước khi lên: thanh 2 chỉ đi thẳng lên, đừng hạ trước.",
  "2->4": "Giọng rơi xuống, thanh 2 phải đi lên.",
  "3->1": "Giọng phẳng, thanh 3 cần hạ trầm xuống thấp.",
  "3->2": "Giọng chỉ đi lên, thanh 3 phải hạ xuống đáy giọng trước rồi mới nhích lên.",
  "3->4": "Giọng rơi từ trên cao, thanh 3 bắt đầu thấp hơn và võng xuống nhẹ.",
  "4->1": "Giọng còn phẳng, thanh 4 phải rơi dứt khoát từ cao xuống thấp.",
  "4->2": "Giọng đi lên, thanh 4 phải rơi xuống.",
  "4->3": "Giọng võng rồi lên lại, thanh 4 chỉ rơi một mạch, không nhích lên cuối.",
};

export function adviceFor(expected: ToneNumber, heard: ToneNumber): string {
  if (expected === heard) return "Đúng dạng thanh rồi.";
  return ADVICE[`${expected}->${heard}`] ?? "Nghe mẫu lại rồi thử thêm lần nữa nhé.";
}
