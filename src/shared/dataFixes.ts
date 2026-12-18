import type { VocabCard } from "./types";
import { AUDIT_EXAMPLE_FIXES, AUDIT_MEANING_FIXES, AUDIT_PINYIN_FIXES } from "./dataFixesAudit";

/** Sửa lỗi dữ liệu gốc đã rà soát tay (pinyin sai trong nguồn) và thay câu ví dụ khuôn "…造句". */

export interface CardPinyinFix {
  pinyin: string;
  tones: VocabCard["tones"];
}

export const CARD_PINYIN_FIXES: Record<string, CardPinyinFix> = {
  "hsk30-1-311": { pinyin: "yè", tones: [4] as VocabCard["tones"] },
  "hsk30-2-243": { pinyin: "jià", tones: [4] as VocabCard["tones"] },
  "hsk30-2-406": { pinyin: "qí", tones: [2] as VocabCard["tones"] },
  "hsk30-2-713": { pinyin: "zhòng diǎn", tones: [4, 3] as VocabCard["tones"] },
  "hsk30-3-677": { pinyin: "suǒ zhǎng", tones: [3, 3] as VocabCard["tones"] },
  "hsk30-3-929": { pinyin: "zhuǎn", tones: [3] as VocabCard["tones"] },
};

export interface CardExampleFix {
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
}

