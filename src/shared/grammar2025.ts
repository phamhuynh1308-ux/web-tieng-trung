import type { GrammarPoint } from "./types";

/**
 * Chủ điểm ngữ pháp bổ sung theo đề cương HSK 2025 (cấp 1–4). TỰ SINH bởi gen_grammar.py:
 * nội dung do Claude biên soạn, pinyin sinh bằng từ điển đề cương + pypinyin rồi rà soát.
 */
export const HSK2025_GRAMMAR_POINTS: GrammarPoint[] = [
  {
    "id": "hsk1-ye-dou",
    "hsk": 1,
    "category": "Lượng từ & Phó từ",
    "title": "Phó từ 也 (yě — cũng) & 都 (dōu — đều)",
    "pattern": "Chủ ngữ + 也 / 都 + Động từ / Tính từ",
    "summary": "也 và 都 là phó từ nên luôn đứng SAU chủ ngữ và TRƯỚC động từ. Khi có cả hai thì 也 đứng trước 都: 我们也都是学生. 都 tổng kết những người/vật đã nhắc ở phía trước nó.",
    "vnTrap": {
      "wrong": "也我是学生。",
      "right": "我也是学生。",
      "reason": "Tiếng Việt nói “Tôi cũng là…” nên dễ đúng; nhưng người Việt hay đặt 都 lên đầu như “Đều chúng tôi…”. Trong tiếng Trung 也/都 không bao giờ đứng trước chủ ngữ."
    },
    "examples": [
      {
        "hanzi": "我也是老师。",
        "pinyin": "Wǒ yě shì lǎoshī.",
        "vi": "Tôi cũng là giáo viên.",
        "highlight": "也是"
      },
      {
        "hanzi": "我们都是中国人。",
        "pinyin": "Wǒmen dōu shì Zhōngguó rén.",
        "vi": "Chúng tôi đều là người Trung Quốc.",
        "highlight": "都是"
      },
      {
        "hanzi": "他们也都喜欢喝茶。",
        "pinyin": "Tāmen yě dōu xǐhuan hē chá.",
        "vi": "Họ cũng đều thích uống trà.",
        "highlight": "也都"
      },
      {
        "hanzi": "这些书都很好。",
        "pinyin": "Zhèxiē shū dōu hěn hǎo.",
        "vi": "Những cuốn sách này đều rất hay.",
        "highlight": "都很好"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-ye-dou-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chúng tôi đều thích ăn cơm.”",
        "tokens": [
          "米饭",
          "我们",
          "吃",
          "喜欢",
          "都"
        ],
        "correctOrder": [
          "我们",
          "都",
          "喜欢",
          "吃",
          "米饭"
        ],
        "answerPinyin": "Wǒmen dōu xǐhuan chī mǐfàn.",
        "answerVi": "Chúng tôi đều thích ăn cơm.",
        "explanation": "都 đứng sau chủ ngữ 我们, trước động từ 喜欢."
      },
      {
        "id": "hsk1-ye-dou-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他是学生，我___是学生。",
        "options": [
          "也",
          "都",
          "很",
          "不"
        ],
        "correctOption": "也",
        "answerPinyin": "Tā shì xuésheng, wǒ yě shì xuésheng.",
        "answerVi": "Anh ấy là học sinh, tôi cũng là học sinh.",
        "explanation": "“Cũng” = 也, đứng ngay trước động từ 是."
      }
    ]
  },
  {
    "id": "hsk1-ba-suggest",
    "hsk": 1,
    "category": "Trợ từ",
    "title": "Trợ từ 吧 (ba): rủ rê, đề nghị, đoán chừng",
    "pattern": "Câu kể + 吧？ / 吧。",
    "summary": "吧 đặt cuối câu làm giọng mềm hơn: rủ rê (我们走吧 — mình đi thôi), đề nghị (你坐吧 — anh ngồi đi) hoặc hỏi để xác nhận điều mình đoán (你是老师吧？ — chắc anh là thầy giáo nhỉ?). Khác 吗: 吗 hỏi thật sự, 吧 là đã đoán được phần nào.",
    "vnTrap": {
      "wrong": "我们去吃饭吗！",
      "right": "我们去吃饭吧！",
      "reason": "Rủ rê “mình đi ăn đi” phải dùng 吧. 吗 biến câu thành câu hỏi có/không “chúng ta đi ăn à?”."
    },
    "examples": [
      {
        "hanzi": "我们走吧。",
        "pinyin": "Wǒmen zǒu ba.",
        "vi": "Chúng ta đi thôi.",
        "highlight": "吧"
      },
      {
        "hanzi": "你坐吧。",
        "pinyin": "Nǐ zuò ba.",
        "vi": "Bạn ngồi đi.",
        "highlight": "吧"
      },
      {
        "hanzi": "你是王老师吧？",
        "pinyin": "Nǐ shì Wáng lǎoshī ba?",
        "vi": "Chắc anh là thầy Vương nhỉ?",
        "highlight": "吧"
      },
      {
        "hanzi": "今天很冷吧？",
        "pinyin": "Jīntiān hěn lěng ba?",
        "vi": "Hôm nay lạnh lắm phải không?",
        "highlight": "吧"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-ba-suggest-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chúng ta cùng đi nhé.”",
        "tokens": [
          "吧",
          "一起",
          "去",
          "我们"
        ],
        "correctOrder": [
          "我们",
          "一起",
          "去",
          "吧"
        ],
        "answerPinyin": "Wǒmen yìqǐ qù ba.",
        "answerVi": "Chúng ta cùng đi nhé.",
        "explanation": "吧 đứng cuối câu để rủ rê."
      },
      {
        "id": "hsk1-ba-suggest-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "太晚了，我们回家___。",
        "options": [
          "吧",
          "吗",
          "呢",
          "的"
        ],
        "correctOption": "吧",
        "answerPinyin": "Tài wǎn le, wǒmen huí jiā ba.",
        "answerVi": "Muộn quá rồi, chúng ta về nhà thôi.",
        "explanation": "Rủ về nhà, không phải hỏi → dùng 吧."
      }
    ]
  },
  {
    "id": "hsk1-ji-duoshao",
    "hsk": 1,
    "category": "Lượng từ & Phó từ",
    "title": "Hỏi số lượng: 几 (jǐ) và 多少 (duōshao)",
    "pattern": "几 + Lượng từ + Danh từ? · 多少 (+ Lượng từ) + Danh từ?",
    "summary": "几 dùng khi đoán con số nhỏ (thường dưới 10) và BẮT BUỘC có lượng từ: 几个人. 多少 dùng cho số bất kỳ, nhất là số lớn, giá tiền, số điện thoại; lượng từ có thể bỏ: 多少人, 多少钱.",
    "vnTrap": {
      "wrong": "你有几哥哥？",
      "right": "你有几个哥哥？",
      "reason": "Sau 几 không được bỏ lượng từ. Tiếng Việt nói “mấy anh trai” nên hay quên 个."
    },
    "examples": [
      {
        "hanzi": "你家有几口人？",
        "pinyin": "Nǐ jiā yǒu jǐ kǒu rén?",
        "vi": "Nhà bạn có mấy người?",
        "highlight": "几口"
      },
      {
        "hanzi": "这个多少钱？",
        "pinyin": "Zhège duōshao qián?",
        "vi": "Cái này bao nhiêu tiền?",
        "highlight": "多少钱"
      },
      {
        "hanzi": "你们学校有多少学生？",
        "pinyin": "Nǐmen xuéxiào yǒu duōshao xuésheng?",
        "vi": "Trường các bạn có bao nhiêu học sinh?",
        "highlight": "多少"
      },
      {
        "hanzi": "现在几点？",
        "pinyin": "Xiànzài jǐ diǎn?",
        "vi": "Bây giờ mấy giờ?",
        "highlight": "几点"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-ji-duoshao-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Bạn có mấy người bạn?”",
        "tokens": [
          "你",
          "有",
          "朋友",
          "几",
          "个"
        ],
        "correctOrder": [
          "你",
          "有",
          "几",
          "个",
          "朋友"
        ],
        "answerPinyin": "Nǐ yǒu jǐ gè péngyou?",
        "answerVi": "Bạn có mấy người bạn?",
        "explanation": "几 + lượng từ 个 + danh từ."
      },
      {
        "id": "hsk1-ji-duoshao-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这本书___钱？",
        "options": [
          "多少",
          "几",
          "什么",
          "哪"
        ],
        "correctOption": "多少",
        "answerPinyin": "Zhè běn shū duōshao qián?",
        "answerVi": "Cuốn sách này bao nhiêu tiền?",
        "explanation": "Hỏi giá tiền dùng 多少钱."
      }
    ]
  },
  {
    "id": "hsk1-liang-er",
    "hsk": 1,
    "category": "Lượng từ & Phó từ",
    "title": "Hai: 二 (èr) hay 两 (liǎng)?",
    "pattern": "两 + Lượng từ + Danh từ · 二 khi đếm số, số thứ tự",
    "summary": "Khi đếm số lượng có lượng từ, “hai” là 两: 两个人, 两本书, 两点 (2 giờ). Khi đọc con số, số thứ tự, số điện thoại, ngày tháng dùng 二: 二月, 第二, 十二.",
    "vnTrap": {
      "wrong": "我有二个弟弟。",
      "right": "我有两个弟弟。",
      "reason": "Trước lượng từ phải dùng 两. 二 chỉ dùng khi đọc số (一、二、三), số thứ tự hoặc trong số có nhiều chữ số (十二)."
    },
    "examples": [
      {
        "hanzi": "我买了两本书。",
        "pinyin": "Wǒ mǎi le liǎng běn shū.",
        "vi": "Tôi đã mua hai cuốn sách.",
        "highlight": "两本"
      },
      {
        "hanzi": "现在两点。",
        "pinyin": "Xiànzài liǎng diǎn.",
        "vi": "Bây giờ là hai giờ.",
        "highlight": "两点"
      },
      {
        "hanzi": "今天是二月十二号。",
        "pinyin": "Jīntiān shì èr yuè shí'èr hào.",
        "vi": "Hôm nay là ngày 12 tháng 2.",
        "highlight": "二月十二"
      },
      {
        "hanzi": "他是第二个来的。",
        "pinyin": "Tā shì dì-èr gè lái de.",
        "vi": "Anh ấy là người thứ hai đến.",
        "highlight": "第二"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-liang-er-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi muốn hai cốc trà.”",
        "tokens": [
          "我",
          "茶",
          "杯",
          "要",
          "两"
        ],
        "correctOrder": [
          "我",
          "要",
          "两",
          "杯",
          "茶"
        ],
        "answerPinyin": "Wǒ yào liǎng bēi chá.",
        "answerVi": "Tôi muốn hai cốc trà.",
        "explanation": "两 + lượng từ 杯 + 茶."
      },
      {
        "id": "hsk1-liang-er-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我家有___只猫。",
        "options": [
          "两",
          "二",
          "第二",
          "双"
        ],
        "correctOption": "两",
        "answerPinyin": "Wǒ jiā yǒu liǎng zhī māo.",
        "answerVi": "Nhà tôi có hai con mèo.",
        "explanation": "Đếm số lượng với lượng từ 只 → 两."
      }
    ]
  },
  {
    "id": "hsk1-zenme",
    "hsk": 1,
    "category": "Cấu trúc cơ bản",
    "title": "怎么 (zěnme — thế nào, sao) & 怎么样 (zěnmeyàng — ra sao)",
    "pattern": "怎么 + Động từ? · Chủ đề + 怎么样？",
    "summary": "怎么 + động từ hỏi cách làm: 怎么去？ (đi bằng cách nào?). 怎么 còn hỏi nguyên nhân với giọng ngạc nhiên: 你怎么不来？ (sao bạn không đến?). 怎么样 đứng cuối câu hỏi ý kiến, tình hình: 这个菜怎么样？",
    "vnTrap": {
      "wrong": "这个饭店怎么？",
      "right": "这个饭店怎么样？",
      "reason": "Hỏi “quán này thế nào?” phải dùng 怎么样 ở cuối câu. 怎么 một mình phải đi kèm động từ."
    },
    "examples": [
      {
        "hanzi": "去火车站怎么走？",
        "pinyin": "Qù huǒchē zhàn zěnme zǒu?",
        "vi": "Đến ga tàu đi thế nào?",
        "highlight": "怎么走"
      },
      {
        "hanzi": "这个字怎么读？",
        "pinyin": "Zhège zì zěnme dú?",
        "vi": "Chữ này đọc thế nào?",
        "highlight": "怎么读"
      },
      {
        "hanzi": "你怎么不吃饭？",
        "pinyin": "Nǐ zěnme bù chī fàn?",
        "vi": "Sao bạn không ăn cơm?",
        "highlight": "怎么"
      },
      {
        "hanzi": "明天天气怎么样？",
        "pinyin": "Míngtiān tiānqì zěnmeyàng?",
        "vi": "Ngày mai thời tiết thế nào?",
        "highlight": "怎么样"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-zenme-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chữ Hán này viết thế nào?”",
        "tokens": [
          "汉字",
          "怎么",
          "这个",
          "写"
        ],
        "correctOrder": [
          "这个",
          "汉字",
          "怎么",
          "写"
        ],
        "answerPinyin": "Zhège Hànzì zěnme xiě?",
        "answerVi": "Chữ Hán này viết thế nào?",
        "explanation": "怎么 đứng ngay trước động từ 写."
      },
      {
        "id": "hsk1-zenme-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我们明天去看电影，___？",
        "options": [
          "怎么样",
          "怎么",
          "什么",
          "哪儿"
        ],
        "correctOption": "怎么样",
        "answerPinyin": "Wǒmen míngtiān qù kàn diànyǐng, zěnmeyàng?",
        "answerVi": "Mai chúng ta đi xem phim, thấy sao?",
        "explanation": "Hỏi ý kiến cuối câu dùng 怎么样."
      }
    ]
  },
  {
    "id": "hsk1-yixia-redup",
    "hsk": 1,
    "category": "Cấu trúc cơ bản",
    "title": "Làm thử một chút: Động từ lặp (看看) & V + 一下",
    "pattern": "V + V · V + 一下 (+ Tân ngữ)",
    "summary": "Lặp động từ một âm tiết (看看, 试试, 听听) hoặc thêm 一下 sau động từ làm hành động nhẹ nhàng, ngắn, lịch sự hơn: 你看一下. Động từ hai âm tiết lặp theo kiểu ABAB: 休息休息.",
    "vnTrap": {
      "wrong": "请你等等一下。",
      "right": "请你等一下。 / 请你等等。",
      "reason": "Không dùng cùng lúc lặp động từ và 一下; chọn một trong hai cách."
    },
    "examples": [
      {
        "hanzi": "你看看这本书。",
        "pinyin": "Nǐ kànkan zhè běn shū.",
        "vi": "Bạn xem thử cuốn sách này đi.",
        "highlight": "看看"
      },
      {
        "hanzi": "请等一下。",
        "pinyin": "Qǐng děng yíxià.",
        "vi": "Xin đợi một chút.",
        "highlight": "等一下"
      },
      {
        "hanzi": "我们休息休息吧。",
        "pinyin": "Wǒmen xiūxi xiūxi ba.",
        "vi": "Chúng ta nghỉ ngơi một chút đi.",
        "highlight": "休息休息"
      },
      {
        "hanzi": "我试一下这件衣服。",
        "pinyin": "Wǒ shì yíxià zhè jiàn yīfu.",
        "vi": "Tôi mặc thử bộ quần áo này một chút.",
        "highlight": "试一下"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-yixia-redup-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Bạn qua đây một chút được không?”",
        "tokens": [
          "好吗",
          "来",
          "你",
          "一下"
        ],
        "correctOrder": [
          "你",
          "来",
          "一下",
          "好吗"
        ],
        "answerPinyin": "Nǐ lái yíxià hǎo ma?",
        "answerVi": "Bạn qua đây một chút được không?",
        "explanation": "一下 đứng ngay sau động từ 来."
      },
      {
        "id": "hsk1-yixia-redup-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这个菜很好吃，你尝___。",
        "options": [
          "一下",
          "一点",
          "一个",
          "一些"
        ],
        "correctOption": "一下",
        "answerPinyin": "Zhège cài hěn hǎochī, nǐ cháng yíxià.",
        "answerVi": "Món này ngon lắm, bạn nếm thử đi.",
        "explanation": "Làm thử hành động ngắn: V + 一下."
      }
    ]
  },
  {
    "id": "hsk1-ne-omit",
    "hsk": 1,
    "category": "Trợ từ",
    "title": "Hỏi lại ngắn gọn với 呢 (ne): “Còn… thì sao?”",
    "pattern": "Danh từ / Đại từ + 呢？",
    "summary": "Sau khi nói về mình, chỉ cần “Danh từ + 呢？” để hỏi lại người khác cùng câu đó: 我很好，你呢？ 呢 còn hỏi vị trí: 我的手机呢？ (Điện thoại của tôi đâu rồi?).",
    "vnTrap": {
      "wrong": "我是越南人，你吗？",
      "right": "我是越南人，你呢？",
      "reason": "Câu hỏi rút gọn “còn bạn?” dùng 呢. 吗 phải đi với cả câu: 你是越南人吗？"
    },
    "examples": [
      {
        "hanzi": "我很好，你呢？",
        "pinyin": "Wǒ hěn hǎo, nǐ ne?",
        "vi": "Tôi khỏe, còn bạn?",
        "highlight": "你呢"
      },
      {
        "hanzi": "我喝茶，你呢？",
        "pinyin": "Wǒ hē chá, nǐ ne?",
        "vi": "Tôi uống trà, còn bạn?",
        "highlight": "你呢"
      },
      {
        "hanzi": "我的书呢？",
        "pinyin": "Wǒ de shū ne?",
        "vi": "Sách của tôi đâu rồi?",
        "highlight": "呢"
      },
      {
        "hanzi": "妈妈呢？",
        "pinyin": "Māma ne?",
        "vi": "Mẹ đâu rồi?",
        "highlight": "呢"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-ne-omit-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi tên David, còn bạn?”",
        "tokens": [
          "叫",
          "我",
          "你",
          "大卫",
          "呢"
        ],
        "correctOrder": [
          "我",
          "叫",
          "大卫",
          "你",
          "呢"
        ],
        "answerPinyin": "Wǒ jiào Dàwèi nǐ ne?",
        "answerVi": "Tôi tên David, còn bạn?",
        "explanation": "Đại từ 你 + 呢 ở cuối."
      },
      {
        "id": "hsk1-ne-omit-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我是学生，他___？",
        "options": [
          "呢",
          "吗",
          "吧",
          "了"
        ],
        "correctOption": "呢",
        "answerPinyin": "Wǒ shì xuésheng, tā ne?",
        "answerVi": "Tôi là học sinh, còn anh ấy?",
        "explanation": "Hỏi rút gọn “còn anh ấy?” → 呢."
      }
    ]
  },
  {
    "id": "hsk1-zui",
    "hsk": 1,
    "category": "Lượng từ & Phó từ",
    "title": "Nhất: 最 (zuì) + Tính từ / Động từ tâm lý",
    "pattern": "Chủ ngữ + 最 + Tính từ / 喜欢…",
    "summary": "最 đứng TRƯỚC tính từ hoặc động từ chỉ tâm lý để nói mức cao nhất: 最好, 最大, 最喜欢. Ngược với tiếng Việt (“tốt nhất”), 最 đứng trước.",
    "vnTrap": {
      "wrong": "这个好最。",
      "right": "这个最好。",
      "reason": "Tiếng Việt nói “ngon nhất”, “thích nhất” nên dễ đặt 最 ra sau. Tiếng Trung luôn là 最 + tính từ."
    },
    "examples": [
      {
        "hanzi": "我最喜欢吃水果。",
        "pinyin": "Wǒ zuì xǐhuan chī shuǐguǒ.",
        "vi": "Tôi thích ăn trái cây nhất.",
        "highlight": "最喜欢"
      },
      {
        "hanzi": "他是我们班最高的。",
        "pinyin": "Tā shì wǒmen bān zuì gāo de.",
        "vi": "Cậu ấy cao nhất lớp chúng tôi.",
        "highlight": "最高"
      },
      {
        "hanzi": "哪个最便宜？",
        "pinyin": "Nǎge zuì piányi?",
        "vi": "Cái nào rẻ nhất?",
        "highlight": "最便宜"
      },
      {
        "hanzi": "今天最冷。",
        "pinyin": "Jīntiān zuì lěng.",
        "vi": "Hôm nay lạnh nhất.",
        "highlight": "最冷"
      }
    ],
    "exercises": [
      {
        "id": "hsk1-zui-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Đây là cách tốt nhất.”",
        "tokens": [
          "好",
          "的",
          "最",
          "办法",
          "这",
          "是"
        ],
        "correctOrder": [
          "这",
          "是",
          "最",
          "好",
          "的",
          "办法"
        ],
        "answerPinyin": "Zhè shì zuìhǎo de bànfǎ.",
        "answerVi": "Đây là cách tốt nhất.",
        "explanation": "最 đứng trước tính từ 好."
      },
      {
        "id": "hsk1-zui-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "在我们家，我___小。",
        "options": [
          "最",
          "很",
          "太",
          "都"
        ],
        "correctOption": "最",
        "answerPinyin": "Zài wǒmen jiā, wǒ zuì xiǎo.",
        "answerVi": "Ở nhà tôi, tôi nhỏ nhất.",
        "explanation": "So với tất cả → 最 + tính từ."
      }
    ]
  },
  {
    "id": "hsk2-haishi-huozhe",
    "hsk": 2,
    "category": "Câu phức & Liên từ",
    "title": "Hay là: 还是 (háishi) trong câu hỏi, 或者 (huòzhě) trong câu kể",
    "pattern": "A 还是 B？ · A 或者 B 都可以。",
    "summary": "Cả hai đều nghĩa “hoặc / hay”. 还是 dùng trong CÂU HỎI lựa chọn: 你喝茶还是喝咖啡？ 或者 dùng trong CÂU KỂ: 喝茶或者喝咖啡都可以.",
    "vnTrap": {
      "wrong": "你去或者不去？",
      "right": "你去还是不去？",
      "reason": "Câu hỏi lựa chọn phải dùng 还是. 或者 không tạo câu hỏi."
    },
    "examples": [
      {
        "hanzi": "你喝茶还是喝咖啡？",
        "pinyin": "Nǐ hē chá háishi hē kāfēi?",
        "vi": "Bạn uống trà hay cà phê?",
        "highlight": "还是"
      },
      {
        "hanzi": "我们今天去还是明天去？",
        "pinyin": "Wǒmen jīntiān qù háishi míngtiān qù?",
        "vi": "Chúng ta đi hôm nay hay ngày mai?",
        "highlight": "还是"
      },
      {
        "hanzi": "周末我看书或者看电影。",
        "pinyin": "Zhōumò wǒ kàn shū huòzhě kàn diànyǐng.",
        "vi": "Cuối tuần tôi đọc sách hoặc xem phim.",
        "highlight": "或者"
      },
      {
        "hanzi": "你可以坐公共汽车或者打车。",
        "pinyin": "Nǐ kěyǐ zuò gōnggòng qìchē huòzhě dǎchē.",
        "vi": "Bạn có thể đi xe buýt hoặc gọi taxi.",
        "highlight": "或者"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-haishi-huozhe-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Bạn là giáo viên hay học sinh?”",
        "tokens": [
          "学生",
          "还是",
          "是",
          "老师",
          "你"
        ],
        "correctOrder": [
          "你",
          "是",
          "老师",
          "还是",
          "学生"
        ],
        "answerPinyin": "Nǐ shì lǎoshī háishi xuésheng?",
        "answerVi": "Bạn là giáo viên hay học sinh?",
        "explanation": "Câu hỏi lựa chọn: A 还是 B."
      },
      {
        "id": "hsk2-haishi-huozhe-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "周末我想去爬山___去游泳。",
        "options": [
          "或者",
          "还是",
          "和",
          "跟"
        ],
        "correctOption": "或者",
        "answerPinyin": "Zhōumò wǒ xiǎng qù pá shān huòzhě qù yóuyǒng.",
        "answerVi": "Cuối tuần tôi muốn đi leo núi hoặc đi bơi.",
        "explanation": "Câu kể (không phải câu hỏi) → 或者."
      }
    ]
  },
  {
    "id": "hsk2-yidianr-youdianr",
    "hsk": 2,
    "category": "Lượng từ & Phó từ",
    "title": "一点儿 (yìdiǎnr) và 有点儿 (yǒudiǎnr): một chút",
    "pattern": "有点儿 + Tính từ (không vừa ý) · Tính từ / Động từ + 一点儿",
    "summary": "有点儿 đứng TRƯỚC tính từ, thường mang ý không hài lòng: 有点儿贵 (hơi đắt). 一点儿 đứng SAU tính từ để so sánh, đề nghị: 便宜一点儿 (rẻ hơn chút), hoặc sau động từ chỉ số lượng ít: 吃一点儿.",
    "vnTrap": {
      "wrong": "这件衣服一点儿贵。",
      "right": "这件衣服有点儿贵。",
      "reason": "Nói “hơi đắt” (than phiền) dùng 有点儿 + tính từ. 一点儿 phải đứng sau tính từ: 贵一点儿."
    },
    "examples": [
      {
        "hanzi": "今天有点儿冷。",
        "pinyin": "Jīntiān yǒudiǎnr lěng.",
        "vi": "Hôm nay hơi lạnh.",
        "highlight": "有点儿"
      },
      {
        "hanzi": "能便宜一点儿吗？",
        "pinyin": "Néng piányi yìdiǎnr ma?",
        "vi": "Có thể rẻ hơn chút không?",
        "highlight": "便宜一点儿"
      },
      {
        "hanzi": "我有点儿累。",
        "pinyin": "Wǒ yǒudiǎnr lèi.",
        "vi": "Tôi hơi mệt.",
        "highlight": "有点儿累"
      },
      {
        "hanzi": "你多吃一点儿。",
        "pinyin": "Nǐ duō chī yìdiǎnr.",
        "vi": "Bạn ăn thêm chút nữa đi.",
        "highlight": "一点儿"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-yidianr-youdianr-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Xin nói chậm hơn một chút.”",
        "tokens": [
          "慢",
          "请",
          "一点儿",
          "说"
        ],
        "correctOrder": [
          "请",
          "说",
          "慢",
          "一点儿"
        ],
        "answerPinyin": "Qǐng shuō màn yìdiǎnr.",
        "answerVi": "Xin nói chậm hơn một chút.",
        "explanation": "一点儿 đứng sau tính từ 慢."
      },
      {
        "id": "hsk2-yidianr-youdianr-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这个房间___小，我们换一个吧。",
        "options": [
          "有点儿",
          "一点儿",
          "很多",
          "最"
        ],
        "correctOption": "有点儿",
        "answerPinyin": "Zhège fángjiān yǒudiǎnr xiǎo, wǒmen huàn yí gè ba.",
        "answerVi": "Phòng này hơi nhỏ, chúng ta đổi phòng khác đi.",
        "explanation": "Than phiền “hơi nhỏ” → 有点儿 + tính từ."
      }
    ]
  },
  {
    "id": "hsk2-yijing-le",
    "hsk": 2,
    "category": "Lượng từ & Phó từ",
    "title": "Đã… rồi: 已经 (yǐjīng) + Động từ / Tính từ + 了",
    "pattern": "Chủ ngữ + 已经 + V (+ O) + 了",
    "summary": "已经 nhấn mạnh việc đã xảy ra hoặc đã đạt tới mức nào đó, cuối câu thường có 了: 我已经吃饭了. Với thời gian, số lượng: 已经十点了 (đã mười giờ rồi).",
    "vnTrap": {
      "wrong": "我已经吃饭。",
      "right": "我已经吃饭了。",
      "reason": "Có 已经 thì cuối câu gần như luôn cần 了 để hoàn chỉnh."
    },
    "examples": [
      {
        "hanzi": "他已经回家了。",
        "pinyin": "Tā yǐjīng huí jiā le.",
        "vi": "Anh ấy đã về nhà rồi.",
        "highlight": "已经…了"
      },
      {
        "hanzi": "已经十二点了，睡觉吧。",
        "pinyin": "Yǐjīng shí'èr diǎn le, shuìjiào ba.",
        "vi": "Đã 12 giờ rồi, đi ngủ thôi.",
        "highlight": "已经…了"
      },
      {
        "hanzi": "我已经学了两年汉语了。",
        "pinyin": "Wǒ yǐjīng xué le liǎng nián Hànyǔ le.",
        "vi": "Tôi đã học tiếng Trung hai năm rồi.",
        "highlight": "已经"
      },
      {
        "hanzi": "天已经黑了。",
        "pinyin": "Tiān yǐjīng hēi le.",
        "vi": "Trời đã tối rồi.",
        "highlight": "已经黑了"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-yijing-le-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Phim đã bắt đầu rồi.”",
        "tokens": [
          "已经",
          "了",
          "开始",
          "电影"
        ],
        "correctOrder": [
          "电影",
          "已经",
          "开始",
          "了"
        ],
        "answerPinyin": "Diànyǐng yǐjīng kāishǐ le.",
        "answerVi": "Phim đã bắt đầu rồi.",
        "explanation": "已经 + động từ + 了."
      },
      {
        "id": "hsk2-yijing-le-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我___做完作业了。",
        "options": [
          "已经",
          "正在",
          "快要",
          "还"
        ],
        "correctOption": "已经",
        "answerPinyin": "Wǒ yǐjīng zuò wán zuòyè le.",
        "answerVi": "Tôi đã làm xong bài tập rồi.",
        "explanation": "Đã hoàn thành → 已经…了."
      }
    ]
  },
  {
    "id": "hsk2-hai-still",
    "hsk": 2,
    "category": "Lượng từ & Phó từ",
    "title": "Vẫn còn: 还 (hái) — vẫn, còn, thêm",
    "pattern": "还 + Động từ / 还没(有) + V + 呢",
    "summary": "还 nghĩa “vẫn, vẫn còn”: 他还在睡觉. Phủ định “vẫn chưa” là 还没(有)…呢. 还 còn nghĩa “thêm, nữa”: 你还要什么？ (Bạn còn muốn gì nữa?).",
    "vnTrap": {
      "wrong": "我没有吃饭还。",
      "right": "我还没吃饭呢。",
      "reason": "Tiếng Việt nói “chưa ăn vẫn” không có, nhưng hay đặt 还 cuối như “nữa”. 还 luôn đứng trước động từ/没."
    },
    "examples": [
      {
        "hanzi": "他还在上班。",
        "pinyin": "Tā hái zài shàngbān.",
        "vi": "Anh ấy vẫn đang làm việc.",
        "highlight": "还在"
      },
      {
        "hanzi": "我还没吃早饭呢。",
        "pinyin": "Wǒ hái méi chī zǎofàn ne.",
        "vi": "Tôi vẫn chưa ăn sáng.",
        "highlight": "还没…呢"
      },
      {
        "hanzi": "你还要别的吗？",
        "pinyin": "Nǐ hái yào biéde ma?",
        "vi": "Bạn còn muốn gì khác không?",
        "highlight": "还要"
      },
      {
        "hanzi": "现在还早。",
        "pinyin": "Xiànzài hái zǎo.",
        "vi": "Bây giờ vẫn còn sớm.",
        "highlight": "还早"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-hai-still-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh ấy vẫn chưa dậy.”",
        "tokens": [
          "起床",
          "他",
          "呢",
          "没",
          "还"
        ],
        "correctOrder": [
          "他",
          "还",
          "没",
          "起床",
          "呢"
        ],
        "answerPinyin": "Tā hái méi qǐchuáng ne.",
        "answerVi": "Anh ấy vẫn chưa dậy.",
        "explanation": "还没 + động từ + 呢."
      },
      {
        "id": "hsk2-hai-still-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "十点了，弟弟___在睡觉。",
        "options": [
          "还",
          "已经",
          "就",
          "才"
        ],
        "correctOption": "还",
        "answerPinyin": "Shí diǎn le, dìdi hái zài shuìjiào.",
        "answerVi": "Mười giờ rồi, em trai vẫn đang ngủ.",
        "explanation": "“Vẫn” → 还."
      }
    ]
  },
  {
    "id": "hsk2-yao-yinggai",
    "hsk": 2,
    "category": "Cấu trúc cơ bản",
    "title": "Cần, phải, nên: 要 (yào) · 得 (děi) · 应该 (yīnggāi)",
    "pattern": "Chủ ngữ + 要 / 得 / 应该 + Động từ",
    "summary": "要 = cần, phải, sẽ (dự định): 我要去银行. 得 (đọc děi, khẩu ngữ) = buộc phải: 我得走了. 应该 = nên (lời khuyên, lẽ phải): 你应该多休息. Phủ định của 要/得 (phải) là 不用 (không cần), không phải 不要.",
    "vnTrap": {
      "wrong": "明天不要上课，我们去玩儿吧。",
      "right": "明天不用上课，我们去玩儿吧。",
      "reason": "不要 là “đừng”. Muốn nói “không cần, không phải” thì dùng 不用."
    },
    "examples": [
      {
        "hanzi": "我明天要去北京。",
        "pinyin": "Wǒ míngtiān yào qù Běijīng.",
        "vi": "Ngày mai tôi sẽ đi Bắc Kinh.",
        "highlight": "要"
      },
      {
        "hanzi": "太晚了，我得走了。",
        "pinyin": "Tài wǎn le, wǒ děi zǒu le.",
        "vi": "Muộn quá, tôi phải đi rồi.",
        "highlight": "得"
      },
      {
        "hanzi": "你应该早点儿睡觉。",
        "pinyin": "Nǐ yīnggāi zǎo diǎnr shuìjiào.",
        "vi": "Bạn nên đi ngủ sớm một chút.",
        "highlight": "应该"
      },
      {
        "hanzi": "周末不用上班。",
        "pinyin": "Zhōumò búyòng shàngbān.",
        "vi": "Cuối tuần không cần đi làm.",
        "highlight": "不用"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-yao-yinggai-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Bạn nên uống nhiều nước.”",
        "tokens": [
          "你",
          "应该",
          "水",
          "喝",
          "多"
        ],
        "correctOrder": [
          "你",
          "应该",
          "多",
          "喝",
          "水"
        ],
        "answerPinyin": "Nǐ yīnggāi duō hē shuǐ.",
        "answerVi": "Bạn nên uống nhiều nước.",
        "explanation": "应该 đứng trước cụm động từ."
      },
      {
        "id": "hsk2-yao-yinggai-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "东西我都买了，你___买了。",
        "options": [
          "不用",
          "不要",
          "不会",
          "没"
        ],
        "correctOption": "不用",
        "answerPinyin": "Dōngxi wǒ dōu mǎi le, nǐ búyòng mǎi le.",
        "answerVi": "Đồ tôi mua hết rồi, bạn không cần mua nữa.",
        "explanation": "“Không cần” → 不用."
      }
    ]
  },
  {
    "id": "hsk2-xian-zai",
    "hsk": 2,
    "category": "Câu phức & Liên từ",
    "title": "Trước… rồi…: 先 (xiān) … 再 (zài) / 然后 (ránhòu) …",
    "pattern": "先 + V1, 再 / 然后 + V2",
    "summary": "Nói thứ tự hai việc: 先 (trước) đứng trước việc thứ nhất, 再 hoặc 然后 (sau đó) đứng trước việc thứ hai. 再 là phó từ nên đứng sau chủ ngữ; 然后 là liên từ có thể đứng đầu vế.",
    "vnTrap": {
      "wrong": "我先吃饭，以后看电视。",
      "right": "我先吃饭，然后看电视。 / 我先吃饭，再看电视。",
      "reason": "以后 là “sau này”, không dùng nối hai việc liền nhau. Dùng 再 hoặc 然后."
    },
    "examples": [
      {
        "hanzi": "我们先吃饭，再去看电影。",
        "pinyin": "Wǒmen xiān chī fàn, zài qù kàn diànyǐng.",
        "vi": "Chúng ta ăn cơm trước rồi đi xem phim.",
        "highlight": "先…再"
      },
      {
        "hanzi": "你先休息一下，然后再做。",
        "pinyin": "Nǐ xiān xiūxi yíxià, ránhòu zài zuò.",
        "vi": "Bạn nghỉ một chút trước, rồi làm tiếp.",
        "highlight": "先…然后"
      },
      {
        "hanzi": "先洗手，再吃饭。",
        "pinyin": "Xiān xǐ shǒu, zài chī fàn.",
        "vi": "Rửa tay trước rồi mới ăn.",
        "highlight": "先…再"
      },
      {
        "hanzi": "我先去银行，然后去商店。",
        "pinyin": "Wǒ xiān qù yínháng, ránhòu qù shāngdiàn.",
        "vi": "Tôi đi ngân hàng trước, sau đó đi cửa hàng.",
        "highlight": "先…然后"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-xian-zai-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chúng ta đi tàu điện ngầm trước rồi gọi taxi.”",
        "tokens": [
          "再",
          "先",
          "地铁",
          "打车",
          "我们",
          "坐"
        ],
        "correctOrder": [
          "我们",
          "先",
          "坐",
          "地铁",
          "再",
          "打车"
        ],
        "answerPinyin": "Wǒmen xiān zuò dìtiě zài dǎchē.",
        "answerVi": "Chúng ta đi tàu điện ngầm trước rồi gọi taxi.",
        "explanation": "先 + V1, 再 + V2."
      },
      {
        "id": "hsk2-xian-zai-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "你先想一想，___回答。",
        "options": [
          "再",
          "又",
          "还",
          "也"
        ],
        "correctOption": "再",
        "answerPinyin": "Nǐ xiān xiǎng yi xiǎng, zài huídá.",
        "answerVi": "Bạn nghĩ trước một chút rồi hãy trả lời.",
        "explanation": "Việc thứ hai trong chuỗi 先…再…"
      }
    ]
  },
  {
    "id": "hsk2-meiyi-dou",
    "hsk": 2,
    "category": "Lượng từ & Phó từ",
    "title": "Mỗi… đều…: 每 (měi) + Lượng từ + Danh từ + 都",
    "pattern": "每 + (Số) + Lượng từ + Danh từ + 都 + Động từ",
    "summary": "每 (mỗi) đứng trước lượng từ, phía sau thường có 都 để nhấn “không trừ ai, cái gì”: 每个人都来了. Với thời gian: 每天, 每年 (không cần lượng từ).",
    "vnTrap": {
      "wrong": "每天我跑步。",
      "right": "我每天都跑步。",
      "reason": "Câu có 每 thường cần 都 trước động từ; không có 都 câu nghe thiếu."
    },
    "examples": [
      {
        "hanzi": "我每天都喝牛奶。",
        "pinyin": "Wǒ měi tiān dōu hē niúnǎi.",
        "vi": "Ngày nào tôi cũng uống sữa.",
        "highlight": "每天都"
      },
      {
        "hanzi": "每个学生都有一本书。",
        "pinyin": "Měi gè xuésheng dōu yǒu yì běn shū.",
        "vi": "Mỗi học sinh đều có một cuốn sách.",
        "highlight": "每个…都"
      },
      {
        "hanzi": "他每个星期都去游泳。",
        "pinyin": "Tā měi gè xīngqī dōu qù yóuyǒng.",
        "vi": "Tuần nào anh ấy cũng đi bơi.",
        "highlight": "每个星期都"
      },
      {
        "hanzi": "每次见面他都很高兴。",
        "pinyin": "Měi cì jiànmiàn tā dōu hěn gāoxìng.",
        "vi": "Mỗi lần gặp anh ấy đều rất vui.",
        "highlight": "每次…都"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-meiyi-dou-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Ai cũng rất thích anh ấy.”",
        "tokens": [
          "人",
          "很",
          "他",
          "喜欢",
          "每个",
          "都"
        ],
        "correctOrder": [
          "每个",
          "人",
          "都",
          "很",
          "喜欢",
          "他"
        ],
        "answerPinyin": "Měi gè rén dōu hěn xǐhuan tā.",
        "answerVi": "Ai cũng rất thích anh ấy.",
        "explanation": "每 + lượng từ + danh từ + 都."
      },
      {
        "id": "hsk2-meiyi-dou-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我每天___七点起床。",
        "options": [
          "都",
          "也",
          "还",
          "最"
        ],
        "correctOption": "都",
        "answerPinyin": "Wǒ měi tiān dōu qī diǎn qǐchuáng.",
        "answerVi": "Ngày nào tôi cũng dậy lúc 7 giờ.",
        "explanation": "每天 … 都 + động từ."
      }
    ]
  },
  {
    "id": "hsk2-yinwei-suoyi",
    "hsk": 2,
    "category": "Câu phức & Liên từ",
    "title": "Vì… nên…: 因为 (yīnwèi) … 所以 (suǒyǐ) … & 但是 (dànshì)",
    "pattern": "因为 + Nguyên nhân, 所以 + Kết quả · A, 但是 B",
    "summary": "Theo đề cương 2025, cặp nguyên nhân – kết quả 因为…所以… và liên từ 但是 (nhưng) đã xuất hiện từ cấp 2. Có thể bỏ một trong hai vế 因为/所以 nhưng không đảo vị trí: vế nguyên nhân đứng trước.",
    "vnTrap": {
      "wrong": "所以下雨，因为我不去。",
      "right": "因为下雨，所以我不去。",
      "reason": "因为 đi với nguyên nhân, 所以 đi với kết quả. Không đảo hai từ này."
    },
    "examples": [
      {
        "hanzi": "因为下雨，所以我没去公园。",
        "pinyin": "Yīnwèi xiàyǔ, suǒyǐ wǒ méi qù gōngyuán.",
        "vi": "Vì trời mưa nên tôi không đi công viên.",
        "highlight": "因为…所以"
      },
      {
        "hanzi": "因为他病了，所以没来上课。",
        "pinyin": "Yīnwèi tā bìng le, suǒyǐ méi lái shàngkè.",
        "vi": "Vì cậu ấy ốm nên không đến lớp.",
        "highlight": "因为…所以"
      },
      {
        "hanzi": "这件衣服很好看，但是太贵了。",
        "pinyin": "Zhè jiàn yīfu hěn hǎokàn, dànshì tài guì le.",
        "vi": "Bộ quần áo này rất đẹp nhưng đắt quá.",
        "highlight": "但是"
      },
      {
        "hanzi": "我想去，但是没有时间。",
        "pinyin": "Wǒ xiǎng qù, dànshì méiyǒu shíjiān.",
        "vi": "Tôi muốn đi nhưng không có thời gian.",
        "highlight": "但是"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-yinwei-suoyi-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Vì mệt quá nên tôi muốn nghỉ.”",
        "tokens": [
          "所以",
          "了",
          "休息",
          "我",
          "太",
          "因为",
          "想",
          "累"
        ],
        "correctOrder": [
          "因为",
          "太",
          "累",
          "了",
          "所以",
          "我",
          "想",
          "休息"
        ],
        "answerPinyin": "Yīnwèi tài lèi le suǒyǐ wǒ xiǎng xiūxi.",
        "answerVi": "Vì mệt quá nên tôi muốn nghỉ.",
        "explanation": "因为 + nguyên nhân, 所以 + kết quả."
      },
      {
        "id": "hsk2-yinwei-suoyi-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他很想买，___钱不够。",
        "options": [
          "但是",
          "所以",
          "因为",
          "或者"
        ],
        "correctOption": "但是",
        "answerPinyin": "Tā hěn xiǎng mǎi, dànshì qián bú gòu.",
        "answerVi": "Anh ấy rất muốn mua nhưng tiền không đủ.",
        "explanation": "Ý trái ngược → 但是."
      }
    ]
  },
  {
    "id": "hsk2-duo-adj",
    "hsk": 2,
    "category": "Cấu trúc cơ bản",
    "title": "Hỏi mức độ: 多 (duō) + Tính từ? (多大, 多高, 多长时间)",
    "pattern": "Chủ ngữ + (有) + 多 + 大 / 高 / 远 / 长 / 重？",
    "summary": "多 đặt trước tính từ một âm tiết để hỏi mức độ: 你多大？ (bạn bao nhiêu tuổi?), 他多高？ (cao bao nhiêu?), 多长时间 (bao lâu). Câu cảm thán cũng dùng 多: 多好啊！ (hay biết bao!).",
    "vnTrap": {
      "wrong": "从这儿到学校多少远？",
      "right": "从这儿到学校多远？",
      "reason": "Hỏi khoảng cách, chiều cao, tuổi… dùng 多 + tính từ, không dùng 多少."
    },
    "examples": [
      {
        "hanzi": "你今年多大？",
        "pinyin": "Nǐ jīnnián duō dà?",
        "vi": "Năm nay bạn bao nhiêu tuổi?",
        "highlight": "多大"
      },
      {
        "hanzi": "你家离公司多远？",
        "pinyin": "Nǐ jiā lí gōngsī duō yuǎn?",
        "vi": "Nhà bạn cách công ty bao xa?",
        "highlight": "多远"
      },
      {
        "hanzi": "你学汉语多长时间了？",
        "pinyin": "Nǐ xué Hànyǔ duō cháng shíjiān le?",
        "vi": "Bạn học tiếng Trung bao lâu rồi?",
        "highlight": "多长时间"
      },
      {
        "hanzi": "这里的风景多美啊！",
        "pinyin": "Zhèlǐ de fēngjǐng duō měi a!",
        "vi": "Phong cảnh ở đây đẹp biết bao!",
        "highlight": "多美"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-duo-adj-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh trai bạn cao bao nhiêu?”",
        "tokens": [
          "高",
          "哥哥",
          "多",
          "你"
        ],
        "correctOrder": [
          "你",
          "哥哥",
          "多",
          "高"
        ],
        "answerPinyin": "Nǐ gēge duō gāo?",
        "answerVi": "Anh trai bạn cao bao nhiêu?",
        "explanation": "多 + tính từ 高 để hỏi chiều cao."
      },
      {
        "id": "hsk2-duo-adj-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "坐飞机去上海要___时间？",
        "options": [
          "多长",
          "多少",
          "几",
          "什么"
        ],
        "correctOption": "多长",
        "answerPinyin": "Zuò fēijī qù Shànghǎi yào duō cháng shíjiān?",
        "answerVi": "Đi máy bay đến Thượng Hải mất bao lâu?",
        "explanation": "Hỏi khoảng thời gian → 多长时间."
      }
    ]
  },
  {
    "id": "hsk2-zai-you",
    "hsk": 2,
    "category": "Lượng từ & Phó từ",
    "title": "Lại, nữa: 再 (zài — sẽ lại) vs 又 (yòu — đã lại)",
    "pattern": "再 + V (chưa xảy ra) · 又 + V + 了 (đã xảy ra)",
    "summary": "Cả hai là “lại, nữa”. 再 dùng cho việc lặp lại CHƯA xảy ra: 明天再来. 又 dùng cho việc lặp lại ĐÃ xảy ra, thường có 了: 他又来了.",
    "vnTrap": {
      "wrong": "昨天他再迟到了。",
      "right": "昨天他又迟到了。",
      "reason": "Việc lặp lại đã xảy ra (hôm qua) phải dùng 又. 再 chỉ dùng cho tương lai, lời đề nghị."
    },
    "examples": [
      {
        "hanzi": "请再说一遍。",
        "pinyin": "Qǐng zàishuō yí biàn.",
        "vi": "Xin nói lại một lần nữa.",
        "highlight": "再"
      },
      {
        "hanzi": "我们明天再见。",
        "pinyin": "Wǒmen míngtiān zàijiàn.",
        "vi": "Ngày mai chúng ta gặp lại.",
        "highlight": "再见"
      },
      {
        "hanzi": "他今天又没来上课。",
        "pinyin": "Tā jīntiān yòu méi lái shàngkè.",
        "vi": "Hôm nay cậu ấy lại không đi học.",
        "highlight": "又"
      },
      {
        "hanzi": "又下雨了。",
        "pinyin": "Yòu xiàyǔ le.",
        "vi": "Lại mưa rồi.",
        "highlight": "又…了"
      }
    ],
    "exercises": [
      {
        "id": "hsk2-zai-you-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chào mừng lần sau bạn lại đến.”",
        "tokens": [
          "你",
          "欢迎",
          "来",
          "下次",
          "再"
        ],
        "correctOrder": [
          "欢迎",
          "你",
          "下次",
          "再",
          "来"
        ],
        "answerPinyin": "Huānyíng nǐ xià cì zài lái.",
        "answerVi": "Chào mừng lần sau bạn lại đến.",
        "explanation": "Việc chưa xảy ra → 再."
      },
      {
        "id": "hsk2-zai-you-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这个电影太好看了，我昨天___看了一遍。",
        "options": [
          "又",
          "再",
          "还",
          "也"
        ],
        "correctOption": "又",
        "answerPinyin": "Zhège diànyǐng tài hǎokàn le, wǒ zuótiān yòu kàn le yí biàn.",
        "answerVi": "Phim này hay quá, hôm qua tôi lại xem thêm một lần.",
        "explanation": "Đã xảy ra (昨天) → 又."
      }
    ]
  },
  {
    "id": "hsk3-gen-yiyang",
    "hsk": 3,
    "category": "Câu so sánh & Đặc biệt",
    "title": "Giống nhau: A 跟 / 和 B 一样 (+ Tính từ)",
    "pattern": "A + 跟 / 和 + B + (不)一样 (+ Tính từ)",
    "summary": "So sánh ngang bằng: 我跟他一样高 (tôi cao bằng anh ấy). Phủ định đặt 不 trước 一样: 我的想法跟你不一样.",
    "vnTrap": {
      "wrong": "我一样高跟他。",
      "right": "我跟他一样高。",
      "reason": "Thứ tự: A + 跟 B + 一样 + tính từ. Không đặt 一样 lên trước 跟."
    },
    "examples": [
      {
        "hanzi": "我跟我哥哥一样高。",
        "pinyin": "Wǒ gēn wǒ gēge yíyàng gāo.",
        "vi": "Tôi cao bằng anh trai tôi.",
        "highlight": "跟…一样高"
      },
      {
        "hanzi": "这本书和那本书一样有意思。",
        "pinyin": "Zhè běn shū hé nà běn shū yíyàng yǒu yìsi.",
        "vi": "Cuốn này hay như cuốn kia.",
        "highlight": "和…一样"
      },
      {
        "hanzi": "中国的习惯跟越南不一样。",
        "pinyin": "Zhōngguó de xíguàn gēn Yuènán bù yíyàng.",
        "vi": "Thói quen ở Trung Quốc không giống Việt Nam.",
        "highlight": "跟…不一样"
      },
      {
        "hanzi": "今天跟昨天一样热。",
        "pinyin": "Jīntiān gēn zuótiān yíyàng rè.",
        "vi": "Hôm nay nóng như hôm qua.",
        "highlight": "跟…一样热"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-gen-yiyang-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Điện thoại của anh ấy giống của tôi.”",
        "tokens": [
          "跟",
          "我的",
          "他的",
          "一样",
          "手机"
        ],
        "correctOrder": [
          "他的",
          "手机",
          "跟",
          "我的",
          "一样"
        ],
        "answerPinyin": "Tā de shǒujī gēn wǒ de yíyàng.",
        "answerVi": "Điện thoại của anh ấy giống của tôi.",
        "explanation": "A + 跟 + B + 一样."
      },
      {
        "id": "hsk3-gen-yiyang-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我的爱好跟你___。",
        "options": [
          "一样",
          "一起",
          "比",
          "像"
        ],
        "correctOption": "一样",
        "answerPinyin": "Wǒ de àihào gēn nǐ yíyàng.",
        "answerVi": "Sở thích của tôi giống bạn.",
        "explanation": "So sánh ngang bằng → 跟…一样."
      }
    ]
  },
  {
    "id": "hsk3-meiyou-name",
    "hsk": 3,
    "category": "Câu so sánh & Đặc biệt",
    "title": "Không bằng: A 没有 B (那么 / 这么) + Tính từ",
    "pattern": "A + 没有 + B + (那么) + Tính từ",
    "summary": "Phủ định của câu so sánh 比 thường dùng 没有: 我没有他高 (tôi không cao bằng anh ấy). Nói 我不比他高 mang nghĩa khác (“tôi chẳng cao hơn anh ấy”, phản bác).",
    "vnTrap": {
      "wrong": "今天比昨天不冷。",
      "right": "今天没有昨天冷。",
      "reason": "Không đặt 不 sau 比 rồi trước tính từ. “Không… bằng” dùng 没有."
    },
    "examples": [
      {
        "hanzi": "我没有他那么高。",
        "pinyin": "Wǒ méiyǒu tā nàme gāo.",
        "vi": "Tôi không cao bằng anh ấy.",
        "highlight": "没有…那么高"
      },
      {
        "hanzi": "北京的冬天没有哈尔滨冷。",
        "pinyin": "Běijīng de dōngtiān méiyǒu Hā'ěrbīn lěng.",
        "vi": "Mùa đông Bắc Kinh không lạnh bằng Cáp Nhĩ Tân.",
        "highlight": "没有…冷"
      },
      {
        "hanzi": "坐公共汽车没有坐地铁快。",
        "pinyin": "Zuò gōnggòng qìchē méiyǒu zuò dìtiě kuài.",
        "vi": "Đi xe buýt không nhanh bằng đi tàu điện ngầm.",
        "highlight": "没有…快"
      },
      {
        "hanzi": "这个房间没有那个那么大。",
        "pinyin": "Zhège fángjiān méiyǒu nàge nàme dà.",
        "vi": "Phòng này không rộng bằng phòng kia.",
        "highlight": "没有…那么大"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-meiyou-name-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tiếng Trung của tôi không giỏi bằng anh ấy.”",
        "tokens": [
          "汉语",
          "没有",
          "我的",
          "好",
          "他"
        ],
        "correctOrder": [
          "我的",
          "汉语",
          "没有",
          "他",
          "好"
        ],
        "answerPinyin": "Wǒ de Hànyǔ méiyǒu tā hǎo.",
        "answerVi": "Tiếng Trung của tôi không giỏi bằng anh ấy.",
        "explanation": "A + 没有 + B + tính từ."
      },
      {
        "id": "hsk3-meiyou-name-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这家饭馆___那家那么贵。",
        "options": [
          "没有",
          "不比",
          "比",
          "不"
        ],
        "correctOption": "没有",
        "answerPinyin": "Zhè jiā fànguǎn méiyǒu nà jiā nàme guì.",
        "answerVi": "Quán này không đắt bằng quán kia.",
        "explanation": "“Không… bằng” → 没有…那么."
      }
    ]
  },
  {
    "id": "hsk3-bi-duole",
    "hsk": 3,
    "category": "Câu so sánh & Đặc biệt",
    "title": "So sánh có mức độ: 比 … 多了 / 得多 / 一点儿 / Số lượng",
    "pattern": "A + 比 + B + Tính từ + 多了 / 得多 / 一点儿 / 两岁",
    "summary": "Sau tính từ trong câu 比 có thể thêm mức chênh lệch: 多了 / 得多 (hơn nhiều), 一点儿 (hơn chút), số lượng cụ thể (大两岁). Không dùng 很, 非常, 太 trong câu 比; muốn nhấn thì dùng 更 / 还: 比他更高.",
    "vnTrap": {
      "wrong": "他比我很高。",
      "right": "他比我高得多。 / 他比我更高。",
      "reason": "Câu so sánh 比 không dùng 很. Dùng 得多, 多了 hoặc 更."
    },
    "examples": [
      {
        "hanzi": "今天比昨天冷多了。",
        "pinyin": "Jīntiān bǐ zuótiān lěng duō le.",
        "vi": "Hôm nay lạnh hơn hôm qua nhiều.",
        "highlight": "冷多了"
      },
      {
        "hanzi": "他比我大两岁。",
        "pinyin": "Tā bǐ wǒ dà liǎng suì.",
        "vi": "Anh ấy lớn hơn tôi hai tuổi.",
        "highlight": "大两岁"
      },
      {
        "hanzi": "这个比那个便宜一点儿。",
        "pinyin": "Zhège bǐ nàge piányi yìdiǎnr.",
        "vi": "Cái này rẻ hơn cái kia một chút.",
        "highlight": "便宜一点儿"
      },
      {
        "hanzi": "地铁比公共汽车快得多。",
        "pinyin": "Dìtiě bǐ gōnggòng qìchē kuài de duō.",
        "vi": "Tàu điện ngầm nhanh hơn xe buýt nhiều.",
        "highlight": "快得多"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-bi-duole-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi cao hơn em gái một chút.”",
        "tokens": [
          "妹妹",
          "高",
          "一点儿",
          "比",
          "我"
        ],
        "correctOrder": [
          "我",
          "比",
          "妹妹",
          "高",
          "一点儿"
        ],
        "answerPinyin": "Wǒ bǐ mèimei gāo yìdiǎnr.",
        "answerVi": "Tôi cao hơn em gái một chút.",
        "explanation": "比 + B + tính từ + 一点儿."
      },
      {
        "id": "hsk3-bi-duole-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "哥哥比我___高。",
        "options": [
          "更",
          "很",
          "非常",
          "太"
        ],
        "correctOption": "更",
        "answerPinyin": "Gēge bǐ wǒ gèng gāo.",
        "answerVi": "Anh trai còn cao hơn tôi.",
        "explanation": "Trong câu 比 chỉ dùng 更 / 还 để nhấn mạnh."
      }
    ]
  },
  {
    "id": "hsk3-you-you",
    "hsk": 3,
    "category": "Câu phức & Liên từ",
    "title": "Vừa… vừa…: 又 (yòu) + Tính từ + 又 + Tính từ",
    "pattern": "又 + A + 又 + B",
    "summary": "Nêu đồng thời hai đặc điểm cùng chiều (cùng tốt hoặc cùng xấu): 又便宜又好吃. Khác 一边…一边… (hai hành động đang làm cùng lúc).",
    "vnTrap": {
      "wrong": "这个苹果又大很甜。",
      "right": "这个苹果又大又甜。",
      "reason": "Cả hai vế đều cần 又; không thay vế sau bằng 很."
    },
    "examples": [
      {
        "hanzi": "这家的菜又便宜又好吃。",
        "pinyin": "Zhè jiā de cài yòu piányi yòu hǎochī.",
        "vi": "Món ở quán này vừa rẻ vừa ngon.",
        "highlight": "又…又"
      },
      {
        "hanzi": "她又聪明又漂亮。",
        "pinyin": "Tā yòu cōngming yòu piàoliang.",
        "vi": "Cô ấy vừa thông minh vừa xinh đẹp.",
        "highlight": "又…又"
      },
      {
        "hanzi": "我又累又饿。",
        "pinyin": "Wǒ yòu lèi yòu è.",
        "vi": "Tôi vừa mệt vừa đói.",
        "highlight": "又…又"
      },
      {
        "hanzi": "这个房间又小又暗。",
        "pinyin": "Zhège fángjiān yòu xiǎo yòu àn.",
        "vi": "Căn phòng này vừa nhỏ vừa tối.",
        "highlight": "又…又"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-you-you-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh ấy vừa cao vừa đẹp trai.”",
        "tokens": [
          "又",
          "高",
          "他",
          "帅",
          "又"
        ],
        "correctOrder": [
          "他",
          "又",
          "高",
          "又",
          "帅"
        ],
        "answerPinyin": "Tā yòu gāo yòu shuài.",
        "answerVi": "Anh ấy vừa cao vừa đẹp trai.",
        "explanation": "又 + tính từ + 又 + tính từ."
      },
      {
        "id": "hsk3-you-you-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这里的冬天又冷___干。",
        "options": [
          "又",
          "也",
          "还",
          "和"
        ],
        "correctOption": "又",
        "answerPinyin": "Zhèlǐ de dōngtiān yòu lěng yòu gān.",
        "answerVi": "Mùa đông ở đây vừa lạnh vừa khô.",
        "explanation": "Cấu trúc 又…又…."
      }
    ]
  },
  {
    "id": "hsk3-yi-ye-bu",
    "hsk": 3,
    "category": "Câu so sánh & Đặc biệt",
    "title": "Không… chút nào: 一 + Lượng từ + (Danh từ) + 也 / 都 + 不 / 没",
    "pattern": "一 + Lượng từ (+ Danh từ) + 也 / 都 + 不 / 没 + V · 一点儿也不 + Tính từ",
    "summary": "Phủ định tuyệt đối: 一个人也没有 (không có lấy một người), 一点儿也不累 (không mệt chút nào). Tân ngữ được đưa lên trước động từ.",
    "vnTrap": {
      "wrong": "我不累一点儿。",
      "right": "我一点儿也不累。",
      "reason": "“Không… chút nào” phải là 一点儿也/都不 + tính từ, đặt trước tính từ."
    },
    "examples": [
      {
        "hanzi": "教室里一个人也没有。",
        "pinyin": "Jiàoshì lǐ yí gè rén yě méiyǒu.",
        "vi": "Trong lớp không có lấy một người.",
        "highlight": "一个人也没有"
      },
      {
        "hanzi": "我一点儿也不饿。",
        "pinyin": "Wǒ yìdiǎnr yě bú è.",
        "vi": "Tôi không đói chút nào.",
        "highlight": "一点儿也不"
      },
      {
        "hanzi": "他一句话都没说。",
        "pinyin": "Tā yí jù huà dōu méi shuō.",
        "vi": "Anh ấy không nói một câu nào.",
        "highlight": "一句话都没"
      },
      {
        "hanzi": "我一分钱也没有了。",
        "pinyin": "Wǒ yì fēn qián yě méiyǒu le.",
        "vi": "Tôi không còn một xu nào.",
        "highlight": "一分钱也没有"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-yi-ye-bu-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Phim này chẳng hay chút nào.”",
        "tokens": [
          "一点儿",
          "电影",
          "也",
          "好看",
          "不",
          "这个"
        ],
        "correctOrder": [
          "这个",
          "电影",
          "一点儿",
          "也",
          "不",
          "好看"
        ],
        "answerPinyin": "Zhège diànyǐng yìdiǎnr yě bù hǎokàn.",
        "answerVi": "Phim này chẳng hay chút nào.",
        "explanation": "一点儿也不 + tính từ."
      },
      {
        "id": "hsk3-yi-ye-bu-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我今天一口饭___没吃。",
        "options": [
          "也",
          "还",
          "就",
          "才"
        ],
        "correctOption": "也",
        "answerPinyin": "Wǒ jīntiān yì kǒu fàn yě méi chī.",
        "answerVi": "Hôm nay tôi chưa ăn miếng cơm nào.",
        "explanation": "一 + lượng từ + 也/都 + 没."
      }
    ]
  },
  {
    "id": "hsk3-wh-any",
    "hsk": 3,
    "category": "Câu so sánh & Đặc biệt",
    "title": "Ai cũng, gì cũng: Đại từ nghi vấn + 都 / 也 (谁都, 什么都, 哪儿都)",
    "pattern": "谁 / 什么 / 哪儿 / 怎么 + 都 / 也 + (不 / 没) + V",
    "summary": "Đại từ nghi vấn không dùng để hỏi mà mang nghĩa “bất kỳ”: 谁都知道 (ai cũng biết), 什么都吃 (gì cũng ăn), 哪儿都不想去 (đâu cũng không muốn đi).",
    "vnTrap": {
      "wrong": "我都什么不想吃。",
      "right": "我什么都不想吃。",
      "reason": "Đại từ nghi vấn đứng trước, 都/也 theo sau, rồi mới tới 不 + động từ."
    },
    "examples": [
      {
        "hanzi": "这件事谁都知道。",
        "pinyin": "Zhè jiàn shì shéi dōu zhīdao.",
        "vi": "Chuyện này ai cũng biết.",
        "highlight": "谁都"
      },
      {
        "hanzi": "我什么都不想吃。",
        "pinyin": "Wǒ shénme dōu bù xiǎng chī.",
        "vi": "Tôi chẳng muốn ăn gì cả.",
        "highlight": "什么都不"
      },
      {
        "hanzi": "周末我哪儿也没去。",
        "pinyin": "Zhōumò wǒ nǎr yě méi qù.",
        "vi": "Cuối tuần tôi không đi đâu cả.",
        "highlight": "哪儿也没"
      },
      {
        "hanzi": "这个字我怎么写都写不好。",
        "pinyin": "Zhège zì wǒ zěnme xiě dōu xiě bù hǎo.",
        "vi": "Chữ này tôi viết thế nào cũng không đẹp.",
        "highlight": "怎么…都"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-wh-any-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh ấy cái gì cũng làm được.”",
        "tokens": [
          "做",
          "什么",
          "他",
          "都",
          "会"
        ],
        "correctOrder": [
          "他",
          "什么",
          "都",
          "会",
          "做"
        ],
        "answerPinyin": "Tā shénme dōu huì zuò.",
        "answerVi": "Anh ấy cái gì cũng làm được.",
        "explanation": "什么 + 都 + động từ."
      },
      {
        "id": "hsk3-wh-any-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这么晚了，___都睡觉了。",
        "options": [
          "谁",
          "什么",
          "哪儿",
          "怎么"
        ],
        "correctOption": "谁",
        "answerPinyin": "Zhème wǎn le, shéi dōu shuìjiào le.",
        "answerVi": "Muộn thế này rồi, ai cũng đi ngủ rồi.",
        "explanation": "“Ai cũng” → 谁都."
      }
    ]
  },
  {
    "id": "hsk3-le-le",
    "hsk": 3,
    "category": "Trợ từ",
    "title": "Đã làm được bao lâu và vẫn tiếp tục: V + 了 + Thời lượng + 了",
    "pattern": "V + 了 + Thời lượng / Số lượng + (O) + 了",
    "summary": "Một 了 sau động từ: hành động đã xong trong khoảng đó (我学了两年汉语 — trước đây đã học 2 năm). Thêm 了 cuối câu: tính đến giờ đã 2 năm và còn tiếp tục (我学了两年汉语了).",
    "vnTrap": {
      "wrong": "我在越南住两年了。",
      "right": "我在越南住了两年了。",
      "reason": "Có thời lượng mà không có 了 sau động từ thì câu thiếu. Hai 了 cho nghĩa “đã… và vẫn đang”."
    },
    "examples": [
      {
        "hanzi": "我学了三年汉语了。",
        "pinyin": "Wǒ xué le sān nián Hànyǔ le.",
        "vi": "Tôi đã học tiếng Trung ba năm rồi (vẫn đang học).",
        "highlight": "学了…了"
      },
      {
        "hanzi": "我等了你半个小时了。",
        "pinyin": "Wǒ děng le nǐ bàn gè xiǎoshí le.",
        "vi": "Tôi đã đợi bạn nửa tiếng rồi.",
        "highlight": "等了…了"
      },
      {
        "hanzi": "他在这儿工作了五年。",
        "pinyin": "Tā zài zhèr gōngzuò le wǔ nián.",
        "vi": "Anh ấy đã làm việc ở đây 5 năm (giờ không còn).",
        "highlight": "工作了五年"
      },
      {
        "hanzi": "这本书我看了一半了。",
        "pinyin": "Zhè běn shū wǒ kàn le yíbàn le.",
        "vi": "Cuốn sách này tôi đọc được một nửa rồi.",
        "highlight": "看了一半了"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-le-le-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi đã viết hai tiếng rồi.”",
        "tokens": [
          "我",
          "两个",
          "小时",
          "已经",
          "了",
          "写",
          "了"
        ],
        "correctOrder": [
          "我",
          "已经",
          "写",
          "了",
          "两个",
          "小时",
          "了"
        ],
        "answerPinyin": "Wǒ yǐjīng xiě le liǎng gè xiǎoshí le.",
        "answerVi": "Tôi đã viết hai tiếng rồi.",
        "explanation": "V + 了 + thời lượng + 了."
      },
      {
        "id": "hsk3-le-le-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我们认识___十年了。",
        "options": [
          "了",
          "过",
          "着",
          "的"
        ],
        "correctOption": "了",
        "answerPinyin": "Wǒmen rènshi le shí nián le.",
        "answerVi": "Chúng tôi quen nhau mười năm rồi.",
        "explanation": "V + 了 + thời lượng + 了."
      }
    ]
  },
  {
    "id": "hsk3-lihe",
    "hsk": 3,
    "category": "Cấu trúc cơ bản",
    "title": "Từ ly hợp: 见面, 帮忙, 睡觉, 游泳, 结婚…",
    "pattern": "见 + 面 → 跟 + Người + 见面 · 帮 + Người + 的忙 · 睡 + 了 + Thời lượng + 觉",
    "summary": "Từ ly hợp là động từ có sẵn tân ngữ bên trong (见面 = gặp + mặt). Vì vậy không thêm tân ngữ phía sau: không nói 见面他 mà nói 跟他见面. 了, 过, thời lượng chen vào giữa: 睡了八个小时觉, 帮了我很多忙.",
    "vnTrap": {
      "wrong": "我明天见面老师。",
      "right": "我明天跟老师见面。",
      "reason": "见面 đã có tân ngữ 面, nên người gặp phải đưa ra trước với 跟 / 和."
    },
    "examples": [
      {
        "hanzi": "我们下午三点见面吧。",
        "pinyin": "Wǒmen xiàwǔ sān diǎn jiànmiàn ba.",
        "vi": "Chúng ta gặp nhau lúc 3 giờ chiều nhé.",
        "highlight": "见面"
      },
      {
        "hanzi": "你能帮我一个忙吗？",
        "pinyin": "Nǐ néng bāng wǒ yí gè máng ma?",
        "vi": "Bạn giúp tôi một việc được không?",
        "highlight": "帮…忙"
      },
      {
        "hanzi": "昨天我只睡了五个小时觉。",
        "pinyin": "Zuótiān wǒ zhǐ shuì le wǔ gè xiǎoshí jiào.",
        "vi": "Hôm qua tôi chỉ ngủ năm tiếng.",
        "highlight": "睡了…觉"
      },
      {
        "hanzi": "他们结婚三年了。",
        "pinyin": "Tāmen jiéhūn sān nián le.",
        "vi": "Họ kết hôn đã ba năm.",
        "highlight": "结婚"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-lihe-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi muốn gặp bạn.”",
        "tokens": [
          "想",
          "你",
          "我",
          "见面",
          "跟"
        ],
        "correctOrder": [
          "我",
          "想",
          "跟",
          "你",
          "见面"
        ],
        "answerPinyin": "Wǒ xiǎng gēn nǐ jiànmiàn.",
        "answerVi": "Tôi muốn gặp bạn.",
        "explanation": "跟 + người + 见面."
      },
      {
        "id": "hsk3-lihe-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "谢谢你帮了我这么多___。",
        "options": [
          "忙",
          "帮",
          "事",
          "手"
        ],
        "correctOption": "忙",
        "answerPinyin": "Xièxie nǐ bāng le wǒ zhème duō máng.",
        "answerVi": "Cảm ơn bạn đã giúp tôi nhiều như vậy.",
        "explanation": "帮…的忙: chen tân ngữ vào giữa 帮 và 忙."
      }
    ]
  },
  {
    "id": "hsk3-weile",
    "hsk": 3,
    "category": "Câu phức & Liên từ",
    "title": "Để, vì mục đích: 为了 (wèile) …",
    "pattern": "为了 + Mục đích, 主语 + Hành động",
    "summary": "为了 nêu mục đích, thường đặt ở đầu câu: 为了学好汉语，他每天练习. Khác 因为 (nêu nguyên nhân).",
    "vnTrap": {
      "wrong": "因为学好汉语，我每天听录音。",
      "right": "为了学好汉语，我每天听录音。",
      "reason": "“Để học tốt” là mục đích → 为了. 因为 là “vì” (lý do đã có)."
    },
    "examples": [
      {
        "hanzi": "为了身体健康，我每天跑步。",
        "pinyin": "Wèile shēntǐ jiànkāng, wǒ měi tiān pǎobù.",
        "vi": "Để có sức khỏe tốt, ngày nào tôi cũng chạy bộ.",
        "highlight": "为了"
      },
      {
        "hanzi": "为了去中国留学，她努力学习汉语。",
        "pinyin": "Wèile qù Zhōngguó liúxué, tā nǔlì xuéxí Hànyǔ.",
        "vi": "Để đi du học Trung Quốc, cô ấy chăm chỉ học tiếng Trung.",
        "highlight": "为了"
      },
      {
        "hanzi": "他这么做是为了你。",
        "pinyin": "Tā zhème zuò shì wèile nǐ.",
        "vi": "Anh ấy làm vậy là vì bạn.",
        "highlight": "为了"
      },
      {
        "hanzi": "为了不迟到，我六点就起床了。",
        "pinyin": "Wèile bù chídào, wǒ liù diǎn jiù qǐchuáng le.",
        "vi": "Để không đi muộn, 6 giờ tôi đã dậy.",
        "highlight": "为了"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-weile-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Để tìm việc, anh ấy đã đi Thượng Hải.”",
        "tokens": [
          "工作",
          "去",
          "为了",
          "找",
          "他",
          "上海",
          "了"
        ],
        "correctOrder": [
          "为了",
          "找",
          "工作",
          "他",
          "去",
          "了",
          "上海"
        ],
        "answerPinyin": "Wèile zhǎo gōngzuò tā qù le Shànghǎi.",
        "answerVi": "Để tìm việc, anh ấy đã đi Thượng Hải.",
        "explanation": "为了 + mục đích đứng đầu câu."
      },
      {
        "id": "hsk3-weile-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___买这本书，他去了三个书店。",
        "options": [
          "为了",
          "因为",
          "所以",
          "虽然"
        ],
        "correctOption": "为了",
        "answerPinyin": "Wèile mǎi zhè běn shū, tā qù le sān gè shūdiàn.",
        "answerVi": "Để mua cuốn sách này, anh ấy đã đi ba hiệu sách.",
        "explanation": "Mục đích → 为了."
      }
    ]
  },
  {
    "id": "hsk3-dui-ganxingqu",
    "hsk": 3,
    "category": "Cấu trúc cơ bản",
    "title": "Có hứng thú với: 对 + Danh từ + 感兴趣 / 有兴趣",
    "pattern": "主语 + 对 + Đối tượng + (很 / 不) 感兴趣",
    "summary": "Đối tượng gây hứng thú đặt sau 对, trước 感兴趣. Không nói 感兴趣 + tân ngữ.",
    "vnTrap": {
      "wrong": "我很感兴趣中国文化。",
      "right": "我对中国文化很感兴趣。",
      "reason": "感兴趣 không mang tân ngữ phía sau; dùng 对 + đối tượng đặt trước."
    },
    "examples": [
      {
        "hanzi": "我对中国历史很感兴趣。",
        "pinyin": "Wǒ duì Zhōngguó lìshǐ hěn gǎn xìngqù.",
        "vi": "Tôi rất hứng thú với lịch sử Trung Quốc.",
        "highlight": "对…感兴趣"
      },
      {
        "hanzi": "他对音乐一点儿也不感兴趣。",
        "pinyin": "Tā duì yīnyuè yìdiǎnr yě bù gǎn xìngqù.",
        "vi": "Anh ấy không có hứng thú chút nào với âm nhạc.",
        "highlight": "对…不感兴趣"
      },
      {
        "hanzi": "你对什么感兴趣？",
        "pinyin": "Nǐ duì shénme gǎn xìngqù?",
        "vi": "Bạn hứng thú với cái gì?",
        "highlight": "对…感兴趣"
      },
      {
        "hanzi": "孩子们对动物很有兴趣。",
        "pinyin": "Háizi men duì dòngwù hěn yǒu xìngqù.",
        "vi": "Bọn trẻ rất có hứng thú với động vật.",
        "highlight": "对…有兴趣"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-dui-ganxingqu-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Tôi rất thích vẽ tranh.”",
        "tokens": [
          "感兴趣",
          "很",
          "对",
          "画画儿",
          "我"
        ],
        "correctOrder": [
          "我",
          "对",
          "画画儿",
          "很",
          "感兴趣"
        ],
        "answerPinyin": "Wǒ duì huà huàr hěn gǎn xìngqù.",
        "answerVi": "Tôi rất thích vẽ tranh.",
        "explanation": "对 + đối tượng + 很感兴趣."
      },
      {
        "id": "hsk3-dui-ganxingqu-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "她___做饭不太感兴趣。",
        "options": [
          "对",
          "给",
          "跟",
          "向"
        ],
        "correctOption": "对",
        "answerPinyin": "Tā duì zuòfàn bú tài gǎn xìngqù.",
        "answerVi": "Cô ấy không hứng thú lắm với nấu ăn.",
        "explanation": "Đối tượng của 感兴趣 đi sau 对."
      }
    ]
  },
  {
    "id": "hsk3-zhongyu-gang",
    "hsk": 3,
    "category": "Lượng từ & Phó từ",
    "title": "Cuối cùng, vừa mới: 终于 (zhōngyú) · 刚 (gāng) / 刚才 (gāngcái)",
    "pattern": "终于 + V + 了 · 刚 + V · 刚才 (danh từ thời gian)",
    "summary": "终于 = cuối cùng thì (sau khi chờ đợi, cố gắng). 刚 là phó từ “vừa mới”, đứng sau chủ ngữ, không dùng 了 cuối câu. 刚才 là danh từ thời gian “lúc nãy”, có thể đứng đầu câu và đi với 了.",
    "vnTrap": {
      "wrong": "我刚才到北京一个星期。",
      "right": "我刚到北京一个星期。",
      "reason": "Có khoảng thời gian phía sau (“mới đến được một tuần”) dùng 刚. 刚才 chỉ thời điểm cách đây vài phút."
    },
    "examples": [
      {
        "hanzi": "我们终于到了！",
        "pinyin": "Wǒmen zhōngyú dào le!",
        "vi": "Cuối cùng chúng ta cũng đến rồi!",
        "highlight": "终于"
      },
      {
        "hanzi": "他终于找到工作了。",
        "pinyin": "Tā zhōngyú zhǎo dào gōngzuò le.",
        "vi": "Cuối cùng anh ấy đã tìm được việc.",
        "highlight": "终于"
      },
      {
        "hanzi": "我刚下课。",
        "pinyin": "Wǒ gāng xiàkè.",
        "vi": "Tôi vừa tan học.",
        "highlight": "刚"
      },
      {
        "hanzi": "刚才谁给我打电话了？",
        "pinyin": "Gāngcái shéi gěi wǒ dǎdiànhuà le?",
        "vi": "Lúc nãy ai gọi điện cho tôi vậy?",
        "highlight": "刚才"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-zhongyu-gang-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Đợi một tiếng, cuối cùng xe cũng tới.”",
        "tokens": [
          "一个",
          "了",
          "车",
          "来",
          "等",
          "了",
          "小时",
          "终于"
        ],
        "correctOrder": [
          "等",
          "了",
          "一个",
          "小时",
          "车",
          "终于",
          "来",
          "了"
        ],
        "answerPinyin": "Děng le yí gè xiǎoshí chē zhōngyú lái le.",
        "answerVi": "Đợi một tiếng, cuối cùng xe cũng tới.",
        "explanation": "终于 + động từ + 了."
      },
      {
        "id": "hsk3-zhongyu-gang-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "我___来公司两个月，还不太熟悉。",
        "options": [
          "刚",
          "刚才",
          "终于",
          "已经"
        ],
        "correctOption": "刚",
        "answerPinyin": "Wǒ gāng lái gōngsī liǎng gè yuè, hái bú tài shúxi.",
        "answerVi": "Tôi mới đến công ty hai tháng, chưa quen lắm.",
        "explanation": "Có khoảng thời gian phía sau → 刚."
      }
    ]
  },
  {
    "id": "hsk3-jile",
    "hsk": 3,
    "category": "Lượng từ & Phó từ",
    "title": "Cực kỳ: Tính từ + 极了 (jíle) / 死了 / 得很",
    "pattern": "Tính từ / Động từ tâm lý + 极了",
    "summary": "极了 đứng SAU tính từ để nói mức độ rất cao: 好吃极了 (ngon cực). Trong khẩu ngữ còn có 死了 (thường cho cảm giác khó chịu: 累死了) và 得很 (好得很).",
    "vnTrap": {
      "wrong": "这个菜极了好吃。",
      "right": "这个菜好吃极了。",
      "reason": "极了 luôn đứng sau tính từ, không đứng trước như 很/非常."
    },
    "examples": [
      {
        "hanzi": "今天热极了。",
        "pinyin": "Jīntiān rè jí le.",
        "vi": "Hôm nay nóng cực kỳ.",
        "highlight": "热极了"
      },
      {
        "hanzi": "听到这个消息，我高兴极了。",
        "pinyin": "Tīng dào zhège xiāoxi, wǒ gāoxìng jí le.",
        "vi": "Nghe tin này, tôi vui vô cùng.",
        "highlight": "高兴极了"
      },
      {
        "hanzi": "我累死了。",
        "pinyin": "Wǒ lèi sǐ le.",
        "vi": "Tôi mệt chết đi được.",
        "highlight": "累死了"
      },
      {
        "hanzi": "这里的风景美极了。",
        "pinyin": "Zhèlǐ de fēngjǐng měi jí le.",
        "vi": "Phong cảnh ở đây đẹp tuyệt.",
        "highlight": "美极了"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-jile-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Cuốn tiểu thuyết này hay cực kỳ.”",
        "tokens": [
          "小说",
          "这本",
          "有意思",
          "极了"
        ],
        "correctOrder": [
          "这本",
          "小说",
          "有意思",
          "极了"
        ],
        "answerPinyin": "Zhè běn xiǎoshuō yǒu yìsi jí le.",
        "answerVi": "Cuốn tiểu thuyết này hay cực kỳ.",
        "explanation": "Tính từ + 极了."
      },
      {
        "id": "hsk3-jile-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他的中文说得好___。",
        "options": [
          "极了",
          "很",
          "非常",
          "最"
        ],
        "correctOption": "极了",
        "answerPinyin": "Tā de Zhōngwén shuō de hǎo jí le.",
        "answerVi": "Tiếng Trung của anh ấy nói giỏi cực.",
        "explanation": "Bổ ngữ mức độ sau tính từ → 极了."
      }
    ]
  },
  {
    "id": "hsk3-zhihao",
    "hsk": 3,
    "category": "Lượng từ & Phó từ",
    "title": "Đành phải: 只好 (zhǐhǎo) · 不得不 (bùdébù)",
    "pattern": "(Lý do), 主语 + 只好 / 不得不 + V",
    "summary": "只好 = đành phải (không còn cách khác, chấp nhận). 不得不 = buộc phải (mạnh hơn, bị ép). Vế trước thường nêu hoàn cảnh không như ý.",
    "vnTrap": {
      "wrong": "没有出租车了，我们只好不走路回家。",
      "right": "没有出租车了，我们只好走路回家。",
      "reason": "只好 đi thẳng với hành động phải làm; không thêm 不."
    },
    "examples": [
      {
        "hanzi": "下大雨了，我们只好在家休息。",
        "pinyin": "Xià dà yǔ le, wǒmen zhǐhǎo zài jiā xiūxi.",
        "vi": "Mưa to rồi, chúng ta đành ở nhà nghỉ.",
        "highlight": "只好"
      },
      {
        "hanzi": "没买到票，他只好明天再走。",
        "pinyin": "Méi mǎi dào piào, tā zhǐhǎo míngtiān zài zǒu.",
        "vi": "Không mua được vé, anh ấy đành mai mới đi.",
        "highlight": "只好"
      },
      {
        "hanzi": "工作太多，我不得不加班。",
        "pinyin": "Gōngzuò tài duō, wǒ bùdébù jiābān.",
        "vi": "Việc nhiều quá, tôi buộc phải tăng ca.",
        "highlight": "不得不"
      },
      {
        "hanzi": "电脑坏了，只好用手机。",
        "pinyin": "Diànnǎo huài le, zhǐhǎo yòng shǒujī.",
        "vi": "Máy tính hỏng rồi, đành dùng điện thoại.",
        "highlight": "只好"
      }
    ],
    "exercises": [
      {
        "id": "hsk3-zhihao-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Cửa hàng đóng cửa rồi, tôi đành về nhà.”",
        "tokens": [
          "只好",
          "了",
          "关门",
          "我",
          "回家",
          "商店"
        ],
        "correctOrder": [
          "商店",
          "关门",
          "了",
          "我",
          "只好",
          "回家"
        ],
        "answerPinyin": "Shāngdiàn guān mén le wǒ zhǐhǎo huí jiā.",
        "answerVi": "Cửa hàng đóng cửa rồi, tôi đành về nhà.",
        "explanation": "只好 + động từ."
      },
      {
        "id": "hsk3-zhihao-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "钱不够，我___买便宜的。",
        "options": [
          "只好",
          "只有",
          "只要",
          "终于"
        ],
        "correctOption": "只好",
        "answerPinyin": "Qián bú gòu, wǒ zhǐhǎo mǎi piányi de.",
        "answerVi": "Tiền không đủ, tôi đành mua cái rẻ.",
        "explanation": "“Đành phải” → 只好."
      }
    ]
  },
  {
    "id": "hsk4-bujin-erqie",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Không chỉ… mà còn: 不仅 (bùjǐn) … 还 / 也 / 而且 …",
    "pattern": "主语 + 不仅 + A, 而且 / 还 / 也 + B",
    "summary": "不仅 là cách nói trang trọng hơn của 不但. Khi hai vế cùng chủ ngữ, 不仅 đứng sau chủ ngữ; khi hai vế khác chủ ngữ, 不仅 đứng trước chủ ngữ thứ nhất.",
    "vnTrap": {
      "wrong": "不仅他会说汉语，而且会说日语。",
      "right": "他不仅会说汉语，而且会说日语。",
      "reason": "Cùng chủ ngữ thì chủ ngữ đứng trước 不仅."
    },
    "examples": [
      {
        "hanzi": "这个地方不仅风景美，而且空气好。",
        "pinyin": "Zhège dìfang bùjǐn fēngjǐng měi, érqiě kōngqì hǎo.",
        "vi": "Nơi này không chỉ phong cảnh đẹp mà không khí còn tốt.",
        "highlight": "不仅…而且"
      },
      {
        "hanzi": "她不仅会唱歌，还会跳舞。",
        "pinyin": "Tā bùjǐn huì chàng gē, hái huì tiàowǔ.",
        "vi": "Cô ấy không chỉ biết hát mà còn biết nhảy.",
        "highlight": "不仅…还"
      },
      {
        "hanzi": "不仅学生喜欢他，老师也喜欢他。",
        "pinyin": "Bùjǐn xuésheng xǐhuan tā, lǎoshī yě xǐhuan tā.",
        "vi": "Không chỉ học sinh thích cậu ấy, thầy cô cũng thích.",
        "highlight": "不仅…也"
      },
      {
        "hanzi": "运动不仅对身体好，还能让人心情愉快。",
        "pinyin": "Yùndòng bùjǐn duì shēntǐ hǎo, hái néng ràng rén xīnqíng yúkuài.",
        "vi": "Vận động không chỉ tốt cho sức khỏe mà còn khiến tâm trạng vui vẻ.",
        "highlight": "不仅…还"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-bujin-erqie-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh ấy không chỉ thông minh mà còn rất chăm chỉ.”",
        "tokens": [
          "而且",
          "努力",
          "不仅",
          "聪明",
          "他",
          "很"
        ],
        "correctOrder": [
          "他",
          "不仅",
          "聪明",
          "而且",
          "很",
          "努力"
        ],
        "answerPinyin": "Tā bùjǐn cōngming érqiě hěn nǔlì.",
        "answerVi": "Anh ấy không chỉ thông minh mà còn rất chăm chỉ.",
        "explanation": "Chủ ngữ + 不仅 + A + 而且 + B."
      },
      {
        "id": "hsk4-bujin-erqie-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "这家店的东西不仅便宜，___质量也不错。",
        "options": [
          "而且",
          "但是",
          "所以",
          "因此"
        ],
        "correctOption": "而且",
        "answerPinyin": "Zhè jiā diàn de dōngxi bùjǐn piányi, érqiě zhìliàng yě búcuò.",
        "answerVi": "Đồ ở cửa hàng này không chỉ rẻ mà chất lượng cũng tốt.",
        "explanation": "不仅…而且… (tăng tiến)."
      }
    ]
  },
  {
    "id": "hsk4-jinguan",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Mặc dù… vẫn…: 尽管 (jǐnguǎn) … 还是 / 却 / 但是 …",
    "pattern": "尽管 + Sự thật, (但是) 主语 + 还是 / 却 + Kết quả",
    "summary": "尽管 thừa nhận một SỰ THẬT rồi nói kết quả trái ngược, gần nghĩa 虽然 nhưng trang trọng hơn. Khác 即使 (giả thiết, chưa xảy ra).",
    "vnTrap": {
      "wrong": "尽管明天下雨，我也去。",
      "right": "即使明天下雨，我也去。",
      "reason": "Chuyện ngày mai chưa xảy ra là giả thiết → 即使. 尽管 dùng với sự thật đã có."
    },
    "examples": [
      {
        "hanzi": "尽管很累，他还是坚持跑完了。",
        "pinyin": "Jǐnguǎn hěn lèi, tā háishi jiānchí pǎo wán le.",
        "vi": "Dù rất mệt, anh ấy vẫn cố chạy hết.",
        "highlight": "尽管…还是"
      },
      {
        "hanzi": "尽管天气不好，比赛还是按时开始了。",
        "pinyin": "Jǐnguǎn tiānqì bù hǎo, bǐsài háishi ànshí kāishǐ le.",
        "vi": "Dù thời tiết xấu, trận đấu vẫn bắt đầu đúng giờ.",
        "highlight": "尽管…还是"
      },
      {
        "hanzi": "尽管他已经道歉了，她却还在生气。",
        "pinyin": "Jǐnguǎn tā yǐjīng dàoqiàn le, tā què hái zài shēngqì.",
        "vi": "Dù anh ấy đã xin lỗi, cô ấy vẫn còn giận.",
        "highlight": "尽管…却"
      },
      {
        "hanzi": "尽管工资不高，但是他很喜欢这份工作。",
        "pinyin": "Jǐnguǎn gōngzī bù gāo, dànshì tā hěn xǐhuan zhè fèn gōngzuò.",
        "vi": "Dù lương không cao nhưng anh ấy rất thích công việc này.",
        "highlight": "尽管…但是"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-jinguan-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Dù rất khó, anh ấy vẫn hoàn thành.”",
        "tokens": [
          "了",
          "尽管",
          "还是",
          "他",
          "完成",
          "难",
          "很"
        ],
        "correctOrder": [
          "尽管",
          "很",
          "难",
          "他",
          "还是",
          "完成",
          "了"
        ],
        "answerPinyin": "Jǐnguǎn hěn nán tā háishi wánchéng le.",
        "answerVi": "Dù rất khó, anh ấy vẫn hoàn thành.",
        "explanation": "尽管 + sự thật, 还是 + kết quả."
      },
      {
        "id": "hsk4-jinguan-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___他学汉语才一年，但是说得很流利。",
        "options": [
          "尽管",
          "即使",
          "无论",
          "只要"
        ],
        "correctOption": "尽管",
        "answerPinyin": "Jǐnguǎn tā xué Hànyǔ cái yì nián, dànshì shuō de hěn liúlì.",
        "answerVi": "Mặc dù anh ấy mới học tiếng Trung một năm nhưng nói rất lưu loát.",
        "explanation": "Sự thật đã có + kết quả trái ngược → 尽管."
      }
    ]
  },
  {
    "id": "hsk4-youyu",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Do, bởi: 由于 (yóuyú) … 因此 (yīncǐ) …",
    "pattern": "由于 + Nguyên nhân, (因此 / 所以) + Kết quả",
    "summary": "由于 là “vì, do” trong văn viết, trang trọng hơn 因为; thường đi với 因此 hoặc 所以. Chỉ đứng ở vế đầu (không nói 结果，由于…).",
    "vnTrap": {
      "wrong": "由于下大雨，因为比赛取消了。",
      "right": "由于下大雨，因此比赛取消了。",
      "reason": "Vế sau dùng 因此 / 所以 (kết quả), không lặp 因为."
    },
    "examples": [
      {
        "hanzi": "由于天气原因，航班推迟了。",
        "pinyin": "Yóuyú tiānqì yuányīn, hángbān tuīchí le.",
        "vi": "Do thời tiết, chuyến bay bị hoãn.",
        "highlight": "由于"
      },
      {
        "hanzi": "由于他平时很努力，因此考得很好。",
        "pinyin": "Yóuyú tā píngshí hěn nǔlì, yīncǐ kǎo de hěn hǎo.",
        "vi": "Do ngày thường anh ấy rất chăm, vì thế thi rất tốt.",
        "highlight": "由于…因此"
      },
      {
        "hanzi": "由于时间关系，我们今天就讲到这里。",
        "pinyin": "Yóuyú shíjiān guānxì, wǒmen jīntiān jiù jiǎng dào zhèlǐ.",
        "vi": "Do thời gian có hạn, hôm nay chúng ta dừng ở đây.",
        "highlight": "由于"
      },
      {
        "hanzi": "由于交通方便，这里的房子很贵。",
        "pinyin": "Yóuyú jiāotōng fāngbiàn, zhèlǐ de fángzi hěn guì.",
        "vi": "Vì giao thông thuận tiện nên nhà ở đây rất đắt.",
        "highlight": "由于"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-youyu-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Do tắc đường nên anh ấy đến muộn.”",
        "tokens": [
          "堵车",
          "由于",
          "了",
          "迟到",
          "他"
        ],
        "correctOrder": [
          "由于",
          "堵车",
          "他",
          "迟到",
          "了"
        ],
        "answerPinyin": "Yóuyú dǔchē tā chídào le.",
        "answerVi": "Do tắc đường nên anh ấy đến muộn.",
        "explanation": "由于 + nguyên nhân đứng đầu câu."
      },
      {
        "id": "hsk4-youyu-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "由于准备得很充分，___这次活动很成功。",
        "options": [
          "因此",
          "因为",
          "由于",
          "虽然"
        ],
        "correctOption": "因此",
        "answerPinyin": "Yóuyú zhǔnbèi de hěn chōngfèn, yīncǐ zhè cì huódòng hěn chénggōng.",
        "answerVi": "Do chuẩn bị rất đầy đủ, vì thế hoạt động lần này rất thành công.",
        "explanation": "由于…因此…"
      }
    ]
  },
  {
    "id": "hsk4-shenzhi",
    "hsk": 4,
    "category": "Lượng từ & Phó từ",
    "title": "Thậm chí: 甚至 (shènzhì)",
    "pattern": "A, 甚至 + B (mức cao hơn, bất ngờ hơn)",
    "summary": "甚至 đưa ra ví dụ ở mức cao nhất, ít ngờ tới nhất, thường đứng trước vế cuối. Hay kết hợp 连…都 hoặc 都 / 也.",
    "vnTrap": {
      "wrong": "他忙得没时间吃饭，甚至也睡觉没时间。",
      "right": "他忙得没时间吃饭，甚至连睡觉的时间都没有。",
      "reason": "甚至 đứng trước phần cực đoan, trật tự câu sau vẫn phải đúng như câu thường."
    },
    "examples": [
      {
        "hanzi": "这首歌很有名，甚至小孩子都会唱。",
        "pinyin": "Zhè shǒu gē hěn yǒumíng, shènzhì xiǎoháizi dōu huì chàng.",
        "vi": "Bài hát này rất nổi tiếng, thậm chí trẻ con cũng biết hát.",
        "highlight": "甚至"
      },
      {
        "hanzi": "他太忙了，甚至周末也在工作。",
        "pinyin": "Tā tài máng le, shènzhì zhōumò yě zài gōngzuò.",
        "vi": "Anh ấy bận quá, thậm chí cuối tuần cũng làm việc.",
        "highlight": "甚至"
      },
      {
        "hanzi": "她紧张得手都在发抖，甚至说不出话来。",
        "pinyin": "Tā jǐnzhāng de shǒu dōu zài fādǒu, shènzhì shuō bù chū huà lái.",
        "vi": "Cô ấy căng thẳng đến run tay, thậm chí không nói nên lời.",
        "highlight": "甚至"
      },
      {
        "hanzi": "很多人，甚至他的家人，都不知道这件事。",
        "pinyin": "Hěn duō rén, shènzhì tā de jiārén, dōu bù zhīdao zhè jiàn shì.",
        "vi": "Nhiều người, thậm chí cả gia đình anh ấy, đều không biết chuyện này.",
        "highlight": "甚至"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-shenzhi-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Anh ấy đã học tiếng Anh, tiếng Pháp, thậm chí còn học cả tiếng Ả Rập.”",
        "tokens": [
          "过",
          "法语",
          "学",
          "他",
          "学",
          "英语",
          "过",
          "甚至",
          "阿拉伯语",
          "还"
        ],
        "correctOrder": [
          "他",
          "学",
          "过",
          "英语",
          "法语",
          "甚至",
          "还",
          "学",
          "过",
          "阿拉伯语"
        ],
        "answerPinyin": "Tā xué guo Yīngyǔ Fǎyǔ shènzhì hái xué guo Ālābóyǔ.",
        "answerVi": "Anh ấy đã học tiếng Anh, tiếng Pháp, thậm chí còn học cả tiếng Ả Rập.",
        "explanation": "甚至 đứng trước vế bất ngờ nhất."
      },
      {
        "id": "hsk4-shenzhi-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他的汉语很好，___能看懂中文报纸。",
        "options": [
          "甚至",
          "而且",
          "因此",
          "可是"
        ],
        "correctOption": "甚至",
        "answerPinyin": "Tā de Hànyǔ hěn hǎo, shènzhì néng kàn dǒng Zhōngwén bàozhǐ.",
        "answerVi": "Tiếng Trung của anh ấy rất tốt, thậm chí đọc hiểu được báo tiếng Trung.",
        "explanation": "Mức cao nhất, bất ngờ → 甚至."
      }
    ]
  },
  {
    "id": "hsk4-nandao",
    "hsk": 4,
    "category": "Câu so sánh & Đặc biệt",
    "title": "Câu hỏi tu từ: 难道 (nándào) … 吗？ & 不是…吗？",
    "pattern": "难道 + Câu (phủ định / khẳng định) + 吗？",
    "summary": "Câu hỏi tu từ không cần trả lời mà để khẳng định mạnh điều ngược lại: 难道你不知道吗？ = Chắc chắn bạn biết rồi chứ! 不是…吗？ cũng nhấn mạnh: 你不是说今天来吗？ (Chẳng phải bạn nói hôm nay đến sao?).",
    "vnTrap": {
      "wrong": "难道你不知道？",
      "right": "难道你不知道吗？",
      "reason": "难道 cần 吗 (hoặc dấu hỏi với ngữ điệu) ở cuối để thành câu hỏi tu từ đầy đủ."
    },
    "examples": [
      {
        "hanzi": "难道你忘了吗？",
        "pinyin": "Nándào nǐ wàng le ma?",
        "vi": "Lẽ nào bạn quên rồi sao?",
        "highlight": "难道…吗"
      },
      {
        "hanzi": "这么简单的问题，难道你也不会吗？",
        "pinyin": "Zhème jiǎndān de wèntí, nándào nǐ yě bú huì ma?",
        "vi": "Câu hỏi đơn giản thế này, lẽ nào bạn cũng không biết?",
        "highlight": "难道…吗"
      },
      {
        "hanzi": "你不是说喜欢吃辣的吗？",
        "pinyin": "Nǐ bú shì shuō xǐhuan chī là de ma?",
        "vi": "Chẳng phải bạn nói thích ăn cay sao?",
        "highlight": "不是…吗"
      },
      {
        "hanzi": "难道这是真的吗？",
        "pinyin": "Nándào zhè shì zhēn de ma?",
        "vi": "Lẽ nào đây là thật sao?",
        "highlight": "难道…吗"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-nandao-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Lẽ nào bạn không muốn về nhà?”",
        "tokens": [
          "吗",
          "不",
          "难道",
          "想",
          "回家",
          "你"
        ],
        "correctOrder": [
          "难道",
          "你",
          "不",
          "想",
          "回家",
          "吗"
        ],
        "answerPinyin": "Nándào nǐ bù xiǎng huí jiā ma?",
        "answerVi": "Lẽ nào bạn không muốn về nhà?",
        "explanation": "难道 + câu + 吗."
      },
      {
        "id": "hsk4-nandao-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___你还不相信我吗？",
        "options": [
          "难道",
          "到底",
          "究竟",
          "是否"
        ],
        "correctOption": "难道",
        "answerPinyin": "Nándào nǐ hái bù xiāngxìn wǒ ma?",
        "answerVi": "Lẽ nào bạn vẫn không tin tôi?",
        "explanation": "Câu hỏi tu từ → 难道…吗."
      }
    ]
  },
  {
    "id": "hsk4-daodi",
    "hsk": 4,
    "category": "Lượng từ & Phó từ",
    "title": "Rốt cuộc: 到底 (dàodǐ) · 究竟 (jiūjìng) · 毕竟 (bìjìng)",
    "pattern": "到底 / 究竟 + Câu hỏi · 毕竟 + Lý do",
    "summary": "到底 / 究竟 dùng trong câu hỏi để truy đến cùng, sốt ruột: 你到底去不去？ (Rốt cuộc bạn có đi không?). Trong câu hỏi có 到底, không dùng 吗. 毕竟 = dù sao thì, suy cho cùng (nêu lý do quan trọng).",
    "vnTrap": {
      "wrong": "你到底去吗？",
      "right": "你到底去不去？",
      "reason": "到底 không đi với 吗. Dùng câu hỏi chính phản (去不去) hoặc đại từ nghi vấn."
    },
    "examples": [
      {
        "hanzi": "你到底想说什么？",
        "pinyin": "Nǐ dàodǐ xiǎng shuō shénme?",
        "vi": "Rốt cuộc bạn muốn nói gì?",
        "highlight": "到底"
      },
      {
        "hanzi": "这件事究竟是谁做的？",
        "pinyin": "Zhè jiàn shì jiūjìng shì shéi zuò de?",
        "vi": "Chuyện này rốt cuộc là ai làm?",
        "highlight": "究竟"
      },
      {
        "hanzi": "别怪他了，他毕竟还是个孩子。",
        "pinyin": "Bié guài tā le, tā bìjìng háishi gè háizi.",
        "vi": "Đừng trách nó, dù sao nó vẫn còn là trẻ con.",
        "highlight": "毕竟"
      },
      {
        "hanzi": "你们到底什么时候结婚？",
        "pinyin": "Nǐmen dàodǐ shénme shíhou jiéhūn?",
        "vi": "Rốt cuộc khi nào các bạn kết hôn?",
        "highlight": "到底"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-daodi-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Rốt cuộc bạn thích cái nào?”",
        "tokens": [
          "哪",
          "到底",
          "一个",
          "你",
          "喜欢"
        ],
        "correctOrder": [
          "你",
          "到底",
          "喜欢",
          "哪",
          "一个"
        ],
        "answerPinyin": "Nǐ dàodǐ xǐhuan nǎ yí gè?",
        "answerVi": "Rốt cuộc bạn thích cái nào?",
        "explanation": "到底 + câu hỏi có đại từ nghi vấn."
      },
      {
        "id": "hsk4-daodi-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他___是第一次来，很多事情还不清楚。",
        "options": [
          "毕竟",
          "到底",
          "究竟",
          "难道"
        ],
        "correctOption": "毕竟",
        "answerPinyin": "Tā bìjìng shì dì-yī cì lái, hěn duō shìqing hái bù qīngchu.",
        "answerVi": "Dù sao anh ấy cũng mới đến lần đầu, nhiều chuyện còn chưa rõ.",
        "explanation": "Nêu lý do “dù sao thì” → 毕竟."
      }
    ]
  },
  {
    "id": "hsk4-suizhe",
    "hsk": 4,
    "category": "Cấu trúc cơ bản",
    "title": "Cùng với: 随着 (suízhe) + Sự thay đổi, …",
    "pattern": "随着 + Danh ngữ (sự phát triển, thay đổi), 主语 + Thay đổi tương ứng",
    "summary": "随着 nói một sự thay đổi kéo theo một thay đổi khác, thường đứng đầu câu: 随着经济的发展，人们的生活越来越好. Sau 随着 là danh ngữ, thường có 的.",
    "vnTrap": {
      "wrong": "随着科技发展很快，生活方便了。",
      "right": "随着科技的快速发展，生活越来越方便了。",
      "reason": "Sau 随着 phải là cụm danh từ (科技的发展), không phải cả một câu."
    },
    "examples": [
      {
        "hanzi": "随着年龄的增长，他越来越成熟了。",
        "pinyin": "Suízhe niánlíng de zēngzhǎng, tā yuè lái yuè chéngshú le.",
        "vi": "Cùng với tuổi tác tăng lên, anh ấy ngày càng chín chắn.",
        "highlight": "随着"
      },
      {
        "hanzi": "随着手机的普及，人们很少写信了。",
        "pinyin": "Suízhe shǒujī de pǔjí, rénmen hěn shǎo xiě xìn le.",
        "vi": "Cùng với điện thoại phổ biến, người ta ít viết thư hơn.",
        "highlight": "随着"
      },
      {
        "hanzi": "随着天气变冷，感冒的人多了起来。",
        "pinyin": "Suízhe tiānqì biàn lěng, gǎnmào de rén duō le qǐlai.",
        "vi": "Trời trở lạnh, người bị cảm nhiều lên.",
        "highlight": "随着"
      },
      {
        "hanzi": "随着时间的推移，问题慢慢解决了。",
        "pinyin": "Suízhe shíjiān de tuīyí, wèntí mànmàn jiějué le.",
        "vi": "Theo thời gian trôi qua, vấn đề dần được giải quyết.",
        "highlight": "随着"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-suizhe-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Cùng với sự phát triển kinh tế, thành phố ngày càng lớn.”",
        "tokens": [
          "经济的",
          "大",
          "城市",
          "越来越",
          "随着",
          "发展"
        ],
        "correctOrder": [
          "随着",
          "经济的",
          "发展",
          "城市",
          "越来越",
          "大"
        ],
        "answerPinyin": "Suízhe jīngjì de fāzhǎn chéngshì yuè lái yuè dà.",
        "answerVi": "Cùng với sự phát triển kinh tế, thành phố ngày càng lớn.",
        "explanation": "随着 + danh ngữ đứng đầu câu."
      },
      {
        "id": "hsk4-suizhe-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___社会的发展，人们越来越重视健康。",
        "options": [
          "随着",
          "通过",
          "按照",
          "关于"
        ],
        "correctOption": "随着",
        "answerPinyin": "Suízhe shèhuì de fāzhǎn, rénmen yuè lái yuè zhòngshì jiànkāng.",
        "answerVi": "Cùng với sự phát triển xã hội, người ta ngày càng coi trọng sức khỏe.",
        "explanation": "Thay đổi kéo theo thay đổi → 随着."
      }
    ]
  },
  {
    "id": "hsk4-tongguo-anzhao",
    "hsk": 4,
    "category": "Cấu trúc cơ bản",
    "title": "Thông qua & Theo: 通过 (tōngguò) · 按照 (ànzhào) · 根据 (gēnjù)",
    "pattern": "通过 + Cách thức, … · 按照 / 根据 + Quy định, kế hoạch, …",
    "summary": "通过 = thông qua (phương tiện, cách làm): 通过努力. 按照 = theo, làm đúng như (quy định, kế hoạch). 根据 = căn cứ vào (số liệu, tình hình) để đưa ra kết luận.",
    "vnTrap": {
      "wrong": "通过计划，我们明天出发。",
      "right": "按照计划，我们明天出发。",
      "reason": "Làm theo kế hoạch → 按照 (hoặc 根据). 通过 nhấn vào cách thức để đạt được kết quả."
    },
    "examples": [
      {
        "hanzi": "通过这次比赛，我认识了很多朋友。",
        "pinyin": "Tōngguò zhè cì bǐsài, wǒ rènshi le hěn duō péngyou.",
        "vi": "Thông qua cuộc thi này, tôi quen được nhiều bạn.",
        "highlight": "通过"
      },
      {
        "hanzi": "请按照顺序排队。",
        "pinyin": "Qǐng ànzhào shùnxù páiduì.",
        "vi": "Xin xếp hàng theo thứ tự.",
        "highlight": "按照"
      },
      {
        "hanzi": "根据天气预报，明天有雨。",
        "pinyin": "Gēnjù tiānqì yùbào, míngtiān yǒu yǔ.",
        "vi": "Theo dự báo thời tiết, ngày mai có mưa.",
        "highlight": "根据"
      },
      {
        "hanzi": "通过努力，他终于考上了大学。",
        "pinyin": "Tōngguò nǔlì, tā zhōngyú kǎo shàng le dàxué.",
        "vi": "Nhờ nỗ lực, cuối cùng anh ấy đã đỗ đại học.",
        "highlight": "通过"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-tongguo-anzhao-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Chúng tôi đã làm xong bài tập theo yêu cầu của thầy.”",
        "tokens": [
          "的",
          "完成",
          "要求",
          "作业",
          "了",
          "我们",
          "按照",
          "老师"
        ],
        "correctOrder": [
          "我们",
          "按照",
          "老师",
          "的",
          "要求",
          "完成",
          "了",
          "作业"
        ],
        "answerPinyin": "Wǒmen ànzhào lǎoshī de yāoqiú wánchéng le zuòyè.",
        "answerVi": "Chúng tôi đã làm xong bài tập theo yêu cầu của thầy.",
        "explanation": "按照 + yêu cầu."
      },
      {
        "id": "hsk4-tongguo-anzhao-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___调查，大部分学生每天上网两个小时以上。",
        "options": [
          "根据",
          "通过",
          "随着",
          "对于"
        ],
        "correctOption": "根据",
        "answerPinyin": "Gēnjù diàochá, dà bùfen xuésheng měi tiān shàngwǎng liǎng gè xiǎoshí yǐshàng.",
        "answerVi": "Theo điều tra, phần lớn học sinh lên mạng hơn hai tiếng mỗi ngày.",
        "explanation": "Căn cứ số liệu → 根据."
      }
    ]
  },
  {
    "id": "hsk4-yidan",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Một khi: 一旦 (yídàn) … 就 …",
    "pattern": "一旦 + Điều kiện (chưa chắc xảy ra), 就 + Hậu quả",
    "summary": "一旦 nói “một khi (lỡ) xảy ra” thì kéo theo kết quả, thường là kết quả nghiêm trọng hoặc khó đảo ngược. Vế sau hay có 就.",
    "vnTrap": {
      "wrong": "一旦你有时间，来我家玩儿吧。",
      "right": "你有时间的话，来我家玩儿吧。",
      "reason": "一旦 nhấn mạnh hậu quả quan trọng; lời mời bình thường dùng …的话 hoặc 如果."
    },
    "examples": [
      {
        "hanzi": "一旦失去信任，就很难再找回来。",
        "pinyin": "Yídàn shīqù xìnrèn, jiù hěn nán zài zhǎo huílái.",
        "vi": "Một khi đánh mất niềm tin thì rất khó lấy lại.",
        "highlight": "一旦…就"
      },
      {
        "hanzi": "一旦决定了，就不要轻易改变。",
        "pinyin": "Yídàn juédìng le, jiù búyào qīngyì gǎibiàn.",
        "vi": "Một khi đã quyết thì đừng dễ dàng thay đổi.",
        "highlight": "一旦…就"
      },
      {
        "hanzi": "这种病一旦发现得晚，就很难治。",
        "pinyin": "Zhè zhǒng bìng yídàn fāxiàn de wǎn, jiù hěn nán zhì.",
        "vi": "Loại bệnh này một khi phát hiện muộn thì rất khó chữa.",
        "highlight": "一旦…就"
      },
      {
        "hanzi": "一旦养成习惯，就很难改。",
        "pinyin": "Yídàn yǎngchéng xíguàn, jiù hěn nán gǎi.",
        "vi": "Một khi đã thành thói quen thì rất khó sửa.",
        "highlight": "一旦…就"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-yidan-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Một khi có vấn đề thì báo tôi ngay.”",
        "tokens": [
          "了",
          "就",
          "告诉",
          "问题",
          "马上",
          "一旦",
          "我",
          "出"
        ],
        "correctOrder": [
          "一旦",
          "出",
          "了",
          "问题",
          "就",
          "马上",
          "告诉",
          "我"
        ],
        "answerPinyin": "Yídàn chū le wèntí jiù mǎshàng gàosu wǒ.",
        "answerVi": "Một khi có vấn đề thì báo tôi ngay.",
        "explanation": "一旦 + điều kiện, 就 + hành động."
      },
      {
        "id": "hsk4-yidan-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "___错过这次机会，就要再等一年。",
        "options": [
          "一旦",
          "尽管",
          "虽然",
          "不管"
        ],
        "correctOption": "一旦",
        "answerPinyin": "Yídàn cuòguò zhè cì jīhuì, jiù yào zài děng yì nián.",
        "answerVi": "Một khi lỡ cơ hội này thì phải đợi thêm một năm.",
        "explanation": "Một khi… thì… → 一旦…就."
      }
    ]
  },
  {
    "id": "hsk4-napa",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Cho dù, dẫu: 哪怕 (nǎpà) … 也 …",
    "pattern": "哪怕 + Giả thiết (thường cực đoan), 也 / 都 + Quyết tâm",
    "summary": "哪怕 gần nghĩa 即使 nhưng mang sắc thái khẩu ngữ và quyết tâm mạnh: 哪怕再难，我也要试一试. Vế sau bắt buộc có 也 hoặc 都.",
    "vnTrap": {
      "wrong": "哪怕下大雨，我去。",
      "right": "哪怕下大雨，我也去。",
      "reason": "Vế sau của 哪怕 phải có 也/都."
    },
    "examples": [
      {
        "hanzi": "哪怕只有一点儿希望，我们也不放弃。",
        "pinyin": "Nǎpà zhǐyǒu yìdiǎnr xīwàng, wǒmen yě bú fàngqì.",
        "vi": "Dù chỉ còn chút hy vọng, chúng ta cũng không bỏ cuộc.",
        "highlight": "哪怕…也"
      },
      {
        "hanzi": "哪怕再忙，他每天也给妈妈打电话。",
        "pinyin": "Nǎpà zài máng, tā měi tiān yě gěi māma dǎdiànhuà.",
        "vi": "Dù bận đến đâu, ngày nào anh ấy cũng gọi cho mẹ.",
        "highlight": "哪怕…也"
      },
      {
        "hanzi": "哪怕失败了，也是一次好经验。",
        "pinyin": "Nǎpà shībài le, yě shì yí cì hǎo jīngyàn.",
        "vi": "Dẫu có thất bại thì cũng là một kinh nghiệm tốt.",
        "highlight": "哪怕…也"
      },
      {
        "hanzi": "哪怕走路去，我也要去。",
        "pinyin": "Nǎpà zǒulù qù, wǒ yě yào qù.",
        "vi": "Dù phải đi bộ, tôi cũng sẽ đi.",
        "highlight": "哪怕…也"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-napa-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Dù rất đắt tôi cũng muốn mua.”",
        "tokens": [
          "很",
          "也",
          "哪怕",
          "我",
          "要",
          "买",
          "贵"
        ],
        "correctOrder": [
          "哪怕",
          "很",
          "贵",
          "我",
          "也",
          "要",
          "买"
        ],
        "answerPinyin": "Nǎpà hěn guì wǒ yě yào mǎi.",
        "answerVi": "Dù rất đắt tôi cũng muốn mua.",
        "explanation": "哪怕 + giả thiết, 也 + quyết tâm."
      },
      {
        "id": "hsk4-napa-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "哪怕大家都反对，他___要这样做。",
        "options": [
          "也",
          "就",
          "才",
          "还是"
        ],
        "correctOption": "也",
        "answerPinyin": "Nǎpà dàjiā dōu fǎnduì, tā yě yào zhèyàng zuò.",
        "answerVi": "Dù mọi người đều phản đối, anh ấy vẫn muốn làm như vậy.",
        "explanation": "哪怕…也…."
      }
    ]
  },
  {
    "id": "hsk4-kongpa",
    "hsk": 4,
    "category": "Lượng từ & Phó từ",
    "title": "E rằng, chắc là: 恐怕 (kǒngpà) · 也许 (yěxǔ) · 大概 (dàgài)",
    "pattern": "恐怕 / 也许 / 大概 + Phán đoán",
    "summary": "Ba từ đều là phỏng đoán. 恐怕 = e rằng, thường cho điều không mong muốn: 恐怕来不及了. 也许 = có lẽ (trung tính). 大概 = khoảng, đại khái (cả số lượng lẫn phán đoán).",
    "vnTrap": {
      "wrong": "恐怕他明天能来参加我的生日会，太好了！",
      "right": "也许他明天能来参加我的生日会，太好了！",
      "reason": "恐怕 mang sắc thái lo lắng, không hợp tin vui."
    },
    "examples": [
      {
        "hanzi": "恐怕我今天去不了了。",
        "pinyin": "Kǒngpà wǒ jīntiān qù bu liǎo le.",
        "vi": "E rằng hôm nay tôi không đi được rồi.",
        "highlight": "恐怕"
      },
      {
        "hanzi": "他也许已经回家了。",
        "pinyin": "Tā yěxǔ yǐjīng huí jiā le.",
        "vi": "Có lẽ anh ấy đã về nhà rồi.",
        "highlight": "也许"
      },
      {
        "hanzi": "从这儿到机场大概要一个小时。",
        "pinyin": "Cóng zhèr dào jīchǎng dàgài yào yí gè xiǎoshí.",
        "vi": "Từ đây đến sân bay mất khoảng một tiếng.",
        "highlight": "大概"
      },
      {
        "hanzi": "天这么黑，恐怕要下雨了。",
        "pinyin": "Tiān zhème hēi, kǒngpà yào xiàyǔ le.",
        "vi": "Trời tối thế này, e là sắp mưa rồi.",
        "highlight": "恐怕"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-kongpa-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “E rằng anh ấy sẽ không đồng ý đâu.”",
        "tokens": [
          "他",
          "同意",
          "不会",
          "的",
          "恐怕"
        ],
        "correctOrder": [
          "恐怕",
          "他",
          "不会",
          "同意",
          "的"
        ],
        "answerPinyin": "Kǒngpà tā bú huì tóngyì de.",
        "answerVi": "E rằng anh ấy sẽ không đồng ý đâu.",
        "explanation": "恐怕 + phán đoán không mong muốn."
      },
      {
        "id": "hsk4-kongpa-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "已经十点了，___赶不上最后一班车了。",
        "options": [
          "恐怕",
          "大概",
          "终于",
          "难道"
        ],
        "correctOption": "恐怕",
        "answerPinyin": "Yǐjīng shí diǎn le, kǒngpà gǎnbushàng zuìhòu yì bān chē le.",
        "answerVi": "Đã mười giờ rồi, e rằng không kịp chuyến xe cuối.",
        "explanation": "Phỏng đoán điều không mong muốn → 恐怕."
      }
    ]
  },
  {
    "id": "hsk4-er-conj",
    "hsk": 4,
    "category": "Câu phức & Liên từ",
    "title": "Mà, còn: 而 (ér) — nối tương phản & 而是",
    "pattern": "A, 而 B (tương phản) · 不是 A, 而是 B",
    "summary": "而 trong văn viết nối hai vế tương phản: 南方温暖，而北方寒冷. 不是…而是… phủ định A, khẳng định B: 不是我不想去，而是没时间.",
    "vnTrap": {
      "wrong": "不是我不想去，但是没有时间。",
      "right": "不是我不想去，而是没有时间。",
      "reason": "不是 A 而是 B là cặp cố định, không thay 而是 bằng 但是."
    },
    "examples": [
      {
        "hanzi": "他不是老师，而是学生。",
        "pinyin": "Tā bú shì lǎoshī, ér shì xuésheng.",
        "vi": "Anh ấy không phải giáo viên mà là học sinh.",
        "highlight": "不是…而是"
      },
      {
        "hanzi": "南方的冬天很暖和，而北方很冷。",
        "pinyin": "Nánfāng de dōngtiān hěn nuǎnhuo, ér běifāng hěn lěng.",
        "vi": "Mùa đông miền Nam ấm, còn miền Bắc rất lạnh.",
        "highlight": "而"
      },
      {
        "hanzi": "成功不是靠运气，而是靠努力。",
        "pinyin": "Chénggōng bú shì kào yùnqi, ér shì kào nǔlì.",
        "vi": "Thành công không dựa vào may mắn mà dựa vào nỗ lực.",
        "highlight": "不是…而是"
      },
      {
        "hanzi": "我们要多做实事，而不是只说空话。",
        "pinyin": "Wǒmen yào duō zuò shíshì, ér bú shì zhǐ shuō kōnghuà.",
        "vi": "Chúng ta phải làm nhiều việc thực tế, chứ không chỉ nói suông.",
        "highlight": "而不是"
      }
    ],
    "exercises": [
      {
        "id": "hsk4-er-conj-1",
        "type": "reorder",
        "prompt": "Ghép thành câu: “Vấn đề không phải là tiền mà là thời gian.”",
        "tokens": [
          "时间",
          "钱",
          "问题",
          "不是",
          "而是"
        ],
        "correctOrder": [
          "问题",
          "不是",
          "钱",
          "而是",
          "时间"
        ],
        "answerPinyin": "Wèntí bú shì qián ér shì shíjiān.",
        "answerVi": "Vấn đề không phải là tiền mà là thời gian.",
        "explanation": "不是 A 而是 B."
      },
      {
        "id": "hsk4-er-conj-2",
        "type": "fill",
        "prompt": "Chọn từ điền vào chỗ trống:",
        "sentenceWithBlank": "他不是不想帮你，___是帮不了。",
        "options": [
          "而",
          "但",
          "可",
          "就"
        ],
        "correctOption": "而",
        "answerPinyin": "Tā bú shì bù xiǎng bāng nǐ, ér shì bāng bu liǎo.",
        "answerVi": "Anh ấy không phải không muốn giúp bạn, mà là không giúp được.",
        "explanation": "不是…而是…."
      }
    ]
  },
];
