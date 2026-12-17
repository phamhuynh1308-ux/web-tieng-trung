import { describe, expect, it } from "vitest";
import { defaultShowPinyin, maskPinyin } from "../src/client/lib/pinyinPref";
import { VOCAB_CARDS } from "../src/shared/curriculum";

describe("maskPinyin", () => {
  it("che đúng phần pinyin của từ cần điền", () => {
    expect(maskPinyin("Xiànzài shíjiān dào le.", "xiànzài")).toBe("＿＿ shíjiān dào le.");
    expect(maskPinyin("wǒ měi tiān shàngkè.", "shàngkè")).toBe("wǒ měi tiān ＿＿.");
  });

  it("so khớp bỏ qua dấu thanh (đổi thanh trong câu, thanh nhẹ)", () => {
    expect(maskPinyin("Wǒ yǒu yí gè hǎo péngyou.", "yī")).toContain("＿＿");
    expect(maskPinyin("bié rén bù zhī dào.", "bié ren")).toBe("＿＿ bù zhī dào.");
    expect(maskPinyin("tā bǐ wǒ gāo.", "bī")).toBe("tā ＿＿ wǒ gāo.");
  });

  it("từ đơn nằm trong từ ghép thì chỉ che phần của nó", () => {
    expect(maskPinyin("wǒmen yìqǐ xuéxí ba.", "xué")).toBe("wǒmen yìqǐ ＿＿xí ba.");
  });

  it("không tìm thấy từ thì trả về null (ẩn pinyin câu)", () => {
    expect(maskPinyin("nǐ hǎo", "xièxie")).toBeNull();
    expect(maskPinyin("nǐ hǎo", "")).toBeNull();
  });

  it("pinyin câu viết liền hay tách âm tiết đều che được", () => {
    expect(maskPinyin("wǒ xǐhuan hē chá.", "xǐ huan")).toBe("wǒ ＿＿ hē chá.");
    expect(maskPinyin("wǒ xǐ huan hē chá.", "xǐhuan")).toBe("wǒ ＿＿ hē chá.");
  });

  it("che được hầu hết câu điền từ trong dữ liệu thật và không để lộ đáp án", () => {
    const usable = VOCAB_CARDS.filter((c) => c.exampleHanzi.includes(c.hanzi) && c.exampleHanzi.length <= 24);
    let ok = 0;
    for (const c of usable) {
      const masked = maskPinyin(c.examplePinyin, c.pinyin);
      if (masked) {
        ok += 1;
        expect(masked).toContain("＿＿");
        expect(masked.length).toBeLessThan(c.examplePinyin.length + 3);
      }
    }
    expect(ok / usable.length).toBeGreaterThan(0.985);
  });
});

describe("defaultShowPinyin", () => {
  it("bật sẵn khi người học chưa từng chọn", () => {
    expect(defaultShowPinyin()).toBe(true);
  });
});