export const CARD_EXAMPLE_FIXES: Record<string, CardExampleFix> = {
  "hsk30-1-063": {
    exampleHanzi: "这是我第一次来中国。",
    examplePinyin: "Zhè shì wǒ dì yī cì lái zhōng guó.",
    exampleVi: "Đây là lần đầu tiên tôi đến Trung Quốc.",
  },
  "hsk30-1-065": {
    exampleHanzi: "房间里没有电，我们点了蜡烛。",
    examplePinyin: "Fáng jiān lǐ méi yǒu diàn, wǒ men diǎn le là zhú.",
    exampleVi: "Trong phòng không có điện, chúng tôi thắp nến.",
  },
  "hsk30-1-069": {
    exampleHanzi: "学校的东边有一家小书店。",
    examplePinyin: "Xué xiào de dōng biān yǒu yī jiā xiǎo shū diàn.",
    exampleVi: "Phía đông trường học có một tiệm sách nhỏ.",
  },
  "hsk30-2-077": {
    exampleHanzi: "这个词我不认识，你能教我吗？",
    examplePinyin: "Zhè ge cí wǒ bù rèn shí, nǐ néng jiào wǒ ma?",
    exampleVi: "Từ này tôi không biết, bạn dạy tôi được không?",
  },
  "hsk30-2-243": {
    exampleHanzi: "下个星期我们学校放假。",
    examplePinyin: "Xià gè xīng qī wǒ men xué xiào fàng jià.",
    exampleVi: "Tuần sau trường chúng tôi nghỉ.",
  },
  "hsk30-2-245": {
    exampleHanzi: "出门以前，请检查一下你的包。",
    examplePinyin: "Chū mén yǐ qián, qǐng jiǎn chá yī xià nǐ de bāo.",
    exampleVi: "Trước khi ra khỏi nhà, hãy kiểm tra lại túi của bạn.",
  },
  "hsk30-2-246": {
    exampleHanzi: "在机场我见到了十年没见的老同学。",
    examplePinyin: "Zài jī chǎng wǒ jiàn dào le shí nián méi jiàn de lǎo tóng xué.",
    exampleVi: "Ở sân bay tôi gặp lại người bạn học cũ mười năm chưa gặp.",
  },
  "hsk30-2-247": {
    exampleHanzi: "我以前见过他一次，但是不太熟。",
    examplePinyin: "Wǒ yǐ qián jiàn guò tā yī cì, dàn shì bù tài shú.",
    exampleVi: "Trước đây tôi đã gặp anh ấy một lần nhưng không thân lắm.",
  },
  "hsk30-2-250": {
    exampleHanzi: "老师给我们讲了一个很有意思的故事。",
    examplePinyin: "Lǎo shī gěi wǒ men jiǎng le yí gè hěn yǒu yì si de gù shì.",
    exampleVi: "Thầy giáo kể cho chúng tôi một câu chuyện rất thú vị.",
  },
  "hsk30-2-252": {
    exampleHanzi: "明天上课前请把作业交给老师。",
    examplePinyin: "Míng tiān shàng kè qián qǐng bǎ zuò yè jiāo gěi lǎo shī.",
    exampleVi: "Trước giờ học ngày mai, hãy nộp bài tập cho thầy giáo.",
  },
  "hsk30-2-320": {
    exampleHanzi: "天空是蓝的，一朵云也没有。",
    examplePinyin: "Tiān kōng shì lán de, yī duǒ yún yě méi yǒu.",
    exampleVi: "Bầu trời xanh, không có một đám mây nào.",
  },
  "hsk30-2-321": {
    exampleHanzi: "我最喜欢的颜色是蓝色。",
    examplePinyin: "Wǒ zuì xǐ huān de yán sè shì lán sè.",
    exampleVi: "Màu tôi thích nhất là màu xanh dương.",
  },
  "hsk30-2-455": {
    exampleHanzi: "他生在上海，也长在上海。",
    examplePinyin: "Tā shēng zài shàng hǎi, yě zhǎng zài shàng hǎi.",
    exampleVi: "Anh ấy sinh ra ở Thượng Hải và cũng lớn lên ở Thượng Hải.",
  },
  "hsk30-2-613": {
    exampleHanzi: "医生说这种药片一天吃两次。",
    examplePinyin: "Yī shēng shuō zhè zhǒng yào piàn yī tiān chī liǎng cì.",
    exampleVi: "Bác sĩ nói loại thuốc viên này uống ngày hai lần.",
  },
  "hsk30-2-614": {
    exampleHanzi: "小孩子不喜欢喝药水，因为太苦了。",
    examplePinyin: "Xiǎo hái zi bù xǐ huān hē yào shuǐ, yīn wèi tài kǔ le.",
    exampleVi: "Trẻ con không thích uống thuốc nước vì quá đắng.",
  },
  "hsk30-2-617": {
    exampleHanzi: "夜里很安静，只听得见风声。",
    examplePinyin: "Yè lǐ hěn ān jìng, zhǐ tīng de jiàn fēng shēng.",
    exampleVi: "Ban đêm rất yên tĩnh, chỉ nghe thấy tiếng gió.",
  },
  "hsk30-2-641": {
    exampleHanzi: "今天是阴天，出门最好带一把伞。",
    examplePinyin: "Jīn tiān shì yīn tiān, chū mén zuì hǎo dài yī bǎ sǎn.",
    exampleVi: "Hôm nay trời âm u, ra ngoài nên mang theo ô.",
  },
  "hsk30-2-642": {
    exampleHanzi: "汉语里每一个汉字都是一个音节。",
    examplePinyin: "Hàn yǔ lǐ měi yí gè hàn zì dōu shì yí gè yīn jié.",
    exampleVi: "Trong tiếng Trung, mỗi chữ Hán là một âm tiết.",
  },
  "hsk30-2-643": {
    exampleHanzi: "我每天睡觉前都听一会儿音乐。",
    examplePinyin: "Wǒ měi tiān shuì jiào qián dōu tīng yī huì er yīn yuè.",
    exampleVi: "Mỗi ngày trước khi ngủ tôi đều nghe nhạc một lúc.",
  },
  "hsk30-2-644": {
    exampleHanzi: "周末我和朋友去听了一场音乐会。",
    examplePinyin: "Zhōu mò wǒ hé péng yǒu qù tīng le yī cháng yīn yuè huì.",
    exampleVi: "Cuối tuần tôi cùng bạn đi nghe một buổi hòa nhạc.",
  },
  "hsk30-2-646": {
    exampleHanzi: "我的银行卡丢了，得马上去银行办一张新的。",
    examplePinyin: "Wǒ de yín háng kǎ diū le, dé mǎ shàng qù yín háng bàn yī zhāng xīn de.",
    exampleVi: "Thẻ ngân hàng của tôi bị mất, phải đến ngân hàng làm thẻ mới ngay.",
  },
  "hsk30-2-714": {
    exampleHanzi: "请把你的问题重复一遍，我没听清楚。",
    examplePinyin: "Qǐng bǎ nǐ de wèn tí chóng fù yī biàn, wǒ méi tīng qīng chǔ.",
    exampleVi: "Xin hãy nhắc lại câu hỏi của bạn, tôi nghe chưa rõ.",
  },
  "hsk3-048": {
    exampleHanzi: "这个句子里有一个错别字。",
    examplePinyin: "Zhè ge jù zi lǐ yǒu yí gè cuò bié zì.",
    exampleVi: "Trong câu này có một chữ viết sai.",
  },
  "hsk3-222": {
    exampleHanzi: "老师耐心地给我们解释每一个问题。",
    examplePinyin: "Lǎo shī nài xīn dì gěi wǒ men jiě shì měi yí gè wèn tí.",
    exampleVi: "Thầy giáo kiên nhẫn giải thích từng câu hỏi cho chúng tôi.",
  },
  "hsk30-3-094": {
    exampleHanzi: "我们初二的时候开始学习英语。",
    examplePinyin: "Wǒ men chū èr de shí hòu kāi shǐ xué xí yīng yǔ.",
    exampleVi: "Hồi lớp tám chúng tôi bắt đầu học tiếng Anh.",
  },
  "hsk30-3-175": {
    exampleHanzi: "听到这个消息，他的第一反应是很吃惊。",
    examplePinyin: "Tīng dào zhè ge xiāo xī, tā de dì yī fǎn yìng shì hěn chī jīng.",
    exampleVi: "Nghe tin này, phản ứng đầu tiên của anh ấy là rất ngạc nhiên.",
  },
  "hsk30-3-176": {
    exampleHanzi: "你不用劝我了，反正我已经决定了。",
    examplePinyin: "Nǐ bù yòng quàn wǒ le, fǎn zhèng wǒ yǐ jīng jué dìng le.",
    exampleVi: "Bạn không cần khuyên tôi nữa, dù sao tôi cũng đã quyết định rồi.",
  },
  "hsk30-3-185": {
    exampleHanzi: "请把这些书放到桌子上。",
    examplePinyin: "Qǐng bǎ zhè xiē shū fàng dào zhuō zi shàng.",
    exampleVi: "Xin hãy đặt những quyển sách này lên bàn.",
  },
  "hsk30-3-186": {
    exampleHanzi: "从北京到上海，飞行时间大约两个小时。",
    examplePinyin: "Cóng běi jīng dào shàng hǎi, fēi xíng shí jiān dà yuē liǎng gè xiǎo shí.",
    exampleVi: "Từ Bắc Kinh đến Thượng Hải, thời gian bay khoảng hai tiếng.",
  },
  "hsk30-3-188": {
    exampleHanzi: "这次旅行的费用比我想的便宜。",
    examplePinyin: "Zhè cì lǚ xíng de fèi yòng bǐ wǒ xiǎng de pián yi.",
    exampleVi: "Chi phí của chuyến du lịch này rẻ hơn tôi nghĩ.",
  },
  "hsk30-3-189": {
    exampleHanzi: "毕业以后，同学们就分别了。",
    examplePinyin: "Bì yè yǐ hòu, tóng xué men jiù fēn bié le.",
    exampleVi: "Sau khi tốt nghiệp, các bạn học chia tay nhau.",
  },
  "hsk30-3-190": {
    exampleHanzi: "老师把任务分配给每一个同学。",
    examplePinyin: "Lǎo shī bǎ rèn wù fēn pèi gěi měi yí gè tóng xué.",
    exampleVi: "Thầy giáo phân công nhiệm vụ cho từng học sinh.",
  },
  "hsk30-3-191": {
    exampleHanzi: "老师让我们分组讨论这个问题。",
    examplePinyin: "Lǎo shī ràng wǒ men fēn zǔ tǎo lùn zhè ge wèn tí.",
    exampleVi: "Cô giáo bảo chúng tôi chia nhóm thảo luận vấn đề này.",
  },
  "hsk30-3-193": {
    exampleHanzi: "做生意总是有一定的风险。",
    examplePinyin: "Zuò shēng yì zǒng shì yǒu yí dìng de fēng xiǎn.",
    exampleVi: "Làm ăn kinh doanh luôn có rủi ro nhất định.",
  },
  "hsk30-3-194": {
    exampleHanzi: "他否定了我的建议，没有同意。",
    examplePinyin: "Tā fǒu dìng le wǒ de jiàn yì, méi yǒu tóng yì.",
    exampleVi: "Anh ấy đã bác bỏ đề nghị của tôi, không đồng ý.",
  },
  "hsk30-3-195": {
    exampleHanzi: "他不敢否认自己做错了。",
    examplePinyin: "Tā bù gǎn fǒu rèn zì jǐ zuò cuò le.",
    exampleVi: "Anh ấy không dám phủ nhận mình đã làm sai.",
  },
  "hsk30-3-196": {
    exampleHanzi: "服务员，请给我们一壶茶。",
    examplePinyin: "Fú wù yuán, qǐng gěi wǒ men yī hú chá.",
    exampleVi: "Phục vụ ơi, cho chúng tôi một ấm trà.",
  },
  "hsk30-3-197": {
    exampleHanzi: "这家店的服装样子新，价格也不贵。",
    examplePinyin: "Zhè jiā diàn de fú zhuāng yàng zi xīn, jià gé yě bù guì.",
    exampleVi: "Quần áo ở cửa hàng này kiểu dáng mới, giá cũng không đắt.",
  },
  "hsk30-3-199": {
    exampleHanzi: "过年的时候，我要回家看望父母。",
    examplePinyin: "Guò nián de shí hòu, wǒ yào huí jiā kàn wàng fù mǔ.",
    exampleVi: "Dịp Tết, tôi sẽ về nhà thăm bố mẹ.",
  },
  "hsk30-3-361": {
    exampleHanzi: "他在比赛中拿到了一枚金牌。",
    examplePinyin: "Tā zài bǐ sài zhōng ná dào le yī méi jīn pái.",
    exampleVi: "Anh ấy đã giành được một tấm huy chương vàng trong cuộc thi.",
  },
  "hsk30-3-363": {
    exampleHanzi: "这件事仅仅是个开始，后面还有很多工作。",
    examplePinyin: "Zhè jiàn shì jǐn jǐn shì gè kāi shǐ, hòu miàn hái yǒu hěn duō gōng zuò.",
    exampleVi: "Chuyện này chỉ là mới bắt đầu, phía sau còn rất nhiều việc.",
  },
  "hsk30-3-365": {
    exampleHanzi: "这双鞋有点儿紧，我想换大一号的。",
    examplePinyin: "Zhè shuāng xié yǒu diǎn ér jǐn, wǒ xiǎng huàn dà yī hào de.",
    exampleVi: "Đôi giày này hơi chật, tôi muốn đổi cỡ lớn hơn một số.",
  },
  "hsk30-3-368": {
    exampleHanzi: "近期天气变化很大，请注意身体。",
    examplePinyin: "Jìn qī tiān qì biàn huà hěn dà, qǐng zhù yì shēn tǐ.",
    exampleVi: "Thời gian gần đây thời tiết thay đổi nhiều, hãy chú ý sức khỏe.",
  },
  "hsk30-3-370": {
    exampleHanzi: "我们要进一步了解客人的需要。",
    examplePinyin: "Wǒ men yào jìn yí bù liǎo jiě kè rén de xū yào.",
    exampleVi: "Chúng ta cần tìm hiểu thêm một bước nhu cầu của khách.",
  },
  "hsk30-3-433": {
    exampleHanzi: "光有理论不够，还要多练习。",
    examplePinyin: "Guāng yǒu lǐ lùn bù gòu, hái yào duō liàn xí.",
    exampleVi: "Chỉ có lý thuyết thì chưa đủ, còn phải luyện tập nhiều.",
  },
  "hsk30-3-435": {
    exampleHanzi: "他力气很大，一个人就能搬起这张桌子。",
    examplePinyin: "Tā lì qì hěn dà, yí gè rén jiù néng bān qǐ zhè zhāng zhuō zi.",
    exampleVi: "Anh ấy khỏe lắm, một mình cũng có thể nhấc được cái bàn này.",
  },
  "hsk30-3-447": {
    exampleHanzi: "老师领着孩子们参观了博物馆。",
    examplePinyin: "Lǎo shī lǐng zhe hái zi men cān guān le bó wù guǎn.",
    exampleVi: "Cô giáo dẫn bọn trẻ đi tham quan viện bảo tàng.",
  },
  "hsk30-3-453": {
    exampleHanzi: "在中国文化里，龙是很吉利的动物。",
    examplePinyin: "Zài zhōng guó wén huà lǐ, lóng shì hěn jí lì de dòng wù.",
    exampleVi: "Trong văn hóa Trung Quốc, rồng là loài vật rất may mắn.",
  },
  "hsk30-3-589": {
    exampleHanzi: "已经十点了，他仍然在工作。",
    examplePinyin: "Yǐ jīng shí diǎn le, tā réng rán zài gōng zuò.",
    exampleVi: "Đã mười giờ rồi mà anh ấy vẫn đang làm việc.",
  },
  "hsk30-3-681": {
    exampleHanzi: "两家公司的代表正在谈判。",
    examplePinyin: "Liǎng jiā gōng sī de dài biǎo zhèng zài tán pàn.",
    exampleVi: "Đại diện của hai công ty đang đàm phán.",
  },
  "hsk30-3-683": {
    exampleHanzi: "咖啡里请少放一点儿糖。",
    examplePinyin: "Kā fēi lǐ qǐng shǎo fàng yì diǎn ér táng.",
    exampleVi: "Cho ít đường vào cà phê thôi nhé.",
  },
  "hsk30-3-710": {
    exampleHanzi: "这张图上画着我们学校的样子。",
    examplePinyin: "Zhè zhāng tú shàng huà zhe wǒ men xué xiào de yàng zi.",
    exampleVi: "Trong bức hình này vẽ trường học của chúng tôi.",
  },
  "hsk30-3-811": {
    exampleHanzi: "山上有一群羊在吃草。",
    examplePinyin: "Shān shàng yǒu yī qún yáng zài chī cǎo.",
    exampleVi: "Trên núi có một đàn cừu đang ăn cỏ.",
  },
  "hsk30-3-812": {
    exampleHanzi: "早上的阳光照进房间，很舒服。",
    examplePinyin: "Zǎo shàng de yáng guāng zhào jìn fáng jiān, hěn shū fú.",
    exampleVi: "Ánh nắng buổi sáng chiếu vào phòng, rất dễ chịu.",
  },
  "hsk30-3-813": {
    exampleHanzi: "要是明天下雨，我们就不去公园了。",
    examplePinyin: "Yào shì míng tiān xià yǔ, wǒ men jiù bù qù gōng yuán le.",
    exampleVi: "Nếu ngày mai trời mưa thì chúng ta không đi công viên nữa.",
  },
  "hsk30-3-814": {
    exampleHanzi: "一方面我想去旅行，另一方面我没有时间。",
    examplePinyin: "Yì fāng miàn wǒ xiǎng qù lǚ xíng, lìng yì fāng miàn wǒ méi yǒu shí jiān.",
    exampleVi: "Một mặt tôi muốn đi du lịch, mặt khác tôi không có thời gian.",
  },
  "hsk30-3-815": {
    exampleHanzi: "他把一切都告诉了我。",
    examplePinyin: "Tā bǎ yī qiè dōu gào sù le wǒ.",
    exampleVi: "Anh ấy đã kể hết mọi chuyện cho tôi.",
  },
  "hsk30-3-816": {
    exampleHanzi: "你可以把外衣挂在衣架上。",
    examplePinyin: "Nǐ kě yǐ bǎ wài yī guà zài yī jià shàng.",
    exampleVi: "Bạn có thể treo áo khoác lên móc áo.",
  },
  "hsk30-3-817": {
    exampleHanzi: "他已经回家了，你明天再找他吧。",
    examplePinyin: "Tā yǐ jīng huí jiā le, nǐ míng tiān zài zhǎo tā ba.",
    exampleVi: "Anh ấy đã về nhà rồi, ngày mai bạn hãy tìm anh ấy nhé.",
  },
  "hsk30-3-818": {
    exampleHanzi: "来中国以来，我交了很多新朋友。",
    examplePinyin: "Lái zhōng guó yǐ lái, wǒ jiāo le hěn duō xīn péng yǒu.",
    exampleVi: "Từ khi đến Trung Quốc, tôi đã kết bạn với rất nhiều người.",
  },
  "hsk30-3-819": {
    exampleHanzi: "我哥哥很喜欢艺术，常常去看画展。",
    examplePinyin: "Wǒ gē gē hěn xǐ huān yì shù, cháng cháng qù kàn huà zhǎn.",
    exampleVi: "Anh trai tôi rất thích nghệ thuật, thường đi xem triển lãm tranh.",
  },
  "hsk30-3-820": {
    exampleHanzi: "这场意外让大家都吓了一跳。",
    examplePinyin: "Zhè chǎng yì wài ràng dà jiā dōu xià le yī tiào.",
    exampleVi: "Chuyện bất ngờ này làm mọi người đều giật mình.",
  },
  "hsk30-3-821": {
    exampleHanzi: "这句话的意义我不太明白。",
    examplePinyin: "Zhè jù huà de yì yì wǒ bù tài míng bái.",
    exampleVi: "Ý nghĩa của câu này tôi không hiểu lắm.",
  },
  "hsk30-3-822": {
    exampleHanzi: "昨天下大雪，因此学校放假一天。",
    examplePinyin: "Zuó tiān xià dà xuě, yīn cǐ xué xiào fàng jià yī tiān.",
    exampleVi: "Hôm qua tuyết rơi dày, vì vậy trường cho nghỉ một ngày.",
  },
  "hsk30-3-823": {
    exampleHanzi: "奶奶送给我一个银手镯。",
    examplePinyin: "Nǎi nǎi sòng gěi wǒ yí gè yín shǒu zhuó.",
    exampleVi: "Bà tặng tôi một chiếc vòng tay bằng bạc.",
  },
  "hsk30-3-886": {
    exampleHanzi: "请你站直，不要弯着腰。",
    examplePinyin: "Qǐng nǐ zhàn zhí, bú yào wān zhe yāo.",
    exampleVi: "Xin bạn đứng thẳng, đừng cúi lưng.",
  },
  "hsk30-3-889": {
    exampleHanzi: "这本书很有价值，值得一读。",
    examplePinyin: "Zhè běn shū hěn yǒu jià zhí, zhí de yī dú.",
    exampleVi: "Cuốn sách này rất có giá trị, đáng đọc một lần.",
  },
  "hsk30-3-925": {
    exampleHanzi: "这位专家在医院工作了三十年。",
    examplePinyin: "Zhè wèi zhuān jiā zài yī yuàn gōng zuò le sān shí nián.",
    exampleVi: "Vị chuyên gia này đã làm việc ở bệnh viện ba mươi năm.",
  },
  "hsk30-3-926": {
    exampleHanzi: "我是专门来找你帮忙的。",
    examplePinyin: "Wǒ shì zhuān mén lái zhǎo nǐ bāng máng de.",
    exampleVi: "Tôi đến đây đặc biệt để nhờ bạn giúp đỡ.",
  },
  "hsk30-3-927": {
    exampleHanzi: "电视台今晚有一个关于环保的专题节目。",
    examplePinyin: "Diàn shì tái jīn wǎn yǒu yí gè guān yú huán bǎo de zhuān tí jié mù.",
    exampleVi: "Tối nay đài truyền hình có một chương trình chuyên đề về bảo vệ môi trường.",
  },
  "hsk30-3-928": {
    exampleHanzi: "你大学学的是什么专业？",
    examplePinyin: "Nǐ dà xué xué de shì shén me zhuān yè?",
    exampleVi: "Bạn học chuyên ngành gì ở đại học?",
  },
  "hsk30-3-929": {
    exampleHanzi: "到了路口，请向右转。",
    examplePinyin: "Dào le lù kǒu, qǐng xiàng yòu zhuǎn.",
    exampleVi: "Đến ngã tư, xin hãy rẽ phải.",
  },
  "hsk30-4-390": {
    exampleHanzi: "请你解释一下这个词的意思。",
    examplePinyin: "Qǐng nǐ jiě shì yī xià zhè ge cí de yì si.",
    exampleVi: "Xin bạn giải thích ý nghĩa của từ này.",
  },
  "hsk30-4-439": {
    exampleHanzi: "这条河是我们城市用水的来源。",
    examplePinyin: "Zhè tiáo hé shì wǒ men chéng shì yòng shuǐ de lái yuán.",
    exampleVi: "Con sông này là nguồn nước dùng của thành phố chúng tôi.",
  },
  "hsk30-3-200": {
    exampleHanzi: "我的父亲是一位老师，他很爱读书。",
    examplePinyin: "Wǒ de fù qīn shì yī wèi lǎo shī, tā hěn ài dú shū.",
    exampleVi: "Cha tôi là một giáo viên, ông rất thích đọc sách.",
  },
  "hsk30-3-201": {
    exampleHanzi: "在商店买东西，你可以用手机付钱。",
    examplePinyin: "Zài shāng diàn mǎi dōng xī, nǐ kě yǐ yòng shǒu jī fù qián.",
    exampleVi: "Mua đồ ở cửa hàng, bạn có thể trả tiền bằng điện thoại.",
  },
  "hsk30-3-202": {
    exampleHanzi: "这个项目由王经理负责。",
    examplePinyin: "Zhè ge xiàng mù yóu wáng jīng lǐ fù zé.",
    exampleVi: "Dự án này do giám đốc Vương phụ trách.",
  },
  "hsk30-3-203": {
    exampleHanzi: "我需要复印几份文件，请问哪里可以复印？",
    examplePinyin: "Wǒ xū yào fù yìn jǐ fèn wén jiàn, qǐng wèn nǎ lǐ kě yǐ fù yìn?",
    exampleVi: "Tôi cần photo mấy bản tài liệu, xin hỏi photo ở đâu được?",
  },
  "hsk30-3-205": {
    exampleHanzi: "他家很富，但是他一点也不骄傲。",
    examplePinyin: "Tā jiā hěn fù, dàn shì tā yì diǎn yě bù jiāo ào.",
    exampleVi: "Nhà anh ấy rất giàu nhưng anh ấy không hề kiêu ngạo.",
  },
  "hsk30-3-206": {
    exampleHanzi: "公司正在改进产品的质量。",
    examplePinyin: "Gōng sī zhèng zài gǎi jìn chǎn pǐn de zhì liàng.",
    exampleVi: "Công ty đang cải thiện chất lượng sản phẩm.",
  },
  "hsk30-3-208": {
    exampleHanzi: "这个概念很难，我需要再想一想。",
    examplePinyin: "Zhè ge gài niàn hěn nán, wǒ xū yào zài xiǎng yī xiǎng.",
    exampleVi: "Khái niệm này khó, tôi cần suy nghĩ thêm.",
  },
  "hsk30-3-209": {
    exampleHanzi: "我们要赶在天黑以前回家。",
    examplePinyin: "Wǒ men yào gǎn zài tiān hēi yǐ qián huí jiā.",
    exampleVi: "Chúng ta phải về nhà trước khi trời tối.",
  },
  "hsk30-3-210": {
    exampleHanzi: "他一下飞机就赶到了医院。",
    examplePinyin: "Tā yī xià fēi jī jiù gǎn dào le yī yuàn.",
    exampleVi: "Vừa xuống máy bay là anh ấy vội vã đến bệnh viện.",
  },
  "hsk30-3-251": {
    exampleHanzi: "这座古城有两千多年的历史，是古代的首都。",
    examplePinyin: "Zhè zuò gǔ chéng yǒu liǎng qiān duō nián de lì shǐ, shì gǔ dài de shǒu dū.",
    exampleVi: "Thành cổ này có lịch sử hơn hai nghìn năm, từng là kinh đô thời cổ đại.",
  },
  "hsk30-3-252": {
    exampleHanzi: "每次想起故乡，我就想吃妈妈做的饭。",
    examplePinyin: "Měi cì xiǎng qǐ gù xiāng, wǒ jiù xiǎng chī mā mā zuò de fàn.",
    exampleVi: "Mỗi lần nhớ quê hương, tôi lại muốn ăn cơm mẹ nấu.",
  },
};

/** Câu ví dụ bị cắt dở (kết thúc bằng dấu phẩy) thì đổi dấu cuối thành dấu chấm. */
function closeSentence(text: string, comma: RegExp, period: string): string {
  return comma.test(text) ? text.replace(comma, period) : text;
}

export function applyCardFixes(cards: VocabCard[]): VocabCard[] {
  return cards.map((card) => {
    const p = AUDIT_PINYIN_FIXES[card.id] ?? CARD_PINYIN_FIXES[card.id];
    const e = AUDIT_EXAMPLE_FIXES[card.id] ?? CARD_EXAMPLE_FIXES[card.id];
    const m = AUDIT_MEANING_FIXES[card.id];
    let out: VocabCard = card;
    if (p || e || m) out = { ...card, ...(p ?? {}), ...(e ?? {}), ...(m ?? {}) };
    if (/[，、；]\s*$/.test(out.exampleHanzi)) {
      out = {
        ...out,
        exampleHanzi: closeSentence(out.exampleHanzi, /[，、；]\s*$/, "。"),
        examplePinyin: closeSentence(out.examplePinyin, /[,;]\s*$/, "."),
        exampleVi: closeSentence(out.exampleVi, /[,;]\s*$/, "."),
      };
    }
    return out;
  });
}
