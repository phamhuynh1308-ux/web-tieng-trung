import type { VocabCard } from "../../shared/types";

/** Thẻ HSK 3.0 sinh hàng loạt (chưa có bộ thủ / số nét thật): radicalMeaning chứa "Từ loại:". */
export function isGeneratedCard(card: Pick<VocabCard, "radicalMeaning">): boolean {
  return (card.radicalMeaning ?? "").includes("Từ loại:");
}

/** Loại từ ghi trong radicalMeaning, ví dụ "Danh từ" (rỗng nếu không có). */
export function posOf(card: Pick<VocabCard, "radicalMeaning">): string {
  const m = /Từ loại:\s*([^·]+)/.exec(card.radicalMeaning ?? "");
  return m ? m[1].trim() : "";
}

const norm = (s: string) => s.trim().toLocaleLowerCase("vi");

/** Trường hanViet đang chứa LOẠI TỪ (thẻ chưa tra được âm Hán-Việt thật). */
export function hanVietIsPos(card: Pick<VocabCard, "hanViet" | "radicalMeaning">): boolean {
  const pos = posOf(card);
  return !!pos && norm(pos) === norm(card.hanViet ?? "");
}

/** "Loại từ: động từ" cho thẻ chưa có âm thật; "Hán-Việt: HỌC VIỆN · danh từ" khi đã có. */
export function hanVietLabel(card: Pick<VocabCard, "hanViet" | "radicalMeaning">): string {
  if (!card.hanViet) return "";
  if (hanVietIsPos(card)) return `Loại từ: ${card.hanViet.toLowerCase()}`;
  const pos = posOf(card);
  return `Hán-Việt: ${card.hanViet}${pos ? ` · ${pos.toLowerCase()}` : ""}`;
}
