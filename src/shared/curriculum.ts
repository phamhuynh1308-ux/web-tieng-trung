import type {
  LessonUnit,
  PronunciationSentence,
  RoleplayScenario,
  TonePairDrill,
  VocabCard,
} from "./types";
import { enrichGenericMnemonics } from "./mnemonic";
import { applyHanVietOverrides } from "./hanVietEnrich";
import { applyCardFixes } from "./dataFixes";
import { HSK1_EXTRA_VOCAB } from "./hsk1Vocab";
import { HSK2_EXTRA_VOCAB } from "./hsk2Vocab";
import { HSK3_EXTRA_VOCAB } from "./hsk3Vocab";
import { HSK30_BAND1_VOCAB } from "./hsk30Band1";
import { HSK30_BAND2_VOCAB } from "./hsk30Band2";
import { HSK30_BAND3_VOCAB } from "./hsk30Band3";
import { HSK30_BAND4_VOCAB } from "./hsk30Band4";
import { HSK2025_ADDED_VOCAB, HSK2025_LEVEL, HSK2025_PINYIN } from "./hsk2025";
import { EXTRA_LESSON_UNITS } from "./lessonsExtra";

/**
 * Giáo trình tiếng Trung HSK 1–3 chuẩn hóa cho người Việt
 * (Bản khởi tạo do Qwen 3.5 9B đề xuất khung, đã hiệu đính toàn bộ thanh điệu, biến điệu, IPA & Hán-Việt)
 */
