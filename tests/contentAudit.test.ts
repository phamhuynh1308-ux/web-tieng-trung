import { describe, expect, it } from "vitest";
import readings from "./fixtures/readings.json";
import { VOCAB_CARDS } from "../src/shared/curriculum";
import { splitSyllables } from "../src/client/lib/pinyinAlign";

/**
 * Cổng chặn lỗi dữ liệu do mô hình sinh (Qwen): quét MỌI cặp (chữ Hán, pinyin) trong thẻ từ, ngữ pháp, hội thoại, bài đọc...
 * Kiểm tra cơ học: số âm tiết = số chữ Hán, và từng âm tiết (bỏ dấu thanh) phải là một cách đọc có thật của chữ đó.
 * Bảng cách đọc `fixtures/readings.json` sinh từ từ điển pypinyin (kèm âm đa âm).
 */
const READ = readings as Record<string, string[]>;
const HAN = /[\u3400-\u9fff]/;

const bare = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u0304\u030c]/g, "")
    .normalize("NFC")
    .replace(/ü/g, "v")
    .toLowerCase();

type Pair = { where: string; hanzi: string; pinyin: string };

const modules = import.meta.glob("../src/shared/*.ts", { eager: true }) as Record<string, Record<string, unknown>>;

function collectPairs(): Pair[] {
  const out: Pair[] = [];
  const seen = new Set<unknown>();
  const hzKey = /^(hanzi|zh|text|chinese|sentence|line|cn|han)$/i;
  const pyKey = /^(pinyin|py|pin)$/i;
  const walk = (o: unknown, path: string): void => {
    if (!o || typeof o !== "object" || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) {
      o.forEach((x, i) => walk(x, `${path}[${i}]`));
      return;
    }
    const rec = o as Record<string, unknown>;
    const keys = Object.keys(rec);
    const hk = keys.find((k) => typeof rec[k] === "string" && HAN.test(rec[k] as string) && hzKey.test(k));
    const pk = keys.find((k) => typeof rec[k] === "string" && pyKey.test(k));
    if (hk && pk) out.push({ where: path, hanzi: rec[hk] as string, pinyin: rec[pk] as string });
    // Các trường đặt tên riêng: bài đọc HSK4 (fullHanzi/fullPinyin), đáp án bài tập ngữ pháp, bảng âm mẫu
    const extra: Array<[string, string]> = [["fullHanzi", "fullPinyin"], ["sampleHanzi", "samplePinyin"]];
    for (const [a, b] of extra) if (typeof rec[a] === "string" && typeof rec[b] === "string") out.push({ where: `${path}.${a}`, hanzi: rec[a] as string, pinyin: rec[b] as string });
    if (typeof rec.answerPinyin === "string") {
      const ans = Array.isArray(rec.correctOrder) ? (rec.correctOrder as string[]).join("") : typeof rec.sentenceWithBlank === "string" && typeof rec.correctOption === "string" && (rec.sentenceWithBlank.match(/_+/g) ?? []).length === 1 ? (rec.sentenceWithBlank as string).replace(/\s*_+\s*/, rec.correctOption as string).replace(/\s+/g, "") : null;
      if (ans) out.push({ where: `${path}.answer`, hanzi: ans, pinyin: rec.answerPinyin });
    }
    for (const k of keys) walk(rec[k], `${path}.${k}`);
  };
  for (const [file, mod] of Object.entries(modules)) if (!/hsk30Band\d/.test(file)) for (const [name, v] of Object.entries(mod)) walk(v, `${file.split("/").pop()}:${name}`);
  for (const c of VOCAB_CARDS) {
    out.push({ where: `${c.id}.word`, hanzi: c.hanzi, pinyin: c.pinyin });
    out.push({ where: `${c.id}.example`, hanzi: c.exampleHanzi, pinyin: c.examplePinyin });
  }
  return out;
}

const BARE_MAP: Record<string, string> = {};
for (const [toned, plain] of [
  ["āáǎà", "a"], ["ēéěè", "e"], ["īíǐì", "i"], ["ōóǒò", "o"], ["ūúǔù", "u"], ["ǖǘǚǜü", "v"],
] as const) for (const ch of toned) BARE_MAP[ch] = plain;
const TONE_OF: Record<string, number> = {};
["āēīōūǖ", "áéíóúǘ", "ǎěǐǒǔǚ", "àèìòùǜ"].forEach((set, i) => { for (const ch of set) TONE_OF[ch] = i + 1; });

