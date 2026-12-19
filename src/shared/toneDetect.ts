import type { ToneNumber } from "./types";

/** Đọc thanh điệu từ dấu trên một âm tiết pinyin (không dấu = thanh nhẹ 5). Tách riêng để dữ liệu từ vựng không kéo theo cả kho hội thoại. */
const TONE_MARK_MAP: Record<string, ToneNumber> = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1, Ā: 1, Ē: 1, Ī: 1, Ō: 1, Ū: 1, Ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2, Á: 2, É: 2, Í: 2, Ó: 2, Ú: 2, Ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3, Ǎ: 3, Ě: 3, Ǐ: 3, Ǒ: 3, Ǔ: 3, Ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4, À: 4, È: 4, Ì: 4, Ò: 4, Ù: 4, Ǜ: 4,
};

export function detectToneFromPinyin(syl: string): ToneNumber {
  for (const ch of syl) {
    const t = TONE_MARK_MAP[ch];
    if (t) return t;
  }
  return 5;
}