export const PRONUNCIATION_SENTENCES: PronunciationSentence[] = [
  {
    id: "sent-greeting",
    hsk: 1,
    topic: "Chào hỏi",
    hanzi: "你好，很高兴认识你",
    pinyin: "nǐ hǎo, hěn gāoxìng rènshi nǐ",
    vietnamese: "Xin chào, rất vui được làm quen với bạn",
    difficulty: "Dễ",
    focusTip:
      "Chú ý quy tắc biến điệu Thanh 3 + Thanh 3: 你好 (nǐ hǎo) đọc thành ní hǎo (thanh 2 + thanh 3).",
    syllables: [
      {
        hanzi: "你",
        pinyin: "nǐ",
        tone: 3,
        ipa: "/ni²¹⁴ → ni³⁵/",
        vnTip: "Gặp chữ 好 (thanh 3) ngay sau nên đổi lên thanh 2 (đọc như 'ní'), giọng kéo lên dứt khoát.",
        commonMistake: "Đọc rời từng chữ trầm xuống khiến câu nghe nặng và thiếu tự nhiên.",
        sandhiNote: "Biến điệu: 3 + 3 → 2 + 3 (nǐ hǎo → ní hǎo).",
      },
      {
        hanzi: "好",
        pinyin: "hǎo",
        tone: 3,
        ipa: "/xɑʊ²¹⁴/",
        vnTip: "Âm h đọc hơi khàn nhẹ trong cổ họng (giữa 'h' và 'kh' tiếng Việt), thanh 3 trầm sâu rồi hơi nhích lên.",
      },
      {
        hanzi: "很",
        pinyin: "hěn",
        tone: 3,
        ipa: "/xən²¹/",
        vnTip: "Đứng trước thanh 1 nên chỉ đọc nửa thanh 3 (hạ giọng trầm xuống là chuyển ngay sang 'gāo').",
        sandhiNote: "Nửa thanh 3 trước thanh 1, 2, 4.",
      },
      {
        hanzi: "高",
        pinyin: "gāo",
        tone: 1,
        ipa: "/kɑʊ⁵⁵/",
        vnTip: "Âm g đọc giống 'c' không bật hơi tiếng Việt; giữ thanh 1 thật cao và ngang bằng.",
      },
      {
        hanzi: "兴",
        pinyin: "xìng",
        tone: 4,
        ipa: "/ɕiŋ⁵¹/",
        vnTip: "Đầu lưỡi hạ sau răng dưới, mặt lưỡi nâng lên phát âm 'x' nhẹ, thanh 4 rơi nhanh từ cao xuống thấp.",
      },
      {
        hanzi: "认",
        pinyin: "rèn",
        tone: 4,
        ipa: "/ʐən⁵¹/",
        vnTip: "Cuộn đầu lưỡi lên vòm miệng (không rung lưỡi như 'r' miền Trung), rơi mạnh thanh 4.",
      },
      {
        hanzi: "识",
        pinyin: "shi",
        tone: 5,
        ipa: "/ʂɨ/",
        vnTip: "Thanh nhẹ: đọc rất ngắn, nhẹ và lướt nhanh sau âm 'rèn'.",
      },
      {
        hanzi: "你",
        pinyin: "nǐ",
        tone: 3,
        ipa: "/ni²¹⁴/",
        vnTip: "Ở cuối câu, hạ giọng trầm rõ thanh 3 rồi có thể nhích nhẹ lên cuối âm.",
      },
    ],
  },
  {
    id: "sent-milktea",
    hsk: 1,
    topic: "Ẩm thực",
    hanzi: "请问，一杯珍珠奶茶多少钱？",
    pinyin: "qǐngwèn, yì bēi zhēnzhū nǎichá duōshao qián?",
    vietnamese: "Xin hỏi, một ly trà sữa trân châu bao nhiêu tiền?",
    difficulty: "Trung bình",
    focusTip:
      "Luyện bật hơi mạnh ở q (qǐng, qián), ch (chá) và uốn lưỡi ở zh (zhēnzhū).",
    syllables: [
      {
        hanzi: "请",
        pinyin: "qǐng",
        tone: 3,
        ipa: "/tɕʰiŋ²¹/",
        vnTip: "Âm q giống 'ch' nhưng BẬT HƠI mạnh qua khe răng, môi hơi dẹt; đọc nửa thanh 3 trầm xuống.",
        commonMistake: "Người Việt hay đọc 'q' thiếu hơi thành 'chỉnh' hoặc nhầm sang 'c'.",
      },
      {
        hanzi: "问",
        pinyin: "wèn",
        tone: 4,
        ipa: "/wən⁵¹/",
        vnTip: "Tròn môi nhẹ phát âm 'uân', thả dứt khoát thanh 4 như ra lệnh.",
      },
      {
        hanzi: "一",
        pinyin: "yì",
        tone: 4,
        ipa: "/i⁵¹/",
        vnTip: "Biến điệu của 一: đứng trước thanh 1 (bēi) đổi từ yī thành thanh 4 (yì).",
        sandhiNote: "一 + thanh 1/2/3 → yì (thanh 4).",
      },
      {
        hanzi: "杯",
        pinyin: "bēi",
        tone: 1,
        ipa: "/peɪ⁵⁵/",
        vnTip: "Âm b không bật hơi (giống 'p' nhẹ của tiếng Việt, môi mím mở nhanh), giữ thanh 1 cao ngang.",
      },
      {
        hanzi: "珍",
        pinyin: "zhēn",
        tone: 1,
        ipa: "/ʈʂən⁵⁵/",
        vnTip: "Cuộn đầu lưỡi chạm ngạc cứng (gần như 'tr' nhưng không bật hơi), giữ phẳng cao thanh 1.",
      },
      {
        hanzi: "珠",
        pinyin: "zhū",
        tone: 1,
        ipa: "/ʈʂu⁵⁵/",
        vnTip: "Tiếp tục giữ đầu lưỡi cuộn và chu môi tròn âm 'u', thanh 1 ngang cao bằng 'zhēn'.",
      },
      {
        hanzi: "奶",
        pinyin: "nǎi",
        tone: 3,
        ipa: "/naɪ²¹/",
        vnTip: "Hạ giọng trầm rõ ràng (nửa thanh 3) để làm nền bật lên cho thanh 2 phía sau.",
      },
      {
        hanzi: "茶",
        pinyin: "chá",
        tone: 2,
        ipa: "/ʈʂʰɑ³⁵/",
        vnTip: "Âm ch uốn lưỡi VÀ BẬT HƠI mạnh, kéo cao độ thanh 2 đi lên dứt khoát.",
      },
      {
        hanzi: "多",
        pinyin: "duō",
        tone: 1,
        ipa: "/twɔ⁵⁵/",
        vnTip: "Âm d đọc như 't' không bật hơi tiếng Việt ('tua'), giữ thanh 1 cao đều.",
      },
      {
        hanzi: "少",
        pinyin: "shao",
        tone: 5,
        ipa: "/ʂɑʊ/",
        vnTip: "Trong 多少, chữ 少 đọc thanh nhẹ (ngắn, lướt nhẹ, không nhấn mạnh).",
      },
      {
        hanzi: "钱",
        pinyin: "qián",
        tone: 2,
        ipa: "/tɕʰjɛn³⁵/",
        vnTip: "Bật hơi mạnh ở 'q', vần '-ian' đọc gần 'i-en', kéo lên cao thanh 2.",
      },
    ],
  },
  {
    id: "sent-travel",
    hsk: 2,
    topic: "Du lịch",
    hanzi: "我想去北京旅游",
    pinyin: "wǒ xiǎng qù Běijīng lǚyóu",
    vietnamese: "Tôi muốn đi du lịch Bắc Kinh",
    difficulty: "Trung bình",
    focusTip:
      "Luyện nguyên âm tròn môi ü trong 去 (qù) và 旅 (lǚ) + biến điệu thanh 3 ở 我想 (wó xiǎng).",
    syllables: [
      {
        hanzi: "我",
        pinyin: "wǒ",
        tone: 3,
        ipa: "/wɔ³⁵/",
        vnTip: "Gặp 想 (thanh 3) phía sau nên đổi thành thanh 2 (wó), kéo cao độ đi lên.",
        sandhiNote: "Biến điệu: 我想 (wǒ xiǎng → wó xiǎng).",
      },
      {
        hanzi: "想",
        pinyin: "xiǎng",
        tone: 3,
        ipa: "/ɕjɑŋ²¹/",
        vnTip: "Đọc nửa thanh 3 trầm xuống trước khi chuyển nhanh sang thanh 4 'qù'.",
      },
      {
        hanzi: "去",
        pinyin: "qù",
        tone: 4,
        ipa: "/tɕʰy⁵¹/",
        vnTip: "Chữ u sau q thực chất là âm ü: chu môi thật tròn như huýt sáo rồi phát âm 'i', bật hơi mạnh và thả nhanh thanh 4.",
        commonMistake: "Người Việt hay đọc thành 'cù' hoặc 'chuy' thay vì tròn môi 'ü'.",
      },
      {
        hanzi: "北",
        pinyin: "Běi",
        tone: 3,
        ipa: "/peɪ²¹/",
        vnTip: "Âm b đọc gần 'p' không bật hơi, hạ trầm nửa thanh 3.",
      },
      {
        hanzi: "京",
        pinyin: "jīng",
        tone: 1,
        ipa: "/tɕiŋ⁵⁵/",
        vnTip: "Âm j không bật hơi (mềm hơn 'ch'), giữ thanh 1 cao và ngân đều.",
      },
      {
        hanzi: "旅",
        pinyin: "lǚ",
        tone: 3,
        ipa: "/ly²¹/",
        vnTip: "Giữ môi thật tròn cho âm ü (lưỡi đặt vị trí âm 'i'), hạ trầm thanh 3.",
      },
      {
        hanzi: "游",
        pinyin: "yóu",
        tone: 2,
        ipa: "/joʊ³⁵/",
        vnTip: "Kéo giọng thanh 2 mượt mà đi lên từ giữa lên cao.",
      },
    ],
  },
  {
    id: "sent-bargain",
    hsk: 2,
    topic: "Mua sắm",
    hanzi: "这个太贵了，可以便宜一点吗？",
    pinyin: "zhège tài guì le, kěyǐ piányi yìdiǎn ma?",
    vietnamese: "Cái này đắt quá, có thể bớt một chút được không?",
    difficulty: "Trung bình",
    focusTip:
      "Luyện chuỗi thanh 4 dứt khoát (zhè, tài, guì) và bật hơi mạnh ở k (kě), p (pián).",
    syllables: [
      {
        hanzi: "这",
        pinyin: "zhè",
        tone: 4,
        ipa: "/ʈʂɤ⁵¹/",
        vnTip: "Cuộn lưỡi âm zh, thả mạnh thanh 4 dứt khoát.",
      },
      {
        hanzi: "个",
        pinyin: "ge",
        tone: 5,
        ipa: "/kɤ/",
        vnTip: "Thanh nhẹ: đọc rất ngắn và nhẹ 'cơ'.",
      },
      {
        hanzi: "太",
        pinyin: "tài",
        tone: 4,
        ipa: "/tʰaɪ⁵¹/",
        vnTip: "Âm t BẬT HƠI mạnh (như 'th' nhưng đầu lưỡi chạm lợi bật hơi rõ), rơi mạnh thanh 4.",
      },
      {
        hanzi: "贵",
        pinyin: "guì",
        tone: 4,
        ipa: "/kweɪ⁵¹/",
        vnTip: "Đọc gọn 'cuây', thả mạnh thanh 4.",
      },
      {
        hanzi: "了",
        pinyin: "le",
        tone: 5,
        ipa: "/lɤ/",
        vnTip: "Thanh nhẹ cuối vế câu, thả lỏng cổ họng.",
      },
      {
        hanzi: "可",
        pinyin: "kě",
        tone: 3,
        ipa: "/kʰɤ³⁵/",
        vnTip: "Âm k bật hơi từ cuống họng; gặp 以 (thanh 3) nên biến điệu lên thanh 2 (ké).",
        sandhiNote: "可以 (kěyǐ → kéyǐ).",
      },
      {
        hanzi: "以",
        pinyin: "yǐ",
        tone: 3,
        ipa: "/i²¹/",
        vnTip: "Đọc nửa thanh 3 trầm xuống trước khi sang 'pián'.",
      },
      {
        hanzi: "便",
        pinyin: "pián",
        tone: 2,
        ipa: "/pʰjɛn³⁵/",
        vnTip: "Âm p BẬT HƠI mạnh từ hai môi (để tờ giấy trước miệng sẽ rung), kéo lên thanh 2.",
      },
      {
        hanzi: "宜",
        pinyin: "yi",
        tone: 5,
        ipa: "/i/",
        vnTip: "Thanh nhẹ lướt nhanh sau 'pián'.",
      },
      {
        hanzi: "一",
        pinyin: "yì",
        tone: 4,
        ipa: "/i⁵¹/",
        vnTip: "Trước 点 (thanh 3), 一 đổi sang thanh 4 (yì).",
        sandhiNote: "一点 (yīdiǎn → yìdiǎn).",
      },
      {
        hanzi: "点",
        pinyin: "diǎn",
        tone: 3,
        ipa: "/tjɛn²¹⁴/",
        vnTip: "Âm d không bật hơi, hạ giọng trầm sâu thanh 3.",
      },
      {
        hanzi: "吗",
        pinyin: "ma",
        tone: 5,
        ipa: "/mɑ/",
        vnTip: "Trợ từ nghi vấn thanh nhẹ, kết câu tự nhiên, không kéo cao kiểu câu hỏi tiếng Anh.",
      },
    ],
  },
  {
    id: "sent-slowdown",
    hsk: 2,
    topic: "Giao tiếp",
    hanzi: "对不起，我听不太懂，请说慢一点",
    pinyin: "duìbuqǐ, wǒ tīng bú tài dǒng, qǐng shuō màn yìdiǎn",
    vietnamese: "Xin lỗi, tôi nghe không hiểu lắm, xin hãy nói chậm một chút",
    difficulty: "Khó",
    focusTip:
      "Chú ý biến điệu chữ 不 (bù): trước thanh 4 太 (tài) đổi thành thanh 2 (bú tài).",
    syllables: [
      {
        hanzi: "对",
        pinyin: "duì",
        tone: 4,
        ipa: "/tweɪ⁵¹/",
        vnTip: "Đọc gọn 'tuây', thả dứt khoát thanh 4.",
      },
      {
        hanzi: "不",
        pinyin: "bu",
        tone: 5,
        ipa: "/pu/",
        vnTip: "Trong 对不起, chữ 不 đọc thanh nhẹ, rất lướt.",
      },
      {
        hanzi: "起",
        pinyin: "qǐ",
        tone: 3,
        ipa: "/tɕʰi²¹⁴/",
        vnTip: "Bật hơi rõ âm q, trầm sâu thanh 3.",
      },
      {
        hanzi: "我",
        pinyin: "wǒ",
        tone: 3,
        ipa: "/wɔ²¹/",
        vnTip: "Nửa thanh 3 ngắn trước thanh 1 'tīng'.",
      },
      {
        hanzi: "听",
        pinyin: "tīng",
        tone: 1,
        ipa: "/tʰiŋ⁵⁵/",
        vnTip: "Âm t bật hơi rõ, giữ cao độ phẳng ngang thanh 1.",
      },
      {
        hanzi: "不",
        pinyin: "bú",
        tone: 2,
        ipa: "/pu³⁵/",
        vnTip: "Gặp 太 (thanh 4) phía sau nên 不 bắt buộc đổi sang thanh 2 (bú) đi lên!",
        sandhiNote: "Biến điệu: 不 + thanh 4 → bú.",
      },
      {
        hanzi: "太",
        pinyin: "tài",
        tone: 4,
        ipa: "/tʰaɪ⁵¹/",
        vnTip: "Bật hơi âm t, rơi nhanh thanh 4.",
      },
      {
        hanzi: "懂",
        pinyin: "dǒng",
        tone: 3,
        ipa: "/tʊŋ²¹⁴/",
        vnTip: "Âm d đọc như 't' không bật hơi, hạ trầm thanh 3.",
      },
      {
        hanzi: "请",
        pinyin: "qǐng",
        tone: 3,
        ipa: "/tɕʰiŋ²¹/",
        vnTip: "Bật hơi âm q, nửa thanh 3 trầm.",
      },
      {
        hanzi: "说",
        pinyin: "shuō",
        tone: 1,
        ipa: "/ʂwɔ⁵⁵/",
        vnTip: "Uốn lưỡi phát âm 'sh' tròn môi ('sua'), giữ cao đều thanh 1.",
      },
      {
        hanzi: "慢",
        pinyin: "màn",
        tone: 4,
        ipa: "/mɑn⁵¹/",
        vnTip: "Rơi dứt khoát thanh 4.",
      },
      {
        hanzi: "一",
        pinyin: "yì",
        tone: 4,
        ipa: "/i⁵¹/",
        vnTip: "Biến điệu sang thanh 4 trước 'diǎn'.",
      },
      {
        hanzi: "点",
        pinyin: "diǎn",
        tone: 3,
        ipa: "/tjɛn²¹⁴/",
        vnTip: "Trầm xuống rõ thanh 3 ở cuối câu.",
      },
    ],
  },
  {
    id: "sent-subway",
    hsk: 2,
    topic: "Hẹn gặp",
    hanzi: "明天早上八点我们在地铁站见面",
    pinyin: "míngtiān zǎoshang bā diǎn wǒmen zài dìtiězhàn jiànmiàn",
    vietnamese: "8 giờ sáng mai chúng ta gặp nhau ở ga tàu điện ngầm",
    difficulty: "Khó",
    focusTip:
      "Luyện nhịp điệu câu dài và sự chuyển tiếp liên tục giữa các thanh 4 (zài, dì, zhàn, jiàn, miàn).",
    syllables: [
      { hanzi: "明", pinyin: "míng", tone: 2, ipa: "/miŋ³⁵/", vnTip: "Kéo thanh 2 đi lên dứt khoát." },
      { hanzi: "天", pinyin: "tiān", tone: 1, ipa: "/tʰjɛn⁵⁵/", vnTip: "Bật hơi âm t, giữ thanh 1 cao ngang." },
      { hanzi: "早", pinyin: "zǎo", tone: 3, ipa: "/tsɑʊ²¹/", vnTip: "Âm z đầu lưỡi chạm mặt sau răng trên, không bật hơi; hạ trầm thanh 3." },
      { hanzi: "上", pinyin: "shang", tone: 5, ipa: "/ʂɑŋ/", vnTip: "Thanh nhẹ trong 早上." },
      { hanzi: "八", pinyin: "bā", tone: 1, ipa: "/pɑ⁵⁵/", vnTip: "Âm b không bật hơi, thanh 1 cao phẳng." },
      { hanzi: "点", pinyin: "diǎn", tone: 3, ipa: "/tjɛn²¹/", vnTip: "Nửa thanh 3 trầm ngắn." },
      { hanzi: "我", pinyin: "wǒ", tone: 3, ipa: "/wɔ²¹/", vnTip: "Nửa thanh 3 trước thanh nhẹ 'men'." },
      { hanzi: "们", pinyin: "men", tone: 5, ipa: "/mən/", vnTip: "Thanh nhẹ ngắn gọn." },
      { hanzi: "在", pinyin: "zài", tone: 4, ipa: "/tsaɪ⁵¹/", vnTip: "Đầu lưỡi phẳng sau răng trên, thả mạnh thanh 4." },
      { hanzi: "地", pinyin: "dì", tone: 4, ipa: "/ti⁵¹/", vnTip: "Âm d không bật hơi, rơi nhanh thanh 4." },
      { hanzi: "铁", pinyin: "tiě", tone: 3, ipa: "/tʰjɛ²¹/", vnTip: "Âm t bật hơi mạnh, hạ trầm thanh 3 tạo điểm nghỉ trước 'zhàn'." },
      { hanzi: "站", pinyin: "zhàn", tone: 4, ipa: "/ʈʂɑn⁵¹/", vnTip: "Uốn lưỡi zh, rơi mạnh thanh 4." },
      { hanzi: "见", pinyin: "jiàn", tone: 4, ipa: "/tɕjɛn⁵¹/", vnTip: "Mềm lưỡi âm j, thanh 4 rõ nét." },
      { hanzi: "面", pinyin: "miàn", tone: 4, ipa: "/mjɛn⁵¹/", vnTip: "Kết câu dứt khoát thanh 4." },
    ],
  },
  {
    id: "sent-study",
    hsk: 3,
    topic: "Học tập",
    hanzi: "你学中文多长时间了？",
    pinyin: "nǐ xué Zhōngwén duō cháng shíjiān le?",
    vietnamese: "Bạn học tiếng Trung bao lâu rồi?",
    difficulty: "Trung bình",
    focusTip:
      "Phân biệt chuẩn cụm âm uốn lưỡi zh (Zhōng), ch (cháng — bật hơi), sh (shí).",
    syllables: [
      { hanzi: "你", pinyin: "nǐ", tone: 3, ipa: "/ni²¹/", vnTip: "Nửa thanh 3 trước thanh 2." },
      { hanzi: "学", pinyin: "xué", tone: 2, ipa: "/ɕyɛ³⁵/", vnTip: "Âm x mềm + tròn môi ü-e, kéo lên thanh 2." },
      { hanzi: "中", pinyin: "Zhōng", tone: 1, ipa: "/ʈʂʊŋ⁵⁵/", vnTip: "Cuộn lưỡi zh không bật hơi, vần ong hơi tròn môi ('ung'), giữ cao phẳng." },
      { hanzi: "文", pinyin: "wén", tone: 2, ipa: "/wən³⁵/", vnTip: "Tròn môi nhẹ 'uân', kéo lên thanh 2." },
      { hanzi: "多", pinyin: "duō", tone: 1, ipa: "/twɔ⁵⁵/", vnTip: "Giữ cao ngang thanh 1." },
      { hanzi: "长", pinyin: "cháng", tone: 2, ipa: "/ʈʂʰɑŋ³⁵/", vnTip: "Uốn lưỡi VÀ bật hơi mạnh âm ch, kéo lên thanh 2." },
      { hanzi: "时", pinyin: "shí", tone: 2, ipa: "/ʂɨ³⁵/", vnTip: "Uốn lưỡi âm sh (không tròn môi), kéo lên thanh 2." },
      { hanzi: "间", pinyin: "jiān", tone: 1, ipa: "/tɕjɛn⁵⁵/", vnTip: "Âm j mềm, giữ phẳng thanh 1." },
      { hanzi: "了", pinyin: "le", tone: 5, ipa: "/lɤ/", vnTip: "Thanh nhẹ cuối câu." },
    ],
  },
  {
    id: "sent-wish",
    hsk: 3,
    topic: "Chúc mừng",
    hanzi: "祝你工作顺利，身体健康！",
    pinyin: "zhù nǐ gōngzuò shùnlì, shēntǐ jiànkāng!",
    vietnamese: "Chúc bạn công việc thuận lợi, sức khỏe dồi dào!",
    difficulty: "Khó",
    focusTip:
      "Luyện ngắt nhịp 4 chữ thành ngữ chúc tụng rất phổ biến trong giao tiếp & công sở Trung Quốc.",
    syllables: [
      { hanzi: "祝", pinyin: "zhù", tone: 4, ipa: "/ʈʂu⁵¹/", vnTip: "Cuộn lưỡi tròn môi zh, rơi mạnh thanh 4." },
      { hanzi: "你", pinyin: "nǐ", tone: 3, ipa: "/ni²¹/", vnTip: "Nửa thanh 3 gọn nhẹ." },
      { hanzi: "工", pinyin: "gōng", tone: 1, ipa: "/kʊŋ⁵⁵/", vnTip: "Âm g như 'c' không bật hơi, giữ thanh 1 cao phẳng." },
      { hanzi: "作", pinyin: "zuò", tone: 4, ipa: "/tswɔ⁵¹/", vnTip: "Đầu lưỡi thẳng sau răng trên, thả dứt khoát thanh 4." },
      { hanzi: "顺", pinyin: "shùn", tone: 4, ipa: "/ʂwən⁵¹/", vnTip: "Uốn lưỡi sh tròn môi, rơi nhanh thanh 4." },
      { hanzi: "利", pinyin: "lì", tone: 4, ipa: "/li⁵¹/", vnTip: "Thanh 4 sắc gọn." },
      { hanzi: "身", pinyin: "shēn", tone: 1, ipa: "/ʂən⁵⁵/", vnTip: "Uốn lưỡi sh, thanh 1 cao ngang." },
      { hanzi: "体", pinyin: "tǐ", tone: 3, ipa: "/tʰi²¹/", vnTip: "Âm t bật hơi rõ, hạ trầm thanh 3." },
      { hanzi: "健", pinyin: "jiàn", tone: 4, ipa: "/tɕjɛn⁵¹/", vnTip: "Âm j không bật hơi, rơi mạnh thanh 4." },
      { hanzi: "康", pinyin: "kāng", tone: 1, ipa: "/kʰɑŋ⁵⁵/", vnTip: "Âm k bật hơi mạnh từ cuống họng, giữ thanh 1 sáng và cao." },
    ],
  },
];