/** Bỏ khoảng trắng, dấu câu, dấu nháy; trả về chuỗi gốc (còn dấu thanh) và chuỗi không dấu cùng độ dài. */
function normalizePinyin(pinyin: string): { orig: string; plain: string } {
  const orig = Array.from(pinyin.normalize("NFC").toLowerCase().replace(/[\s,.;:?!，。？！、；：“”"‘’'()（）…—\-]+/g, "")).join("");
  const plain = Array.from(orig).map((ch) => BARE_MAP[ch] ?? ch.toLowerCase()).join("");
  return { orig, plain };
}

/**
 * Gióng từng chữ Hán với một đoạn pinyin: mỗi chữ phải nhận đúng một cách đọc có thật (bảng readings), 儿 có thể chỉ là "r".
 * Trả về các lát pinyin gốc theo từng chữ, hoặc chuỗi mô tả lỗi.
 */
function alignChars(chars: string[], pinyin: string): { slices: string[] } | { error: string } {
  const { orig, plain } = normalizePinyin(pinyin);
  const slices: string[] = [];
  let deepest = 0;
  const go = (ci: number, pos: number): boolean => {
    if (ci === chars.length) return pos === plain.length;
    deepest = Math.max(deepest, ci);
    const ch = chars[ci];
    const allowed = READ[ch];
    if (!allowed) return false;
    const options = ch === "儿" ? [...allowed, "r"] : allowed;
    for (const syl of [...options].sort((x, y) => y.length - x.length)) {
      if (plain.startsWith(syl, pos)) {
        slices[ci] = orig.slice(pos, pos + syl.length);
        if (go(ci + 1, pos + syl.length)) return true;
      }
    }
    return false;
  };
  if (go(0, 0)) return { slices };
  const at = chars[Math.min(deepest, chars.length - 1)];
  return { error: `không gióng được chữ "${at}" (thứ ${deepest + 1}/${chars.length}); cho phép: ${(READ[at] ?? ["?"]).join("/")}` };
}

function checkPair(p: Pair): string | null {
  if (/[()→·/]/.test(p.pinyin)) return null; // ô mô tả quy tắc phát âm, không phải pinyin thuần
  if (/[A-Za-z0-9〇]/.test(p.hanzi)) return null; // câu lẫn chữ Latin/số: không so từng chữ
  const chars = Array.from(p.hanzi).filter((c) => HAN.test(c));
  if (chars.some((c) => !READ[c])) return null; // chữ lạ chưa có trong bảng: không khẳng định
  const r = alignChars(chars, p.pinyin);
  return "error" in r ? r.error : null;
}

describe("quét toàn bộ dữ liệu chữ Hán ↔ pinyin", () => {
  const pairs = collectPairs();
  it("tìm được đủ lượng cặp để quét", () => {
    expect(pairs.length).toBeGreaterThan(8000);
  });
  it("mọi cặp Hán–pinyin khớp số âm tiết và cách đọc", () => {
    const bad: string[] = [];
    for (const p of pairs) {
      const r = checkPair(p);
      if (r) bad.push(`${p.where} «${p.hanzi}» / «${p.pinyin}»: ${r}`);
    }
    expect(bad.slice(0, 30), `${bad.length} lỗi`).toEqual([]);
  });
});

describe("thẻ từ vựng", () => {
  it("mảng thanh điệu khớp từng âm tiết của pinyin", () => {
    const bad: string[] = [];
    for (const c of VOCAB_CARDS) {
      const chars = Array.from(c.hanzi).filter((x) => HAN.test(x));
      if (/[A-Za-z0-9〇]/.test(c.hanzi) || chars.some((x) => !READ[x])) continue;
      const r = alignChars(chars, c.pinyin);
      if ("error" in r) continue; // đã báo ở bài kiểm tra trên
      const want = r.slices.map((sl) => {
        if (sl === "r") return 5;
        for (const ch of sl) if (TONE_OF[ch]) return TONE_OF[ch];
        return 5;
      });
      if (want.length !== c.tones.length || want.some((t, i) => t !== c.tones[i])) bad.push(`${c.id} ${c.hanzi} ${c.pinyin} → [${c.tones.join(",")}] đáng ra [${want.join(",")}]`);
    }
    expect(bad.slice(0, 30), `${bad.length} thẻ sai thanh điệu`).toEqual([]);
  });
  it("Hán Việt có đúng số âm tiết bằng số chữ Hán (trừ ghi chú trong ngoặc)", () => {
    const bad: string[] = [];
    for (const c of VOCAB_CARDS) {
      const all = Array.from(c.hanzi).filter((x) => HAN.test(x));
      const han = all.length;
      const noEr = all.filter((x) => x !== "儿").length;
      const hv = c.hanViet.replace(/\(.*?\)/g, "").trim().split(/\s+/).filter(Boolean).length;
      if (han && hv !== han && hv !== noEr && !/[/,]/.test(c.hanViet)) bad.push(`${c.id} ${c.hanzi} ${c.hanViet}`);
    }
    expect(bad).toEqual([]);
  });
  it("không trùng id và không có từ rỗng", () => {
    const ids = new Set<string>();
    for (const c of VOCAB_CARDS) {
      expect(ids.has(c.id), c.id).toBe(false);
      ids.add(c.id);
      expect(c.hanzi.trim() && c.pinyin.trim() && c.vietnamese.trim(), c.id).toBeTruthy();
    }
  });
});
