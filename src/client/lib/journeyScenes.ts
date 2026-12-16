import type { VocabCard } from "../../shared/types";
import { INTERACTIVE_DIALOGUES, type InteractiveDialogue } from "../../shared/pronunciationDialogues";
import { QWEN_EXTRA_DIALOGUES } from "../../shared/dialoguesQwenPack";

/**
 * Từ vựng và hội thoại theo từng cảnh của Hành Trình Trung Hoa.
 * Khóa: "<thành phố>-<chặng>" (0–4). `topics` khớp chủ đề thẻ; `words` khớp từ tiếng Việt trong nghĩa
 * (cho các cấp có chủ đề đặt tên lộn xộn); `dlg` khớp tiêu đề hoặc chủ đề của hội thoại.
 */
export interface SceneSpec {
  topics: string[];
  words: string[];
  dlg: string[];
}

const S = (topics: string[], words: string[], dlg: string[]): SceneSpec => ({ topics, words, dlg });

export const SCENES: Record<string, SceneSpec> = {
  // Bắc Kinh
  "0-0": S(["Di chuyển", "Chào hỏi", "Quốc gia", "Giới thiệu"], ["sân bay", "hộ chiếu", "chuyến bay", "hành lý", "vé", "khách", "du lịch"], ["Làm quen", "sân bay", "Check-in", "khách sạn"]),
  "0-1": S(["Di chuyển", "Phương hướng", "Giao thông"], ["xe", "taxi", "đường", "rẽ", "lái", "trái", "phải", "thẳng", "ga", "xa", "gần"], ["taxi", "đường", "sân bay"]),
  "0-2": S(["Ẩm thực"], ["mì", "cơm", "ăn", "uống", "món", "cay", "ngọt", "thịt", "rau", "bát", "đói", "no"], ["Gọi món", "quán", "Ẩm thực", "trà"]),
  "0-3": S(["Tự nhiên", "Thời tiết", "Phương hướng", "Thiên nhiên", "Địa điểm"], ["núi", "trời", "gió", "mưa", "xa", "leo", "tường", "thành"], ["thời tiết", "Du lịch", "điểm check-in"]),
  "0-4": S(["Văn hóa", "Nghệ thuật", "Thời gian", "Địa điểm", "Con người"], ["hoàng", "cung", "lịch sử", "văn hóa", "triều", "cổ", "bảo tàng"], ["Văn hóa", "Du lịch"]),
  // Thượng Hải
  "1-0": S(["Di chuyển", "Thời gian", "Số đếm"], ["tàu", "vé", "ghế", "chuyến", "ga", "giờ", "phút", "nhanh"], ["tàu", "Hẹn giờ", "ga"]),
  "1-1": S(["Mua sắm", "Số đếm", "Màu sắc", "Đồ vật"], ["mua", "bán", "giá", "tiền", "đồng", "rẻ", "đắt", "quần áo", "màu", "cửa hàng", "mặc cả"], ["Mua", "Mặc cả", "cửa hàng", "Đổi trả"]),
  "1-2": S(["Địa điểm", "Phương hướng", "Di chuyển"], ["đường", "bên", "đối diện", "gần", "xa", "sông", "cầu", "chụp ảnh"], ["Hỏi đường", "điểm check-in"]),
  "1-3": S(["Ẩm thực", "Văn hóa"], ["trà", "uống", "tách", "ấm", "thơm"], ["trà", "Văn hóa", "Ẩm thực"]),
  "1-4": S(["Địa điểm", "Công việc", "Tính từ"], ["tòa", "tháp", "tầng", "thành phố", "đèn"], ["Du lịch", "Công việc"]),
  // Tây An
  "2-0": S(["Giới thiệu", "Quốc gia", "Con người", "Chào hỏi", "Giao tiếp"], ["tên", "từ đâu", "xin chào", "làm quen", "việt nam", "trung quốc"], ["Làm quen", "Giới thiệu"]),
  "2-1": S(["Ẩm thực", "Mua sắm", "Số đếm"], ["ăn", "món", "bánh", "thịt", "mua", "giá", "ngon", "đồ ăn"], ["Gọi món", "Mặc cả", "chợ đêm"]),
  "2-2": S(["Nghệ thuật", "Văn hóa", "Văn học", "Âm nhạc", "Học tập"], ["bảo tàng", "cổ", "lịch sử", "nghệ thuật", "tranh", "sách", "văn"], ["Văn hóa", "Du lịch"]),
  "2-3": S(["Thời gian", "Con người"], ["xưa", "lính", "tượng", "nghìn"], ["Văn hóa"]),
  "2-4": S(["Tính từ", "Cảm xúc"], ["sợ", "mạnh", "tối", "lớn", "dũng", "can đảm", "cảm"], ["Du lịch"]),
  // Thành Đô
  "3-0": S(["Di chuyển", "Thời gian", "Số đếm"], ["ga", "tàu", "chuyến", "sân", "vé", "giờ"], ["tàu", "ga", "Hẹn giờ"]),
  "3-1": S(["Động vật", "Tự nhiên", "Tính từ"], ["gấu", "động vật", "đáng yêu", "ăn", "tre", "mèo", "chó"], ["Du lịch"]),
  "3-2": S(["Ẩm thực", "Sức khỏe", "Cảm xúc"], ["cay", "lẩu", "ăn", "nóng", "ớt", "ngon", "uống", "nước"], ["Gọi món", "cay", "Ẩm thực"]),
  "3-3": S(["Nghệ thuật", "Giải trí", "Âm nhạc", "Cảm xúc"], ["biểu diễn", "xem", "hát", "nhạc", "kịch", "vui", "thích", "trà"], ["trà", "Văn hóa"]),
  "3-4": S(["Tự nhiên", "Thời tiết", "Phương hướng", "Thiên nhiên"], ["núi", "mây", "trời", "đỉnh", "gió", "trà"], ["thời tiết", "Du lịch"]),
  // Quế Lâm
  "4-0": S(["Số đếm", "Mua sắm", "Di chuyển"], ["thuyền", "vé", "giá", "tiền", "bao nhiêu", "đồng", "cái"], ["Mặc cả", "Mua"]),
  "4-1": S(["Gia đình", "Con người", "Động vật", "Công việc"], ["bà", "ông", "cá", "nhà", "làng", "nghề", "gia đình"], ["Gia đình", "Giới thiệu"]),
  "4-2": S(["Phương hướng", "Tự nhiên", "Cảm xúc"], ["tối", "sáng", "đèn", "hang", "phía", "sợ"], ["Du lịch"]),
  "4-3": S(["Tự nhiên", "Thời tiết", "Phương hướng", "Nghề nghiệp"], ["lúa", "đồng", "núi", "mưa", "nắng", "nông", "đồi"], ["thời tiết", "Du lịch"]),
  "4-4": S(["Tự nhiên", "Văn hóa", "Địa điểm", "Tính từ"], ["núi", "rồng", "sông", "truyền thuyết"], ["Văn hóa", "Du lịch"]),
};