function dedupeVocabByLevel(cards: VocabCard[]): VocabCard[] {
  const seen = new Set<string>();
  const out: VocabCard[] = [];
  for (const card of cards) {
    const key = `${card.hsk}:${card.hanzi}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(card);
  }
  return out;
}

const RAW_VOCAB_CARDS: VocabCard[] = [
  {
    id: "v-hao",
    hsk: 1,
    topic: "Chào hỏi",
    hanzi: "好",
    pinyin: "hǎo",
    tones: [3],
    hanViet: "HẢO",
    vietnamese: "Tốt, khỏe, hay",
    radical: "女 + 子",
    radicalMeaning: "Bộ Nữ (phụ nữ) + Bộ Tử (con cái)",
    strokeCount: 6,
    mnemonic: "Người mẹ (女) ôm đứa con (子) — hình ảnh gia đình trọn vẹn là điều TỐT ĐẸP.",
    exampleHanzi: "你好吗？",
    examplePinyin: "nǐ hǎo ma?",
    exampleVi: "Bạn có khỏe không?",
  },
  {
    id: "v-ai",
    hsk: 1,
    topic: "Tình cảm",
    hanzi: "爱",
    pinyin: "ài",
    tones: [4],
    hanViet: "ÁI",
    vietnamese: "Yêu, thích",
    radical: "爫 + 冖 + 友",
    radicalMeaning: "Bộ Trảo (bàn tay) + Mịch (mái che) + Hữu (bạn bè)",
    strokeCount: 10,
    mnemonic: "Bàn tay (爫) che chở (冖) cho người bạn (友) bên dưới — đó chính là tình YÊU.",
    exampleHanzi: "我很爱学中文。",
    examplePinyin: "wǒ hěn ài xué Zhōngwén.",
    exampleVi: "Tôi rất thích học tiếng Trung.",
  },
  {
    id: "v-xue",
    hsk: 1,
    topic: "Học tập",
    hanzi: "学",
    pinyin: "xué",
    tones: [2],
    hanViet: "HỌC",
    vietnamese: "Học tập",
    radical: "小 + 冖 + 子",
    radicalMeaning: "Ba nét trên + Bộ Mịch (mái trường) + Bộ Tử (đứa trẻ)",
    strokeCount: 8,
    mnemonic: "Đứa trẻ (子) ngồi dưới mái trường (冖) tiếp thu từng hạt kiến thức nhỏ ở trên.",
    exampleHanzi: "我们一起学习吧。",
    examplePinyin: "wǒmen yìqǐ xuéxí ba.",
    exampleVi: "Chúng ta cùng nhau học tập nhé.",
  },
  {
    id: "v-cha",
    hsk: 1,
    topic: "Ẩm thực",
    hanzi: "茶",
    pinyin: "chá",
    tones: [2],
    hanViet: "TRÀ",
    vietnamese: "Trà",
    radical: "艹 + 人 + 木",
    radicalMeaning: "Bộ Thảo (cây cỏ) + Bộ Nhân (người) + Bộ Mộc (cây gỗ)",
    strokeCount: 9,
    mnemonic: "Con người (人) đứng giữa cỏ (艹) và cây (木) hái lá về pha TRÀ.",
    exampleHanzi: "我想喝一杯珍珠奶茶。",
    examplePinyin: "wǒ xiǎng hē yì bēi zhēnzhū nǎichá.",
    exampleVi: "Tôi muốn uống một ly trà sữa trân châu.",
  },
  {
    id: "v-chi",
    hsk: 1,
    topic: "Ẩm thực",
    hanzi: "吃",
    pinyin: "chī",
    tones: [1],
    hanViet: "NGẬT",
    vietnamese: "Ăn",
    radical: "口 + 乞",
    radicalMeaning: "Bộ Khẩu (miệng) + Chữ Khất (xin ăn)",
    strokeCount: 6,
    mnemonic: "Cái miệng (口) cần thức ăn (乞) để duy trì năng lượng.",
    exampleHanzi: "你吃饭了吗？",
    examplePinyin: "nǐ chīfàn le ma?",
    exampleVi: "Bạn đã ăn cơm chưa?",
  },
  {
    id: "v-shu",
    hsk: 1,
    topic: "Học tập",
    hanzi: "书",
    pinyin: "shū",
    tones: [1],
    hanViet: "THƯ",
    vietnamese: "Sách",
    radical: "乛 + 丨 + 丶",
    radicalMeaning: "Tượng hình kệ sách xếp tầng & giọt mực",
    strokeCount: 4,
    mnemonic: "Hai tầng sách xếp chồng lên nhau, một trục dọc giữ thẳng và dấu chấm trên đỉnh như cuốn sổ ghi chú.",
    exampleHanzi: "这本书很有意思。",
    examplePinyin: "zhè běn shū hěn yǒu yìsi.",
    exampleVi: "Cuốn sách này rất thú vị.",
  },
  {
    id: "v-qian",
    hsk: 1,
    topic: "Mua sắm",
    hanzi: "钱",
    pinyin: "qián",
    tones: [2],
    hanViet: "TIỀN",
    vietnamese: "Tiền bạc",
    radical: "钅 + 戋",
    radicalMeaning: "Bộ Kim (kim loại) + Chữ Tiên (hai thanh giáo)",
    strokeCount: 10,
    mnemonic: "Kim loại quý (钅) phải có hai ngọn giáo (戋) canh giữ — chính là TIỀN.",
    exampleHanzi: "这杯奶茶多少钱？",
    examplePinyin: "zhè bēi nǎichá duōshao qián?",
    exampleVi: "Ly trà sữa này bao nhiêu tiền?",
  },
  {
    id: "v-peng",
    hsk: 1,
    topic: "Bạn bè",
    hanzi: "朋",
    pinyin: "péng",
    tones: [2],
    hanViet: "BẰNG",
    vietnamese: "Bạn (trong bạn bè)",
    radical: "月 + 月",
    radicalMeaning: "Hai chữ Nguyệt (trăng) hoặc hai chuỗi ngọc song song",
    strokeCount: 8,
    mnemonic: "Hai vầng trăng (月月) luôn kề vai sát cánh bên nhau — biểu tượng của BẠN thân.",
    exampleHanzi: "他是我的好朋友。",
    examplePinyin: "tā shì wǒ de hǎo péngyou.",
    exampleVi: "Anh ấy là bạn thân của tôi.",
  },
  {
    id: "v-ting",
    hsk: 1,
    topic: "Giao tiếp",
    hanzi: "听",
    pinyin: "tīng",
    tones: [1],
    hanViet: "THÍNH",
    vietnamese: "Nghe",
    radical: "口 + 斤",
    radicalMeaning: "Bộ Khẩu (miệng) + Bộ Cân (cái rìu/cân đo)",
    strokeCount: 7,
    mnemonic: "Lắng NGHE lời nói phát ra từ miệng (口) rồi cân nhắc (斤) kỹ lưỡng.",
    exampleHanzi: "我听不太懂。",
    examplePinyin: "wǒ tīng bú tài dǒng.",
    exampleVi: "Tôi nghe không hiểu lắm.",
  },
  {
    id: "v-shuo",
    hsk: 1,
    topic: "Giao tiếp",
    hanzi: "说",
    pinyin: "shuō",
    tones: [1],
    hanViet: "THUYẾT",
    vietnamese: "Nói",
    radical: "讠 + 兑",
    radicalMeaning: "Bộ Ngôn (lời nói) + Chữ Đoài (vui vẻ/trao đổi)",
    strokeCount: 9,
    mnemonic: "Dùng lời nói (讠) để trao đổi vui vẻ với người khác (兑) là NÓI chuyện.",
    exampleHanzi: "请说慢一点。",
    examplePinyin: "qǐng shuō màn yìdiǎn.",
    exampleVi: "Xin hãy nói chậm một chút.",
  },
  {
    id: "v-mai3",
    hsk: 1,
    topic: "Mua sắm",
    hanzi: "买",
    pinyin: "mǎi",
    tones: [3],
    hanViet: "MÃI",
    vietnamese: "Mua",
    radical: "乛 + 头",
    radicalMeaning: "Nét móc trên + Chữ Đầu (đầu)",
    strokeCount: 6,
    mnemonic: "Mang cái giỏ (乛) trên đầu (头) ra chợ để MUA đồ.",
    exampleHanzi: "我想买一件衣服。",
    examplePinyin: "wǒ xiǎng mǎi yí jiàn yīfu.",
    exampleVi: "Tôi muốn mua một chiếc áo.",
  },
  {
    id: "v-mai4",
    hsk: 2,
    topic: "Mua sắm",
    hanzi: "卖",
    pinyin: "mài",
    tones: [4],
    hanViet: "MẠI",
    vietnamese: "Bán",
    radical: "十 + 买",
    radicalMeaning: "Chữ Thập (số 10) + Chữ Mãi (mua)",
    strokeCount: 8,
    mnemonic: "MUA (买) về hẳn mười (十) món dư thừa thì đem đi BÁN (卖)!",
    exampleHanzi: "这家店卖很多水果。",
    examplePinyin: "zhè jiā diàn mài hěn duō shuǐguǒ.",
    exampleVi: "Cửa hàng này bán rất nhiều trái cây.",
  },
  {
    id: "v-qu",
    hsk: 1,
    topic: "Di chuyển",
    hanzi: "去",
    pinyin: "qù",
    tones: [4],
    hanViet: "KHỨ",
    vietnamese: "Đi (tới nơi nào đó)",
    radical: "土 + 厶",
    radicalMeaning: "Bộ Thổ (đất) + Bộ Tư (bước chân rời đi)",
    strokeCount: 5,
    mnemonic: "Bước chân rời khỏi mảnh đất (土) của riêng mình (厶) để ĐI nơi xa.",
    exampleHanzi: "我明天去北京。",
    examplePinyin: "wǒ míngtiān qù Běijīng.",
    exampleVi: "Ngày mai tôi đi Bắc Kinh.",
  },
  {
    id: "v-lai",
    hsk: 1,
    topic: "Di chuyển",
    hanzi: "来",
    pinyin: "lái",
    tones: [2],
    hanViet: "LAI",
    vietnamese: "Đến, tới",
    radical: "一 + 米",
    radicalMeaning: "Biến thể tượng hình bông lúa mì chín",
    strokeCount: 7,
    mnemonic: "Bông lúa mì nặng trĩu mang mùa màng ĐẾN với mọi nhà.",
    exampleHanzi: "欢迎你来越南！",
    examplePinyin: "huānyíng nǐ lái Yuènán!",
    exampleVi: "Chào mừng bạn đến Việt Nam!",
  },
  {
    id: "v-shui",
    hsk: 1,
    topic: "Ẩm thực",
    hanzi: "水",
    pinyin: "shuǐ",
    tones: [3],
    hanViet: "THỦY",
    vietnamese: "Nước",
    radical: "水",
    radicalMeaning: "Bộ Thủy (dòng nước chảy)",
    strokeCount: 4,
    mnemonic: "Trục giữa là dòng suối chính, hai bên là những giọt NƯỚC bắn tung tóe.",
    exampleHanzi: "请给我一杯冰水。",
    examplePinyin: "qǐng gěi wǒ yì bēi bīngshuǐ.",
    exampleVi: "Xin cho tôi một cốc nước đá.",
  },
  {
    id: "v-zhong",
    hsk: 1,
    topic: "Quốc gia",
    hanzi: "中",
    pinyin: "zhōng",
    tones: [1],
    hanViet: "TRUNG",
    vietnamese: "Ở giữa, trung tâm",
    radical: "口 + 丨",
    radicalMeaning: "Khung hình chữ nhật + Nét sổ chia đôi chính giữa",
    strokeCount: 4,
    mnemonic: "Một mũi tên (丨) bắn xuyên chính giữa tâm bia (口) — nghĩa là TRUNG TÂM.",
    exampleHanzi: "我在学中文。",
    examplePinyin: "wǒ zài xué Zhōngwén.",
    exampleVi: "Tôi đang học tiếng Trung.",
  },
  {
    id: "v-guo",
    hsk: 1,
    topic: "Quốc gia",
    hanzi: "国",
    pinyin: "guó",
    tones: [2],
    hanViet: "QUỐC",
    vietnamese: "Đất nước, quốc gia",
    radical: "囗 + 玉",
    radicalMeaning: "Bộ Vi (biên giới bao quanh) + Bộ Ngọc (ngọc quý)",
    strokeCount: 8,
    mnemonic: "Biên giới vững chắc (囗) bảo vệ viên ngọc quý (玉) bên trong — tạo nên một QUỐC GIA.",
    exampleHanzi: "中国菜很好吃。",
    examplePinyin: "Zhōngguó cài hěn hǎochī.",
    exampleVi: "Món ăn Trung Quốc rất ngon.",
  },
  {
    id: "v-jia",
    hsk: 1,
    topic: "Gia đình",
    hanzi: "家",
    pinyin: "jiā",
    tones: [1],
    hanViet: "GIA",
    vietnamese: "Nhà, gia đình",
    radical: "宀 + 豕",
    radicalMeaning: "Bộ Miên (mái nhà) + Bộ Thỉ (con lợn)",
    strokeCount: 10,
    mnemonic: "Ngày xưa nhà nào dưới mái (宀) có nuôi đàn lợn (豕) là có một GIA ĐÌNH ấm no.",
    exampleHanzi: "我下班就回家。",
    examplePinyin: "wǒ xiàbān jiù huíjiā.",
    exampleVi: "Tôi tan làm là về nhà ngay.",
  },
  {
    id: "v-xiexie",
    hsk: 1,
    topic: "Chào hỏi",
    hanzi: "谢谢",
    pinyin: "xièxie",
    tones: [4, 5],
    hanViet: "TẠ TẠ",
    vietnamese: "Cảm ơn",
    radical: "讠 + 射",
    radicalMeaning: "Bộ Ngôn (lời nói) + Chữ Xạ (bắn cung / gửi đi)",
    strokeCount: 12,
    mnemonic: "Gửi đi lời nói chân thành (讠) từ trái tim để bày tỏ lòng CẢM ƠN.",
    exampleHanzi: "非常谢谢你的帮助！",
    examplePinyin: "fēicháng xièxie nǐ de bāngzhù!",
    exampleVi: "Vô cùng cảm ơn sự giúp đỡ của bạn!",
  },
  {
    id: "v-pianyi",
    hsk: 2,
    topic: "Mua sắm",
    hanzi: "便宜",
    pinyin: "piányi",
    tones: [2, 5],
    hanViet: "TIỆN NGHI",
    vietnamese: "Rẻ, giá hời",
    radical: "亻 + 更 / 宀 + 且",
    radicalMeaning: "Bộ Nhân đứng (người) + Bộ Miên (mái nhà)",
    strokeCount: 9,
    mnemonic: "Lưu ý cách đọc đặc biệt: chữ 便 khi nghĩa là 'rẻ' đọc là pián (không đọc biàn).",
    exampleHanzi: "可以便宜一点吗？",
    examplePinyin: "kěyǐ piányi yìdiǎn ma?",
    exampleVi: "Có thể bớt rẻ một chút không?",
  },
  {
    id: "v-ditie",
    hsk: 2,
    topic: "Di chuyển",
    hanzi: "地铁",
    pinyin: "dìtiě",
    tones: [4, 3],
    hanViet: "ĐỊA THIẾT",
    vietnamese: "Tàu điện ngầm",
    radical: "土 + 也 / 钅 + 失",
    radicalMeaning: "Bộ Thổ (đất) + Bộ Kim (sắt thép)",
    strokeCount: 10,
    mnemonic: "Đường sắt (铁) chạy ngầm dưới lòng đất (地) chính là TÀU ĐIỆN NGẦM.",
    exampleHanzi: "请问，地铁站怎么走？",
    examplePinyin: "qǐngwèn, dìtiězhàn zěnme zǒu?",
    exampleVi: "Xin hỏi, ga tàu điện ngầm đi đường nào?",
  },
  {
    id: "v-gongzuo",
    hsk: 3,
    topic: "Công việc",
    hanzi: "工作",
    pinyin: "gōngzuò",
    tones: [1, 4],
    hanViet: "CÔNG TÁC",
    vietnamese: "Công việc, làm việc",
    radical: "工 / 亻 + 乍",
    radicalMeaning: "Chữ Công (thước thợ) + Bộ Nhân đứng (người làm)",
    strokeCount: 7,
    mnemonic: "Người (亻) cầm công cụ thước thợ (工) tạo nên thành quả — đó là CÔNG VIỆC.",
    exampleHanzi: "祝你工作顺利！",
    examplePinyin: "zhù nǐ gōngzuò shùnlì!",
    exampleVi: "Chúc bạn công việc thuận lợi!",
  },
  ...HSK1_EXTRA_VOCAB,
  ...HSK30_BAND1_VOCAB,
  ...HSK2_EXTRA_VOCAB,
  ...HSK30_BAND2_VOCAB,
  ...HSK3_EXTRA_VOCAB,
  ...HSK30_BAND3_VOCAB,
  ...HSK30_BAND4_VOCAB,
];

/** Toàn bộ thẻ đã sửa dữ liệu, trước khi xếp lại theo đề cương thi 2025 (để kiểm tra dữ liệu gốc). */
export const ALL_FIXED_CARDS: VocabCard[] = enrichGenericMnemonics(
  applyHanVietOverrides(applyCardFixes(dedupeVocabByLevel([...RAW_VOCAB_CARDS, ...HSK2025_ADDED_VOCAB])))
);

/** Thẻ soạn tay (dữ liệu tốt hơn) được giữ khi cùng một từ có nhiều thẻ. */
function cardRank(card: VocabCard): number {
  if (card.id.startsWith("v-")) return 0;
  if (/^hsk[123]-/.test(card.id)) return 1;
  if (card.id.startsWith("hsk30-")) return 2;
  return 3;
}

/**
 * Xếp lại kho thẻ theo đề cương thi HSK 2025 (kỳ thi HSK 3.0 cấp 1–6 từ 13/12/2026):
 * - mỗi từ chỉ còn một thẻ, mang cấp của đề cương mới;
 * - thẻ bị gộp ghi vào CARD_ID_ALIASES để chuyển tiến độ ôn sang thẻ được giữ;
 * - từ ngoài cấp 1–4 của đề cương thành "từ mở rộng" (vẫn ôn được trong mục Chủ đề).
 */
function relevelTo2025(cards: VocabCard[]): { core: VocabCard[]; extra: VocabCard[]; aliases: Record<string, string> } {
  const best = new Map<string, VocabCard>();
  for (const card of cards) {
    const level = HSK2025_LEVEL[card.hanzi];
    if (!level || level > 4) continue;
    const prev = best.get(card.hanzi);
    if (!prev || cardRank(card) < cardRank(prev)) best.set(card.hanzi, card);
  }
  const core: VocabCard[] = [];
  const extra: VocabCard[] = [];
  const aliases: Record<string, string> = {};
  for (const card of cards) {
    const keep = best.get(card.hanzi);
    if (!keep) {
      extra.push(card);
      continue;
    }
    if (keep !== card) {
      aliases[card.id] = keep.id;
      continue;
    }
    core.push(adoptOfficialPinyin({ ...card, hsk: HSK2025_LEVEL[card.hanzi] as VocabCard["hsk"] }));
  }
  return { core, extra, aliases };
}

/** Pinyin bỏ dấu, bỏ khoảng trắng/nháy, để so hai cách viết của cùng một cách đọc. */
function bareSyllables(pinyin: string): string {
  return pinyin
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s'’\-·]/g, "")
    .replace(/ü|v/g, "u");
}

/**
 * Viết pinyin theo chuẩn đề cương 2025: liền theo từ ("báitiān" thay vì "bái tiān") và đúng thanh nhẹ.
 * Chỉ thay khi đề cương có cách đọc trùng với thẻ (cùng âm, chỉ khác dấu/cách viết), để không đổi nghĩa của thẻ.
 */
function adoptOfficialPinyin(card: VocabCard): VocabCard {
  const entries = HSK2025_PINYIN[card.hanzi];
  if (!entries) return card;
  const want = bareSyllables(card.pinyin);
  const match = entries.find(([py]) => bareSyllables(py) === want);
  if (!match) return card;
  return { ...card, pinyin: match[0], tones: match[1] as VocabCard["tones"] };
}

const RELEVELED = relevelTo2025(ALL_FIXED_CARDS);

/** Kho thẻ chính: đúng các từ cấp 1–4 của đề cương thi 2025, mỗi từ một thẻ. */
export const VOCAB_CARDS: VocabCard[] = RELEVELED.core;
/** Từ ngoài đề cương 2025 cấp 1–4 (HSK cũ hoặc cấp 5–9): giữ để ôn thêm, không nằm trên lộ trình. */
export const EXTRA_VOCAB_CARDS: VocabCard[] = RELEVELED.extra;
/** Thẻ cũ đã gộp → thẻ được giữ (cùng chữ). Dùng để chuyển tiến độ ôn của người học cũ. */
export const CARD_ID_ALIASES: Record<string, string> = RELEVELED.aliases;

const ANY_CARD_BY_ID = new Map<string, VocabCard>([...VOCAB_CARDS, ...EXTRA_VOCAB_CARDS].map((c) => [c.id, c]));
/** Tìm thẻ theo id ở cả kho chính lẫn từ mở rộng (id cũ đã gộp cũng tìm ra thẻ mới). */
export function findAnyCard(id: string): VocabCard | undefined {
  return ANY_CARD_BY_ID.get(id) ?? ANY_CARD_BY_ID.get(CARD_ID_ALIASES[id] ?? "");
}

export const TONE_PAIR_DRILLS: TonePairDrill[] = [
  {
    id: "tp-mai",
    wordA: { hanzi: "买", pinyin: "mǎi", tones: [3], meaning: "Mua (thanh 3 trầm xuống)" },
    wordB: { hanzi: "卖", pinyin: "mài", tones: [4], meaning: "Bán (thanh 4 rơi dứt khoát)" },
    contrastTip: "买 (mǎi) giọng trầm thấp như dấu hỏi kéo nhẹ; 卖 (mài) bắt đầu rất cao rồi rơi nhanh dứt khoát.",
  },
  {
    id: "tp-ma",
    wordA: { hanzi: "妈", pinyin: "mā", tones: [1], meaning: "Mẹ (thanh 1 cao ngang)" },
    wordB: { hanzi: "马", pinyin: "mǎ", tones: [3], meaning: "Con ngựa (thanh 3 trầm)" },
    contrastTip: "Cặp kinh điển nhất tiếng Trung: 妈 giữ cao bằng phẳng như hát nốt Sol; 马 hạ sâu xuống đáy giọng.",
  },
  {
    id: "tp-shu",
    wordA: { hanzi: "书", pinyin: "shū", tones: [1], meaning: "Sách (thanh 1)" },
    wordB: { hanzi: "树", pinyin: "shù", tones: [4], meaning: "Cái cây (thanh 4)" },
    contrastTip: "Cùng âm uốn lưỡi sh + u, nhưng 书 kéo ngang cao đều còn 树 thả mạnh đột ngột xuống thấp.",
  },
  {
    id: "tp-wen",
    wordA: { hanzi: "问", pinyin: "wèn", tones: [4], meaning: "Hỏi (thanh 4)" },
    wordB: { hanzi: "吻", pinyin: "wěn", tones: [3], meaning: "Hôn (thanh 3)" },
    contrastTip: "Nhầm thanh này cực dễ ngại! 请问 (qǐngwèn — xin hỏi) phải rơi dứt khoát thanh 4 ở 'wèn'.",
  },
  {
    id: "tp-shisi",
    wordA: { hanzi: "十", pinyin: "shí", tones: [2], meaning: "Số 10 (uốn lưỡi + thanh 2)" },
    wordB: { hanzi: "四", pinyin: "sì", tones: [4], meaning: "Số 4 (đầu lưỡi phẳng + thanh 4)" },
    contrastTip: "十 vừa uốn lưỡi vừa đi lên thanh 2; 四 để lưỡi thẳng sau răng và rơi mạnh thanh 4.",
  },
  {
    id: "tp-shuijiao",
    wordA: { hanzi: "睡觉", pinyin: "shuìjiào", tones: [4, 4], meaning: "Đi ngủ (4 + 4)" },
    wordB: { hanzi: "水饺", pinyin: "shuǐjiǎo", tones: [3, 3], meaning: "Sủi cảo (3 + 3 → 2 + 3)" },
    contrastTip: "Một cặp siêu vui: 睡觉 rơi mạnh hai nhịp (4+4), còn 水饺 đọc biến điệu lên-xuống 'shuíjiǎo'.",
  },
  {
    id: "tp-lianxi",
    wordA: { hanzi: "练习", pinyin: "liànxí", tones: [4, 2], meaning: "Luyện tập (4 + 2)" },
    wordB: { hanzi: "联系", pinyin: "liánxì", tones: [2, 4], meaning: "Liên hệ (2 + 4)" },
    contrastTip: "Nghe chiều lên-xuống ngược nhau hoàn toàn: 练习 rơi rồi lên (4→2), 联系 lên rồi rơi (2→4).",
  },
  {
    id: "tp-dayi",
    wordA: { hanzi: "大衣", pinyin: "dàyī", tones: [4, 1], meaning: "Áo khoác dài (4 + 1)" },
    wordB: { hanzi: "大意", pinyin: "dàyì", tones: [4, 4], meaning: "Sơ ý / đại ý (4 + 4)" },
    contrastTip: "Chữ thứ hai quyết định nghĩa: 衣 (yī) giữ phẳng cao thanh 1, còn 意 (yì) rơi thấp thanh 4.",
  },
];

const BASE_LESSON_UNITS: LessonUnit[] = [
  {
    id: "unit-1",
    hsk: 1,
    order: 1,
    title: "Chào hỏi & 4 Thanh điệu",
    subtitle: "Làm chủ biến điệu 你好 và cách chào hỏi lịch sự",
    icon: "👋",
    xpReward: 50,
    vocabIds: ["v-hao", "v-xiexie", "v-peng", "v-zhong"],
    grammarNote: {
      title: "Câu hỏi với 吗 (ma) & Biến điệu thanh 3",
      pattern: "Chủ ngữ + 很 (hěn) + Tính từ + 吗？",
      explanation:
        "Chỉ cần thêm trợ từ 吗 (thanh nhẹ) vào cuối câu trần thuật là thành câu hỏi Có/Không. Khi hai thanh 3 đứng cạnh nhau (như 你好), âm đầu đọc thành thanh 2 (ní hǎo).",
      examples: [
        { hanzi: "你好吗？", pinyin: "nǐ hǎo ma?", vi: "Bạn khỏe không?" },
        { hanzi: "我很好，谢谢！", pinyin: "wǒ hěn hǎo, xièxie!", vi: "Tôi rất khỏe, cảm ơn!" },
      ],
    },
    quiz: [
      {
        id: "u1-q1",
        type: "tone",
        prompt: "Trong thực tế giao tiếp, 你好 (nǐ hǎo) được đọc biến điệu thành thanh mấy?",
        hanzi: "你好",
        pinyin: "nǐ hǎo",
        options: ["Thanh 2 + Thanh 3 (ní hǎo)", "Thanh 3 + Thanh 2 (nǐ háo)", "Thanh 1 + Thanh 3", "Thanh 4 + Thanh 3"],
        correctIndex: 0,
        explanation: "Quy tắc biến điệu cơ bản: 2 thanh 3 liền nhau thì chữ thứ nhất đổi thành thanh 2 (ní hǎo).",
      },
      {
        id: "u1-q2",
        type: "meaning",
        prompt: "Chữ 好 được ghép từ hai bộ thủ nào?",
        hanzi: "好",
        pinyin: "hǎo",
        options: ["Bộ Nữ (女) + Bộ Tử (子)", "Bộ Nhân (人) + Bộ Khẩu (口)", "Bộ Miên (宀) + Bộ Thủy (水)", "Bộ Thảo (艹) + Bộ Mộc (木)"],
        correctIndex: 0,
        explanation: "女 (phụ nữ/mẹ) + 子 (con cái) tạo thành chữ 好 (HẢO — tốt đẹp).",
      },
      {
        id: "u1-q3",
        type: "sentence",
        prompt: "Câu nào có nghĩa là 'Cảm ơn sự giúp đỡ của bạn'?",
        options: ["谢谢你的帮助", "你好吗", "我听不太懂", "这多少钱"],
        correctIndex: 0,
        explanation: "谢谢 (xièxie) là cảm ơn, 你的帮助 (nǐ de bāngzhù) là sự giúp đỡ của bạn.",
      },
    ],
  },
  {
    id: "unit-2",
    hsk: 1,
    order: 2,
    title: "Trà sữa & Gọi món",
    subtitle: "Đặt đồ uống, hỏi giá và dùng lượng từ 一杯",
    icon: "🧋",
    xpReward: 60,
    vocabIds: ["v-cha", "v-chi", "v-shui", "v-qian"],
    grammarNote: {
      title: "Mẫu câu muốn ăn / uống cái gì",
      pattern: "我想 (wǒ xiǎng) + Động từ + Số lượng + Lượng từ + Danh từ",
      explanation:
        "Trong tiếng Trung, giữa số từ và danh từ luôn có lượng từ (ví dụ 杯 bēi = ly/cốc). Chữ 一 (yī) đứng trước thanh 1 như 杯 sẽ đổi thành thanh 4 (yì bēi).",
      examples: [
        { hanzi: "我想喝一杯奶茶。", pinyin: "wǒ xiǎng hē yì bēi nǎichá.", vi: "Tôi muốn uống một ly trà sữa." },
        { hanzi: "请给我一杯冰水。", pinyin: "qǐng gěi wǒ yì bēi bīngshuǐ.", vi: "Xin cho tôi một ly nước đá." },
      ],
    },
    quiz: [
      {
        id: "u2-q1",
        type: "pinyin",
        prompt: "Pinyin đúng của từ 'trà sữa' 奶茶 là gì?",
        hanzi: "奶茶",
        options: ["nǎichá", "nàichā", "nāichǎ", "náichà"],
        correctIndex: 0,
        explanation: "奶 (nǎi, thanh 3) là sữa, 茶 (chá, thanh 2 — bật hơi ch) là trà.",
      },
      {
        id: "u2-q2",
        type: "meaning",
        prompt: "Lượng từ 杯 (bēi) dùng để đếm vật gì?",
        hanzi: "一杯茶",
        options: ["Ly / cốc đồ uống", "Quyển sách", "Chiếc áo", "Người"],
        correctIndex: 0,
        explanation: "杯 (bēi) nghĩa là cốc/ly (一杯茶 = một ly trà, 一杯水 = một ly nước).",
      },
      {
        id: "u2-q3",
        type: "tone",
        prompt: "Khi nói 'một ly' 一杯, chữ 一 đọc biến điệu thành:",
        hanzi: "一杯",
        options: ["yì bēi (thanh 4 + thanh 1)", "yī bēi (thanh 1 + thanh 1)", "yí bēi (thanh 2 + thanh 1)", "yǐ bēi (thanh 3 + thanh 1)"],
        correctIndex: 0,
        explanation: "一 đứng trước thanh 1, 2, 3 đều đọc thành thanh 4 (yì).",
      },
    ],
  },
  {
    id: "unit-3",
    hsk: 1,
    order: 3,
    title: "Mua sắm & Trả giá",
    subtitle: "Phân biệt 买 (mua) – 卖 (bán) và mẫu câu mặc cả",
    icon: "🛍️",
    xpReward: 65,
    vocabIds: ["v-mai3", "v-mai4", "v-pianyi", "v-qian"],
    grammarNote: {
      title: "Mẫu câu cảm thán 'Quá...' và đề nghị lịch sự",
      pattern: "太 + Tính từ + 了 (Quá ... rồi!) · 可以...一点吗？",
      explanation:
        "Cấu trúc 太...了 dùng để nhấn mạnh mức độ (太贵了 = đắt quá rồi). Để mặc cả lịch sự, thêm 可以 (có thể) và 一点 (một chút).",
      examples: [
        { hanzi: "这个太贵了！", pinyin: "zhège tài guì le!", vi: "Cái này đắt quá rồi!" },
        { hanzi: "可以便宜一点吗？", pinyin: "kěyǐ piányi yìdiǎn ma?", vi: "Có thể bớt rẻ chút không?" },
      ],
    },
    quiz: [
      {
        id: "u3-q1",
        type: "tone",
        prompt: "Chữ nào có nghĩa là 'BÁN'?",
        options: ["卖 (mài - thanh 4)", "买 (mǎi - thanh 3)", "马 (mǎ - thanh 3)", "妈 (mā - thanh 1)"],
        correctIndex: 0,
        explanation: "卖 (mài) có thêm chữ 十 ở trên chữ 买 — mua mười món mới đem BÁN!",
      },
      {
        id: "u3-q2",
        type: "pinyin",
        prompt: "Từ 'rẻ' 便宜 đọc chuẩn là gì?",
        hanzi: "便宜",
        options: ["piányi", "biànyí", "píanyì", "biānyi"],
        correctIndex: 0,
        explanation: "便宜 là từ đa âm, khi mang nghĩa 'rẻ' phải đọc là piányi (bật hơi p).",
      },
      {
        id: "u3-q3",
        type: "sentence",
        prompt: "Bạn muốn nói 'Cái này đắt quá!' bằng tiếng Trung:",
        options: ["这个太贵了！", "这个很便宜！", "我想买水！", "你好吗？"],
        correctIndex: 0,
        explanation: "贵 (guì) = đắt, 太贵了 = đắt quá rồi!",
      },
    ],
  },
  {
    id: "unit-4",
    hsk: 2,
    order: 4,
    title: "Gia đình & Bạn bè",
    subtitle: "Giới thiệu người thân, sở thích và giao tiếp tự nhiên",
    icon: "🏠",
    xpReward: 75,
    vocabIds: ["v-jia", "v-ai", "v-peng", "v-guo"],
    grammarNote: {
      title: "Chữ 的 (de) biểu thị sở hữu & miêu tả",
      pattern: "Người sở hữu + 的 + Danh từ",
      explanation:
        "Trợ từ 的 (thanh nhẹ) nối chủ sở hữu với danh từ (我的朋友 = bạn của tôi). Với quan hệ cực thân thiết như 家 (nhà) hay 妈妈 (mẹ), có thể lược bỏ 的 (我家).",
      examples: [
        { hanzi: "他是我的好朋友。", pinyin: "tā shì wǒ de hǎo péngyou.", vi: "Anh ấy là bạn thân của tôi." },
        { hanzi: "我家有四口人。", pinyin: "wǒ jiā yǒu sì kǒu rén.", vi: "Nhà tôi có bốn người." },
      ],
    },
    quiz: [
      {
        id: "u4-q1",
        type: "meaning",
        prompt: "Chữ 家 (GIA — nhà) được ghép từ mái nhà (宀) và hình ảnh con vật gì bên dưới?",
        hanzi: "家",
        options: ["Con lợn (豕)", "Con ngựa (马)", "Con chó (犬)", "Con cá (鱼)"],
        correctIndex: 0,
        explanation: "Thời cổ đại, gia đình nông nghiệp sung túc luôn có lợn nuôi dưới mái nhà.",
      },
      {
        id: "u4-q2",
        type: "meaning",
        prompt: "Âm Hán-Việt của 中国 là gì?",
        hanzi: "中国",
        options: ["TRUNG QUỐC", "ĐẠI QUỐC", "QUỐC GIA", "TRUNG GIA"],
        correctIndex: 0,
        explanation: "中 (TRUNG) + 国 (QUỐC) = Trung Quốc.",
      },
      {
        id: "u4-q3",
        type: "sentence",
        prompt: "Điền vào chỗ trống: 他是我___好朋友。",
        options: ["的 (de)", "吗 (ma)", "了 (le)", "不 (bù)"],
        correctIndex: 0,
        explanation: "Dùng 的 để nối 'tôi' (我) với 'bạn thân' (好朋友).",
      },
    ],
  },
  {
    id: "unit-5",
    hsk: 2,
    order: 5,
    title: "Di chuyển & Hỏi đường",
    subtitle: "Đi tàu điện ngầm, hẹn giờ và xin nói chậm hơn",
    icon: "🚇",
    xpReward: 80,
    vocabIds: ["v-qu", "v-lai", "v-ditie", "v-ting", "v-shuo"],
    grammarNote: {
      title: "Hỏi đường với 怎么走 & Biến điệu 不 (bù)",
      pattern: "Địa điểm + 怎么走 (zěnme zǒu)?",
      explanation:
        "Muốn hỏi đường đi đâu, đặt tên địa điểm trước rồi thêm 怎么走. Chú ý 不 (bù) khi đứng trước thanh 4 (như 不太, 不对) sẽ đọc thành thanh 2 (bú).",
      examples: [
        { hanzi: "请问，地铁站怎么走？", pinyin: "qǐngwèn, dìtiězhàn zěnme zǒu?", vi: "Xin hỏi, ga tàu điện ngầm đi đường nào?" },
        { hanzi: "我听不太懂。", pinyin: "wǒ tīng bú tài dǒng.", vi: "Tôi nghe không hiểu lắm." },
      ],
    },
    quiz: [
      {
        id: "u5-q1",
        type: "tone",
        prompt: "Trong cụm 不太懂 (không hiểu lắm), chữ 不 đọc thành thanh mấy?",
        hanzi: "不太懂",
        options: ["Thanh 2 (bú tài)", "Thanh 4 (bù tài)", "Thanh 1 (bū tài)", "Thanh 3 (bǔ tài)"],
        correctIndex: 0,
        explanation: "不 đứng trước chữ mang thanh 4 (太 tài) bắt buộc đổi sang thanh 2 (bú).",
      },
      {
        id: "u5-q2",
        type: "meaning",
        prompt: "地铁 (dìtiě) nghĩa là phương tiện nào?",
        hanzi: "地铁",
        options: ["Tàu điện ngầm", "Máy bay", "Xe đạp", "Thuyền"],
        correctIndex: 0,
        explanation: "地 (đất) + 铁 (sắt) = đường sắt ngầm dưới đất (tàu điện ngầm).",
      },
      {
        id: "u5-q3",
        type: "sentence",
        prompt: "Khi người bản xứ nói quá nhanh, bạn nên nói lịch sự thế nào?",
        options: ["请说慢一点", "太贵了", "再见", "我吃饭了"],
        correctIndex: 0,
        explanation: "请说慢一点 (qǐng shuō màn yìdiǎn) = Xin hãy nói chậm một chút.",
      },
    ],
  },
  {
    id: "unit-6",
    hsk: 3,
    order: 6,
    title: "Học tập & Công sở",
    subtitle: "Trao đổi về việc học tiếng Trung và chúc công việc thuận lợi",
    icon: "💼",
    xpReward: 95,
    vocabIds: ["v-xue", "v-shu", "v-gongzuo", "v-shuo"],
    grammarNote: {
      title: "Hỏi khoảng thời gian đã làm gì",
      pattern: "Chủ ngữ + Động từ + (Tân ngữ) + 多长时间了？",
      explanation:
        "多长时间 (duō cháng shíjiān) nghĩa là 'bao lâu'. Kết hợp với 了 ở cuối câu để hỏi hành động bắt đầu từ quá khứ và vẫn đang tiếp diễn đến hiện tại.",
      examples: [
        { hanzi: "你学中文多长时间了？", pinyin: "nǐ xué Zhōngwén duō cháng shíjiān le?", vi: "Bạn học tiếng Trung bao lâu rồi?" },
        { hanzi: "我学了半年了。", pinyin: "wǒ xué le bànnián le.", vi: "Tôi học được nửa năm rồi." },
      ],
    },
    quiz: [
      {
        id: "u6-q1",
        type: "meaning",
        prompt: "祝你工作顺利 có nghĩa là gì?",
        hanzi: "祝你工作顺利",
        options: ["Chúc bạn công việc thuận lợi", "Chúc bạn ngon miệng", "Bạn làm nghề gì", "Tôi đang đi làm"],
        correctIndex: 0,
        explanation: "祝 (chúc) + 工作 (công việc) + 顺利 (thuận lợi).",
      },
      {
        id: "u6-q2",
        type: "meaning",
        prompt: "Âm Hán-Việt của chữ 书 (shū — sách) là gì?",
        hanzi: "书",
        options: ["THƯ", "SÁCH", "HỌC", "VĂN"],
        correctIndex: 0,
        explanation: "书 âm Hán-Việt là THƯ (như trong thư viện 图书馆, thư pháp 书法).",
      },
      {
        id: "u6-q3",
        type: "sentence",
        prompt: "Cụm từ nào dùng để hỏi 'bao lâu rồi'?",
        options: ["多长时间了？", "多少钱？", "怎么走？", "几点了？"],
        correctIndex: 0,
        explanation: "多长时间 (duō cháng shíjiān) = bao nhiêu thời gian / bao lâu.",
      },
    ],
  },
];

export const LESSON_UNITS: LessonUnit[] = [
  ...BASE_LESSON_UNITS,
  ...EXTRA_LESSON_UNITS,
].sort((a, b) => (a.hsk !== b.hsk ? a.hsk - b.hsk : a.order - b.order));

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: "rp-milktea",
    title: "Gọi trà sữa tại Thượng Hải",
    subtitle: "Đặt đồ uống, chọn mức đường/đá và thanh toán",
    hsk: 1,
    icon: "🧋",
    personaName: "Tiểu Lâm (小林)",
    personaRole: "Nhân viên quán trà sữa",
    openingLine: {
      hanzi: "你好，欢迎光临！请问你想喝点什么？",
      pinyin: "Nǐ hǎo, huānyíng guānglín! Qǐngwèn nǐ xiǎng hē diǎn shénme?",
      vi: "Xin chào, chào mừng quý khách! Xin hỏi bạn muốn uống gì ạ?",
    },
    suggestedReplies: [
      {
        hanzi: "你好，我要一杯珍珠奶茶。",
        pinyin: "Nǐ hǎo, wǒ yào yì bēi zhēnzhū nǎichá.",
        vi: "Chào bạn, cho tôi một ly trà sữa trân châu.",
      },
      {
        hanzi: "请问，少糖少冰可以吗？",
        pinyin: "Qǐngwèn, shǎo táng shǎo bīng kěyǐ ma?",
        vi: "Xin hỏi, ít đường ít đá được không?",
      },
      {
        hanzi: "一共多少钱？",
        pinyin: "Yígòng duōshao qián?",
        vi: "Tổng cộng bao nhiêu tiền vậy?",
      },
    ],
    keyVocab: ["奶茶", "一杯", "少糖", "少冰", "多少钱", "谢谢"],
  },
  {
    id: "rp-bargain",
    title: "Mặc cả ở chợ đêm Bắc Kinh",
    subtitle: "Hỏi giá quà lưu niệm và trả giá khéo léo",
    hsk: 2,
    icon: "🏮",
    personaName: "Cô Vương (王阿姨)",
    personaRole: "Chủ sạp quà lưu niệm",
    openingLine: {
      hanzi: "来看看吧！这些熊猫纪念品都很可爱，你喜欢哪一个？",
      pinyin: "Lái kànkan ba! Zhèxiē xióngmāo jìniànpǐn dōu hěn kě'ài, nǐ xǐhuan nǎ yí gè?",
      vi: "Lại xem đi cháu! Mấy món quà lưu niệm gấu trúc này dễ thương lắm, cháu thích cái nào?",
    },
    suggestedReplies: [
      {
        hanzi: "这个多少钱？",
        pinyin: "Zhège duōshao qián?",
        vi: "Cái này bao nhiêu tiền ạ?",
      },
      {
        hanzi: "太贵了，可以便宜一点吗？",
        pinyin: "Tài guì le, kěyǐ piányi yìdiǎn ma?",
        vi: "Đắt quá rồi, có thể bớt một chút được không ạ?",
      },
      {
        hanzi: "好的，我买两个，谢谢！",
        pinyin: "Hǎo de, wǒ mǎi liǎng gè, xièxie!",
        vi: "Vâng, cháu mua hai cái, cảm ơn cô!",
      },
    ],
    keyVocab: ["多少钱", "太贵了", "便宜一点", "买", "可以"],
  },
  {
    id: "rp-friends",
    title: "Làm quen bạn mới",
    subtitle: "Chào hỏi, giới thiệu tên, quốc tịch và việc học tiếng Trung",
    hsk: 1,
    icon: "☕",
    personaName: "Tiểu Mỹ (小美)",
    personaRole: "Sinh viên đại học tại Bắc Kinh",
    openingLine: {
      hanzi: "你好！我叫小美，很高兴认识你。你从哪里来？",
      pinyin: "Nǐ hǎo! Wǒ jiào Xiǎoměi, hěn gāoxìng rènshi nǐ. Nǐ cóng nǎlǐ lái?",
      vi: "Chào bạn! Mình tên Tiểu Mỹ, rất vui được làm quen. Bạn đến từ đâu thế?",
    },
    suggestedReplies: [
      {
        hanzi: "你好，我来自越南，很高兴认识你！",
        pinyin: "Nǐ hǎo, wǒ láizì Yuènán, hěn gāoxìng rènshi nǐ!",
        vi: "Chào bạn, mình đến từ Việt Nam, rất vui được làm quen!",
      },
      {
        hanzi: "我在学中文，请多多关照。",
        pinyin: "Wǒ zài xué Zhōngwén, qǐng duōduō guānzhào.",
        vi: "Mình đang học tiếng Trung, mong bạn giúp đỡ nhiều nhé.",
      },
      {
        hanzi: "你喜欢吃越南菜吗？",
        pinyin: "Nǐ xǐhuan chī Yuènán cài ma?",
        vi: "Bạn có thích ăn món Việt Nam không?",
      },
    ],
    keyVocab: ["你好", "越南", "很高兴", "学中文", "朋友"],
  },
  {
    id: "rp-subway",
    title: "Hỏi đường đi tàu điện ngầm",
    subtitle: "Hỏi lối vào ga, chuyển tuyến và nhờ nói chậm lại",
    hsk: 2,
    icon: "🚇",
    personaName: "Anh Trần (陈先生)",
    personaRole: "Người dân địa phương thân thiện",
    openingLine: {
      hanzi: "你好，需要帮忙吗？你看起来在找路。",
      pinyin: "Nǐ hǎo, xūyào bāngmáng ma? Nǐ kàn qǐlái zài zhǎo lù.",
      vi: "Chào bạn, cần giúp gì không? Trông bạn như đang tìm đường.",
    },
    suggestedReplies: [
      {
        hanzi: "请问，地铁站怎么走？",
        pinyin: "Qǐngwèn, dìtiězhàn zěnme zǒu?",
        vi: "Xin hỏi, ga tàu điện ngầm đi đường nào ạ?",
      },
      {
        hanzi: "对不起，我听不太懂，请说慢一点。",
        pinyin: "Duìbuqǐ, wǒ tīng bú tài dǒng, qǐng shuō màn yìdiǎn.",
        vi: "Xin lỗi, tôi nghe không hiểu lắm, xin nói chậm chút nhé.",
      },
      {
        hanzi: "明白了，非常谢谢你！",
        pinyin: "Míngbai le, fēicháng xièxie nǐ!",
        vi: "Tôi hiểu rồi, vô cùng cảm ơn anh!",
      },
    ],
    keyVocab: ["请问", "地铁站", "怎么走", "慢一点", "谢谢"],
  },
  {
    id: "rp-interview",
    title: "Phỏng vấn thực tập tiếng Trung",
    subtitle: "Giới thiệu năng lực học tập và mục tiêu công việc",
    hsk: 3,
    icon: "💼",
    personaName: "Chị Lý (李经理)",
    personaRole: "Quản lý tuyển dụng",
    openingLine: {
      hanzi: "你好，欢迎来面试！请先简单介绍一下你自己吧。",
      pinyin: "Nǐ hǎo, huānyíng lái miànshì! Qǐng xiān jiǎndān jièshào yíxià nǐ zìjǐ ba.",
      vi: "Chào bạn, hoan nghênh đến buổi phỏng vấn! Mời bạn giới thiệu ngắn gọn về bản thân trước nhé.",
    },
    suggestedReplies: [
      {
        hanzi: "你好李经理，我学中文一年了，很喜欢和中国团队合作。",
        pinyin: "Nǐ hǎo Lǐ jīnglǐ, wǒ xué Zhōngwén yì nián le, hěn xǐhuan hé Zhōngguó tuánduì hézuò.",
        vi: "Chào chị Lý, em học tiếng Trung được một năm rồi, rất thích hợp tác cùng đội ngũ Trung Quốc.",
      },
      {
        hanzi: "我每天都练习听力和发音，希望能把工作做好。",
        pinyin: "Wǒ měitiān dōu liànxí tīnglì hé fāyīn, xīwàng néng bǎ gōngzuò zuò hǎo.",
        vi: "Ngày nào em cũng luyện nghe và phát âm, hy vọng có thể làm tốt công việc.",
      },
      {
        hanzi: "谢谢您给我这次面试的机会！",
        pinyin: "Xièxie nín gěi wǒ zhè cì miànshì de jīhuì!",
        vi: "Cảm ơn chị đã cho em cơ hội phỏng vấn lần này!",
      },
    ],
    keyVocab: ["面试", "工作", "学习", "练习", "谢谢"],
  },
];
