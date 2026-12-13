import type { GrammarPoint } from "./types";

export interface ConfusingWordPair {
  id: string;
  hsk: 1 | 2 | 3;
  title: string;
  words: { hanzi: string; pinyin: string; coreRule: string; exampleHanzi: string; examplePinyin: string; exampleVi: string }[];
  quickTip: string;
  quiz: {
    sentence: string;
    options: string[];
    correct: string;
    explanation: string;
  };
}

/**
 * 18 điểm Ngữ pháp bổ sung chuẩn HSK 1–3 (ghép 10 điểm gốc = 28 chủ điểm ngữ pháp đầy đủ, mỗi điểm 4 ví dụ + 2 bài tập)
 */
export const EXTRA_GRAMMAR_POINTS: GrammarPoint[] = [
  // === HSK 1 (+6) ===
  {
    id: "hsk1-shi-sentence",
    hsk: 1,
    category: "Cấu trúc cơ bản",
    title: "Câu chữ 是 (shì — là) & Phủ định 不是",
    pattern: "A + 是 / 不是 + B (Danh từ)",
    summary: "Dùng 是 để nối 2 danh từ (giới thiệu tên, quốc tịch, nghề nghiệp). Phủ định là 不是 (đọc biến điệu búshì).",
    vnTrap: { wrong: "我是很好 / 他是不老师", right: "我很好 / 他不是老师", reason: "是 chỉ nối danh từ (không đặt trước tính từ), và 不 đứng TRƯỚC 是 (不是)." },
    examples: [
      { hanzi: "我是越南学生。", pinyin: "Wǒ shì Yuènán xuésheng.", vi: "Tôi là học sinh Việt Nam.", highlight: "是" },
      { hanzi: "他不是医生，他是老师。", pinyin: "Tā búshì yīshēng, tā shì lǎoshī.", vi: "Anh ấy không phải bác sĩ, anh ấy là giáo viên.", highlight: "不是" },
      { hanzi: "这是我的中文词典。", pinyin: "Zhè shì wǒ de Zhōngwén cídiǎn.", vi: "Đây là từ điển tiếng Trung của tôi.", highlight: "这是" },
      { hanzi: "那个人是你的同学吗？", pinyin: "Nàge rén shì nǐ de tóngxué ma?", vi: "Người kia là bạn học của bạn à?", highlight: "是…吗" },
    ],
    exercises: [
      { id: "g11-r", type: "reorder", prompt: "Sắp xếp câu: 'Anh ấy không phải bác sĩ'", tokens: ["医生", "他", "不是"], correctOrder: ["他", "不是", "医生"], answerPinyin: "Tā búshì yīshēng.", answerVi: "Anh ấy không phải bác sĩ.", explanation: "Phủ định câu chữ 是 luôn đặt 不 trước 是." },
      { id: "g11-f", type: "fill", prompt: "Chọn đáp án đúng:", sentenceWithBlank: "我 ___ 中国人，我是越南人。", options: ["不是", "是不", "没有", "不在"], correctOption: "不是", answerPinyin: "Wǒ búshì Zhōngguó rén, wǒ shì Yuènán rén.", answerVi: "Tôi không phải người Trung Quốc, tôi là người Việt Nam.", explanation: "Phủ định danh từ dùng 不是 (búshì)." },
    ],
  },
  {
    id: "hsk1-you-meiyou",
    hsk: 1,
    category: "Cấu trúc cơ bản",
    title: "Câu sở hữu & tồn tại với 有 / 没有",
    pattern: "Chủ ngữ + 有 / 没有 + Tân ngữ · Địa điểm + 有 + Vật",
    summary: "Biểu thị 'có' (sở hữu hoặc tồn tại ở nơi nào). Phủ định BẮT BUỘC dùng 没有 (không bao giờ nói 不有!).",
    vnTrap: { wrong: "我不有钱 / 桌上不有书", right: "我没有钱 / 桌上没有书", reason: "Riêng động từ 有 chỉ đi với phó từ phủ định 没, tuyệt đối cấm dùng 不有!" },
    examples: [
      { hanzi: "我家有三口人。", pinyin: "Wǒ jiā yǒu sān kǒu rén.", vi: "Nhà tôi có 3 người.", highlight: "有" },
      { hanzi: "今天我没有中文课。", pinyin: "Jīntiān wǒ méiyǒu Zhōngwén kè.", vi: "Hôm nay tôi không có tiết tiếng Trung.", highlight: "没有" },
      { hanzi: "桌子上面有一杯热茶。", pinyin: "Zhuōzi shàngmiàn yǒu yì bēi rèchá.", vi: "Trên bàn có một ly trà nóng.", highlight: "上面有" },
      { hanzi: "你明天下午有空吗？", pinyin: "Nǐ míngtiān xiàwǔ yǒukòng ma?", vi: "Chiều mai bạn có rảnh không?", highlight: "有空" },
    ],
    exercises: [
      { id: "g12-r", type: "reorder", prompt: "Ghép câu: 'Trong nhà tôi có một chú mèo nhỏ'", tokens: ["有", "小猫", "我家里", "一只"], correctOrder: ["我家里", "有", "一只", "小猫"], answerPinyin: "Wǒ jiālǐ yǒu yì zhī xiǎo māo.", answerVi: "Trong nhà tôi có một chú mèo nhỏ.", explanation: "Địa điểm (我家里) + 有 + Số lượng (一只) + Danh từ (小猫)." },
      { id: "g12-f", type: "fill", prompt: "Phủ định đúng của chữ 有:", sentenceWithBlank: "对不起，我今天 ___ 时间。", options: ["没有", "不有", "不是", "别有"], correctOption: "没有", answerPinyin: "Duìbuqǐ, wǒ jīntiān méiyǒu shíjiān.", answerVi: "Xin lỗi, hôm nay tôi không có thời gian.", explanation: "Phủ định của 有 luôn luôn là 没有." },
    ],
  },
  {
    id: "hsk1-wh-questions",
    hsk: 1,
    category: "Cấu trúc cơ bản",
    title: "Câu hỏi với từ để hỏi (什么 · 谁 · 哪儿 · 多少)",
    pattern: "Giữ nguyên trật tự câu trần thuật — thay từ để hỏi đúng vào vị trí đáp án!",
    summary: "Tiếng Trung KHÔNG đảo ngữ khi hỏi như tiếng Anh. Chỉ cần đặt 什么/谁/哪儿 vào đúng chỗ câu trả lời và KHÔNG thêm 吗 ở cuối.",
    vnTrap: { wrong: "你叫什么名字吗？", right: "你叫什么名字？", reason: "Câu đã có từ để hỏi (什么/谁/哪儿/几/多少) thì KHÔNG được thêm 吗 ở cuối câu!" },
    examples: [
      { hanzi: "你叫什么名字？", pinyin: "Nǐ jiào shénme míngzi?", vi: "Bạn tên là gì?", highlight: "什么" },
      { hanzi: "谁是你们的汉语老师？", pinyin: "Shéi shì nǐmen de Hànyǔ lǎoshī?", vi: "Ai là giáo viên tiếng Hán của các bạn?", highlight: "谁" },
      { hanzi: "你住在河内哪儿？", pinyin: "Nǐ zhù zài Hénèi nǎr?", vi: "Bạn sống ở đâu tại Hà Nội?", highlight: "哪儿" },
      { hanzi: "这件衣服多少钱？", pinyin: "Zhè jiàn yīfu duōshao qián?", vi: "Chiếc áo này bao nhiêu tiền?", highlight: "多少" },
    ],
    exercises: [
      { id: "g13-r", type: "reorder", prompt: "Ghép câu: 'Bạn muốn uống trà gì?'", tokens: ["什么茶", "想喝", "你"], correctOrder: ["你", "想喝", "什么茶"], answerPinyin: "Nǐ xiǎng hē shénme chá?", answerVi: "Bạn muốn uống trà gì?", explanation: "什么 đặt trực tiếp trước danh từ 茶, không đảo ngữ." },
      { id: "g13-f", type: "fill", prompt: "Chọn câu hỏi ĐÚNG ngữ pháp:", sentenceWithBlank: "请问，洗手间在 ___ ？", options: ["哪儿", "哪儿吗", "什么吗", "谁吗"], correctOption: "哪儿", answerPinyin: "Qǐngwèn, xǐshǒujiān zài nǎr?", answerVi: "Xin hỏi, nhà vệ sinh ở đâu?", explanation: "Đã có từ để hỏi 哪儿 nên không thêm 吗 ở cuối." },
    ],
  },
  {
    id: "hsk1-time-date",
    hsk: 1,
    category: "Lượng từ & Phó từ",
    title: "Cách nói Ngày tháng & Giờ giấc (Từ lớn đến nhỏ)",
    pattern: "Năm (年) → Tháng (月) → Ngày (日/号) → Thứ (星期) → Buổi → Giờ (点) → Phút (分)",
    summary: "Tiếng Trung luôn sắp xếp đơn vị thời gian từ LỚN đến NHỎ — ngược hoàn toàn với cách nói '8 giờ sáng ngày 13 tháng 12' của tiếng Việt!",
    vnTrap: { wrong: "八点早上明天 / 十三号十二月", right: "明天早上八点 / 十二月十三号", reason: "Luôn đi từ khung thời gian lớn nhất (năm/tháng/ngày) thu hẹp dần xuống giờ/phút." },
    examples: [
      { hanzi: "今天是十二月十三号星期日。", pinyin: "Jīntiān shì shí'èr yuè shísān hào xīngqīrì.", vi: "Hôm nay là Chủ nhật ngày 13 tháng 12.", highlight: "十二月十三号" },
      { hanzi: "明天上午九点半开会。", pinyin: "Míngtiān shàngwǔ jiǔ diǎn bàn kāihuì.", vi: "9 giờ 30 sáng mai họp.", highlight: "明天上午九点半" },
      { hanzi: "现在差一刻十点（9:45）。", pinyin: "Xiànzài chà yí kè shí diǎn.", vi: "Bây giờ là 10 giờ kém 15.", highlight: "差一刻" },
      { hanzi: "我每天晚上十一点睡觉。", pinyin: "Wǒ měitiān wǎnshang shíyī diǎn shuìjiào.", vi: "Tối nào tôi cũng ngủ lúc 11 giờ.", highlight: "晚上十一点" },
    ],
    exercises: [
      { id: "g14-r", type: "reorder", prompt: "Ghép đúng trật tự lớn → nhỏ: '8 giờ tối mai'", tokens: ["八点", "明天", "晚上"], correctOrder: ["明天", "晚上", "八点"], answerPinyin: "Míngtiān wǎnshang bā diǎn.", answerVi: "8 giờ tối mai.", explanation: "Ngày (明天) → Buổi (晚上) → Giờ (八点)." },
      { id: "g14-f", type: "fill", prompt: "Chọn cách nói '2 giờ chiều' đúng chuẩn:", sentenceWithBlank: "我们 ___ 见面吧。", options: ["下午两点", "两点下午", "下午二点", "二点下午"], correctOption: "下午两点", answerPinyin: "Wǒmen xiàwǔ liǎng diǎn jiànmiàn ba.", answerVi: "Chiều 2 giờ tụi mình gặp nhé.", explanation: "Buổi (下午) trước giờ, và 2 giờ luôn dùng 两点 (không dùng 二点)." },
    ],
  },
  {
    id: "hsk1-tai-le",
    hsk: 1,
    category: "Lượng từ & Phó từ",
    title: "Cảm thán mức độ cao: 太 + Tính từ + 了！",
    pattern: "Chủ ngữ + 太 + Tính từ + 了！",
    summary: "Cấu trúc cảm thán cực kỳ phổ biến: dùng khen ngợi (太好了! 太漂亮了!) hoặc than phiền (太贵了! 太热了!).",
    vnTrap: { wrong: "这个太贵（thiếu 了 nghe cụt） / 很太贵了", right: "这个太贵了！", reason: "Khẳng định với 太 gần như luôn đi cặp với 了 ở cuối câu; không ghép 很 với 太." },
    examples: [
      { hanzi: "今天天气太热了！", pinyin: "Jīntiān tiānqì tài rè le!", vi: "Thời tiết hôm nay nóng quá trời!", highlight: "太热了" },
      { hanzi: "你的发音太标准了！", pinyin: "Nǐ de fāyīn tài biāozhǔn le!", vi: "Phát âm của bạn chuẩn quá đi!", highlight: "太标准了" },
      { hanzi: "这件衣服不太贵。", pinyin: "Zhè jiàn yīfu bú tài guì.", vi: "Chiếc áo này không đắt lắm (phủ định 不太 bỏ 了).", highlight: "不太贵" },
      { hanzi: "能认识你太好了！", pinyin: "Néng rènshi nǐ tài hǎo le!", vi: "Quen được bạn tuyệt quá rồi!", highlight: "太好了" },
    ],
    exercises: [
      { id: "g15-r", type: "reorder", prompt: "Ghép câu cảm thán: 'Món ăn này ngon quá!'", tokens: ["好吃", "太", "这个菜", "了"], correctOrder: ["这个菜", "太", "好吃", "了"], answerPinyin: "Zhège cài tài hǎochī le!", answerVi: "Món ăn này ngon quá!", explanation: "Cấu trúc cố định: Chủ ngữ + 太 + Tính từ + 了." },
      { id: "g15-f", type: "fill", prompt: "Hoàn thành câu: 'Hôm nay bận quá rồi!'", sentenceWithBlank: "我今天太忙 ___ ！", options: ["了", "吗", "的", "呢"], correctOption: "了", answerPinyin: "Wǒ jīntiān tài máng le!", answerVi: "Hôm nay tôi bận quá rồi!", explanation: "太 + Tính từ + 了 tạo ngữ khí cảm thán tự nhiên." },
    ],
  },
  {
    id: "hsk1-modal-hui-neng",
    hsk: 1,
    category: "Cấu trúc cơ bản",
    title: "Động từ năng nguyện: 想 (muốn) · 会 (biết) · 能 (có thể)",
    pattern: "Chủ ngữ + 想 / 会 / 能 + Động từ + Tân ngữ",
    summary: "想 diễn tả mong muốn; 会 chỉ kỹ năng học được (nói ngoại ngữ, lái xe) hoặc dự đoán 'sẽ'; 能 chỉ khả năng khách quan.",
    vnTrap: { wrong: "我知道说汉语", right: "我会说汉语", reason: "Tiếng Việt dùng 'biết' cho cả biết thông tin và biết kỹ năng; nhưng biết kỹ năng học được (nói tiếng Trung, bơi, lái xe) phải dùng 会!" },
    examples: [
      { hanzi: "我会说一点儿汉语。", pinyin: "Wǒ huì shuō yìdiǎnr Hànyǔ.", vi: "Tôi biết nói một chút tiếng Hán.", highlight: "会" },
      { hanzi: "我想买两张高铁票。", pinyin: "Wǒ xiǎng mǎi liǎng zhāng gāotiěpiào.", vi: "Tôi muốn mua 2 vé tàu cao tốc.", highlight: "想" },
      { hanzi: "明天天气预报说会下雨。", pinyin: "Míngtiān tiānqì yùbào shuō huì xiàyǔ.", vi: "Dự báo thời tiết mai sẽ có mưa.", highlight: "会下雨" },
      { hanzi: "这里不能抽烟。", pinyin: "Zhèlǐ bù néng chōuyān.", vi: "Ở đây không được hút thuốc.", highlight: "不能" },
    ],
    exercises: [
      { id: "g16-r", type: "reorder", prompt: "Ghép câu: 'Tôi biết viết chữ Hán'", tokens: ["汉字", "会写", "我"], correctOrder: ["我", "会写", "汉字"], answerPinyin: "Wǒ huì xiě Hànzì.", answerVi: "Tôi biết viết chữ Hán.", explanation: "Kỹ năng học được dùng 会 + Động từ." },
      { id: "g16-f", type: "fill", prompt: "Chọn từ đúng cho kỹ năng học được:", sentenceWithBlank: "我姐姐 ___ 开车，也会游泳。", options: ["会", "知道", "认识", "是"], correctOption: "会", answerPinyin: "Wǒ jiějie huì kāichē, yě huì yóuyǒng.", answerVi: "Chị tôi biết lái xe và cũng biết bơi.", explanation: "Lái xe và bơi là kỹ năng qua học tập → bắt buộc dùng 会." },
    ],
  },

  // === HSK 2 (+6) ===
  {
    id: "hsk2-guo-experience",
    hsk: 2,
    category: "Trợ từ",
    title: "Trợ từ trải nghiệm 过 (guo — đã từng)",
    pattern: "Chủ ngữ + Động từ + 过 + Tân ngữ · Phủ định: 没 + Động từ + 过",
    summary: "Diễn tả trải nghiệm từng xảy ra ít nhất một lần trong quá khứ và đã kết thúc. Lưu ý: khi phủ định VẪN GIỮ nguyên chữ 过 (没去过).",
    vnTrap: { wrong: "我没去北京（thiếu sắc thái từng） / 我不去过北京", right: "我没去过北京", reason: "Phủ định của 过 luôn dùng 没 (không dùng 不) và GIỮ LẠI chữ 过 (khác với 了 bị bỏ khi phủ định!)." },
    examples: [
      { hanzi: "我去过两次北京。", pinyin: "Wǒ qù guo liǎng cì Běijīng.", vi: "Tôi đã từng đi Bắc Kinh 2 lần.", highlight: "去过" },
      { hanzi: "你吃过四川火锅吗？", pinyin: "Nǐ chī guo Sìchuān huǒguō ma?", vi: "Bạn đã từng ăn lẩu Tứ Xuyên chưa?", highlight: "吃过" },
      { hanzi: "我以前没学过中文。", pinyin: "Wǒ yǐqián méi xué guo Zhōngwén.", vi: "Trước đây tôi chưa từng học tiếng Trung.", highlight: "没学过" },
      { hanzi: "这部电影我看过。", pinyin: "Zhè bù diànyǐng wǒ kàn guo.", vi: "Bộ phim này tôi xem rồi.", highlight: "看过" },
    ],
    exercises: [
      { id: "g21-r", type: "reorder", prompt: "Ghép câu: 'Tôi chưa từng ăn vịt quay Bắc Kinh'", tokens: ["吃过", "我", "北京烤鸭", "没"], correctOrder: ["我", "没", "吃过", "北京烤鸭"], answerPinyin: "Wǒ méi chī guo Běijīng kǎoyā.", answerVi: "Tôi chưa từng ăn vịt quay Bắc Kinh.", explanation: "Phủ định trải nghiệm: 没 + Động từ + 过 + Tân ngữ." },
      { id: "g21-f", type: "fill", prompt: "Chọn đáp án đúng cho 'Tôi chưa từng đi Thượng Hải':", sentenceWithBlank: "我 ___ 上海。", options: ["没去过", "不去过", "没去了", "不去"], correctOption: "没去过", answerPinyin: "Wǒ méi qù guo Shànghǎi.", answerVi: "Tôi chưa từng đến Thượng Hải.", explanation: "Phủ định của 过 bắt buộc dùng 没 và giữ nguyên 过." },
    ],
  },
  {
    id: "hsk2-zhe-state",
    hsk: 2,
    category: "Trợ từ",
    title: "Trợ từ trạng thái duy trì 着 (zhe)",
    pattern: "Động từ + 着 (đang ở trạng thái giữ nguyên)",
    summary: "Diễn tả trạng thái đang duy trì (cửa đang mở, đang mặc áo đỏ, trên bàn đang bày sách) hoặc động tác đi kèm (mỉm cười nói).",
    vnTrap: { wrong: "门在开着 / 桌上放了书（trạng thái tĩnh）", right: "门开着 / 桌上放着三本书", reason: "着 mô tả trạng thái tĩnh duy trì, không dùng chung với 了." },
    examples: [
      { hanzi: "教室的门开着呢。", pinyin: "Jiàoshì de mén kāi zhe ne.", vi: "Cửa phòng học đang mở đấy.", highlight: "开着" },
      { hanzi: "她今天穿着一件红裙子。", pinyin: "Tā jīntiān chuān zhe yì tiáo hóng qúnzi.", vi: "Hôm nay cô ấy đang mặc một chiếc váy đỏ.", highlight: "穿着" },
      { hanzi: "桌子上放着一杯咖啡。", pinyin: "Zhuōzi shàng fàng zhe yì bēi kāfēi.", vi: "Trên bàn đang đặt một ly cà phê.", highlight: "放着" },
      { hanzi: "老师笑着对我们说：加油！", pinyin: "Lǎoshī xiào zhe duì wǒmen shuō: jiāyóu!", vi: "Thầy mỉm cười nói với chúng tôi: Cố lên!", highlight: "笑着说" },
    ],
    exercises: [
      { id: "g22-r", type: "reorder", prompt: "Ghép câu: 'Trên tường đang treo một bức tranh'", tokens: ["挂着", "墙上", "一幅画"], correctOrder: ["墙上", "挂着", "一幅画"], answerPinyin: "Qiángshàng guà zhe yì fú huà.", answerVi: "Trên tường đang treo một bức tranh.", explanation: "Địa điểm + Động từ + 着 + Danh từ (câu tồn hiện)." },
      { id: "g22-f", type: "fill", prompt: "Điền trợ từ trạng thái đúng:", sentenceWithBlank: "外面很冷，门一直关 ___ 。", options: ["着", "过", "的", "得"], correctOption: "着", answerPinyin: "Wàimiàn hěn lěng, mén yìzhí guān zhe.", answerVi: "Bên ngoài rất lạnh, cửa vẫn đóng kín.", explanation: "Trạng thái đóng cửa được duy trì dùng 关着." },
    ],
  },
  {
    id: "hsk2-de-complement",
    hsk: 2,
    category: "Câu so sánh & Đặc biệt",
    title: "Bổ ngữ trình độ với 得 (de — nói giỏi, viết đẹp)",
    pattern: "Động từ + 得 + 很 / 真 / 非常 + Tính từ",
    summary: "Đánh giá mức độ, chất lượng của một hành động (nói lưu loát, chạy nhanh, nấu ngon). Nếu động từ có tân ngữ phải lặp lại động từ!",
    vnTrap: { wrong: "他说汉语很好 / 她写汉字很漂亮", right: "他说汉语说得很好 / 她汉字写得很漂亮", reason: "Người Việt hay dịch thẳng 'nói tiếng Hán rất tốt' mà quên 得 và quy tắc lặp động từ!" },
    examples: [
      { hanzi: "你的中文说得非常流利！", pinyin: "Nǐ de Zhōngwén shuō de fēicháng liúlì!", vi: "Tiếng Trung của bạn nói cực kỳ trôi chảy!", highlight: "说得非常流利" },
      { hanzi: "他说汉语说得很标准。", pinyin: "Tā shuō Hànyǔ shuō de hěn biāozhǔn.", vi: "Anh ấy nói tiếng Hán rất chuẩn.", highlight: "说得很标准" },
      { hanzi: "妈妈做菜做得真好吃。", pinyin: "Māma zuòcài zuò de zhēn hǎochī.", vi: "Mẹ nấu ăn ngon thật sự.", highlight: "做得真好吃" },
      { hanzi: "今天我起得比平时早。", pinyin: "Jīntiān wǒ qǐ de bǐ píngshí zǎo.", vi: "Hôm nay tôi dậy sớm hơn bình thường.", highlight: "起得…早" },
    ],
    exercises: [
      { id: "g23-r", type: "reorder", prompt: "Ghép câu: 'Cô ấy hát rất hay'", tokens: ["很好听", "唱得", "她"], correctOrder: ["她", "唱得", "很好听"], answerPinyin: "Tā chàng de hěn hǎotīng.", answerVi: "Cô ấy hát rất hay.", explanation: "Động từ (唱) + 得 + Phó từ mức độ (很) + Tính từ (好听)." },
      { id: "g23-f", type: "fill", prompt: "Chọn chữ đúng trong 3 chữ de (的/得/地):", sentenceWithBlank: "你的汉字写 ___ 真漂亮！", options: ["得", "的", "地", "了"], correctOption: "得", answerPinyin: "Nǐ de Hànzì xiě de zhēn piàoliang!", answerVi: "Chữ Hán của bạn viết đẹp thật đấy!", explanation: "Đứng SAU động từ 写 để nối với bổ ngữ đánh giá 漂亮 → dùng 得." },
    ],
  },
  {
    id: "hsk2-result-complement",
    hsk: 2,
    category: "Cấu trúc cơ bản",
    title: "Bổ ngữ kết quả (听懂 · 看完 · 找到 · 买到)",
    pattern: "Động từ + Kết quả (完 / 懂 / 见 / 到 / 错 / 好)",
    summary: "Tiếng Trung tách hành động (看 = nhìn, 找 = tìm) với kết quả (看见 = thấy, 找到 = tìm ra). Phủ định dùng 没 (没听懂 = nghe chưa hiểu).",
    vnTrap: { wrong: "我听了但是不懂 (dài dòng) / 我不找到手机", right: "我没听懂 / 我没找到手机", reason: "Ghép trực tiếp 听+懂, 找+到 và phủ định bằng 没 (vì kết quả chưa xảy ra)." },
    examples: [
      { hanzi: "我把今天的作业做完了。", pinyin: "Wǒ bǎ jīntiān de zuòyè zuòwán le.", vi: "Tôi đã làm xong bài tập hôm nay.", highlight: "做完" },
      { hanzi: "请问刚才那句话你听懂了吗？", pinyin: "Qǐngwèn gāngcái nà jù huà nǐ tīngdǒng le ma?", vi: "Câu vừa nãy bạn nghe hiểu chưa?", highlight: "听懂" },
      { hanzi: "太好了，我买到高铁票了！", pinyin: "Tài hǎo le, wǒ mǎidào gāotiěpiào le!", vi: "Tuyệt quá, tôi mua được vé tàu cao tốc rồi!", highlight: "买到" },
      { hanzi: "不好意思，我写错了一个字。", pinyin: "Bù hǎoyìsi, wǒ xiěcuò le yí gè zì.", vi: "Ngại quá, tôi viết sai mất một chữ.", highlight: "写错" },
    ],
    exercises: [
      { id: "g24-r", type: "reorder", prompt: "Ghép câu: 'Tôi đã tìm thấy hộ chiếu rồi'", tokens: ["找到", "我", "护照了"], correctOrder: ["我", "找到", "护照了"], answerPinyin: "Wǒ zhǎodào hùzhào le.", answerVi: "Tôi đã tìm thấy hộ chiếu rồi.", explanation: "找 (tìm) + 到 (đạt kết quả) = tìm thấy." },
      { id: "g24-f", type: "fill", prompt: "Chọn bổ ngữ kết quả cho 'đọc xong cuốn sách':", sentenceWithBlank: "这本书我已经看 ___ 了。", options: ["完", "着", "在", "很"], correctOption: "完", answerPinyin: "Zhè běn shū wǒ yǐjīng kànwán le.", answerVi: "Cuốn sách này tôi đã đọc xong rồi.", explanation: "看完 (kànwán) = xem xong / đọc xong." },
    ],
  },
  {
    id: "hsk2-kuaiyao-le",
    hsk: 2,
    category: "Lượng từ & Phó từ",
    title: "Sắp xảy ra: 快要 / 要 + Động từ + 了",
    pattern: "(快)要 + Hành động / Sự việc + 了",
    summary: "Diễn tả sự việc sắp sửa xảy ra trong tương lai gần. Lưu ý: nếu có mốc thời gian cụ thể (ví dụ 明天) thì chỉ dùng 要…了, không dùng 快要!",
    vnTrap: { wrong: "下周快要考试了", right: "下周就要考试了 / 快要考试了", reason: "Khi đã có thời gian cụ thể (下周, 明天), dùng 就要…了 (bỏ chữ 快)." },
    examples: [
      { hanzi: "天阴了，快要下雨了。", pinyin: "Tiān yīn le, kuài yào xiàyǔ le.", vi: "Trời âm u rồi, sắp mưa rồi.", highlight: "快要…了" },
      { hanzi: "快到站了，请准备下车。", pinyin: "Kuài dàozhàn le, qǐng zhǔnbèi xiàchē.", vi: "Sắp tới trạm rồi, chuẩn bị xuống xe nhé.", highlight: "快…了" },
      { hanzi: "下个月我就要去北京了。", pinyin: "Xià gè yuè wǒ jiù yào qù Běijīng le.", vi: "Tháng sau tôi sắp đi Bắc Kinh rồi.", highlight: "就要…了" },
      { hanzi: "新年快到了，大家都很高兴。", pinyin: "Xīnnián kuài dào le, dàjiā dōu hěn gāoxìng.", vi: "Năm mới sắp đến rồi, ai cũng vui vẻ.", highlight: "快到了" },
    ],
    exercises: [
      { id: "g25-r", type: "reorder", prompt: "Ghép câu: 'Sắp mưa rồi'", tokens: ["下雨", "快要", "了"], correctOrder: ["快要", "下雨", "了"], answerPinyin: "Kuài yào xiàyǔ le.", answerVi: "Sắp mưa rồi.", explanation: "Cấu trúc cố định 快要 + Động từ + 了." },
      { id: "g25-f", type: "fill", prompt: "Chọn đáp án đúng khi có thời gian cụ thể 'Ngày mai':", sentenceWithBlank: "明天 ___ 考试了，今晚早点睡吧。", options: ["就要", "快要", "正在", "已经"], correctOption: "就要", answerPinyin: "Míngtiān jiù yào kǎoshì le, jīnwǎn zǎodiǎn shuì ba.", answerVi: "Ngày mai sắp thi rồi, tối nay ngủ sớm đi.", explanation: "Có trạng ngữ thời gian cụ thể (明天) dùng 就要…了." },
    ],
  },
  {
    id: "hsk2-jiu-vs-cai",
    hsk: 2,
    category: "Lượng từ & Phó từ",
    title: "Cặp phó từ thần thánh: 就 (sớm/nhanh) vs 才 (muộn/chậm)",
    pattern: "Thời gian + 就 + Động từ + 了 (sớm/nhanh) ↔ Thời gian + 才 + Động từ (muộn/khó, KHÔNG dùng 了)",
    summary: "就 nhấn mạnh việc xảy ra sớm, nhanh, dễ dàng; 才 nhấn mạnh xảy ra muộn, lâu, khó khăn (và câu dùng 才 thường KHÔNG có 了 cuối câu).",
    vnTrap: { wrong: "我等了一个小时他就来了 / 晚上十点他才回家了", right: "我五分钟就到了 / 晚上十点他才回家", reason: "Đợi lâu/về muộn dùng 才 (bỏ 了 cuối câu); đến sớm/nhanh dùng 就." },
    examples: [
      { hanzi: "八点上课，他七点半就到了。", pinyin: "Bā diǎn shàngkè, tā qī diǎn bàn jiù dào le.", vi: "8 giờ vào học mà 7h30 cậu ấy đã tới rồi.", highlight: "就到了" },
      { hanzi: "八点上课，他八点半才来。", pinyin: "Bā diǎn shàngkè, tā bā diǎn bàn cái lái.", vi: "8 giờ vào học mà 8h30 cậu ấy mới tới.", highlight: "才来" },
      { hanzi: "坐高铁两个小时就到上海了。", pinyin: "Zuò gāotiě liǎng gè xiǎoshí jiù dào Shànghǎi le.", vi: "Đi tàu cao tốc chỉ 2 tiếng là tới Thượng Hải rồi.", highlight: "就到" },
      { hanzi: "我找了半天才找到护照。", pinyin: "Wǒ zhǎo le bàntiān cái zhǎodào hùzhào.", vi: "Tôi tìm mãi nửa buổi mới thấy hộ chiếu.", highlight: "才找到" },
    ],
    exercises: [
      { id: "g26-r", type: "reorder", prompt: "Ghép câu: '10 phút nữa tôi tới ngay'", tokens: ["就到", "十分钟", "我"], correctOrder: ["我", "十分钟", "就到"], answerPinyin: "Wǒ shí fēnzhōng jiù dào.", answerVi: "10 phút nữa tôi tới ngay.", explanation: "Nhấn mạnh nhanh chóng dùng 就." },
      { id: "g26-f", type: "fill", prompt: "Điền 就 hoặc 才 cho tình huống về rất muộn:", sentenceWithBlank: "昨晚加班，我半夜十二点 ___ 回家。", options: ["才", "就", "已经", "正在"], correctOption: "才", answerPinyin: "Zuówǎn jiābān, wǒ bànyè shí'èr diǎn cái huíjiā.", answerVi: "Tối qua tăng ca, nửa đêm 12 giờ tôi mới về nhà.", explanation: "12 giờ đêm mới về (rất muộn) → bắt buộc dùng 才." },
    ],
  },

  // === HSK 3 (+6) ===
  {
    id: "hsk3-bei-passive",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Câu bị động chữ 被 (bèi — bị / được)",
    pattern: "Đối tượng chịu tác động + 被 + (Người gây ra) + Động từ + Thành phần khác",
    summary: "Diễn tả hành động bị tác động (thường mang sắc thái không mong muốn hoặc nhấn mạnh kết quả). Sau động từ phải có thành phần bổ sung (了, 走, 坏…).",
    vnTrap: { wrong: "我的手机被偷 / 杯子被弟弟打", right: "我的手机被偷走了 / 杯子被弟弟打破了", reason: "Động từ trong câu chữ 被 KHÔNG đứng trơ trọi một mình — luôn cần 了 hoặc bổ ngữ kết quả đi kèm!" },
    examples: [
      { hanzi: "我的雨伞被同学借走了。", pinyin: "Wǒ de yǔsǎn bèi tóngxué jièzǒu le.", vi: "Chiếc ô của tôi bị bạn học mượn đi rồi.", highlight: "被…借走了" },
      { hanzi: "蛋糕被弟弟吃光了！", pinyin: "Dàngāo bèi dìdi chīguāng le!", vi: "Bánh kem bị em trai ăn sạch sẽ rồi!", highlight: "被…吃光了" },
      { hanzi: "那本词典被放在书架上了。", pinyin: "Nà běn cídiǎn bèi fàng zài shūjià shàng le.", vi: "Cuốn từ điển kia được đặt lên giá sách rồi.", highlight: "被放在" },
      { hanzi: "因为大雨，航班被取消了。", pinyin: "Yīnwèi dàyǔ, hángbān bèi qǔxiāo le.", vi: "Vì mưa to, chuyến bay đã bị hủy rồi.", highlight: "被取消了" },
    ],
    exercises: [
      { id: "g31-r", type: "reorder", prompt: "Ghép câu: 'Chuyến bay bị hủy rồi'", tokens: ["取消了", "航班", "被"], correctOrder: ["航班", "被", "取消了"], answerPinyin: "Hángbān bèi qǔxiāo le.", answerVi: "Chuyến bay đã bị hủy rồi.", explanation: "Đối tượng (航班) + 被 + Động từ kết quả (取消了)." },
      { id: "g31-f", type: "fill", prompt: "Chọn câu bị động ĐÚNG:", sentenceWithBlank: "桌上的苹果 ___ 小猫碰掉了。", options: ["被", "把", "比", "从"], correctOption: "被", answerPinyin: "Zhuōshàng de píngguǒ bèi xiǎo māo pèngdiào le.", answerVi: "Quả táo trên bàn bị chú mèo hất rơi mất rồi.", explanation: "Quả táo là đối tượng chịu tác động → dùng 被." },
    ],
  },
  {
    id: "hsk3-yibian-yibian",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Hai hành động song song: 一边…一边…",
    pattern: "Chủ ngữ + 一边 + Động từ 1，一边 + Động từ 2",
    summary: "Diễn tả một người làm đồng thời hai hành động cùng một lúc (vừa ăn vừa xem phim, vừa đi dạo vừa nghe nhạc).",
    vnTrap: { wrong: "一边我吃饭，一边我看电视", right: "我一边吃饭，一边看电视", reason: "Cùng một chủ ngữ thì đặt Chủ ngữ (我) ở ĐẦU câu, trước chữ 一边 đầu tiên." },
    examples: [
      { hanzi: "我喜欢一边喝咖啡一边看书。", pinyin: "Wǒ xǐhuan yìbiān hē kāfēi yìbiān kànshū.", vi: "Tôi thích vừa uống cà phê vừa đọc sách.", highlight: "一边…一边" },
      { hanzi: "他一边听中文播客，一边跑步。", pinyin: "Tā yìbiān tīng Zhōngwén bōkè, yìbiān pǎobù.", vi: "Anh ấy vừa nghe podcast tiếng Trung vừa chạy bộ.", highlight: "一边…一边" },
      { hanzi: "我们一边吃火锅，一边聊天吧！", pinyin: "Wǒmen yìbiān chī huǒguō, yìbiān liáotiān ba!", vi: "Chúng ta vừa ăn lẩu vừa trò chuyện nhé!", highlight: "一边…一边" },
      { hanzi: "开车的时候不要一边看手机一边开车。", pinyin: "Kāichē de shíhou búyào yìbiān kàn shǒujī yìbiān kāichē.", vi: "Lái xe đừng vừa nhìn điện thoại vừa lái.", highlight: "一边…一边" },
    ],
    exercises: [
      { id: "g32-r", type: "reorder", prompt: "Ghép câu: 'Cô ấy vừa nghe nhạc vừa làm bài tập'", tokens: ["听音乐", "一边", "做作业", "她", "一边"], correctOrder: ["她", "一边", "听音乐", "一边", "做作业"], answerPinyin: "Tā yìbiān tīng yīnyuè yìbiān zuò zuòyè.", answerVi: "Cô ấy vừa nghe nhạc vừa làm bài tập.", explanation: "Đặt chủ ngữ 她 trước cặp 一边 V1 一边 V2." },
      { id: "g32-f", type: "fill", prompt: "Chọn cặp cấu trúc làm 2 việc cùng lúc:", sentenceWithBlank: "妈妈 ___ 做饭，___ 唱歌。", options: ["一边…一边", "因为…所以", "虽然…但是", "除了…以外"], correctOption: "一边…一边", answerPinyin: "Māma yìbiān zuòfàn, yìbiān chànggē.", answerVi: "Mẹ vừa nấu cơm vừa hát.", explanation: "Hai hành động diễn ra đồng thời dùng 一边…一边." },
    ],
  },
  {
    id: "hsk3-yue-yue",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Càng ngày càng: 越来越 & 越 A 越 B",
    pattern: "Chủ ngữ + 越来越 + Tính từ · 越 + Động từ 1 + 越 + Tính từ / Động từ 2",
    summary: "越来越 nhấn mạnh sự biến đổi theo thời gian (càng ngày càng giỏi); 越 A 越 B nhấn mạnh B tăng theo A (càng học càng thích).",
    vnTrap: { wrong: "我的中文越来越很好", right: "我的中文越来越好", reason: "越来越 đã mang nghĩa mức độ cao nên TUYỆT ĐỐI không thêm 很 hay 非常 phía sau!" },
    examples: [
      { hanzi: "你的中文说得越来越流利了！", pinyin: "Nǐ de Zhōngwén shuō de yuèláiyuè liúlì le!", vi: "Tiếng Trung của bạn nói càng ngày càng trôi chảy!", highlight: "越来越" },
      { hanzi: "天气越来越冷，多穿点衣服。", pinyin: "Tiānqì yuèláiyuè lěng, duō chuān diǎn yīfu.", vi: "Trời càng lúc càng lạnh, mặc thêm áo nhé.", highlight: "越来越冷" },
      { hanzi: "中文越学越有意思！", pinyin: "Zhōngwén yuè xué yuè yǒu yìsi!", vi: "Tiếng Trung càng học càng thấy thú vị!", highlight: "越学越" },
      { hanzi: "雨越下越大了。", pinyin: "Yǔ yuè xià yuè dà le.", vi: "Mưa rơi càng lúc càng to rồi.", highlight: "越下越大" },
    ],
    exercises: [
      { id: "g33-r", type: "reorder", prompt: "Ghép câu: 'Tiếng Trung càng học càng dễ'", tokens: ["越容易", "越学", "中文"], correctOrder: ["中文", "越学", "越容易"], answerPinyin: "Zhōngwén yuè xué yuè róngyì.", answerVi: "Tiếng Trung càng học càng dễ.", explanation: "Cấu trúc 越 + Hành động + 越 + Tính từ." },
      { id: "g33-f", type: "fill", prompt: "Chọn câu ĐÚNG (tránh bẫy thêm 很!):", sentenceWithBlank: "现在去中国旅游的越南人 ___ 多。", options: ["越来越", "越来越很", "很越来越", "越非常"], correctOption: "越来越", answerPinyin: "Xiànzài qù Zhōngguó lǚyóu de Yuènán rén yuèláiyuè duō.", answerVi: "Hiện nay người Việt sang Trung Quốc du lịch càng ngày càng nhiều.", explanation: "Sau 越来越 đặt thẳng tính từ 多, không thêm 很." },
    ],
  },
  {
    id: "hsk3-chule-yiwai",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Ngoài … ra: 除了…以外，还 / 都…",
    pattern: "除了 + A + (以外)，B + 还… (bổ sung) · 除了 + A + (以外)，B + 都… (loại trừ)",
    summary: "Cực kỳ hay gặp trong HSK 3! Nhìn chữ 还 (còn thêm cả A) hay 都 (trừ A ra còn lại đều thế) ở vế sau để phân biệt bổ sung hay loại trừ.",
    vnTrap: { wrong: "除了学习中文，我都学习英语", right: "除了中文以外，我还学习英语", reason: "Bao gồm thêm (cũng học cả hai) phải dùng 还 / 也, KHÔNG dùng 都 (đổi hẳn nghĩa thành không học tiếng Trung!)." },
    examples: [
      { hanzi: "除了英语以外，我还会说中文。", pinyin: "Chúle Yīngyǔ yǐwài, wǒ hái huì shuō Zhōngwén.", vi: "Ngoài tiếng Anh ra, tôi còn biết nói tiếng Trung.", highlight: "除了…以外，还" },
      { hanzi: "除了小王以外，大家都来了。", pinyin: "Chúle Xiǎowáng yǐwài, dàjiā dōu lái le.", vi: "Trừ Tiểu Vương ra, mọi người đều đã đến.", highlight: "除了…以外，都" },
      { hanzi: "除了烤鸭，北京还有炸酱面。", pinyin: "Chúle kǎoyā, Běijīng hái yǒu zhájiàngmiàn.", vi: "Ngoài vịt quay, Bắc Kinh còn có mì tương đen.", highlight: "除了…还有" },
      { hanzi: "除了辣的菜以外，别的我都吃。", pinyin: "Chúle là de cài yǐwài, biéde wǒ dōu chī.", vi: "Trừ đồ cay ra, món khác tôi ăn hết.", highlight: "除了…都" },
    ],
    exercises: [
      { id: "g34-r", type: "reorder", prompt: "Ghép câu: 'Ngoài trà sữa ra, tôi còn thích cà phê'", tokens: ["还喜欢咖啡", "除了奶茶以外", "我"], correctOrder: ["除了奶茶以外", "我", "还喜欢咖啡"], answerPinyin: "Chúle nǎichá yǐwài, wǒ hái xǐhuan kāfēi.", answerVi: "Ngoài trà sữa ra, tôi còn thích cà phê.", explanation: "除了 A 以外，Chủ ngữ + 还 + B." },
      { id: "g34-f", type: "fill", prompt: "Chọn phó từ vế sau cho nghĩa BỔ SUNG (thích cả 2):", sentenceWithBlank: "除了看电影以外，我 ___ 喜欢听音乐。", options: ["还", "都", "才", "被"], correctOption: "还", answerPinyin: "Chúle kàn diànyǐng yǐwài, wǒ hái xǐhuan tīng yīnyuè.", answerVi: "Ngoài xem phim ra, tôi còn thích nghe nhạc.", explanation: "Bổ sung thêm dùng 还 (còn)." },
    ],
  },
  {
    id: "hsk3-ruguo-jiu",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Câu điều kiện: 如果…就… & 只要…就…",
    pattern: "如果 + Điều kiện，(Chủ ngữ) + 就 + Kết quả",
    summary: "如果…就… nghĩa là 'Nếu… thì…'; 只要…就… nghĩa là 'Chỉ cần… thì…'. Lưu ý chữ 就 luôn đứng SAU chủ ngữ vế hai!",
    vnTrap: { wrong: "如果明天下雨，就我不去了", right: "如果明天下雨，我就不去了", reason: "Tiếng Việt nói 'thì tôi không đi' (thì đứng trước tôi), nhưng trong tiếng Trung 就 BẮT BUỘC đứng SAU chủ ngữ (我就)!" },
    examples: [
      { hanzi: "如果明天下雨，我们就不去公园了。", pinyin: "Rúguǒ míngtiān xiàyǔ, wǒmen jiù bú qù gōngyuán le.", vi: "Nếu mai mưa thì chúng ta không đi công viên nữa.", highlight: "如果…就" },
      { hanzi: "如果你有问题，随时给我发微信。", pinyin: "Rúguǒ nǐ yǒu wèntí, suíshí gěi wǒ fā Wēixìn.", vi: "Nếu bạn có câu hỏi, cứ nhắn WeChat cho tôi bất cứ lúc nào.", highlight: "如果" },
      { hanzi: "只要每天坚持十五分钟，就能进步。", pinyin: "Zhǐyào měitiān jiānchí shíwǔ fēnzhōng, jiù néng jìnbù.", vi: "Chỉ cần kiên trì 15 phút mỗi ngày là sẽ tiến bộ.", highlight: "只要…就" },
      { hanzi: "如果价格合适，我们就合作吧。", pinyin: "Rúguǒ jiàgé héshì, wǒmen jiù hézuò ba.", vi: "Nếu giá hợp lý thì chúng ta hợp tác nhé.", highlight: "如果…就" },
    ],
    exercises: [
      { id: "g35-r", type: "reorder", prompt: "Ghép câu: 'Nếu bạn rảnh thì chúng ta đi ăn lẩu'", tokens: ["我们就去吃火锅", "你有空", "如果"], correctOrder: ["如果", "你有空", "我们就去吃火锅"], answerPinyin: "Rúguǒ nǐ yǒukòng, wǒmen jiù qù chī huǒguō.", answerVi: "Nếu bạn rảnh thì tụi mình đi ăn lẩu.", explanation: "如果 + điều kiện, Chủ ngữ (我们) + 就 + hành động." },
      { id: "g35-f", type: "fill", prompt: "Chọn vế hai ĐÚNG vị trí chữ 就:", sentenceWithBlank: "如果这件衣服打折，___ 买两件。", options: ["我就", "就我", "我才", "才我"], correctOption: "我就", answerPinyin: "Rúguǒ zhè jiàn yīfu dǎzhé, wǒ jiù mǎi liǎng jiàn.", answerVi: "Nếu chiếc áo này giảm giá thì tôi mua hai cái.", explanation: "Phó từ 就 bắt buộc đứng SAU chủ ngữ 我 (我就)." },
    ],
  },
  {
    id: "hsk3-potential-complement",
    hsk: 3,
    category: "Câu so sánh & Đặc biệt",
    title: "Bổ ngữ khả năng: 看得懂 / 听不清楚 / 买不到",
    pattern: "Động từ + 得 + Bổ ngữ (làm nổi) ↔ Động từ + 不 + Bổ ngữ (không làm nổi)",
    summary: "Chèn 得 (có thể đạt kết quả) hoặc 不 (không thể đạt kết quả) vào giữa động từ và bổ ngữ kết quả — cách nói cực kỳ chuẩn bản xứ!",
    vnTrap: { wrong: "我不可以听懂 / 我不能吃完", right: "我听不懂 / 我吃不完", reason: "Người bản xứ rất ít nói 不能听懂; họ nói gọn là 听不懂 (nghe không hiểu), 吃不完 (ăn không hết), 买不到 (không mua được)." },
    examples: [
      { hanzi: "没有拼音我也看得懂这个故事！", pinyin: "Méiyǒu pīnyīn wǒ yě kàndedǒng zhège gùshi!", vi: "Không có Pinyin tôi cũng đọc hiểu truyện này!", highlight: "看得懂" },
      { hanzi: "这里太吵了，我听不清楚。", pinyin: "Zhèlǐ tài chǎo le, wǒ tīng bù qīngchu.", vi: "Ở đây ồn quá, tôi nghe không rõ.", highlight: "听不清楚" },
      { hanzi: "菜点太多了，我们吃不完。", pinyin: "Cài diǎn tài duō le, wǒmen chī bù wán.", vi: "Gọi nhiều món quá, tụi mình ăn không hết.", highlight: "吃不完" },
      { hanzi: "春节的火车票很难买，买不到。", pinyin: "Chūnjié de huǒchēpiào hěn nán mǎi, mǎi bú dào.", vi: "Vé tàu dịp Tết khó mua lắm, không mua nổi.", highlight: "买不到" },
    ],
    exercises: [
      { id: "g36-r", type: "reorder", prompt: "Ghép câu: 'Cậu ấy nói nhanh quá, tôi nghe không hiểu'", tokens: ["太快了", "我听不懂", "他说得"], correctOrder: ["他说得", "太快了", "我听不懂"], answerPinyin: "Tā shuō de tài kuài le, wǒ tīng bù dǒng.", answerVi: "Cậu ấy nói nhanh quá, tôi nghe không hiểu.", explanation: "听不懂 = không nghe hiểu nổi (bổ ngữ khả năng)." },
      { id: "g36-f", type: "fill", prompt: "Chọn cách nói bản xứ cho 'tôi ăn không hết':", sentenceWithBlank: "这碗面太大了，我 ___ 。", options: ["吃不完", "不吃完", "没吃完得", "吃得不完"], correctOption: "吃不完", answerPinyin: "Zhè wǎn miàn tài dà le, wǒ chī bù wán.", answerVi: "Tô mì này to quá, tôi ăn không hết nổi.", explanation: "Phủ định bổ ngữ khả năng chèn 不 vào giữa: 吃不完." },
    ],
  },
];

