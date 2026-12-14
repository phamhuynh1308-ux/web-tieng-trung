import type { VocabCard } from "./types";
import { expandCompactVocab } from "./hsk2Vocab";
import { EXTRA_THEMATIC_VOCAB_PACKS } from "./thematicVocabExtra";

export interface ThematicPack {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  cards: VocabCard[];
}

export interface RadicalItem {
  radical: string;
  pinyin: string;
  hanViet: string;
  meaning: string;
  samples: string;
  tip: string;
}

export interface MeasureWordItem {
  hanzi: string;
  pinyin: string;
  usedFor: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
  vnNote: string;
}

/**
 * 5 Bộ Từ Vựng Theo Chủ Đề Thực Chiến cho người Việt (100 từ ngoài giáo trình cơ bản — dùng ngay ngoài đời!).
 */
export const THEMATIC_VOCAB_PACKS: ThematicPack[] = [
  {
    id: "pack-food",
    icon: "🧋",
    title: "Ẩm thực, Trà sữa & Đặt món",
    subtitle: "Gọi đồ uống chuẩn vị, chỉnh cay/đường và thanh toán nhà hàng",
    cards: expandCompactVocab(
      [
        ["tp-fd-01", "珍珠奶茶", "zhēnzhū nǎichá", "TRÂN CHÂU NÃI TRÀ", "Trà sữa trân châu", "Chủ đề: Ẩm thực", "我要一杯珍珠奶茶。", "Wǒ yào yì bēi zhēnzhū nǎichá.", "Cho tôi một ly trà sữa trân châu."],
        ["tp-fd-02", "五分糖", "wǔ fēn táng", "NGŨ PHÂN ĐƯỜNG", "50% đường (ít ngọt)", "Chủ đề: Ẩm thực", "请做五分糖、少冰。", "Qǐng zuò wǔ fēn táng, shǎo bīng.", "Làm giúp 50% đường, ít đá."],
        ["tp-fd-03", "少冰", "shǎo bīng", "THIỂU BĂNG", "Ít đá", "Chủ đề: Ẩm thực", "这杯绿茶要少冰。", "Zhè bēi lǜchá yào shǎo bīng.", "Ly trà xanh này lấy ít đá."],
        ["tp-fd-04", "去冰", "qù bīng", "KHỨ BĂNG", "Không đá", "Chủ đề: Ẩm thực", "嗓子疼，我要去冰的。", "Sǎngzi téng, wǒ yào qù bīng de.", "Đau họng nên tôi lấy không đá."],
        ["tp-fd-05", "微辣", "wēilà", "VI LẠT", "Cay nhẹ (vừa miệng VN)", "Chủ đề: Ẩm thực", "火锅请做微辣的。", "Huǒguō qǐng zuò wēilà de.", "Lẩu làm cay nhẹ giúp tôi."],
        ["tp-fd-06", "香菜", "xiāngcài", "HƯƠNG THÁI", "Rau mùi / ngò rí", "Chủ đề: Ẩm thực", "我不吃香菜，谢谢。", "Wǒ bù chī xiāngcài, xièxie.", "Tôi không ăn rau mùi, cảm ơn."],
        ["tp-fd-07", "菜单", "càidān", "THÁI ĐƠN", "Thực đơn (Menu)", "Chủ đề: Ẩm thực", "服务员，请给我菜单。", "Fúwùyuán, qǐng gěi wǒ càidān.", "Phục vụ ơi, cho tôi thực đơn."],
        ["tp-fd-08", "招牌菜", "zhāopáicài", "CHIÊU BÀI THÁI", "Món tủ / đặc sản quán", "Chủ đề: Ẩm thực", "你们店的招牌菜是什么？", "Nǐmen diàn de zhāopáicài shì shénme?", "Món đặc sản của quán là gì?"],
        ["tp-fd-09", "打包", "dǎbāo", "ĐẢ BAO", "Gói mang về", "Chủ đề: Ẩm thực", "吃不完，请帮我打包。", "Chī bù wán, qǐng bāng wǒ dǎbāo.", "Ăn không hết, gói mang về giúp tôi."],
        ["tp-fd-10", "买单", "mǎidān", "MÃI ĐƠN", "Tính tiền", "Chủ đề: Ẩm thực", "你好，我们这桌买单！", "Nǐ hǎo, wǒmen zhè zhuō mǎidān!", "Chào bạn, bàn này tính tiền!"],
        ["tp-fd-11", "火锅", "huǒguō", "HỎA OA", "Món lẩu", "Chủ đề: Ẩm thực", "冬天吃火锅最舒服。", "Dōngtiān chī huǒguō zuì shūfu.", "Mùa đông ăn lẩu là sướng nhất."],
        ["tp-fd-12", "烤鸭", "kǎoyā", "KHẢO ÁP", "Vịt quay", "Chủ đề: Ẩm thực", "来北京一定要尝烤鸭。", "Lái Běijīng yídìng yào cháng kǎoyā.", "Tới Bắc Kinh nhất định phải thử vịt quay."],
        ["tp-fd-13", "饺子", "jiǎozi", "GIẢO TỬ", "Bánh chẻo / sủi cảo", "Chủ đề: Ẩm thực", "过年我们包饺子。", "Guònián wǒmen bāo jiǎozi.", "Tết chúng tôi gói sủi cảo."],
        ["tp-fd-14", "包子", "bāozi", "BAO TỬ", "Bánh bao", "Chủ đề: Ẩm thực", "早上买两个肉包子。", "Zǎoshang mǎi liǎng gè ròu bāozi.", "Sáng mua 2 cái bánh bao thịt."],
        ["tp-fd-15", "外卖", "wàimài", "NGOẠI MẠI", "Đồ ăn giao tận nơi", "Chủ đề: Ẩm thực", "今天下雨，我点外卖吧。", "Jīntiān xiàyǔ, wǒ diǎn wàimài ba.", "Hôm nay mưa, mình gọi đồ ship nhé."],
        ["tp-fd-16", "清淡", "qīngdàn", "THANH ĐẠM", "Thanh đạm, ít dầu mỡ", "Chủ đề: Ẩm thực", "我想点几个清淡的菜。", "Wǒ xiǎng diǎn jǐ gè qīngdàn de cài.", "Tôi muốn gọi vài món thanh đạm."],
        ["tp-fd-17", "忌口", "jìkǒu", "KỴ KHẨU", "Kiêng ăn (dị ứng/không ăn được)", "Chủ đề: Ẩm thực", "请问您有什么忌口吗？", "Qǐngwèn nín yǒu shénme jìkǒu ma?", "Xin hỏi quý khách có kiêng ăn món gì không?"],
        ["tp-fd-18", "豆浆", "dòujiāng", "ĐẬU TƯƠNG", "Sữa đậu nành", "Chủ đề: Ẩm thực", "我要一杯热豆浆。", "Wǒ yào yì bēi rè dòujiāng.", "Cho tôi một cốc sữa đậu nành nóng."],
        ["tp-fd-19", "河粉", "héfěn", "HÀ PHẤN", "Phở (phở Việt Nam)", "Chủ đề: Ẩm thực", "中国朋友超爱越南河粉。", "Zhōngguó péngyou chāo ài Yuènán héfěn.", "Bạn Trung Quốc mê phở Việt Nam lắm."],
        ["tp-fd-20", "扫码点餐", "sǎomǎ diǎncān", "TẢO MÃ ĐIỂM XAN", "Quét mã gọi món", "Chủ đề: Ẩm thực", "请扫桌上的二维码点餐。", "Qǐng sǎo zhuōshàng de èrwéimǎ diǎncān.", "Vui lòng quét mã QR trên bàn để gọi món."],
      ],
      1
    ),
  },
  {
    id: "pack-shop",
    icon: "🛍️",
    title: "Mua sắm, Taobao/1688 & Thanh toán",
    subtitle: "Mặc cả, hỏi giá sỉ, đặt hàng online và dùng WeChat/Alipay",
    cards: expandCompactVocab(
      [
        ["tp-sh-01", "打折", "dǎzhé", "ĐẢ CHIẾT", "Giảm giá (八折 = giảm 20%)", "Chủ đề: Mua sắm", "今天全场打八折！", "Jīntiān quánchǎng dǎ bāzhé!", "Hôm nay toàn shop giảm 20% (tính 80%)!"],
        ["tp-sh-02", "砍价", "kǎnjià", "KHẢM GIÁ", "Mặc cả, trả giá", "Chủ đề: Mua sắm", "去夜市买东西要会砍价。", "Qù yèshì mǎi dōngxi yào huì kǎnjià.", "Đi chợ đêm mua đồ phải biết mặc cả."],
        ["tp-sh-03", "批发价", "pīfājià", "PHÊ PHÁT GIÁ", "Giá sỉ (bán buôn)", "Chủ đề: Mua sắm", "拿一百件批发价多少？", "Ná yìbǎi jiàn pīfājià duōshao?", "Lấy 100 chiếc giá sỉ bao nhiêu?"],
        ["tp-sh-04", "起订量", "qǐdìngliàng", "KHỞI ĐỊNH LƯỢNG", "Số lượng đặt tối thiểu (MOQ)", "Chủ đề: Mua sắm", "这款包的起订量是五十个。", "Zhè kuǎn bāo de qǐdìngliàng shì wǔshí gè.", "MOQ mẫu túi này là 50 chiếc."],
        ["tp-sh-05", "样品", "yàngpǐn", "DẠNG PHẨM", "Hàng mẫu", "Chủ đề: Mua sắm", "先寄两个样品给我看看。", "Xiān jì liǎng gè yàngpǐn gěi wǒ kànkan.", "Gửi trước 2 hàng mẫu cho tôi xem nhé."],
        ["tp-sh-06", "发货", "fāhuò", "PHÁT HÓA", "Gửi hàng / xuất hàng", "Chủ đề: Mua sắm", "下单后两天内发货。", "Xiàdān hòu liǎng tiān nèi fāhuò.", "Sau khi đặt đơn sẽ phát hàng trong 2 ngày."],
        ["tp-sh-07", "包邮", "bāoyóu", "BAO BƯU", "Miễn phí ship (Freeship)", "Chủ đề: Mua sắm", "满九十九块全国包邮。", "Mǎn jiǔshíjiǔ kuài quánguó bāoyóu.", "Đơn từ 99 tệ miễn phí ship toàn quốc."],
        ["tp-sh-08", "退货", "tuìhuò", "THOÁI HÓA", "Trả hàng / hoàn hàng", "Chủ đề: Mua sắm", "七天无理由退货。", "Qī tiān wú lǐyóu tuìhuò.", "Đổi trả không cần lý do trong 7 ngày."],
        ["tp-sh-09", "尺码", "chǐmǎ", "XÍCH MÃ", "Size / kích cỡ quần áo", "Chủ đề: Mua sắm", "这件外套有什么尺码？", "Zhè jiàn wàitào yǒu shénme chǐmǎ?", "Áo khoác này có những size nào?"],
        ["tp-sh-10", "试穿", "shìchuān", "THÍ XUYÊN", "Mặc thử", "Chủ đề: Mua sắm", "请问试衣间在哪儿？我想试穿。", "Qǐngwèn shìyījiān zài nǎr? Wǒ xiǎng shìchuān.", "Phòng thử đồ ở đâu? Tôi muốn mặc thử."],
        ["tp-sh-11", "微信支付", "Wēixìn zhīfù", "VI TÍN CHI PHÓ", "Thanh toán WeChat Pay", "Chủ đề: Mua sắm", "这里支持微信支付吗？", "Zhèlǐ zhīchí Wēixìn zhīfù ma?", "Ở đây hỗ trợ WeChat Pay không?"],
        ["tp-sh-12", "支付宝", "Zhīfùbǎo", "CHI PHÓ BẢO", "Ví Alipay", "Chủ đề: Mua sắm", "我用支付宝扫码付款。", "Wǒ yòng Zhīfùbǎo sǎomǎ fùkuǎn.", "Tôi dùng Alipay quét mã trả tiền."],
        ["tp-sh-13", "转账", "zhuǎnzhàng", "CHUYỂN TRƯỚNG", "Chuyển khoản", "Chủ đề: Mua sắm", "定金已经转账给您了。", "Dìngjīn yǐjīng zhuǎnzhàng gěi nín le.", "Tiền cọc đã chuyển khoản cho ngài rồi."],
        ["tp-sh-14", "质量", "zhìliàng", "CHẤT LƯỢNG", "Chất lượng sản phẩm", "Chủ đề: Mua sắm", "我们非常看重产品质量。", "Wǒmen fēicháng kànzhòng chǎnpǐn zhìliàng.", "Chúng tôi rất coi trọng chất lượng sản phẩm."],
        ["tp-sh-15", "新款", "xīnkuǎn", "TÂN KHOẢN", "Mẫu mới nhất", "Chủ đề: Mua sắm", "这是今年春季新款。", "Zhè shì jīnnián chūnjì xīnkuǎn.", "Đây là mẫu mới mùa xuân năm nay."],
        ["tp-sh-16", "断货", "duànhuò", "ĐOẠN HÓA", "Hết hàng / cháy hàng", "Chủ đề: Mua sắm", "不好意思，黑色已经断货了。", "Bù hǎoyìsi, hēisè yǐjīng duànhuò le.", "Xin lỗi, màu đen đã hết hàng rồi."],
        ["tp-sh-17", "好评", "hǎopíng", "HẢO BÌNH", "Đánh giá tốt (5 sao)", "Chủ đề: Mua sắm", "满意的话请给个五星好评哦！", "Mǎnyì de huà qǐng gěi gè wǔxīng hǎopíng o!", "Hài lòng thì cho shop đánh giá 5 sao nhé!"],
        ["tp-sh-18", "下单", "xiàdān", "HẠ ĐƠN", "Đặt đơn hàng", "Chủ đề: Mua sắm", "我刚刚在网上拍下下单了。", "Wǒ gānggāng zài wǎngshàng xiàdān le.", "Tôi vừa mới đặt đơn trên mạng rồi."],
        ["tp-sh-19", "现货", "xiànhuò", "HIỆN HÓA", "Hàng có sẵn", "Chủ đề: Mua sắm", "请问这款有现货吗？", "Qǐngwèn zhè kuǎn yǒu xiànhuò ma?", "Xin hỏi mẫu này có hàng sẵn không?"],
        ["tp-sh-20", "成交", "chéngjiāo", "THÀNH GIAO", "Chốt đơn / giao dịch xong", "Chủ đề: Mua sắm", "好，八十块成交！", "Hǎo, bāshí kuài chéngjiāo!", "Ok, 80 tệ chốt đơn!"],
      ],
      2
    ),
  },
  {
    id: "pack-travel",
    icon: "✈️",
    title: "Du lịch, Sân bay, Khách sạn & Tàu cao tốc",
    subtitle: "Tự tin tự túc đi Trung Quốc không cần hướng dẫn viên",
    cards: expandCompactVocab(
      [
        ["tp-tv-01", "护照", "hùzhào", "HỘ CHIẾU", "Hộ chiếu (Passport)", "Chủ đề: Du lịch", "出国前一定要检查护照。", "Chūguó qián yídìng yào jiǎnchá hùzhào.", "Trước khi xuất ngoại nhớ kiểm tra hộ chiếu."],
        ["tp-tv-02", "签证", "qiānzhèng", "THIÊM CHỨNG", "Thị thực (Visa)", "Chủ đề: Du lịch", "我的中国旅游签证办好了。", "Wǒ de Zhōngguó lǚyóu qiānzhèng bàn hǎo le.", "Visa du lịch Trung Quốc của tôi xong rồi."],
        ["tp-tv-03", "登机牌", "dēngjīpái", "ĐĂNG CƠ BÀI", "Thẻ lên máy bay", "Chủ đề: Du lịch", "请拿好您的登机牌。", "Qǐng ná hǎo nín de dēngjīpái.", "Vui lòng cầm kỹ thẻ lên máy bay."],
        ["tp-tv-04", "托运", "tuōyùn", "THÁC VẬN", "Ký gửi (hành lý)", "Chủ đề: Du lịch", "这个大箱子需要托运。", "Zhège dà xiāngzi xūyào tuōyùn.", "Vali lớn này cần phải ký gửi."],
        ["tp-tv-05", "安检", "ānjiǎn", "AN KIỂM", "Kiểm tra an ninh", "Chủ đề: Du lịch", "请把电脑拿出来过安检。", "Qǐng bǎ diànnǎo ná chūlái guò ānjiǎn.", "Hãy lấy laptop ra qua cửa an ninh."],
        ["tp-tv-06", "高铁", "gāotiě", "CAO THIẾT", "Tàu cao tốc", "Chủ đề: Du lịch", "坐高铁又快又平稳。", "Zuò gāotiě yòu kuài yòu píngwěn.", "Đi tàu cao tốc vừa nhanh vừa êm."],
        ["tp-tv-07", "检票", "jiǎnpiào", "KIỂM PHIẾU", "Soát vé", "Chủ đề: Du lịch", "列车提前十五分钟开始检票。", "Lièchē tíqián shíwǔ fēnzhōng kāishǐ jiǎnpiào.", "Tàu bắt đầu soát vé trước 15 phút."],
        ["tp-tv-08", "换乘", "huànchéng", "HOÁN THỪA", "Chuyển tuyến (tàu điện)", "Chủ đề: Du lịch", "在下一站换乘二号线。", "Zài xià yí zhàn huànchéng èr hàoxiàn.", "Chuyển sang tuyến số 2 ở ga kế tiếp."],
        ["tp-tv-09", "出口", "chūkǒu", "XUẤT KHẨU", "Lối ra (Exit)", "Chủ đề: Du lịch", "请从B出口出来。", "Qǐng cóng B chūkǒu chūlái.", "Hãy đi ra từ cổng B."],
        ["tp-tv-10", "办理入住", "bànlǐ rùzhù", "BIỆN LÝ NHẬP TRÚ", "Làm thủ tục check-in", "Chủ đề: Du lịch", "你好，我要办理入住。", "Nǐ hǎo, wǒ yào bànlǐ rùzhù.", "Chào bạn, tôi muốn làm thủ tục nhận phòng."],
        ["tp-tv-11", "退房", "tuìfáng", "THOÁI PHÒNG", "Trả phòng (Check-out)", "Chủ đề: Du lịch", "中午十二点前办理退房。", "Zhōngwǔ shí'èr diǎn qián bànlǐ tuìfáng.", "Làm thủ tục trả phòng trước 12 giờ trưa."],
        ["tp-tv-12", "房卡", "fángkǎ", "PHÒNG TẠP", "Thẻ khóa phòng", "Chủ đề: Du lịch", "这是您的房卡，在八楼。", "Zhè shì nín de fángkǎ, zài bā lóu.", "Đây là thẻ phòng của ngài, ở tầng 8."],
        ["tp-tv-13", "无线网", "wúxiànwǎng", "VÔ TUYẾN VÕNG", "Mạng Wi-Fi", "Chủ đề: Du lịch", "请问无线网密码是多少？", "Qǐngwèn wúxiànwǎng mìmǎ shì duōshao?", "Cho hỏi mật khẩu Wi-Fi là gì?"],
        ["tp-tv-14", "寄存行李", "jìcún xíngli", "KÝ TỒN HÀNH LÝ", "Gửi giữ hành lý", "Chủ đề: Du lịch", "退房后可以寄存行李吗？", "Tuìfáng hòu kěyǐ jìcún xíngli ma?", "Trả phòng xong có gửi hành lý được không?"],
        ["tp-tv-15", "景点", "jǐngdiǎn", "CẢNH ĐIỂM", "Điểm tham quan", "Chủ đề: Du lịch", "北京有哪些必去的景点？", "Běijīng yǒu nǎxiē bì qù de jǐngdiǎn?", "Bắc Kinh có những điểm tham quan nào phải đi?"],
        ["tp-tv-16", "门票", "ménpiào", "MÔN PHIẾU", "Vé vào cổng", "Chủ đề: Du lịch", "故宫门票需要提前在网上预约。", "Gùgōng ménpiào xūyào tíqián zài wǎngshàng yùyuē.", "Vé Cố Cung cần đặt trước trên mạng."],
        ["tp-tv-17", "打卡", "dǎkǎ", "ĐẢ TẠP", "Check-in địa điểm hot", "Chủ đề: Du lịch", "这个网红咖啡馆很适合打卡。", "Zhège wǎnghóng kāfēiguǎn hěn shìhé dǎkǎ.", "Quán cà phê hot này rất hợp chụp ảnh check-in."],
        ["tp-tv-18", "导航", "dǎoháng", "ĐẠO HÀNG", "Bản đồ chỉ đường (GPS)", "Chủ đề: Du lịch", "用手机导航就不会迷路。", "Yòng shǒujī dǎoháng jiù búhuì mílù.", "Dùng bản đồ điện thoại sẽ không bị lạc."],
        ["tp-tv-19", "迷路", "mílù", "MÊ LỘ", "Bị lạc đường", "Chủ đề: Du lịch", "别怕迷路，随时可以问路。", "Bié pà mílù, suíshí kěyǐ wènlù.", "Đừng sợ lạc đường, lúc nào cũng hỏi đường được."],
        ["tp-tv-20", "拍照", "pāizhào", "PHÁCH CHIẾU", "Chụp ảnh", "Chủ đề: Du lịch", "可以帮我们拍一张照片吗？", "Kěyǐ bāng wǒmen pāi yì zhāng zhàopiàn ma?", "Giúp chúng tôi chụp một tấm ảnh được không?"],
      ],
      2
    ),
  },
  {
    id: "pack-work",
    icon: "💼",
    title: "Công sở, Kinh doanh & Phỏng vấn",
    subtitle: "Giao tiếp chuyên nghiệp với sếp, đồng nghiệp và đối tác Trung Quốc",
    cards: expandCompactVocab(
      [
        ["tp-wk-01", "简历", "jiǎnlì", "GIẢN LỊCH", "Hồ sơ xin việc (CV)", "Chủ đề: Công sở", "我已经把中文简历发给您了。", "Wǒ yǐjīng bǎ Zhōngwén jiǎnlì fā gěi nín le.", "Tôi đã gửi CV tiếng Trung cho ngài rồi."],
        ["tp-wk-02", "面试", "miànshì", "DIỆN THÍ", "Phỏng vấn", "Chủ đề: Công sở", "祝你明天面试顺利！", "Zhù nǐ míngtiān miànshì shùnlì!", "Chúc bạn ngày mai phỏng vấn thuận lợi!"],
        ["tp-wk-03", "入职", "rùzhí", "NHẬP CHỨC", "Nhận việc chính thức", "Chủ đề: Công sở", "下周一我正式入职新公司。", "Xià zhōuyī wǒ zhèngshì rùzhí xīn gōngsī.", "Thứ Hai tuần sau tôi chính thức nhận việc."],
        ["tp-wk-04", "加班", "jiābān", "GIA BAN", "Tăng ca, làm thêm giờ", "Chủ đề: Công sở", "项目快截止了，今晚得加班。", "Xiàngmù kuài jiézhǐ le, jīnwǎn děi jiābān.", "Dự án sắp đến hạn, tối nay phải tăng ca."],
        ["tp-wk-05", "出差", "chūchāi", "XUẤT SAI", "Đi công tác", "Chủ đề: Công sở", "下个月我要去深圳出差。", "Xià gè yuè wǒ yào qù Shēnzhèn chūchāi.", "Tháng sau tôi phải đi Thâm Quyến công tác."],
        ["tp-wk-06", "请假", "qǐngjià", "THỈNH GIÁ", "Xin nghỉ phép", "Chủ đề: Công sở", "我有点发烧，想请一天假。", "Wǒ yǒudiǎn fāshāo, xiǎng qǐng yì tiān jià.", "Tôi hơi sốt, muốn xin nghỉ phép 1 ngày."],
        ["tp-wk-07", "工资", "gōngzī", "CÔNG TƯ", "Tiền lương", "Chủ đề: Công sở", "会中文的话，工资通常会高不少。", "Huì Zhōngwén de huà, gōngzī tōngcháng huì gāo bùshǎo.", "Biết tiếng Trung thì lương thường cao hơn nhiều."],
        ["tp-wk-08", "报价单", "bàojiàdān", "BÁO GIÁ ĐƠN", "Bảng báo giá", "Chủ đề: Công sở", "麻烦您把最新报价单发我邮箱。", "Máfan nín bǎ zuìxīn bàojiàdān fā wǒ yóuxiāng.", "Phiền ngài gửi bảng báo giá mới nhất vào email tôi."],
        ["tp-wk-09", "合同", "hétong", "HỢP ĐỒNG", "Hợp đồng", "Chủ đề: Công sở", "请仔细确认合同条款。", "Qǐng zǐxì quèrèn hétong tiáokuǎn.", "Hãy kiểm tra kỹ các điều khoản hợp đồng."],
        ["tp-wk-10", "客户", "kèhù", "KHÁCH HỘ", "Khách hàng", "Chủ đề: Công sở", "这位是我们的大客户。", "Zhè wèi shì wǒmen de dà kèhù.", "Vị này là khách hàng lớn của bên tôi."],
        ["tp-wk-11", "供应商", "gōngyìngshāng", "CUNG ỨNG THƯƠNG", "Nhà cung cấp", "Chủ đề: Công sở", "我们正在寻找靠谱的供应商。", "Wǒmen zhèngzài xúnzhǎo kàopǔ de gōngyìngshāng.", "Chúng tôi đang tìm nhà cung cấp uy tín."],
        ["tp-wk-12", "合作", "hézuò", "HỢP TÁC", "Hợp tác", "Chủ đề: Công sở", "祝我们合作愉快！", "Zhù wǒmen hézuò yúkuài!", "Chúc chúng ta hợp tác vui vẻ!"],
        ["tp-wk-13", "沟通", "gōutōng", "CÂU THÔNG", "Giao tiếp, trao đổi", "Chủ đề: Công sở", "有问题及时沟通最重要。", "Yǒu wèntí jíshí gōutōng zuì zhòngyào.", "Có vấn đề trao đổi kịp thời là quan trọng nhất."],
        ["tp-wk-14", "负责", "fùzé", "PHỤ TRÁCH", "Phụ trách, có trách nhiệm", "Chủ đề: Công sở", "这个项目由我来负责。", "Zhège xiàngmù yóu wǒ lái fùzé.", "Dự án này do tôi phụ trách."],
        ["tp-wk-15", "效率", "xiàolǜ", "HIỆU SUẤT", "Hiệu suất, năng suất", "Chủ đề: Công sở", "你们团队的工作效率很高！", "Nǐmen tuánduì de gōngzuò xiàolǜ hěn gāo!", "Hiệu suất làm việc nhóm bạn rất cao!"],
        ["tp-wk-16", "翻译", "fānyì", "PHIÊN DỊCH", "Biên dịch / phiên dịch", "Chủ đề: Công sở", "他做中越翻译已经三年了。", "Tā zuò Zhōng-Yuè fānyì yǐjīng sān nián le.", "Anh ấy làm phiên dịch Trung-Việt 3 năm rồi."],
        ["tp-wk-17", "汇报", "huìbào", "HỐI BÁO", "Báo cáo (với cấp trên)", "Chủ đề: Công sở", "下午三点向经理汇报进度。", "Xiàwǔ sān diǎn xiàng jīnglǐ huìbào jìndù.", "3 giờ chiều báo cáo tiến độ với giám đốc."],
        ["tp-wk-18", "核对", "héduì", "HẠCH ĐỐI", "Đối chiếu, kiểm tra lại", "Chủ đề: Công sở", "请再核对一下发货数量。", "Qǐng zài héduì yíxià fāhuò shùliàng.", "Hãy đối chiếu lại số lượng xuất hàng."],
        ["tp-wk-19", "辛苦了", "xīnkǔ le", "TÂN KHỔ LIỄU", "Vất vả cho bạn rồi", "Chủ đề: Công sở", "今天大家辛苦了，早点休息！", "Jīntiān dàjiā xīnkǔ le, zǎodiǎn xiūxi!", "Hôm nay mọi người vất vả rồi, nghỉ sớm nhé!"],
        ["tp-wk-20", "期待", "qīdài", "KỲ ĐÃI", "Mong đợi, kỳ vọng", "Chủ đề: Công sở", "期待您的回复！", "Qīdài nín de huífù!", "Mong sớm nhận được phản hồi của ngài!"],
      ],
      3
    ),
  },
  {
    id: "pack-slang",
    icon: "💬",
    title: "Khẩu ngữ Bản xứ & Văn hóa Sống sót",
    subtitle: "Những từ dân bản xứ nói hằng ngày + bẫy văn hóa người Việt hay nhầm",
    cards: expandCompactVocab(
      [
        ["tp-sl-01", "不好意思", "bù hǎoyìsi", "BẤT HẢO Ý TỨ", "Ngại quá / xin lỗi nhẹ", "Chủ đề: Khẩu ngữ", "不好意思，借过一下！", "Bù hǎoyìsi, jièguò yíxià!", "Ngại quá, cho mình đi nhờ qua chút!"],
        ["tp-sl-02", "随便", "suíbiàn", "TÙY TIỆN", "Tùy bạn, sao cũng được", "Chủ đề: Khẩu ngữ", "中午吃什么？我随便。", "Zhōngwǔ chī shénme? Wǒ suíbiàn.", "Trưa nay ăn gì? Tôi sao cũng được."],
        ["tp-sl-03", "厉害", "lìhai", "LỢI HẠI", "Giỏi quá, đỉnh thật!", "Chủ đề: Khẩu ngữ", "你自学就能考过HSK3，太厉害了！", "Nǐ zìxué jiù néng kǎoguò HSK3, tài lìhai le!", "Bạn tự học mà đỗ HSK 3, đỉnh thật đấy!"],
        ["tp-sl-04", "靠谱", "kàopǔ", "KHÁO PHỔ", "Đáng tin cậy, uy tín", "Chủ đề: Khẩu ngữ", "这个朋友做事非常靠谱。", "Zhège péngyou zuòshì fēicháng kàopǔ.", "Người bạn này làm việc rất uy tín."],
        ["tp-sl-05", "太巧了", "tài qiǎo le", "THÁI XẢO LIỄU", "Trùng hợp quá!", "Chủ đề: Khẩu ngữ", "你也在这儿学习？太巧了！", "Nǐ yě zài zhèr xuéxí? Tài qiǎo le!", "Bạn cũng học ở đây à? Trùng hợp quá!"],
        ["tp-sl-06", "一言为定", "yì yán wéi dìng", "NHẤT NGÔN VI ĐỊNH", "Chốt kèo / một lời đã định", "Chủ đề: Khẩu ngữ", "周六一起喝奶茶，一言为定！", "Zhōuliù yìqǐ hē nǎichá, yì yán wéi dìng!", "Thứ Bảy đi uống trà sữa nhé, chốt kèo!"],
        ["tp-sl-07", "加油", "jiāyóu", "GIA DU", "Cố lên!", "Chủ đề: Khẩu ngữ", "学中文要坚持，加油！", "Xué Zhōngwén yào jiānchí, jiāyóu!", "Học tiếng Trung phải kiên trì, cố lên!"],
        ["tp-sl-08", "师傅", "shīfu", "SƯ PHỤ", "Bác tài / anh thợ (xưng hô lịch sự)", "Chủ đề: Khẩu ngữ", "师傅，麻烦在前面路口停一下。", "Shīfu, máfan zài qiánmiàn lùkǒu tíng yíxià.", "Bác tài ơi, phiền dừng ngã tư phía trước."],
        ["tp-sl-09", "老板", "lǎobǎn", "LÃO BẢN", "Ông chủ / bà chủ (chủ quán)", "Chủ đề: Khẩu ngữ", "老板，这碗面多少钱？", "Lǎobǎn, zhè wǎn miàn duōshao qián?", "Chủ quán ơi, tô mì này bao nhiêu tiền?"],
        ["tp-sl-10", "种草", "zhòngcǎo", "CHỦNG THẢO", "Bị thích mê / muốn mua ngay (mạng XH)", "Chủ đề: Khẩu ngữ", "看她的视频后我被种草了这家店。", "Kàn tā de shìpín hòu wǒ bèi zhòngcǎo le zhè jiā diàn.", "Xem video cô ấy xong tôi bị mê quán này luôn."],
        ["tp-sl-11", "斤", "jīn", "CÂN", "Nửa ký (1 斤 = 500g!)", "Chủ đề: Khẩu ngữ", "苹果十块钱一斤（500克）。", "Píngguǒ shí kuài qián yì jīn.", "Táo 10 tệ nửa ký (500g) — đừng nhầm 1 kg!"],
        ["tp-sl-12", "万", "wàn", "VẠN", "10.000 (1 vạn — bẫy dịch số!)", "Chủ đề: Khẩu ngữ", "这批货一共两万块钱。", "Zhè pī huò yígòng liǎng wàn kuài qián.", "Lô hàng này tổng cộng 20.000 tệ (2 vạn)."],
        ["tp-sl-13", "幺", "yāo", "YÊU", "Số 1 khi đọc SĐT / số phòng", "Chủ đề: Khẩu ngữ", "我的房间号是八零幺（801）。", "Wǒ de fángjiānhào shì bā líng yāo.", "Số phòng tôi là 801 (đọc bā líng yāo)."],
        ["tp-sl-14", "二维码", "èrwéimǎ", "NHỊ DUY MÃ", "Mã QR", "Chủ đề: Khẩu ngữ", "请扫一下我的微信二维码。", "Qǐng sǎo yíxià wǒ de Wēixìn èrwéimǎ.", "Quét mã QR WeChat của mình nhé."],
        ["tp-sl-15", "没门儿", "méi ménr", "MỘT MÔN NHI", "Không đời nào / hết cửa", "Chủ đề: Khẩu ngữ", "想只花十块钱买这个？没门儿！", "Xiǎng zhǐ huā shí kuài qián mǎi zhège? Méi ménr!", "Định mua cái này 10 tệ á? Không đời nào!"],
        ["tp-sl-16", "马马虎虎", "mǎmahūhū", "MÃ MÃ HỔ HỔ", "Tạm tạm, bình thường thôi", "Chủ đề: Khẩu ngữ", "我的中文水平还马马虎虎。", "Wǒ de Zhōngwén shuǐpíng hái mǎmahūhū.", "Trình tiếng Trung của tôi mới tạm tạm thôi."],
        ["tp-sl-17", "入乡随俗", "rù xiāng suí sú", "NHẬP HƯƠNG TÙY TỤC", "Nhập gia tùy tục", "Chủ đề: Khẩu ngữ", "去国外旅游要入乡随俗。", "Qù guówài lǚyóu yào rù xiāng suí sú.", "Đi du lịch nước ngoài nên nhập gia tùy tục."],
        ["tp-sl-18", "一举两得", "yì jǔ liǎng dé", "NHẤT CỬ LƯỠNG ĐẮC", "Một công đôi việc", "Chủ đề: Khẩu ngữ", "看剧学中文真是一举两得！", "Kànjù xué Zhōngwén zhēn shì yì jǔ liǎng dé!", "Xem phim học tiếng Trung đúng là một công đôi việc!"],
        ["tp-sl-19", "半途而废", "bàn tú ér fèi", "BÁN ĐỒ NHI PHẾ", "Bỏ cuộc giữa chừng", "Chủ đề: Khẩu ngữ", "学外语千万不要半途而废。", "Xué wàiyǔ qiānwàn búyào bàn tú ér fèi.", "Học ngoại ngữ tuyệt đối đừng bỏ cuộc giữa chừng."],
        ["tp-sl-20", "慢慢来", "mànman lái", "MẠN MẠN LAI", "Cứ từ từ thôi, đừng vội", "Chủ đề: Khẩu ngữ", "发音不标准没关系，慢慢来！", "Fāyīn bù biāozhǔn méi guānxi, mànman lái!", "Phát âm chưa chuẩn không sao, cứ từ từ thôi!"],
      ],
      3
    ),
  },
  ...EXTRA_THEMATIC_VOCAB_PACKS,
];

