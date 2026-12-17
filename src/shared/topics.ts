import type { VocabCard } from "./types";

/**
 * Nhãn chủ đề dùng để GOM BÀI trong lộ trình.
 * Dữ liệu HSK 3/4 có tới hàng trăm nhãn tự do (nhiều nhãn chỉ có 1 thẻ), khiến tên bài/chặng lộn xộn.
 * Quy tắc: nhãn ít hơn MIN_TOPIC_SIZE thẻ được gộp về LOẠI TỪ của thẻ ("Danh từ", "Động từ"…),
 * nếu không có thì về "Từ vựng tổng hợp"; viết hoa chữ đầu cho đồng nhất.
 * HSK 1–2 giữ nguyên để không làm xê dịch các bài người học đã hoàn thành.
 */
export const MIN_TOPIC_SIZE = 8;
const FALLBACK = "Từ vựng tổng hợp";

const cap = (s: string) => (s ? s.charAt(0).toLocaleUpperCase("vi") + s.slice(1) : s);

function posOfCard(card: VocabCard): string {
  const m = /Từ loại:\s*([^·]+)/.exec(card.radicalMeaning ?? "");
  const pos = m ? m[1].trim() : "";
  if (!pos || /^từ vựng$/i.test(pos)) return "";
  return cap(pos.toLocaleLowerCase("vi"));
}

export function makeTopicLabeler(cards: VocabCard[]): (card: VocabCard) => string {
  const sizes = new Map<string, number>();
  for (const c of cards) {
    const key = c.topic.trim().toLocaleLowerCase("vi");
    sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  return (card) => {
    if (card.hsk <= 2) return card.topic;
    const key = card.topic.trim().toLocaleLowerCase("vi");
    if ((sizes.get(key) ?? 0) >= MIN_TOPIC_SIZE) return cap(key);
    return posOfCard(card) || FALLBACK;
  };
}
