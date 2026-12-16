import { describe, expect, it } from "vitest";
import { VOCAB_CARDS } from "../src/shared/curriculum";
import { buildMnemonic, enrichGenericMnemonics, isGenericMnemonic } from "../src/shared/mnemonic";
import type { VocabCard } from "../src/shared/types";

function card(over: Partial<VocabCard>): VocabCard {
  return {
    id: "t",
    hsk: 1,
    topic: "t",
    hanzi: "好",
    pinyin: "hǎo",
    tones: [3],
    hanViet: "",
    vietnamese: "Tốt, khỏe",
    radical: "女",
    radicalMeaning: "",
    strokeCount: 6,
    mnemonic: "",
    exampleHanzi: "",
    examplePinyin: "",
    exampleVi: "",
    ...over,
  };
}

describe("mẹo nhớ dựng từ dữ liệu thẻ", () => {
  it("ghép nghĩa từng chữ và nêu giai điệu thanh", () => {
    const xue = card({ id: "a", hanzi: "学", pinyin: "xué", tones: [2], vietnamese: "Học tập" });
    const yuan = card({ id: "b", hanzi: "院", pinyin: "yuàn", tones: [4], vietnamese: "Viện, sân" });
    const word = card({
      id: "c",
      hanzi: "学院",
      pinyin: "xué yuàn",
      tones: [2, 4],
      vietnamese: "Học viện",
      radicalMeaning: "Bộ thủ 学 · Từ loại: Danh từ",
      mnemonic: "Chuẩn HSK 3.0 Cấp 1 (Danh từ) — nhớ cụm “学院”.",
    });
    const out = enrichGenericMnemonics([xue, yuan, word]);
    expect(out[2].mnemonic).not.toContain("Loại từ");
    expect(out[2].mnemonic).toContain("Ghép từ: 学 xué (học tập) + 院 yuàn (viện).");
    expect(out[2].mnemonic).toContain("xué thanh 2 (lên) → yuàn thanh 4 (rơi)");
  });

  it("nhắc biến điệu khi có hai thanh 3 liền nhau", () => {
    const w = card({ hanzi: "你好", pinyin: "nǐ hǎo", tones: [3, 3] });
    expect(buildMnemonic(w, new Map())).toContain("chữ đầu đọc thành thanh 2");
  });

  it("không ghép nghĩa khi chữ đọc khác âm với thẻ chữ đơn", () => {
    const hang = card({ id: "h", hanzi: "行", pinyin: "xíng", tones: [2], vietnamese: "Được" });
    const yin = card({ id: "y", hanzi: "银", pinyin: "yín", tones: [2], vietnamese: "Bạc" });
    const bank = card({ id: "b", hanzi: "银行", pinyin: "yín háng", tones: [2, 2], vietnamese: "Ngân hàng", mnemonic: "Chuẩn HSK 3.0 Cấp 2 (x)" });
    const out = enrichGenericMnemonics([hang, yin, bank])[2].mnemonic;
    expect(out).not.toContain("Ghép từ");
    expect(out).toContain("Giai điệu");
  });

  it("bỏ giai điệu khi mảng thanh lệch với dấu pinyin", () => {
    const bad = card({ hanzi: "见过", pinyin: "jiànguò", tones: [5], mnemonic: "Chuẩn HSK 3.0 Cấp 3 (x)", vietnamese: "Từng" });
    const out = enrichGenericMnemonics([bad])[0].mnemonic;
    expect(out).not.toContain("Giai điệu");
    expect(out).not.toContain("Chuẩn HSK 3.0");
  });

  it("giữ nguyên mẹo viết tay", () => {
    const hand = card({ mnemonic: "Người mẹ ôm đứa con." });
    expect(enrichGenericMnemonics([hand])[0].mnemonic).toBe("Người mẹ ôm đứa con.");
  });

  it("toàn bộ kho từ không còn câu mẹo chung chung hay chữ undefined", () => {
    expect(VOCAB_CARDS.filter((c) => isGenericMnemonic(c.mnemonic)).length).toBe(0);
    expect(VOCAB_CARDS.filter((c) => /undefined|NaN/.test(c.mnemonic)).length).toBe(0);
    expect(VOCAB_CARDS.every((c) => c.mnemonic.trim().length > 0)).toBe(true);
  });
});
