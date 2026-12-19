import { HSK2025_GRAMMAR_POINTS } from "./grammar2025";
import type { GrammarPoint } from "./types";
import {
  EXTRA_GRAMMAR_POINTS,
  CONFUSING_WORDS as BASE_CONFUSING_WORDS,
} from "./grammarExtra";
import { QWEN_EXTRA_CONFUSING_WORDS } from "./confusingQwenPack";
import { GRAMMAR_EXAMPLES_A } from "./grammarExamplesA";
import { GRAMMAR_EXAMPLES_B } from "./grammarExamplesB";
import { NEW_V8_GRAMMAR_POINTS } from "./grammarNewV8";
import { HSK4_GRAMMAR_POINTS } from "./grammarHsk4";
export { type ConfusingWordPair } from "./grammarExtra";
export const CONFUSING_WORDS = [...BASE_CONFUSING_WORDS, ...QWEN_EXTRA_CONFUSING_WORDS];

/**
 * Thư viện chủ điểm Ngữ pháp HSK 1–4 cho người Việt + 8 cặp từ dễ nhầm (Confusing Words)
 * (Khung giáo trình mở rộng v5.0, đã hiệu đính toàn bộ quy tắc tiếng Trung, Pinyin & bẫy lỗi người Việt)
 */
const BASE_GRAMMAR_POINTS: GrammarPoint[] = [
  {
    id: "hsk1-hen-adj",
    hsk: 1,
    category: "Cấu trúc cơ bản",
    title: "Chủ ngữ + 很 (hěn) + Tính từ",
    pattern: "Chủ ngữ + 很 + Tính từ",
    summary:
      "Trong tiếng Trung, khi miêu tả tính chất bằng tính từ, ta dùng phó từ mức độ 很 (rất/nhẹ nghĩa) làm cầu nối, KHÔNG dùng động từ 是 (là).",
    vnTrap: {
      wrong: "我是很高兴",
      right: "我很高兴",
      reason:
        "Tiếng Việt hay nói 'Tôi rất là vui' nên người học dễ thêm 是 (là) trước tính từ. Trong tiếng Trung, tính từ làm vị ngữ trực tiếp và không đi với 是.",
    },
    examples: [
      {
        hanzi: "今天天气很好。",
        pinyin: "Jīntiān tiānqì hěn hǎo.",
        vi: "Hôm nay thời tiết rất đẹp.",
        highlight: "很好",
      },
      {
        hanzi: "这个电影很有意思。",
        pinyin: "Zhège diànyǐng hěn yǒu yìsi.",
        vi: "Bộ phim này rất thú vị.",
        highlight: "很有意思",
      },
    ],
    exercises: [
      {
        id: "g1-reorder",
        type: "reorder",
        prompt: "Sắp xếp các từ thành câu: 'Hôm nay thời tiết rất đẹp'",
        tokens: ["天气", "很", "好", "今天"],
        correctOrder: ["今天", "天气", "很", "好"],
        answerPinyin: "Jīntiān tiānqì hěn hǎo.",
        answerVi: "Hôm nay thời tiết rất đẹp.",
        explanation:
          "Trật tự chuẩn: Thời gian (今天) + Chủ ngữ (天气) + 很 + Tính từ (好).",
      },
      {
        id: "g1-fill",
        type: "fill",
        prompt: "Chọn từ đúng điền vào chỗ trống:",
        sentenceWithBlank: "这个苹果___甜。",
        options: ["是", "很", "有", "在"],
        correctOption: "很",
        answerPinyin: "Zhège píngguǒ hěn tián.",
        answerVi: "Quả táo này rất ngọt.",
        explanation:
          "Trước tính từ 甜 (ngọt) dùng 很 làm cầu nối, tuyệt đối không dùng 是.",
      },
    ],
  },
  {
    id: "hsk1-de-particle",
    hsk: 1,
    category: "Trợ từ",
    title: "Trợ từ sở hữu & định ngữ 的 (de)",
    pattern: "Định ngữ (Người/Tính từ) + 的 + Danh từ chính",
    summary:
      "Chữ 的 nối thành phần miêu tả hoặc chủ sở hữu với danh từ chính. Trật tự ngược hoàn toàn với tiếng Việt (danh từ chính đứng SAU 的).",
    vnTrap: {
      wrong: "书我的 / 奶茶很好喝的",
      right: "我的书 / 很好喝的奶茶",
      reason:
        "Tiếng Việt đặt danh từ chính trước ('sách của tôi', 'trà sữa rất ngon'), còn tiếng Trung luôn đẩy danh từ trung tâm ra phía sau 的.",
    },
    examples: [
      {
        hanzi: "这是我的中文书。",
        pinyin: "Zhè shì wǒ de Zhōngwén shū.",
        vi: "Đây là sách tiếng Trung của tôi.",
        highlight: "我的",
      },
      {
        hanzi: "很好喝的珍珠奶茶。",
        pinyin: "Hěn hǎohē de zhēnzhū nǎichá.",
        vi: "Ly trà sữa trân châu rất ngon.",
        highlight: "很好喝的",
      },
    ],
    exercises: [
      {
        id: "g2-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Đây là sách của tôi'",
        tokens: ["书", "的", "这", "我", "是"],
        correctOrder: ["这", "是", "我", "的", "书"],
        answerPinyin: "Zhè shì wǒ de shū.",
        answerVi: "Đây là sách của tôi.",
        explanation:
          "Sở hữu 'của tôi' (我的) đứng ngay trước danh từ chính 书 (sách).",
      },
      {
        id: "g2-fill",
        type: "fill",
        prompt: "Chọn đáp án hoàn chỉnh câu 'Đây là bạn tốt của tôi':",
        sentenceWithBlank: "这是___好朋友。",
        options: ["我的", "书我", "我是", "我吗"],
        correctOption: "我的",
        answerPinyin: "Zhè shì wǒ de hǎo péngyou.",
        answerVi: "Đây là bạn tốt của tôi.",
        explanation: "Dùng 我的 đứng trước 好朋友 để chỉ quan hệ sở hữu.",
      },
    ],
  },
  {
    id: "hsk1-ma-ne",
    hsk: 1,
    category: "Trợ từ",
    title: "Câu hỏi với 吗 (ma) & 呢 (ne)",
    pattern: "Câu trần thuật + 吗？ · Chủ ngữ + 呢？",
    summary:
      "Thêm 吗 (thanh nhẹ) vào cuối câu trần thuật để tạo câu hỏi Có/Không. Dùng 呢 để hỏi ngược lại ('...thì sao?').",
    vnTrap: {
      wrong: "你忙不忙吗？",
      right: "你忙吗？ / 你忙不忙？",
      reason:
        "Đã dùng dạng chính phản (忙不忙 = bận hay không bận) thì KHÔNG được thêm 吗 ở cuối câu nữa!",
    },
    examples: [
      {
        hanzi: "你喜欢喝茶吗？",
        pinyin: "Nǐ xǐhuan hē chá ma?",
        vi: "Bạn có thích uống trà không?",
        highlight: "吗",
      },
      {
        hanzi: "我很好，你呢？",
        pinyin: "Wǒ hěn hǎo, nǐ ne?",
        vi: "Tôi rất khỏe, còn bạn thì sao?",
        highlight: "呢",
      },
    ],
    exercises: [
      {
        id: "g3-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Bạn có thích trà sữa không?'",
        tokens: ["奶茶", "吗", "喜欢", "你"],
        correctOrder: ["你", "喜欢", "奶茶", "吗"],
        answerPinyin: "Nǐ xǐhuan nǎichá ma?",
        answerVi: "Bạn có thích trà sữa không?",
        explanation: "Giữ nguyên trật tự câu kể 你喜欢奶茶 rồi gắn 吗 vào cuối câu.",
      },
      {
        id: "g3-fill",
        type: "fill",
        prompt: "Điền trợ từ phù hợp để hỏi 'Còn bạn thì sao?':",
        sentenceWithBlank: "我是越南人，你___？",
        options: ["呢", "吗", "了", "的"],
        correctOption: "呢",
        answerPinyin: "Wǒ shì Yuènán rén, nǐ ne?",
        answerVi: "Tôi là người Việt Nam, còn bạn thì sao?",
        explanation: "Dùng 呢 sau chủ ngữ 你 để hỏi tiếp nối theo ngữ cảnh vừa nêu.",
      },
    ],
  },
  {
    id: "hsk1-measure-words",
    hsk: 1,
    category: "Lượng từ & Phó từ",
    title: "Số từ + Lượng từ (个, 杯, 本, 件) + Danh từ",
    pattern: "Số từ + Lượng từ + Danh từ",
    summary:
      "Tiếng Trung bắt buộc có lượng từ giữa số đếm và danh từ. Đặc biệt, số 2 đứng trước lượng từ phải dùng 两 (liǎng), không dùng 二 (èr).",
    vnTrap: {
      wrong: "二个人 / 三书",
      right: "两个人 / 三本书",
      reason:
        "Người Việt hay quên lượng từ ('ba sách' thay vì 'ba quyển sách') hoặc dùng nhầm 二 thay vì 两 trước lượng từ.",
    },
    examples: [
      {
        hanzi: "我要两杯珍珠奶茶。",
        pinyin: "Wǒ yào liǎng bēi zhēnzhū nǎichá.",
        vi: "Tôi lấy hai ly trà sữa trân châu.",
        highlight: "两杯",
      },
      {
        hanzi: "桌上有三本书。",
        pinyin: "Zhuō shàng yǒu sān běn shū.",
        vi: "Trên bàn có ba quyển sách.",
        highlight: "三本",
      },
    ],
    exercises: [
      {
        id: "g4-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Tôi có ba quyển sách'",
        tokens: ["三", "有", "书", "我", "本"],
        correctOrder: ["我", "有", "三", "本", "书"],
        answerPinyin: "Wǒ yǒu sān běn shū.",
        answerVi: "Tôi có ba quyển sách.",
        explanation: "Cấu trúc chuẩn: 我 (chủ ngữ) + 有 (có) + 三 (3) + 本 (quyển) + 书 (sách).",
      },
      {
        id: "g4-fill",
        type: "fill",
        prompt: "Chọn cụm từ đúng cho 'hai người bạn':",
        sentenceWithBlank: "我有___中国朋友。",
        options: ["两个", "二个", "两", "二"],
        correctOption: "两个",
        answerPinyin: "Wǒ yǒu liǎng gè Zhōngguó péngyou.",
        answerVi: "Tôi có hai người bạn Trung Quốc.",
        explanation: "Trước lượng từ 个 bắt buộc dùng 两 (liǎng), tạo thành 两个.",
      },
    ],
  },
  {
    id: "hsk2-time-place",
    hsk: 2,
    category: "Cấu trúc cơ bản",
    title: "Trật tự Thời gian & Địa điểm trước Động từ",
    pattern: "Chủ ngữ + Thời gian + 在 + Địa điểm + Động từ",
    summary:
      "Trong tiếng Trung, trạng ngữ chỉ Thời gian và Địa điểm (在 + nơi chốn) LUÔN đứng TRƯỚC động từ chính.",
    vnTrap: {
      wrong: "我学习在家昨天",
      right: "我昨天在家学习",
      reason:
        "Tiếng Việt nói 'Tôi học ở nhà hôm qua' (đặt địa điểm & thời gian sau động từ), nhưng tiếng Trung bắt buộc đưa cả hai lên trước động từ 学习!",
    },
    examples: [
      {
        hanzi: "我每天在图书馆看书。",
        pinyin: "Wǒ měitiān zài túshūguǎn kànshū.",
        vi: "Mỗi ngày tôi đều đọc sách ở thư viện.",
        highlight: "每天在图书馆",
      },
      {
        hanzi: "明天早上我们在地铁站见面。",
        pinyin: "Míngtiān zǎoshang wǒmen zài dìtiězhàn jiànmiàn.",
        vi: "Sáng mai chúng ta gặp nhau ở ga tàu điện ngầm.",
        highlight: "在地铁站",
      },
    ],
    exercises: [
      {
        id: "g5-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Tôi học tiếng Trung ở trường'",
        tokens: ["学习", "我", "学校", "在", "中文"],
        correctOrder: ["我", "在", "学校", "学习", "中文"],
        answerPinyin: "Wǒ zài xuéxiào xuéxí Zhōngwén.",
        answerVi: "Tôi học tiếng Trung ở trường.",
        explanation: "Đưa cụm địa điểm 在学校 lên ngay trước động từ 学习.",
      },
      {
        id: "g5-fill",
        type: "fill",
        prompt: "Chọn giới từ chỉ địa điểm thực hiện hành động:",
        sentenceWithBlank: "他___北京工作。",
        options: ["在", "是", "把", "比"],
        correctOption: "在",
        answerPinyin: "Tā zài Běijīng gōngzuò.",
        answerVi: "Anh ấy làm việc ở Bắc Kinh.",
        explanation: "Dùng 在 + địa điểm (在北京) đặt trước động từ 工作.",
      },
    ],
  },
  {
    id: "hsk2-le-aspect",
    hsk: 2,
    category: "Trợ từ",
    title: "Trợ từ hoàn thành & biến đổi trạng thái 了 (le)",
    pattern: "Động từ + 了 + Số lượng + Tân ngữ · Câu + 了",
    summary:
      "了 đứng ngay sau động từ diễn tả hành động đã hoàn thành; 了 đứng cuối câu diễn tả tình huống mới thay đổi ('rồi').",
    vnTrap: {
      wrong: "我昨天没买了书",
      right: "我昨天没买书",
      reason:
        "Khi phủ định hành động quá khứ bằng 没 (méi), PHẢI bỏ chữ 了 đi! Tuyệt đối không dùng 没 và 了 cùng lúc cho động từ.",
    },
    examples: [
      {
        hanzi: "我买了一本中文书。",
        pinyin: "Wǒ mǎi le yì běn Zhōngwén shū.",
        vi: "Tôi đã mua một quyển sách tiếng Trung.",
        highlight: "买了",
      },
      {
        hanzi: "下雨了，我们回家吧。",
        pinyin: "Xiàyǔ le, wǒmen huíjiā ba.",
        vi: "Trời mưa rồi, chúng ta về nhà thôi.",
        highlight: "了",
      },
    ],
    exercises: [
      {
        id: "g6-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Tôi đã mua hai ly trà sữa'",
        tokens: ["两杯", "了", "奶茶", "我", "买"],
        correctOrder: ["我", "买", "了", "两杯", "奶茶"],
        answerPinyin: "Wǒ mǎi le liǎng bēi nǎichá.",
        answerVi: "Tôi đã mua hai ly trà sữa.",
        explanation: "Đặt 了 ngay sau động từ 买 để nhấn mạnh hành động mua đã hoàn tất.",
      },
      {
        id: "g6-fill",
        type: "fill",
        prompt: "Điền trợ từ báo sự thay đổi thời tiết ('Trời lạnh rồi'):",
        sentenceWithBlank: "天气冷___。",
        options: ["了", "吗", "把", "的"],
        correctOption: "了",
        answerPinyin: "Tiānqì lěng le.",
        answerVi: "Thời tiết lạnh rồi.",
        explanation: "了 cuối câu diễn tả sự thay đổi từ không lạnh sang lạnh.",
      },
    ],
  },
  {
    id: "hsk2-bi-compare",
    hsk: 2,
    category: "Câu so sánh & Đặc biệt",
    title: "Câu so sánh hơn với 比 (bǐ)",
    pattern: "A + 比 + B + Tính từ (+ 一点 / 得多)",
    summary:
      "So sánh A hơn B về một đặc điểm. Muốn nói 'hơn nhiều' thêm 得多 / 多了 phía sau tính từ; 'hơn chút' thêm 一点.",
    vnTrap: {
      wrong: "今天比昨天很热",
      right: "今天比昨天热 / 今天比昨天热得多",
      reason:
        "Trong câu chữ 比 KHÔNG được thêm 很 (rất) hay 非常 trước tính từ! Nếu muốn nhấn mạnh hơn nhiều, hãy đặt 得多 hoặc 多了 ở cuối câu.",
    },
    examples: [
      {
        hanzi: "今天比昨天热得多。",
        pinyin: "Jīntiān bǐ zuótiān rè de duō.",
        vi: "Hôm nay nóng hơn hôm qua nhiều.",
        highlight: "比...得多",
      },
      {
        hanzi: "这杯奶茶比那杯便宜一点。",
        pinyin: "Zhè bēi nǎichá bǐ nà bēi piányi yìdiǎn.",
        vi: "Ly trà sữa này rẻ hơn ly kia một chút.",
        highlight: "比...一点",
      },
    ],
    exercises: [
      {
        id: "g7-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Anh ấy cao hơn tôi'",
        tokens: ["高", "比", "我", "他"],
        correctOrder: ["他", "比", "我", "高"],
        answerPinyin: "Tā bǐ wǒ gāo.",
        answerVi: "Anh ấy cao hơn tôi.",
        explanation: "Công thức cố định: A (他) + 比 + B (我) + Tính từ (高).",
      },
      {
        id: "g7-fill",
        type: "fill",
        prompt: "Chọn câu so sánh ĐÚNG ngữ pháp ('Bắc Kinh lớn hơn Thượng Hải'):",
        sentenceWithBlank: "北京___上海大。",
        options: ["比", "和", "很", "是"],
        correctOption: "比",
        answerPinyin: "Běijīng bǐ Shànghǎi dà.",
        answerVi: "Bắc Kinh lớn hơn Thượng Hải.",
        explanation: "Dùng 比 nối hai đối tượng so sánh, sau đó đặt thẳng tính từ 大.",
      },
    ],
  },
  {
    id: "hsk3-ba-sentence",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Câu chữ 把 (bǎ) — Tác động lên tân ngữ",
    pattern: "Chủ ngữ + 把 + Tân ngữ + Động từ + Thành phần kết quả",
    summary:
      "Đưa tân ngữ lên trước động từ bằng 把 để nhấn mạnh việc xử lý khiến tân ngữ thay đổi vị trí hoặc trạng thái. Phía sau động từ bắt buộc có thành phần bổ sung (了, 完, 打开, 放在...).",
    vnTrap: {
      wrong: "我把作业写",
      right: "我把作业写完了",
      reason:
        "Động từ trong câu chữ 把 KHÔNG được đứng trơ trọi một mình! Luôn phải có kết quả đi kèm như 完了 (xong rồi), 打开 (mở ra), 放好 (cất gọn).",
    },
    examples: [
      {
        hanzi: "请把门打开。",
        pinyin: "Qǐng bǎ mén dǎkāi.",
        vi: "Xin hãy mở cửa ra.",
        highlight: "把门打开",
      },
      {
        hanzi: "我把作业写完了。",
        pinyin: "Wǒ bǎ zuòyè xiě wán le.",
        vi: "Tôi đã làm xong bài tập rồi.",
        highlight: "把作业写完了",
      },
    ],
    exercises: [
      {
        id: "g8-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Tôi đã đọc xong quyển sách này rồi'",
        tokens: ["看完了", "这本书", "把", "我"],
        correctOrder: ["我", "把", "这本书", "看完了"],
        answerPinyin: "Wǒ bǎ zhè běn shū kàn wán le.",
        answerVi: "Tôi đã đọc xong quyển sách này rồi.",
        explanation: "Trật tự câu chữ 把: 我 + 把 + tân ngữ (这本书) + động từ có kết quả (看完了).",
      },
      {
        id: "g8-fill",
        type: "fill",
        prompt: "Điền từ tạo câu mệnh lệnh 'Xin hãy dọn phòng thật sạch sẽ':",
        sentenceWithBlank: "请___房间打扫干净。",
        options: ["把", "比", "在", "被"],
        correctOption: "把",
        answerPinyin: "Qǐng bǎ fángjiān dǎsǎo gānjìng.",
        answerVi: "Xin hãy dọn dẹp phòng thật sạch sẽ.",
        explanation: "Dùng 把 để nhấn mạnh kết quả 干净 (sạch sẽ) tác động lên 房间 (căn phòng).",
      },
    ],
  },
  {
    id: "hsk3-result-complement",
    hsk: 3,
    category: "Lượng từ & Phó từ",
    title: "Bổ ngữ kết quả (V + 完 / 到 / 懂 / 见 / 好)",
    pattern: "Động từ + 完 (xong) / 懂 (hiểu) / 到 (tới/thấy) / 好 (ổn thỏa)",
    summary:
      "Gắn trực tiếp một động từ/tính từ ngắn ngay sau động từ chính để biểu thị kết quả đạt được. Phủ định quá khứ dùng 没 (méi), không dùng 不.",
    vnTrap: {
      wrong: "我不看完这本书",
      right: "我没看完这本书",
      reason:
        "Để nói 'chưa làm xong / nghe chưa hiểu' một việc đã diễn ra, phải phủ định bằng 没 (没看完, 没听懂), chứ không dùng 不.",
    },
    examples: [
      {
        hanzi: "我听懂你的意思了。",
        pinyin: "Wǒ tīngdǒng nǐ de yìsi le.",
        vi: "Tôi đã nghe hiểu ý của bạn rồi.",
        highlight: "听懂",
      },
      {
        hanzi: "我已经找到地铁站了。",
        pinyin: "Wǒ yǐjīng zhǎodào dìtiězhàn le.",
        vi: "Tôi đã tìm thấy ga tàu điện ngầm rồi.",
        highlight: "找到",
      },
    ],
    exercises: [
      {
        id: "g9-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Tôi đã xem xong bộ phim này rồi'",
        tokens: ["这部电影", "看完了", "我"],
        correctOrder: ["我", "看完了", "这部电影"],
        answerPinyin: "Wǒ kàn wán le zhè bù diànyǐng.",
        answerVi: "Tôi đã xem xong bộ phim này rồi.",
        explanation: "Bổ ngữ kết quả 完 gắn liền sau động từ 看 rồi mới tới tân ngữ 这部电影.",
      },
      {
        id: "g9-fill",
        type: "fill",
        prompt: "Chọn dạng phủ định đúng ('Lúc nãy tôi nghe chưa hiểu câu đó'):",
        sentenceWithBlank: "我刚才___那句话。",
        options: ["没听懂", "不听懂", "听没懂", "没懂听"],
        correctOption: "没听懂",
        answerPinyin: "Wǒ gāngcái méi tīngdǒng nà jù huà.",
        answerVi: "Lúc nãy tôi nghe chưa hiểu câu đó.",
        explanation: "Phủ định bổ ngữ kết quả trong quá khứ luôn đặt 没 trước cả cụm V + Kết quả (没听懂).",
      },
    ],
  },
  {
    id: "hsk3-connectives",
    hsk: 3,
    category: "Cấu trúc cơ bản",
    title: "Cặp liên từ 因为...所以... & 虽然...但是...",
    pattern: "因为 + Nguyên nhân, 所以 + Kết quả · 虽然 + A, 但是 + B",
    summary:
      "Khác với tiếng Anh, tiếng Trung RẤT ưa chuộng dùng trọn cặp 'Vì... nên...' (因为...所以...) và 'Tuy... nhưng...' (虽然...但是...) trong cùng một câu!",
    vnTrap: {
      wrong: "虽然中文很难，所以我想学",
      right: "虽然中文很难，但是我很想学",
      reason:
        "Đừng trộn lẫn cặp liên từ: 虽然 (tuy) phải đi với 但是 (nhưng) cho hai vế đối lập; 因为 (vì) đi với 所以 (nên) cho quan hệ nhân quả.",
    },
    examples: [
      {
        hanzi: "因为下雨，所以我没去。",
        pinyin: "Yīnwèi xiàyǔ, suǒyǐ wǒ méi qù.",
        vi: "Vì trời mưa nên tôi đã không đi.",
        highlight: "因为...所以",
      },
      {
        hanzi: "虽然中文很难，但是很有意思。",
        pinyin: "Suīrán Zhōngwén hěn nán, dànshì hěn yǒu yìsi.",
        vi: "Tuy tiếng Trung khá khó, nhưng rất thú vị.",
        highlight: "虽然...但是",
      },
    ],
    exercises: [
      {
        id: "g10-reorder",
        type: "reorder",
        prompt: "Ghép thành câu: 'Vì trời mưa nên tôi ở nhà đọc sách'",
        tokens: ["所以我", "因为", "在家看书", "下雨"],
        correctOrder: ["因为", "下雨", "所以我", "在家看书"],
        answerPinyin: "Yīnwèi xiàyǔ, suǒyǐ wǒ zài jiā kànshū.",
        answerVi: "Vì trời mưa nên tôi ở nhà đọc sách.",
        explanation: "Vế nguyên nhân 因为下雨 đứng trước, nối tiếp bằng vế kết quả 所以我在家看书.",
      },
      {
        id: "g10-fill",
        type: "fill",
        prompt: "Điền liên từ hoàn thành câu 'Tuy rất mệt nhưng tôi vẫn muốn luyện nói':",
        sentenceWithBlank: "虽然很累，___我还是想练习口语。",
        options: ["但是", "所以", "因为", "而且"],
        correctOption: "但是",
        answerPinyin: "Suīrán hěn lèi, dànshì wǒ háishi xiǎng liànxí kǒuyǔ.",
        answerVi: "Tuy rất mệt, nhưng tôi vẫn muốn luyện nói.",
        explanation: "Vế đầu có 虽然 (tuy) nên vế đối lập phía sau bắt buộc đi với 但是 (nhưng).",
      },
    ],
  },
];

const EXTRA_EXAMPLES_MAP = {
  ...GRAMMAR_EXAMPLES_A,
  ...GRAMMAR_EXAMPLES_B,
};

export const GRAMMAR_POINTS: GrammarPoint[] = [
  ...BASE_GRAMMAR_POINTS,
  ...EXTRA_GRAMMAR_POINTS,
  ...NEW_V8_GRAMMAR_POINTS,
  ...HSK4_GRAMMAR_POINTS,
  ...HSK2025_GRAMMAR_POINTS,
]
  .map((point) => {
    const extra = EXTRA_EXAMPLES_MAP[point.id];
    if (!extra || extra.length === 0) return point;
    const existingHanzi = new Set(point.examples.map((e) => e.hanzi));
    const merged = [
      ...point.examples,
      ...extra.filter((e) => !existingHanzi.has(e.hanzi)),
    ];
    return { ...point, examples: merged };
  })
  .sort((a, b) => a.hsk - b.hsk);

export const GRAMMAR_TOTAL_COUNT = GRAMMAR_POINTS.length;
export const CONFUSING_WORDS_COUNT = CONFUSING_WORDS.length;
