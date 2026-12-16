import type { VocabCard } from "./types";

/**
 * Thẻ HSK 3.0 được sinh hàng loạt đang mang một câu "mẹo nhớ" chung chung
 * ("Chuẩn HSK 3.0 Cấp 1 (…) — nhớ cụm …") không giúp nhớ gì thêm.
 * Hàm này thay bằng mẹo dựng hoàn toàn từ dữ liệu đã có trong thẻ, không bịa thêm:
 *  - cách ghép từ: nghĩa của từng chữ lấy từ các thẻ chữ đơn,
 *  - giai điệu thanh điệu của từ (kèm lưu ý biến điệu 3 + 3).
 */
const GENERIC_PREFIX = "Chuẩn HSK 3.0";

const TONE_WORD: Record<number, string> = {
  1: "cao, phẳng",
  2: "lên",
  3: "trầm, xuống rồi lên",
  4: "rơi",
  5: "nhẹ, ngắn",
};

export function isGenericMnemonic(text: string): boolean {
  return text.startsWith(GENERIC_PREFIX);
}

/** Lấy nghĩa đầu tiên của một thẻ ("Tốt, khỏe, hay" → "tốt"). */
function firstMeaning(vietnamese: string): string {
  const head = vietnamese.split(/[,;/（(·]/)[0]?.trim() ?? "";
  if (!head) return vietnamese.trim().toLowerCase();
  return head.charAt(0).toLowerCase() + head.slice(1);
}

interface CharEntry {
  pinyin: string;
  meaning: string;
}

/** Từ điển chữ đơn → nghĩa, ưu tiên thẻ ở cấp HSK thấp hơn. */
function buildCharDictionary(cards: VocabCard[]): Map<string, CharEntry> {
  const best = new Map<string, { hsk: number; entry: CharEntry }>();
  for (const c of cards) {
    if (Array.from(c.hanzi).length !== 1) continue;
    const prev = best.get(c.hanzi);
    if (prev && prev.hsk <= c.hsk) continue;
    best.set(c.hanzi, { hsk: c.hsk, entry: { pinyin: c.pinyin, meaning: firstMeaning(c.vietnamese) } });
  }
  const out = new Map<string, CharEntry>();
  for (const [k, v] of best) out.set(k, v.entry);
  return out;
}

const TONE_MARKS: [string, number][] = [
  ["āēīōūǖ", 1],
  ["áéíóúǘ", 2],
  ["ǎěǐǒǔǚ", 3],
  ["àèìòùǜ", 4],
];

/** Thanh của một âm tiết viết theo dấu; không có dấu = thanh nhẹ (5). */
function toneFromSyllable(syllable: string): number {
  for (const ch of syllable) {
    for (const [marks, tone] of TONE_MARKS) if (marks.includes(ch)) return tone;
  }
  return 5;
}

function toneMelody(card: VocabCard): string | null {
  const tones = card.tones ?? [];
  const syl = card.pinyin.trim().split(/\s+/);
  // Chỉ nêu giai điệu khi mảng thanh khớp từng âm tiết trong pinyin, để không dạy sai.
  if (tones.length === 0 || syl.length !== tones.length) return null;
  if (syl.some((sy, i) => toneFromSyllable(sy) !== tones[i])) return null;
  const parts = tones.map((t, i) => {
    const word = TONE_WORD[t] ?? TONE_WORD[5];
    const label = t >= 1 && t <= 4 ? `thanh ${t} (${word})` : `thanh nhẹ`;
    return tones.length > 1 ? `${syl[i]} ${label}` : label;
  });
  let out = `Giai điệu: ${parts.join(" → ")}.`;
  for (let i = 0; i < tones.length - 1; i += 1) {
    if (tones[i] === 3 && tones[i + 1] === 3) {
      out += " Hai thanh 3 đứng liền: chữ đầu đọc thành thanh 2.";
      break;
    }
  }
  return out;
}

function compoundBreakdown(card: VocabCard, dict: Map<string, CharEntry>): string | null {
  const chars = Array.from(card.hanzi);
  if (chars.length < 2 || chars.length > 4) return null;
  if (!chars.every((ch) => dict.has(ch))) return null;
  const syl = card.pinyin.trim().split(/\s+/);
  if (syl.length !== chars.length) return null;
  // Chỉ ghép khi chữ đọc đúng âm như thẻ chữ đơn (vd 行 háng ≠ 行 xíng, 好 hào ≠ 好 hǎo).
  if (chars.some((ch, i) => dict.get(ch)!.pinyin !== syl[i])) return null;
  const pieces = chars.map((ch, i) => `${ch} ${syl[i]} (${dict.get(ch)!.meaning})`);
  return `Ghép từ: ${pieces.join(" + ")}.`;
}

export function buildMnemonic(card: VocabCard, dict: Map<string, CharEntry>): string {
  const parts: string[] = [];
  const breakdown = compoundBreakdown(card, dict);
  if (breakdown) parts.push(breakdown);
  const melody = toneMelody(card);
  if (melody) parts.push(melody);
  if (parts.length === 0) return `Nhớ cụm “${card.hanzi}” (${card.pinyin}) = ${firstMeaning(card.vietnamese)}.`;
  return parts.join(" ");
}

/** Thay mẹo nhớ chung chung bằng mẹo dựng từ dữ liệu thẻ; thẻ có mẹo viết tay giữ nguyên. */
export function enrichGenericMnemonics(cards: VocabCard[]): VocabCard[] {
  const dict = buildCharDictionary(cards);
  return cards.map((c) => (isGenericMnemonic(c.mnemonic) ? { ...c, mnemonic: buildMnemonic(c, dict) } : c));
}
