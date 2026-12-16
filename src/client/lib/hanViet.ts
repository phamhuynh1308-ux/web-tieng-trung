import type { VocabCard } from "../../shared/types";

/** Thẻ HSK 3.0 đang lưu LOẠI TỪ trong trường hanViet (chưa có âm Hán-Việt thật). */
export function hanVietIsPos(card: Pick<VocabCard, "radicalMeaning">): boolean {
  return (card.radicalMeaning ?? "").includes("Từ loại:");
}

/** Nhãn đúng: "Loại từ: động từ" cho thẻ HSK 3.0, "Hán-Việt: …" cho thẻ có âm thật. */
export function hanVietLabel(card: Pick<VocabCard, "hanViet" | "radicalMeaning">): string {
  if (!card.hanViet) return "";
  if (hanVietIsPos(card)) return `Loại từ: ${card.hanViet.toLowerCase()}`;
  return `Hán-Việt: ${card.hanViet}`;
}