const norm = (s: string) => s.toLowerCase().normalize("NFC");

function wordRegex(words: string[]): RegExp | null {
  if (words.length === 0) return null;
  const alt = words.map((w) => norm(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // Biên từ theo chữ cái Unicode (tiếng Việt có dấu nên không dùng \b).
  return new RegExp(`(^|[^\\p{L}])(${alt})($|[^\\p{L}])`, "u");
}

/** Thẻ hợp với cảnh: cùng chủ đề hoặc nghĩa có từ khóa. Cấp HSK 1–4 đều dùng được. */
export function sceneCards(cards: VocabCard[], key: string): VocabCard[] {
  const spec = SCENES[key];
  if (!spec) return [];
  const topics = new Set(spec.topics.map(norm));
  const re = wordRegex(spec.words);
  return cards.filter((c) => topics.has(norm(c.topic)) || (re ? re.test(norm(c.vietnamese)) : false));
}

const ALL_DIALOGUES: InteractiveDialogue[] = [...INTERACTIVE_DIALOGUES, ...QWEN_EXTRA_DIALOGUES];

export function sceneDialogues(key: string, level: number): InteractiveDialogue[] {
  const spec = SCENES[key];
  const maxHsk = Math.min(level, 3);
  const usable = ALL_DIALOGUES.filter((d) => d.hsk <= maxHsk && d.turns.length >= 2);
  if (!spec) return usable;
  const keys = spec.dlg.map(norm);
  const matched = usable.filter((d) => keys.some((k) => norm(d.title).includes(k) || norm(d.topic).includes(k)));
  return matched.length > 0 ? matched : [];
}

export interface DialogueQuestion {
  title: string;
  icon: string;
  who: string;
  prompt: { hanzi: string; pinyin: string; vietnamese: string };
  options: { hanzi: string; vietnamese: string }[];
  correctHanzi: string;
  /** Thẻ từ vựng nằm trong câu đáp đúng (để ghi nhận ôn tập), nếu tìm được. */
  card?: VocabCard;
}

const shuffle = <T,>(arr: T[]): T[] => {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

/** Tạo câu hỏi "chọn câu đáp lời" từ hội thoại hợp cảnh. Trả về null nếu cảnh này chưa có hội thoại. */
export function buildSceneDialogue(key: string, level: number, cards: VocabCard[], recent: Set<string>): DialogueQuestion | null {
  const list = sceneDialogues(key, level);
  if (list.length === 0) return null;
  const multi = cards.filter((c) => Array.from(c.hanzi).length >= 2);
  const allTurns = ALL_DIALOGUES.flatMap((d) => d.turns.map((t) => ({ d, t })));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const d = list[Math.floor(Math.random() * list.length)];
    const i = 1 + Math.floor(Math.random() * (d.turns.length - 1));
    const rk = `${d.id}:${i}`;
    if (recent.has(rk)) continue;
    const reply = d.turns[i];
    const prompt = d.turns[i - 1];
    const distract = shuffle(allTurns.filter((x) => x.d.id !== d.id && x.t.hanzi !== reply.hanzi && x.t.hanzi.length <= reply.hanzi.length + 8))
      .filter((x, idx, arr) => arr.findIndex((y) => y.t.hanzi === x.t.hanzi) === idx)
      .slice(0, 2);
    if (distract.length < 2) continue;
    recent.add(rk);
    let card: VocabCard | undefined;
    for (const c of multi) {
      if (reply.hanzi.includes(c.hanzi) && (!card || c.hanzi.length > card.hanzi.length)) card = c;
    }
    return {
      title: d.title,
      icon: d.icon,
      who: prompt.speaker === "A" ? d.roleA.name : d.roleB.name,
      prompt: { hanzi: prompt.hanzi, pinyin: prompt.pinyin, vietnamese: prompt.vietnamese },
      options: shuffle([{ hanzi: reply.hanzi, vietnamese: reply.vietnamese }, ...distract.map((x) => ({ hanzi: x.t.hanzi, vietnamese: x.t.vietnamese }))]),
      correctHanzi: reply.hanzi,
      card,
    };
  }
  return null;
}
