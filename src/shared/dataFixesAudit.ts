import type { VocabCard } from "./types";

/**
 * Sửa lỗi dữ liệu sau đợt rà soát toàn bộ thẻ (so với từ điển HSK tham chiếu và đọc tay toàn bộ bộ HSK 1 của HSK 3.0).
 * Mọi mục đều theo id thẻ. applyCardFixes ưu tiên các mục ở đây hơn bảng cũ trong dataFixes.ts.
 */

type Tones = VocabCard["tones"];

export interface AuditPinyinFix {
  pinyin: string;
  tones: Tones;
}
export interface AuditMeaningFix {
  vietnamese?: string;
  hanViet?: string;
}
export type AuditExampleFix = Partial<Pick<VocabCard, "exampleHanzi" | "examplePinyin" | "exampleVi">>;

const t = (...n: number[]): Tones => n as Tones;

export const AUDIT_PINYIN_FIXES: Record<string, AuditPinyinFix> = {
  // Chữ đơn đọc sai theo nghĩa đã ghi trên thẻ
  "hsk30-1-003": { pinyin: "ba", tones: t(5) },
  "hsk30-1-019": { pinyin: "bǐ", tones: t(3) },
  "hsk30-1-028": { pinyin: "chà", tones: t(4) },
  "hsk30-1-046": { pinyin: "dǎ", tones: t(3) },
  "hsk30-1-055": { pinyin: "dì fang", tones: t(4, 5) },
  "hsk30-1-086": { pinyin: "gàn", tones: t(4) },
  "hsk30-1-164": { pinyin: "lèi", tones: t(4) },
  "hsk30-1-176": { pinyin: "ma", tones: t(5) },
  "hsk30-1-220": { pinyin: "pǎo", tones: t(3) },
  "hsk30-1-304": { pinyin: "xīng qī rì", tones: t(1, 1, 4) },
  "hsk30-1-305": { pinyin: "xīng qī tiān", tones: t(1, 1, 1) },
  "hsk30-1-309": { pinyin: "yào", tones: t(4) },
  "hsk30-1-347": { pinyin: "zhe", tones: t(5) },
  "hsk30-1-350": { pinyin: "zhèng", tones: t(4) },
  "hsk30-2-060": { pinyin: "chēng", tones: t(1) },
  "hsk30-2-176": { pinyin: "gèng", tones: t(4) },
  "hsk30-2-271": { pinyin: "jié", tones: t(2) },
  "hsk30-2-393": { pinyin: "piàn", tones: t(4) },
  "hsk30-2-501": { pinyin: "tí", tones: t(2) },
  "hsk30-2-540": { pinyin: "wàn", tones: t(4) },
  "hsk30-2-676": { pinyin: "zán", tones: t(2) },
  "hsk30-2-678": { pinyin: "zāng", tones: t(1) },
  "hsk30-2-685": { pinyin: "zhàn", tones: t(4) },
  "hsk30-3-072": { pinyin: "chǎng", tones: t(3) },
  "hsk30-3-278": { pinyin: "hé", tones: t(2) },
  "hsk30-3-542": { pinyin: "qiáng", tones: t(2) },
  "hsk30-3-682": { pinyin: "tāng", tones: t(1) },
  "hsk30-3-852": { pinyin: "yuē", tones: t(1) },
  "hsk30-3-933": { pinyin: "zhuī", tones: t(1) },
  "hsk30-4-091": { pinyin: "chǐ", tones: t(3) },
  "hsk30-4-105": { pinyin: "chù", tones: t(4) },
  "hsk30-4-118": { pinyin: "cì", tones: t(4) },
  "hsk30-4-174": { pinyin: "dǐ", tones: t(3) },
  "hsk30-4-387": { pinyin: "jié", tones: t(2) },
  "hsk30-4-482": { pinyin: "luò", tones: t(4) },
  "hsk30-4-559": { pinyin: "qiǎn", tones: t(3) },
  "hsk30-4-573": { pinyin: "quān", tones: t(1) },
  "hsk30-4-588": { pinyin: "sàn", tones: t(4) },
  "hsk30-4-911": { pinyin: "zhé", tones: t(2) },
  // Từ ghép đọc sai
  "hsk30-2-202": { pinyin: "hǎo chù", tones: t(3, 4) },
  "hsk30-2-263": { pinyin: "jiào xué", tones: t(4, 2) },
  "hsk30-2-274": { pinyin: "jié guǒ", tones: t(2, 3) },
  "hsk30-3-119": { pinyin: "dài fu", tones: t(4, 5) },
  // Lỗi định dạng "r5" ở các từ có âm 儿
  "hsk30-2-043": { pinyin: "bù yī huì r", tones: t(4, 1, 4, 5) },
  "hsk30-2-584": { pinyin: "xiào huà r", tones: t(4, 4, 5) },
  "hsk30-2-656": { pinyin: "yǒu kòng r", tones: t(3, 4, 5) },
  "hsk30-4-487": { pinyin: "méi fǎ r", tones: t(2, 3, 5) },
  "hsk30-4-504": { pinyin: "míng pái r", tones: t(2, 2, 5) },
  "hsk30-4-871": { pinyin: "yǒu jìn r", tones: t(3, 4, 5) },
};

