/**
 * Căn pinyin của một câu theo từng chữ Hán để lấy pinyin cho một cụm (một ô chữ trong game Xếp câu).
 * Chỉ trả về kết quả khi số âm tiết khớp đúng số chữ Hán; không chắc chắn thì trả `null` để ẩn pinyin,
 * tránh hiện pinyin sai cho người học.
 */

const VOWELS = "aeiouüvêāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
const INITIALS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "z", "c", "s", "r", "y", "w"];

const isVowel = (ch: string | undefined): boolean => !!ch && VOWELS.includes(ch.toLowerCase());

/** Tách một đoạn pinyin liền nhau ("wǒmen", "xuéxí") thành các âm tiết; `null` nếu không tách được. */
export function splitSyllables(chunk: string): string[] | null {
  const s = chunk.replace(/[’']/g, "'");
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === "'") {
      i += 1;
      continue;
    }
    const start = i;
    const lower = s.toLowerCase();
    const initial = INITIALS.find((p) => lower.startsWith(p, i));
    if (initial) i += initial.length;
    const vowelStart = i;
    while (i < s.length && isVowel(s[i])) i += 1;
    if (i === vowelStart) return null; // không có nguyên âm: không phải âm tiết hợp lệ
    // Phụ âm cuối: "ng" hoặc "n", chỉ nhận khi sau nó không phải nguyên âm (nếu không thì nó là phụ âm đầu của âm sau).
    if (lower.startsWith("ng", i) && !isVowel(s[i + 2])) i += 2;
    else if (lower[i] === "n" && !isVowel(s[i + 1])) i += 1;
    else if (lower[i] === "r" && i + 1 >= s.length) return null; // âm "r" cuối từ (儿 hóa): để caller ẩn pinyin
    out.push(s.slice(start, i));
  }
  return out;
}

const HAN = /[\u3400-\u9fff]/;

/** Pinyin từng chữ Hán trong `hanzi` (bỏ dấu câu); `null` nếu số âm tiết không khớp số chữ. */
export function alignPinyin(hanzi: string, pinyin: string): string[] | null {
  const chars = Array.from(hanzi).filter((c) => HAN.test(c));
  if (chars.length === 0) return null;
  const syllables: string[] = [];
  for (const chunk of pinyin.split(/\s+/)) {
    const clean = chunk.replace(/[，。？！、：；,.?!:;"“”‘’()（）…—-]/g, "");
    if (!clean) continue;
    const parts = splitSyllables(clean);
    if (!parts) return null;
    syllables.push(...parts);
  }
  return syllables.length === chars.length ? syllables : null;
}
