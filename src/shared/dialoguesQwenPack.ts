import type { InteractiveDialogue } from "./pronunciationDialogues";

/**
 * 18 tình huống đối đáp 2 chiều thực chiến do Qwen 3.5 9B biên soạn (6 HSK 1 + 6 HSK 2 + 6 HSK 3).
 */
export const QWEN_EXTRA_DIALOGUES: InteractiveDialogue[] = [
  {
    "id": "dlg-q-h1-1",
    "hsk": 1,
    "topic": "Mua sắm",
    "icon": "🛍️",
    "title": "Mua quần áo ở cửa hàng",
    "subtitle": "Hỏi giá và chọn kích cỡ cơ bản",
    "roleA": {
      "name": "Nhân viên",
      "gender": "female"
    },
    "roleB": {
      "name": "Khách hàng",
      "gender": "male"
    },
    "cultureNote": "Khi mua sắm ở Trung Quốc, nhân viên thường hỏi 'Cần size bao nhiêu?' thay vì chỉ hỏi giá, để tiết kiệm thời gian cho cả hai bên.",
    "turns": [
      {
        "id": "dlg-q-h1-1-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，请问你想买什么？",
        "pinyin": "Nǐ hǎo, qǐngwèn nǐ xiǎng mǎi shénme?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "qǐng",
          "wèn",
          "nǐ",
          "xiǎng",
          "mǎi",
          "shén",
          "me"
        ],
        "vietnamese": "Xin chào, xin hỏi bạn muốn mua gì?",
        "tip": "Phân tách từ 'qǐngwèn' thành hai âm tiết riêng biệt khi đọc."
      },
      {
        "id": "dlg-q-h1-1-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我想买一件 T 恤。",
        "pinyin": "Wǒ xiǎng mǎi yī jiàn T xù.",
        "syllablePinyins": [
          "Wǒ",
          "xiǎng",
          "mǎi",
          "yī",
          "jiàn",
          "T"
        ],
        "vietnamese": "Tôi muốn mua một chiếc áo thun.",
        "tip": "Đọc 'xù' giống như chữ 'cú' trong tiếng Việt nhưng giọng hơi ngang."
      },
      {
        "id": "dlg-q-h1-1-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "这件 T 恤多少钱？",
        "pinyin": "Zhè jiàn T xù duōshǎo qián?",
        "syllablePinyins": [
          "Zhè",
          "jiàn",
          "T",
          "xù",
          "duōshǎo",
          "qián"
        ],
        "vietnamese": "Chiếc áo thun này bao nhiêu tiền?",
        "tip": "Nhấn mạnh vào âm 'duō' (thanh ngang) và 'shǎo' (thanh ngã)."
      },
      {
        "id": "dlg-q-h1-1-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "多少钱？我要 L 码。",
        "pinyin": "Duōshǎo qián? Wǒ yào L mǎ.",
        "syllablePinyins": [
          "Duōshǎo",
          "qián",
          "Wǒ",
          "yào",
          "L",
          "mǎ"
        ],
        "vietnamese": "Bao nhiêu tiền? Tôi muốn size L.",
        "tip": "Từ 'mǎ' (mã) đọc giống như chữ 'mã' trong tiếng Việt."
      },
      {
        "id": "dlg-q-h1-1-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "L 码这件 T 恤是五十元。",
        "pinyin": "L mǎ zhè jiàn T xù shì wǔshí yuán.",
        "syllablePinyins": [
          "L",
          "mǎ",
          "zhè",
          "jiàn",
          "T",
          "xù",
          "shì",
          "wǔshí"
        ],
        "vietnamese": "Size L chiếc áo thun này là 50 nhân dân tệ.",
        "tip": "Số '50' đọc nhanh thành 'wǔshí', không tách rời quá nhiều."
      },
      {
        "id": "dlg-q-h1-1-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，给我拿一件 L 码的。",
        "pinyin": "Hǎo de, gěi wǒ ná yī jiàn L mǎ de.",
        "syllablePinyins": [
          "Hǎo",
          "de",
          "gěi",
          "wǒ",
          "ná",
          "yī",
          "jiàn",
          "L",
          "mǎ"
        ],
        "vietnamese": "Được rồi, lấy cho tôi một chiếc size L.",
        "tip": "Từ 'gěi' (cho) đọc nhẹ và nhanh, giọng hơi lên cao ở cuối câu."
      }
    ]
  },
  {
    "id": "dlg-q-h1-2",
    "hsk": 1,
    "topic": "Hỏi đường",
    "icon": "🗺️",
    "title": "Hỏi đường đi ga tàu điện",
    "subtitle": "Hỏi hướng rẽ trái, rẽ phải, đi thẳng",
    "roleA": {
      "name": "Người qua đường",
      "gender": "female"
    },
    "roleB": {
      "name": "Du khách",
      "gender": "male"
    },
    "cultureNote": "Khi hỏi đường ở Trung Quốc, hãy thêm từ '请问' (Xin lỗi/Xin hỏi) để thể hiện sự tôn trọng và lịch sự trước khi đặt câu hỏi.",
    "turns": [
      {
        "id": "dlg-q-h1-2-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，请问去火车站怎么走？",
        "pinyin": "Nǐ hǎo, qǐngwèn qù huǒchēzhàn zěnme zǒu?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "qǐng",
          "wèn",
          "qù",
          "huǒ",
          "chē",
          "zhàn",
          "zěn",
          "me",
          "zǒu"
        ],
        "vietnamese": "Xin chào, xin hỏi làm sao để đi đến ga tàu điện?",
        "tip": "Từ '怎么走' (zěnme zǒu) nghĩa là 'làm sao đi'."
      },
      {
        "id": "dlg-q-h1-2-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "往前走，然后右转。",
        "pinyin": "Wǎng qián zǒu, ránhòu yòu zhuǎn.",
        "syllablePinyins": [
          "xiàng",
          "qián",
          "zǒu",
          "rán",
          "hòu",
          "yòu",
          "zhuǎn"
        ],
        "vietnamese": "Đi thẳng trước, sau đó rẽ phải.",
        "tip": "'往前走' (xiàng qián zǒu) nghĩa là 'đi thẳng về phía trước'."
      },
      {
        "id": "dlg-q-h1-2-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好，谢谢。",
        "pinyin": "Hǎo, xièxie.",
        "syllablePinyins": [
          "hǎo",
          "xiè",
          "xie"
        ],
        "vietnamese": "Được rồi, cảm ơn.",
        "tip": "'谢谢' (xièxie) là cách nói 'cảm ơn' phổ biến nhất."
      },
      {
        "id": "dlg-q-h1-2-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "不客气。",
        "pinyin": "Bù kèqì.",
        "syllablePinyins": [
          "bù",
          "kè",
          "qì"
        ],
        "vietnamese": "Không có gì, đừng khách khí.",
        "tip": "'不客气' (bù kèqì) dùng để đáp lại lời cảm ơn."
      },
      {
        "id": "dlg-q-h1-2-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "那左边有地铁站吗？",
        "pinyin": "Nà zuǒbiān yǒu dìtiězhàn ma?",
        "syllablePinyins": [
          "nà",
          "zuǒ",
          "biān",
          "yǒu",
          "dì",
          "tiě",
          "zhàn",
          "ma"
        ],
        "vietnamese": "Vậy bên trái có ga tàu điện ngầm không?",
        "tip": "'左边' (zuǒbiān) nghĩa là 'bên trái'."
      },
      {
        "id": "dlg-q-h1-2-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "有，直走就是。",
        "pinyin": "Yǒu, zhízǒu jiùshì.",
        "syllablePinyins": [
          "yǒu",
          "zhí",
          "zǒu",
          "jiù",
          "shì"
        ],
        "vietnamese": "Có, đi thẳng là đến rồi.",
        "tip": "'直走' (zhízǒu) nghĩa là 'đi thẳng không rẽ'."
      }
    ]
  },
  {
    "id": "dlg-q-h1-3",
    "hsk": 1,
    "topic": "Gia đình",
    "icon": "👨‍👩‍👧",
    "title": "Giới thiệu ảnh gia đình",
    "subtitle": "Kể về bố mẹ, anh chị em và nghề nghiệp",
    "roleA": {
      "name": "Bạn Trung Quốc",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Khi giới thiệu gia đình ở Trung Quốc, người ta thường nhấn mạnh vào nghề nghiệp và tính cách của từng thành viên để thể hiện sự hòa thuận.",
    "turns": [
      {
        "id": "dlg-q-h1-3-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，这是我家人的照片。",
        "pinyin": "Nǐ hǎo, zhè shì wǒ jiārén de zhàopiàn.",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "zhè",
          "shì",
          "wǒ",
          "jiā",
          "rén",
          "de",
          "zhào",
          "piàn"
        ],
        "vietnamese": "Xin chào, đây là ảnh của gia đình tôi.",
        "tip": "Từ 'jiārén' (gia nhân) đọc nhẹ ở cuối âm tiết."
      },
      {
        "id": "dlg-q-h1-3-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "你好，照片里的人是谁呀？",
        "pinyin": "Nǐ hǎo, zhàopiàn lǐ de rén shì shéi ya?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "zhào",
          "piàn",
          "lǐ",
          "de",
          "rén",
          "shì",
          "shéi",
          "ya"
        ],
        "vietnamese": "Xin chào, người trong ảnh là ai vậy?",
        "tip": "Phát âm 'ya' ở cuối câu hỏi mang sắc thái thân thiện."
      },
      {
        "id": "dlg-q-h1-3-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "这是我的爸爸和妈妈。",
        "pinyin": "Zhè shì wǒ de bàba hé māma.",
        "syllablePinyins": [
          "zhè",
          "shì",
          "wǒ",
          "de",
          "bà",
          "ba",
          "hé",
          "mā",
          "ma"
        ],
        "vietnamese": "Đây là bố và mẹ tôi.",
        "tip": "Đọc 'bà ba' và 'mā ma' với thanh ngang nhẹ ở âm cuối."
      },
      {
        "id": "dlg-q-h1-3-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "他们做什么工作？",
        "pinyin": "Tāmen zuò shénme gōngzuò?",
        "syllablePinyins": [
          "tā",
          "men",
          "zuò",
          "shén",
          "me",
          "gōng",
          "zuò"
        ],
        "vietnamese": "Họ làm nghề gì?",
        "tip": "Nhấn mạnh vào từ 'shén me' khi hỏi về nội dung."
      },
      {
        "id": "dlg-q-h1-3-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "爸爸是医生，妈妈是老师。",
        "pinyin": "Bàba shì yīshēng, māma shì lǎoshī.",
        "syllablePinyins": [
          "bà",
          "ba",
          "shì",
          "yī",
          "shēng",
          "mā",
          "ma",
          "shì",
          "lǎo",
          "shī"
        ],
        "vietnamese": "Bố là bác sĩ, mẹ là giáo viên.",
        "tip": "Đọc từ 'yī shēng' và 'lǎo shī' rõ ràng để phân biệt danh xưng."
      },
      {
        "id": "dlg-q-h1-3-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "你们家里还有兄弟姐妹吗？",
        "pinyin": "Nǐmen jiālǐ hái yǒu xiōngdì jiěmèi ma?",
        "syllablePinyins": [
          "nǐ",
          "men",
          "jiā",
          "lǐ",
          "hái",
          "yǒu",
          "xiōng",
          "dì",
          "jiě",
          "mèi",
          "ma"
        ],
        "vietnamese": "Gia đình các bạn còn có anh chị em trai gái không?",
        "tip": "Đọc cụm 'xiōng dì jiě mèi' đều đặn, không bỏ âm cuối."
      }
    ]
  },
  {
    "id": "dlg-q-h1-4",
    "hsk": 1,
    "topic": "Thời gian",
    "icon": "⏰",
    "title": "Hẹn giờ đi ăn trưa",
    "subtitle": "Hỏi mấy giờ gặp nhau và đi ăn ở đâu",
    "roleA": {
      "name": "Đồng nghiệp",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Ở Trung Quốc, khi hẹn giờ đi ăn trưa, người ta thường dùng cụm từ '吃午饭' (ăn cơm trưa) và hỏi '什么时候' (khi nào), đồng thời gợi ý địa điểm cụ thể như '公司楼下' (dưới chân công ty) để tiện lợi.",
    "turns": [
      {
        "id": "dlg-q-h1-4-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，中午想吃什么？",
        "pinyin": "Nǐ hǎo, zhōngwǔ xiǎng chī shénme?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "zhōng",
          "wǔ",
          "xiǎng",
          "chī",
          "shén",
          "me"
        ],
        "vietnamese": "Xin chào, trưa nay muốn ăn gì?",
        "tip": "Tách 'zhōngwǔ' thành 2 âm tiết: zhōng - wǔ."
      },
      {
        "id": "dlg-q-h1-4-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我饿了，想去吃面。",
        "pinyin": "Wǒ è le, xiǎng qù chī miàn.",
        "syllablePinyins": [
          "wǒ",
          "è",
          "le",
          "xiǎng",
          "qù",
          "chī",
          "miàn"
        ],
        "vietnamese": "Tôi đói rồi, muốn đi ăn mì.",
        "tip": "Phát âm 'miàn' nhẹ ở cuối câu."
      },
      {
        "id": "dlg-q-h1-4-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "那几点见面？",
        "pinyin": "Nà jǐ diǎn jiàn miàn?",
        "syllablePinyins": [
          "nà",
          "jǐ",
          "diǎn",
          "jiàn",
          "miàn"
        ],
        "vietnamese": "Vậy mấy giờ gặp nhau?",
        "tip": "'Jǐ' (mấy) đọc hơi nặng ở cuối."
      },
      {
        "id": "dlg-q-h1-4-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "十二点吧，然后去吃饭。",
        "pinyin": "Shí èr diǎn ba, ránhòu qù chī fàn.",
        "syllablePinyins": [
          "shí",
          "èr",
          "diǎn",
          "ba",
          "rán",
          "hòu",
          "qù",
          "chī",
          "fàn"
        ],
        "vietnamese": "Mười hai giờ nhé, sau đó đi ăn cơm.",
        "tip": "'Ba' (nhé) đọc rất nhẹ và nhanh."
      },
      {
        "id": "dlg-q-h1-4-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，去公司楼下那家面馆。",
        "pinyin": "Hǎo de, qù gōngsī lóuxià nà jiā miànguǎn.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "qù",
          "gōng",
          "sī",
          "lóu",
          "xià",
          "nà",
          "jiā",
          "miàn",
          "guǎn"
        ],
        "vietnamese": "Được rồi, đi quán mì dưới chân công ty kia.",
        "tip": "'Miànguǎn' (quán mì) đọc liền mạch."
      },
      {
        "id": "dlg-q-h1-4-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "行，那十二点见。",
        "pinyin": "Xíng, nà shí èr diǎn jiàn.",
        "syllablePinyins": [
          "xíng",
          "nà",
          "shí",
          "èr",
          "diǎn",
          "jiàn"
        ],
        "vietnamese": "Được, vậy mười hai giờ gặp nhau.",
        "tip": "'Xíng' (được) đọc ngắn gọn."
      }
    ]
  },
  {
    "id": "dlg-q-h1-5",
    "hsk": 1,
    "topic": "Học tập",
    "icon": "📚",
    "title": "Hỏi bài tập tiếng Trung",
    "subtitle": "Hỏi chữ này đọc thế nào và nghĩa là gì",
    "roleA": {
      "name": "Bạn cùng lớp",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Khi hỏi bạn bè về cách đọc hay nghĩa của từ, người Trung Quốc thường dùng '这个字怎么读？' (chữ này đọc thế nào?) hoặc '是什么意思？' (ý nghĩa là gì?), tránh dùng các câu quá trang trọng như trong cửa hàng.",
    "turns": [
      {
        "id": "dlg-q-h1-5-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，这道题的‘苹果’怎么读？",
        "pinyin": "Nǐ hǎo, zhè dào tí de píngguǒ zěnme dú?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "zhè",
          "dào",
          "tí",
          "de",
          "píng",
          "guǒ",
          "zěn",
          "me",
          "dú"
        ],
        "vietnamese": "Xin chào, chữ 'quả táo' trong đề bài này đọc thế nào?",
        "tip": "Phát âm 'ping' nhẹ đầu lưỡi, 'guo' tròn môi."
      },
      {
        "id": "dlg-q-h1-5-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "它读 píng guǒ，意思是水果里的一种。",
        "pinyin": "Tā dú píng guǒ, yìsi shì shuǐguǒ lǐ de yī zhǒng.",
        "syllablePinyins": [
          "Tā",
          "dú",
          "píng",
          "guǒ",
          "yìsi",
          "shì",
          "shuǐguǒ",
          "lǐ",
          "de",
          "yī",
          "zhǒng"
        ],
        "vietnamese": "Nó đọc là píng guǒ, có nghĩa là một loại trong trái cây.",
        "tip": "Từ 'píng' và 'guǒ' đều không bật hơi."
      },
      {
        "id": "dlg-q-h1-5-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "那‘学生’这个词呢？",
        "pinyin": "Nà “xuésheng” zhège cí ne?",
        "syllablePinyins": [
          "nà",
          "xué",
          "shēng",
          "nà",
          "ge",
          "cí",
          "ne"
        ],
        "vietnamese": "Còn từ 'học sinh' thì sao?",
        "tip": "Lưu ý thanh điệu: xué (2), sheng (1)."
      },
      {
        "id": "dlg-q-h1-5-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "读 xué shēng，意思是正在上学的人。",
        "pinyin": "Dú xué shēng, yìsi shì zhèngzài shàngxué de rén.",
        "syllablePinyins": [
          "Dú",
          "xué",
          "shēng",
          "yìsi",
          "shì",
          "zhèngzài",
          "shàngxué",
          "de",
          "rén",
          "Dú"
        ],
        "vietnamese": "Đọc là xué shēng, có nghĩa là người đang đi học.",
        "tip": "Từ 'zheng' và 'zai' đều không bật hơi."
      },
      {
        "id": "dlg-q-h1-5-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "明白了，谢谢你的帮助！",
        "pinyin": "Míngbáile, xièxie nǐ de bāngzhù!",
        "syllablePinyins": [
          "míng",
          "bai",
          "le",
          "xiè",
          "xie",
          "nǐ",
          "de",
          "bāng",
          "zhù"
        ],
        "vietnamese": "Hiểu rồi, cảm ơn sự giúp đỡ của bạn!",
        "tip": "Phát âm 'ming' rõ ràng, 'bai' nhẹ đi."
      },
      {
        "id": "dlg-q-h1-5-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "不客气，我们一起加油！",
        "pinyin": "Bù kèqì, wǒmen yīqǐ jiāyóu!",
        "syllablePinyins": [
          "bù",
          "kè",
          "qì",
          "wǒ",
          "men",
          "yī",
          "qǐ",
          "jiā",
          "yóu"
        ],
        "vietnamese": "Không có gì, chúng ta cùng cố gắng nhé!",
        "tip": "Từ 'bu' và 'ke' đều không bật hơi."
      }
    ]
  },
  {
    "id": "dlg-q-h1-6",
    "hsk": 1,
    "topic": "Thời tiết",
    "icon": "☀️",
    "title": "Hỏi thăm thời tiết hôm nay",
    "subtitle": "Nói về nắng mưa và mặc quần áo",
    "roleA": {
      "name": "Bạn thân",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Tại Trung Quốc, khi hỏi thăm thời tiết để đề xuất mặc đồ, người ta thường dùng cấu trúc '今天...吗' (Hôm nay... không?) kèm theo lời khuyên cụ thể như '穿外套吧' (Hãy mặc áo khoác đi).",
    "turns": [
      {
        "id": "dlg-q-h1-6-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "今天天气怎么样？",
        "pinyin": "Jīntiān tiānqì zěnmeyàng?",
        "syllablePinyins": [
          "jīn",
          "tiān",
          "tiān",
          "qì",
          "zěn",
          "me",
          "yàng"
        ],
        "vietnamese": "Hôm nay thời tiết thế nào?",
        "tip": "Đọc 'zěnme' là 'làm sao', 'yàng' là 'thế nào'."
      },
      {
        "id": "dlg-q-h1-6-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "今天很热，有太阳。",
        "pinyin": "Jīntiān hěn rè, yǒu tàiyáng.",
        "syllablePinyins": [
          "jīn",
          "tiān",
          "hěn",
          "rè",
          "yǒu",
          "tài",
          "yáng"
        ],
        "vietnamese": "Hôm nay rất nóng, có mặt trời.",
        "tip": "Nhấn giọng nặng vào 'hěn' (rất) và 'rè' (nóng)."
      },
      {
        "id": "dlg-q-h1-6-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "那你要穿短袖吗？",
        "pinyin": "Nà nǐ yào chuān duǎnxiù ma?",
        "syllablePinyins": [
          "nà",
          "nǐ",
          "yào",
          "chuǎn",
          "duǎn",
          "xù",
          "ma"
        ],
        "vietnamese": "Thì bạn có cần mặc áo ngắn tay không?",
        "tip": "'Duǎnxù' đọc nhanh giống 'đoạn xử', nghĩa là áo ngắn tay."
      },
      {
        "id": "dlg-q-h1-6-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "对，我要穿 T 恤。",
        "pinyin": "Duì, wǒ yào chuān T xù.",
        "syllablePinyins": [
          "Duì",
          "wǒ",
          "yào",
          "chuān",
          "T"
        ],
        "vietnamese": "Đúng, tôi muốn mặc áo thun.",
        "tip": "'Duì' đọc là 'duì' (đúng), 'xù' đọc gần giống 'xu'."
      },
      {
        "id": "dlg-q-h1-6-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好，别感冒了。",
        "pinyin": "Hǎo, bié gǎnmào le.",
        "syllablePinyins": [
          "hǎo",
          "bié",
          "gǎn",
          "mào",
          "le"
        ],
        "vietnamese": "Được, đừng bị cảm lạnh nhé.",
        "tip": "'Bié' đọc là 'biết' nhưng mang nghĩa cấm đoán nhẹ."
      },
      {
        "id": "dlg-q-h1-6-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，谢谢。",
        "pinyin": "Hǎo de, xièxie.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "xiè",
          "xiè"
        ],
        "vietnamese": "Vâng, cảm ơn.",
        "tip": "'Xiexie' đọc là 'xì-xì', giọng cuối câu hơi lên nhẹ."
      }
    ]
  },
  {
    "id": "dlg-q-h2-1",
    "hsk": 2,
    "topic": "Du lịch",
    "icon": "🏨",
    "title": "Nhận phòng khách sạn",
    "subtitle": "Đưa hộ chiếu, hỏi Wi-Fi và giờ ăn sáng",
    "roleA": {
      "name": "Lễ tân",
      "gender": "female"
    },
    "roleB": {
      "name": "Khách",
      "gender": "male"
    },
    "cultureNote": "Khi nhận phòng khách sạn ở Trung Quốc, lễ tân thường sẽ hỏi thêm về thời gian đến và đi để hỗ trợ tốt hơn cho bạn.",
    "turns": [
      {
        "id": "dlg-q-h2-1-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "您好，请出示您的护照。",
        "pinyin": "Nín hǎo, qǐng chūshì nín de hùzhào.",
        "syllablePinyins": [
          "nín",
          "hǎo",
          "qǐng",
          "chū",
          "shì",
          "nín",
          "de",
          "hù",
          "zhào"
        ],
        "vietnamese": "Xin chào, xin vui lòng xuất trình hộ chiếu của bạn.",
        "tip": "Chữ 'shì' đọc là 'xít', không phải 'sít'. Chữ 'zhào' đọc là 'chao'."
      },
      {
        "id": "dlg-q-h2-1-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，这是我的护照。请问房间号是多少？",
        "pinyin": "Hǎo de, zhè shì wǒ de hùzhào. Qǐngwèn fángjiān hào shì duōshǎo?",
        "syllablePinyins": [
          "hǎo",
          "de",
          "zhè",
          "shì",
          "wǒ",
          "de",
          "hù",
          "zhào",
          "qǐng",
          "wèn",
          "fáng",
          "jiān",
          "hào",
          "shì",
          "duō",
          "shǎo"
        ],
        "vietnamese": "Vâng, đây là hộ chiếu của tôi. Xin hỏi số phòng là bao nhiêu?",
        "tip": "Chữ 'qǐng' đọc nhẹ như 'xinh', chữ 'hào' đọc là 'hao'."
      },
      {
        "id": "dlg-q-h2-1-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "您的房间号是 305。这是房卡，请收好。",
        "pinyin": "Nín de fángjiān hào shì sāng líng wǔ. Zhè shì fángkǎ, qǐng shōu hǎo.",
        "syllablePinyins": [
          "Nín",
          "de",
          "fángjiān",
          "hào",
          "shì",
          "sāng",
          "líng",
          "wǔ",
          "Zhè",
          "shì",
          "fángkǎ",
          "qǐng",
          "shōu"
        ],
        "vietnamese": "Số phòng của bạn là 305. Đây là thẻ phòng, xin hãy giữ kỹ.",
        "tip": "Chữ 'sān' đọc là 'xan', chữ 'líng' đọc là 'ling'."
      },
      {
        "id": "dlg-q-h2-1-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "谢谢。请问 Wi-Fi 密码是多少？还有早餐几点开始？",
        "pinyin": "Xièxie. Qǐngwèn wī-wēi mìmǎ shì duōshǎo? Háiyǒu zǎocān jǐ diǎn kāishǐ?",
        "syllablePinyins": [
          "Xièxie",
          "Qǐngwèn",
          "wī",
          "wēi",
          "mìmǎ",
          "shì",
          "duōshǎo",
          "Háiyǒu",
          "zǎocān",
          "jǐ",
          "diǎn",
          "kāishǐ",
          "Xièxie",
          "Qǐngwèn",
          "wī",
          "wēi",
          "mìmǎ"
        ],
        "vietnamese": "Cảm ơn. Xin hỏi mật khẩu Wi-Fi là bao nhiêu? Ngoài ra bữa sáng bắt đầu lúc mấy giờ?",
        "tip": "Chữ 'wī' đọc là 'uy', chữ 'mì' đọc là 'mi'. Chữ 'cān' đọc là 'can'."
      },
      {
        "id": "dlg-q-h2-1-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "Wi-Fi 密码是 88665201。早餐从七点半开始，在二楼餐厅。",
        "pinyin": "Wī-wēi mìmǎ shì bā bā liù liù wǔ èr líng yī. Zǎocān cóng qī diǎn bàn kāishǐ, zài èr lóu cāntīng.",
        "syllablePinyins": [
          "Wī",
          "wēi",
          "mìmǎ",
          "shì",
          "bā",
          "bā",
          "liù",
          "liù",
          "wǔ",
          "èr",
          "líng",
          "yī",
          "Zǎocān",
          "cóng",
          "qī",
          "diǎn"
        ],
        "vietnamese": "Mật khẩu Wi-Fi là 88665201. Bữa sáng bắt đầu từ bảy giờ rưỡi, tại nhà hàng tầng hai.",
        "tip": "Chữ 'bàn' đọc là 'ban', chữ 'cóng' đọc là 'cong'."
      },
      {
        "id": "dlg-q-h2-1-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "明白了，谢谢您的帮助。",
        "pinyin": "Míngbai le, xièxie nín de bāngzhù.",
        "syllablePinyins": [
          "míng",
          "bai",
          "le",
          "xiè",
          "xie",
          "nín",
          "de",
          "bāng",
          "zhù"
        ],
        "vietnamese": "Rõ rồi, cảm ơn sự giúp đỡ của bạn.",
        "tip": "Chữ 'míng' đọc là 'ming', chữ 'bai' đọc là 'bay'. Chữ 'zhù' đọc là 'chu'."
      }
    ]
  },
  {
    "id": "dlg-q-h2-2",
    "hsk": 2,
    "topic": "Sức khỏe",
    "icon": "🩺",
    "title": "Đi khám cảm cúm ở phòng khám",
    "subtitle": "Kể triệu chứng sốt, ho và nghe dặn uống thuốc",
    "roleA": {
      "name": "Bác sĩ",
      "gender": "female"
    },
    "roleB": {
      "name": "Bệnh nhân",
      "gender": "male"
    },
    "cultureNote": "Khi đi khám bệnh ở Trung Quốc, bệnh nhân thường chủ động mô tả rõ triệu chứng và hỏi về giá tiền thuốc để chuẩn bị chi trả.",
    "turns": [
      {
        "id": "dlg-q-h2-2-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，哪里不舒服？",
        "pinyin": "Nǐ hǎo, nǎlǐ bù shūfu?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "nǎ",
          "lǐ",
          "bù",
          "shū",
          "fu"
        ],
        "vietnamese": "Xin chào, chỗ nào không khỏe?",
        "tip": "Tách 'nǎlǐ' thành 2 âm tiết và nhớ dấu sắc trên 'hǎo'."
      },
      {
        "id": "dlg-q-h2-2-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我发烧了，还咳嗽。",
        "pinyin": "Wǒ fā shāo le, hái ké sou.",
        "syllablePinyins": [
          "wǒ",
          "fā",
          "shāo",
          "le",
          "hái",
          "ké",
          "sou"
        ],
        "vietnamese": "Tôi bị sốt, còn ho nữa.",
        "tip": "Phát âm 'shāo' nhẹ đầu lưỡi và 'ké sou' nối liền."
      },
      {
        "id": "dlg-q-h2-2-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "量一下体温，有点高。",
        "pinyin": "Liáng yīxià tǐ wēn, yǒudiǎn gāo.",
        "syllablePinyins": [
          "liáng",
          "yī",
          "xià",
          "tǐ",
          "wēn",
          "yǒu",
          "diǎn",
          "gāo"
        ],
        "vietnamese": "Đo nhiệt độ một chút, hơi cao.",
        "tip": "Từ 'yǒudiǎn' (hơi) cần đọc nhanh và nối âm."
      },
      {
        "id": "dlg-q-h2-2-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "那吃什么药？",
        "pinyin": "Nà chī shénme yào?",
        "syllablePinyins": [
          "nà",
          "chī",
          "shén",
          "me",
          "yào"
        ],
        "vietnamese": "Thì uống thuốc gì?",
        "tip": "Phát âm 'shén' với dấu nặng và 'me' là thanh nhẹ."
      },
      {
        "id": "dlg-q-h2-2-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "吃感冒灵，多喝水。",
        "pinyin": "Chī gǎnmào líng, duō hē shuǐ.",
        "syllablePinyins": [
          "chī",
          "gǎn",
          "mào",
          "líng",
          "duō",
          "hē",
          "shuǐ"
        ],
        "vietnamese": "Uống cảm mạo linh, uống nhiều nước.",
        "tip": "Nhấn giọng vào 'gǎn' và 'líng', 'shuǐ' đọc rõ."
      },
      {
        "id": "dlg-q-h2-2-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，谢谢医生。",
        "pinyin": "Hǎo de, xièxie yī shēng.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "xiè",
          "xie",
          "yī",
          "shēng"
        ],
        "vietnamese": "Vâng, cảm ơn bác sĩ.",
        "tip": "'Xièxie' cần đọc gấp đôi âm tiết 'xie' nhẹ nhàng."
      }
    ]
  },
  {
    "id": "dlg-q-h2-3",
    "hsk": 2,
    "topic": "Ẩm thực",
    "icon": "🍜",
    "title": "Gọi món tại quán mì bò",
    "subtitle": "Chọn độ cay, ít hành và thanh toán mã QR",
    "roleA": {
      "name": "Chủ quán",
      "gender": "female"
    },
    "roleB": {
      "name": "Khách",
      "gender": "male"
    },
    "cultureNote": "Khi gọi món ở quán ăn Trung Quốc, bạn nên chỉ rõ độ cay và thành phần để tránh sai sót vì nhân viên thường hỏi nhanh.",
    "turns": [
      {
        "id": "dlg-q-h2-3-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，请问你想买什么？",
        "pinyin": "Nǐ hǎo, qǐngwèn nǐ xiǎng mǎi shénme?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "qǐng",
          "wèn",
          "nǐ",
          "xiǎng",
          "mǎi",
          "shén",
          "me"
        ],
        "vietnamese": "Xin chào, xin hỏi bạn muốn mua gì?",
        "tip": "Từ 'hǎo' đọc hơi nặng âm đầu, 'qǐngwèn' là cụm từ lịch sự nghĩa là xin hỏi."
      },
      {
        "id": "dlg-q-h2-3-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我要一碗牛肉面，微辣。",
        "pinyin": "Wǒ yào yī wǎn niúròumiàn, wēilà.",
        "syllablePinyins": [
          "wǒ",
          "yào",
          "yī",
          "wǎn",
          "niú",
          "ròu",
          "miàn",
          "wēi",
          "là"
        ],
        "vietnamese": "Tôi muốn một bát mì bò, độ cay nhẹ.",
        "tip": "Từ 'wēilà' (viêm là) đọc nhẹ, không được quá mạnh như từ 'là' thông thường."
      },
      {
        "id": "dlg-q-h2-3-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，不要葱吗？",
        "pinyin": "Hǎo de, bùyào cōng ma?",
        "syllablePinyins": [
          "hǎo",
          "de",
          "bù",
          "yào",
          "cōng",
          "ma"
        ],
        "vietnamese": "Được rồi, không cần hành lá phải không?",
        "tip": "Từ 'cōng' (hành) có thanh ngang, đọc rõ âm đầu 'c'. Câu hỏi kết thúc bằng 'ma' lên giọng."
      },
      {
        "id": "dlg-q-h2-3-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "对，不要葱。谢谢。",
        "pinyin": "Duì, bùyào cōng. Xièxie.",
        "syllablePinyins": [
          "duì",
          "bù",
          "yào",
          "cōng",
          "xiè",
          "xie"
        ],
        "vietnamese": "Đúng, không cần hành. Cảm ơn.",
        "tip": "Từ 'duì' (đúng) đọc rõ âm đầu 'd', 'xièxie' (cảm ơn) có 2 chữ Hán nhưng chỉ có 5 tiết."
      },
      {
        "id": "dlg-q-h2-3-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，请稍等。",
        "pinyin": "Hǎo de, qǐng shāo děng.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "qǐng",
          "xiāo",
          "děng"
        ],
        "vietnamese": "Được rồi, xin hãy đợi một chút.",
        "tip": "'Xiāo' (tạm) có thanh ngang, 'děng' (đợi) có dấu nặng, đọc dứt khoát."
      },
      {
        "id": "dlg-q-h2-3-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的。扫码支付可以吧？",
        "pinyin": "Hǎo de. Sǎomǎ zhīfù kěyǐ ba?",
        "syllablePinyins": [
          "hǎo",
          "de",
          "sǎo",
          "mǎ",
          "zhī",
          "fù",
          "kě",
          "yǐ",
          "ba"
        ],
        "vietnamese": "Được rồi. Quét mã thanh toán được không?",
        "tip": "'Sǎomǎ' (quét mã) là từ mới phổ biến, 'zhīfù' (thanh toán) đọc nhẹ ở âm cuối."
      }
    ]
  },
  {
    "id": "dlg-q-h2-4",
    "hsk": 2,
    "topic": "Di chuyển",
    "icon": "🚕",
    "title": "Bắt taxi đi sân bay",
    "subtitle": "Báo địa chỉ, hỏi thời gian chạy và phí cầu đường",
    "roleA": {
      "name": "Tài xế",
      "gender": "female"
    },
    "roleB": {
      "name": "Hành khách",
      "gender": "male"
    },
    "cultureNote": "Khi gọi taxi ở Trung Quốc, hãy nhớ rằng phí cầu đường (toll fee) thường do hành khách trả thêm ngoài tiền xe nếu đi qua các trạm thu phí.",
    "turns": [
      {
        "id": "dlg-q-h2-4-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "您好，请问要去哪里？",
        "pinyin": "Nín hǎo, qǐngwèn yào qù nǎlǐ?",
        "syllablePinyins": [
          "nín",
          "hǎo",
          "qǐng",
          "wèn",
          "yào",
          "qù",
          "nǎ",
          "lǐ"
        ],
        "vietnamese": "Xin chào, xin hỏi bạn muốn đi đâu?",
        "tip": "Đọc 'nín' với giọng nhẹ nhàng và kéo dài hơi cuối câu."
      },
      {
        "id": "dlg-q-h2-4-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "去机场。请帮我导航。",
        "pinyin": "Qù jīchǎng. Qǐng bāng wǒ dǎoháng.",
        "syllablePinyins": [
          "qù",
          "jī",
          "chǎng",
          "qǐng",
          "bāng",
          "wǒ",
          "dǎo",
          "nà"
        ],
        "vietnamese": "Đi sân bay. Xin hãy giúp tôi định hướng.",
        "tip": "Từ 'nà' trong 'dǎo navi' đọc ngắn, không kéo dài quá."
      },
      {
        "id": "dlg-q-h2-4-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，大概需要四十分钟。",
        "pinyin": "Hǎo de, dàgài xūyào sìshí fēnzhōng.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "dà",
          "gài",
          "xū",
          "yào",
          "sì",
          "shí",
          "fēn",
          "zhōng"
        ],
        "vietnamese": "Vâng, khoảng cần bốn mươi phút.",
        "tip": "Nhấn mạnh vào số 'sì' (bốn) để người nghe dễ nhận biết."
      },
      {
        "id": "dlg-q-h2-4-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "路上有收费站吗？多少钱？",
        "pinyin": "Lùshàng yǒu shōufèi zhàn ma? Duōshao qián?",
        "syllablePinyins": [
          "lù",
          "shàng",
          "yǒu",
          "shōu",
          "fèi",
          "zhàn",
          "ma",
          "duō",
          "shao",
          "qián"
        ],
        "vietnamese": "Trên đường có trạm thu phí không? Bao nhiêu tiền?",
        "tip": "Đọc 'ma' với giọng lên cao để thể hiện câu hỏi."
      },
      {
        "id": "dlg-q-h2-4-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "有，大概二十元。车费一百五。",
        "pinyin": "Yǒu, dàgài èrshí yuán. Chēfèi yībǎi wǔ.",
        "syllablePinyins": [
          "yǒu",
          "dà",
          "gài",
          "èr",
          "shí",
          "yuán",
          "chē",
          "fèi",
          "yī",
          "bǎi",
          "wǔ"
        ],
        "vietnamese": "Có, khoảng hai mươi nguyên. Tiền xe một trăm năm.",
        "tip": "Phân biệt rõ 'èr' (hai) và 'yī' (một) để tránh nhầm lẫn số."
      },
      {
        "id": "dlg-q-h2-4-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，麻烦您了。",
        "pinyin": "Hǎo de, máfan nín le.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "má",
          "fan",
          "nín",
          "le"
        ],
        "vietnamese": "Vâng, phiền ông rồi.",
        "tip": "Đọc 'le' với giọng xuống thấp và nhẹ nhàng để thể hiện sự lịch sự."
      }
    ]
  },
  {
    "id": "dlg-q-h2-5",
    "hsk": 2,
    "topic": "Thể thao",
    "icon": "🏃",
    "title": "Rủ nhau đi chạy bộ cuối tuần",
    "subtitle": "Hẹn giờ tập thể dục và rèn luyện sức khỏe",
    "roleA": {
      "name": "Bạn cùng phòng",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Ở Trung Quốc, khi rủ bạn đi tập thể dục chung, người ta thường dùng từ '一块儿' (một khối/một chỗ) để nhấn mạnh việc cùng nhau làm một hoạt động.",
    "turns": [
      {
        "id": "dlg-q-h2-5-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "周末天气真好，我们一起去跑步吧。",
        "pinyin": "Zhōumò tiānqì zhēn hǎo, wǒmen yīqǐ qù pǎobù ba.",
        "syllablePinyins": [
          "zhōu",
          "mò",
          "tiān",
          "qì",
          "zhēn",
          "hǎo",
          "wǒ",
          "men",
          "yī",
          "qǐ",
          "qù",
          "pǎo",
          "bù",
          "ba"
        ],
        "vietnamese": "Cuối tuần thời tiết thật tốt, chúng ta cùng đi chạy bộ nhé.",
        "tip": "Từ 'zhēn' (thật) cần nhấn giọng ở âm đầu để thể hiện sự chân thành."
      },
      {
        "id": "dlg-q-h2-5-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好主意！不过我最近有点累，能慢一点吗？",
        "pinyin": "Hǎo zhǔyì! Bùguò wǒ zuìjìn yǒudiǎn lèi, néng màn yīdiǎn ma?",
        "syllablePinyins": [
          "hǎo",
          "zhǔ",
          "yì",
          "bù",
          "guò",
          "wǒ",
          "zuì",
          "jìn",
          "yǒu",
          "diǎn",
          "lèi",
          "néng",
          "màn",
          "yī",
          "diǎn",
          "ma"
        ],
        "vietnamese": "Ý hay! Nhưng gần đây tôi hơi mệt, có thể chạy chậm một chút được không?",
        "tip": "Phụ âm 'r' trong 'zuìjìn' và 'lèi' cần rung nhẹ lưỡi để phát âm chuẩn."
      },
      {
        "id": "dlg-q-h2-5-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "没关系，我们可以先散步，然后再慢慢跑。",
        "pinyin": "Méiguānxi, wǒmen kěyǐ xiān sànbù, ránhòu zài mànman pǎo.",
        "syllablePinyins": [
          "méi",
          "guān",
          "xi",
          "wǒ",
          "men",
          "kě",
          "yǐ",
          "xiān",
          "sàn",
          "bù",
          "rán",
          "hòu",
          "zài",
          "màn",
          "man",
          "pǎo"
        ],
        "vietnamese": "Không sao, chúng ta có thể đi dạo trước rồi sau đó chạy chậm dần.",
        "tip": "Từ 'méi' (không) cần đọc nhẹ và nhanh, tránh kéo dài âm."
      },
      {
        "id": "dlg-q-h2-5-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "太好了！那我们周六早上八点在学校操场见。",
        "pinyin": "Tài hǎo le! Nà wǒmen zhōuliù zǎoshang bā diǎn zài xuéxiào cāochǎng jiàn.",
        "syllablePinyins": [
          "Tài",
          "hǎo",
          "le",
          "Nàmen",
          "zhōurì",
          "bā",
          "diǎn",
          "zài",
          "xuéxiào",
          "cāngchǎng",
          "jiàn",
          "Tài",
          "hǎo",
          "le",
          "Nàmen",
          "zhōurì",
          "bā",
          "diǎn"
        ],
        "vietnamese": "Tuyệt vời! Vậy chúng ta gặp nhau ở sân trường lúc 8 giờ sáng thứ Bảy nhé.",
        "tip": "Từ 'zhōurì' (cuối tuần) cần đọc rõ âm 'r' để phân biệt với 'zhou' đơn."
      },
      {
        "id": "dlg-q-h2-5-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "没问题，我会带一瓶水给你。",
        "pinyin": "Méi wèntí, wǒ huì dài yī píng shuǐ gěi nǐ.",
        "syllablePinyins": [
          "méi",
          "wèn",
          "tí",
          "wǒ",
          "huì",
          "dài",
          "yī",
          "píng",
          "shuǐ",
          "gěi",
          "nǐ"
        ],
        "vietnamese": "Không vấn đề gì, tôi sẽ mang theo một chai nước cho bạn.",
        "tip": "Phụ âm 'h' trong 'huì' và 'shuǐ' cần hơi thở nhẹ, không bật hơi mạnh."
      },
      {
        "id": "dlg-q-h2-5-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，那我们不见不散！加油！",
        "pinyin": "Hǎo de, nà wǒmen bújiàn-búsàn! Jiāyóu!",
        "syllablePinyins": [
          "Hǎo",
          "de",
          "nàmen",
          "wǒmen",
          "bùjiàn",
          "bùsàn",
          "Jiāyóu",
          "Hǎo",
          "de",
          "nàmen",
          "wǒmen"
        ],
        "vietnamese": "Được rồi, vậy chúng ta hẹn gặp nhau nhé! Cố lên!",
        "tip": "Thành ngữ 'bù jiàn bù sàn' (không gặp thì không tan) cần đọc đều đặn và dứt khoát."
      }
    ]
  },
  {
    "id": "dlg-q-h2-6",
    "hsk": 2,
    "topic": "Nhà ở",
    "icon": "🏠",
    "title": "Xem phòng trọ cho thuê",
    "subtitle": "Hỏi tiền thuê tháng, gần tàu điện và nội thất",
    "roleA": {
      "name": "Chủ nhà",
      "gender": "female"
    },
    "roleB": {
      "name": "Người thuê",
      "gender": "male"
    },
    "cultureNote": "Tại Trung Quốc, khi xem phòng trọ, người thuê thường hỏi thêm về 'tiền đặt cọc' (diànshǒu) vì chủ nhà thường yêu cầu trả tiền tháng đầu và tiền cọc cùng lúc.",
    "turns": [
      {
        "id": "dlg-q-h2-6-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，请问你想租哪一间？",
        "pinyin": "Nǐ hǎo, qǐngwèn nǐ xiǎng zū nǎ yījiān?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "qǐng",
          "wèn",
          "nǐ",
          "xiǎng",
          "zū",
          "nǎ",
          "yī",
          "jiān"
        ],
        "vietnamese": "Xin chào, xin hỏi bạn muốn thuê phòng nào?",
        "tip": "Tách từ 'yī' (một) và 'jiān' (phòng) riêng biệt."
      },
      {
        "id": "dlg-q-h2-6-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我想租这间，请问一个月多少钱？",
        "pinyin": "Wǒ xiǎng zū zhè jiān, qǐngwèn yī gè yuè duō shǎo qián?",
        "syllablePinyins": [
          "wǒ",
          "xiǎng",
          "zū",
          "zhè",
          "jiān",
          "qǐng",
          "wèn",
          "yī",
          "gè",
          "yuè",
          "duō",
          "shǎo",
          "qián"
        ],
        "vietnamese": "Tôi muốn thuê phòng này, xin hỏi một tháng bao nhiêu tiền?",
        "tip": "Lưu ý thanh điệu của 'shǎo' (thanh 3) và 'qián' (thanh 2)."
      },
      {
        "id": "dlg-q-h2-6-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "这间房子一个月一千二，离地铁站很近。",
        "pinyin": "Zhè jiān fángzi yī gè yuè yīqiān èr, lí dìtiě zhàn hěn jìn.",
        "syllablePinyins": [
          "zhè",
          "jiān",
          "fáng",
          "zi",
          "yī",
          "gè",
          "yuè",
          "yī",
          "qiān",
          "èr",
          "lí",
          "dì",
          "tiě",
          "zhàn",
          "hěn",
          "jìn"
        ],
        "vietnamese": "Phòng này một tháng 1200 nhân dân tệ, cách ga tàu điện rất gần.",
        "tip": "Đọc 'yīqiān èr' nhanh như một cụm từ, không tách rời."
      },
      {
        "id": "dlg-q-h2-6-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "房间里有什么家具吗？床和桌子有吗？",
        "pinyin": "Fángjiàn lǐ yǒu shénme jiājù ma? Chuáng hé zhuōzi yǒu ma?",
        "syllablePinyins": [
          "fáng",
          "jiàn",
          "lǐ",
          "yǒu",
          "shén",
          "me",
          "jiā",
          "jù",
          "ma",
          "chuáng",
          "hé",
          "zhuō",
          "zi",
          "yǒu",
          "ma"
        ],
        "vietnamese": "Trong phòng có đồ đạc gì không? Có giường và bàn không?",
        "tip": "'Fángjiàn' (phòng) đọc nhẹ, 'jiājù' (đồ nội thất) nhấn mạnh thanh 2."
      },
      {
        "id": "dlg-q-h2-6-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "有的，里面有床、桌子和衣柜。",
        "pinyin": "Yǒu de, lǐmiàn yǒu chuáng, zhuōzi hé yīguì.",
        "syllablePinyins": [
          "yǒu",
          "de",
          "lǐ",
          "miàn",
          "yǒu",
          "chuáng",
          "zhuō",
          "zi",
          "hé",
          "yī",
          "guì"
        ],
        "vietnamese": "Có, trong đó có giường, bàn và tủ quần áo.",
        "tip": "'Yǒu de' là cách trả lời ngắn gọn cho câu hỏi 'có hay không'."
      },
      {
        "id": "dlg-q-h2-6-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好的，那我租这间吧。",
        "pinyin": "Hǎo de, nà wǒ zū zhè jiān ba.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "nà",
          "wǒ",
          "zū",
          "zhè",
          "jiān",
          "ba"
        ],
        "vietnamese": "Được rồi, vậy tôi sẽ thuê phòng này.",
        "tip": "'Ba' ở cuối câu mang sắc thái nhẹ nhàng, đồng ý."
      }
    ]
  },
  {
    "id": "dlg-q-h3-1",
    "hsk": 3,
    "topic": "Công việc",
    "icon": "💼",
    "title": "Phỏng vấn vị trí nhân viên kinh doanh",
    "subtitle": "Giới thiệu kinh nghiệm, điểm mạnh và lý do ứng tuyển",
    "roleA": {
      "name": "Nhà tuyển dụng",
      "gender": "female"
    },
    "roleB": {
      "name": "Ứng viên",
      "gender": "male"
    },
    "cultureNote": "Trong phỏng vấn tại Trung Quốc, ứng viên nên thể hiện thái độ khiêm tốn nhưng tự tin và luôn dùng từ 'dàjiā' (đại gia - mọi người) thay vì chỉ nói về bản thân.",
    "turns": [
      {
        "id": "dlg-q-h3-1-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，请简单介绍一下你的销售经验。",
        "pinyin": "Nǐ hǎo, qǐng jiǎndān jièshào yīxià nǐ de xiāoshòu jīngyàn.",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "qǐng",
          "jiǎn",
          "dān",
          "jiè",
          "shào",
          "yī",
          "xià",
          "nǐ",
          "de",
          "xiāo",
          "shòu",
          "jīng",
          "yàn"
        ],
        "vietnamese": "Xin chào, xin hãy giới thiệu ngắn gọn về kinh nghiệm bán hàng của bạn.",
        "tip": "Phát âm 'jiǎndān' (giản đơn) nhấn mạnh vào thanh điệu lên ở chữ thứ hai."
      },
      {
        "id": "dlg-q-h3-1-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我有三年经验，擅长与客户沟通。",
        "pinyin": "Wǒ yǒu sān nián jīngyàn, shàncháng yǔ kèhù gōutōng.",
        "syllablePinyins": [
          "wǒ",
          "yǒu",
          "sān",
          "nián",
          "jīng",
          "yàn",
          "shàn",
          "cháng",
          "yǔ",
          "gù",
          "kè",
          "tōng",
          "gōu"
        ],
        "vietnamese": "Tôi có ba năm kinh nghiệm, giỏi giao tiếp với khách hàng.",
        "tip": "Chữ 'nián' (năm) cần phát âm rõ ràng, tránh đọc lướt thành 'nien'."
      },
      {
        "id": "dlg-q-h3-1-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你的最大优势是什么？为什么想加入我们公司？",
        "pinyin": "Nǐ de zuìdà yōushì shì shénme? Wèishénme xiǎng jiārù wǒmen gōngsī?",
        "syllablePinyins": [
          "nǐ",
          "de",
          "zuì",
          "dà",
          "yōu",
          "shì",
          "shì",
          "shén",
          "me",
          "wèi",
          "shé",
          "me",
          "xiǎng",
          "jiā",
          "rù",
          "wǒ",
          "men",
          "gōng",
          "sī"
        ],
        "vietnamese": "Ưu điểm lớn nhất của bạn là gì? Tại sao muốn gia nhập công ty chúng tôi?",
        "tip": "Phân biệt rõ 'shénme' (thì gì) và 'shéme' (tại sao), cả hai đều có thanh ngang ở chữ cuối."
      },
      {
        "id": "dlg-q-h3-1-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我学习能力强，而且很努力。因为贵公司很有名。",
        "pinyin": "Wǒ xuéxí nénglì qiáng, érqiě hěn nǔlì. Yīnwèi guì gōngsī hěn yǒu míng.",
        "syllablePinyins": [
          "wǒ",
          "xué",
          "xí",
          "néng",
          "lì",
          "qiáng",
          "ér",
          "qiě",
          "hěn",
          "nǔ",
          "lì",
          "yīn",
          "wèi",
          "guì",
          "gōng",
          "sī",
          "hěn",
          "yǒu",
          "míng"
        ],
        "vietnamese": "Tôi học tập nhanh, và rất nỗ lực. Vì công ty quý vị rất nổi tiếng.",
        "tip": "Từ 'érqiě' (ngoài ra/lại thêm) cần nối liền mạch với từ trước sau đó."
      },
      {
        "id": "dlg-q-h3-1-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "很好，那你对业绩有什么目标吗？",
        "pinyin": "Hěn hǎo, nà nǐ duì yèjì yǒu shénme mùbiāo ma?",
        "syllablePinyins": [
          "hěn",
          "hǎo",
          "nà",
          "nǐ",
          "duì",
          "yè",
          "jì",
          "yǒu",
          "shén",
          "me",
          "mù",
          "biāo",
          "ma"
        ],
        "vietnamese": "Rất tốt, vậy bạn có mục tiêu gì về doanh số không?",
        "tip": "Chữ 'jì' trong 'yèjì' (doanh nghiệp/doanh số) đọc nhẹ hơn một chút so với 'jì' độc lập."
      },
      {
        "id": "dlg-q-h3-1-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我的目标是今年完成一百万的销售额。",
        "pinyin": "Wǒ de mùbiāo shì jīnnián wánchéng yī bǎi wàn de xiāoshòu é.",
        "syllablePinyins": [
          "wǒ",
          "de",
          "mù",
          "biāo",
          "shì",
          "jīn",
          "nián",
          "wán",
          "chéng",
          "yī",
          "bǎi",
          "wàn",
          "de",
          "xiāo",
          "shòu",
          "é"
        ],
        "vietnamese": "Mục tiêu của tôi là hoàn thành một triệu đồng doanh số trong năm nay.",
        "tip": "Số 'bǎi' (trăm) và 'wàn' (nghìn) cần đọc rõ để thể hiện con số cụ thể."
      }
    ]
  },
  {
    "id": "dlg-q-h3-2",
    "hsk": 3,
    "topic": "Mua sắm",
    "icon": "📦",
    "title": "Đổi trả hàng mua online",
    "subtitle": "Trao đổi với shop về sai kích cỡ và hoàn tiền",
    "roleA": {
      "name": "CSKH Shop",
      "gender": "female"
    },
    "roleB": {
      "name": "Khách hàng",
      "gender": "male"
    },
    "cultureNote": "Khi giao dịch mua bán online tại Trung Quốc, khách hàng thường ưu tiên yêu cầu 'hoàn tiền' (退款) thay vì 'đổi hàng' nếu lỗi do shop, vì quy trình hoàn tiền nhanh hơn và không cần chờ vận chuyển lại.",
    "turns": [
      {
        "id": "dlg-q-h3-2-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "您好，请问您想办理什么业务？",
        "pinyin": "Nín hǎo, qǐngwèn nín xiǎng bànlǐ shénme yèwù?",
        "syllablePinyins": [
          "nín",
          "hǎo",
          "qǐng",
          "wèn",
          "nín",
          "xiǎng",
          "bàn",
          "lǐ",
          "shén",
          "me",
          "yè",
          "wù"
        ],
        "vietnamese": "Xin chào, xin hỏi bạn muốn làm thủ tục gì?",
        "tip": "Phát âm 'qǐng' nhẹ nhàng như 'cảnh', 'bàn' tròn môi."
      },
      {
        "id": "dlg-q-h3-2-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "你好，我刚才在网上买了一件衬衫，但是尺码不对。",
        "pinyin": "Nǐ hǎo, wǒ gāngcái zài wǎngshàng mǎi le yí jiàn chènshān, dànshì chǐmǎ bù duì.",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "wǒ",
          "gāng",
          "cái",
          "zài",
          "wǎng",
          "shàng",
          "mǎi",
          "le",
          "yī",
          "jiàn",
          "chèn",
          "xiǎn",
          "dàn",
          "shì",
          "chǐ",
          "mǎ",
          "bù",
          "duì"
        ],
        "vietnamese": "Xin chào, vừa nãy tôi mua một cái áo sơ mi trên mạng nhưng kích cỡ không đúng.",
        "tip": "Nhấn mạnh 'bù duì' (không đúng) để thể hiện sự bất mãn nhẹ nhàng."
      },
      {
        "id": "dlg-q-h3-2-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "抱歉，请问您买的是多大码？我可以帮您查询。",
        "pinyin": "Bàoqiàn, qǐngwèn nín mǎi de shì duō dà mǎ? Wǒ kěyǐ bāng nín cháxún.",
        "syllablePinyins": [
          "bào",
          "xiàn",
          "qǐng",
          "wèn",
          "nín",
          "mǎi",
          "de",
          "shì",
          "duō",
          "dà",
          "mǎ",
          "wǒ",
          "kě",
          "yǐ",
          "bāng",
          "nín",
          "chá",
          "xún"
        ],
        "vietnamese": "Xin lỗi, xin hỏi bạn mua cỡ bao nhiêu? Tôi có thể giúp bạn tra cứu.",
        "tip": "Từ '抱歉' (bào xiàn) đọc nhanh thành một âm tiết dài hơi."
      },
      {
        "id": "dlg-q-h3-2-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我买的是 L 码，但是收到货发现是 XL 码，我想申请退款。",
        "pinyin": "Wǒ mǎi de shì L mǎ, dànshì shōudào huò fāxiàn shì XL mǎ, wǒ xiǎng shēnqǐng tuìkuǎn.",
        "syllablePinyins": [
          "Wǒ",
          "mǎi",
          "de",
          "shì",
          "L",
          "mǎ",
          "dànshì",
          "shōudào",
          "huò",
          "fāxiàn",
          "shì",
          "XL",
          "mǎ",
          "wǒ",
          "xiǎng",
          "shēnqǐng",
          "tuìkuǎn",
          "Wǒ",
          "mǎi",
          "de"
        ],
        "vietnamese": "Tôi mua cỡ L, nhưng khi nhận hàng phát hiện là XL, tôi muốn xin hoàn tiền.",
        "tip": "Đọc 'L' và 'XL' rõ ràng như tiếng Anh, không đọc theo âm Hán."
      },
      {
        "id": "dlg-q-h3-2-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，没问题。我现在就为您办理全额退款。",
        "pinyin": "Hǎo de, méi wèntí. Wǒ xiànzài jiù wèi nín bànlǐ quán'é tuìkuǎn.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "méi",
          "wèn",
          "tí",
          "wǒ",
          "xiàn",
          "zài",
          "jiù",
          "wèi",
          "nín",
          "bàn",
          "lǐ",
          "quán",
          "é",
          "tuì",
          "kuǎn"
        ],
        "vietnamese": "Được rồi, không vấn đề gì. Tôi sẽ ngay lập tức làm thủ tục hoàn tiền đầy đủ cho bạn.",
        "tip": "'Quán' (全) đọc hơi nặng lưỡi, 'é' (额) giọng nhẹ."
      },
      {
        "id": "dlg-q-h3-2-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "太好了，谢谢你的帮助。麻烦你尽快处理吧。",
        "pinyin": "Tài hǎo le, xièxie nǐ de bāngzhù. Máfan nǐ jìnkuài chǔlǐ ba.",
        "syllablePinyins": [
          "tài",
          "hǎo",
          "le",
          "xiè",
          "xie",
          "nǐ",
          "de",
          "bāng",
          "zhù",
          "má",
          "fan",
          "nǐ",
          "jìn",
          "kuài",
          "chǔ",
          "lǐ",
          "ba"
        ],
        "vietnamese": "Tuyệt vời, cảm ơn sự giúp đỡ của bạn. Mong bạn xử lý nhanh nhé.",
        "tip": "'Xièxie' đọc gấp đôi âm 'x', 'máfan' (vất vả) phát âm nhẹ."
      }
    ]
  },
  {
    "id": "dlg-q-h3-3",
    "hsk": 3,
    "topic": "Văn hóa",
    "icon": "🍵",
    "title": "Trò chuyện về văn hóa trà Trung Hoa",
    "subtitle": "Chia sẻ sở thích uống trà Long Tỉnh và trà sữa",
    "roleA": {
      "name": "Người bản xứ",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Khi mời người khác uống trà, người Trung Quốc thường nói 'Chān yī bēi' (Đem một tách) thay vì chỉ nói 'Uống trà', thể hiện sự chu đáo và ấm áp trong văn hóa giao tiếp.",
    "turns": [
      {
        "id": "dlg-q-h3-3-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，最近喜欢喝什么茶？",
        "pinyin": "Nǐ hǎo, zuìjìn xǐhuan hē shénme chá?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "zuì",
          "jìn",
          "xǐ",
          "huan",
          "hē",
          "shén",
          "me",
          "chá"
        ],
        "vietnamese": "Xin chào, dạo gần đây bạn thích uống loại trà nào?",
        "tip": "Tách 'xǐhuan' thành hai âm tiết riêng biệt để phát âm rõ ràng."
      },
      {
        "id": "dlg-q-h3-3-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我喜欢喝龙井，你呢？",
        "pinyin": "Wǒ xǐhuan hē Lóngjǐng, nǐ ne?",
        "syllablePinyins": [
          "wǒ",
          "xǐ",
          "huan",
          "hē",
          "Lóng",
          "jǐng",
          "nǐ",
          "ne"
        ],
        "vietnamese": "Tôi thích uống Long Tỉnh, còn bạn thì sao?",
        "tip": "Tên trà 'Long Tỉnh' đọc là Lóng-jǐng, không được tách rời hai chữ."
      },
      {
        "id": "dlg-q-h3-3-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "我也喜欢，不过我更爱喝奶茶。",
        "pinyin": "Wǒ yě xǐhuan, bùguò wǒ gèng ài hē nǎichá.",
        "syllablePinyins": [
          "wǒ",
          "yě",
          "xǐ",
          "huan",
          "bù",
          "guò",
          "wǒ",
          "gèng",
          "ài",
          "hē",
          "nǎi",
          "chá"
        ],
        "vietnamese": "Tôi cũng thích, nhưng tôi lại yêu thích trà sữa hơn.",
        "tip": "Từ '奶茶' (trà sữa) đọc nhanh là nǎichá, âm cuối 'a' nhẹ đi."
      },
      {
        "id": "dlg-q-h3-3-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "是吗？我觉得奶茶比龙井甜很多。",
        "pinyin": "Shì ma? Wǒ juéde nǎichá bǐ Lóngjǐng tián hěn duō.",
        "syllablePinyins": [
          "shì",
          "ma",
          "wǒ",
          "jué",
          "de",
          "nǎi",
          "chá",
          "bǐ",
          "Lóng",
          "jǐng",
          "tián",
          "hěn",
          "duō"
        ],
        "vietnamese": "Thật sao? Tôi nghĩ trà sữa ngọt hơn Long Tỉnh nhiều.",
        "tip": "Đặt trọng âm vào từ 'tián' (ngọt) để nhấn mạnh ý kiến so sánh."
      },
      {
        "id": "dlg-q-h3-3-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "确实，龙井味道很清香，适合慢慢品。",
        "pinyin": "Quèshí, Lóngjǐng wèidào hěn qīngxiāng, shìhé mànmàn pǐn.",
        "syllablePinyins": [
          "què",
          "shí",
          "Lóng",
          "jǐng",
          "wèi",
          "dào",
          "hěn",
          "qīng",
          "xiāng",
          "shì",
          "hé",
          "màn",
          "màn",
          "pǐn"
        ],
        "vietnamese": "Đúng vậy, Long Tỉnh có vị thơm thanh, thích hợp để thưởng thức từ từ.",
        "tip": "Phát âm 'qīngxāng' cần rõ ràng, tránh đọc lướt qua thành một âm."
      },
      {
        "id": "dlg-q-h3-3-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "下次我们一起泡吧，我也想学怎么品茶。",
        "pinyin": "Xià cì wǒmen yīqǐ pào ba, wǒ yě xiǎng xué zěnme pǐn chá.",
        "syllablePinyins": [
          "xià",
          "cì",
          "wǒ",
          "men",
          "yī",
          "qǐ",
          "pào",
          "ba",
          "wǒ",
          "yě",
          "xiǎng",
          "xué",
          "zěn",
          "me",
          "pǐn",
          "chá"
        ],
        "vietnamese": "Lần sau chúng ta cùng pha nhé, tôi cũng muốn học cách thưởng trà.",
        "tip": "Từ 'pào' (pha) trong ngữ cảnh này đọc nhẹ hơn so với khi nói về việc nấu."
      }
    ]
  },
  {
    "id": "dlg-q-h3-4",
    "hsk": 3,
    "topic": "Công sở",
    "icon": "📊",
    "title": "Họp nhóm phân công dự án mới",
    "subtitle": "Thảo luận tiến độ, hạn chót và hỗ trợ nhau",
    "roleA": {
      "name": "Trưởng nhóm",
      "gender": "female"
    },
    "roleB": {
      "name": "Thành viên",
      "gender": "male"
    },
    "cultureNote": "Trong môi trường công sở Trung Quốc, dù là cấp dưới hay đồng nghiệp, khi đề xuất ý kiến trái chiều nên dùng cấu trúc 'Bạn thấy sao nếu...' (您觉得...怎么样) để thể hiện sự tôn trọng và khéo léo.",
    "turns": [
      {
        "id": "dlg-q-h3-4-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "大家好，关于新项目的进度，大家有什么想法吗？",
        "pinyin": "Dàjiā hǎo, guānyú xīn xiàngmù de jìndù, dàjiā yǒu shénme xiǎngfǎ ma?",
        "syllablePinyins": [
          "dà",
          "jiā",
          "hǎo",
          "guān",
          "yú",
          "xīn",
          "xiàng",
          "mù",
          "de",
          "jìn",
          "dù",
          "dà",
          "jiā",
          "yǒu",
          "shén",
          "me",
          "xiǎng",
          "fǎ",
          "ma"
        ],
        "vietnamese": "Xin chào mọi người, về tiến độ dự án mới, mọi người có ý kiến gì không?",
        "tip": "Từ 'dàjiā' (mọi người) và 'guānyú' (về) cần nhấn giọng nhẹ ở cuối để tạo cảm giác thân thiện."
      },
      {
        "id": "dlg-q-h3-4-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "李经理，我觉得设计部分可能需要延长一周才能完成。",
        "pinyin": "Lǐ jīnglǐ, wǒ juéde shèjì bùfèn kěnéng xūyào yáncháng yīzhōu cái néng wánchéng.",
        "syllablePinyins": [
          "lǐ",
          "jīng",
          "lǐ",
          "wǒ",
          "jué",
          "de",
          "shè",
          "jì",
          "bù",
          "fèn",
          "kě",
          "néng",
          "xū",
          "yào",
          "yán",
          "cháng",
          "yī",
          "zhōu",
          "cái",
          "néng",
          "wán",
          "chéng"
        ],
        "vietnamese": "Thưa giám đốc Lý, tôi nghĩ phần thiết kế có thể cần kéo dài thêm một tuần mới hoàn thành.",
        "tip": "Từ 'kěnéng' (có thể) và 'xūyào' (cần) là các từ nối quan trọng để đưa ra lý do mềm mỏng."
      },
      {
        "id": "dlg-q-h3-4-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "确实，客户对设计的要求比较高。那其他部分呢？",
        "pinyin": "Quèshí, kèhù duì shèjì de yāoqiú bǐjiào gāo. Nà qítā bùfèn ne?",
        "syllablePinyins": [
          "què",
          "shí",
          "kè",
          "hù",
          "duì",
          "shè",
          "jì",
          "de",
          "yāo",
          "qiú",
          "bǐ",
          "jiào",
          "gāo",
          "nà",
          "qí",
          "tā",
          "bù",
          "fèn",
          "ne"
        ],
        "vietnamese": "Đúng vậy, khách hàng có yêu cầu khá cao về thiết kế. Còn các phần khác thì sao?",
        "tip": "Câu hỏi 'Nà... ne?' (Thì... thì sao?) dùng để chuyển chủ đề hoặc hỏi thêm thông tin tiếp theo."
      },
      {
        "id": "dlg-q-h3-4-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "开发部分我们可以在下周三之前完成，如果时间不够，我们可以加班。",
        "pinyin": "Kāifā bùfèn wǒmen kěyǐ zài xià zhōusān zhīqián wánchéng, rúguǒ shíjiān bùgòu, wǒmen kěyǐ jiābān.",
        "syllablePinyins": [
          "kāi",
          "fā",
          "bù",
          "fèn",
          "wǒ",
          "men",
          "kě",
          "yǐ",
          "zài",
          "xià",
          "zhōu",
          "sān",
          "zhī",
          "qián",
          "wán",
          "chéng",
          "rú",
          "guǒ",
          "shí",
          "jiān",
          "bù",
          "gòu",
          "wǒ",
          "men",
          "kě",
          "yǐ",
          "jiā",
          "bān"
        ],
        "vietnamese": "Phần phát triển chúng tôi có thể hoàn thành trước thứ Tư tuần sau, nếu không đủ thời gian thì chúng tôi có thể làm thêm giờ.",
        "tip": "Cụm 'zhīqián' (trước) và 'jiābān' (làm thêm giờ) là từ vựng chuyên ngành quan trọng trong dự án."
      },
      {
        "id": "dlg-q-h3-4-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，那我们就按这个计划执行。测试部分谁来负责？",
        "pinyin": "Hǎo de, nà wǒmen jiù àn zhège jìhuà zhíxíng. Cèshì bùfèn shéi lái fùzé?",
        "syllablePinyins": [
          "hǎo",
          "de",
          "nà",
          "wǒ",
          "men",
          "jiù",
          "àn",
          "zhè",
          "ge",
          "jì",
          "huà",
          "shí",
          "xíng",
          "cè",
          "shì",
          "bù",
          "fèn",
          "shéi",
          "lái",
          "fù",
          "zé"
        ],
        "vietnamese": "Được rồi, vậy chúng ta sẽ thực hiện theo kế hoạch này. Phần kiểm thử ai chịu trách nhiệm?",
        "tip": "Phrasal verb 'àn... shíxíng' (theo... thực hiện) và câu hỏi 'shéi lái fùzé' (ai đảm nhận) rất phổ biến trong phân công."
      },
      {
        "id": "dlg-q-h3-4-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我来负责测试吧，我会确保在周五之前提交报告。",
        "pinyin": "Wǒ lái fùzé cèshì ba, wǒ huì quèbǎo zài zhōuwǔ zhīqián tíjiāo bàogào.",
        "syllablePinyins": [
          "wǒ",
          "lái",
          "fù",
          "zé",
          "cè",
          "shì",
          "ba",
          "wǒ",
          "huì",
          "què",
          "bǎo",
          "zài",
          "xū",
          "wǔ",
          "zhī",
          "qián",
          "tí",
          "jiāo",
          "bào",
          "gào"
        ],
        "vietnamese": "Tôi xin chịu trách nhiệm kiểm thử nhé, tôi sẽ đảm bảo nộp báo cáo trước thứ Sáu.",
        "tip": "Từ 'quèbǎo' (đảm bảo) thể hiện sự cam kết mạnh mẽ và 'ba' ở cuối câu mang sắc thái xin phép nhẹ nhàng."
      }
    ]
  },
  {
    "id": "dlg-q-h3-5",
    "hsk": 3,
    "topic": "Du lịch",
    "icon": "🚄",
    "title": "Lên kế hoạch du lịch tự túc Hàng Châu",
    "subtitle": "Bàn về vé tàu cao tốc, Tây Hồ và đặc sản",
    "roleA": {
      "name": "Bạn đồng hành",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Khi đặt vé tàu cao tốc tại Trung Quốc, bạn nên hỏi 'có còn chỗ ngồi không' vì xe thường rất đông và vé đứng giá rẻ hơn.",
    "turns": [
      {
        "id": "dlg-q-h3-5-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "你好，我们打算去杭州旅游，请问高铁票好买吗？",
        "pinyin": "Nǐ hǎo, wǒmen dǎsuàn qù Hángzhōu lǚyóu, qǐngwèn gāotiě piào hǎo mǎi ma?",
        "syllablePinyins": [
          "nǐ",
          "hǎo",
          "wǒ",
          "men",
          "dǎ",
          "suàn",
          "qù",
          "Háng",
          "zhōu",
          "lǚ",
          "yóu",
          "qǐng",
          "wèn",
          "gāo",
          "tiě",
          "piào",
          "hǎo",
          "mǎi",
          "ma"
        ],
        "vietnamese": "Xin chào, chúng tôi dự định đi du lịch Hàng Châu, vé tàu cao tốc dễ mua không?",
        "tip": "Từ 'dǎsuàn' (dự định) và 'gāotiě' (tàu cao tốc) cần nhấn giọng rõ ràng."
      },
      {
        "id": "dlg-q-h3-5-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "不难买，但是周末票比较紧张。我们最好提前在网上预订。",
        "pinyin": "Bù nán mǎi, dànshì zhōumò piào bǐjiāo jǐnzhāng. Wǒmen zuìhǎo tíqián zài wǎngshàng yùdìng.",
        "syllablePinyins": [
          "bù",
          "nán",
          "mǎi",
          "dàn",
          "shì",
          "zhōu",
          "mò",
          "piào",
          "bǐ",
          "jiāo",
          "jǐn",
          "zhāng",
          "wǒ",
          "men",
          "zuì",
          "hǎo",
          "tí",
          "qián",
          "zài",
          "wǎng",
          "shàng",
          "yù",
          "dìng"
        ],
        "vietnamese": "Không khó mua, nhưng vé cuối tuần khá căng. Chúng ta tốt nhất nên đặt trước trên mạng.",
        "tip": "Từ 'bǐjiāo' (khá) và 'jǐnzhāng' (căng thẳng) cần đọc nhẹ nhàng để nghe tự nhiên."
      },
      {
        "id": "dlg-q-h3-5-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "好的，那我们到了杭州先去西湖逛逛吧？听说那里很美。",
        "pinyin": "Hǎo de, nà wǒmen dào le Hángzhōu xiān qù Xīhú guàngguang ba? Tīngshuō nàlǐ hěn měi.",
        "syllablePinyins": [
          "hǎo",
          "de",
          "nà",
          "wǒ",
          "men",
          "dào",
          "le",
          "Háng",
          "zhōu",
          "xiān",
          "qù",
          "Xī",
          "hú",
          "guang",
          "guang",
          "ba",
          "tīng",
          "shuō",
          "nà",
          "lǐ",
          "hěn",
          "měi"
        ],
        "vietnamese": "Được, vậy khi đến Hàng Châu chúng ta trước tiên đi dạo quanh Tây Hồ nhé? Nghe nói nơi đó rất đẹp.",
        "tip": "Phrasal verb 'guàngguang' (dạo chơi) cần đọc nhanh và đều đặn hai âm tiết."
      },
      {
        "id": "dlg-q-h3-5-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "好主意！西湖一定要去，而且我们晚上可以去听评弹。",
        "pinyin": "Hǎo zhǔyì! Xīhú yīdìng yào qù, érqiě wǒmen wǎnshàng kěyǐ qù tīng píngtán.",
        "syllablePinyins": [
          "hǎo",
          "zhǔ",
          "yì",
          "Xī",
          "hú",
          "yì",
          "dìng",
          "yào",
          "qù",
          "ér",
          "qiě",
          "wǒ",
          "men",
          "wǎn",
          "shàng",
          "kě",
          "yǐ",
          "qù",
          "tīng",
          "píng",
          "tán"
        ],
        "vietnamese": "Chủ ý tốt! Tây Hồ nhất định phải đi, vả lại buổi tối chúng ta có thể nghe nghệ thuật nói chuyện (phổ nhạc).",
        "tip": "'Píngtán' là tên gọi đặc trưng của loại hình nghệ thuật truyền thống Trung Quốc."
      },
      {
        "id": "dlg-q-h3-5-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "听起来很有趣。对了，我们晚上吃什么？我想尝尝西湖牛肉羹。",
        "pinyin": "Tīng qǐlái hěn yǒuqù. Duì le, wǒmen wǎnshàng chī shénme? Wǒ xiǎng chángchang Xīhú niúròu gēng.",
        "syllablePinyins": [
          "tīng",
          "qǐ",
          "lái",
          "hěn",
          "yǒu",
          "qù",
          "duì",
          "le",
          "wǒ",
          "men",
          "wǎn",
          "shàng",
          "chī",
          "shén",
          "me",
          "wǒ",
          "xiǎng",
          "cháng",
          "chang",
          "Xī",
          "hú",
          "niú",
          "ròu",
          "gēng"
        ],
        "vietnamese": "Nghe có vẻ rất thú vị.对了, buổi tối chúng ta ăn gì? Tôi muốn nếm thử súp bò Tây Hồ.",
        "tip": "'Niúròu gēng' là món đặc sản nổi tiếng, đọc từ 'gēng' (súp) cần giọng hơi lên cao."
      },
      {
        "id": "dlg-q-h3-5-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "同意！牛肉羹味道很好，而且价格也不贵。我们吃完再去买点丝绸吧。",
        "pinyin": "Tóngyì! Niúròu gēng wèidào hěn hǎo, érqiě jiàgé yě bù guì. Wǒmen chī wán zài qù mǎi diǎn sīchóu ba.",
        "syllablePinyins": [
          "tóng",
          "yì",
          "Niú",
          "ròu",
          "gēng",
          "wèi",
          "dào",
          "hěn",
          "hǎo",
          "ér",
          "qiě",
          "jià",
          "gé",
          "yě",
          "bù",
          "guì",
          "wǒ",
          "men",
          "chī",
          "wán",
          "zài",
          "qù",
          "mǎi",
          "diǎn",
          "sī",
          "chóu",
          "ba"
        ],
        "vietnamese": "Đồng ý! Súp bò vị rất ngon, vả lại giá cả cũng không đắt. Chúng ta ăn xong再去 mua một chút lụa nhé.",
        "tip": "'Sīchóu' (lụa) là đặc sản nổi tiếng của Hàng Châu, cần đọc rõ âm 'sī'."
      }
    ]
  },
  {
    "id": "dlg-q-h3-6",
    "hsk": 3,
    "topic": "Lối sống",
    "icon": "🌱",
    "title": "Bàn về cách giảm căng thẳng sau giờ làm",
    "subtitle": "Chia sẻ cách cân bằng công việc, đọc sách và du lịch",
    "roleA": {
      "name": "Đồng nghiệp",
      "gender": "female"
    },
    "roleB": {
      "name": "Bạn",
      "gender": "male"
    },
    "cultureNote": "Khi đồng nghiệp chia sẻ về việc giảm căng thẳng, người Trung Quốc thường đề cập đến 'du lịch' hoặc 'đi bộ' như cách để tái tạo năng lượng nhanh chóng nhất.",
    "turns": [
      {
        "id": "dlg-q-h3-6-t1",
        "speaker": "A",
        "gender": "female",
        "hanzi": "最近工作太忙了，你平时怎么放松？",
        "pinyin": "Zuìjìn gōngzuò tài mángle, nǐ píngshí zěnme fàngsōng?",
        "syllablePinyins": [
          "zuì",
          "jìn",
          "gōng",
          "zuò",
          "tài",
          "má",
          "ngle",
          "nǐ",
          "píng",
          "shí",
          "zěn",
          "me",
          "fàng",
          "sōng"
        ],
        "vietnamese": "Gần đây công việc quá bận, bạn thường thư giãn như thế nào?",
        "tip": "Tài (thái) đọc là tài, không phải thái; máng (măng) đọc là máng."
      },
      {
        "id": "dlg-q-h3-6-t2",
        "speaker": "B",
        "gender": "male",
        "hanzi": "我喜欢周末去图书馆看书，或者和朋友一起旅行。",
        "pinyin": "Wǒ xǐhuān zhōumò qù túshūguǎn kàn shū, huòzhě hé péngyou yìqǐ lǚxíng.",
        "syllablePinyins": [
          "wǒ",
          "xǐ",
          "huān",
          "zhōu",
          "mò",
          "qù",
          "tú",
          "shū",
          "guǎn",
          "kàn",
          "shū",
          "huò",
          "zhě",
          "hé",
          "péng",
          "yǔ",
          "yī",
          "qǐ",
          "lǚ",
          "xíng"
        ],
        "vietnamese": "Tôi thích cuối tuần đến thư viện đọc sách, hoặc đi du lịch cùng bạn bè.",
        "tip": "Lǚ (lữ) có dấu hỏi, nhớ phát âm nhẹ và nhanh."
      },
      {
        "id": "dlg-q-h3-6-t3",
        "speaker": "A",
        "gender": "female",
        "hanzi": "看书确实能让人平静下来，我也打算最近读几本好书。",
        "pinyin": "Kàn shū quèshí néng ràng rén píngjìng xiàlái, wǒ yě dǎsuàn zuìjìn dú jǐ běn hǎo shū.",
        "syllablePinyins": [
          "kàn",
          "shū",
          "què",
          "shí",
          "néng",
          "ràng",
          "rén",
          "píng",
          "jìng",
          "xià",
          "lái",
          "wǒ",
          "yě",
          "dǎ",
          "suàn",
          "zuì",
          "jìn",
          "dú",
          "jǐ",
          "běn",
          "hǎo",
          "shū"
        ],
        "vietnamese": "Đọc sách thực sự giúp người ta bình tĩnh lại, tôi cũng dự định đọc vài cuốn sách hay gần đây.",
        "tip": "Jǐ (cả) có dấu ngã; dǎsuàn (dả toan) nghĩa là dự định."
      },
      {
        "id": "dlg-q-h3-6-t4",
        "speaker": "B",
        "gender": "male",
        "hanzi": "旅行也是个好办法，换个环境心情会好很多。",
        "pinyin": "Lǚxíng yě shì gè hǎo bànfǎ, huàn gè huánjìng xīnqíng huì hǎo hěn duō.",
        "syllablePinyins": [
          "lǚ",
          "xíng",
          "yě",
          "shì",
          "gè",
          "hǎo",
          "bàn",
          "fǎ",
          "huàn",
          "gè",
          "huán",
          "jìng",
          "xīn",
          "qíng",
          "huì",
          "hǎo",
          "hěn",
          "duō"
        ],
        "vietnamese": "Du lịch cũng là một cách tốt, thay đổi môi trường thì tâm trạng sẽ tốt hơn nhiều.",
        "tip": "Huàn (hoán) có dấu nặng; jìng (cảnh) đọc ngắn gọn."
      },
      {
        "id": "dlg-q-h3-6-t5",
        "speaker": "A",
        "gender": "female",
        "hanzi": "是啊，有时候出去走走比在家加班更有用。",
        "pinyin": "Shì a, yǒushíhòu chūqù zǒuzou bǐ zài jiā jiābān gèng yǒuyòng.",
        "syllablePinyins": [
          "shì",
          "a",
          "yǒu",
          "shí",
          "hòu",
          "chū",
          "qù",
          "zǒu",
          "zǒu",
          "bǐ",
          "zài",
          "jiā",
          "jiā",
          "bān",
          "gèng",
          "yǒu",
          "yòng"
        ],
        "vietnamese": "Đúng vậy, đôi khi đi dạo ngoài trời có ích hơn là ở nhà làm thêm giờ.",
        "tip": "Zǒuzou (tẩu tẩu) đọc nhanh thành một âm tiết kéo dài."
      },
      {
        "id": "dlg-q-h3-6-t6",
        "speaker": "B",
        "gender": "male",
        "hanzi": "那下次我们一起去图书馆或者郊游吧。",
        "pinyin": "Nà xiàcì wǒmen yīqǐ qù túshūguǎn huòzhě jiāoyóu ba.",
        "syllablePinyins": [
          "nà",
          "xià",
          "cì",
          "wǒ",
          "men",
          "yī",
          "qǐ",
          "qù",
          "tú",
          "shū",
          "guǎn",
          "huò",
          "zhě",
          "jiāo",
          "yóu",
          "ba"
        ],
        "vietnamese": "Thế lần sau chúng ta cùng đi thư viện hoặc đi ngoại khóa nhé.",
        "tip": "Jiāoyóu (giáo du) đọc là giao du, không phải giáo dục."
      }
    ]
  }
];
