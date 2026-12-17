import type { VocabCard } from "../../shared/types";
import { alignPinyin } from "./pinyinAlign";

/**
 * Tra pinyin cho đáp án dạng chuỗi (từ đơn, câu ví dụ, ô chữ trong câu) từ chính dữ liệu thẻ.
 * Nguyên tắc: không chắc chắn thì trả `null` để ẩn, không bao giờ ghép pinyin theo từng chữ vì chữ đa âm sẽ sai.
 */

const HAN = /[\u3400-\u9fff]/;

/** Bỏ dấu thanh, khoảng trắng, gạch nối, dấu nháy để so sánh hai cách viết pinyin. */
export function plainPinyin(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/v/g, "u")
    .replace(/[^a-z]/g, "");
}

export interface PinyinIndex {
  /** Từ → pinyin của thẻ; `null` nếu có nhiều cách đọc khác nhau (ví dụ 得). */
  word: Map<string, string | null>;
  /** Câu ví dụ → pinyin của câu. */
  sentence: Map<string, string>;
}

export function buildPinyinIndex(cards: readonly VocabCard[]): PinyinIndex {
  const word = new Map<string, string | null>();
  const sentence = new Map<string, string>();
  for (const c of cards) {
    if (c.hanzi && c.pinyin) {
      const prev = word.get(c.hanzi);
      if (prev === undefined) word.set(c.hanzi, c.pinyin);
      else if (prev !== null && plainPinyin(prev) !== plainPinyin(c.pinyin)) word.set(c.hanzi, null);
    }
    if (c.exampleHanzi && c.examplePinyin && !sentence.has(c.exampleHanzi)) {
      sentence.set(c.exampleHanzi, c.examplePinyin);
    }
  }
  return { word, sentence };
}

export function wordPinyin(index: PinyinIndex, hanzi: string): string | null {
  return index.word.get(hanzi) ?? null;
}

export function sentencePinyin(index: PinyinIndex, hanzi: string): string | null {
  return index.sentence.get(hanzi) ?? null;
}

/**
 * Pinyin cho từng ô chữ (token) của một câu ví dụ, căn theo pinyin của chính câu đó nên giữ đúng cách đọc theo ngữ cảnh.
 * Ô nào trùng một từ trong dữ liệu mà pinyin lệch với từ đó (dữ liệu câu ví dụ có lỗi hoặc đọc khác) thì ẩn.
 */
export function tilePinyin(
  index: PinyinIndex,
  card: Pick<VocabCard, "exampleHanzi" | "examplePinyin">,
  tokens: readonly string[]
): (string | null)[] {
  const none = tokens.map(() => null);
  if (!card.exampleHanzi || !card.examplePinyin) return none;
  const aligned = alignPinyin(card.exampleHanzi, card.examplePinyin);
  if (!aligned) return none;
  const counts = tokens.map((t) => Array.from(t).filter((ch) => HAN.test(ch)).length);
  if (counts.reduce((a, b) => a + b, 0) !== aligned.length) return none;
  let pos = 0;
  return tokens.map((t, i) => {
    const n = counts[i];
    if (n === 0) return null;
    const py = aligned
      .slice(pos, pos + n)
      .join("")
      .toLowerCase();
    pos += n;
    const known = index.word.get(t);
    if (typeof known === "string" && plainPinyin(known) !== plainPinyin(py)) return null;
    return py;
  });
}
