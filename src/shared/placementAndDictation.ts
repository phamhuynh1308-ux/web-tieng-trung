export interface PlacementQuestion {
  id: string;
  tier: 0 | 1 | 2 | 3; // 0 = Pinyin/Tone, 1 = HSK 1, 2 = HSK 2, 3 = HSK 3
  prompt: string;
  audioText?: string;
  hanzi?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface HomophoneTypingItem {
  id: string;
  hsk: 1 | 2 | 3;
  sentenceBefore: string;
  sentenceAfter: string;
  viMeaning: string;
  targetPinyinPlain: string; // e.g. "zai" (user types without tone marks)
  targetPinyinDisplay: string; // e.g. "zài"
  candidates: { hanzi: string; pinyin: string; meaning: string }[];
  correctHanzi: string;
  explanation: string;
}

export interface DictationSentenceItem {
  id: string;
  hsk: 1 | 2 | 3;
  topic: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  chunks: string[]; // ordered correct chunks
}

/**
 * 10 câu Kiểm Tra Đầu Vào (Placement Test) phân loại GĐ 0 (Pinyin) -> HSK 1 -> HSK 2 -> HSK 3
 */
export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: "pt-1",
    tier: 0,
    prompt: "Nghe âm thanh và chọn đúng cặp Thanh điệu của từ bạn vừa nghe:",
    audioText: "买东西",
    options: ["mǎi dōngxi (mua đồ)", "mài dōngxi (bán đồ)", "mā dōngxi", "mái dōngxi"],
    correctIndex: 0,
    explanation: "买 (mǎi — thanh 3, mua) khác với 卖 (mài — thanh 4, bán).",
  },
  {
    id: "pt-2",
    tier: 0,
    prompt: "Trong tiếng Trung, khi đọc cụm 你好 (nǐ hǎo — hai thanh 3 liền nhau), âm đầu đổi thành gì?",
    hanzi: "你好",
    options: ["Đọc biến điệu thành ní hǎo (thanh 2 + thanh 3)", "Đọc giữ nguyên 2 thanh 3 trầm", "Đọc thành nī hǎo (thanh 1 + thanh 3)", "Đọc thành nì hǎo (thanh 4 + thanh 3)"],
    correctIndex: 0,
    explanation: "Quy tắc biến điệu cơ bản nhất: 3 + 3 → 2 + 3 (nǐ hǎo đọc là ní hǎo).",
  },
  {
    id: "pt-3",
    tier: 1,
    prompt: "Câu nào sau đây ĐÚNG ngữ pháp tiếng Trung cho nghĩa 'Hôm nay tôi rất vui'?",
    options: ["今天我是很高兴。", "今天我很高兴。", "今天我高兴很。", "我很高兴今天是。"],
    correctIndex: 1,
    explanation: "Trước tính từ (高兴) dùng 很 làm cầu nối, tuyệt đối KHÔNG dùng 是.",
  },
  {
    id: "pt-4",
    tier: 1,
    prompt: "Nghe câu sau và chọn nghĩa tiếng Việt chính xác:",
    audioText: "请问，一杯热茶多少钱？",
    options: [
      "Xin hỏi, một ly trà nóng bao nhiêu tiền?",
      "Xin hỏi, nhà vệ sinh ở đâu?",
      "Cho tôi hai ly cà phê đá.",
      "Hôm nay trời nóng quá.",
    ],
    correctIndex: 0,
    explanation: "请问 (xin hỏi) + 一杯热茶 (một ly trà nóng) + 多少钱 (bao nhiêu tiền).",
  },
  {
    id: "pt-5",
    tier: 1,
    prompt: "Chọn từ đúng điền vào chỗ trống: 'Tôi có hai người bạn Trung Quốc'",
    hanzi: "我有 ___ 个中国朋友。",
    options: ["二", "两", "双", "几"],
    correctIndex: 1,
    explanation: "Đứng trước lượng từ 个 (người/cái) bắt buộc dùng 两 (liǎng), không dùng 二.",
  },
  {
    id: "pt-6",
    tier: 2,
    prompt: "Chọn câu phủ định ĐÚNG cho hành động đã không xảy ra hôm qua:",
    hanzi: "昨天太忙了，我 ___ 去运动。",
    options: ["不", "没", "不是", "别"],
    correctIndex: 1,
    explanation: "Phủ định hành động trong quá khứ (昨天) dùng 没 / 没有, không dùng 不.",
  },
  {
    id: "pt-7",
    tier: 2,
    prompt: "Nghe câu sau: So với hôm qua, thời tiết hôm nay như thế nào?",
    audioText: "今天比昨天凉快多了，我们去公园散步吧。",
    options: [
      "Hôm nay nóng hơn hôm qua",
      "Hôm nay mát hơn hôm qua nhiều",
      "Hôm nay mưa to suốt ngày",
      "Hôm qua lạnh hơn hôm nay",
    ],
    correctIndex: 1,
    explanation: "今天比昨天凉快多了 = Hôm nay mát mẻ hơn hôm qua nhiều.",
  },
  {
    id: "pt-8",
    tier: 2,
    prompt: "Điền trợ từ đúng cho câu hỏi lựa chọn: 'Bạn muốn uống trà hay cà phê?'",
    hanzi: "你想喝茶 ___ 喝咖啡？",
    options: ["或者", "还是", "但是", "所以"],
    correctIndex: 1,
    explanation: "Trong câu hỏi lựa chọn dùng 还是 (háishi); còn 或者 dùng trong câu kể.",
  },
  {
    id: "pt-9",
    tier: 3,
    prompt: "Chọn đúng vị trí trợ từ trong bộ 3 的 / 得 / 地:",
    hanzi: "她来中国才一年，中文就已经说 ___ 很流利了。",
    options: ["的", "得", "地", "着"],
    correctIndex: 1,
    explanation: "Đứng sau động từ (说) để dẫn ra bổ ngữ đánh giá mức độ (很流利) bắt buộc dùng 得.",
  },
  {
    id: "pt-10",
    tier: 3,
    prompt: "Chọn câu chữ 把 (bǎ) đúng chuẩn HSK 3 cho nghĩa 'Hãy để hộ chiếu vào trong túi':",
    options: [
      "请把护照放进包里。",
      "请放把护照进包里。",
      "请把护照放。",
      "请进包里把护照放。",
    ],
    correctIndex: 0,
    explanation: "Cấu trúc chữ 把: Chủ ngữ + 把 + Tân ngữ (护照) + Động từ (放) + Bổ ngữ kết quả/vị trí (进包里).",
  },
];

