import type { VocabCard } from "./types";
import { HAN_VIET_OVERRIDES } from "./hanVietOverrides";

/**
 * Thẻ HSK 3.0 sinh hàng loạt từng lưu LOẠI TỪ trong trường hanViet.
 * Ghi đè bằng âm Hán-Việt thật (bảng tự sinh, xem scripts/gen-hanviet.py).
 * Loại từ vẫn nằm trong radicalMeaning ("… Từ loại: Danh từ"), không mất thông tin.
 */
export function applyHanVietOverrides(cards: VocabCard[]): VocabCard[] {
  return cards.map((card) => {
    const hv = HAN_VIET_OVERRIDES[card.id];
    return hv ? { ...card, hanViet: hv } : card;
  });
}
