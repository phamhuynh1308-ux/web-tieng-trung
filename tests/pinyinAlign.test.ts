import { describe, expect, it } from "vitest";
import { alignPinyin, splitSyllables } from "../src/client/lib/pinyinAlign";
import { VOCAB_CARDS } from "../src/shared/curriculum";

describe("splitSyllables", () => {
  it("tách đoạn pinyin liền nhau", () => {
    expect(splitSyllables("wǒmen")).toEqual(["wǒ", "men"]);
    expect(splitSyllables("xuéxí")).toEqual(["xué", "xí"]);
    expect(splitSyllables("péngyou")).toEqual(["péng", "you"]);
    expect(splitSyllables("zhōngguó")).toEqual(["zhōng", "guó"]);
    expect(splitSyllables("nǚér")).toBeNull();
  });
  it("dấu nháy phân tách âm tiết", () => {
    expect(splitSyllables("xī'ān")).toEqual(["xī", "ān"]);
    expect(splitSyllables("píng'ān")).toEqual(["píng", "ān"]);
  });
  it("n/ng cuối được gắn đúng chỗ", () => {
    expect(splitSyllables("kāngnài")).toEqual(["kāng", "nài"]);
    expect(splitSyllables("xiānsheng")).toEqual(["xiān", "sheng"]);
    expect(splitSyllables("lǜ")).toEqual(["lǜ"]);
  });
});

describe("alignPinyin", () => {
  it("căn pinyin theo từng chữ Hán, bỏ dấu câu", () => {
    expect(alignPinyin("我们一起学习吧。", "wǒmen yìqǐ xuéxí ba.")).toEqual(["wǒ", "men", "yì", "qǐ", "xué", "xí", "ba"]);
    expect(alignPinyin("今天的课很难", "jīn tiān de kè hěn nán")).toHaveLength(6);
  });
  it("không khớp số âm tiết thì trả null", () => {
    expect(alignPinyin("你好吗", "nǐ hǎo")).toBeNull();
    expect(alignPinyin("一点儿", "yìdiǎnr")).toBeNull();
  });
  it("căn được hầu hết câu ví dụ trong dữ liệu thật", () => {
    const usable = VOCAB_CARDS.filter((c) => c.exampleHanzi && c.examplePinyin);
    let ok = 0;
    for (const c of usable) if (alignPinyin(c.exampleHanzi, c.examplePinyin)) ok += 1;
    expect(ok / usable.length).toBeGreaterThan(0.95);
  });
});