/**
 * 12 bài Luyện gõ Pinyin & Chọn chữ đồng âm (mô phỏng bộ gõ tiếng Trung thực tế!)
 */
export const PINYIN_HOMOPHONE_DRILLS: HomophoneTypingItem[] = [
  {
    id: "ht-1",
    hsk: 1,
    sentenceBefore: "欢迎下次",
    sentenceAfter: "来！",
    viMeaning: "Hoan nghênh lần sau LẠI đến nhé!",
    targetPinyinPlain: "zai",
    targetPinyinDisplay: "zài",
    candidates: [
      { hanzi: "在", pinyin: "zài", meaning: "ở tại / đang" },
      { hanzi: "再", pinyin: "zài", meaning: "lại / lần nữa (tương lai)" },
      { hanzi: "载", pinyin: "zài", meaning: "chuyên chở" },
    ],
    correctHanzi: "再",
    explanation: "再 (zài) = lặp lại ở tương lai (再来 = đến lần nữa); 在 (zài) = ở tại hoặc đang làm.",
  },
  {
    id: "ht-2",
    hsk: 1,
    sentenceBefore: "我",
    sentenceAfter: "图书馆看书。",
    viMeaning: "Tôi đang đọc sách Ở thư viện.",
    targetPinyinPlain: "zai",
    targetPinyinDisplay: "zài",
    candidates: [
      { hanzi: "再", pinyin: "zài", meaning: "lại lần nữa" },
      { hanzi: "在", pinyin: "zài", meaning: "ở tại" },
      { hanzi: "早", pinyin: "zǎo", meaning: "sớm" },
    ],
    correctHanzi: "在",
    explanation: "Chỉ vị trí 'ở tại thư viện' dùng 在 (zài).",
  },
  {
    id: "ht-3",
    hsk: 1,
    sentenceBefore: "我每天",
    sentenceAfter: "地铁去上班。",
    viMeaning: "Ngày nào tôi cũng ĐI (ngồi) tàu điện ngầm đi làm.",
    targetPinyinPlain: "zuo",
    targetPinyinDisplay: "zuò",
    candidates: [
      { hanzi: "做", pinyin: "zuò", meaning: "làm (việc/bài)" },
      { hanzi: "坐", pinyin: "zuò", meaning: "ngồi / đi phương tiện" },
      { hanzi: "作", pinyin: "zuò", meaning: "tác phẩm / bài tập (作业)" },
    ],
    correctHanzi: "坐",
    explanation: "Ngồi hoặc đi các phương tiện (坐地铁, 坐飞机, 坐出租车) luôn dùng 坐 (2 chữ 人 ngồi trên 土 đất!).",
  },
  {
    id: "ht-4",
    hsk: 1,
    sentenceBefore: "妈妈正在厨房",
    sentenceAfter: "晚饭。",
    viMeaning: "Mẹ đang LÀM (nấu) bữa tối trong bếp.",
    targetPinyinPlain: "zuo",
    targetPinyinDisplay: "zuò",
    candidates: [
      { hanzi: "坐", pinyin: "zuò", meaning: "ngồi" },
      { hanzi: "做", pinyin: "zuò", meaning: "làm / nấu" },
      { hanzi: "左", pinyin: "zuǒ", meaning: "bên trái" },
    ],
    correctHanzi: "做",
    explanation: "做饭 (nấu cơm), 做事 (làm việc) dùng chữ 做.",
  },
  {
    id: "ht-5",
    hsk: 1,
    sentenceBefore: "这是我姐姐，",
    sentenceAfter: "是一名医生。",
    viMeaning: "Đây là chị gái tôi, CHỊ ẤY là một bác sĩ.",
    targetPinyinPlain: "ta",
    targetPinyinDisplay: "tā",
    candidates: [
      { hanzi: "他", pinyin: "tā", meaning: "anh ấy (nam)" },
      { hanzi: "她", pinyin: "tā", meaning: "cô ấy / chị ấy (nữ)" },
      { hanzi: "它", pinyin: "tā", meaning: "nó (vật/động vật)" },
    ],
    correctHanzi: "她",
    explanation: "Đều đọc là tā, nhưng chỉ nữ giới (姐姐) dùng 她 có bộ Nữ 女 ở bên trái!",
  },
  {
    id: "ht-6",
    hsk: 1,
    sentenceBefore: "我想去超市",
    sentenceAfter: "两斤苹果。",
    viMeaning: "Tôi muốn đi siêu thị MUA 2 cân táo.",
    targetPinyinPlain: "mai",
    targetPinyinDisplay: "mǎi",
    candidates: [
      { hanzi: "买", pinyin: "mǎi", meaning: "mua" },
      { hanzi: "卖", pinyin: "mài", meaning: "bán (có thêm chữ 十 trên đầu!)" },
      { hanzi: "麦", pinyin: "mài", meaning: "lúa mì" },
    ],
    correctHanzi: "买",
    explanation: "Mẹo nhớ: 买 (mua — không có dấu + trên đầu), 卖 (bán — mang hàng ra bán thêm chữ 十 ở trên).",
  },
  {
    id: "ht-7",
    hsk: 2,
    sentenceBefore: "你的汉字写",
    sentenceAfter: "真漂亮！",
    viMeaning: "Chữ Hán của bạn viết thật đẹp!",
    targetPinyinPlain: "de",
    targetPinyinDisplay: "de",
    candidates: [
      { hanzi: "的", pinyin: "de", meaning: "đứng trước danh từ" },
      { hanzi: "得", pinyin: "de", meaning: "đứng sau động từ (bổ ngữ)" },
      { hanzi: "地", pinyin: "de", meaning: "đứng trước động từ" },
    ],
    correctHanzi: "得",
    explanation: "Đứng sau động từ 写 (viết) để khen mức độ 真漂亮 dùng 得!",
  },
  {
    id: "ht-8",
    hsk: 2,
    sentenceBefore: "同学们都在认真",
    sentenceAfter: "复习功课。",
    viMeaning: "Các bạn học đều đang ôn bài một cách nghiêm túc.",
    targetPinyinPlain: "de",
    targetPinyinDisplay: "de",
    candidates: [
      { hanzi: "的", pinyin: "de", meaning: "đứng trước danh từ" },
      { hanzi: "得", pinyin: "de", meaning: "đứng sau động từ" },
      { hanzi: "地", pinyin: "de", meaning: "Tính từ + 地 + Động từ" },
    ],
    correctHanzi: "地",
    explanation: "Nối tính từ 认真 phía TRƯỚC động từ 复习 dùng 地 (Thổ Địa)!",
  },
  {
    id: "ht-9",
    hsk: 2,
    sentenceBefore: "明天下午我",
    sentenceAfter: "家看父母。",
    viMeaning: "Chiều mai tôi VỀ nhà thăm bố mẹ.",
    targetPinyinPlain: "hui",
    targetPinyinDisplay: "huí",
    candidates: [
      { hanzi: "会", pinyin: "huì", meaning: "biết / sẽ" },
      { hanzi: "回", pinyin: "huí", meaning: "quay về / trở lại" },
      { hanzi: "灰", pinyin: "huī", meaning: "màu xám / tro" },
    ],
    correctHanzi: "回",
    explanation: "回家 (về nhà), 回国 (về nước) dùng 回 (thanh 2, hình hai ô vuông lồng nhau như quay về tổ).",
  },
  {
    id: "ht-10",
    hsk: 2,
    sentenceBefore: "请问，洗手间在",
    sentenceAfter: "儿？",
    viMeaning: "Xin hỏi, nhà vệ sinh ở ĐÂU ạ?",
    targetPinyinPlain: "na",
    targetPinyinDisplay: "nǎ",
    candidates: [
      { hanzi: "那", pinyin: "nà", meaning: "kia / đó" },
      { hanzi: "哪", pinyin: "nǎ", meaning: "nào / đâu (có bộ Khẩu 口 để hỏi!)" },
      { hanzi: "拿", pinyin: "ná", meaning: "cầm / lấy" },
    ],
    correctHanzi: "哪",
    explanation: "Mẹo cực hay: 哪 (hỏi ở đâu/nào) có bộ Khẩu 口 ở bên trái vì phải mở miệng ra hỏi!",
  },
  {
    id: "ht-11",
    hsk: 3,
    sentenceBefore: "今天会议",
    sentenceAfter: "里有很多同事。",
    viMeaning: "Trong PHÒNG họp hôm nay có rất nhiều đồng nghiệp.",
    targetPinyinPlain: "shi",
    targetPinyinDisplay: "shì",
    candidates: [
      { hanzi: "是", pinyin: "shì", meaning: "là" },
      { hanzi: "事", pinyin: "shì", meaning: "sự việc" },
      { hanzi: "室", pinyin: "shì", meaning: "căn phòng (có mái nhà 宀!)" },
    ],
    correctHanzi: "室",
    explanation: "会议室 (phòng họp), 教室 (lớp học), 办公室 (văn phòng) đều dùng 室 (có bộ Miên 宀 là mái nhà).",
  },
  {
    id: "ht-12",
    hsk: 3,
    sentenceBefore: "请问您",
    sentenceAfter: "要冰的还是热的？",
    viMeaning: "Xin hỏi quý khách MUỐN uống lạnh hay nóng?",
    targetPinyinPlain: "xiang",
    targetPinyinDisplay: "xiǎng",
    candidates: [
      { hanzi: "想", pinyin: "xiǎng", meaning: "muốn / nhớ / nghĩ (có bộ Tâm 心)" },
      { hanzi: "像", pinyin: "xiàng", meaning: "giống như" },
      { hanzi: "向", pinyin: "xiàng", meaning: "hướng về" },
    ],
    correctHanzi: "想",
    explanation: "想 (muốn, nhớ, nghĩ) có bộ Tâm 心 ở dưới — mọi suy nghĩ mong muốn đều từ trái tim!",
  },
];