/**
 * 30 Bộ Thủ Tần Suất Cao Nhất (giúp giải mã 80% chữ Hán HSK 1–3 theo logic tượng hình).
 */
export const CORE_RADICALS: RadicalItem[] = [
  { radical: "亻", pinyin: "rén", hanViet: "NHÂN ĐỨNG", meaning: "Con người", samples: "你 · 他 · 们 · 休 · 作", tip: "Hầu hết chữ chỉ người hoặc hành động của con người đều mang bộ 亻." },
  { radical: "女", pinyin: "nǚ", hanViet: "NỮ", meaning: "Phụ nữ, gia đình", samples: "好 · 妈 · 姐 · 妹 · 她", tip: "Liên quan đến nữ giới, mẹ, chị em hoặc sự tốt đẹp (好 = mẹ + con)." },
  { radical: "口", pinyin: "kǒu", hanViet: "KHẨU", meaning: "Cái miệng, lời nói, ăn uống", samples: "吃 · 喝 · 听 · 叫 · 吗 · 哪", tip: "Thấy bộ 口 là nghĩ ngay tới ăn uống, phát âm hoặc trợ từ ngữ khí!" },
  { radical: "讠", pinyin: "yán", hanViet: "NGÔN", meaning: "Ngôn ngữ, lời nói", samples: "说 · 请 · 谢 · 语 · 认 · 识 · 读", tip: "Giản thể của 言 — chìa khóa nhận diện 90% từ về giao tiếp và ngôn ngữ." },
  { radical: "氵", pinyin: "shuǐ", hanViet: "CHẤM THỦY", meaning: "Nước, chất lỏng", samples: "汉 · 没 · 洗 · 游 · 汁 · 河", tip: "Ba giọt nước bên trái báo hiệu chất lỏng, sông hồ hoặc việc rửa." },
  { radical: "扌", pinyin: "shǒu", hanViet: "TÀI GẨY (THỦ)", meaning: "Bàn tay, động tác tay", samples: "打 · 找 · 把 · 拍 · 拿 · 护", tip: "Động từ làm bằng tay (đánh, tìm, cầm, chụp ảnh) gần như luôn có 扌." },
  { radical: "木", pinyin: "mù", hanViet: "MỘC", meaning: "Cây cối, đồ gỗ", samples: "本 · 桌 · 椅 · 杯 · 机 · 校", tip: "Tượng hình thân cây có rễ và cành — đồ gỗ, bàn ghế, máy móc xưa." },
  { radical: "艹", pinyin: "cǎo", hanViet: "THẢO ĐẦU", meaning: "Cỏ cây, rau quả, hoa", samples: "茶 · 菜 · 苹 · 药 · 花 · 草", tip: "Hai nhánh cỏ trên đầu — rau củ, trà, hoa và thuốc thảo dược." },
  { radical: "日", pinyin: "rì", hanViet: "NHẬT", meaning: "Mặt trời, thời gian, ngày", samples: "明 · 昨 · 时 · 早 · 晚 · 晴 · 星", tip: "Thấy bộ 日 là nhớ ngay tới ánh sáng, thời tiết hoặc thời gian." },
  { radical: "月", pinyin: "yuè", hanViet: "NGUYỆT / NHỤC", meaning: "Mặt trăng hoặc bộ phận cơ thể", samples: "朋 · 期 · 脑 · 胖 · 脸 · 脚", tip: "Rất thú vị: bộ 月 ở nhiều chữ thực chất là biến thể của 肉 (thịt/cơ thể)!" },
  { radical: "宀", pinyin: "mián", hanViet: "MIÊN", meaning: "Mái nhà, trong nhà", samples: "家 · 客 · 安 · 字 · 完 · 室", tip: "Hình mái nhà che chở bên trên — nhà cửa, bình an, phòng ốc." },
  { radical: "心 / 忄", pinyin: "xīn", hanViet: "TÂM", meaning: "Trái tim, cảm xúc, suy nghĩ", samples: "想 · 忘 · 忙 · 快 · 懂 · 怕 · 慢", tip: "Mọi cảm xúc (vui, sợ, bận, hiểu, nhớ) đều có 心 ở dưới hoặc 忄 bên trái!" },
  { radical: "辶", pinyin: "chuò", hanViet: "QUAI SƯỚC", meaning: "Bước chân, di chuyển, đường xá", samples: "这 · 进 · 近 · 远 · 送 · 还 · 过", tip: "Hình bàn chân đi trên đường — liên quan đến di chuyển, gần xa." },
  { radical: "钅", pinyin: "jīn", hanViet: "KIM", meaning: "Kim loại, tiền bạc, sắt thép", samples: "钱 · 铁 · 钟 · 银 · 错 · 镜", tip: "Giản thể của 金 (vàng/kim loại) — tiền tệ, đồng hồ, tàu sắt." },
  { radical: "饣", pinyin: "shí", hanViet: "THỰC", meaning: "Thức ăn, ăn uống", samples: "饭 · 馆 · 饿 · 饮 · 饺 · 饼", tip: "Giản thể của 食 — thấy 饣 là biết ngay liên quan đến cơm nước, quán ăn!" },
  { radical: "火 / 灬", pinyin: "huǒ", hanViet: "HỎA", meaning: "Ngọn lửa, nấu nướng, sức nóng", samples: "热 · 点 · 烤 · 烧 · 灯 · 炒", tip: "Bốn chấm 灬 dưới đáy là ngọn lửa đun sôi (nóng, nướng, xào, sốt)." },
  { radical: "土", pinyin: "tǔ", hanViet: "THỔ", meaning: "Đất đai, địa điểm", samples: "地 · 在 · 坐 · 块 · 场 · 城", tip: "Liên quan đến mặt đất, vị trí, quảng trường và thành phố." },
  { radical: "目", pinyin: "mù", hanViet: "MỤC", meaning: "Đôi mắt, nhìn ngắm", samples: "看 · 眼 · 睛 · 睡 · 眉", tip: "Hình con mắt đứng thẳng — nhìn (看), ngủ nhắm mắt (睡)." },
  { radical: "足", pinyin: "zú", hanViet: "TÚC", meaning: "Bàn chân, chạy nhảy", samples: "跑 · 跳 · 踢 · 路 · 跟", tip: "Các động tác dùng chân (chạy, nhảy, đá bóng, con đường)." },
  { radical: "车", pinyin: "chē", hanViet: "XA", meaning: "Xe cộ, phương tiện", samples: "辆 · 轻 · 较 · 转 · 软", tip: "Liên quan đến xe cộ, xoay chuyển (转) hoặc so sánh." },
  { radical: "门", pinyin: "mén", hanViet: "MÔN", meaning: "Cánh cửa, không gian", samples: "问 · 间 · 闻 · 闭 · 闹", tip: "Miệng (口) thò vào cửa (门) để HỎI (问); mặt trời (日) qua khe cửa là khoảng thời GIAN (间)." },
  { radical: "雨", pinyin: "yǔ", hanViet: "VŨ", meaning: "Mưa, hiện tượng thời tiết", samples: "雪 · 零 · 云 · 雷 · 雾", tip: "Tượng hình 4 hạt mưa rơi từ mây — tuyết, sương mù, thời tiết." },
  { radical: "犭", pinyin: "quǎn", hanViet: "KHUYỂN", meaning: "Động vật, thú bốn chân", samples: "猫 · 狗 · 猪 · 猴 · 狮", tip: "Dễ nhớ nhất: thấy 犭 bên trái là hầu như chắc chắn tên loài thú!" },
  { radical: "病 (疒)", pinyin: "nè", hanViet: "NẠCH", meaning: "Bệnh tật, đau ốm", samples: "病 · 疼 · 瘦 · 痛 · 疾", tip: "Hình người nằm trên giường bệnh — cứ có 疒 là liên quan đến bệnh/đau." },
];

