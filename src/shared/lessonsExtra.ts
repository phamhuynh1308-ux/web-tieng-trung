import type { LessonUnit } from "./types";

/**
 * 18 bài học mở rộng theo chuẩn HSK Standard Course 1–3
 * (kết hợp 6 bài gốc trong curriculum.ts = 24 bài học có lộ trình hoàn chỉnh: 8 HSK 1 + 8 HSK 2 + 8 HSK 3!)
 */
export const EXTRA_LESSON_UNITS: LessonUnit[] = [
  // === HSK 1 (Bài 4 → 10, ghép 2 bài gốc = 9 bài HSK 1) ===
  {
    id: "unit-7",
    hsk: 1,
    order: 7,
    title: "Số đếm 0–10 & Hỏi tuổi",
    subtitle: "Đếm số thành thạo, dùng 几 (mấy) và lượng từ 岁 (tuổi)",
    icon: "🔢",
    xpReward: 55,
    vocabIds: ["hsk1-034", "hsk1-035", "hsk1-036", "hsk1-037", "hsk1-043", "hsk1-046"],
    grammarNote: {
      title: "Hỏi tuổi trẻ em (几岁) vs Người lớn (多大)",
      pattern: "你今年几岁？ · 您今年多大？",
      explanation: "Với trẻ nhỏ dưới 10 tuổi dùng 几岁; với thanh niên/người cùng tuổi dùng 多大. Chú ý trả lời tuổi không cần dùng động từ 是 (我二十岁).",
      examples: [
        { hanzi: "他儿子今年五岁。", pinyin: "Tā érzi jīnnián wǔ suì.", vi: "Con trai anh ấy năm nay 5 tuổi." },
        { hanzi: "我今年二十二岁。", pinyin: "Wǒ jīnnián èrshí'èr suì.", vi: "Năm nay tôi 22 tuổi." },
      ],
    },
    quiz: [
      { id: "u7-q1", type: "meaning", prompt: "Câu '今年二十岁' nên viết thế nào cho đúng chuẩn?", options: ["我今年二十岁", "我今年是二十岁", "我今年有二十岁", "我今年在二十岁"], correctIndex: 0, explanation: "Nói tuổi trong tiếng Trung không thêm 是 hay 有 trước số tuổi." },
      { id: "u7-q2", type: "tone", prompt: "Phân biệt thanh điệu giữa 四 (4) và 十 (10):", options: ["四 thanh 4 lưỡi phẳng · 十 thanh 2 uốn lưỡi", "Cả hai đều thanh 2", "四 thanh 2 · 十 thanh 4", "Cả hai đều uốn lưỡi"], correctIndex: 0, explanation: "四 (sì) đầu lưỡi thẳng thanh 4; 十 (shí) cuộn lưỡi thanh 2." },
    ],
  },
  {
    id: "unit-8",
    hsk: 1,
    order: 8,
    title: "Gia đình & Nghề nghiệp",
    subtitle: "Giới thiệu bố mẹ, con cái, giáo viên và bác sĩ",
    icon: "👨‍👩‍👧",
    xpReward: 55,
    vocabIds: ["hsk1-016", "hsk1-017", "hsk1-020", "hsk1-021", "hsk1-024", "hsk1-101"],
    grammarNote: {
      title: "Giới thiệu thành viên nhà mình với 有",
      pattern: "我家有 + Số + 口人 (người trong nhà)",
      explanation: "Khi đếm số thành viên trong gia đình, người Trung dùng lượng từ 口 (kǒu — nhân khẩu), ví dụ 三口人.",
      examples: [
        { hanzi: "我家有四口人：爸爸、妈妈、姐姐和我。", pinyin: "Wǒ jiā yǒu sì kǒu rén: bàba, māma, jiějie hé wǒ.", vi: "Nhà tôi có 4 người: bố, mẹ, chị và tôi." },
        { hanzi: "我妈妈是老师，爸爸是医生。", pinyin: "Wǒ māma shì lǎoshī, bàba shì yīshēng.", vi: "Mẹ tôi là giáo viên, bố là bác sĩ." },
      ],
    },
    quiz: [
      { id: "u8-q1", type: "meaning", prompt: "Phủ định câu 'Tôi có em trai' nói thế nào?", options: ["我没有弟弟", "我不有弟弟", "我不是弟弟", "我没是弟弟"], correctIndex: 0, explanation: "Phủ định của 有 luôn là 没有." },
      { id: "u8-q2", type: "meaning", prompt: "Âm Hán-Việt của 医生 (yīshēng) là gì?", options: ["Y SINH (Bác sĩ)", "HỌC SINH", "TIÊN SINH", "LÃO SƯ"], correctIndex: 0, explanation: "医 (Y) + 生 (SINH) = Bác sĩ." },
    ],
  },
  {
    id: "unit-9",
    hsk: 1,
    order: 9,
    title: "Ngày tháng, Thứ & Giờ giấc",
    subtitle: "Hẹn lịch theo trật tự thời gian lớn → nhỏ chuẩn bản xứ",
    icon: "🗓️",
    xpReward: 60,
    vocabIds: ["hsk1-050", "hsk1-051", "hsk1-057", "hsk1-059", "hsk1-060", "hsk1-062"],
    grammarNote: {
      title: "Quy tắc thứ trong tuần (星期 + Số 1→6)",
      pattern: "星期一 (Thứ 2) … 星期六 (Thứ 7) · 星期日/天 (Chủ nhật)",
      explanation: "Cẩn thận bẫy người Việt! 星期一 là Thứ HAI (ngày đầu tuần), nên 星期三 là Thứ TƯ — luôn lệch 1 số so với tiếng Việt!",
      examples: [
        { hanzi: "今天星期三，明天星期四。", pinyin: "Jīntiān xīngqīsān, míngtiān xīngqīsì.", vi: "Hôm nay thứ Tư, ngày mai thứ Năm." },
        { hanzi: "现在下午两点十分。", pinyin: "Xiànzài xiàwǔ liǎng diǎn shí fēn.", vi: "Bây giờ là 2 giờ 10 phút chiều." },
      ],
    },
    quiz: [
      { id: "u9-q1", type: "meaning", prompt: "星期五 (xīngqīwǔ) tương đương thứ mấy ở Việt Nam?", options: ["Thứ Sáu", "Thứ Năm", "Thứ Bảy", "Chủ nhật"], correctIndex: 0, explanation: "星期一 = Thứ 2 → 星期五 = Thứ 6!" },
      { id: "u9-q2", type: "sentence", prompt: "Cách nói '9 giờ sáng mai' đúng trật tự tiếng Trung:", options: ["明天上午九点", "九点上午明天", "上午九点明天", "明天九点上午"], correctIndex: 0, explanation: "Lớn → Nhỏ: Ngày (明天) → Buổi (上午) → Giờ (九点)." },
    ],
  },
  {
    id: "unit-10",
    hsk: 1,
    order: 10,
    title: "Thời tiết & Bốn mùa",
    subtitle: "Hỏi thăm thời tiết hôm nay với 怎么样 và 太…了",
    icon: "🌦️",
    xpReward: 60,
    vocabIds: ["hsk1-065", "hsk1-066", "hsk1-125", "hsk1-126", "hsk1-132", "hsk1-015"],
    grammarNote: {
      title: "Hỏi tình trạng bằng 怎么样 (zěnmeyàng)",
      pattern: "Sự vật / Thời tiết + 怎么样？",
      explanation: "怎么样 đặt cuối câu dùng để hỏi nhận xét, tình trạng (Thời tiết thế nào? Món này thế nào?).",
      examples: [
        { hanzi: "北京冬天天气怎么样？", pinyin: "Běijīng dōngtiān tiānqì zěnmeyàng?", vi: "Thời tiết mùa đông Bắc Kinh thế nào?" },
        { hanzi: "太冷了，还会下雪！", pinyin: "Tài lěng le, hái huì xiàxuě!", vi: "Lạnh quá trời, còn có tuyết rơi nữa!" },
      ],
    },
    quiz: [
      { id: "u10-q1", type: "meaning", prompt: "Bộ 4 chấm 灬 dưới chữ 热 (rè — nóng) là bộ gì?", options: ["Bộ Hỏa (ngọn lửa)", "Bộ Thủy (nước)", "Bộ Băng (nước đá)", "Bộ Mộc (cây)"], correctIndex: 0, explanation: "灬 là biến thể của 火 (lửa), tượng trưng hơi nóng; còn 冷 (lạnh) có bộ 冫 (băng)." },
      { id: "u10-q2", type: "sentence", prompt: "Câu cảm thán 'Hôm nay nóng quá!' chuẩn nhất là:", options: ["今天太热了！", "今天是太热！", "今天很太热！", "今天热太了！"], correctIndex: 0, explanation: "Cấu trúc cố định: 太 + Tính từ + 了." },
    ],
  },
  {
    id: "unit-11",
    hsk: 1,
    order: 11,
    title: "Vị trí đồ vật & Phương hướng",
    subtitle: "Mô tả đồ vật trên bàn, dưới ghế, phía trước, bên trong",
    icon: "🧭",
    xpReward: 60,
    vocabIds: ["hsk1-080", "hsk1-081", "hsk1-090", "hsk1-092", "hsk1-094", "hsk1-095"],
    grammarNote: {
      title: "Phương vị từ đứng SAU danh từ",
      pattern: "Danh từ + 上 / 下 / 里 / 前面 / 后面",
      explanation: "Ngược với tiếng Việt ('trên bàn'), tiếng Trung đặt từ chỉ vị trí ra SAU danh từ: 桌子上 (bàn trên), 家里 (nhà trong).",
      examples: [
        { hanzi: "小猫在椅子下面睡觉。", pinyin: "Xiǎo māo zài yǐzi xiàmiàn shuìjiào.", vi: "Chú mèo đang ngủ dưới ghế." },
        { hanzi: "学校前面有一家医院。", pinyin: "Xuéxiào qiánmiàn yǒu yì jiā yīyuàn.", vi: "Phía trước trường học có một bệnh viện." },
      ],
    },
    quiz: [
      { id: "u11-q1", type: "sentence", prompt: "Dịch đúng 'Trong cặp sách có ba quyển sách':", options: ["书包里有三本书", "里书包有三本书", "书包里有三个书", "有三本书在里书包"], correctIndex: 0, explanation: "里 đứng sau 书包 (书包里), sách dùng lượng từ 本." },
      { id: "u11-q2", type: "meaning", prompt: "Nghĩa của câu '电脑在桌子上' là gì?", options: ["Máy tính ở trên bàn", "Máy tính ở dưới bàn", "Cái bàn ở trên máy tính", "Ti-vi ở trong phòng"], correctIndex: 0, explanation: "电脑 (máy tính) + 在桌子上 (ở trên bàn)." },
    ],
  },
  {
    id: "unit-12",
    hsk: 1,
    order: 12,
    title: "Gọi điện thoại & Hẹn gặp",
    subtitle: "Nghe máy bằng '喂', dùng 在 làm hành động đang diễn ra",
    icon: "📱",
    xpReward: 65,
    vocabIds: ["hsk1-077", "hsk1-097", "hsk1-102", "hsk1-112", "hsk1-114", "hsk1-073"],
    grammarNote: {
      title: "Gọi điện cho ai đó: 给 + Người + 打电话",
      pattern: "Chủ ngữ + (正在) + 给 + Ai đó + 打电话",
      explanation: "Cụm giới từ 'cho ai đó' (给妈妈) đứng TRƯỚC động từ 打电话, khác với tiếng Việt đặt 'cho mẹ' ra sau.",
      examples: [
        { hanzi: "喂，你正在做什么呢？", pinyin: "Wèi, nǐ zhèngzài zuò shénme ne?", vi: "A-lô, bạn đang làm gì thế?" },
        { hanzi: "我晚上给妈妈打电话。", pinyin: "Wǒ wǎnshang gěi māma dǎ diànhuà.", vi: "Tối nay tôi gọi điện cho mẹ." },
      ],
    },
    quiz: [
      { id: "u12-q1", type: "sentence", prompt: "Chọn câu đúng cho 'Tôi đang gọi điện cho bạn':", options: ["我正在给朋友打电话", "我正在打电话给朋友", "我在朋友给打电话", "我打电话正在给朋友"], correctIndex: 0, explanation: "给 + Người luôn đứng trước 打电话." },
      { id: "u12-q2", type: "meaning", prompt: "Số điện thoại '110' ở Trung Quốc đọc thế nào?", options: ["yāo yāo líng", "yī yī líng", "èr èr líng", "qī qī líng"], correctIndex: 0, explanation: "Số 1 trong số điện thoại/số phòng luôn đọc là yāo (幺)." },
    ],
  },

  // === HSK 2 (Bài 13 → 18) ===
  {
    id: "unit-13",
    hsk: 2,
    order: 13,
    title: "Thể thao & Sở thích cuối tuần",
    subtitle: "Dùng bổ ngữ trình độ 得 khen hát hay, đá bóng giỏi",
    icon: "⚽",
    xpReward: 75,
    vocabIds: ["hsk2-102", "hsk2-104", "hsk2-105", "hsk2-106", "hsk2-107", "hsk2-028"],
    grammarNote: {
      title: "Bổ ngữ trình độ với 得 (Động từ + 得 + 很 + Tính từ)",
      pattern: "他踢足球踢得非常好！",
      explanation: "Muốn khen ai làm việc gì giỏi/nhanh/đẹp, dùng Động từ + 得 + Tính từ. Nếu có tân ngữ như 足球, lặp lại động từ 踢 trước 得.",
      examples: [
        { hanzi: "他每天跑步跑得很快。", pinyin: "Tā měitiān pǎobù pǎo de hěn kuài.", vi: "Cậu ấy chạy bộ mỗi ngày rất nhanh." },
        { hanzi: "姐姐唱歌唱得非常好听。", pinyin: "Jiějie chànggē chàng de fēicháng hǎotīng.", vi: "Chị gái hát vô cùng hay." },
      ],
    },
    quiz: [
      { id: "u13-q1", type: "sentence", prompt: "Chọn câu đúng nghĩa 'Cô ấy nhảy rất đẹp':", options: ["她跳舞跳得很漂亮", "她跳舞很漂亮", "她跳得很漂亮舞", "她跳舞的很漂亮"], correctIndex: 0, explanation: "Lặp động từ 跳 + 得 + 很漂亮." },
      { id: "u13-q2", type: "meaning", prompt: "Động từ đi với 足球 (bóng đá) và 篮球 (bóng rổ) là gì?", options: ["踢足球 (đá) · 打篮球 (đánh tay)", "打足球 · 踢篮球", "做足球 · 做篮球", "看足球 · 听篮球"], correctIndex: 0, explanation: "Dùng chân đá dùng 踢 (bộ 足), dùng tay đánh bóng dùng 打 (bộ 扌)." },
    ],
  },
  {
    id: "unit-14",
    hsk: 2,
    order: 14,
    title: "Trải nghiệm du lịch với 过 (đã từng)",
    subtitle: "Kể các thành phố từng đi qua và số lần bằng 次",
    icon: "🧳",
    xpReward: 75,
    vocabIds: ["hsk2-100", "hsk2-108", "hsk2-035", "hsk2-036", "hsk2-049", "hsk2-050"],
    grammarNote: {
      title: "Trợ từ trải nghiệm 过 & Số lần 次",
      pattern: "去过 + Số + 次 + Địa điểm · 没 + 去过",
      explanation: "Số lần (两次) có thể đặt ngay giữa 去过 và địa điểm (去过两次北京). Phủ định giữ nguyên 过: 没去过.",
      examples: [
        { hanzi: "去年我去过一次北京。", pinyin: "Qùnián wǒ qù guo yí cì Běijīng.", vi: "Năm ngoái tôi từng đi Bắc Kinh 1 lần." },
        { hanzi: "我还没坐过中国的高铁。", pinyin: "Wǒ hái méi zuò guo Zhōngguó de gāotiě.", vi: "Tôi vẫn chưa từng đi tàu cao tốc Trung Quốc." },
      ],
    },
    quiz: [
      { id: "u14-q1", type: "sentence", prompt: "Phủ định đúng cho 'Tôi chưa từng ăn thịt cừu':", options: ["我没吃过羊肉", "我不吃过羊肉", "我没吃了羊肉", "我不是吃过羊肉"], correctIndex: 0, explanation: "Phủ định 过 dùng 没 và giữ nguyên 过." },
      { id: "u14-q2", type: "meaning", prompt: "Từ 宾馆 (bīnguǎn) có nghĩa là gì?", options: ["Khách sạn", "Sân bay", "Nhà ăn", "Phòng học"], correctIndex: 0, explanation: "宾馆 (TÂN QUÁN) = khách sạn." },
    ],
  },
  {
    id: "unit-15",
    hsk: 2,
    order: 15,
    title: "Sức khỏe, Khám bệnh & Lời khuyên",
    subtitle: "Dùng 让 (bảo), 别 (đừng) và diễn tả triệu chứng cảm sốt",
    icon: "🩺",
    xpReward: 75,
    vocabIds: ["hsk2-074", "hsk2-076", "hsk2-077", "hsk2-078", "hsk2-114", "hsk2-142"],
    grammarNote: {
      title: "Câu kiêm ngữ với 让 & Câu khuyên 别 (đừng)",
      pattern: "A + 让 + B + Làm gì · 别 + Động từ + 了",
      explanation: "让 diễn tả ai đó bảo/nhờ người khác làm gì; 别 đặt trước động từ để khuyên ngăn 'đừng làm gì'.",
      examples: [
        { hanzi: "医生让我多喝热水，按时吃药。", pinyin: "Yīshēng ràng wǒ duō hē rèshuǐ, ànshí chīyào.", vi: "Bác sĩ bảo tôi uống nhiều nước ấm, uống thuốc đúng giờ." },
        { hanzi: "生病了就别加班了，好好休息！", pinyin: "Shēngbìng le jiù bié jiābān le, hǎohǎo xiūxi!", vi: "Ốm rồi thì đừng tăng ca nữa, nghỉ ngơi đi!" },
      ],
    },
    quiz: [
      { id: "u15-q1", type: "meaning", prompt: "Trong tiếng Trung, 'uống thuốc' nói là gì?", options: ["吃药 (chīyào)", "喝药 (hēyào)", "买药 (mǎiyào)", "看药 (kànyào)"], correctIndex: 0, explanation: "Quy ước cố định tiếng Trung: uống thuốc dùng động từ 吃 (吃药)." },
      { id: "u15-q2", type: "sentence", prompt: "Câu 'Đừng lo lắng!' nói thế nào?", options: ["别担心！", "没担心！", "不别担心！", "着担心！"], correctIndex: 0, explanation: "Khuyên ngăn 'đừng' dùng phó từ 别." },
    ],
  },
  {
    id: "unit-16",
    hsk: 2,
    order: 16,
    title: "Khoảng cách & So sánh với 离 · 比",
    subtitle: "Hỏi nơi này cách nơi kia bao xa, so sánh nhanh/chậm/gần/xa",
    icon: "📏",
    xpReward: 80,
    vocabIds: ["hsk2-044", "hsk2-045", "hsk2-121", "hsk2-125", "hsk2-126", "hsk2-143"],
    grammarNote: {
      title: "Nói khoảng cách: A + 离 + B + 很近 / 很远",
      pattern: "我家离公司很近 · 坐地铁比开车快得多",
      explanation: "离 nối 2 địa điểm (A cách B bao xa). Khi nhấn mạnh mức độ hơn nhiều trong câu 比, thêm 多了 hoặc 得多 ra SAU tính từ.",
      examples: [
        { hanzi: "酒店离机场远吗？", pinyin: "Jiǔdiàn lí jīchǎng yuǎn ma?", vi: "Khách sạn cách sân bay có xa không?" },
        { hanzi: "坐高铁比坐公共汽车快得多。", pinyin: "Zuò gāotiě bǐ zuò gōnggòng qìchē kuài de duō.", vi: "Đi tàu cao tốc nhanh hơn xe buýt nhiều." },
      ],
    },
    quiz: [
      { id: "u16-q1", type: "sentence", prompt: "Chọn câu đúng cho 'Nhà tôi cách trường rất gần':", options: ["我家离学校很近", "我家在学校很近", "我家比学校很近", "我家从学校很近"], correctIndex: 0, explanation: "Khoảng cách giữa hai địa điểm dùng giới từ 离." },
      { id: "u16-q2", type: "sentence", prompt: "Chọn câu so sánh nhấn mạnh ĐÚNG:", options: ["今天比昨天冷多了", "今天比昨天很冷", "今天比昨天非常冷", "今天冷比昨天多了"], correctIndex: 0, explanation: "Câu 比 không dùng 很/非常 trước tính từ; muốn nhấn mạnh đặt 多了 sau tính từ." },
    ],
  },
  {
    id: "unit-17",
    hsk: 2,
    order: 17,
    title: "Trạng thái & Nhịp độ (正在 · 着 · 就 · 才)",
    subtitle: "Phân biệt hành động đang làm, trạng thái giữ nguyên và sớm/muộn",
    icon: "⏱️",
    xpReward: 80,
    vocabIds: ["hsk2-137", "hsk2-138", "hsk2-141", "hsk2-086", "hsk2-087", "hsk2-088"],
    grammarNote: {
      title: "就 (sớm/nhanh) đối lập 才 (muộn/lâu)",
      pattern: "八点我就到了 (sớm) ↔ 十点他才来 (muộn)",
      explanation: "就 diễn tả cảm giác nhanh/sớm hơn dự kiến (hay có 了); 才 diễn tả cảm giác chậm/muộn (không thêm 了 cuối câu).",
      examples: [
        { hanzi: "我只看了十分钟就懂了。", pinyin: "Wǒ zhǐ kàn le shí fēnzhōng jiù dǒng le.", vi: "Tôi chỉ xem 10 phút là hiểu ngay." },
        { hanzi: "堵车了，我等了半小时才打到车。", pinyin: "Dǔchē le, wǒ děng le bàn xiǎoshí cái dǎdào chē.", vi: "Tắc đường, tôi đợi cả nửa tiếng mới bắt được xe." },
      ],
    },
    quiz: [
      { id: "u17-q1", type: "meaning", prompt: "Câu '我等了一个小时，他___来' nên điền chữ gì?", options: ["才", "就", "已经", "快"], correctIndex: 0, explanation: "Đợi tận 1 tiếng mới đến (rất muộn) → dùng 才." },
      { id: "u17-q2", type: "meaning", prompt: "Nghĩa của bổ ngữ kết quả 听懂 là gì?", options: ["Nghe hiểu", "Nghe xong", "Nghe nhầm", "Nghe thấy"], correctIndex: 0, explanation: "听 (nghe) + 懂 (hiểu) = nghe hiểu." },
    ],
  },
  {
    id: "unit-18",
    hsk: 2,
    order: 18,
    title: "Câu phức Nguyên nhân & Nhượng bộ",
    subtitle: "Nối ý mạch lạc với 因为…所以… và 虽然…但是…",
    icon: "🔗",
    xpReward: 85,
    vocabIds: ["hsk2-144", "hsk2-145", "hsk2-146", "hsk2-147", "hsk2-085", "hsk2-090"],
    grammarNote: {
      title: "Tiếng Trung DÙNG CẢ HAI VẾ (khác tiếng Anh!)",
      pattern: "因为…，所以… · 虽然…，但是…",
      explanation: "Tiếng Trung rất hay dùng đồng thời cả cặp 因为…所以… và 虽然…但是… trong cùng một câu để mạch văn chặt chẽ, tự nhiên.",
      examples: [
        { hanzi: "因为下大雨，所以航班推迟了。", pinyin: "Yīnwèi xià dàyǔ, suǒyǐ hángbān tuīchí le.", vi: "Vì mưa lớn nên chuyến bay bị hoãn." },
        { hanzi: "虽然汉字有点难，但是我觉得很有意思。", pinyin: "Suīrán Hànzì yǒudiǎn nán, dànshì wǒ juéde hěn yǒu yìsi.", vi: "Tuy chữ Hán hơi khó nhưng tôi thấy rất thú vị." },
      ],
    },
    quiz: [
      { id: "u18-q1", type: "sentence", prompt: "Hoàn thành câu: '虽然很累，___ 我坚持学完了。'", options: ["但是", "所以", "因为", "或者"], correctIndex: 0, explanation: "Cặp cố định: 虽然 (mặc dù) … 但是 (nhưng)." },
      { id: "u18-q2", type: "sentence", prompt: "Vị trí đúng của 有点儿 (hơi) trong câu:", options: ["有点儿贵", "贵有点儿", "一点儿贵", "很有点儿贵"], correctIndex: 0, explanation: "有点儿 luôn đứng TRƯỚC tính từ." },
    ],
  },

  // === HSK 3 (Bài 19 → 24) ===
  {
    id: "unit-19",
    hsk: 3,
    order: 19,
    title: "Lập kế hoạch & Câu điều kiện 如果…就…",
    subtitle: "Bàn kế hoạch cuối tuần, đặt giả thiết và quyết định",
    icon: "🗺️",
    xpReward: 90,
    vocabIds: ["hsk3-001", "hsk3-034", "hsk3-122", "hsk3-129", "hsk3-130", "hsk3-131"],
    grammarNote: {
      title: "Đặt giả thiết với 如果…就… & phân biệt 还是 / 或者",
      pattern: "如果 + Điều kiện，Chủ ngữ + 就 + Kết quả",
      explanation: "Nhớ đặt 就 sau chủ ngữ vế 2. Trong câu hỏi chọn lựa dùng 还是; trong câu kể khả năng dùng 或者.",
      examples: [
        { hanzi: "如果周末不下雨，我就去爬山。", pinyin: "Rúguǒ zhōumò bú xiàyǔ, wǒ jiù qù páshān.", vi: "Nếu cuối tuần không mưa thì tôi đi leo núi." },
        { hanzi: "你打算坐飞机还是坐高铁？", pinyin: "Nǐ dǎsuàn zuò fēijī háishi zuò gāotiě?", vi: "Bạn định đi máy bay hay tàu cao tốc?" },
      ],
    },
    quiz: [
      { id: "u19-q1", type: "sentence", prompt: "Chọn vế 2 đúng trật tự: '如果他有空，___'", options: ["他就来帮忙", "就他来帮忙", "他才来帮忙", "或者他来"], correctIndex: 0, explanation: "Phó từ 就 luôn đặt SAU chủ ngữ 他." },
      { id: "u19-q2", type: "meaning", prompt: "Chọn từ cho câu trần thuật: 'Chiều nay tôi uống trà ___ cà phê đều được.'", options: ["或者", "还是", "但是", "所以"], correctIndex: 0, explanation: "Câu trần thuật không phải câu hỏi → dùng 或者." },
    ],
  },
  {
    id: "unit-20",
    hsk: 3,
    order: 20,
    title: "Xử lý đồ vật với Câu chữ 把 & 被",
    subtitle: "Làm chủ 2 cấu trúc khó nhất HSK 3 trong sinh hoạt & công sở",
    icon: "📦",
    xpReward: 95,
    vocabIds: ["hsk3-126", "hsk3-127", "hsk3-079", "hsk3-092", "hsk3-093", "hsk3-061"],
    grammarNote: {
      title: "Đối chiếu nhanh Câu chữ 把 (chủ động) vs 被 (bị động)",
      pattern: "A 把 B + Động từ kết quả (A tác động lên B) ↔ B 被 A + Động từ kết quả (B bị A tác động)",
      explanation: "Cả hai cấu trúc đều đòi hỏi sau động từ phải có thành phần bổ sung (了, 完, 在…, 走…) để nêu rõ kết quả xử lý.",
      examples: [
        { hanzi: "我已经把房间打扫干净了。", pinyin: "Wǒ yǐjīng bǎ fángjiān dǎsǎo gānjìng le.", vi: "Tôi đã dọn dẹp căn phòng sạch sẽ rồi." },
        { hanzi: "我的雨伞被朋友拿错了。", pinyin: "Wǒ de yǔsǎn bèi péngyou nácuò le.", vi: "Chiếc ô của tôi bị bạn cầm nhầm rồi." },
      ],
    },
    quiz: [
      { id: "u20-q1", type: "sentence", prompt: "Chọn câu chữ 把 ĐÚNG ngữ pháp:", options: ["请把护照放进包里", "请把护照放", "请放把护照包里", "请把护照不放"], correctIndex: 0, explanation: "Sau động từ 放 có bổ ngữ 进包里 nêu rõ kết quả." },
      { id: "u20-q2", type: "sentence", prompt: "Câu 'Chiếc bánh kem bị ăn hết rồi' dùng từ nào?", options: ["蛋糕被吃光了", "蛋糕把吃光了", "蛋糕比吃光了", "蛋糕离吃光了"], correctIndex: 0, explanation: "Bánh kem chịu tác động bị ăn → dùng 被." },
    ],
  },
  {
    id: "unit-21",
    hsk: 3,
    order: 21,
    title: "Bổ ngữ khả năng & Diễn đạt tự nhiên",
    subtitle: "Nói cực bản xứ: 看得懂 (đọc hiểu), 听不清楚 (nghe không rõ)",
    icon: "🎯",
    xpReward: 95,
    vocabIds: ["hsk3-014", "hsk3-153", "hsk3-168", "hsk3-039", "hsk3-040", "hsk3-043"],
    grammarNote: {
      title: "Động từ + 得 / 不 + Bổ ngữ kết quả",
      pattern: "看得懂 (đọc hiểu) ↔ 看不懂 (đọc không hiểu) · 吃得完 ↔ 吃不完",
      explanation: "Thay vì nói dài dòng '不能看懂', người Trung chèn 得/不 trực tiếp vào giữa động từ và kết quả.",
      examples: [
        { hanzi: "现在我听得懂很多日常对话了！", pinyin: "Xiànzài wǒ tīngdedǒng hěn duō rìcháng duìhuà le!", vi: "Giờ tôi nghe hiểu được nhiều hội thoại hàng ngày rồi!" },
        { hanzi: "这么多菜，我们两个人吃不完。", pinyin: "Zhème duō cài, wǒmen liǎng gè rén chī bù wán.", vi: "Nhiều món vậy, hai người chúng tôi ăn không hết." },
      ],
    },
    quiz: [
      { id: "u21-q1", type: "meaning", prompt: "'买不到' (mǎi bú dào) có nghĩa là gì?", options: ["Không mua được (mua không nổi)", "Đã mua xong rồi", "Không muốn mua", "Mua rất rẻ"], correctIndex: 0, explanation: "买 (mua) + 不 + 到 (đạt được) = không mua được." },
      { id: "u21-q2", type: "sentence", prompt: "Hoàn thành câu: 'Chữ nhỏ quá, tôi nhìn không rõ'", options: ["看不清楚", "不看清楚", "看清楚不", "没看清楚得"], correctIndex: 0, explanation: "Phủ định bổ ngữ khả năng chèn 不 vào giữa: 看不清楚." },
    ],
  },
  {
    id: "unit-22",
    hsk: 3,
    order: 22,
    title: "Biến đổi & Song song (越来越 · 一边…一边)",
    subtitle: "Miêu tả sự tiến bộ mỗi ngày và hai việc làm đồng thời",
    icon: "📈",
    xpReward: 95,
    vocabIds: ["hsk3-134", "hsk3-135", "hsk3-067", "hsk3-175", "hsk3-041", "hsk3-042"],
    grammarNote: {
      title: "Không bao giờ thêm 很 sau 越来越!",
      pattern: "越来越 + Tính từ · 越 + V1 + 越 + Tính từ · 一边 V1，一边 V2",
      explanation: "Hai cấu trúc cực hay dùng khi kể về hành trình tự học hoặc thói quen sinh hoạt hàng ngày.",
      examples: [
        { hanzi: "坚持复习，我的词汇量越来越大。", pinyin: "Jiānchí fùxí, wǒ de cíhuìliàng yuèláiyuè dà.", vi: "Kiên trì ôn tập, vốn từ vựng của tôi ngày càng lớn." },
        { hanzi: "我经常一边散步一边听中文故事。", pinyin: "Wǒ jīngcháng yìbiān sànbù yìbiān tīng Zhōngwén gùshi.", vi: "Tôi hay vừa đi dạo vừa nghe truyện tiếng Trung." },
      ],
    },
    quiz: [
      { id: "u22-q1", type: "sentence", prompt: "Chọn câu ĐÚNG ngữ pháp:", options: ["他的发音越来越标准", "他的发音越来越很标准", "他的发音很越来越标准", "他的发音标准越来越"], correctIndex: 0, explanation: "Không thêm 很 giữa 越来越 và tính từ." },
      { id: "u22-q2", type: "sentence", prompt: "Vị trí chủ ngữ trong câu 一边…一边…:", options: ["他一边喝茶一边看书", "一边他喝茶一边看书", "他喝茶一边看书一边", "一边喝茶他一边看书"], correctIndex: 0, explanation: "Cùng 1 chủ ngữ phải đặt trước chữ 一边 đầu tiên." },
    ],
  },
  {
    id: "unit-23",
    hsk: 3,
    order: 23,
    title: "Giao tiếp Công sở & Thương mại",
    subtitle: "Họp hành, gửi email, đàm phán và ứng xử chuyên nghiệp",
    icon: "🏢",
    xpReward: 100,
    vocabIds: ["hsk3-052", "hsk3-053", "hsk3-054", "hsk3-055", "hsk3-056", "hsk3-060"],
    grammarNote: {
      title: "Bổ sung & Ngoại trừ với 除了…以外",
      pattern: "除了 + A + 以外，还… (cả A lẫn B) · 除了 + A + 以外，都… (trừ A)",
      explanation: "Giúp trình bày báo cáo, giới thiệu năng lực bản thân và liệt kê điều kiện hợp tác cực kỳ chuyên nghiệp.",
      examples: [
        { hanzi: "除了中文以外，我还会英语和办公软件。", pinyin: "Chúle Zhōngwén yǐwài, wǒ hái huì Yīngyǔ hé bàngōng ruǎnjiàn.", vi: "Ngoài tiếng Trung ra, tôi còn biết tiếng Anh và tin học văn phòng." },
        { hanzi: "除了张经理以外，其他同事都到会议室了。", pinyin: "Chúle Zhāng jīnglǐ yǐwài, qítā tóngshì dōu dào huìyìshì le.", vi: "Trừ Giám đốc Trương ra, các đồng nghiệp khác đã vào phòng họp hết rồi." },
      ],
    },
    quiz: [
      { id: "u23-q1", type: "meaning", prompt: "Từ 同事 (tóngshì — ĐỒNG SỰ) nghĩa là gì?", options: ["Đồng nghiệp", "Bạn học", "Khách hàng", "Giám đốc"], correctIndex: 0, explanation: "同学 = bạn học; 同事 = đồng nghiệp làm chung công ty." },
      { id: "u23-q2", type: "sentence", prompt: "Hoàn thành câu ý LOẠI TRỪ: '除了小李以外，大家 ___ 同意这个方案。'", options: ["都", "还", "也", "或者"], correctIndex: 0, explanation: "Trừ Tiểu Lý ra, mọi người đều đồng ý → dùng 都." },
    ],
  },
  {
    id: "unit-24",
    hsk: 3,
    order: 24,
    title: "Cảm xúc, Văn hóa & Tổng ôn HSK 3",
    subtitle: "Biểu đạt cảm xúc tinh tế, lời chúc và sẵn sàng chinh phục HSK 3",
    icon: "🏆",
    xpReward: 120,
    vocabIds: ["hsk3-003", "hsk3-004", "hsk3-008", "hsk3-045", "hsk3-191", "hsk3-200"],
    grammarNote: {
      title: "Bộ 3 chữ 的 · 得 · 地 & Lời chúc lịch sự",
      pattern: "的 + Danh từ · Động từ + 得 · Tính từ + 地 + Động từ",
      explanation: "Làm chủ 3 chữ 'de' này là mốc phân biệt người mới tập tễnh với người đạt chuẩn HSK 3 vững chắc!",
      examples: [
        { hanzi: "她认真地准备了这次重要的面试。", pinyin: "Tā rènzhēn de zhǔnbèi le zhè cì zhòngyào de miànshì.", vi: "Cô ấy chuẩn bị rất nghiêm túc cho buổi phỏng vấn quan trọng này." },
        { hanzi: "祝你学业进步，充满信心！", pinyin: "Zhù nǐ xuéyè jìnbù, chōngmǎn xìnxīn!", vi: "Chúc bạn học hành tiến bộ, tràn đầy tự tin!" },
      ],
    },
    quiz: [
      { id: "u24-q1", type: "sentence", prompt: "Điền đúng 1 trong 3 chữ de: '同学们高兴 ___ 鼓掌。'", options: ["地", "的", "得"], correctIndex: 0, explanation: "Nối tính từ 高兴 đứng trước động từ 鼓掌 (vỗ tay) → dùng 地." },
      { id: "u24-q2", type: "meaning", prompt: "Thành ngữ '一举两得' nghĩa là gì?", options: ["Một công đôi việc", "Bỏ cuộc giữa chừng", "Nhập gia tùy tục", "Tạm tạm bình thường"], correctIndex: 0, explanation: "一举两得 (NHẤT CỬ LƯỠNG ĐẮC) = làm một việc được hai lợi ích." },
    ],
  },
];