/**
 * 8 Cặp Từ Dễ Nhầm Kinh Điển Cho Người Việt (Confusing Words Handbook)
 */
export const CONFUSING_WORDS: ConfusingWordPair[] = [
  {
    id: "cw-er-liang",
    hsk: 1,
    title: "二 (èr) vs 两 (liǎng) — Đều là số 2 nhưng dùng KHÁC nhau!",
    words: [
      { hanzi: "二", pinyin: "èr", coreRule: "Đếm số 1-2-3, số thứ tự (第二), ngày tháng (二月), số điện thoại/phòng", exampleHanzi: "二月二日 · 第二课", examplePinyin: "èr yuè èr rì · dì-èr kè", exampleVi: "Ngày 2 tháng 2 · Bài số 2" },
      { hanzi: "两", pinyin: "liǎng", coreRule: "Đứng TRƯỚC lượng từ (两个, 两杯, 两点, 两百/两千)", exampleHanzi: "两杯奶茶 · 下午两点", examplePinyin: "liǎng bēi nǎichá · xiàwǔ liǎng diǎn", exampleVi: "2 ly trà sữa · 2 giờ chiều" },
    ],
    quickTip: "Cứ thấy lượng từ (个, 杯, 本, 点, 岁) phía sau là chọn 两 ngay! Đếm số thuần/ngày tháng dùng 二.",
    quiz: { sentence: "请问，我可以买 ___ 张火车票吗？", options: ["两", "二"], correct: "两", explanation: "Trước lượng từ 张 (tấm vé) bắt buộc dùng 两." },
  },
  {
    id: "cw-bu-mei",
    hsk: 1,
    title: "不 (bù) vs 没 (méi) — Đều là 'không' nhưng chia thời & động từ!",
    words: [
      { hanzi: "不", pinyin: "bù", coreRule: "Phủ định hiện tại, tương lai, thói quen, tính từ (不热), động từ 是", exampleHanzi: "我不喝咖啡 · 今天不冷", examplePinyin: "Wǒ bù hē kāfēi · Jīntiān bù lěng", exampleVi: "Tôi không uống cà phê (thói quen) · Nay không lạnh" },
      { hanzi: "没", pinyin: "méi", coreRule: "Phủ định quá khứ (đã không làm) và BẮT BUỘC cho chữ 有 (没有)", exampleHanzi: "昨天我没去上班 · 我没有钱", examplePinyin: "Zuótiān wǒ méi qù shàngbān · Wǒ méiyǒu qián", exampleVi: "Hôm qua tôi không đi làm · Tôi không có tiền" },
    ],
    quickTip: "Cấm tuyệt đối nói 不有! Quá khứ đã không xảy ra dùng 没 (và bỏ 了 cuối câu).",
    quiz: { sentence: "昨天太累了，我 ___ 去公园跑步。", options: ["没", "不"], correct: "没", explanation: "Hành động trong quá khứ (昨天) đã không xảy ra → dùng 没." },
  },
  {
    id: "cw-zhidao-renshi",
    hsk: 2,
    title: "知道 (zhīdào) vs 认识 (rènshi) — Đều dịch là 'biết'!",
    words: [
      { hanzi: "知道", pinyin: "zhīdào", coreRule: "Biết thông tin, sự thật, đường đi, câu trả lời", exampleHanzi: "你知道地铁站在哪儿吗？", examplePinyin: "Nǐ zhīdào dìtiězhàn zài nǎr ma?", exampleVi: "Bạn có biết ga tàu điện ở đâu không?" },
      { hanzi: "认识", pinyin: "rènshi", coreRule: "Quen biết con người, nhận mặt chữ Hán", exampleHanzi: "很高兴认识你！我认识两百个汉字。", examplePinyin: "Hěn gāoxìng rènshi nǐ! Wǒ rènshi liǎngbǎi gè Hànzì.", exampleVi: "Rất vui được quen bạn! Tôi nhận biết 200 chữ Hán." },
    ],
    quickTip: "Quen NGƯỜI hoặc nhận mặt CHỮ HÁN → 认识; biết SỰ VIỆC/THÔNG TIN → 知道; biết KỸ NĂNG (nói tiếng Trung, lái xe) → 会!",
    quiz: { sentence: "你 ___ 那位新来的中文老师吗？", options: ["认识", "知道"], correct: "认识", explanation: "Quen biết một người (老师) bắt buộc dùng 认识." },
  },
  {
    id: "cw-yidian-youdian",
    hsk: 2,
    title: "一点儿 (yìdiǎnr) vs 有点儿 (yǒudiǎnr) — Đều là 'một chút'!",
    words: [
      { hanzi: "一点儿", pinyin: "yìdiǎnr", coreRule: "Đứng SAU tính từ (便宜一点儿) hoặc TRƯỚC danh từ (喝一点儿水)", exampleHanzi: "请说慢一点儿 · 可以便宜一点儿吗？", examplePinyin: "Qǐng shuō màn yìdiǎnr · Kěyǐ piányi yìdiǎnr ma?", exampleVi: "Nói chậm một chút · Bớt rẻ một chút được không?" },
      { hanzi: "有点儿", pinyin: "yǒudiǎnr", coreRule: "Đứng TRƯỚC tính từ, thường mang sắc thái chê nhẹ / không như ý", exampleHanzi: "这件衣服有点儿贵 · 我有点儿累", examplePinyin: "Zhè jiàn yīfu yǒudiǎnr guì · Wǒ yǒudiǎnr lèi", exampleVi: "Áo này hơi đắt chút · Tôi hơi mệt chút" },
    ],
    quickTip: "Vị trí ngược nhau hoàn toàn: 有点儿 + Tính từ (hơi…), Tính từ + 一点儿 (…hơn chút)!",
    quiz: { sentence: "今天的咖啡 ___ 苦，请加一点儿糖。", options: ["有点儿", "一点儿"], correct: "有点儿", explanation: "Đứng TRƯỚC tính từ 苦 (đắng — hơi không như ý) phải dùng 有点儿." },
  },
  {
    id: "cw-haishi-huozhe",
    hsk: 2,
    title: "还是 (háishi) vs 或者 (huòzhě) — Đều là 'hay là / hoặc là'!",
    words: [
      { hanzi: "还是", pinyin: "háishi", coreRule: "Dùng trong CÂU HỎI lựa chọn (A hay B?)", exampleHanzi: "你喝茶还是喝咖啡？", examplePinyin: "Nǐ hē chá háishi hē kāfēi?", exampleVi: "Bạn uống trà hay uống cà phê?" },
      { hanzi: "或者", pinyin: "huòzhě", coreRule: "Dùng trong CÂU TRẦN THUẬT (A hoặc B đều được)", exampleHanzi: "周末我看书或者看电影。", examplePinyin: "Zhōumò wǒ kànshū huòzhě kàn diànyǐng.", exampleVi: "Cuối tuần tôi đọc sách hoặc xem phim." },
    ],
    quickTip: "Thấy dấu chấm hỏi '?' hỏi chọn 1 trong 2 → 还是; kể lại khả năng trong câu chấm '.' → 或者!",
    quiz: { sentence: "请问您用微信支付 ___ 支付宝付款？", options: ["还是", "或者"], correct: "还是", explanation: "Câu hỏi lựa chọn 1 trong 2 phương thức thanh toán dùng 还是." },
  },
  {
    id: "cw-3-de",
    hsk: 3,
    title: "Bộ 3 chữ 'de' huyền thoại: 的 · 得 · 地",
    words: [
      { hanzi: "的", pinyin: "de", coreRule: "Đứng TRƯỚC DANH TỪ (của / định ngữ miêu tả danh từ)", exampleHanzi: "漂亮的衣服 · 我的朋友", examplePinyin: "piàoliang de yīfu · wǒ de péngyou", exampleVi: "Bộ quần áo đẹp · Bạn của tôi" },
      { hanzi: "得", pinyin: "de", coreRule: "Đứng SAU ĐỘNG TỪ (đánh giá mức độ hành động)", exampleHanzi: "说得流利 · 写得漂亮", examplePinyin: "shuō de liúlì · xiě de piàoliang", exampleVi: "Nói trôi chảy · Viết đẹp" },
      { hanzi: "地", pinyin: "de", coreRule: "Đứng TRƯỚC ĐỘNG TỪ (biến tính từ thành trạng ngữ cách thức)", exampleHanzi: "认真地学习 · 高兴地说", examplePinyin: "rènzhēn de xuéxí · gāoxìng de shuō", exampleVi: "Học một cách nghiêm túc · Vui vẻ nói" },
    ],
    quickTip: "Thần chú 3 chữ: 的 + Danh từ | Động từ + 得 | Tính từ + 地 + Động từ!",
    quiz: { sentence: "同学们都在认真 ___ 听老师讲课。", options: ["地", "的", "得"], correct: "地", explanation: "Nối tính từ 认真 (nghiêm túc) phía TRƯỚC động từ 听 (nghe) → dùng 地!" },
  },
  {
    id: "cw-zai-you",
    hsk: 3,
    title: "再 (zài) vs 又 (yòu) — Đều là 'lại (lần nữa)'!",
    words: [
      { hanzi: "再", pinyin: "zài", coreRule: "Lặp lại ở TƯƠNG LAI (chưa xảy ra)", exampleHanzi: "欢迎下次再来！请再说一遍。", examplePinyin: "Huānyíng xià cì zài lái! Qǐng zài shuō yíbiàn.", exampleVi: "Hẹn lần sau lại đến! Hãy nói lại lần nữa." },
      { hanzi: "又", pinyin: "yòu", coreRule: "Đã lặp lại ở QUÁ KHỨ / HIỆN TẠI (xảy ra rồi!)", exampleHanzi: "昨天他迟到了，今天他又迟到了。", examplePinyin: "Zuótiān tā chídào le, jīntiān tā yòu chídào le.", exampleVi: "Hôm qua cậu ấy đi muộn, nay lại đi muộn nữa rồi." },
    ],
    quickTip: "Việc CHƯA xảy ra (hẹn lần sau) → 再; việc ĐÃ xảy ra lặp lại lần nữa → 又!",
    quiz: { sentence: "这部电影太好看了，我下周还想 ___ 看一遍！", options: ["再", "又"], correct: "再", explanation: "Tuần sau (tương lai chưa xảy ra) → dùng 再." },
  },
  {
    id: "cw-gang-gangcai",
    hsk: 3,
    title: "刚才 (gāngcái) vs 刚 (gāng) — Đều là 'vừa mới'!",
    words: [
      { hanzi: "刚才", pinyin: "gāngcái", coreRule: "Danh từ chỉ vài phút trước; đứng TRƯỚC hoặc SAU chủ ngữ, có thể nói 刚才的事", exampleHanzi: "刚才谁打电话了？", examplePinyin: "Gāngcái shéi dǎ diànhuà le?", exampleVi: "Vừa nãy ai gọi điện thế?" },
      { hanzi: "刚", pinyin: "gāng", coreRule: "Phó từ chỉ đứng TRƯỚC động từ (SAU chủ ngữ), có thể chỉ vài tháng trước (cảm giác ngắn)", exampleHanzi: "我刚来中国三个月。", examplePinyin: "Wǒ gāng lái Zhōngguó sān gè yuè.", exampleVi: "Tôi mới sang Trung Quốc 3 tháng." },
    ],
    quickTip: "Đứng đầu câu trước chủ ngữ chỉ có 刚才; đứng giữa Chủ ngữ và Động từ dùng 刚.",
    quiz: { sentence: "___ 在门口等你的人是谁？", options: ["刚才", "刚"], correct: "刚才", explanation: "Đứng đầu câu làm định ngữ thời gian → bắt buộc dùng 刚才." },
  },
];
