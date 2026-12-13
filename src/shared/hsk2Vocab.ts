import type { ToneNumber, VocabCard } from "./types";
import { detectToneFromPinyin } from "./pronunciationDialogues";

/**
 * 147 từ vựng HSK 2 chuẩn Hanban (kết hợp 3 từ HSK 2 trong curriculum.ts = Trọn bộ 150 từ HSK 2)
 * Định dạng tuple gọn nhẹ: [id, hanzi, pinyin, hanViet, vietnamese, topic, exHanzi, exPinyin, exVi]
 */
type CompactVocabTuple = [
  id: string,
  hanzi: string,
  pinyin: string,
  hanViet: string,
  vietnamese: string,
  topic: string,
  exHanzi: string,
  exPinyin: string,
  exVi: string,
];

function extractTonesFromPinyin(pinyin: string, hanzi: string): ToneNumber[] {
  const charCount = Array.from(hanzi).filter((c) => /[\u4e00-\u9fff]/.test(c)).length;
  const parts = pinyin
    .replace(/['’]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === charCount) {
    return parts.map((p) => detectToneFromPinyin(p));
  }
  const tones: ToneNumber[] = [];
  for (const ch of pinyin) {
    const t = detectToneFromPinyin(ch);
    if (t !== 5) tones.push(t);
  }
  while (tones.length < charCount) tones.push(5);
  return tones.slice(0, Math.max(1, charCount));
}

export function expandCompactVocab(
  tuples: CompactVocabTuple[],
  hsk: 1 | 2 | 3
): VocabCard[] {
  return tuples.map(
    ([id, hanzi, pinyin, hanViet, vietnamese, topic, exampleHanzi, examplePinyin, exampleVi]) => ({
      id,
      hsk,
      topic,
      hanzi,
      pinyin,
      tones: extractTonesFromPinyin(pinyin, hanzi),
      hanViet,
      vietnamese,
      radical: hanzi.slice(0, 1),
      radicalMeaning: `Âm Hán-Việt: ${hanViet} · Nhóm chủ đề ${topic}`,
      strokeCount: Math.max(4, hanzi.length * 6),
      mnemonic: `Ghi nhớ qua âm Hán-Việt "${hanViet}" (${vietnamese}) và đặt vào câu: ${exampleHanzi}`,
      exampleHanzi,
      examplePinyin,
      exampleVi,
    })
  );
}

const HSK2_TUPLES: CompactVocabTuple[] = [
  // Con người, Gia đình & Giao tiếp (25)
  ["hsk2-001", "哥哥", "gēge", "CA CA", "Anh trai", "Gia đình", "我哥哥在北京工作。", "Wǒ gēge zài Běijīng gōngzuò.", "Anh trai tôi làm việc ở Bắc Kinh."],
  ["hsk2-002", "姐姐", "jiějie", "TỶ TỶ", "Chị gái", "Gia đình", "姐姐比我大两岁。", "Jiějie bǐ wǒ dà liǎng suì.", "Chị gái lớn hơn tôi 2 tuổi."],
  ["hsk2-003", "弟弟", "dìdi", "ĐỆ ĐỆ", "Em trai", "Gia đình", "弟弟很喜欢踢足球。", "Dìdi hěn xǐhuan tī zúqiú.", "Em trai rất thích đá bóng."],
  ["hsk2-004", "妹妹", "mèimei", "MUỘI MUỘI", "Em gái", "Gia đình", "我妹妹今年上高中。", "Wǒ mèimei jīnnián shàng gāozhōng.", "Em gái tôi năm nay học cấp ba."],
  ["hsk2-005", "丈夫", "zhàngfu", "TRƯỢNG PHU", "Chồng", "Gia đình", "她丈夫是一名医生。", "Tā zhàngfu shì yì míng yīshēng.", "Chồng cô ấy là một bác sĩ."],
  ["hsk2-006", "妻子", "qīzi", "THÊ TỬ", "Vợ", "Gia đình", "他和妻子一起去旅游。", "Tā hé qīzi yìqǐ qù lǚyóu.", "Anh ấy đi du lịch cùng vợ."],
  ["hsk2-007", "孩子", "háizi", "HÀI TỬ", "Trẻ em, con cái", "Gia đình", "孩子们在公园里玩。", "Háizimen zài gōngyuán lǐ wán.", "Lũ trẻ đang chơi trong công viên."],
  ["hsk2-008", "男人", "nánrén", "NAM NHÂN", "Đàn ông", "Con người", "那个男人是我叔叔。", "Nàge nánrén shì wǒ shūshu.", "Người đàn ông kia là chú tôi."],
  ["hsk2-009", "女人", "nǚrén", "NỮ NHÂN", "Phụ nữ", "Con người", "她是一位很聪明的女人。", "Tā shì yí wèi hěn cōngming de nǚrén.", "Cô ấy là một người phụ nữ rất thông minh."],
  ["hsk2-010", "服务员", "fúwùyuán", "PHỤC VỤ VIÊN", "Nhân viên phục vụ", "Con người", "服务员，请给我一杯水。", "Fúwùyuán, qǐng gěi wǒ yì bēi shuǐ.", "Phục vụ ơi, cho tôi một ly nước."],
  ["hsk2-011", "大家", "dàjiā", "ĐẠI GIA", "Mọi người", "Đại từ", "大家好，很高兴认识你们。", "Dàjiā hǎo, hěn gāoxìng rènshi nǐmen.", "Chào mọi người, rất vui được quen các bạn."],
  ["hsk2-012", "每", "měi", "MỖI", "Mỗi, mọi", "Đại từ", "我每天学习半小时中文。", "Wǒ měitiān xuéxí bàn xiǎoshí Zhōngwén.", "Mỗi ngày tôi học tiếng Trung nửa tiếng."],
  ["hsk2-013", "它", "tā", "THA", "Nó (con vật, đồ vật)", "Đại từ", "这只小猫很可爱，我很喜欢它。", "Zhè zhī xiǎo māo hěn kě'ài, wǒ hěn xǐhuan tā.", "Chú mèo này rất dễ thương, tôi rất thích nó."],
  ["hsk2-014", "您", "nín", "NHĨ (KÍNH)", "Ngài, ông, bà (lịch sự)", "Đại từ", "请问您贵姓？", "Qǐngwèn nín guìxìng?", "Xin hỏi quý danh của ngài?"],
  ["hsk2-015", "姓", "xìng", "TÍNH", "Họ (họ tên)", "Giao tiếp", "我姓阮，叫阮明。", "Wǒ xìng Ruǎn, jiào Ruǎn Míng.", "Tôi họ Nguyễn, tên Nguyễn Minh."],
  ["hsk2-016", "介绍", "jièshào", "GIỚI THIỆU", "Giới thiệu", "Giao tiếp", "请先介绍一下你自己。", "Qǐng xiān jièshào yíxià nǐ zìjǐ.", "Xin hãy giới thiệu ngắn gọn về bản thân trước."],
  ["hsk2-017", "问", "wèn", "VẤN", "Hỏi", "Giao tiếp", "有问题可以随时问我。", "Yǒu wèntí kěyǐ suíshí wèn wǒ.", "Có thắc mắc có thể hỏi tôi bất cứ lúc nào."],
  ["hsk2-018", "回答", "huídá", "HỒI ĐÁP", "Trả lời", "Giao tiếp", "请用中文回答这个问题。", "Qǐng yòng Zhōngwén huídá zhège wèntí.", "Hãy trả lời câu hỏi này bằng tiếng Trung."],
  ["hsk2-019", "问题", "wèntí", "VẤN ĐỀ", "Câu hỏi, vấn đề", "Giao tiếp", "没问题，交给我吧！", "Méi wèntí, jiāo gěi wǒ ba!", "Không vấn đề, cứ giao cho tôi!"],
  ["hsk2-020", "意思", "yìsi", "Ý TỨ", "Ý nghĩa, thú vị", "Giao tiếp", "请问这句话是什么意思？", "Qǐngwèn zhè jù huà shì shénme yìsi?", "Xin hỏi câu này nghĩa là gì?"],
  ["hsk2-021", "告诉", "gàosu", "CÁO TỐ", "Nói cho biết, báo cho", "Giao tiếp", "请告诉我你的电话号码。", "Qǐng gàosu wǒ nǐ de diànhuà hàomǎ.", "Hãy cho tôi biết số điện thoại của bạn."],
  ["hsk2-022", "说话", "shuōhuà", "THUYẾT THOẠI", "Nói chuyện", "Giao tiếp", "他说话的速度很快。", "Tā shuōhuà de sùdù hěn kuài.", "Tốc độ nói chuyện của anh ấy rất nhanh."],
  ["hsk2-023", "欢迎", "huānyíng", "HOAN NGHÊNH", "Hoan nghênh, chào mừng", "Giao tiếp", "欢迎你来河内玩！", "Huānyíng nǐ lái Hénèi wán!", "Chào mừng bạn đến Hà Nội chơi!"],
  ["hsk2-024", "笑", "xiào", "TIẾU", "Cười", "Giao tiếp", "她笑起来非常好看。", "Tā xiào qǐlái fēicháng hǎokàn.", "Cô ấy cười lên rất đẹp."],
  ["hsk2-025", "希望", "xīwàng", "HY VỌNG", "Hy vọng", "Giao tiếp", "我希望今年通过HSK二级。", "Wǒ xīwàng jīnnián tōngguò HSK èr jí.", "Tôi hy vọng năm nay đỗ HSK 2."],

  // Thời gian, Số lượng & Vị trí (28)
  ["hsk2-026", "早上", "zǎoshang", "TẢO THƯỢNG", "Buổi sáng sớm", "Thời gian", "我每天早上七点起床。", "Wǒ měitiān zǎoshang qī diǎn qǐchuáng.", "Mỗi sáng tôi dậy lúc 7 giờ."],
  ["hsk2-027", "晚上", "wǎnshang", "VÃN THƯỢNG", "Buổi tối", "Thời gian", "今天晚上我们吃火锅吧。", "Jīntiān wǎnshang wǒmen chī huǒguō ba.", "Tối nay chúng ta ăn lẩu nhé."],
  ["hsk2-028", "时间", "shíjiān", "THỜI GIAN", "Thời gian", "Thời gian", "你周末有时间吗？", "Nǐ zhōumò yǒu shíjiān ma?", "Cuối tuần bạn có thời gian không?"],
  ["hsk2-029", "小时", "xiǎoshí", "TIỂU THỜI", "Tiếng đồng hồ, giờ", "Thời gian", "坐飞机需要两个小时。", "Zuò fēijī xūyào liǎng gè xiǎoshí.", "Đi máy bay mất 2 tiếng đồng hồ."],
  ["hsk2-030", "去年", "qùnián", "KHỨ NIÊN", "Năm ngoái", "Thời gian", "去年我去过一次上海。", "Qùnián wǒ qù guo yí cì Shànghǎi.", "Năm ngoái tôi từng đi Thượng Hải một lần."],
  ["hsk2-031", "生日", "shēngrì", "SINH NHẬT", "Sinh nhật", "Thời gian", "祝你生日快乐！", "Zhù nǐ shēngrì kuàilè!", "Chúc bạn sinh nhật vui vẻ!"],
  ["hsk2-032", "百", "bǎi", "BÁCH", "Trăm (100)", "Số đếm", "这件衣服两百块钱。", "Zhè jiàn yīfu liǎngbǎi kuài qián.", "Chiếc áo này 200 tệ."],
  ["hsk2-033", "千", "qiān", "THIÊN", "Nghìn (1.000)", "Số đếm", "这部手机三千块。", "Zhè bù shǒujī sānqiān kuài.", "Chiếc điện thoại này 3.000 tệ."],
  ["hsk2-034", "两", "liǎng", "LƯỠNG", "Hai (dùng trước lượng từ)", "Số đếm", "我要买两杯珍珠奶茶。", "Wǒ yào mǎi liǎng bēi zhēnzhū nǎichá.", "Tôi muốn mua 2 ly trà sữa trân châu."],
  ["hsk2-035", "第一", "dì-yī", "ĐỆ NHẤT", "Thứ nhất, đầu tiên", "Số đếm", "这是我第一次来北京。", "Zhè shì wǒ dì-yī cì lái Běijīng.", "Đây là lần đầu tiên tôi đến Bắc Kinh."],
  ["hsk2-036", "次", "cì", "THỨ", "Lần (lượng từ động tác)", "Lượng từ", "这部电影我看了两次。", "Zhè bù diànyǐng wǒ kàn le liǎng cì.", "Bộ phim này tôi đã xem 2 lần."],
  ["hsk2-037", "件", "jiàn", "KIỆN", "Chiếc (áo), việc (sự việc)", "Lượng từ", "这件白衬衫很好看。", "Zhè jiàn bái chènshān hěn hǎokàn.", "Chiếc áo sơ mi trắng này rất đẹp."],
  ["hsk2-038", "张", "zhāng", "TRƯƠNG", "Tờ, tấm, cái (bàn, vé, ảnh)", "Lượng từ", "请给我两张电影票。", "Qǐng gěi wǒ liǎng zhāng diànyǐngpiào.", "Cho tôi 2 tấm vé xem phim."],
  ["hsk2-039", "一下", "yíxià", "NHẤT HẠ", "Một chút, một lát", "Lượng từ", "请等我一下。", "Qǐng děng wǒ yíxià.", "Vui lòng đợi tôi một lát."],
  ["hsk2-040", "左边", "zuǒbiān", "TẢ BIÊN", "Bên trái", "Phương hướng", "超市在银行左边。", "Chāoshì zài yínháng zuǒbiān.", "Siêu thị ở bên trái ngân hàng."],
  ["hsk2-041", "右边", "yòubiān", "HỮU BIÊN", "Bên phải", "Phương hướng", "请往右边走两百米。", "Qǐng wǎng yòubiān zǒu liǎngbǎi mǐ.", "Hãy đi về bên phải 200 mét."],
  ["hsk2-042", "旁边", "pángbiān", "BÀNG BIÊN", "Bên cạnh", "Phương hướng", "我家旁边有一个公园。", "Wǒ jiā pángbiān yǒu yí gè gōngyuán.", "Bên cạnh nhà tôi có một công viên."],
  ["hsk2-043", "外", "wài", "NGOẠI", "Bên ngoài", "Phương hướng", "外面正在下雪。", "Wàimiàn zhèngzài xiàxuě.", "Bên ngoài tuyết đang rơi."],
  ["hsk2-044", "离", "lí", "LY", "Cách (khoảng cách)", "Phương hướng", "我家离地铁站很近。", "Wǒ jiā lí dìtiězhàn hěn jìn.", "Nhà tôi cách ga tàu điện rất gần."],
  ["hsk2-045", "从", "cóng", "TÒNG", "Từ (nơi chốn / thời gian)", "Phương hướng", "从河内到北京要四小时。", "Cóng Hénèi dào Běijīng yào sì xiǎoshí.", "Từ Hà Nội đến Bắc Kinh mất 4 tiếng."],
  ["hsk2-046", "到", "dào", "ĐÁO", "Đến, tới", "Phương hướng", "我晚上九点才到家。", "Wǒ wǎnshang jiǔ diǎn cái dào jiā.", "Tối 9 giờ tôi mới về đến nhà."],
  ["hsk2-047", "往", "wǎng", "VÃNG", "Về hướng, hướng tới", "Phương hướng", "一直往前走就到了。", "Yìzhí wǎng qián zǒu jiù dào le.", "Cứ đi thẳng về phía trước là tới."],
  ["hsk2-048", "路", "lù", "LỘ", "Con đường, tuyến xe", "Địa điểm", "请问这条路通往机场吗？", "Qǐngwèn zhè tiáo lù tōngwǎng jīchǎng ma?", "Xin hỏi con đường này đi ra sân bay phải không?"],
  ["hsk2-049", "机场", "jīchǎng", "CƠ TRƯỜNG", "Sân bay", "Địa điểm", "我去机场接朋友。", "Wǒ qù jīchǎng jiē péngyou.", "Tôi ra sân bay đón bạn."],
  ["hsk2-050", "宾馆", "bīnguǎn", "TÂN QUÁN", "Khách sạn", "Địa điểm", "这家宾馆非常干净。", "Zhè jiā bīnguǎn fēicháng gānjìng.", "Khách sạn này rất sạch sẽ."],
  ["hsk2-051", "公司", "gōngsī", "CÔNG TY", "Công ty", "Địa điểm", "我在一家科技公司上班。", "Wǒ zài yì jiā kējì gōngsī shàngbān.", "Tôi làm việc ở một công ty công nghệ."],
  ["hsk2-052", "教室", "jiàoshì", "GIÁO THẤT", "Phòng học", "Địa điểm", "同学们都在教室里。", "Tóngxuémen dōu zài jiàoshì lǐ.", "Các bạn học đều đang ở trong phòng học."],
  ["hsk2-053", "房间", "fángjiān", "PHÒNG GIAN", "Căn phòng", "Địa điểm", "我的房间在三楼。", "Wǒ de fángjiān zài sān lóu.", "Phòng của tôi ở tầng 3."],

  // Ẩm thực, Đời sống, Đồ vật & Cơ thể (30)
  ["hsk2-054", "咖啡", "kāfēi", "CA PHÊ", "Cà phê", "Ẩm thực", "越南冰咖啡很好喝。", "Yuènán bīng kāfēi hěn hǎohē.", "Cà phê đá Việt Nam rất ngon."],
  ["hsk2-055", "牛奶", "niúnǎi", "NGƯU NÃI", "Sữa bò", "Ẩm thực", "我每天早上喝一杯牛奶。", "Wǒ měitiān zǎoshang hē yì bēi niúnǎi.", "Mỗi sáng tôi uống một cốc sữa."],
  ["hsk2-056", "鸡蛋", "jīdàn", "KÊ ĐẢN", "Trứng gà", "Ẩm thực", "早上我吃了两个鸡蛋。", "Zǎoshang wǒ chī le liǎng gè jīdàn.", "Sáng nay tôi ăn hai quả trứng gà."],
  ["hsk2-057", "面条", "miàntiáo", "MIẾN ĐIỀU", "Mì sợi", "Ẩm thực", "我想吃一碗牛肉面条。", "Wǒ xiǎng chī yì wǎn niúròu miàntiáo.", "Tôi muốn ăn một tô mì bò."],
  ["hsk2-058", "西瓜", "xīguā", "TÂY QUA", "Dưa hấu", "Ẩm thực", "夏天的西瓜又甜又便宜。", "Xiàtiān de xīguā yòu tián yòu piányi.", "Dưa hấu mùa hè vừa ngọt vừa rẻ."],
  ["hsk2-059", "羊肉", "yángròu", "DƯƠNG NHỤC", "Thịt cừu", "Ẩm thực", "北京的羊肉火锅很有名。", "Běijīng de yángròu huǒguō hěn yǒumíng.", "Lẩu thịt cừu Bắc Kinh rất nổi tiếng."],
  ["hsk2-060", "鱼", "yú", "NGƯ", "Con cá", "Ẩm thực", "妈妈做的红烧鱼很好吃。", "Māma zuò de hóngshāoyú hěn hǎochī.", "Cá kho mẹ nấu rất ngon."],
  ["hsk2-061", "好吃", "hǎochī", "HẢO NGẬT", "Ngon miệng", "Ẩm thực", "越南河粉特别好吃！", "Yuènán héfěn tèbié hǎochī!", "Phở Việt Nam cực kỳ ngon!"],
  ["hsk2-062", "手机", "shǒujī", "THỦ CƠ", "Điện thoại di động", "Đồ vật", "你看见我的手机了吗？", "Nǐ kànjiàn wǒ de shǒujī le ma?", "Bạn có thấy điện thoại tôi đâu không?"],
  ["hsk2-063", "手表", "shǒubiǎo", "THỦ BIỂU", "Đồng hồ đeo tay", "Đồ vật", "这块手表很贵。", "Zhè kuài shǒubiǎo hěn guì.", "Chiếc đồng hồ đeo tay này rất đắt."],
  ["hsk2-064", "报纸", "bàozhǐ", "BÁO CHỈ", "Tờ báo", "Đồ vật", "爷爷喜欢早上看报纸。", "Yéye xǐhuan zǎoshang kàn bàozhǐ.", "Ông nội thích đọc báo buổi sáng."],
  ["hsk2-065", "铅笔", "qiānbǐ", "DUYÊN BÚT", "Bút chì", "Đồ vật", "请用铅笔写字。", "Qǐng yòng qiānbǐ xiězì.", "Hãy dùng bút chì để viết chữ."],
  ["hsk2-066", "票", "piào", "PHIẾU", "Vé (tàu, xe, phim)", "Đồ vật", "我已经买好火车票了。", "Wǒ yǐjīng mǎi hǎo huǒchēpiào le.", "Tôi đã mua xong vé tàu hỏa rồi."],
  ["hsk2-067", "公共汽车", "gōnggòng qìchē", "CÔNG CỘNG KHÍ XA", "Xe buýt", "Di chuyển", "我坐公共汽车去学校。", "Wǒ zuò gōnggòng qìchē qù xuéxiào.", "Tôi đi xe buýt tới trường."],
  ["hsk2-068", "船", "chuán", "THUYỀN", "Tàu thủy, thuyền", "Di chuyển", "我们坐船去看风景。", "Wǒmen zuò chuán qù kàn fēngjǐng.", "Chúng tôi đi thuyền ngắm cảnh."],
  ["hsk2-069", "自行车", "zìxíngchē", "TỰ HÀNH XA", "Xe đạp", "Di chuyển", "骑自行车既健康又环保。", "Qí zìxíngchē jì jiànkāng yòu huánbǎo.", "Đạp xe vừa khỏe vừa bảo vệ môi trường."],
  ["hsk2-070", "门", "mén", "MÔN", "Cửa, cổng", "Đồ vật", "出门前记得关门。", "Chūmén qián jìde guānmén.", "Nhớ đóng cửa trước khi ra ngoài."],
  ["hsk2-071", "题", "tí", "ĐỀ", "Đề bài, câu hỏi thi", "Học tập", "这道语法题不难。", "Zhè dào yǔfǎ tí bù nán.", "Câu ngữ pháp này không khó."],
  ["hsk2-072", "课", "kè", "KHÓA", "Tiết học, bài học", "Học tập", "今天下午我有两节汉语课。", "Jīntiān xiàwǔ wǒ yǒu liǎng jié Hànyǔ kè.", "Chiều nay tôi có hai tiết tiếng Hán."],
  ["hsk2-073", "考试", "kǎoshì", "KHẢO THÍ", "Kỳ thi, thi cử", "Học tập", "下个月我要参加HSK考试。", "Xià gè yuè wǒ yào cānjiā HSK kǎoshì.", "Tháng sau tôi sẽ thi HSK."],
  ["hsk2-074", "身体", "shēntǐ", "THÂN THỂ", "Cơ thể, sức khỏe", "Sức khỏe", "祝您身体健康！", "Zhù nín shēntǐ jiànkāng!", "Chúc ngài sức khỏe dồi dào!"],
  ["hsk2-075", "眼睛", "yǎnjing", "NHÃN TINH", "Đôi mắt", "Sức khỏe", "她的眼睛又大又亮。", "Tā de yǎnjing yòu dà yòu liàng.", "Đôi mắt cô ấy vừa to vừa sáng."],
  ["hsk2-076", "生病", "shēngbìng", "SINH BỆNH", "Bị ốm, đổ bệnh", "Sức khỏe", "他生病了，今天没来上班。", "Tā shēngbìng le, jīntiān méi lái shàngbān.", "Anh ấy bị ốm nên hôm nay không đi làm."],
  ["hsk2-077", "药", "yào", "DƯỢC", "Thuốc", "Sức khỏe", "记得按时吃药。", "Jìde ànshí chīyào.", "Nhớ uống thuốc đúng giờ."],
  ["hsk2-078", "休息", "xiūxi", "HƯU TỨC", "Nghỉ ngơi", "Sức khỏe", "累了就休息十分钟吧。", "Lèi le jiù xiūxi shí fēnzhōng ba.", "Mệt rồi thì nghỉ 10 phút nhé."],
  ["hsk2-079", "雪", "xuě", "TUYẾT", "Tuyết", "Thời tiết", "冬天北京经常下雪。", "Dōngtiān Běijīng jīngcháng xiàxuě.", "Mùa đông Bắc Kinh hay có tuyết rơi."],
  ["hsk2-080", "阴", "yīn", "ÂM", "Trời âm u, nhiều mây", "Thời tiết", "今天天气阴，可能要下雨。", "Jīntiān tiānqì yīn, kěnéng yào xiàyǔ.", "Hôm nay trời âm u, có thể sắp mưa."],
  ["hsk2-081", "晴", "qíng", "TÌNH", "Trời nắng đẹp, quang đãng", "Thời tiết", "明天是晴天，我们去爬山吧。", "Míngtiān shì qíngtiān, wǒmen qù páshān ba.", "Ngày mai trời nắng đẹp, đi leo núi nhé."],
  ["hsk2-082", "颜色", "yánsè", "NHAN SẮC", "Màu sắc", "Đồ vật", "你最喜欢什么颜色？", "Nǐ zuì xǐhuan shénme yánsè?", "Bạn thích màu gì nhất?"],
  ["hsk2-083", "白色", "báisè", "BẠCH SẮC", "Màu trắng", "Đồ vật", "白色和红色都很漂亮。", "Báisè hé hóngsè dōu hěn piàoliang.", "Màu trắng và màu đỏ đều rất đẹp."],

  // Động từ thiết yếu HSK 2 (34)
  ["hsk2-084", "帮助", "bāngzhù", "BANG TRỢ", "Giúp đỡ", "Động từ", "非常感谢你的帮助。", "Fēicháng gǎnxiè nǐ de bāngzhù.", "Vô cùng cảm ơn sự giúp đỡ của bạn."],
  ["hsk2-085", "准备", "zhǔnbèi", "CHUẨN BỊ", "Chuẩn bị", "Động từ", "我们准备下周去旅游。", "Wǒmen zhǔnbèi xià zhōu qù lǚyóu.", "Chúng tôi chuẩn bị tuần sau đi du lịch."],
  ["hsk2-086", "开始", "kāishǐ", "KHAI THỦY", "Bắt đầu", "Động từ", "会议八点准时开始。", "Huìyì bā diǎn zhǔnshí kāishǐ.", "Cuộc họp bắt đầu đúng 8 giờ."],
  ["hsk2-087", "完", "wán", "HOÀN", "Xong, hoàn thành (bổ ngữ)", "Động từ", "我把今天的作业做完了。", "Wǒ bǎ jīntiān de zuòyè zuò wán le.", "Tôi đã làm xong bài tập hôm nay."],
  ["hsk2-088", "懂", "dǒng", "ĐỔNG", "Hiểu", "Động từ", "老师讲的语法我都听懂了。", "Lǎoshī jiǎng de yǔfǎ wǒ dōu tīngdǒng le.", "Ngữ pháp thầy giảng tôi đều nghe hiểu rồi."],
  ["hsk2-089", "知道", "zhīdào", "TRI ĐẠO", "Biết (thông tin/sự thật)", "Động từ", "你知道地铁站在哪儿吗？", "Nǐ zhīdào dìtiězhàn zài nǎr ma?", "Bạn có biết ga tàu điện ở đâu không?"],
  ["hsk2-090", "觉得", "juéde", "GIÁC ĐẮC", "Cảm thấy, cho rằng", "Động từ", "我觉得中文声调很有意思。", "Wǒ juéde Zhōngwén shēngdiào hěn yǒu yìsi.", "Tôi thấy thanh điệu tiếng Trung rất thú vị."],
  ["hsk2-091", "找", "zhǎo", "TRẢO", "Tìm, thối lại (tiền thừa)", "Động từ", "找您五块钱。", "Zhǎo nín wǔ kuài qián.", "Gửi lại quý khách 5 tệ tiền thừa."],
  ["hsk2-092", "给", "gěi", "CẤP", "Cho, đưa cho", "Động từ", "请给我一杯冰美式。", "Qǐng gěi wǒ yì bēi bīng měishì.", "Cho tôi một ly Americano đá."],
  ["hsk2-093", "送", "sòng", "TỐNG", "Tặng, tiễn, giao hàng", "Động từ", "这件礼物是送给你的。", "Zhè jiàn lǐwù shì sòng gěi nǐ de.", "Món quà này là tặng cho bạn."],
  ["hsk2-094", "穿", "chuān", "XUYÊN", "Mặc (quần áo), đi (giày)", "Động từ", "天气冷，多穿一件外套。", "Tiānqì lěng, duō chuān yí jiàn wàitào.", "Trời lạnh, mặc thêm một chiếc áo khoác."],
  ["hsk2-095", "洗", "xǐ", "TẨY", "Rửa, giặt", "Động từ", "吃饭前请先洗手。", "Chīfàn qián qǐng xiān xǐshǒu.", "Trước khi ăn cơm nhớ rửa tay."],
  ["hsk2-096", "等", "děng", "ĐẲNG", "Đợi, chờ", "Động từ", "我在出口等你。", "Wǒ zài chūkǒu děng nǐ.", "Tôi đợi bạn ở lối ra."],
  ["hsk2-097", "走", "zǒu", "TẨU", "Đi bộ, rời đi", "Động từ", "从这里走过去只要五分钟。", "Cóng zhèlǐ zǒu guòqù zhǐ yào wǔ fēnzhōng.", "Đi bộ từ đây qua chỉ mất 5 phút."],
  ["hsk2-098", "进", "jìn", "TIẾN", "Vào, tiến vào", "Động từ", "请进，快请坐！", "Qǐng jìn, kuài qǐng zuò!", "Mời vào, mời ngồi tự nhiên!"],
  ["hsk2-099", "出", "chū", "XUẤT", "Ra, xuất ra", "Động từ", "他刚刚出去了。", "Tā gānggāng chūqù le.", "Anh ấy vừa mới đi ra ngoài rồi."],
  ["hsk2-100", "过", "guo", "QUÁ", "Đã từng (trợ từ trải nghiệm)", "Động từ", "你吃过北京烤鸭吗？", "Nǐ chī guo Běijīng kǎoyā ma?", "Bạn đã từng ăn vịt quay Bắc Kinh chưa?"],
  ["hsk2-101", "玩", "wán", "NGOẠN", "Chơi, đi chơi", "Động từ", "祝你在北京玩得开心！", "Zhù nǐ zài Běijīng wán de kāixīn!", "Chúc bạn đi chơi Bắc Kinh vui vẻ!"],
  ["hsk2-102", "唱歌", "chànggē", "XƯỚNG CA", "Ca hát", "Động từ", "她唱中文歌唱得很好听。", "Tā chàng Zhōngwén gē chàng de hěn hǎotīng.", "Cô ấy hát nhạc Hoa rất hay."],
  ["hsk2-103", "跳舞", "tiàowǔ", "KHIÊU VŨ", "Nhảy múa, khiêu vũ", "Động từ", "妹妹从小就喜欢跳舞。", "Mèimei cóngxiǎo jiù xǐhuan tiàowǔ.", "Em gái từ nhỏ đã thích nhảy múa."],
  ["hsk2-104", "游泳", "yóuyǒng", "DU VỊNH", "Bơi lội", "Động từ", "夏天去海边游泳真舒服。", "Xiàtiān qù hǎibiān yóuyǒng zhēn shūfu.", "Mùa hè ra biển bơi thật dễ chịu."],
  ["hsk2-105", "跑步", "pǎobù", "BÀO BỘ", "Chạy bộ", "Động từ", "我每天早上在公园跑步。", "Wǒ měitiān zǎoshang zài gōngyuán pǎobù.", "Mỗi sáng tôi chạy bộ trong công viên."],
  ["hsk2-106", "踢足球", "tī zúqiú", "THÍCH TÚC CẦU", "Đá bóng", "Động từ", "越南人都很爱看踢足球。", "Yuènán rén dōu hěn ài kàn tī zúqiú.", "Người Việt Nam đều rất mê xem đá bóng."],
  ["hsk2-107", "打篮球", "dǎ lánqiú", "ĐẢ LAM CẦU", "Chơi bóng rổ", "Động từ", "周末我们去打篮球吧。", "Zhōumò wǒmen qù dǎ lánqiú ba.", "Cuối tuần tụi mình đi chơi bóng rổ nhé."],
  ["hsk2-108", "旅游", "lǚyóu", "LỮ DU", "Du lịch", "Động từ", "我攒钱准备去中国旅游。", "Wǒ zǎnqián zhǔnbèi qù Zhōngguó lǚyóu.", "Tôi tiết kiệm tiền chuẩn bị đi du lịch Trung Quốc."],
  ["hsk2-109", "上班", "shàngbān", "THƯỢNG BAN", "Đi làm", "Động từ", "我每天早上八点半上班。", "Wǒ měitiān zǎoshang bā diǎn bàn shàngbān.", "Mỗi sáng 8h30 tôi đi làm."],
  ["hsk2-110", "起床", "qǐchuáng", "KHỞI SÀNG", "Thức dậy (rời giường)", "Động từ", "周末我想晚一点起床。", "Zhōumò wǒ xiǎng wǎn yìdiǎn qǐchuáng.", "Cuối tuần tôi muốn dậy muộn chút."],
  ["hsk2-111", "要", "yào", "YẾU", "Muốn, cần, phải, sắp", "Động từ", "快要下雨了，带上雨伞吧。", "Kuài yào xiàyǔ le, dài shàng yǔsǎn ba.", "Sắp mưa rồi, mang theo ô nhé."],
  ["hsk2-112", "可以", "kěyǐ", "KHẢ DĨ", "Có thể, được phép", "Động từ", "这里可以拍照吗？", "Zhèlǐ kěyǐ pāizhào ma?", "Ở đây có được chụp ảnh không?"],
  ["hsk2-113", "可能", "kěnéng", "KHẢ NĂNG", "Có thể, có lẽ", "Động từ", "他今天可能不来开会了。", "Tā jīntiān kěnéng bù lái kāihuì le.", "Hôm nay có lẽ anh ấy không tới họp."],
  ["hsk2-114", "让", "ràng", "NHƯỢNG", "Bảo, để, nhường", "Động từ", "医生让我多喝热水。", "Yīshēng ràng wǒ duō hē rèshuǐ.", "Bác sĩ bảo tôi uống nhiều nước ấm."],
  ["hsk2-115", "教", "jiāo", "GIÁO", "Dạy học", "Động từ", "王老师教我们口语和听力。", "Wáng lǎoshī jiāo wǒmen kǒuyǔ hé tīnglì.", "Thầy Vương dạy chúng tôi nói và nghe."],
  ["hsk2-116", "错", "cuò", "THỐ", "Sai, nhầm lẫn", "Tính từ", "对不起，我打错电话了。", "Duìbuqǐ, wǒ dǎ cuò diànhuà le.", "Xin lỗi, tôi gọi nhầm số rồi."],
  ["hsk2-117", "对", "duì", "ĐỐI", "Đúng, đối với", "Tính từ", "你的答案完全正确，很对！", "Nǐ de dá'àn wánquán zhèngquè, hěn duì!", "Đáp án của bạn hoàn toàn đúng!"],

  // Tính từ, Phó từ, Liên từ & Giới từ HSK 2 (30)
  ["hsk2-118", "贵", "guì", "QUÝ", "Đắt, quý", "Tính từ", "这家店的衣服不贵。", "Zhè jiā diàn de yīfu bú guì.", "Quần áo tiệm này không đắt."],
  ["hsk2-119", "忙", "máng", "MANG", "Bận rộn", "Tính từ", "最近工作特别忙。", "Zuìjìn gōngzuò tèbié máng.", "Gần đây công việc cực kỳ bận."],
  ["hsk2-120", "累", "lèi", "LŨY", "Mệt mỏi", "Tính từ", "走了一天，我有点累了。", "Zǒu le yì tiān, wǒ yǒudiǎn lèi le.", "Đi bộ cả ngày tôi hơi mệt rồi."],
  ["hsk2-121", "快", "kuài", "KHOÁI", "Nhanh, sắp", "Tính từ", "坐高铁比坐汽车快得多。", "Zuò gāotiě bǐ zuò qìchē kuài de duō.", "Đi tàu cao tốc nhanh hơn đi ô tô nhiều."],
  ["hsk2-122", "慢", "màn", "MẠN", "Chậm", "Tính từ", "请说慢一点，谢谢。", "Qǐng shuō màn yìdiǎn, xièxie.", "Xin hãy nói chậm một chút, cảm ơn."],
  ["hsk2-123", "高", "gāo", "CAO", "Cao", "Tính từ", "弟弟长得比哥哥还高。", "Dìdi zhǎng de bǐ gēge hái gāo.", "Em trai lớn lên còn cao hơn anh trai."],
  ["hsk2-124", "长", "cháng", "TRƯỜNG", "Dài", "Tính từ", "这条裙子有点长。", "Zhè tiáo qúnzi yǒudiǎn cháng.", "Chiếc váy này hơi dài."],
  ["hsk2-125", "远", "yuǎn", "VIỄN", "Xa", "Tính từ", "机场离市中心有点远。", "Jīchǎng lí shìzhōngxīn yǒudiǎn yuǎn.", "Sân bay cách trung tâm thành phố hơi xa."],
  ["hsk2-126", "近", "jìn", "CẬN", "Gần", "Tính từ", "这家宾馆离地铁站很近。", "Zhè jiā bīnguǎn lí dìtiězhàn hěn jìn.", "Khách sạn này rất gần ga tàu điện."],
  ["hsk2-127", "新", "xīn", "TÂN", "Mới", "Tính từ", "我买了一台新电脑。", "Wǒ mǎi le yì tái xīn diànnǎo.", "Tôi vừa mua một chiếc máy tính mới."],
  ["hsk2-128", "早", "zǎo", "TẢO", "Sớm", "Tính từ", "今天你来得真早！", "Jīntiān nǐ lái de zhēn zǎo!", "Hôm nay bạn đến sớm thật!"],
  ["hsk2-129", "晚", "wǎn", "VÃN", "Muộn, tối", "Tính từ", "已经很晚了，早点睡吧。", "Yǐjīng hěn wǎn le, zǎodiǎn shuì ba.", "Muộn lắm rồi, ngủ sớm đi nhé."],
  ["hsk2-130", "快乐", "kuàilè", "KHOÁI LẠC", "Vui vẻ, hạnh phúc", "Tính từ", "祝你新年快乐！", "Zhù nǐ xīnnián kuàilè!", "Chúc bạn năm mới vui vẻ!"],
  ["hsk2-131", "晴朗", "qínglǎng", "TÌNH LÃNG", "Quang đãng, trong lành", "Thời tiết", "今天的天气非常晴朗。", "Jīntiān de tiānqì fēicháng qínglǎng.", "Thời tiết hôm nay rất quang đãng."],
  ["hsk2-132", "黑", "hēi", "HẮC", "Màu đen, tối", "Tính từ", "我喜欢穿黑色的衣服。", "Wǒ xǐhuan chuān hēisè de yīfu.", "Tôi thích mặc quần áo màu đen."],
  ["hsk2-133", "红", "hóng", "HỒNG", "Màu đỏ", "Tính từ", "红色在中国象征好运。", "Hóngsè zài Zhōngguó xiàngzhēng hǎoyùn.", "Màu đỏ ở Trung Quốc tượng trưng cho may mắn."],
  ["hsk2-134", "非常", "fēicháng", "PHI THƯỜNG", "Vô cùng, rất", "Phó từ", "这部电影非常感人。", "Zhè bù diànyǐng fēicháng gǎnrén.", "Bộ phim này vô cùng cảm động."],
  ["hsk2-135", "最", "zuì", "TỐI", "Nhất (so sánh nhất)", "Phó từ", "我最喜欢喝珍珠奶茶。", "Wǒ zuì xǐhuan hē zhēnzhū nǎichá.", "Tôi thích uống trà sữa trân châu nhất."],
  ["hsk2-136", "真", "zhēn", "CHÂN", "Thật, thật là", "Phó từ", "你的字写得真漂亮！", "Nǐ de zì xiě de zhēn piàoliang!", "Chữ bạn viết đẹp thật đấy!"],
  ["hsk2-137", "正在", "zhèngzài", "CHÍNH TẠI", "Đang (tiếp diễn)", "Phó từ", "我正在练习中文发音。", "Wǒ zhèngzài liànxí Zhōngwén fāyīn.", "Tôi đang luyện phát âm tiếng Trung."],
  ["hsk2-138", "已经", "yǐjīng", "DĨ KINH", "Đã, rồi", "Phó từ", "我已经学了半年汉语了。", "Wǒ yǐjīng xué le bàn nián Hànyǔ le.", "Tôi đã học tiếng Hán được nửa năm rồi."],
  ["hsk2-139", "一起", "yìqǐ", "NHẤT KHỞI", "Cùng nhau", "Phó từ", "我们一起复习生词吧。", "Wǒmen yìqǐ fùxí shēngcí ba.", "Chúng ta cùng ôn từ mới nhé."],
  ["hsk2-140", "还", "hái", "HOÀN", "Vẫn, còn, hơn nữa", "Phó từ", "他还在办公室加班。", "Tā hái zài bàngōngshì jiābān.", "Anh ấy vẫn đang tăng ca ở văn phòng."],
  ["hsk2-141", "就", "jiù", "TỰU", "Liền, ngay, đã (nhanh/sớm)", "Phó từ", "我五分钟就到。", "Wǒ wǔ fēnzhōng jiù dào.", "5 phút nữa tôi tới ngay."],
  ["hsk2-142", "别", "bié", "BIỆT", "Đừng (câu cầu khiến phủ định)", "Phó từ", "别忘了带护照！", "Bié wàng le dài hùzhào!", "Đừng quên mang hộ chiếu!"],
  ["hsk2-143", "比", "bǐ", "TỶ", "So với (câu so sánh)", "Ngữ pháp", "今天比昨天凉快多了。", "Jīntiān bǐ zuótiān liángkuai duō le.", "Hôm nay mát hơn hôm qua nhiều rồi."],
  ["hsk2-144", "因为", "yīnwèi", "NHÂN VI", "Bởi vì", "Ngữ pháp", "因为下雨，所以我们没出门。", "Yīnwèi xiàyǔ, suǒyǐ wǒmen méi chūmén.", "Vì trời mưa nên chúng tôi không ra ngoài."],
  ["hsk2-145", "所以", "suǒyǐ", "SỞ DĨ", "Cho nên", "Ngữ pháp", "他每天练习，所以进步很快。", "Tā měitiān liànxí, suǒyǐ jìnbù hěn kuài.", "Cậu ấy luyện mỗi ngày nên tiến bộ rất nhanh."],
  ["hsk2-146", "虽然", "suīrán", "TUY NHIÊN", "Mặc dù", "Ngữ pháp", "虽然声调难，但是很有趣。", "Suīrán shēngdiào nán, dànshì hěn yǒuqù.", "Tuy thanh điệu khó nhưng rất thú vị."],
  ["hsk2-147", "但是", "dànshì", "ĐÃN THỊ", "Nhưng mà", "Ngữ pháp", "我很想去，但是今天没空。", "Wǒ hěn xiǎng qù, dànshì jīntiān méi kòng.", "Tôi rất muốn đi nhưng hôm nay không rảnh."],
];

export const HSK2_EXTRA_VOCAB: VocabCard[] = expandCompactVocab(HSK2_TUPLES, 2);
