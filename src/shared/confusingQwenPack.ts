import type { ConfusingWordPair } from "./grammarExtra";

/**
 * +30 Cặp từ dễ nhầm lẫn kinh điển do Qwen 3.5 9B biên soạn.
 */
export const QWEN_EXTRA_CONFUSING_WORDS: ConfusingWordPair[] = [
  {
    "id": "cw-q-01",
    "hsk": 1,
    "title": "穿 (chuān) vs 戴 (dài) — Mặc quần áo/đi giày vs đeo phụ kiện/mũ/kính",
    "words": [
      {
        "hanzi": "穿",
        "pinyin": "chuān",
        "coreRule": "Dùng cho quần áo, giày dép (mặc vào người)",
        "exampleHanzi": "我穿了一件新衬衫。",
        "examplePinyin": "Wǒ chuān le yī jiàn xīn chènshān.",
        "exampleVi": "Tôi mặc một chiếc áo sơ mi mới."
      },
      {
        "hanzi": "戴",
        "pinyin": "dài",
        "coreRule": "Dùng cho phụ kiện, mũ, kính, đồng hồ (đeo lên người)",
        "exampleHanzi": "他戴着眼镜和帽子。",
        "examplePinyin": "Tā dài zhe yǎnjìng hé màozi.",
        "exampleVi": "Anh ấy đeo kính và đội mũ."
      }
    ],
    "quickTip": "Mẹo nhớ: Quần áo thì 'thoát' (xuất hiện từ bên trong ra) nên dùng 穿; Phụ kiện như kính/mũ là 'đặt lên đầu' nên dùng 戴.",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___",
      "options": [
        "穿",
        "戴"
      ],
      "correct": "戴",
      "explanation": "Vì 'kính mắt' là phụ kiện đeo lên mặt, nên dùng 戴."
    }
  },
  {
    "id": "cw-q-02",
    "hsk": 1,
    "title": "玩 (wán) vs 打 (dǎ) — Chơi chung chung vs chơi thể thao dùng tay",
    "words": [
      {
        "hanzi": "玩",
        "pinyin": "wán",
        "coreRule": "Chơi chung chung, chơi đồ vật giải trí (đồ chơi, điện thoại)",
        "exampleHanzi": "孩子们在公园里玩。",
        "examplePinyin": "Háizimen zài gōngyuán lǐ wán.",
        "exampleVi": "Trẻ em đang chơi trong công viên."
      },
      {
        "hanzi": "打",
        "pinyin": "dǎ",
        "coreRule": "Chơi các môn thể thao dùng tay hoặc dụng cụ (tennis, cầu lông, bóng bàn)",
        "exampleHanzi": "他正在打篮球。",
        "examplePinyin": "Tā zhèngzài dǎ lánqiú.",
        "exampleVi": "Anh ấy đang chơi bóng rổ."
      }
    ],
    "quickTip": "Mẹo nhớ: Nếu là thể thao dùng vợt/bóng thì 'đánh' (打); nếu chỉ nói chung chung vui vẻ thì 'chơi' (玩).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___",
      "options": [
        "玩",
        "打"
      ],
      "correct": "打",
      "explanation": "Vì 'bóng bàn' là môn thể thao dùng vợt, nên dùng 打."
    }
  },
  {
    "id": "cw-q-03",
    "hsk": 1,
    "title": "离 (lí) vs 从 (cóng) — Khoảng cách giữa A và B vs xuất phát từ A",
    "words": [
      {
        "hanzi": "离",
        "pinyin": "lí",
        "coreRule": "Chỉ khoảng cách, sự xa cách (cách... bao nhiêu)",
        "exampleHanzi": "学校离我家很近。",
        "examplePinyin": "Xuéxiào lí wǒ jiā hěn jìn.",
        "exampleVi": "Trường học cách nhà tôi rất gần."
      },
      {
        "hanzi": "从",
        "pinyin": "cóng",
        "coreRule": "Chỉ điểm xuất phát, đi từ đâu đến đâu (xuất phát từ...)",
        "exampleHanzi": "我早上从家出发。",
        "examplePinyin": "Wǒ zǎoshang cóng jiā chūfā.",
        "exampleVi": "Sáng tôi xuất phát từ nhà."
      }
    ],
    "quickTip": "Mẹo nhớ: 离 = Khoảng cách (xa/gần); 从 = Con đường đi (từ đâu đến).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___",
      "options": [
        "离",
        "从"
      ],
      "correct": "从",
      "explanation": "Vì câu này nói về điểm xuất phát (từ nhà đi ra), nên dùng 从."
    }
  },
  {
    "id": "cw-q-04",
    "hsk": 1,
    "title": "快 (kuài) vs 快要 (kuàiyào) — Nhanh (tính từ) vs sắp sửa (trạng thái)",
    "words": [
      {
        "hanzi": "快",
        "pinyin": "kuài",
        "coreRule": "Tính từ: Nhanh, nhanh chóng (mô tả tốc độ)",
        "exampleHanzi": "他跑得非常快。",
        "examplePinyin": "Tā pǎo de fēicháng kuài.",
        "exampleVi": "Anh ấy chạy rất nhanh."
      },
      {
        "hanzi": "快要",
        "pinyin": "kuàiyào",
        "coreRule": "Trạng thái: Sắp sửa, đang trên bờ (thường đi với động từ)",
        "exampleHanzi": "天快要下雨了。",
        "examplePinyin": "Tiān kuàiyào xiàyǔ le.",
        "exampleVi": "Trời sắp mưa rồi."
      }
    ],
    "quickTip": "Mẹo nhớ: 快 mô tả tốc độ (chạy nhanh); 快要 báo hiệu thời gian (sắp đến).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___",
      "options": [
        "快",
        "快要"
      ],
      "correct": "快要",
      "explanation": "Vì câu này diễn tả sự sắp xảy ra của một sự kiện (sắp tối), nên dùng 快要."
    }
  },
  {
    "id": "cw-q-05",
    "hsk": 1,
    "title": "真 (zhēn) vs 实在 (shízài) — Thật sự (cảm thán) vs quả thực / thực sự",
    "words": [
      {
        "hanzi": "真",
        "pinyin": "zhēn",
        "coreRule": "Cảm thán: Thật là, đúng là (thường đứng trước tính từ/động từ để nhấn mạnh cảm xúc)",
        "exampleHanzi": "今天真热啊！",
        "examplePinyin": "Jīntiān zhēn rè a!",
        "exampleVi": "Hôm nay thật nóng quá!"
      },
      {
        "hanzi": "实在",
        "pinyin": "shízài",
        "coreRule": "Thực sự, quả thực (nhấn mạnh tính xác thực của sự việc)",
        "exampleHanzi": "他实在不知道这件事。",
        "examplePinyin": "Tā shízài bù zhīdào zhè jiàn shì.",
        "exampleVi": "Anh ấy quả thực không biết chuyện này."
      }
    ],
    "quickTip": "Mẹo nhớ: 真 dùng để 'cảm thán' (Wow, thật là...); 实在 dùng để 'logic/xác thực' (Thực ra thì...).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___",
      "options": [
        "真",
        "实在"
      ],
      "correct": "真",
      "explanation": "Vì câu này là cảm thán về thời tiết (nóng quá), nên dùng 真."
    }
  },
  {
    "id": "cw-q-06",
    "hsk": 1,
    "title": "会 (huì) vs 能 (néng) — Biết kỹ năng học được vs có khả năng/được phép",
    "words": [
      {
        "hanzi": "会",
        "pinyin": "huì",
        "coreRule": "Chỉ khả năng dựa trên kỹ năng đã học hoặc kinh nghiệm (biết làm, biết nói).",
        "exampleHanzi": "我会游泳。",
        "examplePinyin": "Wǒ huì yóuyǒng.",
        "exampleVi": "Tôi biết bơi."
      },
      {
        "hanzi": "能",
        "pinyin": "néng",
        "coreRule": "Chỉ khả năng vật lý, điều kiện thuận lợi hoặc sự cho phép (được phép).",
        "exampleHanzi": "今天天气好，我们能去公园。",
        "examplePinyin": "Jīntiān tiānqì hǎo, wǒmen néng qù gōngyuán.",
        "exampleVi": "Thời tiết hôm nay tốt, chúng tôi có thể đi công viên."
      }
    ],
    "quickTip": "Học được thì dùng '会' (biết bơi, biết nấu ăn); Có điều kiện hoặc được phép thì dùng '能'.",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___: Tôi biết nói tiếng Trung.",
      "options": [
        "会",
        "能"
      ],
      "correct": "会",
      "explanation": "Vì 'nói tiếng Trung' là một kỹ năng đã học được, nên dùng '会'."
    }
  },
  {
    "id": "cw-q-07",
    "hsk": 1,
    "title": "都 (dōu) vs 也 (yě) — Đều (tất cả) vs cũng (thêm vào)",
    "words": [
      {
        "hanzi": "都",
        "pinyin": "dōu",
        "coreRule": "Chỉ toàn bộ, tất cả các đối tượng trong nhóm (đứng sau chủ ngữ hoặc tân ngữ).",
        "exampleHanzi": "我们都喜欢这部电影。",
        "examplePinyin": "Wǒmen dōu xǐhuan zhè bù diànyǐng.",
        "exampleVi": "Chúng tôi đều thích bộ phim này."
      },
      {
        "hanzi": "也",
        "pinyin": "yě",
        "coreRule": "Chỉ sự tương đồng, thêm vào (cũng vậy). Thường đứng sau chủ ngữ.",
        "exampleHanzi": "他喜欢电影，我也喜欢。",
        "examplePinyin": "Tā xǐhuan diànyǐng, wǒ yě xǐhuan.",
        "exampleVi": "Anh ấy thích phim, tôi cũng thích."
      }
    ],
    "quickTip": "'都' bao trùm tất cả (tất cả chúng tôi); '也' nối thêm ý tương tự (anh ấy... thì tôi cũng...).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___: Anh ấy thích ăn cam, tôi cũng thích.",
      "options": [
        "都",
        "也"
      ],
      "correct": "也",
      "explanation": "Vì ý là 'tôi cũng' (thêm vào), nên dùng '也'."
    }
  },
  {
    "id": "cw-q-08",
    "hsk": 1,
    "title": "太 ( tài) vs 很 (hěn) — Quá mức (thường kèm 'l') vs rất (bình thường)",
    "words": [
      {
        "hanzi": "太",
        "pinyin": "tài",
        "coreRule": "Nghĩa là 'quá', 'rất'. Thường đi với '了' để biểu thị cảm xúc (thích hoặc không thích).",
        "exampleHanzi": "这个苹果太好吃了！(Thích)",
        "examplePinyin": "Zhège píngguǒ tài hǎo chī le!",
        "exampleVi": "Quả táo này ngon quá!"
      },
      {
        "hanzi": "很",
        "pinyin": "hěn",
        "coreRule": "Nghĩa là 'rất', 'khá'. Dùng để nhấn mạnh mức độ bình thường, không nhất thiết biểu thị cảm xúc cực đoan.",
        "exampleHanzi": "这个苹果很好吃。",
        "examplePinyin": "Zhège píngguǒ hěn hǎo chī.",
        "exampleVi": "Quả táo này rất ngon."
      }
    ],
    "quickTip": "'太...了' mang sắc thái cảm xúc mạnh (vui mừng, phàn nàn); '很' chỉ mức độ bình thường.",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___: Anh ấy rất cao (nói một cách khách quan).",
      "options": [
        "太",
        "很"
      ],
      "correct": "很",
      "explanation": "Khi nói về đặc điểm bình thường mà không biểu lộ cảm xúc 'quá mức' kèm '了', dùng '很'."
    }
  },
  {
    "id": "cw-q-09",
    "hsk": 2,
    "title": "刚 (gāng) vs 刚才 (gāngcái) — Phó từ 'vừa mới' vs Danh từ thời gian 'lúc nãy'",
    "words": [
      {
        "hanzi": "刚",
        "pinyin": "gāng",
        "coreRule": "Là phó từ (phụ từ), nghĩa là 'vừa mới'. Đứng ngay trước động từ.",
        "exampleHanzi": "我刚吃完饭。",
        "examplePinyin": "Wǒ gāng chī wán fàn.",
        "exampleVi": "Tôi vừa mới ăn cơm xong."
      },
      {
        "hanzi": "刚才",
        "pinyin": "gāngcái",
        "coreRule": "Là danh từ chỉ thời gian, nghĩa là 'lúc nãy', 'vừa rồi'. Đứng trước động từ.",
        "exampleHanzi": "我刚才在睡觉。",
        "examplePinyin": "Wǒ gāngcái zài shuìjiào.",
        "exampleVi": "Lúc nãy tôi đang ngủ."
      }
    ],
    "quickTip": "'刚' đi trực tiếp với hành động (vừa làm gì); '刚才' là thời điểm cụ thể trong quá khứ (lúc nãy, lúc ấy).",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___: Tôi vừa mới đến.",
      "options": [
        "刚",
        "刚才"
      ],
      "correct": "刚",
      "explanation": "'Vừa mới' là trạng thái diễn ra ngay trước đó, dùng phó từ '刚' đứng trước động từ 'đến'."
    }
  },
  {
    "id": "cw-q-10",
    "hsk": 2,
    "title": "帮 (bāng) vs 帮忙 (bāngmáng) — Động từ có tân ngữ trực tiếp vs Động từ ly hợp",
    "words": [
      {
        "hanzi": "帮",
        "pinyin": "bāng",
        "coreRule": "Động từ thường, cần tân ngữ chỉ người được giúp (Ai?). Cấu trúc: 帮 + Người + Việc.",
        "exampleHanzi": "我帮你买书。",
        "examplePinyin": "Wǒ bāng nǐ mǎi shū.",
        "exampleVi": "Tôi giúp bạn mua sách."
      },
      {
        "hanzi": "帮忙",
        "pinyin": "bāngmáng",
        "coreRule": "Động từ ly hợp (không có tân ngữ người). Cấu trúc: 帮 + Người + 帮忙 + Việc.",
        "exampleHanzi": "我帮你帮忙买书。",
        "examplePinyin": "Wǒ bāng nǐ bāngmáng mǎi shū.",
        "exampleVi": "Tôi giúp bạn việc mua sách."
      }
    ],
    "quickTip": "'帮' đi kèm người được giúp (bạn); '帮忙' là cụm từ chỉ hành động giúp đỡ chung chung, không lặp lại người ở giữa.",
    "quiz": {
      "sentence": "Câu tiếng Trung có chỗ trống ___: Tôi giúp mẹ dọn nhà.",
      "options": [
        "帮",
        "帮忙"
      ],
      "correct": "帮",
      "explanation": "Vì câu có tân ngữ chỉ người cụ thể là 'mẹ' (我妈), nên dùng động từ '帮'."
    }
  },
  {
    "id": "cw-q-21",
    "hsk": 3,
    "title": "终于 (zhōngyú) vs 最后 (zuìhòu) — Cuối cùng thì vs Sau cùng",
    "words": [
      {
        "hanzi": "终于",
        "pinyin": "zhōngyú",
        "coreRule": "Nhấn mạnh sự mong đợi, chờ đợi lâu mới đạt được kết quả.",
        "exampleHanzi": "我终于考上了大学。",
        "examplePinyin": "Wǒ zhōngyú kǎo shàng le dàxué.",
        "exampleVi": "Cuối cùng thì tôi cũng đỗ đại học."
      },
      {
        "hanzi": "最后",
        "pinyin": "zuìhòu",
        "coreRule": "Chỉ thứ tự cuối cùng trong một chuỗi sự việc hoặc kết quả cuối cùng.",
        "exampleHanzi": "故事的最后是悲剧。",
        "examplePinyin": "Gùshì de zuìhòu shì bēijù.",
        "exampleVi": "Kết thúc của câu chuyện là bi kịch."
      }
    ],
    "quickTip": "Dùng 'Cuối cùng thì' khi bạn đã chờ đợi; dùng 'Sau cùng' khi liệt kê thứ tự A -> B -> C (C là sau cùng).",
    "quiz": {
      "sentence": "Tôi đã chờ rất lâu và ___ gặp lại anh ấy.",
      "options": [
        "终于",
        "最后"
      ],
      "correct": "终于",
      "explanation": "Vì ngữ cảnh nhấn mạnh sự mong đợi sau khi chờ đợi lâu."
    }
  },
  {
    "id": "cw-q-22",
    "hsk": 3,
    "title": "一定 (yīdìng) vs 必须 (bìxū) — Chắc chắn vs Bắt buộc",
    "words": [
      {
        "hanzi": "一定",
        "pinyin": "yīdìng",
        "coreRule": "Thể hiện sự chắc chắn, cam kết hoặc dự đoán chắc chắn sẽ xảy ra.",
        "exampleHanzi": "我明天一定会来。",
        "examplePinyin": "Wǒ míngtiān yīdìng huì lái.",
        "exampleVi": "Tôi nhất định sẽ đến ngày mai."
      },
      {
        "hanzi": "必须",
        "pinyin": "bìxū",
        "coreRule": "Thể hiện sự bắt buộc, quy định hoặc yêu cầu khách quan phải làm.",
        "exampleHanzi": "学生必须穿校服。",
        "examplePinyin": "Xuéshēng bìxū chuān xuéfú.",
        "exampleVi": "Học sinh bắt buộc phải mặc đồng phục."
      }
    ],
    "quickTip": "'Chắc chắn' là tâm trạng/dự đoán; 'Bắt buộc' là quy tắc/khoán sách.",
    "quiz": {
      "sentence": "Theo quy định, bạn ___ đeo khẩu trang khi vào bệnh viện.",
      "options": [
        "一定",
        "必须"
      ],
      "correct": "必须",
      "explanation": "Vì đây là yêu cầu bắt buộc theo quy định."
    }
  },
  {
    "id": "cw-q-23",
    "hsk": 3,
    "title": "其实 (qíshí) vs 本来 (běnlái) — Thực ra vs Vốn dĩ",
    "words": [
      {
        "hanzi": "其实",
        "pinyin": "qíshí",
        "coreRule": "Dùng để sửa lại nhận định sai lệch của người nghe, nghĩa là 'thực ra' (trái với dự đoán).",
        "exampleHanzi": "他看起来很凶，其实很温柔。",
        "examplePinyin": "Tā kàn qǐlái hěn xiōng, qíshí hěn wēnróu.",
        "exampleVi": "Anh ấy trông dữ tợn, thực ra lại rất dịu dàng."
      },
      {
        "hanzi": "本来",
        "pinyin": "běnlái",
        "coreRule": "Chỉ trạng thái ban đầu, gốc rễ hoặc kế hoạch ban đầu trước khi thay đổi.",
        "exampleHanzi": "我本来想去的，但是下雨了。",
        "examplePinyin": "Wǒ běnlái xiǎng qù de, dànshì xià yǔ le.",
        "exampleVi": "Vốn dĩ tôi muốn đi, nhưng trời mưa rồi."
      }
    ],
    "quickTip": "'Thực ra' dùng để đính chính; 'Vốn dĩ' dùng để nói về quá khứ/ban đầu trước khi có biến cố.",
    "quiz": {
      "sentence": "Tôi ___ định mua xe, nhưng tiền không đủ.",
      "options": [
        "其实",
        "本来"
      ],
      "correct": "本来",
      "explanation": "Vì ngữ cảnh nói về kế hoạch ban đầu trước khi bị thay đổi."
    }
  },
  {
    "id": "cw-q-24",
    "hsk": 3,
    "title": "关心 (guānxīn) vs 担心 (dānxīn) — Quan tâm vs Lo lắng",
    "words": [
      {
        "hanzi": "关心",
        "pinyin": "guānxīn",
        "coreRule": "Quan tâm, chăm sóc, mong muốn người khác tốt đẹp (tích cực).",
        "exampleHanzi": "我很关心你的健康。",
        "examplePinyin": "Wǒ hěn guānxīn nǐ de jiànkāng.",
        "exampleVi": "Tôi rất quan tâm đến sức khỏe của bạn."
      },
      {
        "hanzi": "担心",
        "pinyin": "dānxīn",
        "coreRule": "Lo lắng, bất an về một điều chưa chắc chắn hoặc có thể xảy ra xấu (tiêu cực).",
        "exampleHanzi": "我担心考试不及格。",
        "examplePinyin": "Wǒ dānxīn kǎoshì bù jígé.",
        "exampleVi": "Tôi lo lắng rằng sẽ trượt kỳ thi."
      }
    ],
    "quickTip": "'Quan tâm' là muốn tốt; 'Lo lắng' là sợ xấu xảy ra.",
    "quiz": {
      "sentence": "Mẹ ___ con nhiều khi con đi xa.",
      "options": [
        "关心",
        "担心"
      ],
      "correct": "关心",
      "explanation": "Vì đây là tình cảm yêu thương, mong muốn con an toàn (tích cực)."
    }
  },
  {
    "id": "cw-q-25",
    "hsk": 3,
    "title": "明白 (míngbái) vs 清楚 (qīngchu) — Hiểu ý vs Rõ ràng",
    "words": [
      {
        "hanzi": "明白",
        "pinyin": "míngbái",
        "coreRule": "Hiểu rõ ý nghĩa, nội dung của lời nói hoặc sự việc (tâm trí).",
        "exampleHanzi": "我不明白你的意思。",
        "examplePinyin": "Wǒ bù míngbái nǐ de yìsi.",
        "exampleVi": "Tôi không hiểu ý bạn."
      },
      {
        "hanzi": "清楚",
        "pinyin": "qīngchu",
        "coreRule": "Rõ ràng, phân biệt được (về thị giác, thính giác hoặc tình hình cụ thể).",
        "exampleHanzi": "字迹很清楚。",
        "examplePinyin": "Zìjì hěn qīngchu.",
        "exampleVi": "Chữ viết rất rõ ràng."
      }
    ],
    "quickTip": "'Hiểu' là nắm được ý; 'Rõ' là nhìn thấy/nghe thấy cụ thể không bị mờ.",
    "quiz": {
      "sentence": "Tôi ___ tình hình hiện tại, nhưng chưa hiểu nguyên nhân.",
      "options": [
        "明白",
        "清楚"
      ],
      "correct": "清楚",
      "explanation": "Vì ngữ cảnh nói về việc nhìn thấy/tiếp cận được tình hình (rõ ràng) chứ không phải hiểu sâu ý nghĩa."
    }
  },
  {
    "id": "cw-q-26",
    "hsk": 3,
    "title": "决定 (juédìng) vs 打算 (dǎsuàn) — Quyết định dứt khoát vs Dự định!",
    "words": [
      {
        "hanzi": "决定",
        "pinyin": "juédìng",
        "coreRule": "Quyết định dứt khoát, đã suy nghĩ kỹ và không thay đổi.",
        "exampleHanzi": "我决定明天去北京。",
        "examplePinyin": "Wǒ juédìng míngtiān qù Běijīng.",
        "exampleVi": "Tôi quyết định ngày mai đi Bắc Kinh."
      },
      {
        "hanzi": "打算",
        "pinyin": "dǎsuàn",
        "coreRule": "Dự định, kế hoạch (có thể thay đổi hoặc chưa chắc chắn).",
        "exampleHanzi": "我打算周末去看电影。",
        "examplePinyin": "Wǒ dǎsuàn zhōumò qù kàn diànyǐng.",
        "exampleVi": "Tôi dự định cuối tuần đi xem phim."
      }
    ],
    "quickTip": "Quyết định thì 'chắc chắn', Dự định thì 'có thể đổi'.",
    "quiz": {
      "sentence": "Sau khi cân nhắc kỹ, anh ấy đã ___ làm việc tại công ty đó.",
      "options": [
        "决定",
        "打算"
      ],
      "correct": "决定",
      "explanation": "Vì ngữ cảnh 'cân nhắc kỹ' và 'đã làm' thể hiện sự dứt khoát, không còn thay đổi nên dùng 决定."
    }
  },
  {
    "id": "cw-q-27",
    "hsk": 3,
    "title": "发生 (fāshēng) vs 出现 (chūxiàn) — Xảy ra vs Xuất hiện!",
    "words": [
      {
        "hanzi": "发生",
        "pinyin": "fāshēng",
        "coreRule": "Xảy ra (thường dùng cho sự việc, tai nạn, chiến tranh, bệnh tật...)",
        "exampleHanzi": "这里发生了地震。",
        "examplePinyin": "Zhèlǐ fāshēng le dìzhèn.",
        "exampleVi": "Ở đây đã xảy ra động đất."
      },
      {
        "hanzi": "出现",
        "pinyin": "chūxiàn",
        "coreRule": "Xuất hiện (người, vật cụ thể hoặc vấn đề trừu tượng)",
        "exampleHanzi": "他突然出现了一个问题。",
        "examplePinyin": "Tā tūrán chūxiàn le yīgè wèntí.",
        "exampleVi": "Đột nhiên xuất hiện một vấn đề."
      }
    ],
    "quickTip": "Tai nạn/chuyện lớn dùng 发生; Người/Vật/Vấn đề cụ thể dùng 出现.",
    "quiz": {
      "sentence": "Trong đám đông, cô ấy đã ___ một cách bất ngờ.",
      "options": [
        "发生",
        "出现"
      ],
      "correct": "出现",
      "explanation": "Chủ ngữ là 'cô ấy' (người), nên dùng 出现 (xuất hiện)."
    }
  },
  {
    "id": "cw-q-28",
    "hsk": 3,
    "title": "经常 (jīngcháng) vs 总是 (zǒngshì) — Thường xuyên vs Lúc nào cũng!",
    "words": [
      {
        "hanzi": "经常",
        "pinyin": "jīngcháng",
        "coreRule": "Thường xuyên (tần suất cao nhưng không phải 100% mọi lúc).",
        "exampleHanzi": "他经常去健身房。",
        "examplePinyin": "Tā jīngcháng qù jiànsēngfáng.",
        "exampleVi": "Anh ấy thường xuyên đến phòng gym."
      },
      {
        "hanzi": "总是",
        "pinyin": "zǒngshì",
        "coreRule": "Lúc nào cũng (100%, lặp lại liên tục, đôi khi mang nghĩa tiêu cực).",
        "exampleHanzi": "他总是不守时。",
        "examplePinyin": "Tā zǒngshì bù shǒushí.",
        "exampleVi": "Anh ấy lúc nào cũng không đúng giờ."
      }
    ],
    "quickTip": "Thường xuyên là 'nhiều lần', Lúc nào cũng là 'mỗi lần đều vậy'.",
    "quiz": {
      "sentence": "Mặc dù trời mưa, nhưng anh ấy ___ đến công ty.",
      "options": [
        "经常",
        "总是"
      ],
      "correct": "总是",
      "explanation": "Ngữ cảnh 'mặc dù trời mưa' vẫn làm việc thể hiện sự nhất quán 100%, nên dùng 总是."
    }
  },
  {
    "id": "cw-q-29",
    "hsk": 3,
    "title": "提高 (tígāo) vs 增加 (zēngjiā) — Nâng cao vs Tăng thêm!",
    "words": [
      {
        "hanzi": "提高",
        "pinyin": "tígāo",
        "coreRule": "Nâng cao (trình độ, chất lượng, hiệu quả, sức khỏe...)",
        "exampleHanzi": "我们要提高英语水平。",
        "examplePinyin": "Wǒmen yào tígāo Yīngyǔ shuǐpíng.",
        "exampleVi": "Chúng ta cần nâng cao trình độ tiếng Anh."
      },
      {
        "hanzi": "增加",
        "pinyin": "zēngjiā",
        "coreRule": "Tăng thêm (số lượng, khối lượng, dân số...)",
        "exampleHanzi": "人口正在不断增加。",
        "examplePinyin": "Rénkǒu zhèngzài bùduàn zēngjiā.",
        "exampleVi": "Dân số đang không ngừng tăng thêm."
      }
    ],
    "quickTip": "Chất lượng/Trình độ dùng 提高; Số lượng/Dân số dùng 增加.",
    "quiz": {
      "sentence": "Công ty cần ___ sản xuất để đáp ứng nhu cầu thị trường.",
      "options": [
        "提高",
        "增加"
      ],
      "correct": "增加",
      "explanation": "Trong ngữ cảnh này, mục tiêu là làm nhiều ra (số lượng) chứ không phải nâng chất lượng sản phẩm."
    }
  },
  {
    "id": "cw-q-30",
    "hsk": 3,
    "title": "合适 (héshì) vs 适合 (shìhé) — Phù hợp vs Hợp với!",
    "words": [
      {
        "hanzi": "合适",
        "pinyin": "héshì",
        "coreRule": "Tính từ 'phù hợp' (không mang tân ngữ trực tiếp, đứng sau động từ hoặc làm vị ngữ).",
        "exampleHanzi": "这个时间很合适。",
        "examplePinyin": "Zhège shíjiān hěn héshì.",
        "exampleVi": "Giờ này rất phù hợp."
      },
      {
        "hanzi": "适合",
        "pinyin": "shìhé",
        "coreRule": "Động từ 'hợp với' (cần có tân ngữ chỉ người/vật: 适合 + ai/cái gì).",
        "exampleHanzi": "这件衣服很适合你。",
        "examplePinyin": "Zhè jiàn yīfu hěn shìhé nǐ.",
        "exampleVi": "Chiếc áo này rất hợp với bạn."
      }
    ],
    "quickTip": "Có 'với ai/cái gì' thì dùng 适合; Chỉ nói chung là 'phù hợp' thì dùng 合适.",
    "quiz": {
      "sentence": "Phương án này ___ với kế hoạch của chúng tôi.",
      "options": [
        "合适",
        "适合"
      ],
      "correct": "适合",
      "explanation": "Câu có tân ngữ 'với kế hoạch' (hợp với cái gì), nên dùng động từ 适合."
    }
  }
];
