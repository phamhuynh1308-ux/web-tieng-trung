import { describe, expect, it } from "vitest";
import { buildPinyinIndex, plainPinyin, sentencePinyin, tilePinyin, wordPinyin } from "../src/client/lib/pinyinLookup";
import { VOCAB_CARDS } from "../src/shared/curriculum";
import type { VocabCard } from "../src/shared/types";

const card = (over: Partial<VocabCard>): VocabCard => ({ ...(VOCAB_CARDS[0] as VocabCard), ...over });

describe("pinyinLookup", () => {
  it("plainPinyin so sánh không phân biệt dấu, khoảng trắng, gạch nối", () => {
    expect(plainPinyin("dì-yī")).toBe(plainPinyin("dìyī"));
    expect(plainPinyin("mèi mei")).toBe("meimei");
    expect(plainPinyin("nǚ'ér")).toBe("nuer");
  });

  it("tra từ và câu từ dữ liệu thẻ, từ có nhiều cách đọc thì null", () => {
    const idx = buildPinyinIndex([
      card({ id: "a", hanzi: "学习", pinyin: "xuéxí", exampleHanzi: "我爱学习", examplePinyin: "wǒ ài xuéxí" }),
      card({ id: "b", hanzi: "得", pinyin: "de", exampleHanzi: "", examplePinyin: "" }),
      card({ id: "c", hanzi: "得", pinyin: "děi", exampleHanzi: "", examplePinyin: "" }),
    ]);
    expect(wordPinyin(idx, "学习")).toBe("xuéxí");
    expect(wordPinyin(idx, "得")).toBeNull();
    expect(wordPinyin(idx, "没有")).toBeNull();
    expect(sentencePinyin(idx, "我爱学习")).toBe("wǒ ài xuéxí");
  });

  it("tilePinyin căn theo câu và ẩn ô có pinyin lệch dữ liệu từ", () => {
    const idx = buildPinyinIndex([
      card({ id: "a", hanzi: "学习", pinyin: "xuéxí", exampleHanzi: "", examplePinyin: "" }),
      card({ id: "b", hanzi: "不同", pinyin: "bù tóng", exampleHanzi: "", examplePinyin: "" }),
    ]);
    const ok = { exampleHanzi: "我们一起学习吧。", examplePinyin: "Wǒmen yìqǐ xuéxí ba." };
    expect(tilePinyin(idx, ok, ["我们", "一起", "学习", "吧"])).toEqual(["wǒmen", "yìqǐ", "xuéxí", "ba"]);
    const bad = { exampleHanzi: "完全不同", examplePinyin: "hán tóng wán quán" };
    const out = tilePinyin(idx, bad, ["完全", "不同"]);
    expect(out[1]).toBeNull();
  });

  it("tilePinyin trả toàn null khi pinyin không khớp số chữ", () => {
    const idx = buildPinyinIndex([]);
    expect(tilePinyin(idx, { exampleHanzi: "你好吗", examplePinyin: "nǐ hǎo" }, ["你好", "吗"])).toEqual([null, null]);
  });

  it("phản xạ dịch: mọi lựa chọn câu đều có pinyin trong dữ liệu thật", () => {
    const idx = buildPinyinIndex(VOCAB_CARDS);
    const withExample = VOCAB_CARDS.filter((c) => c.exampleHanzi && c.examplePinyin);
    expect(withExample.every((c) => sentencePinyin(idx, c.exampleHanzi) !== null)).toBe(true);
  });
});
