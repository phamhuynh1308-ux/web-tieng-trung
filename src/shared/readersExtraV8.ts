import type { ReadingPassage, ReadingSentence, ReadingToken } from "./types";

type TokTuple = [hanzi: string, pinyin?: string, hanViet?: string, vi?: string];

function makeSentence(
  tuples: TokTuple[],
  fullPinyin: string,
  fullVi: string
): ReadingSentence {
  const tokens: ReadingToken[] = tuples.map(([hanzi, pinyin, hanViet, vi]) => {
    if (!pinyin && !vi) {
      return { hanzi, isPunctuation: true };
    }
    return { hanzi, pinyin, hanViet, vi };
  });
  return {
    tokens,
    fullHanzi: tuples.map((t) => t[0]).join(""),
    fullPinyin,
    fullVi,
  };
}

/**
 * 12 truyện đọc phân cấp bổ sung (4 HSK 1 + 4 HSK 2 + 4 HSK 3)
 * Nâng tổng kho Graded Readers lên 24 bài (8 HSK 1 · 8 HSK 2 · 8 HSK 3)
 */
export const V8_EXTRA_READING_PASSAGES: ReadingPassage[] = [
  // ==================== HSK 1 (4 bài mới → tổng 8 bài HSK 1) ====================
  {
    id: "passage-hsk1-v8-1",
    hsk: 1,
    title: "Bữa sáng của tôi",
    titleHanzi: "我的早饭",
    topic: "Ẩm thực & Đời sống",
    readMinutes: 2,
    sentences: [
      makeSentence(
        [
          ["每天", "měitiān", "MỖI THIÊN", "mỗi ngày"],
          ["早上", "zǎoshang", "TẢO THƯỢNG", "buổi sáng"],
          ["七点", "qī diǎn", "THẤT ĐIỂM", "7 giờ"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["起床", "qǐchuáng", "KHỞI SÀNG", "thức dậy"],
          ["。"],
        ],
        "Měitiān zǎoshang qī diǎn, wǒ qǐchuáng.",
        "Mỗi sáng 7 giờ tôi thức dậy."
      ),
      makeSentence(
        [
          ["妈妈", "māma", "MAMA", "mẹ"],
          ["在", "zài", "TẠI", "ở"],
          ["家", "jiā", "GIA", "nhà"],
          ["做", "zuò", "TÁC", "làm, nấu"],
          ["早饭", "zǎofàn", "TẢO PHẠN", "bữa sáng"],
          ["。"],
        ],
        "Māma zài jiā zuò zǎofàn.",
        "Mẹ nấu bữa sáng ở nhà."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["吃", "chī", "NGẬT", "ăn"],
          ["两个", "liǎng gè", "LƯỠNG CÁ", "hai cái"],
          ["包子", "bāozi", "BAO TỬ", "bánh bao"],
          ["，"],
          ["喝", "hē", "HÁT", "uống"],
          ["一杯", "yì bēi", "NHẤT BÔI", "một ly"],
          ["热", "rè", "NHIỆT", "nóng"],
          ["牛奶", "niúnǎi", "NGƯU NÃI", "sữa bò"],
          ["。"],
        ],
        "Wǒ chī liǎng gè bāozi, hē yì bēi rè niúnǎi.",
        "Tôi ăn hai cái bánh bao và uống một ly sữa nóng."
      ),
      makeSentence(
        [
          ["吃", "chī", "NGẬT", "ăn"],
          ["完", "wán", "HOÀN", "xong"],
          ["早饭", "zǎofàn", "TẢO PHẠN", "bữa sáng"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["高兴", "gāoxìng", "CAO HỨNG", "vui vẻ"],
          ["地", "de", "ĐỊA", "một cách"],
          ["去", "qù", "KHỨ", "đi"],
          ["学校", "xuéxiào", "HỌC HIỆU", "trường học"],
          ["。"],
        ],
        "Chīwán zǎofàn, wǒ gāoxìng de qù xuéxiào.",
        "Ăn sáng xong, tôi vui vẻ đến trường."
      ),
    ],
    questions: [
      {
        id: "q-h1v8-1a",
        question: "Nhân vật 'tôi' ăn gì vào bữa sáng?",
        options: ["Mì bò và trà", "Hai cái bánh bao và sữa nóng", "Cơm chiên", "Bánh mì và cà phê"],
        correctIndex: 1,
        explanation: "Câu 3 nói '我吃两个包子，喝一杯热牛奶' (ăn 2 bánh bao, uống 1 ly sữa nóng).",
      },
      {
        id: "q-h1v8-1b",
        question: "Ăn sáng xong nhân vật 'tôi' đi đâu?",
        options: ["Đi siêu thị", "Đi bệnh viện", "Đi học ở trường", "Đi công viên"],
        correctIndex: 2,
        explanation: "Câu cuối: '去学校' (đi đến trường học).",
      },
    ],
  },
  {
    id: "passage-hsk1-v8-2",
    hsk: 1,
    title: "Đi siêu thị mua hoa quả",
    titleHanzi: "去超市买水果",
    topic: "Mua sắm",
    readMinutes: 2,
    sentences: [
      makeSentence(
        [
          ["今天", "jīntiān", "KIM THIÊN", "hôm nay"],
          ["下午", "xiàwǔ", "HẠ NGỌ", "buổi chiều"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["和", "hé", "HÒA", "và"],
          ["姐姐", "jiějie", "TỶ TỶ", "chị gái"],
          ["去", "qù", "KHỨ", "đi"],
          ["超市", "chāoshì", "SIÊU THỊ", "siêu thị"],
          ["。"],
        ],
        "Jīntiān xiàwǔ, wǒ hé jiějie qù chāoshì.",
        "Chiều nay tôi và chị gái đi siêu thị."
      ),
      makeSentence(
        [
          ["超市", "chāoshì", "SIÊU THỊ", "siêu thị"],
          ["里", "lǐ", "LÝ", "bên trong"],
          ["的", "de", "ĐÍCH", "của"],
          ["水果", "shuǐguǒ", "THỦY QUẢ", "hoa quả"],
          ["很", "hěn", "NGẬN", "rất"],
          ["新鲜", "xīnxiān", "TÂN TIÊN", "tươi ngon"],
          ["。"],
        ],
        "Chāoshì lǐ de shuǐguǒ hěn xīnxiān.",
        "Hoa quả trong siêu thị rất tươi."
      ),
      makeSentence(
        [
          ["姐姐", "jiějie", "TỶ TỶ", "chị gái"],
          ["买", "mǎi", "MÃI", "mua"],
          ["了", "le", "LIỄU", "đã"],
          ["五个", "wǔ gè", "NGŨ CÁ", "năm quả"],
          ["红", "hóng", "HỒNG", "đỏ"],
          ["苹果", "píngguǒ", "BÌNH QUẢ", "táo"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["买", "mǎi", "MÃI", "mua"],
          ["了", "le", "LIỄU", "đã"],
          ["西瓜", "xīguā", "TÂY QUA", "dưa hấu"],
          ["。"],
        ],
        "Jiějie mǎi le wǔ gè hóng píngguǒ, wǒ mǎi le xīguā.",
        "Chị gái mua 5 quả táo đỏ, tôi mua dưa hấu."
      ),
      makeSentence(
        [
          ["一共", "yígòng", "NHẤT CỘNG", "tổng cộng"],
          ["三十", "sānshí", "TAM THẬP", "30"],
          ["块", "kuài", "KHOÁI", "tệ"],
          ["钱", "qián", "TIỀN", "tiền"],
          ["，"],
          ["很", "hěn", "NGẬN", "rất"],
          ["便宜", "piányi", "TIỆN NGHI", "rẻ"],
          ["！"],
        ],
        "Yígòng sānshí kuài qián, hěn piányi!",
        "Tổng cộng 30 tệ, rất rẻ!"
      ),
    ],
    questions: [
      {
        id: "q-h1v8-2a",
        question: "Hai chị em mua hết bao nhiêu tiền?",
        options: ["15 tệ", "20 tệ", "30 tệ", "50 tệ"],
        correctIndex: 2,
        explanation: "Câu cuối: '一共三十块钱' (tổng cộng 30 tệ).",
      },
      {
        id: "q-h1v8-2b",
        question: "Chị gái đã mua loại quả nào?",
        options: ["Dưa hấu", "5 quả táo đỏ", "Chuối", "Nho"],
        correctIndex: 1,
        explanation: "'姐姐买了五个红苹果' — chị gái mua 5 quả táo đỏ.",
      },
    ],
  },
  {
    id: "passage-hsk1-v8-3",
    hsk: 1,
    title: "Cuối tuần ở công viên",
    titleHanzi: "周末在公园",
    topic: "Giải trí & Thiên nhiên",
    readMinutes: 2,
    sentences: [
      makeSentence(
        [
          ["星期天", "xīngqītiān", "TINH KỲ THIÊN", "Chủ Nhật"],
          ["天气", "tiānqì", "THIÊN KHÍ", "thời tiết"],
          ["很", "hěn", "NGẬN", "rất"],
          ["好", "hǎo", "HẢO", "đẹp"],
          ["，"],
          ["不冷", "bù lěng", "BẤT LÃNH", "không lạnh"],
          ["也", "yě", "DÃ", "cũng"],
          ["不热", "bú rè", "BẤT NHIỆT", "không nóng"],
          ["。"],
        ],
        "Xīngqītiān tiānqì hěn hǎo, bù lěng yě bú rè.",
        "Chủ Nhật thời tiết rất đẹp, không lạnh cũng không nóng."
      ),
      makeSentence(
        [
          ["公园", "gōngyuán", "CÔNG VIÊN", "công viên"],
          ["里", "lǐ", "LÝ", "trong"],
          ["有", "yǒu", "HỮU", "có"],
          ["很多", "hěn duō", "NGẬN ĐA", "rất nhiều"],
          ["老人", "lǎorén", "LÃO NHÂN", "người cao tuổi"],
          ["和", "hé", "HÒA", "và"],
          ["小孩", "xiǎohái", "TIỂU HÀI", "trẻ nhỏ"],
          ["。"],
        ],
        "Gōngyuán lǐ yǒu hěn duō lǎorén hé xiǎohái.",
        "Trong công viên có rất nhiều người lớn tuổi và trẻ nhỏ."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["和", "hé", "HÒA", "cùng"],
          ["朋友", "péngyou", "BẰNG HỮU", "bạn bè"],
          ["一边", "yìbiān", "NHẤT BIÊN", "vừa"],
          ["散步", "sànbù", "TẢN BỘ", "đi dạo"],
          ["，"],
          ["一边", "yìbiān", "NHẤT BIÊN", "vừa"],
          ["聊天", "liáotiān", "LIÊU THIÊN", "trò chuyện"],
          ["。"],
        ],
        "Wǒ hé péngyou yìbiān sànbù, yìbiān liáotiān.",
        "Tôi và bạn vừa đi dạo vừa trò chuyện."
      ),
      makeSentence(
        [
          ["周末", "zhōumò", "CHU MẠT", "cuối tuần"],
          ["真", "zhēn", "CHÂN", "thật sự"],
          ["轻松", "qīngsōng", "KHINH TÙNG", "thoải mái"],
          ["！"],
        ],
        "Zhōumò zhēn qīngsōng!",
        "Cuối tuần thật thoải mái!"
      ),
    ],
    questions: [
      {
        id: "q-h1v8-3a",
        question: "Thời tiết ngày Chủ Nhật như thế nào?",
        options: ["Mưa to", "Rất nóng", "Rất đẹp, không lạnh không nóng", "Có tuyết"],
        correctIndex: 2,
        explanation: "'天气很好，不冷也不热' — thời tiết đẹp, không lạnh cũng không nóng.",
      },
      {
        id: "q-h1v8-3b",
        question: "Tác giả và bạn làm gì ở công viên?",
        options: ["Vừa đi dạo vừa trò chuyện", "Ngủ trưa", "Đọc báo", "Bơi lội"],
        correctIndex: 0,
        explanation: "'一边散步，一边聊天' — vừa đi dạo vừa trò chuyện.",
      },
    ],
  },
  {
    id: "passage-hsk1-v8-4",
    hsk: 1,
    title: "Cô giáo tiếng Trung của tôi",
    titleHanzi: "我的中文老师",
    topic: "Học tập",
    readMinutes: 2,
    sentences: [
      makeSentence(
        [
          ["王老师", "Wáng lǎoshī", "VƯƠNG LÃO SƯ", "cô Vương"],
          ["是", "shì", "THỊ", "là"],
          ["我们", "wǒmen", "NGÃ MÔN", "chúng tôi"],
          ["的", "de", "ĐÍCH", "của"],
          ["中文", "Zhōngwén", "TRUNG VĂN", "tiếng Trung"],
          ["老师", "lǎoshī", "LÃO SƯ", "giáo viên"],
          ["。"],
        ],
        "Wáng lǎoshī shì wǒmen de Zhōngwén lǎoshī.",
        "Cô Vương là cô giáo tiếng Trung của chúng tôi."
      ),
      makeSentence(
        [
          ["她", "tā", "THA", "cô ấy"],
          ["今年", "jīnnián", "KIM NIÊN", "năm nay"],
          ["三十", "sānshí", "TAM THẬP", "30"],
          ["岁", "suì", "TUẾ", "tuổi"],
          ["，"],
          ["非常", "fēicháng", "PHI THƯỜNG", "vô cùng"],
          ["热情", "rèqíng", "NHIỆT TÌNH", "nhiệt tình"],
          ["。"],
        ],
        "Tā jīnnián sānshí suì, fēicháng rèqíng.",
        "Năm nay cô 30 tuổi, vô cùng nhiệt tình."
      ),
      makeSentence(
        [
          ["上课", "shàngkè", "THƯỢNG KHÓA", "lên lớp"],
          ["时", "shí", "THỜI", "lúc"],
          ["，"],
          ["她", "tā", "THA", "cô ấy"],
          ["教", "jiāo", "GIÁO", "dạy"],
          ["我们", "wǒmen", "NGÃ MÔN", "chúng tôi"],
          ["发", "fā", "PHÁT", "phát âm"],
          ["四个", "sì gè", "TỨ CÁ", "bốn"],
          ["声调", "shēngdiào", "THANH ĐIỆU", "thanh điệu"],
          ["。"],
        ],
        "Shàngkè shí, tā jiāo wǒmen fā sì gè shēngdiào.",
        "Lúc lên lớp, cô dạy chúng tôi phát âm 4 thanh điệu."
      ),
      makeSentence(
        [
          ["大家", "dàjiā", "ĐẠI GIA", "mọi người"],
          ["都", "dōu", "ĐÔ", "đều"],
          ["很", "hěn", "NGẬN", "rất"],
          ["喜欢", "xǐhuan", "HỈ HOAN", "thích"],
          ["她", "tā", "THA", "cô ấy"],
          ["的", "de", "ĐÍCH", "của"],
          ["课", "kè", "KHÓA", "tiết học"],
          ["。"],
        ],
        "Dàjiā dōu hěn xǐhuan tā de kè.",
        "Mọi người đều rất thích tiết học của cô."
      ),
    ],
    questions: [
      {
        id: "q-h1v8-4a",
        question: "Cô Vương năm nay bao nhiêu tuổi?",
        options: ["25 tuổi", "30 tuổi", "40 tuổi", "22 tuổi"],
        correctIndex: 1,
        explanation: "'她今年三十岁' — năm nay cô 30 tuổi.",
      },
      {
        id: "q-h1v8-4b",
        question: "Trên lớp cô dạy học sinh điều gì?",
        options: ["Nấu ăn", "Phát âm 4 thanh điệu", "Hát nhạc Anh", "Vẽ tranh"],
        correctIndex: 1,
        explanation: "'教我们发四个声调' — dạy chúng tôi phát âm 4 thanh điệu.",
      },
    ],
  },

  // ==================== HSK 2 (4 bài mới → tổng 8 bài HSK 2) ====================
  {
    id: "passage-hsk2-v8-1",
    hsk: 2,
    title: "Lần đầu đi tàu cao tốc",
    titleHanzi: "第一次坐高铁",
    topic: "Giao thông & Du lịch",
    readMinutes: 3,
    sentences: [
      makeSentence(
        [
          ["上个月", "shàng gè yuè", "THƯỢNG CÁ NGUYỆT", "tháng trước"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["第一次", "dì-yī cì", "ĐỆ NHẤT THỨ", "lần đầu tiên"],
          ["从", "cóng", "TÒNG", "từ"],
          ["北京", "Běijīng", "BẮC KINH", "Bắc Kinh"],
          ["坐", "zuò", "TỌA", "ngồi, đi"],
          ["高铁", "gāotiě", "CAO THIẾT", "tàu cao tốc"],
          ["去", "qù", "KHỨ", "đến"],
          ["上海", "Shànghǎi", "THƯỢNG HẢI", "Thượng Hải"],
          ["。"],
        ],
        "Shàng gè yuè, wǒ dì-yī cì cóng Běijīng zuò gāotiě qù Shànghǎi.",
        "Tháng trước, lần đầu tiên tôi đi tàu cao tốc từ Bắc Kinh đến Thượng Hải."
      ),
      makeSentence(
        [
          ["高铁", "gāotiě", "CAO THIẾT", "tàu cao tốc"],
          ["比", "bǐ", "TỶ", "so với"],
          ["普通", "pǔtōng", "PHỔ THÔNG", "thông thường"],
          ["火车", "huǒchē", "HỎA XA", "tàu hỏa"],
          ["快", "kuài", "KHOÁI", "nhanh"],
          ["多了", "duō le", "ĐA LIỄU", "hơn nhiều"],
          ["，"],
          ["车厢", "chēxiāng", "XA TƯƠNG", "toa tàu"],
          ["又", "yòu", "HỰU", "vừa"],
          ["干净", "gānjìng", "CAN TỊNH", "sạch sẽ"],
          ["又", "yòu", "HỰU", "vừa"],
          ["安静", "ānjìng", "AN TĨNH", "yên tĩnh"],
          ["。"],
        ],
        "Gāotiě bǐ pǔtōng huǒchē kuài duō le, chēxiāng yòu gānjìng yòu ānjìng.",
        "Tàu cao tốc nhanh hơn tàu thường nhiều, toa tàu vừa sạch vừa yên tĩnh."
      ),
      makeSentence(
        [
          ["只", "zhǐ", "CHỈ", "chỉ"],
          ["用", "yòng", "DỤNG", "mất, dùng"],
          ["了", "le", "LIỄU", "đã"],
          ["四个半", "sì gè bàn", "TỨ CÁ BÁN", "4 rưỡi"],
          ["小时", "xiǎoshí", "TIỂU THỜI", "tiếng đồng hồ"],
          ["就", "jiù", "TỰU", "đã"],
          ["到", "dào", "ĐÁO", "tới"],
          ["了", "le", "LIỄU", "rồi"],
          ["。"],
        ],
        "Zhǐ yòng le sì gè bàn xiǎoshí jiù dào le.",
        "Chỉ mất 4 tiếng rưỡi là đã tới nơi."
      ),
      makeSentence(
        [
          ["在", "zài", "TẠI", "trên"],
          ["车上", "chēshàng", "XA THƯỢNG", "trên tàu"],
          ["还", "hái", "HOÀN", "còn"],
          ["可以", "kěyǐ", "KHẢ DĨ", "có thể"],
          ["看", "kàn", "KHÁN", "ngắm"],
          ["窗外", "chuāngwài", "SONG NGOẠI", "ngoài cửa sổ"],
          ["的", "de", "ĐÍCH", "của"],
          ["风景", "fēngjǐng", "PHONG CẢNH", "phong cảnh"],
          ["，"],
          ["真", "zhēn", "CHÂN", "thật"],
          ["舒服", "shūfu", "THƯ PHỤC", "thoải mái"],
          ["！"],
        ],
        "Zài chēshàng hái kěyǐ kàn chuāngwài de fēngjǐng, zhēn shūfu!",
        "Trên tàu còn có thể ngắm phong cảnh ngoài cửa sổ, thật dễ chịu!"
      ),
    ],
    questions: [
      {
        id: "q-h2v8-1a",
        question: "Đi tàu cao tốc từ Bắc Kinh tới Thượng Hải mất bao lâu?",
        options: ["2 tiếng", "4 tiếng rưỡi", "8 tiếng", "12 tiếng"],
        correctIndex: 1,
        explanation: "'只用了四个半小时就到了' — chỉ mất 4 tiếng rưỡi.",
      },
      {
        id: "q-h2v8-1b",
        question: "Tác giả miêu tả toa tàu cao tốc thế nào?",
        options: ["Rất ồn ào", "Vừa sạch sẽ vừa yên tĩnh", "Rất chật", "Rất cũ"],
        correctIndex: 1,
        explanation: "'车厢又干净又安静' — toa tàu vừa sạch vừa yên tĩnh.",
      },
    ],
  },
  {
    id: "passage-hsk2-v8-2",
    hsk: 2,
    title: "Quán cà phê ngày mưa",
    titleHanzi: "雨天的咖啡馆",
    topic: "Đời sống",
    readMinutes: 3,
    sentences: [
      makeSentence(
        [
          ["今天", "jīntiān", "KIM THIÊN", "hôm nay"],
          ["下午", "xiàwǔ", "HẠ NGỌ", "buổi chiều"],
          ["突然", "tūrán", "ĐỘT NHIÊN", "đột nhiên"],
          ["下起", "xiàqǐ", "HẠ KHỞI", "bắt đầu rơi"],
          ["大雨", "dàyǔ", "ĐẠI VŨ", "mưa lớn"],
          ["。"],
        ],
        "Jīntiān xiàwǔ tūrán xiàqǐ dàyǔ.",
        "Chiều nay trời đột nhiên đổ mưa to."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["忘", "wàng", "VONG", "quên"],
          ["带", "dài", "ĐỚI", "mang"],
          ["雨伞", "yǔsǎn", "VŨ TẢN", "ô che mưa"],
          ["了", "le", "LIỄU", "rồi"],
          ["，"],
          ["只好", "zhǐhǎo", "CHỈ HẢO", "đành phải"],
          ["走进", "zǒujìn", "TẨU TIẾN", "bước vào"],
          ["路边", "lùbiān", "LỘ BIÊN", "bên đường"],
          ["的", "de", "ĐÍCH", "của"],
          ["咖啡馆", "kāfēiguǎn", "CA PHÊ QUÁN", "quán cà phê"],
          ["。"],
        ],
        "Wǒ wàng dài yǔsǎn le, zhǐhǎo zǒujìn lùbiān de kāfēiguǎn.",
        "Tôi quên mang ô nên đành bước vào quán cà phê ven đường."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["点", "diǎn", "ĐIỂM", "gọi món"],
          ["了", "le", "LIỄU", "đã"],
          ["一杯", "yì bēi", "NHẤT BÔI", "một ly"],
          ["热拿铁", "rè nátiě", "NHIỆT NA THIẾT", "latte nóng"],
          ["，"],
          ["顺便", "shùnbiàn", "THUẬN TIỆN", "tiện thể"],
          ["复习", "fùxí", "PHỤC TẬP", "ôn tập"],
          ["了", "le", "LIỄU", "đã"],
          ["二十个", "èrshí gè", "NHỊ THẬP CÁ", "20"],
          ["生词", "shēngcí", "SINH TỪ", "từ mới"],
          ["。"],
        ],
        "Wǒ diǎn le yì bēi rè nátiě, shùnbiàn fùxí le èrshí gè shēngcí.",
        "Tôi gọi một ly latte nóng, tiện thể ôn luôn 20 từ mới."
      ),
      makeSentence(
        [
          ["雨", "yǔ", "VŨ", "mưa"],
          ["停", "tíng", "ĐÌNH", "tạnh"],
          ["的", "de", "ĐÍCH", "lúc"],
          ["时候", "shíhou", "THỜI HẬU", "khi"],
          ["，"],
          ["空气", "kōngqì", "KHÔNG KHÍ", "không khí"],
          ["特别", "tèbié", "ĐẶC BIỆT", "đặc biệt"],
          ["清新", "qīngxīn", "THANH TÂN", "trong lành"],
          ["。"],
        ],
        "Yǔ tíng de shíhou, kōngqì tèbié qīngxīn.",
        "Lúc mưa tạnh, không khí đặc biệt trong lành."
      ),
    ],
    questions: [
      {
        id: "q-h2v8-2a",
        question: "Tại sao tác giả lại vào quán cà phê?",
        options: ["Hẹn gặp bạn", "Trời mưa to mà quên mang ô", "Đi phỏng vấn", "Muốn ăn cơm"],
        correctIndex: 1,
        explanation: "'突然下起大雨…我忘带雨伞了' — mưa to bất ngờ và quên mang ô.",
      },
      {
        id: "q-h2v8-2b",
        question: "Trong quán cà phê tác giả đã làm gì?",
        options: ["Ngủ một giấc", "Uống latte nóng và ôn 20 từ mới", "Chơi game", "Gọi điện"],
        correctIndex: 1,
        explanation: "'点了一杯热拿铁，顺便复习了二十个生词'.",
      },
    ],
  },
  {
    id: "passage-hsk2-v8-3",
    hsk: 2,
    title: "Mua quà sinh nhật cho mẹ",
    titleHanzi: "给妈妈买生日礼物",
    topic: "Gia đình & Mua sắm",
    readMinutes: 3,
    sentences: [
      makeSentence(
        [
          ["明天", "míngtiān", "MINH THIÊN", "ngày mai"],
          ["是", "shì", "THỊ", "là"],
          ["妈妈", "māma", "MAMA", "mẹ"],
          ["的", "de", "ĐÍCH", "của"],
          ["生日", "shēngrì", "SINH NHẬT", "sinh nhật"],
          ["。"],
        ],
        "Míngtiān shì māma de shēngrì.",
        "Ngày mai là sinh nhật mẹ."
      ),
      makeSentence(
        [
          ["下班", "xiàbān", "HẠ BAN", "tan làm"],
          ["以后", "yǐhòu", "DĨ HẬU", "sau khi"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["去", "qù", "KHỨ", "đi"],
          ["商场", "shāngchǎng", "THƯƠNG TRƯỜNG", "trung tâm thương mại"],
          ["给", "gěi", "CẤP", "cho"],
          ["妈妈", "māma", "MAMA", "mẹ"],
          ["挑", "tiāo", "KHIÊU", "chọn lựa"],
          ["礼物", "lǐwù", "LỄ VẬT", "quà tặng"],
          ["。"],
        ],
        "Xiàbān yǐhòu, wǒ qù shāngchǎng gěi māma tiāo lǐwù.",
        "Sau khi tan làm, tôi đến trung tâm thương mại chọn quà cho mẹ."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["买", "mǎi", "MÃI", "mua"],
          ["了", "le", "LIỄU", "đã"],
          ["一条", "yì tiáo", "NHẤT ĐIỀU", "một chiếc"],
          ["红色", "hóngsè", "HỒNG SẮC", "màu đỏ"],
          ["围巾", "wéijīn", "VI CÂN", "khăn quàng cổ"],
          ["，"],
          ["因为", "yīnwèi", "NHÂN VI", "bởi vì"],
          ["冬天", "dōngtiān", "ĐÔNG THIÊN", "mùa đông"],
          ["快", "kuài", "KHOÁI", "sắp"],
          ["到", "dào", "ĐÁO", "tới"],
          ["了", "le", "LIỄU", "rồi"],
          ["。"],
        ],
        "Wǒ mǎi le yì tiáo hóngsè wéijīn, yīnwèi dōngtiān kuài dào le.",
        "Tôi mua một chiếc khăn quàng cổ màu đỏ, vì mùa đông sắp đến rồi."
      ),
      makeSentence(
        [
          ["希望", "xīwàng", "HY VỌNG", "hy vọng"],
          ["妈妈", "māma", "MAMA", "mẹ"],
          ["收到", "shōudào", "THU ĐÁO", "nhận được"],
          ["会", "huì", "HỘI", "sẽ"],
          ["非常", "fēicháng", "PHI THƯỜNG", "vô cùng"],
          ["开心", "kāixīn", "KHAI TÂM", "vui mừng"],
          ["！"],
        ],
        "Xīwàng māma shōudào huì fēicháng kāixīn!",
        "Hy vọng mẹ nhận được sẽ vô cùng vui!"
      ),
    ],
    questions: [
      {
        id: "q-h2v8-3a",
        question: "Tác giả đã mua quà gì cho mẹ?",
        options: ["Một đôi giày", "Một chiếc khăn quàng đỏ", "Một chiếc túi xách", "Một bó hoa"],
        correctIndex: 1,
        explanation: "'买了一条红色围巾' — mua một chiếc khăn quàng cổ màu đỏ.",
      },
      {
        id: "q-h2v8-3b",
        question: "Vì sao tác giả lại chọn món quà đó?",
        options: ["Vì đang giảm giá", "Vì mùa đông sắp đến", "Vì mẹ thích màu xanh", "Vì tiện đường"],
        correctIndex: 1,
        explanation: "'因为冬天快到了' — vì mùa đông sắp tới rồi.",
      },
    ],
  },
  {
    id: "passage-hsk2-v8-4",
    hsk: 2,
    title: "Tập thể dục giúp tôi vui hơn",
    titleHanzi: "运动让我更快乐",
    topic: "Sức khỏe",
    readMinutes: 3,
    sentences: [
      makeSentence(
        [
          ["以前", "yǐqián", "DĨ TIỀN", "trước đây"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["很少", "hěn shǎo", "NGẬN THIỂU", "rất ít"],
          ["运动", "yùndòng", "VẬN ĐỘNG", "tập thể dục"],
          ["，"],
          ["常常", "chángcháng", "THƯỜNG THƯỜNG", "thường xuyên"],
          ["觉得", "juéde", "GIÁC ĐẮC", "cảm thấy"],
          ["累", "lèi", "LỤY", "mệt mỏi"],
          ["。"],
        ],
        "Yǐqián wǒ hěn shǎo yùndòng, chángcháng juéde lèi.",
        "Trước đây tôi rất ít tập thể dục nên thường xuyên thấy mệt."
      ),
      makeSentence(
        [
          ["从", "cóng", "TÒNG", "từ"],
          ["今年", "jīnnián", "KIM NIÊN", "năm nay"],
          ["春天", "chūntiān", "XUÂN THIÊN", "mùa xuân"],
          ["开始", "kāishǐ", "KHAI THỦY", "bắt đầu"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["每天", "měitiān", "MỖI THIÊN", "mỗi ngày"],
          ["跑步", "pǎobù", "BÀO BỘ", "chạy bộ"],
          ["半小时", "bàn xiǎoshí", "BÁN TIỂU THỜI", "nửa tiếng"],
          ["。"],
        ],
        "Cóng jīnnián chūntiān kāishǐ, wǒ měitiān pǎobù bàn xiǎoshí.",
        "Bắt đầu từ mùa xuân năm nay, mỗi ngày tôi chạy bộ nửa tiếng."
      ),
      makeSentence(
        [
          ["现在", "xiànzài", "HIỆN TẠI", "bây giờ"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["不但", "búdàn", "BẤT ĐÃN", "không những"],
          ["睡", "shuì", "THỤY", "ngủ"],
          ["得", "de", "ĐẮC", "được"],
          ["更香", "gèng xiāng", "CÁNH HƯƠNG", "ngon giấc hơn"],
          ["，"],
          ["而且", "érqiě", "NHI THẢ", "mà còn"],
          ["精力", "jīnglì", "TINH LỰC", "năng lượng"],
          ["也", "yě", "DÃ", "cũng"],
          ["更", "gèng", "CÁNH", "càng"],
          ["充沛", "chōngpèi", "SUNG BÁI", "dồi dào"],
          ["。"],
        ],
        "Xiànzài wǒ búdàn shuì de gèng xiāng, érqiě jīnglì yě gèng chōngpèi.",
        "Bây giờ tôi không những ngủ ngon hơn mà tinh thần cũng tràn đầy năng lượng."
      ),
      makeSentence(
        [
          ["健康", "jiànkāng", "KIỆN KHANG", "sức khỏe"],
          ["真的", "zhēnde", "CHÂN ĐÍCH", "thật sự"],
          ["比", "bǐ", "TỶ", "hơn"],
          ["什么", "shénme", "THẬP MA", "bất cứ gì"],
          ["都", "dōu", "ĐÔ", "đều"],
          ["重要", "zhòngyào", "TRỌNG YẾU", "quan trọng"],
          ["。"],
        ],
        "Jiànkāng zhēnde bǐ shénme dōu zhòngyào.",
        "Sức khỏe thật sự quan trọng hơn bất cứ thứ gì."
      ),
    ],
    questions: [
      {
        id: "q-h2v8-4a",
        question: "Mỗi ngày tác giả chạy bộ bao lâu?",
        options: ["10 phút", "Nửa tiếng", "2 tiếng", "1 tiếng rưỡi"],
        correctIndex: 1,
        explanation: "'每天跑步半小时' — chạy bộ nửa tiếng mỗi ngày.",
      },
      {
        id: "q-h2v8-4b",
        question: "Sau khi chạy bộ đều đặn, tác giả thay đổi ra sao?",
        options: ["Ngủ ngon hơn và năng lượng dồi dào hơn", "Bị ốm nhiều hơn", "Ăn ít hơn", "Mệt hơn"],
        correctIndex: 0,
        explanation: "'不但睡得更香，而且精力也更充沛'.",
      },
    ],
  },

  // ==================== HSK 3 (4 bài mới → tổng 8 bài HSK 3) ====================
  {
    id: "passage-hsk3-v8-1",
    hsk: 3,
    title: "Cuộc sống tiện lợi với quét mã điện thoại",
    titleHanzi: "手机扫码的便利生活",
    topic: "Công nghệ & Đời sống",
    readMinutes: 4,
    sentences: [
      makeSentence(
        [
          ["现在", "xiànzài", "HIỆN TẠI", "hiện nay"],
          ["在", "zài", "TẠI", "ở"],
          ["中国", "Zhōngguó", "TRUNG QUỐC", "Trung Quốc"],
          ["，"],
          ["出门", "chūmén", "XUẤT MÔN", "ra ngoài"],
          ["几乎", "jīhū", "CƠ HỒ", "hầu như"],
          ["不用", "búyòng", "BẤT DỤNG", "không cần"],
          ["带", "dài", "ĐỚI", "mang"],
          ["现金", "xiànjīn", "HIỆN KIM", "tiền mặt"],
          ["。"],
        ],
        "Xiànzài zài Zhōngguó, chūmén jīhū búyòng dài xiànjīn.",
        "Hiện nay ở Trung Quốc, ra ngoài hầu như không cần mang tiền mặt."
      ),
      makeSentence(
        [
          ["无论", "wúlùn", "VÔ LUẬN", "bất kể"],
          ["坐", "zuò", "TỌA", "đi"],
          ["地铁", "dìtiě", "ĐỊA THIẾT", "tàu điện ngầm"],
          ["、"],
          ["买", "mǎi", "MÃI", "mua"],
          ["早饭", "zǎofàn", "TẢO PHẠN", "đồ ăn sáng"],
          ["还是", "háishi", "HOÀN THỊ", "hay là"],
          ["逛", "guàng", "CUỐNG", "dạo"],
          ["夜市", "yèshì", "DẠ THỊ", "chợ đêm"],
          ["，"],
          ["只要", "zhǐyào", "CHỈ YẾU", "chỉ cần"],
          ["扫码", "sǎomǎ", "TẢO MÃ", "quét mã"],
          ["就", "jiù", "TỰU", "là"],
          ["能", "néng", "NĂNG", "có thể"],
          ["付款", "fùkuǎn", "PHÓ KHOẢN", "thanh toán"],
          ["。"],
        ],
        "Wúlùn zuò dìtiě, mǎi zǎofàn háishi guàng yèshì, zhǐyào sǎomǎ jiù néng fùkuǎn.",
        "Bất kể đi tàu điện ngầm, mua bữa sáng hay dạo chợ đêm, chỉ cần quét mã là thanh toán được."
      ),
      makeSentence(
        [
          ["不过", "búguò", "BẤT QUÁ", "tuy nhiên"],
          ["，"],
          ["大家", "dàjiā", "ĐẠI GIA", "mọi người"],
          ["最", "zuì", "TỐI", "nhất"],
          ["担心", "dānxīn", "ĐAM TÂM", "lo lắng"],
          ["的", "de", "ĐÍCH", "điều"],
          ["就是", "jiùshì", "TỰU THỊ", "chính là"],
          ["手机", "shǒujī", "THỦ CƠ", "điện thoại"],
          ["没电", "méi diàn", "MỘT ĐIỆN", "hết pin"],
          ["。"],
        ],
        "Búguò, dàjiā zuì dānxīn de jiùshì shǒujī méi diàn.",
        "Tuy nhiên, điều mọi người lo nhất chính là điện thoại hết pin."
      ),
      makeSentence(
        [
          ["所以", "suǒyǐ", "SỞ DĨ", "vì vậy"],
          ["，"],
          ["街上", "jiē shàng", "NHAI THƯỢNG", "ngoài phố"],
          ["到处", "dàochù", "ĐÁO XỨ", "khắp nơi"],
          ["都", "dōu", "ĐÔ", "đều"],
          ["可以", "kěyǐ", "KHẢ DĨ", "có thể"],
          ["借", "jiè", "TÁ", "thuê, mượn"],
          ["共享", "gòngxiǎng", "CỘNG HƯỞNG", "dùng chung"],
          ["充电宝", "chōngdiànbǎo", "SUNG ĐIỆN BẢO", "sạc dự phòng"],
          ["。"],
        ],
        "Suǒyǐ, jiē shàng dàochù dōu kěyǐ jiè gòngxiǎng chōngdiànbǎo.",
        "Vì vậy, ngoài phố khắp nơi đều có thể thuê sạc dự phòng dùng chung."
      ),
    ],
    questions: [
      {
        id: "q-h3v8-1a",
        question: "Điều mọi người lo lắng nhất khi ra ngoài thanh toán bằng điện thoại là gì?",
        options: ["Quên mật khẩu", "Điện thoại hết pin", "Mạng chậm", "Không có thẻ ngân hàng"],
        correctIndex: 1,
        explanation: "'大家最担心的就是手机没电' — lo nhất là điện thoại hết pin.",
      },
      {
        id: "q-h3v8-1b",
        question: "Ngoài phố có dịch vụ gì để giải quyết nỗi lo đó?",
        options: ["Trạm đổi tiền", "Thuê sạc dự phòng dùng chung", "Cửa hàng điện thoại", "Wifi miễn phí"],
        correctIndex: 1,
        explanation: "'到处都可以借共享充电宝' — khắp nơi có thể thuê sạc dự phòng dùng chung.",
      },
    ],
  },
  {
    id: "passage-hsk3-v8-2",
    hsk: 3,
    title: "Bí quyết kiên trì học tiếng Trung",
    titleHanzi: "坚持学中文的秘密",
    topic: "Học tập & Tự phát triển",
    readMinutes: 4,
    sentences: [
      makeSentence(
        [
          ["很多", "hěn duō", "NGẬN ĐA", "rất nhiều"],
          ["朋友", "péngyou", "BẰNG HỮU", "bạn bè"],
          ["问", "wèn", "VẤN", "hỏi"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["，"],
          ["怎么", "zěnme", "CHẨM MA", "làm sao"],
          ["才能", "cáinéng", "TÀI NĂNG", "mới có thể"],
          ["把", "bǎ", "BẢ", "đem"],
          ["中文", "Zhōngwén", "TRUNG VĂN", "tiếng Trung"],
          ["学好", "xuéhǎo", "HỌC HẢO", "học giỏi"],
          ["。"],
        ],
        "Hěn duō péngyou wèn wǒ, zěnme cáinéng bǎ Zhōngwén xuéhǎo.",
        "Rất nhiều bạn hỏi tôi làm sao để học giỏi tiếng Trung."
      ),
      makeSentence(
        [
          ["其实", "qíshí", "KỲ THỰC", "thực ra"],
          ["，"],
          ["关键", "guānjiàn", "QUAN KIỆN", "chìa khóa"],
          ["不在于", "bú zàiyú", "BẤT TẠI Ư", "không nằm ở"],
          ["一天", "yì tiān", "NHẤT THIÊN", "một ngày"],
          ["背", "bèi", "BỐI", "học thuộc"],
          ["多少", "duōshao", "ĐA THIỂU", "bao nhiêu"],
          ["词", "cí", "TỪ", "từ"],
          ["，"],
          ["而在于", "ér zàiyú", "NHI TẠI Ư", "mà nằm ở"],
          ["每天", "měitiān", "MỖI THIÊN", "mỗi ngày"],
          ["坚持", "jiānchí", "KIÊN TRÌ", "kiên trì"],
          ["。"],
        ],
        "Qíshí, guānjiàn bú zàiyú yì tiān bèi duōshao cí, ér zàiyú měitiān jiānchí.",
        "Thực ra chìa khóa không nằm ở việc một ngày thuộc bao nhiêu từ, mà ở sự kiên trì mỗi ngày."
      ),
      makeSentence(
        [
          ["把", "bǎ", "BẢ", "đem"],
          ["错词", "cuòcí", "THÁC TỪ", "từ sai"],
          ["记下来", "jì xiàlái", "KÝ HẠ LAI", "ghi lại"],
          ["反复", "fǎnfù", "PHẢN PHỤC", "lặp đi lặp lại"],
          ["复习", "fùxí", "PHỤC TẬP", "ôn tập"],
          ["，"],
          ["并且", "bìngqiě", "TỊNH THẢ", "đồng thời"],
          ["大声", "dàshēng", "ĐẠI THANH", "to tiếng"],
          ["跟读", "gēndú", "CĂN ĐỘC", "đọc nhại"],
          ["。"],
        ],
        "Bǎ cuòcí jì xiàlái fǎnfù fùxí, bìngqiě dàshēng gēndú.",
        "Ghi lại những từ hay sai để ôn lặp lại, đồng thời đọc nhại thật to."
      ),
      makeSentence(
        [
          ["只要", "zhǐyào", "CHỈ YẾU", "chỉ cần"],
          ["坚持", "jiānchí", "KIÊN TRÌ", "kiên trì"],
          ["三个月", "sān gè yuè", "TAM CÁ NGUYỆT", "3 tháng"],
          ["，"],
          ["你", "nǐ", "NHĨ", "bạn"],
          ["一定", "yídìng", "NHẤT ĐỊNH", "chắc chắn"],
          ["会", "huì", "HỘI", "sẽ"],
          ["发现", "fāxiàn", "PHÁT HIỆN", "nhận ra"],
          ["自己", "zìjǐ", "TỰ KỶ", "bản thân"],
          ["进步", "jìnbù", "TIẾN BỘ", "tiến bộ"],
          ["惊人", "jīngrén", "KINH NHÂN", "đáng kinh ngạc"],
          ["！"],
        ],
        "Zhǐyào jiānchí sān gè yuè, nǐ yídìng huì fāxiàn zìjǐ jìnbù jīngrén!",
        "Chỉ cần kiên trì 3 tháng, bạn chắc chắn sẽ thấy mình tiến bộ đáng kinh ngạc!"
      ),
    ],
    questions: [
      {
        id: "q-h3v8-2a",
        question: "Theo bài đọc, chìa khóa để học giỏi tiếng Trung là gì?",
        options: ["Học 100 từ một ngày rồi nghỉ", "Kiên trì mỗi ngày, ôn từ sai và đọc nhại to", "Chỉ đọc thầm", "Không cần học thanh điệu"],
        correctIndex: 1,
        explanation: "Bài nhấn mạnh '每天坚持', '把错词记下来反复复习', và '大声跟读'.",
      },
      {
        id: "q-h3v8-2b",
        question: "Kiên trì trong bao lâu sẽ thấy tiến bộ rõ rệt?",
        options: ["3 ngày", "3 tháng", "3 năm", "1 tuần"],
        correctIndex: 1,
        explanation: "'只要坚持三个月' — chỉ cần kiên trì 3 tháng.",
      },
    ],
  },
  {
    id: "passage-hsk3-v8-3",
    hsk: 3,
    title: "Bánh trung thu và ánh trăng đêm Rằm",
    titleHanzi: "中秋节的月饼和月亮",
    topic: "Văn hóa truyền thống",
    readMinutes: 4,
    sentences: [
      makeSentence(
        [
          ["农历", "nónglì", "NÔNG LỊCH", "âm lịch"],
          ["八月", "bā yuè", "BÁT NGUYỆT", "tháng 8"],
          ["十五", "shíwǔ", "THẬP NGŨ", "ngày 15"],
          ["是", "shì", "THỊ", "là"],
          ["中国", "Zhōngguó", "TRUNG QUỐC", "Trung Quốc"],
          ["和", "hé", "HÒA", "và"],
          ["越南", "Yuènán", "VIỆT NAM", "Việt Nam"],
          ["的", "de", "ĐÍCH", "của"],
          ["中秋节", "Zhōngqiūjié", "TRUNG THU TIẾT", "Tết Trung Thu"],
          ["。"],
        ],
        "Nónglì bā yuè shíwǔ shì Zhōngguó hé Yuènán de Zhōngqiūjié.",
        "Ngày 15 tháng 8 âm lịch là Tết Trung Thu của Trung Quốc và Việt Nam."
      ),
      makeSentence(
        [
          ["这", "zhè", "GIÁ", "này"],
          ["一天", "yì tiān", "NHẤT THIÊN", "một ngày"],
          ["的", "de", "ĐÍCH", "của"],
          ["月亮", "yuèliang", "NGUYỆT LƯỢNG", "mặt trăng"],
          ["又", "yòu", "HỰU", "vừa"],
          ["圆", "yuán", "VIÊN", "tròn"],
          ["又", "yòu", "HỰU", "vừa"],
          ["亮", "liàng", "LƯỢNG", "sáng"],
          ["，"],
          ["象征", "xiàngzhēng", "TƯỢNG TRƯNG", "tượng trưng cho"],
          ["全家", "quánjiā", "TOÀN GIA", "cả gia đình"],
          ["团圆", "tuányuán", "ĐOÀN VIÊN", "sum họp, đoàn viên"],
          ["。"],
        ],
        "Zhè yì tiān de yuèliang yòu yuán yòu liàng, xiàngzhēng quánjiā tuányuán.",
        "Mặt trăng ngày này vừa tròn vừa sáng, tượng trưng cho sự đoàn viên của cả gia đình."
      ),
      makeSentence(
        [
          ["晚上", "wǎnshang", "VÃN THƯỢNG", "buổi tối"],
          ["，"],
          ["家人", "jiārén", "GIA NHÂN", "người thân"],
          ["坐在一起", "zuò zài yìqǐ", "TỌA TẠI NHẤT KHỞI", "ngồi quây quần"],
          ["喝", "hē", "HÁT", "uống"],
          ["热茶", "rèchá", "NHIỆT TRÀ", "trà nóng"],
          ["、"],
          ["吃", "chī", "NGẬT", "ăn"],
          ["月饼", "yuèbǐng", "NGUYỆT BÍNH", "bánh trung thu"],
          ["、"],
          ["赏月", "shǎngyuè", "THƯỞNG NGUYỆT", "ngắm trăng"],
          ["。"],
        ],
        "Wǎnshang, jiārén zuò zài yìqǐ hē rèchá, chī yuèbǐng, shǎngyuè.",
        "Buổi tối, người thân quây quần bên nhau uống trà nóng, ăn bánh trung thu và ngắm trăng."
      ),
      makeSentence(
        [
          ["虽然", "suīrán", "TUY NHIÊN", "tuy rằng"],
          ["两地", "liǎng dì", "LƯỠNG ĐỊA", "hai nơi"],
          ["风俗", "fēngsú", "PHONG TỤC", "phong tục"],
          ["略有", "lüè yǒu", "LƯỢC HỮU", "hơi có"],
          ["不同", "bùtóng", "BẤT ĐỒNG", "khác nhau"],
          ["，"],
          ["但", "dàn", "ĐÃN", "nhưng"],
          ["温暖", "wēnnuǎn", "ÔN NOÃN", "ấm áp"],
          ["的", "de", "ĐÍCH", "của"],
          ["亲情", "qīnqíng", "THÂN TÌNH", "tình thân"],
          ["完全", "wánquán", "HOÀN TOÀN", "hoàn toàn"],
          ["一样", "yíyàng", "NHẤT DẠNG", "giống nhau"],
          ["。"],
        ],
        "Suīrán liǎng dì fēngsú lüè yǒu bùtóng, dàn wēnnuǎn de qīnqíng wánquán yíyàng.",
        "Tuy phong tục hai nơi hơi khác một chút nhưng tình thân ấm áp thì hoàn toàn giống nhau."
      ),
    ],
    questions: [
      {
        id: "q-h3v8-3a",
        question: "Ánh trăng tròn đêm Trung Thu tượng trưng cho điều gì?",
        options: ["Sự giàu sang", "Gia đình đoàn viên sum họp", "Mùa hè kết thúc", "Chuyến đi xa"],
        correctIndex: 1,
        explanation: "'象征全家团圆' — tượng trưng cho cả gia đình đoàn viên.",
      },
      {
        id: "q-h3v8-3b",
        question: "Buổi tối Trung Thu mọi người thường làm gì cùng nhau?",
        options: ["Uống trà nóng, ăn bánh trung thu và ngắm trăng", "Đi bơi", "Dọn nhà", "Đi học"],
        correctIndex: 0,
        explanation: "'喝热茶、吃月饼、赏月'.",
      },
    ],
  },
  {
    id: "passage-hsk3-v8-4",
    hsk: 3,
    title: "Chuyến du lịch Quế Lâm khó quên",
    titleHanzi: "一次难忘的桂林旅行",
    topic: "Du lịch & Thiên nhiên",
    readMinutes: 4,
    sentences: [
      makeSentence(
        [
          ["人们", "rénmen", "NHÂN MÔN", "người ta"],
          ["常说", "cháng shuō", "THƯỜNG THUYẾT", "thường nói"],
          ["“"],
          ["桂林", "Guìlín", "QUẾ LÂM", "Quế Lâm"],
          ["山水", "shānshuǐ", "SƠN THỦY", "non nước"],
          ["甲天下", "jiǎ tiānxià", "GIÁP THIÊN HẠ", "đẹp nhất thiên hạ"],
          ["”"],
          ["。"],
        ],
        "Rénmen cháng shuō 'Guìlín shānshuǐ jiǎ tiānxià'.",
        "Người ta thường nói 'Non nước Quế Lâm đẹp nhất thiên hạ'."
      ),
      makeSentence(
        [
          ["去年", "qùnián", "KHỨ NIÊN", "năm ngoái"],
          ["秋天", "qiūtiān", "THU THIÊN", "mùa thu"],
          ["，"],
          ["我", "wǒ", "NGÃ", "tôi"],
          ["终于", "zhōngyú", "CHUNG Ư", "cuối cùng"],
          ["有", "yǒu", "HỮU", "có"],
          ["机会", "jīhuì", "CƠ HỘI", "cơ hội"],
          ["坐船", "zuòchuán", "TỌA THUYỀN", "đi thuyền"],
          ["游览", "yóulǎn", "DU LÃM", "du ngoạn"],
          ["漓江", "Líjiāng", "LY GIANG", "sông Ly"],
          ["。"],
        ],
        "Qùnián qiūtiān, wǒ zhōngyú yǒu jīhuì zuòchuán yóulǎn Líjiāng.",
        "Mùa thu năm ngoái, cuối cùng tôi cũng có dịp đi thuyền du ngoạn sông Ly."
      ),
      makeSentence(
        [
          ["江水", "jiāngshuǐ", "GIANG THỦY", "nước sông"],
          ["清澈", "qīngchè", "THANH TRIỆT", "trong vắt"],
          ["得", "de", "ĐẮC", "đến mức"],
          ["像", "xiàng", "TƯỢNG", "giống như"],
          ["一面", "yí miàn", "NHẤT DIỆN", "một tấm"],
          ["镜子", "jìngzi", "KÍNH TỬ", "chiếc gương"],
          ["，"],
          ["两岸", "liǎng'àn", "LƯỠNG NGẠN", "hai bên bờ"],
          ["的", "de", "ĐÍCH", "của"],
          ["山峰", "shānfēng", "SƠN PHONG", "đỉnh núi"],
          ["美极了", "měi jí le", "MỸ CỰC LIỄU", "đẹp tuyệt vời"],
          ["。"],
        ],
        "Jiāngshuǐ qīngchè de xiàng yí miàn jìngzi, liǎng'àn de shānfēng měi jí le.",
        "Nước sông trong vắt như một tấm gương, núi non hai bờ đẹp tuyệt vời."
      ),
      makeSentence(
        [
          ["我", "wǒ", "NGÃ", "tôi"],
          ["用", "yòng", "DỤNG", "dùng"],
          ["相机", "xiàngjī", "TƯƠNG CƠ", "máy ảnh"],
          ["拍", "pāi", "PHÁCH", "chụp"],
          ["了", "le", "LIỄU", "đã"],
          ["许多", "xǔduō", "HỨA ĐA", "rất nhiều"],
          ["照片", "zhàopiàn", "CHIẾU PHIẾN", "bức ảnh"],
          ["，"],
          ["打算", "dǎsuàn", "ĐẢ TOÁN", "dự định"],
          ["下次", "xià cì", "HẠ THỨ", "lần sau"],
          ["带", "dài", "ĐỚI", "đưa"],
          ["家人", "jiārén", "GIA NHÂN", "gia đình"],
          ["再", "zài", "TÁI", "lại"],
          ["来", "lái", "LAI", "đến"],
          ["。"],
        ],
        "Wǒ yòng xiàngjī pāi le xǔduō zhàopiàn, dǎsuàn xià cì dài jiārén zài lái.",
        "Tôi dùng máy ảnh chụp rất nhiều ảnh và dự định lần sau sẽ đưa cả nhà quay lại."
      ),
    ],
    questions: [
      {
        id: "q-h3v8-4a",
        question: "Tác giả đi du ngoạn sông Ly vào mùa nào?",
        options: ["Mùa xuân", "Mùa hè", "Mùa thu năm ngoái", "Mùa đông"],
        correctIndex: 2,
        explanation: "'去年秋天，我终于有机会坐船游览漓江'.",
      },
      {
        id: "q-h3v8-4b",
        question: "Nước sông Ly được ví như vật gì?",
        options: ["Một tấm gương", "Một bức tường", "Một bầu trời", "Một đám mây"],
        correctIndex: 0,
        explanation: "'江水清澈得像一面镜子' — nước sông trong vắt như một tấm gương.",
      },
    ],
  },
];