/**
 * 16 Lượng Từ Cốt Lõi Tiếng Trung (chấm dứt bệnh cái gì cũng dùng 个!).
 */
export const MEASURE_WORD_GUIDE: MeasureWordItem[] = [
  { hanzi: "个", pinyin: "gè", usedFor: "Đa năng (người, quả, khái niệm chung)", exampleHanzi: "三个苹果 / 一个朋友", examplePinyin: "sān gè píngguǒ / yí gè péngyou", exampleVi: "3 quả táo / 1 người bạn", vnNote: "An toàn nhất khi mới học, nhưng lên HSK 2–3 nên thay bằng lượng từ chuyên dụng!" },
  { hanzi: "位", pinyin: "wèi", usedFor: "Người (trang trọng, lịch sự)", exampleHanzi: "两位客人 / 一位老师", examplePinyin: "liǎng wèi kèrén / yí wèi lǎoshī", exampleVi: "2 vị khách / 1 vị giáo viên", vnNote: "Dùng với khách hàng, thầy cô, cấp trên thay cho 个 để lịch sự hơn hẳn." },
  { hanzi: "杯", pinyin: "bēi", usedFor: "Ly, cốc đồ uống", exampleHanzi: "一杯珍珠奶茶", examplePinyin: "yì bēi zhēnzhū nǎichá", exampleVi: "1 ly trà sữa trân châu", vnNote: "Tương đương 'cốc/ly' tiếng Việt." },
  { hanzi: "碗", pinyin: "wǎn", usedFor: "Bát, tô (cơm, mì, phở, canh)", exampleHanzi: "一碗牛肉面", examplePinyin: "yì wǎn niúròumiàn", exampleVi: "1 tô mì bò", vnNote: "Rất hay dùng khi gọi phở, mì, cơm trắng (一碗米饭)." },
  { hanzi: "瓶", pinyin: "píng", usedFor: "Chai, lọ (nước suối, bia)", exampleHanzi: "两瓶冰水", examplePinyin: "liǎng píng bīngshuǐ", exampleVi: "2 chai nước đá", vnNote: "Phân biệt: 杯 là ly/cốc, 瓶 là chai có nắp." },
  { hanzi: "本", pinyin: "běn", usedFor: "Sách, vở, từ điển, tạp chí", exampleHanzi: "三本中文书", examplePinyin: "sān běn Zhōngwén shū", exampleVi: "3 quyển sách tiếng Trung", vnNote: "Không bao giờ nói 三个书 — bắt buộc dùng 本!" },
  { hanzi: "件", pinyin: "jiàn", usedFor: "Áo (thân trên), sự việc, hành lý", exampleHanzi: "一件衣服 / 一件事", examplePinyin: "yí jiàn yīfu / yí jiàn shì", exampleVi: "1 chiếc áo / 1 việc", vnNote: "Lưu ý: áo dùng 件, nhưng quần/váy lại dùng 条 (tiáo)!" },
  { hanzi: "条", pinyin: "tiáo", usedFor: "Vật dài mềm (quần, váy, đường, sông, cá)", exampleHanzi: "一条裤子 / 一条路", examplePinyin: "yì tiáo kùzi / yì tiáo lù", exampleVi: "1 chiếc quần / 1 con đường", vnNote: "Nhớ quy tắc hình dáng: cái gì dài ngoằng mềm mại → dùng 条." },
  { hanzi: "双", pinyin: "shuāng", usedFor: "Đôi, cặp (giày, tất, đũa, mắt)", exampleHanzi: "一双鞋 / 一双筷子", examplePinyin: "yì shuāng xié / yì shuāng kuàizi", exampleVi: "1 đôi giày / 1 đôi đũa", vnNote: "Dùng cho những thứ luôn đi thành cặp 2 chiếc." },
  { hanzi: "张", pinyin: "zhāng", usedFor: "Vật phẳng mỏng (giấy, ảnh, vé, thẻ, bàn, giường)", exampleHanzi: "两张火车票 / 一张桌子", examplePinyin: "liǎng zhāng huǒchēpiào / yì zhāng zhuōzi", exampleVi: "2 vé tàu hỏa / 1 cái bàn", vnNote: "Thấy mặt phẳng rộng (bàn, giường, ảnh, vé) → dùng 张." },
  { hanzi: "把", pinyin: "bǎ", usedFor: "Đồ có tay cầm (ghế, ô/dù, chìa khóa, dao)", exampleHanzi: "一把椅子 / 一把雨伞", examplePinyin: "yì bǎ yǐzi / yì bǎ yǔsǎn", exampleVi: "1 cái ghế / 1 chiếc ô", vnNote: "Phân biệt: bàn dùng 张, còn ghế tựa có tay/lưng cầm lại dùng 把!" },
  { hanzi: "只", pinyin: "zhī", usedFor: "Động vật nhỏ (mèo, chó, chim)", exampleHanzi: "一只小猫 / 两只狗", examplePinyin: "yì zhī xiǎo māo / liǎng zhī gǒu", exampleVi: "1 chú mèo nhỏ / 2 con chó", vnNote: "Lưu ý biến điệu: 一只 đọc yì zhī (thanh 1 ở zhī)." },
  { hanzi: "辆", pinyin: "liàng", usedFor: "Xe cộ có bánh (ô tô, taxi, xe đạp)", exampleHanzi: "一辆出租车", examplePinyin: "yí liàng chūzūchē", exampleVi: "1 chiếc taxi", vnNote: "Có bộ 车 bên trái — máy bay dùng 架 (jià), xe bánh dùng 辆." },
  { hanzi: "家", pinyin: "jiā", usedFor: "Cơ sở kinh doanh (công ty, quán ăn, bệnh viện, khách sạn)", exampleHanzi: "一家饭店 / 这家公司", examplePinyin: "yì jiā fàndiàn / zhè jiā gōngsī", exampleVi: "1 nhà hàng / công ty này", vnNote: "Người Việt rất hay dùng 个 cho quán ăn, nhưng người Trung dùng 家!" },
  { hanzi: "间", pinyin: "jiān", usedFor: "Phòng ốc (phòng ngủ, phòng khách sạn, lớp học)", exampleHanzi: "一间大床房", examplePinyin: "yì jiān dàchuángfáng", exampleVi: "1 phòng giường lớn", vnNote: "Chuyên dùng khi đặt phòng khách sạn hoặc thuê phòng." },
  { hanzi: "次", pinyin: "cì", usedFor: "Số lần thực hiện hành động", exampleHanzi: "去过三次北京", examplePinyin: "qù guo sān cì Běijīng", exampleVi: "Đã từng đi Bắc Kinh 3 lần", vnNote: "Đặt ngay sau động từ/trợ từ 过/了: 看了一次 (đã xem 1 lần)." },
];