export const AUDIT_MEANING_FIXES: Record<string, AuditMeaningFix> = {
  "v-zhong": { vietnamese: "Giữa, ở trong; Trung (chữ Trung trong 中国 Trung Quốc)" },
  // HSK 1 (HSK 3.0)
  "hsk30-1-046": { vietnamese: "Đánh; chơi (thể thao); gọi (điện thoại)" },
  "hsk30-1-055": { vietnamese: "Nơi, chỗ, địa điểm" },
  "hsk30-1-092": { vietnamese: "Anh trai" },
  "hsk30-1-103": { vietnamese: "Qua; vượt qua; đã từng (đặt sau động từ)" },
  "hsk30-1-106": { vietnamese: "Còn có; thêm nữa" },
  "hsk30-1-113": { vietnamese: "Sau; phía sau" },
  "hsk30-1-115": { vietnamese: "Ngày kia (ngày mốt)" },
  "hsk30-1-133": { vietnamese: "Gian, căn (lượng từ cho phòng); giữa" },
  "hsk30-1-143": { vietnamese: "Vào (đây)" },
  "hsk30-1-145": { vietnamese: "Liền, ngay; thì" },
  "hsk30-1-147": { vietnamese: "Lái xe" },
  "hsk30-1-170": { vietnamese: "Con đường" },
  "hsk30-1-171": { vietnamese: "Ngã tư; giao lộ" },
  "hsk30-1-179": { vietnamese: "Hào (1/10 tệ); lông" },
  "hsk30-1-181": { vietnamese: "Không sao" },
  "hsk30-1-187": { vietnamese: "Vé vào cửa" },
  "hsk30-1-212": { vietnamese: "Ngài, ông, bà (kính trọng)" },
  "hsk30-1-294": { vietnamese: "Tan học; hết giờ học" },
  "hsk30-1-358": { vietnamese: "Lại, lặp lại (chóng); nặng (zhòng)" },
  // Các nghĩa chưa chuẩn tìm thấy khi rà mẫu
  "hsk30-4-005": { vietnamese: "Yêu quý, bảo vệ, giữ gìn" },
  "hsk30-4-297": { vietnamese: "Kỳ nghỉ đông" },
  "hsk30-2-416": { vietnamese: "Thanh thiếu niên" },
  "hsk30-3-677": { vietnamese: "Sở trưởng (người đứng đầu một sở, viện)" },
  "hsk30-3-052": { vietnamese: "Vá, bù; bổ sung" },
  "hsk30-3-626": { vietnamese: "Lúc, khi; giờ" },
  "hsk30-2-107": { vietnamese: "Đường; (lượng từ cho câu hỏi, món ăn, cửa...)" },
  // Trường Hán Việt đang bị ghi nhầm thành loại từ
  "hsk30-1-347": { hanViet: "TRƯỚC" },
  "hsk30-2-043": { hanViet: "BẤT NHẤT HỘI NHI" },
  "hsk30-2-085": { hanViet: "ĐẠI BỘ PHÂN" },
  "hsk30-2-584": { hanViet: "TIẾU THOẠI NHI" },
  "hsk30-2-620": { hanViet: "NHẤT BỘ PHÂN" },
  "hsk30-2-656": { hanViet: "HỮU KHÔNG NHI" },
  "hsk30-3-308": { hanViet: "CƠ BẢN THƯỢNG" },
  "hsk30-3-403": { hanViet: "KHÁN THƯỢNG KHỨ" },
  "hsk30-4-487": { hanViet: "MỘT PHÁP NHI" },
  "hsk30-4-504": { hanViet: "DANH BÀI NHI" },
  "hsk30-4-871": { hanViet: "HỮU KÍNH NHI" },
  "hsk30-2-044": { hanViet: "BỘ PHÂN" },
  "hsk30-2-081": { hanViet: "ĐÁP ỨNG" },
  "hsk30-2-223": { hanViet: "HOẠI XỬ" },
  "hsk30-2-269": { hanViet: "TIẾP TRƯỚC" },
  "hsk30-2-495": { hanViet: "THÁI ĐỘ" },
  "hsk30-3-244": { hanViet: "CÔNG PHU" },
  "hsk30-3-418": { hanViet: "KHỐN NAN" },
  "hsk30-3-509": { hanViet: "NOÃN HÒA" },
  "hsk30-4-107": { hanViet: "XUYÊN THƯỢNG" },
  "hsk30-4-656": { hanViet: "THỤY TRƯỚC" },
  "hsk30-4-908": { hanViet: "TRƯỢNG PHU" },
  "hsk30-4-912": { hanViet: "TRƯỚC HỎA" },
  "hsk30-4-913": { hanViet: "TRƯỚC CẤP" },
};

