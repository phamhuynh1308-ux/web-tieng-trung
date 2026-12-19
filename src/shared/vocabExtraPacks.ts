import { EXTRA_VOCAB_CARDS } from "./curriculum";
import { HSK2025_LEVEL } from "./hsk2025";
import type { ThematicPack } from "./thematicVocab";

/**
 * Từ không thuộc cấp 1–4 của đề cương thi 2025 nhưng đã có sẵn thẻ (từ danh sách HSK cũ).
 * Giữ lại thành hai bộ "Chủ đề" để ai đang ôn vẫn ôn tiếp, nhưng không tính vào lộ trình hay tiến độ cấp.
 */
const advanced = EXTRA_VOCAB_CARDS.filter((c) => (HSK2025_LEVEL[c.hanzi] ?? 0) >= 5);
const outside = EXTRA_VOCAB_CARDS.filter((c) => !HSK2025_LEVEL[c.hanzi]);

export const EXTRA_VOCAB_PACKS: ThematicPack[] = [
  {
    id: "pack-hsk5plus",
    icon: "🚀",
    title: "Từ nâng cao (HSK 5 trở lên)",
    subtitle: `${advanced.length} từ thuộc cấp 5–9 của đề thi mới, học trước nếu muốn`,
    cards: advanced,
  },
  {
    id: "pack-hsk-old",
    icon: "📚",
    title: "Từ HSK cũ ngoài đề thi mới",
    subtitle: `${outside.length} từ của danh sách HSK cũ, không còn trong đề cương 2025`,
    cards: outside,
  },
];
