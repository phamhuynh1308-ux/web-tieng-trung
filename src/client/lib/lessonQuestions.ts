import type { VocabCard } from "../../shared/types";
import { alignPinyin } from "./pinyinAlign";

/** Các dạng câu hỏi trong phần "Chơi để nhớ" của bài học. */
export type QuestionKind = "listen" | "meaning" | "reverse" | "pinyin" | "tone" | "type" | "dictate";

const MARKS: Record<string, string[]> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};
const BASE_OF: Record<string, [string, number]> = {};
for (const [base, list] of Object.entries(MARKS)) list.forEach((m, i) => (BASE_OF[m] = [base, i + 1]));

/** Đổi thanh của một âm tiết có dấu sang thanh `tone` (1–4). Âm tiết thanh nhẹ giữ nguyên. */
function setTone(syllable: string, tone: number): string {
  for (const ch of syllable) {
    const hit = BASE_OF[ch];
    if (hit) return syllable.replace(ch, MARKS[hit[0]][tone - 1]);
  }
  return syllable;
}

function toneOf(syllable: string): number {
  for (const ch of syllable) if (BASE_OF[ch]) return BASE_OF[ch][1];
  return 5;
}

/**
 * Ba cách đọc sai thanh (cùng âm, khác dấu) cho câu "chọn thanh điệu đúng".
 * Trả về [] nếu từ không tách được âm tiết hoặc không có âm tiết mang dấu.
 */
export function toneVariants(card: VocabCard, count = 3): string[] {
  const syl = alignPinyin(card.hanzi, card.pinyin);
  if (!syl) return [];
  const marked = syl.map((s, i) => (toneOf(s) <= 4 ? i : -1)).filter((i) => i >= 0);
  if (marked.length === 0) return [];
  const out = new Set<string>();
  const join = (parts: string[]) => parts.join("");
  // Đổi thanh lần lượt ở từng âm tiết, mỗi lần một kiểu, để đáp án nhiễu gần giống đáp án đúng.
  for (let round = 1; round <= 3 && out.size < count; round += 1) {
    for (const idx of marked) {
      if (out.size >= count) break;
      const parts = [...syl];
      const cur = toneOf(parts[idx]);
      parts[idx] = setTone(parts[idx], ((cur - 1 + round) % 4) + 1);
      const v = join(parts);
      if (v !== join(syl)) out.add(v);
    }
  }
  return [...out].slice(0, count);
}

/** Pinyin viết liền của một thẻ (dùng làm đáp án ở câu chọn thanh điệu). */
export function joinedPinyin(card: VocabCard): string {
  return alignPinyin(card.hanzi, card.pinyin)?.join("") ?? card.pinyin;
}

const PUNCT = /[，。！？、：；,.!?:;“”"‘’（）()…—\s]/;

/**
 * Tách câu ví dụ thành các mảnh để xếp lại câu. Ưu tiên giữ nguyên từ cần học và các từ có trong kho
 * (so khớp dài nhất, tối đa 4 chữ). Trả về null nếu câu quá ngắn (dưới 3 mảnh) hoặc quá dài (trên 7 mảnh).
 */
export function sentenceTiles(sentence: string, target: string, dictionary: Set<string>): string[] | null {
  const text = Array.from(sentence).filter((ch) => !PUNCT.test(ch)).join("");
  if (!text.includes(target)) return null;
  const tiles: string[] = [];
  let i = 0;
  const chars = Array.from(text);
  while (i < chars.length) {
    const rest = chars.slice(i).join("");
    if (rest.startsWith(target)) {
      tiles.push(target);
      i += Array.from(target).length;
      continue;
    }
    let taken = 1;
    for (let len = Math.min(4, chars.length - i); len >= 2; len -= 1) {
      const w = chars.slice(i, i + len).join("");
      if (dictionary.has(w) && !w.includes(target)) {
        taken = len;
        break;
      }
    }
    tiles.push(chars.slice(i, i + taken).join(""));
    i += taken;
  }
  // Gộp các chữ đơn lẻ liền nhau thành mảnh 2 chữ để không có quá nhiều mảnh vụn.
  const merged: string[] = [];
  for (const t of tiles) {
    const last = merged[merged.length - 1];
    if (last && Array.from(last).length === 1 && Array.from(t).length === 1 && t !== target && last !== target) merged[merged.length - 1] = last + t;
    else merged.push(t);
  }
  return merged.length >= 3 && merged.length <= 7 ? merged : null;
}

const TONELESS: Record<string, string> = {};
for (const [base, list] of Object.entries(MARKS)) {
  TONELESS[base] = base === "ü" ? "v" : base;
  for (const m of list) TONELESS[m] = base === "ü" ? "v" : base;
}

/** Bỏ dấu, khoảng trắng, dấu nháy và số thanh: "Nǐ hǎo" → "nihao", "lü" → "lv". */
export function plainPinyin(text: string): string {
  let out = "";
  for (const ch of text.toLowerCase()) {
    if (TONELESS[ch]) out += TONELESS[ch];
    else if (/[a-z]/.test(ch)) out += ch;
  }
  return out;
}

/** Chuỗi thanh điệu người dùng gõ bằng số ("ni3hao3" → "33"), hoặc "" nếu không gõ số. */
function typedToneDigits(text: string): string {
  return (text.match(/[1-5]/g) ?? []).join("");
}

/**
 * Kiểm tra pinyin người học gõ. Gõ không dấu cũng được (chấp nhận âm đúng);
 * nếu có gõ dấu hoặc số thanh thì thanh điệu cũng phải đúng.
 */
export function checkTypedPinyin(input: string, card: VocabCard): boolean {
  const target = joinedPinyin(card);
  if (!input.trim()) return false;
  const typed = input.replace(/ü/g, "ü").replace(/u:/g, "ü");
  if (plainPinyin(typed.replace(/v/g, "ü")) !== plainPinyin(target) && plainPinyin(typed) !== plainPinyin(target)) return false;
  const digits = typedToneDigits(typed);
  const syllables = alignPinyin(card.hanzi, card.pinyin) ?? card.pinyin.split(/\s+/).filter(Boolean);
  const targetTones = syllables.map((sy) => toneOf(sy));
  if (digits) {
    return digits.replace(/5/g, "5") === targetTones.join("");
  }
  const marked = [...typed].filter((ch) => BASE_OF[ch]).map((ch) => BASE_OF[ch][1]);
  if (marked.length) {
    const wanted = [...target].filter((ch) => BASE_OF[ch]).map((ch) => BASE_OF[ch][1]);
    return marked.join("") === wanted.join("");
  }
  return true;
}