const ex = (exampleHanzi: string, examplePinyin: string, exampleVi: string): AuditExampleFix => ({ exampleHanzi, examplePinyin, exampleVi });
const vi = (exampleVi: string): AuditExampleFix => ({ exampleVi });

export const AUDIT_EXAMPLE_FIXES: Record<string, AuditExampleFix> = {
  // ---- HSK 1: câu ví dụ sai nghĩa, vô nghĩa hoặc bản dịch sai ----
  "hsk30-1-003": ex("我们走吧。", "Wǒ men zǒu ba.", "Chúng ta đi thôi."),
  "hsk30-1-006": ex("我有一百个朋友。", "Wǒ yǒu yī bǎi gè péng you.", "Tôi có một trăm người bạn."),
  "hsk30-1-020": ex("别说话，老师来了。", "Bié shuō huà, lǎo shī lái le.", "Đừng nói chuyện, thầy giáo đến rồi."),
  "hsk30-1-046": ex("他喜欢打篮球。", "Tā xǐ huan dǎ lán qiú.", "Anh ấy thích chơi bóng rổ."),
  "hsk30-1-055": ex("你想去什么地方？", "Nǐ xiǎng qù shén me dì fang?", "Bạn muốn đi đâu?"),
  "hsk30-1-064": ex("他是第二名。", "Tā shì dì èr míng.", "Anh ấy đứng hạng hai."),
  "hsk30-1-085": ex("今天风很大。", "Jīn tiān fēng hěn dà.", "Hôm nay gió rất lớn."),
  "hsk30-1-092": ex("我哥哥在北京工作。", "Wǒ gē ge zài běi jīng gōng zuò.", "Anh trai tôi làm việc ở Bắc Kinh."),
  "hsk30-1-103": ex("我去过北京。", "Wǒ qù guo běi jīng.", "Tôi đã từng đến Bắc Kinh."),
  "hsk30-1-106": ex("我还有一个问题。", "Wǒ hái yǒu yī gè wèn tí.", "Tôi còn một câu hỏi nữa."),
  "hsk30-1-107": ex("孩子们在公园玩。", "Hái zi men zài gōng yuán wán.", "Bọn trẻ chơi trong công viên."),
  "hsk30-1-115": ex("我后天回家。", "Wǒ hòu tiān huí jiā.", "Ngày kia tôi về nhà."),
  "hsk30-1-123": vi("Anh ấy quay về làm việc rồi."),
  "hsk30-1-124": ex("我们坐火车去上海。", "Wǒ men zuò huǒ chē qù shàng hǎi.", "Chúng tôi đi tàu hỏa đến Thượng Hải."),
  "hsk30-1-130": vi("Hãy nhớ kỹ số này."),
  "hsk30-1-145": vi("Tôi biết ngay là thế mà."),
  "hsk30-1-147": vi("Anh ấy lái xe đi làm."),
  "hsk30-1-168": ex("他住在楼上。", "Tā zhù zài lóu shàng.", "Anh ấy sống ở trên lầu."),
  "hsk30-1-171": vi("Chờ xe ở ngã tư."),
  "hsk30-1-179": ex("这个苹果一块五毛钱。", "Zhè ge píng guǒ yī kuài wǔ máo qián.", "Quả táo này một tệ năm hào."),
  "hsk30-1-181": vi("Không sao, đừng lo."),
  "hsk30-1-193": vi("Đưa cho tôi xem thử."),
  "hsk30-1-201": vi("Bà nội, hôm nay bà có khỏe không ạ?"),
  "hsk30-1-204": vi("Bạn trai tôi rất đẹp trai."),
  "hsk30-1-211": vi("Chào các bạn, tôi là người mới đến."),
  "hsk30-1-216": vi("Bạn gái tôi rất xinh đẹp."),
  "hsk30-1-222": vi("Sáu giờ sáng thức dậy."),
  "hsk30-1-228": vi("Hôm kia tôi đã đi Bắc Kinh."),
  "hsk30-1-246": vi("Buổi tối tôi lên mạng."),
  "hsk30-1-264": vi("Tặng bạn quà."),
  "hsk30-1-265": vi("Họ đến rồi."),
  "hsk30-1-266": vi("Các cô ấy đang hát."),
  "hsk30-1-270": vi("Nghe viết từ vựng."),
  "hsk30-1-290": vi("Tôi tan làm lúc năm rưỡi."),
  "hsk30-1-294": ex("我们十点下课。", "Wǒ men shí diǎn xià kè.", "Mười giờ chúng tôi tan học."),
  "hsk30-1-314": ex("他一边走路，一边听音乐。", "Tā yī biān zǒu lù, yī biān tīng yīn yuè.", "Anh ấy vừa đi bộ vừa nghe nhạc."),
  "hsk30-1-350": ex("他正在看书。", "Tā zhèng zài kàn shū.", "Anh ấy đang đọc sách."),
  "hsk30-1-366": vi("Tốt nhất là bạn nên nghỉ ngơi."),
  // ---- Ví dụ không chứa từ cần học hoặc không khớp nghĩa ----
  "hsk30-2-117": ex("一加一等于二。", "Yī jiā yī děng yú èr.", "Một cộng một bằng hai."),
  "hsk30-2-299": ex("他在医院的内科工作。", "Tā zài yī yuàn de nèi kē gōng zuò.", "Anh ấy làm việc ở khoa nội của bệnh viện."),
  "hsk30-2-397": ex("他平常七点起床。", "Tā píng cháng qī diǎn qǐ chuáng.", "Bình thường anh ấy dậy lúc bảy giờ."),
  "hsk30-2-405": ex("我们班有二十人，其中十人是女生。", "Wǒ men bān yǒu èr shí rén, qí zhōng shí rén shì nǚ shēng.", "Lớp chúng tôi có hai mươi người, trong đó mười người là nữ."),
  "hsk30-2-469": ex("这件事情很重要。", "Zhè jiàn shì qing hěn zhòng yào.", "Việc này rất quan trọng."),
  "hsk30-2-478": ex("请写下这个数字。", "Qǐng xiě xià zhè ge shù zì.", "Xin hãy viết con số này xuống."),
  "hsk30-2-524": vi("Tôi cũng có suy nghĩ giống vậy."),
  "hsk30-2-663": ex("他会说三种语言。", "Tā huì shuō sān zhǒng yǔ yán.", "Anh ấy biết nói ba ngôn ngữ."),
  "hsk30-2-707": ex("我喜欢吃中餐。", "Wǒ xǐ huan chī zhōng cān.", "Tôi thích ăn món Trung Quốc."),
  "hsk30-3-001": ex("她很有爱心，常常帮助别人。", "Tā hěn yǒu ài xīn, cháng cháng bāng zhù bié rén.", "Cô ấy rất giàu lòng yêu thương, thường giúp đỡ người khác."),
  "hsk30-3-009": ex("我们班级有三十个学生。", "Wǒ men bān jí yǒu sān shí gè xué sheng.", "Lớp chúng tôi có ba mươi học sinh."),
  "hsk30-3-012": vi("Tấm ván gỗ này rất cứng."),
  "hsk30-3-027": ex("他在背后说我的坏话。", "Tā zài bèi hòu shuō wǒ de huài huà.", "Anh ấy nói xấu tôi sau lưng."),
  "hsk30-3-059": ex("我不仅喜欢书，还喜欢电影。", "Wǒ bù jǐn xǐ huan shū, hái xǐ huan diàn yǐng.", "Tôi không những thích sách mà còn thích phim."),
  "hsk30-3-066": ex("他很有才能。", "Tā hěn yǒu cái néng.", "Anh ấy rất có tài năng."),
  "hsk30-3-297": ex("我们要环保，少用塑料袋。", "Wǒ men yào huán bǎo, shǎo yòng sù liào dài.", "Chúng ta cần bảo vệ môi trường, dùng ít túi ni lông."),
  "hsk30-3-386": ex("毕业后他顺利就业了。", "Bì yè hòu tā shùn lì jiù yè le.", "Sau khi tốt nghiệp anh ấy đã tìm được việc làm thuận lợi."),
  "hsk30-3-677": ex("他是研究所的所长。", "Tā shì yán jiū suǒ de suǒ zhǎng.", "Ông ấy là sở trưởng của viện nghiên cứu."),
  "hsk30-3-731": ex("吸烟会危害健康。", "Xī yān huì wēi hài jiàn kāng.", "Hút thuốc gây hại cho sức khỏe."),
  "hsk30-3-626": ex("那时我还小。", "Nà shí wǒ hái xiǎo.", "Lúc đó tôi còn nhỏ."),
  "hsk30-2-107": ex("这道题很难。", "Zhè dào tí hěn nán.", "Câu hỏi này rất khó."),
  "hsk30-3-911": ex("这是什么种类的花？", "Zhè shì shén me zhǒng lèi de huā?", "Đây là loại hoa gì?"),
};
