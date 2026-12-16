export type ToneNum = 1 | 2 | 3 | 4 | 5;

/** Màu cố định cho từng thanh, dùng chung ở mọi game để nhìn là nhận ra. */
export const TONE_COLOR: Record<ToneNum, string> = {
  1: "#2563EB",
  2: "#059669",
  3: "#D97706",
  4: "#E11D48",
  5: "#64748B",
};

export const TONE_NAME: Record<ToneNum, string> = {
  1: "Cao",
  2: "Lên",
  3: "Trầm",
  4: "Rơi",
  5: "Nhẹ",
};

/** Mô tả bằng lời để đọc cho người dùng trình đọc màn hình. */
export const TONE_HINT: Record<ToneNum, string> = {
  1: "cao và phẳng",
  2: "đi lên",
  3: "xuống rồi lên",
  4: "rơi mạnh",
  5: "nhẹ và ngắn",
};

export function asToneNum(t: number): ToneNum {
  return t >= 1 && t <= 4 ? (t as ToneNum) : 5;
}

// Mức cao độ 5→1 tương ứng y = 6 → 34 (viewBox 48×40), theo thang Chao.
const Y = { 5: 6, 4: 13, 3: 20, 2: 27, 1: 34 } as const;

interface Shape {
  d: string;
  /** Điểm đầu mũi tên và hướng (độ). */
  tip?: { x: number; y: number; angle: number };
  dot?: { x: number; y: number };
}

const SHAPES: Record<ToneNum, Shape> = {
  1: { d: `M7 ${Y[5]} L38 ${Y[5]}`, tip: { x: 42, y: Y[5], angle: 0 } },
  2: { d: `M7 ${Y[2]} L37 ${Y[5] + 2}`, tip: { x: 42, y: Y[5], angle: -35 } },
  3: { d: `M7 ${Y[2]} Q 19 46 37 ${Y[4] + 2}`, tip: { x: 42, y: Y[4] - 1, angle: -45 } },
  4: { d: `M7 ${Y[5]} L37 ${Y[1] - 2}`, tip: { x: 42, y: Y[1], angle: 42 } },
  5: { d: `M17 ${Y[2]} L29 ${Y[2]}`, dot: { x: 33, y: Y[2] } },
};

interface ToneContourProps {
  tone: ToneNum;
  /** Chiều rộng tính bằng px. */
  size?: number;
  /** Mặc định dùng currentColor để ăn theo màu chữ của nút. */
  color?: string;
  className?: string;
}

/**
 * Hình đường cao độ của một thanh điệu: thanh 1 phẳng cao, thanh 2 đi lên,
 * thanh 3 hạ thấp rồi nhích lên, thanh 4 rơi, thanh nhẹ là một chấm ngắn.
 */
export default function ToneContour({ tone, size = 44, color, className = "" }: ToneContourProps) {
  const s = SHAPES[tone];
  const c = color ?? "currentColor";
  return (
    <svg
      viewBox="0 0 48 40"
      width={size}
      height={(size * 40) / 48}
      className={className}
      role="img"
      aria-label={`Thanh ${tone === 5 ? "nhẹ" : tone}: ${TONE_HINT[tone]}`}
    >
      {[Y[5], Y[3], Y[1]].map((y) => (
        <line key={y} x1="3" x2="45" y1={y} y2={y} stroke={c} strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="2 3" />
      ))}
      <path d={s.d} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {s.tip && (
        <path d="M-9 -6 L0 0 L-9 6 Z" fill={c} transform={`translate(${s.tip.x} ${s.tip.y}) rotate(${s.tip.angle})`} />
      )}
      {s.dot && <circle cx={s.dot.x} cy={s.dot.y} r="3.2" fill={c} />}
    </svg>
  );
}

/** Một ô gồm hình đường thanh, số và tên thanh. Dùng cho các câu hỏi chọn dãy thanh. */
export function ToneChip({ tone, size = 40 }: { tone: number; size?: number }) {
  const t = asToneNum(tone);
  const color = TONE_COLOR[t];
  return (
    <span className="flex flex-col items-center" style={{ color }}>
      <ToneContour tone={t} size={size} />
      <span className="mt-0.5 text-[12px] leading-none font-extrabold">{t === 5 ? "Nhẹ" : `${t} · ${TONE_NAME[t]}`}</span>
    </span>
  );
}

const MARK_GROUPS: [string, number][] = [
  ["āēīōūǖ", 1],
  ["áéíóúǘ", 2],
  ["ǎěǐǒǔǚ", 3],
  ["àèìòùǜ", 4],
];
const MARKS: Record<string, number> = {};
for (const [chars, tone] of MARK_GROUPS) for (const ch of chars) MARKS[ch] = tone;

/** Đọc số thanh của từng âm tiết từ pinyin có dấu (không dấu thì là thanh nhẹ). */
export function tonesFromPinyin(pinyin: string): number[] {
  return pinyin
    .trim()
    .split(/[\s'’·-]+/)
    .filter(Boolean)
    .map((syl) => {
      for (const ch of syl.toLowerCase()) if (MARKS[ch]) return MARKS[ch];
      return 5;
    });
}
