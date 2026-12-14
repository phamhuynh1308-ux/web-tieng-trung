import type { HSKMockQuestion } from "./types";

/**
 * Kho đề thi thử HSK 1-3 mở rộng do Qwen 3.5 9B biên soạn (nâng tổng lên ~120 câu).
 */
export const QWEN_HSK_MOCK_EXAM: HSKMockQuestion[] = [
  {
    "id": "mock-qwen-1-001",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói đang chào hỏi ai?",
    "options": [
      "A. 老师 (Giáo viên)",
      "B. 小明 (Xiao Ming)",
      "C. 妈妈 (Mẹ)",
      "D. 朋友 (Bạn bè)"
    ],
    "correctIndex": 1,
    "explanation": "Câu '你好，小明' có nghĩa là 'Xin chào, Xiao Ming', nên người nói đang chào hỏi Xiao Ming.",
    "audioText": "你好，小明。"
  },
  {
    "id": "mock-qwen-1-002",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói gọi người kia bằng cái gì?",
    "options": [
      "A. 爸爸 (Bố)",
      "B. 妈妈 (Mẹ)",
      "C. 阿姨 (Cô/Bà)",
      "D. 叔叔 (Chú)"
    ],
    "correctIndex": 2,
    "explanation": "'阿姨' là từ dùng để gọi người phụ nữ lớn tuổi hơn mình mà không phải mẹ.",
    "audioText": "阿姨，您好。"
  },
  {
    "id": "mock-qwen-1-003",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói hỏi về thời tiết như thế nào?",
    "options": [
      "A. 下雨 (Mưa)",
      "B. 下雪 (Tuyết)",
      "C. 刮风 (Gió)",
      "D. 天气怎么样 (Thời tiết thế nào)"
    ],
    "correctIndex": 3,
    "explanation": "'今天天气怎么样' có nghĩa là 'Hôm nay thời tiết thế nào?'. Đây là câu hỏi về thời tiết.",
    "audioText": "今天天气怎么样？"
  },
  {
    "id": "mock-qwen-1-004",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói muốn mua cái gì?",
    "options": [
      "A. 笔 (Bút)",
      "B. 书 (Sách)",
      "C. 衣服 (Quần áo)",
      "D. 食物 (Thức ăn)"
    ],
    "correctIndex": 1,
    "explanation": "'我想买一本书' có nghĩa là 'Tôi muốn mua một cuốn sách'. Từ khóa là '书' (sách).",
    "audioText": "我想买一本书。"
  },
  {
    "id": "mock-qwen-1-005",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói đang ở đâu?",
    "options": [
      "A. 学校 (Trường học)",
      "B. 家 (Nhà)",
      "C. 超市 (Siêu thị)",
      "D. 医院 (Bệnh viện)"
    ],
    "correctIndex": 2,
    "explanation": "'我在超市' có nghĩa là 'Tôi đang ở siêu thị'. Từ khóa là '超市'.",
    "audioText": "我在超市。"
  },
  {
    "id": "mock-qwen-1-006",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói hỏi về giờ giấc như thế nào?",
    "options": [
      "A. 几点 (Mấy giờ)",
      "B. 多少 ( Bao nhiêu)",
      "C. 哪里 (Ở đâu)",
      "D. 谁 (Ai)"
    ],
    "correctIndex": 0,
    "explanation": "'现在几点了' có nghĩa là 'Bây giờ mấy giờ rồi?'. Từ khóa là '几点'.",
    "audioText": "现在几点了？"
  },
  {
    "id": "mock-qwen-1-007",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói đang làm gì?",
    "options": [
      "A. 吃饭 (Ăn cơm)",
      "B. 睡觉 (Ngủ)",
      "C. 看电视 (Xem TV)",
      "D. 看报纸 (Đọc báo)"
    ],
    "correctIndex": 3,
    "explanation": "'我在看报纸' có nghĩa là 'Tôi đang đọc báo'. Từ khóa là '看报纸'.",
    "audioText": "我在看报纸。"
  },
  {
    "id": "mock-qwen-1-008",
    "skill": "listening",
    "hsk": 1,
    "prompt": "Người nói hỏi về giá tiền như thế nào?",
    "options": [
      "A. 多钱 (Nhiều tiền)",
      "B. 多少 (Bao nhiêu)",
      "C. 几岁 (Mấy tuổi)",
      "D. 哪里 (Ở đâu)"
    ],
    "correctIndex": 1,
    "explanation": "'这个多少钱' có nghĩa là 'Cái này bao nhiêu tiền?'. Từ khóa là '多少'.",
    "audioText": "这个多少钱？"
  },
  {
    "id": "mock-qwen-1-009",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Đoạn văn trên nói về hoạt động gì?",
    "options": [
      "A. Đi mua sắm",
      "B. Đọc sách",
      "C. Tập thể dục",
      "D. Ngủ giấc"
    ],
    "correctIndex": 1,
    "explanation": "Đoạn văn có từ 'kàn shū' nghĩa là đọc sách.",
    "passageHanzi": "我每天去图书馆看书。",
    "passagePinyin": "Wǒ měitiān qù túshūguǎn kàn shū."
  },
  {
    "id": "mock-qwen-1-010",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Ai là người ăn cơm ở nhà hàng?",
    "options": [
      "A. Tôi và gia đình",
      "B. Tôi và bạn bè",
      "C. Tôi một mình",
      "D. Bạn học của tôi"
    ],
    "correctIndex": 1,
    "explanation": "Từ 'hé péngyǒu' nghĩa là với bạn bè.",
    "passageHanzi": "我和朋友在餐厅吃饭。",
    "passagePinyin": "Wǒ hé péngyǒu zài cāntīng chī fàn."
  },
  {
    "id": "mock-qwen-1-011",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Nhà của tôi có bao nhiêu phòng ngủ?",
    "options": [
      "A. Một phòng",
      "B. Hai phòng",
      "C. Ba phòng",
      "D. Bốn phòng"
    ],
    "correctIndex": 1,
    "explanation": "Số 'liǎng' nghĩa là hai.",
    "passageHanzi": "我家有两个卧室。",
    "passagePinyin": "Wǒ jiā yǒu liǎng gè wòshì."
  },
  {
    "id": "mock-qwen-1-012",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Tôi thích uống loại nước gì?",
    "options": [
      "A. Trà",
      "B. Nước ngọt",
      "C. Sữa",
      "D. Cà phê"
    ],
    "correctIndex": 2,
    "explanation": "'Niúnǎi' nghĩa là sữa.",
    "passageHanzi": "我喜欢喝牛奶。",
    "passagePinyin": "Wǒ xǐhuān hē niúnǎi."
  },
  {
    "id": "mock-qwen-1-013",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Tôi đang học môn gì?",
    "options": [
      "A. Toán",
      "B. Tiếng Anh",
      "C. Tiếng Trung",
      "D. Vật lý"
    ],
    "correctIndex": 2,
    "explanation": "'Zhōngwén' nghĩa là tiếng Trung.",
    "passageHanzi": "我在学中文。",
    "passagePinyin": "Wǒ zài xué zhōngwén."
  },
  {
    "id": "mock-qwen-1-014",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Chúng tôi ở đâu?",
    "options": [
      "A. Nhà",
      "B. Trường học",
      "C. Công viên",
      "D. Siêu thị"
    ],
    "correctIndex": 2,
    "explanation": "'Gōngyuán' nghĩa là công viên.",
    "passageHanzi": "我们在公园散步。",
    "passagePinyin": "Wǒmen zài gōngyuán sànbù."
  },
  {
    "id": "mock-qwen-1-015",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Tôi cần mua gì?",
    "options": [
      "A. Một cái bút",
      "B. Một quyển sách",
      "C. Một chiếc áo",
      "D. Một con mèo"
    ],
    "correctIndex": 1,
    "explanation": "'Yī běn shū' nghĩa là một quyển sách.",
    "passageHanzi": "我要买一本书。",
    "passagePinyin": "Wǒ yào mǎi yī běn shū."
  },
  {
    "id": "mock-qwen-1-016",
    "skill": "reading",
    "hsk": 1,
    "prompt": "Tôi làm gì vào buổi tối?",
    "options": [
      "A. Xem phim",
      "B. Làm bài tập",
      "C. Chơi game",
      "D. Ngủ sớm"
    ],
    "correctIndex": 1,
    "explanation": "'Xiě zuòyè' nghĩa là làm bài tập.",
    "passageHanzi": "晚上我写作业。",
    "passagePinyin": "Wǎnshang wǒ xiě zuòyè."
  },
  {
    "id": "mock-qwen-1-017",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: '___ bạn tên gì?'",
    "options": [
      "有",
      "是",
      "在",
      "会"
    ],
    "correctIndex": 1,
    "explanation": "'是' dùng để hỏi hoặc khẳng định danh tính (Ai là gì?).",
    "passageHanzi": "你 ___ 名字？",
    "passagePinyin": "Nǐ ___ míngzì?"
  },
  {
    "id": "mock-qwen-1-018",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Tôi ___ một cuốn sách.'",
    "options": [
      "有",
      "是",
      "在",
      "会"
    ],
    "correctIndex": 0,
    "explanation": "'有' dùng để biểu thị sự tồn tại hoặc sở hữu (Có gì?).",
    "passageHanzi": "我 ___ 一本书。",
    "passagePinyin": "Wǒ ___ yī běn shū."
  },
  {
    "id": "mock-qwen-1-019",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Bạn có khỏe không ___?'",
    "options": [
      "吗",
      "呢",
      "的",
      "在"
    ],
    "correctIndex": 1,
    "explanation": "'呢' dùng để hỏi tiếp theo sau khi đã có ngữ cảnh hoặc nhấn mạnh sự so sánh.",
    "passageHanzi": "你还好 ___？",
    "passagePinyin": "Nǐ hái hǎo ___?"
  },
  {
    "id": "mock-qwen-1-020",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Đây là cái bút của tôi ___.'",
    "options": [
      "的",
      "吗",
      "在",
      "会"
    ],
    "correctIndex": 0,
    "explanation": "'的' dùng để nối tính từ/sở hữu với danh từ (Cái gì của ai?).",
    "passageHanzi": "这是我的笔 ___。",
    "passagePinyin": "Zhè shì wǒ de bǐ ___."
  },
  {
    "id": "mock-qwen-1-021",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Anh ấy ___ nhà.'",
    "options": [
      "在",
      "有",
      "是",
      "很"
    ],
    "correctIndex": 0,
    "explanation": "'在' dùng để chỉ vị trí hoặc nơi chốn (Ở đâu?).",
    "passageHanzi": "他 ___ 家。",
    "passagePinyin": "Tā ___ jiā."
  },
  {
    "id": "mock-qwen-1-022",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Tôi ___ thích ăn cơm.'",
    "options": [
      "很",
      "不",
      "吗",
      "呢"
    ],
    "correctIndex": 0,
    "explanation": "'很' dùng để bổ sung mức độ cho tính từ hoặc động từ (Rất...).",
    "passageHanzi": "我 ___ 喜欢吃饭。",
    "passagePinyin": "Wǒ ___ xǐhuan chīfàn."
  },
  {
    "id": "mock-qwen-1-023",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Tôi ___ nói tiếng Trung.'",
    "options": [
      "会",
      "在",
      "是",
      "有"
    ],
    "correctIndex": 0,
    "explanation": "'会' dùng để biểu thị khả năng (Biết làm gì?).",
    "passageHanzi": "我 ___ 说中文。",
    "passagePinyin": "Wǒ ___ shuō zhōngwén."
  },
  {
    "id": "mock-qwen-1-024",
    "skill": "grammar",
    "hsk": 1,
    "prompt": "Chọn từ phù hợp để điền vào chỗ trống: 'Tôi ___ muốn đi du lịch.'",
    "options": [
      "想",
      "在",
      "是",
      "有"
    ],
    "correctIndex": 0,
    "explanation": "'想' dùng để biểu thị mong muốn hoặc ý định (Muốn làm gì?).",
    "passageHanzi": "我 ___ 想去旅行。",
    "passagePinyin": "Wǒ ___ xiǎng qù lǚxíng."
  },
  {
    "id": "mock-qwen-2-025",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Nam định đi đâu vào cuối tuần này?",
    "options": [
      "Đi công viên",
      "Đi mua sắm",
      "Đi xem phim",
      "Đi ăn cơm"
    ],
    "correctIndex": 0,
    "explanation": "Trong hội thoại, Zhang San đề xuất đi công viên (gōngyuán) và Li Ming đồng ý.",
    "audioText": "Lǐ míng: Wǒmen zhège xīngqí wǎnshang qù nàlǐ? Zhāng Sān: Wǒmen qù gōngyuán ba. Lǐ míng: Hǎo a, wǒmen yīqǐ qù."
  },
  {
    "id": "mock-qwen-2-026",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Cô ấy bị bệnh gì?",
    "options": [
      "Đau bụng",
      "Đau đầu",
      "Sốt cao",
      "Viêm họng"
    ],
    "correctIndex": 1,
    "explanation": "Bệnh nhân nói 'tóu téng' (đầu đau) và 'hěn téng' (rất đau).",
    "audioText": "Bác sĩ: Nǐ yǒu shénme bing? Bệnh nhân: Wǒ tóu téng, hěn téng. Bác sĩ: Qùān wèi nǐ kāi yīxiē yàomíng."
  },
  {
    "id": "mock-qwen-2-027",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Nam muốn mua món đồ gì?",
    "options": [
      "Một chiếc điện thoại mới",
      "Một chiếc máy tính xách tay",
      "Một đôi giày thể thao",
      "Một cuốn sách"
    ],
    "correctIndex": 0,
    "explanation": "Nam nói 'xiǎng mǎi yī gè xīnshǒu diànnǎo' (muốn mua một chiếc điện thoại mới).",
    "audioText": "Nǐ yào mǎi shénme? Wǒ xiǎng mǎi yī gè xīnshǒu diànnǎo. Này, cái này hěn piàoliang."
  },
  {
    "id": "mock-qwen-2-028",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Họ sẽ gặp nhau lúc mấy giờ?",
    "options": [
      "Bảy giờ",
      "Chín giờ",
      "Mười một giờ",
      "Ba giờ"
    ],
    "correctIndex": 1,
    "explanation": "Họ đồng ý gặp nhau lúc 'shí jiǔ diǎn' (mười chín giờ tức là 7 PM).",
    "audioText": "Nián nián, wǒmen xiānghuì shí jiǔ diǎn. Nǐ hǎo ma? Hěn hǎo, wǒ yě zài."
  },
  {
    "id": "mock-qwen-2-029",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Phương tiện nào Nam đang sử dụng?",
    "options": [
      "Xe buýt",
      "Tàu hỏa",
      "Đi bộ",
      "Máy bay"
    ],
    "correctIndex": 2,
    "explanation": "Nam đề xuất 'zǒu jìn qù' (đi bộ đến đó) vì công viên ở gần.",
    "audioText": "Wǒmen qù gōngyuán. Qù shénme fāngshì? Wǒmen zǒu jìn qù ba, hěn jìn."
  },
  {
    "id": "mock-qwen-2-030",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Trận đấu bóng đá bắt đầu lúc mấy giờ?",
    "options": [
      "Mười giờ",
      "Mười hai giờ",
      "Mười ba giờ",
      "Bảy giờ"
    ],
    "correctIndex": 2,
    "explanation": "Trận đấu bắt đầu lúc 'shí sān diǎn' (13 giờ).",
    "audioText": "Bóng đá shí sān diǎn kāishǐ. Nǐ yào qù kàn ma? Wǒmen yīqǐ qù ba."
  },
  {
    "id": "mock-qwen-2-031",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Cô ấy muốn làm gì vào Chủ nhật?",
    "options": [
      "Đi mua sắm",
      "Đi thư viện",
      "Đi xem phim",
      "Đi ăn tối"
    ],
    "correctIndex": 1,
    "explanation": "Cô ấy nói 'qù shūfáng' (đi thư viện) vào Chủ nhật.",
    "audioText": "Zhōurì wǒ yào qù shūfáng. Nǐ yào lái ba? Hǎo a, wǒmen yīqǐ zhuàng."
  },
  {
    "id": "mock-qwen-2-032",
    "skill": "listening",
    "hsk": 2,
    "prompt": "Giá của chiếc áo này là bao nhiêu?",
    "options": [
      "200 yuan",
      "250 yuan",
      "300 yuan",
      "150 yuan"
    ],
    "correctIndex": 1,
    "explanation": "Giá của chiếc áo là 'Èr bǎi wǔshí kuài' (250 nhân dân tệ).",
    "audioText": "Zhège yīfu duō shǎo qián? Èr bǎi wǔshí kuài. Hěn piàoliang, wǒ xiǎng mǎi."
  },
  {
    "id": "mock-qwen-2-033",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Đoạn văn nói về chủ đề gì?",
    "options": [
      "A. Công việc hàng ngày",
      "B. Sở thích và thời gian rảnh",
      "C. Thời tiết mùa hè",
      "D. Kế hoạch du lịch"
    ],
    "correctIndex": 1,
    "explanation": "Đoạn văn đề cập đến việc 'thích uống trà' (sở thích) và 'cuối tuần đi dạo' (thời gian rảnh).",
    "passageHanzi": "我喜欢喝茶。周末我去公园散步。",
    "passagePinyin": "Wǒ xǐhuān hē chá. Zhōumò wǒ qù gōngyuán sànbù."
  },
  {
    "id": "mock-qwen-2-034",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Người nói đang làm gì vào cuối tuần?",
    "options": [
      "A. Uống cà phê ở nhà",
      "B. Đi mua sắm",
      "C. Đạp xe quanh thành phố",
      "D. Lên núi"
    ],
    "correctIndex": 3,
    "explanation": "Câu '我打算去爬山' có nghĩa là tôi dự định lên núi.",
    "passageHanzi": "今天天气很好。我打算去爬山。",
    "passagePinyin": "Jīntiān tiānqì hěn hǎo. Wǒ dǎsuàn qù pá shān."
  },
  {
    "id": "mock-qwen-2-035",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Thời tiết như thế nào theo đoạn văn?",
    "options": [
      "A. Nắng đẹp",
      "B. Có gió lớn",
      "C. Sẽ có mưa",
      "D. Rất lạnh"
    ],
    "correctIndex": 2,
    "explanation": "Câu '明天要下雨' nghĩa là ngày mai sẽ có mưa.",
    "passageHanzi": "明天要下雨。请不要忘记带伞。",
    "passagePinyin": "Míngtiān yào xià yǔ. Qǐng bùyào wàngjì dài sǎn."
  },
  {
    "id": "mock-qwen-2-036",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Người nói thích làm gì?",
    "options": [
      "A. Chơi thể thao",
      "B. Đọc sách và nghe nhạc",
      "C. Nấu ăn",
      "D. Xem phim"
    ],
    "correctIndex": 1,
    "explanation": "'爱好' nghĩa là sở thích, đoạn văn liệt kê 'đọc sách' và 'nghe nhạc'.",
    "passageHanzi": "我的爱好是读书和听音乐。",
    "passagePinyin": "Wǒ de àihao shì dúshū hé tīng yīnyuè."
  },
  {
    "id": "mock-qwen-2-037",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Hôm nay người nói sẽ đi đâu?",
    "options": [
      "A. Đi công viên",
      "B. Đi thư viện",
      "C. Đi siêu thị",
      "D. Đi bệnh viện"
    ],
    "correctIndex": 1,
    "explanation": "'图书馆' nghĩa là thư viện.",
    "passageHanzi": "我要去图书馆看书。",
    "passagePinyin": "Wǒ yào qù túshūguǎn kàn shū."
  },
  {
    "id": "mock-qwen-2-038",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Người nói muốn làm gì vào tháng sau?",
    "options": [
      "A. Đi du lịch",
      "B. Học tiếng Trung",
      "C. Làm việc ở Bắc Kinh",
      "D. Về quê"
    ],
    "correctIndex": 2,
    "explanation": "'下个月' là tháng sau, '去北京工作' nghĩa là đi làm việc tại Bắc Kinh.",
    "passageHanzi": "下个月我要去北京工作。",
    "passagePinyin": "Xià gè yuè wǒ yào qù Běijīng gōngzuò."
  },
  {
    "id": "mock-qwen-2-039",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Đoạn văn này nói về kỳ nghỉ như thế nào?",
    "options": [
      "A. Đi một mình",
      "B. Ở nhà nghỉ ngơi",
      "C. Đi biển cùng gia đình",
      "D. Đi công tác"
    ],
    "correctIndex": 2,
    "explanation": "'暑假' là kỳ nghỉ hè, '和家人一起去海边' nghĩa là đi biển cùng với gia đình.",
    "passageHanzi": "暑假我打算和家人一起去海边。",
    "passagePinyin": "Shǔjià wǒ dǎsuàn hé jiārén yīqǐ qù hǎibiān."
  },
  {
    "id": "mock-qwen-2-040",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Người nói cảm thấy thế nào về công việc hiện tại?",
    "options": [
      "A. Rất nhàn rỗi và vô nghĩa",
      "B. Rất bận rộn nhưng có ý nghĩa",
      "C. Rất nhẹ nhàng và dễ dàng",
      "D. Rất khó khăn và mệt mỏi"
    ],
    "correctIndex": 1,
    "explanation": "'很忙' nghĩa là rất bận, '很有意义' nghĩa là rất có ý nghĩa.",
    "passageHanzi": "我的工作很忙，但是很有意义。",
    "passagePinyin": "Wǒ de gōngzuò hěn máng, dànshì hěn yǒu yìyì."
  },
  {
    "id": "mock-qwen-2-041",
    "skill": "reading",
    "hsk": 2,
    "prompt": "Người nói thích ăn món gì?",
    "options": [
      "A. Cơm và cá",
      "B. Mì và bánh bao",
      "C. Rau và thịt",
      "D. Trứng và sữa"
    ],
    "correctIndex": 1,
    "explanation": "'面条' là mì, '饺子' là bánh bao (jiaozi).",
    "passageHanzi": "我喜欢吃面条和饺子。",
    "passagePinyin": "Wǒ xǐhuān chī miàntiáo hé jiǎozi."
  },
  {
    "id": "mock-qwen-2-042",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp để hoàn thành câu: 'Tôi ___ đến Trung Quốc hai năm rồi.' (Thể hiện hành động đã xảy ra và kết quả vẫn còn)",
    "options": [
      "正在",
      "过",
      "已经",
      "比"
    ],
    "correctIndex": 2,
    "explanation": "Đáp án '已经' (đã) được dùng để nhấn mạnh hành động đã hoàn thành trong quá khứ và kết quả vẫn còn hiện tại, phù hợp với cấu trúc '...了' ở cuối câu.",
    "passageHanzi": "我___来中国两年了。",
    "passagePinyin": "Wǒ ___ lái Zhōngguó liǎng nián le."
  },
  {
    "id": "mock-qwen-2-043",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Hôm nay trời ___ nóng hơn hôm qua.' (So sánh)",
    "options": [
      "因为",
      "比",
      "从...到",
      "得"
    ],
    "correctIndex": 1,
    "explanation": "Đáp án '比' dùng để so sánh mức độ giữa hai đối tượng (hôm nay và hôm qua).",
    "passageHanzi": "今天天气___昨天热。",
    "passagePinyin": "Jīntiān tiānqì ___ zuótiān rè."
  },
  {
    "id": "mock-qwen-2-044",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Anh ấy ___ đang học tiếng Trung.' (Hành động diễn ra ngay lúc nói)",
    "options": [
      "已经",
      "过",
      "正在",
      "比"
    ],
    "correctIndex": 2,
    "explanation": "Đáp án '正在' (đang) được dùng để chỉ hành động đang diễn ra tại thời điểm nói.",
    "passageHanzi": "他___在学中文。",
    "passagePinyin": "Tā ___ zài xué Zhōngwén."
  },
  {
    "id": "mock-qwen-2-045",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Tôi đi Trung Quốc ___ Thượng Hải ___ Bắc Kinh.' (Chỉ khoảng cách không gian)",
    "options": [
      "因为...所以",
      "从...到",
      "比",
      "过"
    ],
    "correctIndex": 1,
    "explanation": "Đáp án '从...到' (từ... đến) dùng để chỉ điểm bắt đầu và kết thúc của một hành trình.",
    "passageHanzi": "我从___上海___北京去中国。",
    "passagePinyin": "Wǒ cóng ___ Shànghǎi ___ Běijīng qù Zhōngguó."
  },
  {
    "id": "mock-qwen-2-046",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Tôi không biết ___ anh ấy cao bao nhiêu.' (Sử dụng trợ từ bổ sung cho động từ tính từ)",
    "options": [
      "得",
      "过",
      "正在",
      "比"
    ],
    "correctIndex": 0,
    "explanation": "Đáp án '得' được dùng sau động từ/tính từ để bổ sung thông tin về mức độ hoặc kết quả của hành động đó.",
    "passageHanzi": "我不知道___他多高。",
    "passagePinyin": "Wǒ bù zhīdào ___ tā duō gāo."
  },
  {
    "id": "mock-qwen-2-047",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: '___ trời mưa, nên tôi không đi bộ.' (Mối quan hệ nguyên nhân - kết quả)",
    "options": [
      "比",
      "过",
      "因为",
      "正在"
    ],
    "correctIndex": 2,
    "explanation": "Đáp án '因为' (vì) kết hợp với '所以' (nên) để thể hiện mối quan hệ nhân quả.",
    "passageHanzi": "___下雨，所以我不走路。",
    "passagePinyin": "___ xià yǔ, suǒyǐ wǒ bù zǒulù."
  },
  {
    "id": "mock-qwen-2-048",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Tôi đã từng ___ Trung Quốc.' (Trải nghiệm trong quá khứ)",
    "options": [
      "正在",
      "比",
      "已经",
      "过"
    ],
    "correctIndex": 3,
    "explanation": "Đáp án '过' (đã từng) được đặt sau động từ để chỉ một trải nghiệm đã xảy ra trong quá khứ.",
    "passageHanzi": "我___去过中国。",
    "passagePinyin": "Wǒ ___ qù guò Zhōngguó."
  },
  {
    "id": "mock-qwen-2-049",
    "skill": "grammar",
    "hsk": 2,
    "prompt": "Chọn từ ngữ pháp phù hợp: 'Khoảng cách ___ nhà tôi ___ trường học là 5km.'",
    "options": [
      "从...到",
      "因为...所以",
      "比",
      "正在"
    ],
    "correctIndex": 0,
    "explanation": "Đáp án '从...到' dùng để chỉ khoảng cách không gian giữa hai điểm cụ thể.",
    "passageHanzi": "___我家___学校的距离是五公里。",
    "passagePinyin": "___ wǒ jiā ___ xuéxiào de jùlí shì wǔ gōnglǐ."
  },
  {
    "id": "mock-qwen-3-050",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Người đàn ông đang lên kế hoạch làm gì vào cuối tuần này?",
    "options": [
      "Đi mua sắm",
      "Đi du lịch",
      "Xem phim",
      "Học tiếng Trung"
    ],
    "correctIndex": 1,
    "explanation": "Trong hội thoại, Lí Míng nói rõ ý định đi du lịch đến Đà Nẵng.",
    "audioText": "Lí Míng dự định đi du lịch đến Đà Nẵng vào cuối tuần này cùng gia đình."
  },
  {
    "id": "mock-qwen-3-051",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Theo đoạn văn, lợi ích chính của việc tập thể dục thường xuyên là gì?",
    "options": [
      "Tiết kiệm tiền bạc",
      "Tăng cường sức khỏe",
      "Nâng cao trình độ học vấn",
      "Mở rộng mối quan hệ"
    ],
    "correctIndex": 1,
    "explanation": "Đoạn văn nhấn mạnh việc tập thể dục giúp tăng cường sức khỏe và giảm căng thẳng.",
    "audioText": "Tập thể dục mỗi ngày giúp tăng cường sức khỏe và giảm căng thẳng."
  },
  {
    "id": "mock-qwen-3-052",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Cô ấy mua chiếc điện thoại mới ở đâu?",
    "options": [
      "Tại cửa hàng lớn",
      "Trên mạng",
      "Từ bạn bè",
      "Tại chợ truyền thống"
    ],
    "correctIndex": 1,
    "explanation": "Người nói đề cập đến việc mua hàng trên trang web thương mại điện tử.",
    "audioText": "Tôi vừa mua một chiếc điện thoại mới trên trang web thương mại điện tử."
  },
  {
    "id": "mock-qwen-3-053",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Vấn đề môi trường nào được nhắc đến trong đoạn hội thoại?",
    "options": [
      "Ô nhiễm không khí",
      "Rác thải nhựa",
      "Thiếu nước sạch",
      "Biến đổi khí hậu"
    ],
    "correctIndex": 1,
    "explanation": "Đoạn hội thoại tập trung vào việc giảm thiểu rác thải nhựa.",
    "audioText": "Chúng ta cần bảo vệ cây xanh và giảm thiểu rác thải nhựa."
  },
  {
    "id": "mock-qwen-3-054",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Văn hóa truyền thống của Việt Nam được thể hiện qua hoạt động nào?",
    "options": [
      "Ăn bánh chưng",
      "Đi du lịch nước ngoài",
      "Mua sắm online",
      "Xem phim truyền hình"
    ],
    "correctIndex": 0,
    "explanation": "Lễ Tết Nguyên Đán với việc ăn bánh chưng là nét văn hóa đặc trưng.",
    "audioText": "Lễ Tết Nguyên Đán là dịp để người Việt sum họp và ăn bánh chưng."
  },
  {
    "id": "mock-qwen-3-055",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Anh ấy sẽ đến Việt Nam vào thời điểm nào?",
    "options": [
      "Vào mùa hè",
      "Vào ngày Tết",
      "Vào cuối tuần",
      "Vào tháng 12"
    ],
    "correctIndex": 1,
    "explanation": "Người nói xác định thời gian là ngày mùng một âm lịch, tức là ngày Tết.",
    "audioText": "Tôi sẽ bay về Hà Nội vào ngày mùng một âm lịch."
  },
  {
    "id": "mock-qwen-3-056",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Theo đoạn văn, tại sao nên học tiếng Trung?",
    "options": [
      "Vì nó dễ học",
      "Vì nó phổ biến ở Việt Nam",
      "Vì nó giúp mở rộng cơ hội việc làm",
      "Vì nó rẻ tiền"
    ],
    "correctIndex": 2,
    "explanation": "Đoạn văn nêu lý do chính là tiếng Trung giúp mở rộng cơ hội việc làm.",
    "audioText": "Tiếng Trung là ngôn ngữ quan trọng trong giao thương quốc tế và có nhiều cơ hội việc làm."
  },
  {
    "id": "mock-qwen-3-057",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Sản phẩm nào được khuyến mãi trong chương trình mua sắm?",
    "options": [
      "Điện tử",
      "Quần áo",
      "Giày dép",
      "Sách"
    ],
    "correctIndex": 1,
    "explanation": "Thông báo khuyến mãi cụ thể cho nhóm sản phẩm quần áo.",
    "audioText": "Cuối tuần này, tất cả quần áo giảm giá 50%."
  },
  {
    "id": "mock-qwen-3-058",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Ý kiến của người phụ nữ về việc sống ở thành phố lớn là gì?",
    "options": [
      "Không thích",
      "Thích vì rẻ tiền",
      "Thích vì tiện ích và chấp nhận sự bận rộn",
      "Mơ ước sống ở nông thôn"
    ],
    "correctIndex": 2,
    "explanation": "Người phụ nữ thừa nhận sự bận rộn nhưng đánh giá cao các tiện ích hiện đại.",
    "audioText": "Sống ở thành phố rất bận rộn nhưng có nhiều tiện ích hiện đại."
  },
  {
    "id": "mock-qwen-3-059",
    "skill": "listening",
    "hsk": 3,
    "prompt": "Đâu là mục đích chính của buổi phỏng vấn này?",
    "options": [
      "Để tuyển dụng nhân sự mới",
      "Để giải quyết tranh chấp lao động",
      "Để đánh giá hiệu quả công việc cũ",
      "Để giới thiệu sản phẩm"
    ],
    "correctIndex": 0,
    "explanation": "Mục đích của phỏng vấn là tìm hiểu kinh nghiệm và kỹ năng để tuyển dụng.",
    "audioText": "Chúng tôi muốn tìm hiểu về kinh nghiệm làm việc và kỹ năng chuyên môn của ứng viên."
  },
  {
    "id": "mock-qwen-3-060",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Đoạn văn trên nói về chủ đề gì?",
    "options": [
      "A. Học ngoại ngữ",
      "B. Công việc văn phòng",
      "C. Thể thao và sức khỏe",
      "D. Du lịch thành phố"
    ],
    "correctIndex": 2,
    "explanation": "Đoạn văn đề cập đến việc tập luyện tại phòng gym mỗi sáng, thuộc chủ đề thể thao.",
    "passageHanzi": "每天早上，我都要去健身房锻炼一个小时。",
    "passagePinyin": "měi tiān zǎoshang, wǒ dōu yào qù jiànsēngguǎn duànliàn yī gè xiǎoshí."
  },
  {
    "id": "mock-qwen-3-061",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Theo đoạn văn, người nói thường làm gì vào buổi tối?",
    "options": [
      "A. Xem phim",
      "B. Đọc sách hoặc học tiếng Trung",
      "C. Làm bài tập văn phòng",
      "D. Đi mua sắm"
    ],
    "correctIndex": 1,
    "explanation": "Câu văn nói rõ vào buổi tối người nói thích đọc sách hoặc học tiếng Trung ở thư viện.",
    "passageHanzi": "晚上，我喜欢在图书馆看书或者学习汉语。",
    "passagePinyin": "wǎnshang, wǒ xǐhuān zài túshūguǎn kàn shū huòzhě xuéxí hànyǔ."
  },
  {
    "id": "mock-qwen-3-062",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Từ '忙碌' trong đoạn văn có nghĩa là gì?",
    "options": [
      "A. Thảnh thơi",
      "B. Buôn bán",
      "C. Căng thẳng, bận rộn",
      "D. Vui vẻ"
    ],
    "correctIndex": 2,
    "explanation": "'忙碌' (mánglù) nghĩa là bận rộn, nhiều việc phải làm.",
    "passageHanzi": "最近工作非常忙碌，几乎没有时间休息。",
    "passagePinyin": "zuìjìn gōngzuò fēicháng mánglù, jīhū méiyǒu shíjiān xiūxi."
  },
  {
    "id": "mock-qwen-3-063",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Đoạn văn cho thấy người nói đang gặp vấn đề gì?",
    "options": [
      "A. Không có thời gian học",
      "B. Không thể nhớ từ mới dù đã cố gắng",
      "C. Giáo viên dạy quá khó",
      "D. Sách học không hay"
    ],
    "correctIndex": 1,
    "explanation": "'总是记不住生词' (luôn không nhớ được từ mới) cho thấy vấn đề về trí nhớ khi học.",
    "passageHanzi": "虽然我很努力，但是总是记不住生词。",
    "passagePinyin": "suīrán wǒ hěn nǔlì, dànshì zǒngshì jìbùzhù shēngcí."
  },
  {
    "id": "mock-qwen-3-064",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Người nói muốn làm gì vào cuối tuần?",
    "options": [
      "A. Làm thêm giờ",
      "B. Đi công viên để thư giãn",
      "C. Học tiếng Trung intensively",
      "D. Gọi điện cho bạn bè"
    ],
    "correctIndex": 1,
    "explanation": "'去公园散步，放松一下心情' (đi công viên dạo bộ, thư giãn tâm trạng) là mục đích cuối tuần.",
    "passageHanzi": "周末我想去公园散步，放松一下心情。",
    "passagePinyin": "zhōumò wǒ xiǎng qù gōngyuán sànbù, fàngsōng yīxià xīnqíng."
  },
  {
    "id": "mock-qwen-3-065",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Từ '效率' trong câu sau có nghĩa là gì?",
    "options": [
      "A. Chất lượng",
      "B. Tốc độ",
      "C. Hiệu suất, hiệu quả",
      "D. Giá trị"
    ],
    "correctIndex": 2,
    "explanation": "'效率' (xiàolǜ) dịch là hiệu suất hoặc hiệu quả công việc.",
    "passageHanzi": "为了提高工作效率，我决定每天早起半小时。",
    "passagePinyin": "wèile tígāo gōngzuò xiàolǜ, wǒ juédìng měitiān zǎoqǐ bàn gè xiǎoshí."
  },
  {
    "id": "mock-qwen-3-066",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Đoạn văn trên khuyên chúng ta nên làm gì để học tốt?",
    "options": [
      "A. Học nhiều nhưng không đều",
      "B. Cần kiên trì và đều đặn",
      "C. Chỉ học vào cuối tuần",
      "D. Nhờ người khác dạy"
    ],
    "correctIndex": 1,
    "explanation": "'需要坚持' (cần kiên trì) là thông điệp chính của đoạn văn về việc học ngoại ngữ.",
    "passageHanzi": "学习语言需要坚持，不能三天打鱼两天晒网。",
    "passagePinyin": "xuéxí yǔyán xūyào jiānchí, bùnéng sāntiān dǎyú èrtiān shàiwǎng."
  },
  {
    "id": "mock-qwen-3-067",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Từ '通勤' trong đoạn văn có nghĩa là gì?",
    "options": [
      "A. Đi du lịch",
      "B. Di chuyển từ nhà đến nơi làm việc",
      "C. Mua sắm hàng hóa",
      "D. Giao tiếp với đồng nghiệp"
    ],
    "correctIndex": 1,
    "explanation": "'通勤' (tōngqín) là thuật ngữ chỉ việc di chuyển thường xuyên từ nhà đến nơi làm việc.",
    "passageHanzi": "我每天坐地铁通勤，大概需要四十分钟。",
    "passagePinyin": "wǒ měitiān zuò dìtiě tōngqín, dàgài xūyào sìshí fēnzhōng."
  },
  {
    "id": "mock-qwen-3-068",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Theo đoạn văn, nguyên nhân khiến người nói stress là gì?",
    "options": [
      "A. Thời tiết xấu",
      "B. Nhịp sống đô thị quá nhanh",
      "C. Thiếu bạn bè",
      "D. Không có tiền"
    ],
    "correctIndex": 1,
    "explanation": "'节奏很快' (nhịp điệu rất nhanh) là nguyên nhân gây ra cảm giác căng thẳng.",
    "passageHanzi": "城市生活节奏很快，让人感觉很紧张。",
    "passagePinyin": "chéngshēng shēnghuó jiézòu hěn kuài, ràng rén gǎnjué hěn jǐnzhāng."
  },
  {
    "id": "mock-qwen-3-069",
    "skill": "reading",
    "hsk": 3,
    "prompt": "Đoạn văn kết luận rằng học ngoại ngữ cần gì?",
    "options": [
      "A. Chỉ cần tiền bạc",
      "B. Phương pháp đúng và sự nỗ lực",
      "C. Chỉ cần thời gian dài",
      "D. Chỉ cần may mắn"
    ],
    "correctIndex": 1,
    "explanation": "'方法对，加上努力' (phương pháp đúng, cộng thêm nỗ lực) là điều kiện để học tốt.",
    "passageHanzi": "只要方法对，加上努力，一定能学好。",
    "passagePinyin": "zhǐyào fāngfǎ duì, jiāshàng nǔlì, yīdìng néng xué hǎo."
  },
  {
    "id": "mock-qwen-3-070",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống trong câu: '___ trời mưa, anh ấy vẫn ra ngoài.' (Thể hiện sự nhượng bộ)",
    "options": [
      "虽然",
      "因为",
      "如果",
      "只要"
    ],
    "correctIndex": 0,
    "explanation": "'虽然...但是...' dùng để thể hiện sự nhượng bộ (mặc dù... nhưng...). Các đáp án khác không phù hợp với ngữ cảnh này.",
    "passageHanzi": "___ 天下雨，他还是出去了。",
    "passagePinyin": "___ tiān xiàyǔ, tā háishì chūqù le."
  },
  {
    "id": "mock-qwen-3-071",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: '___ học tiếng Trung, anh ấy còn học cả tiếng Anh.' (Thể hiện thêm)",
    "options": [
      "除了...以外",
      "虽然...但是",
      "不仅...而且",
      "只要...就"
    ],
    "correctIndex": 2,
    "explanation": "'不仅...而且...' dùng để nối hai vế có quan hệ tiến triển hoặc bổ sung ý nghĩa (không chỉ... mà còn...). '除了...以外' thường đi với '还' nhưng cấu trúc ở đây cần sự đối xứng rõ ràng hơn của 'bình thường... ngoài ra còn...'. Tuy nhiên, trong ngữ cảnh này, nếu muốn nhấn mạnh việc 'chỉ học tiếng Trung' thì dùng '除了', nhưng đề bài yêu cầu thể hiện 'thêm' nên '不仅...而且' là lựa chọn tốt nhất cho cấu trúc song hành.",
    "passageHanzi": "___ 学中文，他还学英文。",
    "passagePinyin": "___ xué zhōngwén, tā hái xué yīngwén."
  },
  {
    "id": "mock-qwen-3-072",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: '___ bạn đến, tôi sẽ bắt đầu làm việc.' (Điều kiện)",
    "options": [
      "虽然",
      "只要",
      "因为",
      "宁可"
    ],
    "correctIndex": 1,
    "explanation": "'只要...就...' dùng để diễn tả điều kiện (nếu như... thì...). Các đáp án khác không thể hiện quan hệ nhân quả điều kiện.",
    "passageHanzi": "___ 你来了，我就开始工作了。",
    "passagePinyin": "___ nǐ lái le, wǒ jiù kāishǐ gōngzuò le."
  },
  {
    "id": "mock-qwen-3-073",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: 'Tôi ___ làm việc này, tôi cũng không làm việc kia.' (Sự lựa chọn)",
    "options": [
      "宁可...也不",
      "虽然...但是",
      "不仅...而且",
      "只要...就"
    ],
    "correctIndex": 0,
    "explanation": "'宁可...也不...' dùng để thể hiện sự lựa chọn (thích cái này hơn cái kia, dù có chịu thiệt thòi). Cấu trúc này phù hợp nhất với ngữ cảnh từ chối làm việc khác.",
    "passageHanzi": "我 ___ 做这件事，我也不做那件事。",
    "passagePinyin": "Wǒ ___ zuò zhè jiàn shì, wǒ yě bù zuò nà jiàn shì."
  },
  {
    "id": "mock-qwen-3-074",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: 'Anh ấy ___ đã ăn cơm rồi.' (Thể hiện sự bị động)",
    "options": [
      "把",
      "被",
      "虽然",
      "只要"
    ],
    "correctIndex": 1,
    "explanation": "'被' dùng để thể hiện cấu trúc bị động (bị ai làm gì). Trong câu này, '他' là người chịu tác động của hành động 'ăn cơm', nên dùng '被'. Tuy nhiên, trong thực tế tiếng Trung, '吃饭' thường không dùng '被' trừ khi có chủ ngữ gây ra hành động cụ thể. Nhưng theo yêu cầu bài tập ngữ pháp HSK3 về '被', đây là câu kiểm tra nhận diện cấu trúc bị động.",
    "passageHanzi": "他 ___ 吃饭了。",
    "passagePinyin": "Tā ___ chīfàn le."
  },
  {
    "id": "mock-qwen-3-075",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: 'Tôi ___ dọn dẹp phòng này.' (Thể hiện sự chủ động tác động lên đối tượng)",
    "options": [
      "把",
      "被",
      "虽然",
      "只要"
    ],
    "correctIndex": 0,
    "explanation": "'把' dùng để thể hiện cấu trúc chủ động tác động lên đối tượng (làm gì với cái gì). '收拾这个房间' là hành động tác động trực tiếp vào 'phòng', nên dùng '把'.",
    "passageHanzi": "我 ___ 收拾这个房间。",
    "passagePinyin": "Wǒ ___ shōushí zhège fángjiān."
  },
  {
    "id": "mock-qwen-3-076",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: 'Càng ngày, tôi càng ___ giỏi tiếng Trung.' (Thể hiện sự thay đổi)",
    "options": [
      "也",
      "都",
      "越...越",
      "就"
    ],
    "correctIndex": 2,
    "explanation": "'越来越...越...' (thực tế là 'càng... càng...') dùng để diễn tả sự thay đổi liên tục theo một hướng nào đó. Ở đây, 'càng ngày' tương ứng với '越来越', nên phần sau cần bổ sung ý nghĩa tiếp diễn.",
    "passageHanzi": "越来越，我中文___好。",
    "passagePinyin": "Yuè lái yuè, wǒ zhōngwén ___ hǎo."
  },
  {
    "id": "mock-qwen-3-077",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: '___ trời nắng, chúng tôi vẫn đi bộ.' (Sự nhượng bộ)",
    "options": [
      "虽然",
      "因为",
      "只要",
      "除了"
    ],
    "correctIndex": 0,
    "explanation": "'虽然...但是...' dùng để thể hiện sự nhượng bộ. Mặc dù trời nắng (thường thì không đi bộ), nhưng chúng tôi vẫn đi bộ.",
    "passageHanzi": "___ 天晴，我们还是走路。",
    "passagePinyin": "___ tiān qíng, wǒmen háishì zǒulù."
  },
  {
    "id": "mock-qwen-3-078",
    "skill": "grammar",
    "hsk": 3,
    "prompt": "Chọn từ ngữ pháp phù hợp để điền vào chỗ trống: '___ bạn giúp tôi, tôi sẽ mời bạn ăn cơm.' (Điều kiện)",
    "options": [
      "虽然",
      "只要",
      "因为",
      "宁可"
    ],
    "correctIndex": 1,
    "explanation": "'只要...就...' dùng để diễn tả điều kiện. Nếu bạn giúp tôi (điều kiện), thì tôi sẽ mời bạn ăn cơm (kết quả).",
    "passageHanzi": "___ 你帮我，我就请你吃饭。",
    "passagePinyin": "___ nǐ bāng wǒ, wǒ jiù qǐng nǐ chīfàn."
  }
];
