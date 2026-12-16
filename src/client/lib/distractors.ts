import type { VocabCard } from "../../shared/types";

/**
 * Chọn đáp án gây nhiễu "giống thật" cho mọi game:
 * cùng chủ đề, cùng cấp HSK, cùng số chữ, chung một chữ, cùng thanh đầu.
 * Luôn loại từ trùng chữ Hán, trùng nghĩa hoặc trùng pinyin với đáp án đúng.
 */
export interface DistractorOptions {
  /** Loại thêm các thẻ có pinyin trùng với đáp án (dùng khi đáp án hiển thị pinyin). */
  uniquePinyin?: boolean;
  /** Thẻ cần tránh (đã có trong danh sách đáp án). */
  excludeIds?: string[];
}

function scoreCandidate(target: VocabCard, c: VocabCard, targetChars: string[]): number {
  let score = 0;
  if (c.topic && c.topic === target.topic) score += 3;
  const hskGap = Math.abs((c.hsk ?? 0) - (target.hsk ?? 0));
  if (hskGap === 0) score += 2;
  else if (hskGap === 1) score += 1;
  const chars = Array.from(c.hanzi);
  if (chars.length === targetChars.length) score += 2;
  if (chars.some((ch) => targetChars.includes(ch))) score += 2;
  if (c.tones?.[0] !== undefined && c.tones[0] === target.tones?.[0]) score += 1;
  if (c.pinyin.charAt(0) === target.pinyin.charAt(0)) score += 1;
  return score + Math.random() * 2.5;
}

export function pickDistractors(
  target: VocabCard,
  allCards: VocabCard[],
  count = 3,
  options: DistractorOptions = {}
): VocabCard[] {
  const targetChars = Array.from(target.hanzi);
  const excluded = new Set(options.excludeIds ?? []);
  const seenHanzi = new Set<string>([target.hanzi]);
  const seenMeaning = new Set<string>([target.vietnamese]);
  const seenPinyin = new Set<string>([target.pinyin]);

  const scored: { card: VocabCard; score: number }[] = [];
  for (const c of allCards) {
    if (c.id === target.id || excluded.has(c.id)) continue;
    if (c.hanzi === target.hanzi || c.vietnamese === target.vietnamese) continue;
    if (options.uniquePinyin && c.pinyin === target.pinyin) continue;
    scored.push({ card: c, score: scoreCandidate(target, c, targetChars) });
  }
  scored.sort((a, b) => b.score - a.score);

  const picked: VocabCard[] = [];
  for (const { card } of scored) {
    if (picked.length >= count) break;
    if (seenHanzi.has(card.hanzi) || seenMeaning.has(card.vietnamese)) continue;
    if (options.uniquePinyin && seenPinyin.has(card.pinyin)) continue;
    seenHanzi.add(card.hanzi);
    seenMeaning.add(card.vietnamese);
    seenPinyin.add(card.pinyin);
    picked.push(card);
  }
  return picked;
}

// ---------------------------------------------------------------------------
// Biến thể thanh điệu cho "Săn Pinyin": cùng âm tiết, chỉ khác dấu thanh.
// ---------------------------------------------------------------------------

const TONE_TABLE: Record<string, [string, string, string, string]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

const MARK_LOOKUP = new Map<string, { base: string; tone: number }>();
for (const [base, marks] of Object.entries(TONE_TABLE)) {
  marks.forEach((mark, idx) => MARK_LOOKUP.set(mark, { base, tone: idx }));
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Tạo `count` cách đọc sai chỉ khác thanh điệu so với `pinyin`.
 * Trả về mảng có thể ít hơn `count` (từ toàn thanh nhẹ không có dấu để đổi).
 */
export function toneVariants(pinyin: string, count = 3): string[] {
  const chars = Array.from(pinyin);
  const marked: number[] = [];
  chars.forEach((ch, idx) => {
    if (MARK_LOOKUP.has(ch)) marked.push(idx);
  });
  if (marked.length === 0) return [];

  const seen = new Set<string>([pinyin]);
  const out: string[] = [];
  let guard = 0;
  while (out.length < count && guard < 60) {
    guard += 1;
    const next = [...chars];
    // Đổi thanh 1 âm tiết, thỉnh thoảng đổi thêm âm tiết thứ hai để đa dạng.
    const positions = shuffleInPlace([...marked]).slice(0, marked.length > 1 && guard % 3 === 0 ? 2 : 1);
    for (const pos of positions) {
      const info = MARK_LOOKUP.get(chars[pos])!;
      const choices = [0, 1, 2, 3].filter((t) => t !== info.tone);
      const tone = choices[Math.floor(Math.random() * choices.length)];
      next[pos] = TONE_TABLE[info.base][tone];
    }
    const text = next.join("");
    if (!seen.has(text)) {
      seen.add(text);
      out.push(text);
    }
  }
  return out;
}
