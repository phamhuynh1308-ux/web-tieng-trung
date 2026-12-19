import { describe, expect, it } from "vitest";
import { sentenceTiles, toneVariants } from "../src/client/lib/lessonQuestions";
import type { VocabCard } from "../src/shared/types";

const card = (hanzi: string, pinyin: string) => ({ hanzi, pinyin }) as VocabCard;

describe("câu hỏi bài học", () => {
  it("toneVariants đổi dấu nhưng giữ âm, không trùng đáp án đúng", () => {
    const v = toneVariants(card("妈妈", "māma"));
    expect(v.length).toBeGreaterThan(0);
    for (const x of v) {
      expect(x).not.toBe("māma");
      expect(x.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).toBe("mama");
    }
    expect(new Set(toneVariants(card("学校", "xuéxiào"))).size).toBe(3);
  });
  it("sentenceTiles giữ nguyên từ cần học và bỏ dấu câu", () => {
    const dict = new Set(["我们", "学习", "一起", "中文"]);
    const tiles = sentenceTiles("我们一起学习中文。", "学习", dict)!;
    expect(tiles.join("")).toBe("我们一起学习中文");
    expect(tiles).toContain("学习");
    expect(sentenceTiles("你好。", "你好", dict)).toBeNull();
  });
});

import { checkTypedPinyin } from "../src/client/lib/lessonQuestions";

describe("gõ pinyin", () => {
  const card = { id: "x", hanzi: "你好", pinyin: "nǐ hǎo", tones: [3, 3] } as never;
  it("chấp nhận có dấu, số thanh hoặc không dấu", () => {
    expect(checkTypedPinyin("nǐ hǎo", card)).toBe(true);
    expect(checkTypedPinyin("ni3hao3", card)).toBe(true);
    expect(checkTypedPinyin("nihao", card)).toBe(true);
    expect(checkTypedPinyin("Ni Hao", card)).toBe(true);
  });
  it("từ chối sai âm hoặc sai thanh khi có gõ thanh", () => {
    expect(checkTypedPinyin("ni2hao3", card)).toBe(false);
    expect(checkTypedPinyin("nǐ háo", card)).toBe(false);
    expect(checkTypedPinyin("nihou", card)).toBe(false);
    expect(checkTypedPinyin("", card)).toBe(false);
  });
});