/**
 * 12 bài Nghe Chép Chính Tả giọng Neural (HSK 1–3) — hỗ trợ ghép khối từ hoặc tự gõ!
 */
export const DICTATION_SENTENCES: DictationSentenceItem[] = [
  {
    id: "dic-1",
    hsk: 1,
    topic: "Chào hỏi",
    hanzi: "你好，我来自越南。",
    pinyin: "Nǐ hǎo, wǒ láizì Yuènán.",
    vi: "Xin chào, tôi đến từ Việt Nam.",
    chunks: ["你好，", "我", "来自", "越南。"],
  },
  {
    id: "dic-2",
    hsk: 1,
    topic: "Gọi đồ uống",
    hanzi: "我要一杯少糖珍珠奶茶。",
    pinyin: "Wǒ yào yì bēi shǎotáng zhēnzhū nǎichá.",
    vi: "Tôi muốn một ly trà sữa trân châu ít đường.",
    chunks: ["我要", "一杯", "少糖", "珍珠奶茶。"],
  },
  {
    id: "dic-3",
    hsk: 1,
    topic: "Hỏi giá",
    hanzi: "请问这个一共多少钱？",
    pinyin: "Qǐngwèn zhège yígòng duōshao qián?",
    vi: "Xin hỏi cái này tổng cộng bao nhiêu tiền?",
    chunks: ["请问", "这个", "一共", "多少钱？"],
  },
  {
    id: "dic-4",
    hsk: 1,
    topic: "Gia đình",
    hanzi: "我家有四口人。",
    pinyin: "Wǒ jiā yǒu sì kǒu rén.",
    vi: "Nhà tôi có 4 người.",
    chunks: ["我家", "有", "四口", "人。"],
  },
  {
    id: "dic-5",
    hsk: 2,
    topic: "Hỏi đường",
    hanzi: "请问地铁站在哪儿？",
    pinyin: "Qǐngwèn dìtiězhàn zài nǎr?",
    vi: "Xin hỏi ga tàu điện ngầm ở đâu?",
    chunks: ["请问", "地铁站", "在", "哪儿？"],
  },
  {
    id: "dic-6",
    hsk: 2,
    topic: "Giao tiếp",
    hanzi: "对不起，请说慢一点儿。",
    pinyin: "Duìbuqǐ, qǐng shuō màn yìdiǎnr.",
    vi: "Xin lỗi, xin hãy nói chậm một chút.",
    chunks: ["对不起，", "请", "说慢", "一点儿。"],
  },
  {
    id: "dic-7",
    hsk: 2,
    topic: "So sánh",
    hanzi: "今天比昨天凉快多了。",
    pinyin: "Jīntiān bǐ zuótiān liángkuai duō le.",
    vi: "Hôm nay mát hơn hôm qua nhiều.",
    chunks: ["今天", "比", "昨天", "凉快多了。"],
  },
  {
    id: "dic-8",
    hsk: 2,
    topic: "Kinh nghiệm",
    hanzi: "我去过北京和上海。",
    pinyin: "Wǒ qùguo Běijīng hé Shànghǎi.",
    vi: "Tôi đã từng đi Bắc Kinh và Thượng Hải.",
    chunks: ["我", "去过", "北京", "和上海。"],
  },
  {
    id: "dic-9",
    hsk: 3,
    topic: "Câu chữ 把",
    hanzi: "请把护照放进包里。",
    pinyin: "Qǐng bǎ hùzhào fàngjìn bāo lǐ.",
    vi: "Xin hãy cất hộ chiếu vào trong túi.",
    chunks: ["请", "把护照", "放进", "包里。"],
  },
  {
    id: "dic-10",
    hsk: 3,
    topic: "Học tập",
    hanzi: "只要每天练习就会进步。",
    pinyin: "Zhǐyào měitiān liànxí jiù huì jìnbù.",
    vi: "Chỉ cần luyện tập mỗi ngày thì sẽ tiến bộ.",
    chunks: ["只要", "每天练习", "就会", "进步。"],
  },
  {
    id: "dic-11",
    hsk: 3,
    topic: "Công việc",
    hanzi: "虽然很忙但是很有收获。",
    pinyin: "Suīrán hěn máng dànshì hěn yǒu shōuhuò.",
    vi: "Tuy rất bận nhưng thu hoạch được rất nhiều.",
    chunks: ["虽然", "很忙", "但是", "很有收获。"],
  },
  {
    id: "dic-12",
    hsk: 3,
    topic: "Chúc mừng",
    hanzi: "祝你身体健康万事如意！",
    pinyin: "Zhù nǐ shēntǐ jiànkāng wàn shì rú yì!",
    vi: "Chúc bạn sức khỏe dồi dào, vạn sự như ý!",
    chunks: ["祝你", "身体健康", "万事", "如意！"],
  },
];
