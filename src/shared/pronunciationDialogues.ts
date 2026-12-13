import type { PronunciationSentence, SyllableInfo, ToneNumber } from "./types";

export interface InteractiveDialogueTurn {
  id: string;
  speaker: "A" | "B";
  gender: "female" | "male";
  hanzi: string;
  pinyin: string;
  syllablePinyins: string[];
  vietnamese: string;
  tip: string;
}

export interface InteractiveDialogue {
  id: string;
  hsk: 1 | 2 | 3;
  topic: string;
  icon: string;
  title: string;
  subtitle: string;
  roleA: { name: string; gender: "female" | "male" };
  roleB: { name: string; gender: "female" | "male" };
  cultureNote: string;
  turns: InteractiveDialogueTurn[];
}

const TONE_MARK_MAP: Record<string, ToneNumber> = {
  ā: 1, ē: 1, ī: 1, ō: 1, ū: 1, ǖ: 1, Ā: 1, Ē: 1, Ī: 1, Ō: 1, Ū: 1, Ǖ: 1,
  á: 2, é: 2, í: 2, ó: 2, ú: 2, ǘ: 2, Á: 2, É: 2, Í: 2, Ó: 2, Ú: 2, Ǘ: 2,
  ǎ: 3, ě: 3, ǐ: 3, ǒ: 3, ǔ: 3, ǚ: 3, Ǎ: 3, Ě: 3, Ǐ: 3, Ǒ: 3, Ǔ: 3, Ǚ: 3,
  à: 4, è: 4, ì: 4, ò: 4, ù: 4, ǜ: 4, À: 4, È: 4, Ì: 4, Ò: 4, Ù: 4, Ǜ: 4,
};

export function detectToneFromPinyin(syl: string): ToneNumber {
  for (const ch of syl) {
    const t = TONE_MARK_MAP[ch];
    if (t) return t;
  }
  return 5;
}

function buildVnTipForSyllable(pinyin: string, tone: ToneNumber): string {
  const low = pinyin.toLowerCase();
  const hints: string[] = [];
  if (/^(p|t|k|q|ch|c)/.test(low)) {
    hints.push("Bật luồng hơi rõ ở phụ âm đầu.");
  } else if (/^(zh|sh|r)/.test(low)) {
    hints.push("Cuộn đầu lưỡi chạm vòm miệng cứng.");
  } else if (/^(z|s)/.test(low)) {
    hints.push("Giữ đầu lưỡi phẳng ngay sau răng trên.");
  } else if (/^(j|x)/.test(low)) {
    hints.push("Môi hơi dẹt, mặt lưỡi nâng mềm.");
  }
  if (low.includes("ü") || low.includes("ǘ") || low.includes("ǚ") || low.includes("ǜ") || /^[jqxy]u/.test(low)) {
    hints.push("Chu môi tròn như huýt sáo cho âm ü.");
  }
  const toneDesc: Record<ToneNumber, string> = {
    1: "Giữ cao và phẳng ngang (55).",
    2: "Kéo dứt khoát đi lên (35).",
    3: "Hạ trầm xuống đáy giọng (214).",
    4: "Rơi nhanh mạnh từ cao xuống thấp (51).",
    5: "Đọc ngắn, nhẹ, thả lỏng cổ họng.",
  };
  hints.push(toneDesc[tone]);
  return hints.join(" ");
}

/**
 * Chuyển bất kỳ câu chữ Hán + danh sách Pinyin từng chữ thành PronunciationSentence đầy đủ
 * để dùng chung bộ chấm ELSA từng âm tiết + đường cao độ Chao 1–5.
 */
export function buildSentenceFromParts(params: {
  id: string;
  hsk: 1 | 2 | 3;
  topic: string;
  hanzi: string;
  pinyin: string;
  syllablePinyins: string[];
  vietnamese: string;
  difficulty: "Dễ" | "Trung bình" | "Khó";
  focusTip: string;
}): PronunciationSentence {
  const chars = Array.from(params.hanzi).filter((c) => /[\u4e00-\u9fff]/.test(c));
  const syllables: SyllableInfo[] = chars.map((ch, idx) => {
    const py = params.syllablePinyins[idx] ?? "";
    const tone = detectToneFromPinyin(py);
    return {
      hanzi: ch,
      pinyin: py || ch,
      tone,
      ipa: `/${py || ch}/`,
      vnTip: buildVnTipForSyllable(py, tone),
    };
  });

  return {
    id: params.id,
    hsk: params.hsk,
    topic: params.topic,
    hanzi: params.hanzi,
    pinyin: params.pinyin,
    vietnamese: params.vietnamese,
    difficulty: params.difficulty,
    focusTip: params.focusTip,
    syllables,
  };
}

/**
 * 10 Kịch bản Hội thoại Đối đáp 2 Chiều (A ↔ B) với giọng Neural Nam & Nữ xen kẽ.
 */
export const INTERACTIVE_DIALOGUES: InteractiveDialogue[] = [
  {
    id: "dlg-greet",
    hsk: 1,
    topic: "Chào hỏi",
    icon: "👋",
    title: "Làm quen & Giới thiệu bản thân",
    subtitle: "Chào hỏi, hỏi tên, quốc tịch và nghề nghiệp cơ bản",
    roleA: { name: "Tiểu Mỹ (Nữ bản xứ)", gender: "female" },
    roleB: { name: "Minh (Bạn · Học viên)", gender: "male" },
    cultureNote: "Khi mới gặp, thêm 请问 (qǐngwèn) trước câu hỏi và dùng 您好 (nín hǎo) với người lớn tuổi giúp tạo thiện cảm ngay lập tức.",
    turns: [
      {
        id: "dlg-greet-1",
        speaker: "A",
        gender: "female",
        hanzi: "你好！请问你叫什么名字？",
        pinyin: "Nǐ hǎo! Qǐngwèn nǐ jiào shénme míngzi?",
        syllablePinyins: ["nǐ", "hǎo", "qǐng", "wèn", "nǐ", "jiào", "shén", "me", "míng", "zi"],
        vietnamese: "Xin chào! Xin hỏi bạn tên là gì?",
        tip: "你好 biến điệu thành ní hǎo; 什么 đọc shénme (thanh nhẹ ở me).",
      },
      {
        id: "dlg-greet-2",
        speaker: "B",
        gender: "male",
        hanzi: "你好，我叫阿明，我是越南人。",
        pinyin: "Nǐ hǎo, wǒ jiào Āmíng, wǒ shì Yuènán rén.",
        syllablePinyins: ["nǐ", "hǎo", "wǒ", "jiào", "ā", "míng", "wǒ", "shì", "yuè", "nán", "rén"],
        vietnamese: "Xin chào, tôi tên là Minh, tôi là người Việt Nam.",
        tip: "Chữ 越 (yuè) tròn môi âm ü-e rơi thanh 4; 人 (rén) cuộn lưỡi kéo thanh 2.",
      },
      {
        id: "dlg-greet-3",
        speaker: "A",
        gender: "female",
        hanzi: "很高兴认识你！你来中国多久了？",
        pinyin: "Hěn gāoxìng rènshi nǐ! Nǐ lái Zhōngguó duō jiǔ le?",
        syllablePinyins: ["hěn", "gāo", "xìng", "rèn", "shi", "nǐ", "nǐ", "lái", "zhōng", "guó", "duō", "jiǔ", "le"],
        vietnamese: "Rất vui được làm quen! Bạn sang Trung Quốc bao lâu rồi?",
        tip: "认识 đọc thanh nhẹ ở 识 (rènshi); 中 cuộn lưỡi giữ cao thanh 1.",
      },
      {
        id: "dlg-greet-4",
        speaker: "B",
        gender: "male",
        hanzi: "我刚来三个月，正在自学中文。",
        pinyin: "Wǒ gāng lái sān gè yuè, zhèngzài zìxué Zhōngwén.",
        syllablePinyins: ["wǒ", "gāng", "lái", "sān", "gè", "yuè", "zhèng", "zài", "zì", "xué", "zhōng", "wén"],
        vietnamese: "Tôi mới sang 3 tháng, đang tự học tiếng Trung.",
        tip: "Phân biệt rõ 正 (zhèng — uốn lưỡi) với 在 / 自 (zài / zì — lưỡi thẳng).",
      },
      {
        id: "dlg-greet-5",
        speaker: "A",
        gender: "female",
        hanzi: "你的中文发音很标准啊！",
        pinyin: "Nǐ de Zhōngwén fāyīn hěn biāozhǔn a!",
        syllablePinyins: ["nǐ", "de", "zhōng", "wén", "fā", "yīn", "hěn", "biāo", "zhǔn", "a"],
        vietnamese: "Phát âm tiếng Trung của bạn chuẩn lắm đấy!",
        tip: "发音 (fāyīn) hai thanh 1 cao phẳng liên tiếp; 准 (zhǔn) cuộn lưỡi thanh 3.",
      },
      {
        id: "dlg-greet-6",
        speaker: "B",
        gender: "male",
        hanzi: "谢谢夸奖，以后请多多指教！",
        pinyin: "Xièxie kuājiǎng, yǐhòu qǐng duōduō zhǐjiào!",
        syllablePinyins: ["xiè", "xie", "kuā", "jiǎng", "yǐ", "hòu", "qǐng", "duō", "duō", "zhǐ", "jiào"],
        vietnamese: "Cảm ơn bạn quá khen, sau này mong bạn chỉ bảo nhiều nhé!",
        tip: "夸 (kuā) bật hơi sâu từ cuống họng; 请 (qǐng) bật hơi môi dẹt.",
      },
    ],
  },
  {
    id: "dlg-milktea",
    hsk: 1,
    topic: "Ẩm thực",
    icon: "🧋",
    title: "Gọi trà sữa chọn đường & đá",
    subtitle: "Order đồ uống, chọn phần đường, lượng đá và quét mã thanh toán",
    roleA: { name: "Nhân viên quán (Nữ)", gender: "female" },
    roleB: { name: "Khách hàng (Nam)", gender: "male" },
    cultureNote: "Tại Trung Quốc hay gọi mức đường là 五分糖 (50% đường), 三分糖 (30% đường), 少冰 (ít đá), 去冰 (không đá).",
    turns: [
      {
        id: "dlg-mt-1",
        speaker: "A",
        gender: "female",
        hanzi: "欢迎光临！请问今天想喝点什么？",
        pinyin: "Huānyíng guānglín! Qǐngwèn jīntiān xiǎng hē diǎn shénme?",
        syllablePinyins: ["huān", "yíng", "guāng", "lín", "qǐng", "wèn", "jīn", "tiān", "xiǎng", "hē", "diǎn", "shén", "me"],
        vietnamese: "Chào mừng quý khách! Hôm nay bạn muốn uống gì ạ?",
        tip: "光临 (guānglín) câu chào quen thuộc ở mọi quán ăn/cửa hàng Trung Quốc.",
      },
      {
        id: "dlg-mt-2",
        speaker: "B",
        gender: "male",
        hanzi: "我要一杯大杯的珍珠奶茶。",
        pinyin: "Wǒ yào yì bēi dà bēi de zhēnzhū nǎichá.",
        syllablePinyins: ["wǒ", "yào", "yì", "bēi", "dà", "bēi", "de", "zhēn", "zhū", "nǎi", "chá"],
        vietnamese: "Cho tôi một ly lớn trà sữa trân châu.",
        tip: "一杯 đọc biến điệu yì bēi; 茶 (chá) cuộn lưỡi và bật hơi mạnh.",
      },
      {
        id: "dlg-mt-3",
        speaker: "A",
        gender: "female",
        hanzi: "好的，请问要几分糖，少冰还是正常冰？",
        pinyin: "Hǎo de, qǐngwèn yào jǐ fēn táng, shǎo bīng háishi zhèngcháng bīng?",
        syllablePinyins: ["hǎo", "de", "qǐng", "wèn", "yào", "jǐ", "fēn", "táng", "shǎo", "bīng", "hái", "shi", "zhèng", "cháng", "bīng"],
        vietnamese: "Vâng, bạn muốn mấy phần đường, ít đá hay đá bình thường?",
        tip: "糖 (táng) bật hơi 'th'; 还是 (háishi) dùng trong câu hỏi lựa chọn.",
      },
      {
        id: "dlg-mt-4",
        speaker: "B",
        gender: "male",
        hanzi: "五分糖，少冰，谢谢。",
        pinyin: "Wǔ fēn táng, shǎo bīng, xièxie.",
        syllablePinyins: ["wǔ", "fēn", "táng", "shǎo", "bīng", "xiè", "xie"],
        vietnamese: "50% đường, ít đá, cảm ơn bạn.",
        tip: "Câu cực gọn dễ nhớ: 五分糖 (nửa đường), 少冰 (ít đá).",
      },
      {
        id: "dlg-mt-5",
        speaker: "A",
        gender: "female",
        hanzi: "一共十八块钱，请这边扫码付款。",
        pinyin: "Yígòng shíbā kuài qián, qǐng zhèbiān sǎomǎ fùkuǎn.",
        syllablePinyins: ["yí", "gòng", "shí", "bā", "kuài", "qián", "qǐng", "zhè", "biān", "sǎo", "mǎ", "fù", "kuǎn"],
        vietnamese: "Tổng cộng 18 tệ, mời bạn quét mã thanh toán bên này.",
        tip: "一共 biến điệu yígòng; 扫码 (sǎomǎ → sáomǎ biến điệu thanh 3).",
      },
      {
        id: "dlg-mt-6",
        speaker: "B",
        gender: "male",
        hanzi: "付好了，我可以用微信支付吗？",
        pinyin: "Fù hǎo le, wǒ kěyǐ yòng Wēixìn zhīfù ma?",
        syllablePinyins: ["fù", "hǎo", "le", "wǒ", "kě", "yǐ", "yòng", "wēi", "xìn", "zhī", "fù", "ma"],
        vietnamese: "Tôi thanh toán xong rồi, tôi có thể dùng WeChat Pay không?",
        tip: "可以 biến điệu kéyǐ; 微信支付 (Wēixìn zhīfù = WeChat Pay).",
      },
    ],
  },
  {
    id: "dlg-restaurant",
    hsk: 1,
    topic: "Ẩm thực",
    icon: "🍲",
    title: "Đặt món & Chỉnh độ cay ở quán ăn",
    subtitle: "Hỏi món đặc sản, dặn ít cay và gọi tính tiền",
    roleA: { name: "Phục vụ nhà hàng (Nữ)", gender: "female" },
    roleB: { name: "Thực khách (Nam)", gender: "male" },
    cultureNote: "Đi ăn ở Tứ Xuyên/Trùng Khánh nhớ nói 微辣 (wēilà — cay nhẹ) hoặc 免辣 (miǎnlà — không cay) vì 'ít cay' bên Trung vẫn rất cay!",
    turns: [
      {
        id: "dlg-res-1",
        speaker: "A",
        gender: "female",
        hanzi: "您好，请问几位？现在可以点菜吗？",
        pinyin: "Nín hǎo, qǐngwèn jǐ wèi? Xiànzài kěyǐ diǎncài ma?",
        syllablePinyins: ["nín", "hǎo", "qǐng", "wèn", "jǐ", "wèi", "xiàn", "zài", "kě", "yǐ", "diǎn", "cài", "ma"],
        vietnamese: "Xin chào, bàn mấy vị ạ? Bây giờ gọi món được chưa ạ?",
        tip: "位 (wèi) là lượng từ lịch sự cho người; 点菜 (diǎncài) là gọi món.",
      },
      {
        id: "dlg-res-2",
        speaker: "B",
        gender: "male",
        hanzi: "我们两位，请问这里什么菜最好吃？",
        pinyin: "Wǒmen liǎng wèi, qǐngwèn zhèlǐ shénme cài zuì hǎochī?",
        syllablePinyins: ["wǒ", "men", "liǎng", "wèi", "qǐng", "wèn", "zhè", "lǐ", "shén", "me", "cài", "zuì", "hǎo", "chī"],
        vietnamese: "Chúng tôi đi 2 người, xin hỏi ở đây món nào ngon nhất?",
        tip: "Dùng 两 (liǎng) trước lượng từ 位, không dùng 二 (èr)!",
      },
      {
        id: "dlg-res-3",
        speaker: "A",
        gender: "female",
        hanzi: "我们的宫保鸡丁和牛肉面都很受欢迎。",
        pinyin: "Wǒmen de Gōngbǎo jīdīng hé niúròumiàn dōu hěn shòu huānyíng.",
        syllablePinyins: ["wǒ", "men", "de", "gōng", "bǎo", "jī", "dīng", "hé", "niú", "ròu", "miàn", "dōu", "hěn", "shòu", "huān", "yíng"],
        vietnamese: "Gà xào Cung Bảo và mì bò của quán rất được ưa chuộng.",
        tip: "受欢迎 (shòu huānyíng) = được yêu thích/ưa chuộng.",
      },
      {
        id: "dlg-res-4",
        speaker: "B",
        gender: "male",
        hanzi: "好，各来一份，请做微辣，不要放香菜。",
        pinyin: "Hǎo, gè lái yí fèn, qǐng zuò wēilà, búyào fàng xiāngcài.",
        syllablePinyins: ["hǎo", "gè", "lái", "yí", "fèn", "qǐng", "zuò", "wēi", "là", "bú", "yào", "fàng", "xiāng", "cài"],
        vietnamese: "Vâng, mỗi món 1 phần, làm cay nhẹ thôi và đừng bỏ rau mùi nhé.",
        tip: "不要 biến điệu búyào; 香菜 (xiāngcài = rau mùi/ngò rí).",
      },
      {
        id: "dlg-res-5",
        speaker: "A",
        gender: "female",
        hanzi: "记下来了，马上为您上菜，请稍等。",
        pinyin: "Jì xiàlái le, mǎshàng wèi nín shàngcài, qǐng shāoděng.",
        syllablePinyins: ["jì", "xià", "lái", "le", "mǎ", "shàng", "wèi", "nín", "shàng", "cài", "qǐng", "shāo", "děng"],
        vietnamese: "Em đã ghi lại rồi, lên món cho quý khách ngay, vui lòng đợi chút.",
        tip: "马上 (mǎshàng) = ngay lập tức; 稍等 (shāoděng) = đợi một lát.",
      },
      {
        id: "dlg-res-6",
        speaker: "B",
        gender: "male",
        hanzi: "服务员，买单！请问一共多少钱？",
        pinyin: "Fúwùyuán, mǎidān! Qǐngwèn yígòng duōshao qián?",
        syllablePinyins: ["fú", "wù", "yuán", "mǎi", "dān", "qǐng", "wèn", "yí", "gòng", "duō", "shao", "qián"],
        vietnamese: "Phục vụ ơi, tính tiền! Xin hỏi tổng cộng bao nhiêu tiền?",
        tip: "买单 (mǎidān) cực phổ biến để gọi tính tiền ở nhà hàng.",
      },
    ],
  },
  {
    id: "dlg-bargain",
    hsk: 2,
    topic: "Mua sắm",
    icon: "🛍️",
    title: "Mặc cả chợ đêm & Mua quà lưu niệm",
    subtitle: "Hỏi giá, trả giá khéo léo và chốt đơn lấy 2 món",
    roleA: { name: "Chủ sạp chợ đêm (Nữ)", gender: "female" },
    roleB: { name: "Khách mua quà (Nam)", gender: "male" },
    cultureNote: "Mua trái cây/đồ khô ở chợ Trung Quốc: 1 斤 (jīn) = 500g = NỬA KÝ Việt Nam! Đừng tưởng 1 斤 là 1 kg kẻo bị tính nhầm giá gấp đôi.",
    turns: [
      {
        id: "dlg-bg-1",
        speaker: "A",
        gender: "female",
        hanzi: "帅哥看看吧，这些熊猫纪念品都是新款！",
        pinyin: "Shuàigē kànkan ba, zhèxiē xióngmāo jìniànpǐn dōu shì xīnkuǎn!",
        syllablePinyins: ["shuài", "gē", "kàn", "kan", "ba", "zhè", "xiē", "xióng", "māo", "jì", "niàn", "pǐn", "dōu", "shì", "xīn", "kuǎn"],
        vietnamese: "Anh đẹp trai xem đi, đồ lưu niệm gấu trúc toàn mẫu mới đấy!",
        tip: "Người bán Trung Quốc rất hay gọi khách là 帅哥 (anh đẹp trai) / 美女 (chị đẹp).",
      },
      {
        id: "dlg-bg-2",
        speaker: "B",
        gender: "male",
        hanzi: "这个熊猫钥匙扣多少钱一个？",
        pinyin: "Zhège xióngmāo yàoshikòu duōshao qián yí gè?",
        syllablePinyins: ["zhè", "ge", "xióng", "māo", "yào", "shi", "kòu", "duō", "shao", "qián", "yí", "gè"],
        vietnamese: "Móc khóa gấu trúc này bao nhiêu tiền một cái?",
        tip: "熊猫 (xióngmāo) bật tròn vần iong; 一个 biến điệu yí gè.",
      },
      {
        id: "dlg-bg-3",
        speaker: "A",
        gender: "female",
        hanzi: "做工很精致，原价五十块钱一个。",
        pinyin: "Zuògōng hěn jīngzhì, yuánjià wǔshí kuài qián yí gè.",
        syllablePinyins: ["zuò", "gōng", "hěn", "jīng", "zhì", "yuán", "jià", "wǔ", "shí", "kuài", "qián", "yí", "gè"],
        vietnamese: "Làm tinh xảo lắm, giá gốc 50 tệ một cái.",
        tip: "原价 (yuánjià) = giá gốc; 块 (kuài) là tệ trong khẩu ngữ.",
      },
      {
        id: "dlg-bg-4",
        speaker: "B",
        gender: "male",
        hanzi: "太贵了！如果买两个，可以便宜一点吗？",
        pinyin: "Tài guì le! Rúguǒ mǎi liǎng gè, kěyǐ piányi yìdiǎn ma?",
        syllablePinyins: ["tài", "guì", "le", "rú", "guǒ", "mǎi", "liǎng", "gè", "kě", "yǐ", "pián", "yi", "yì", "diǎn", "ma"],
        vietnamese: "Đắt quá! Nếu mua 2 cái thì có thể bớt một chút được không?",
        tip: "便宜 đọc piányi (không đọc biànyí!); 一点 biến điệu yìdiǎn.",
      },
      {
        id: "dlg-bg-5",
        speaker: "A",
        gender: "female",
        hanzi: "看你这么有礼貌，两个算你七十块吧！",
        pinyin: "Kàn nǐ zhème yǒu lǐmào, liǎng gè suàn nǐ qīshí kuài ba!",
        syllablePinyins: ["kàn", "nǐ", "zhème", "yǒu", "lǐ", "mào", "liǎng", "gè", "suàn", "nǐ", "qī", "shí", "kuài", "ba"],
        vietnamese: "Thấy bạn lễ phép quá, 2 cái tính bạn 70 tệ thôi nhé!",
        tip: "算你 (suàn nǐ) = tính giá cho bạn là…",
      },
      {
        id: "dlg-bg-6",
        speaker: "B",
        gender: "male",
        hanzi: "好，成交！请帮我装好袋子。",
        pinyin: "Hǎo, chéngjiāo! Qǐng bāng wǒ zhuāng hǎo dàizi.",
        syllablePinyins: ["hǎo", "chéng", "jiāo", "qǐng", "bāng", "wǒ", "zhuāng", "hǎo", "dài", "zi"],
        vietnamese: "Được, chốt đơn! Nhờ bạn bỏ vào túi giúp tôi nhé.",
        tip: "成交 (chéngjiāo) = chốt giá thành công; 袋子 (dàizi) = túi đựng.",
      },
    ],
  },
  {
    id: "dlg-taxi",
    hsk: 2,
    topic: "Di chuyển",
    icon: "🚕",
    title: "Bắt taxi & Hỏi đường đi ga tàu điện",
    subtitle: "Nói điểm đến, hỏi thời gian di chuyển và rẽ trái/phải",
    roleA: { name: "Tài xế taxi (Nam)", gender: "male" },
    roleB: { name: "Hành khách (Nữ)", gender: "female" },
    cultureNote: "Gọi tài xế taxi/xe buýt tại Trung Quốc dùng từ 师傅 (shīfu — sư phụ/bác tài), cực kỳ lịch sự và bản xứ!",
    turns: [
      {
        id: "dlg-tx-1",
        speaker: "A",
        gender: "male",
        hanzi: "您好，请问您要去哪儿？",
        pinyin: "Nín hǎo, qǐngwèn nín yào qù nǎr?",
        syllablePinyins: ["nín", "hǎo", "qǐng", "wèn", "nín", "yào", "qù", "nǎr"],
        vietnamese: "Xin chào, bạn muốn đi đâu ạ?",
        tip: "Chú ý âm nhi hóa 哪儿 (nǎr) cuộn đầu lưỡi cuối âm.",
      },
      {
        id: "dlg-tx-2",
        speaker: "B",
        gender: "female",
        hanzi: "师傅您好，我要去北京南站。",
        pinyin: "Shīfu nín hǎo, wǒ yào qù Běijīng Nánzhàn.",
        syllablePinyins: ["shī", "fu", "nín", "hǎo", "wǒ", "yào", "qù", "běi", "jīng", "nán", "zhàn"],
        vietnamese: "Chào bác tài, tôi muốn đi ga Bắc Kinh Nam.",
        tip: "去 (qù) tròn môi ü bật hơi mạnh; 站 (zhàn) uốn lưỡi rơi thanh 4.",
      },
      {
        id: "dlg-tx-3",
        speaker: "A",
        gender: "male",
        hanzi: "好的，请系好安全带。现在有点堵车。",
        pinyin: "Hǎo de, qǐng jì hǎo ānquándài. Xiànzài yǒudiǎn dǔchē.",
        syllablePinyins: ["hǎo", "de", "qǐng", "jì", "hǎo", "ān", "quán", "dài", "xiàn", "zài", "yǒu", "diǎn", "dǔ", "chē"],
        vietnamese: "Vâng, mời thắt dây an toàn. Giờ hơi tắc đường một chút.",
        tip: "系 đọc jì (thắt dây); 堵车 (dǔchē) = kẹt xe/tắc đường.",
      },
      {
        id: "dlg-tx-4",
        speaker: "B",
        gender: "female",
        hanzi: "大概需要多长时间能到？",
        pinyin: "Dàgài xūyào duō cháng shíjiān néng dào?",
        syllablePinyins: ["dà", "gài", "xū", "yào", "duō", "cháng", "shí", "jiān", "néng", "dào"],
        vietnamese: "Khoảng mất bao lâu thì tới nơi ạ?",
        tip: "需要 (xūyào) âm x+ü tròn môi; 长 (cháng) uốn lưỡi bật hơi.",
      },
      {
        id: "dlg-tx-5",
        speaker: "A",
        gender: "male",
        hanzi: "大约二十分钟，前面红绿灯右转就快到了。",
        pinyin: "Dàyuē èrshí fēnzhōng, qiánmiàn hónglǜdēng yòuzhuǎn jiù kuài dào le.",
        syllablePinyins: ["dà", "yuē", "èr", "shí", "fēn", "zhōng", "qián", "miàn", "hóng", "lǜ", "dēng", "yòu", "zhuǎn", "jiù", "kuài", "dào", "le"],
        vietnamese: "Khoảng 20 phút, rẽ phải ở đèn xanh đèn đỏ phía trước là sắp tới rồi.",
        tip: "绿 (lǜ) giữ chặt môi tròn ü rơi thanh 4.",
      },
      {
        id: "dlg-tx-6",
        speaker: "B",
        gender: "female",
        hanzi: "前面路口停一下就可以，谢谢师傅！",
        pinyin: "Qiánmiàn lùkǒu tíng yíxià jiù kěyǐ, xièxie shīfu!",
        syllablePinyins: ["qián", "miàn", "lù", "kǒu", "tíng", "yí", "xià", "jiù", "kě", "yǐ", "xiè", "xie", "shī", "fu"],
        vietnamese: "Dừng ở ngã tư phía trước là được rồi, cảm ơn bác tài!",
        tip: "停一下 (tíng yíxià) = dừng một lát; 一下 biến điệu yíxià.",
      },
    ],
  },
  {
    id: "dlg-hotel",
    hsk: 2,
    topic: "Du lịch",
    icon: "🏨",
    title: "Check-in khách sạn & Hỏi mật khẩu Wi-Fi",
    subtitle: "Xác nhận đặt phòng, đưa hộ chiếu và hỏi giờ ăn sáng",
    roleA: { name: "Lễ tân khách sạn (Nữ)", gender: "female" },
    roleB: { name: "Du khách (Nam)", gender: "male" },
    cultureNote: "Khi lễ tân đọc số phòng như 801 hay 312, số 1 luôn được đọc là 'yāo' (bā líng yāo / sān yāo èr).",
    turns: [
      {
        id: "dlg-ht-1",
        speaker: "A",
        gender: "female",
        hanzi: "您好，请问您预订房间了吗？",
        pinyin: "Nín hǎo, qǐngwèn nín yùdìng fángjiān le ma?",
        syllablePinyins: ["nín", "hǎo", "qǐng", "wèn", "nín", "yù", "dìng", "fáng", "jiān", "le", "ma"],
        vietnamese: "Xin chào, quý khách đã đặt phòng trước chưa ạ?",
        tip: "预订 (yùdìng) = đặt trước; 房间 (fángjiān) = căn phòng.",
      },
      {
        id: "dlg-ht-2",
        speaker: "B",
        gender: "male",
        hanzi: "预订了，我在网上订了一间大床房，住三晚。",
        pinyin: "Yùdìng le, wǒ zài wǎngshàng dìng le yì jiān dàchuángfáng, zhù sān wǎn.",
        syllablePinyins: ["yù", "dìng", "le", "wǒ", "zài", "wǎng", "shàng", "dìng", "le", "yì", "jiān", "dà", "chuáng", "fáng", "zhù", "sān", "wǎn"],
        vietnamese: "Đặt rồi, tôi đặt online 1 phòng giường lớn, ở 3 đêm.",
        tip: "一间 (yì jiān) — lượng từ 间 dùng cho phòng ốc.",
      },
      {
        id: "dlg-ht-3",
        speaker: "A",
        gender: "female",
        hanzi: "请出示一下您的护照，我帮您办理入住。",
        pinyin: "Qǐng chūshì yíxià nín de hùzhào, wǒ bāng nín bànlǐ rùzhù.",
        syllablePinyins: ["qǐng", "chū", "shì", "yí", "xià", "nín", "de", "hù", "zhào", "wǒ", "bāng", "nín", "bàn", "lǐ", "rù", "zhù"],
        vietnamese: "Vui lòng xuất trình hộ chiếu, em làm thủ tục nhận phòng cho anh.",
        tip: "护照 (hùzhào) = hộ chiếu; 办理入住 (bànlǐ rùzhù) = làm thủ tục check-in.",
      },
      {
        id: "dlg-ht-4",
        speaker: "B",
        gender: "male",
        hanzi: "给您。请问房间有免费无线网吗？早餐几点开始？",
        pinyin: "Gěi nín. Qǐngwèn fángjiān yǒu miǎnfèi wúxiànwǎng ma? Zǎocān jǐ diǎn kāishǐ?",
        syllablePinyins: ["gěi", "nín", "qǐng", "wèn", "fáng", "jiān", "yǒu", "miǎn", "fèi", "wú", "xiàn", "wǎng", "ma", "zǎo", "cān", "jǐ", "diǎn", "kāi", "shǐ"],
        vietnamese: "Gửi bạn. Phòng có Wi-Fi miễn phí không? Bữa sáng mấy giờ bắt đầu?",
        tip: "免费 (miǎnfèi) = miễn phí; 早餐 (zǎocān) = bữa sáng.",
      },
      {
        id: "dlg-ht-5",
        speaker: "A",
        gender: "female",
        hanzi: "有免费无线网，密码在房卡上。早餐是七点到十点。",
        pinyin: "Yǒu miǎnfèi wúxiànwǎng, mìmǎ zài fángkǎ shàng. Zǎocān shì qī diǎn dào shí diǎn.",
        syllablePinyins: ["yǒu", "miǎn", "fèi", "wú", "xiàn", "wǎng", "mì", "mǎ", "zài", "fáng", "kǎ", "shàng", "zǎo", "cān", "shì", "qī", "diǎn", "dào", "shí", "diǎn"],
        vietnamese: "Có Wi-Fi miễn phí, mật khẩu in trên thẻ phòng. Ăn sáng từ 7h đến 10h.",
        tip: "密码 (mìmǎ) = mật khẩu; 房卡 (fángkǎ) = thẻ khóa phòng.",
      },
      {
        id: "dlg-ht-6",
        speaker: "B",
        gender: "male",
        hanzi: "太方便了，谢谢你的帮助！",
        pinyin: "Tài fāngbiàn le, xièxie nǐ de bāngzhù!",
        syllablePinyins: ["tài", "fāng", "biàn", "le", "xiè", "xie", "nǐ", "de", "bāng", "zhù"],
        vietnamese: "Tiện lợi quá, cảm ơn sự giúp đỡ của bạn!",
        tip: "方便 (fāngbiàn) = tiện lợi (chữ 便 ở đây đọc biàn, khác piányi!).",
      },
    ],
  },
  {
    id: "dlg-clinic",
    hsk: 2,
    topic: "Sức khỏe",
    icon: "🏥",
    title: "Đi khám bệnh & Mua thuốc cảm sốt",
    subtitle: "Mô tả triệu chứng sốt, đau họng và nghe bác sĩ dặn uống thuốc",
    roleA: { name: "Bác sĩ (Nữ)", gender: "female" },
    roleB: { name: "Bệnh nhân (Nam)", gender: "male" },
    cultureNote: "Người Trung Quốc tin uống nước ấm/nóng (多喝热水) giúp giải cảm cực tốt — bạn sẽ nghe câu này ở khắp mọi nơi!",
    turns: [
      {
        id: "dlg-cl-1",
        speaker: "A",
        gender: "female",
        hanzi: "请问你哪里不舒服？",
        pinyin: "Qǐngwèn nǐ nǎlǐ bù shūfu?",
        syllablePinyins: ["qǐng", "wèn", "nǐ", "nǎ", "lǐ", "bù", "shū", "fu"],
        vietnamese: "Xin hỏi bạn thấy không khỏe ở chỗ nào?",
        tip: "不舒服 (bù shūfu) = không thoải mái/không khỏe trong người.",
      },
      {
        id: "dlg-cl-2",
        speaker: "B",
        gender: "male",
        hanzi: "医生，我昨天淋雨了，今天有点发烧，嗓子也很疼。",
        pinyin: "Yīshēng, wǒ zuótiān línyǔ le, jīntiān yǒudiǎn fāshāo, sǎngzi yě hěn téng.",
        syllablePinyins: ["yī", "shēng", "wǒ", "zuó", "tiān", "lín", "yǔ", "le", "jīn", "tiān", "yǒu", "diǎn", "fā", "shāo", "sǎng", "zi", "yě", "hěn", "téng"],
        vietnamese: "Thưa bác sĩ, hôm qua tôi bị dầm mưa, nay hơi sốt và họng rất đau.",
        tip: "发烧 (fāshāo) = bị sốt; 疼 (téng) bật hơi mạnh 'thâng'.",
      },
      {
        id: "dlg-cl-3",
        speaker: "A",
        gender: "female",
        hanzi: "先量一下体温吧。你只是普通感冒，别担心。",
        pinyin: "Xiān liáng yíxià tǐwēn ba. Nǐ zhǐshì pǔtōng gǎnmào, bié dānxīn.",
        syllablePinyins: ["xiān", "liáng", "yí", "xià", "tǐ", "wēn", "ba", "nǐ", "zhǐ", "shì", "pǔ", "tōng", "gǎn", "mào", "bié", "dān", "xīn"],
        vietnamese: "Đo nhiệt độ trước nhé. Bạn chỉ bị cảm cúm thông thường, đừng lo.",
        tip: "感冒 (gǎnmào) = cảm lạnh/cúm; 别担心 (bié dānxīn) = đừng lo lắng.",
      },
      {
        id: "dlg-cl-4",
        speaker: "B",
        gender: "male",
        hanzi: "请问这个药怎么吃？一天吃几次？",
        pinyin: "Qǐngwèn zhège yào zěnme chī? Yì tiān chī jǐ cì?",
        syllablePinyins: ["qǐng", "wèn", "zhè", "ge", "yào", "zěn", "me", "chī", "yì", "tiān", "chī", "jǐ", "cì"],
        vietnamese: "Xin hỏi thuốc này uống thế nào? Một ngày uống mấy lần?",
        tip: "Trong tiếng Trung nói 'uống thuốc' là 吃药 (chīyào), không dùng 喝药!",
      },
      {
        id: "dlg-cl-5",
        speaker: "A",
        gender: "female",
        hanzi: "饭后吃，一天三次，每次两片，记得多喝热水。",
        pinyin: "Fànhòu chī, yì tiān sān cì, měi cì liǎng piàn, jìde duō hē rèshuǐ.",
        syllablePinyins: ["fàn", "hòu", "chī", "yì", "tiān", "sān", "cì", "měi", "cì", "liǎng", "piàn", "jì", "de", "duō", "hē", "rè", "shuǐ"],
        vietnamese: "Uống sau bữa ăn, ngày 3 lần, mỗi lần 2 viên, nhớ uống nhiều nước ấm.",
        tip: "次 (cì) = lần; 片 (piàn) = viên thuốc dẹt (bật hơi 'p' mạnh!).",
      },
      {
        id: "dlg-cl-6",
        speaker: "B",
        gender: "male",
        hanzi: "明白了，谢谢医生，我回去好好休息。",
        pinyin: "Míngbai le, xièxie yīshēng, wǒ huíqù hǎohǎo xiūxi.",
        syllablePinyins: ["míng", "bai", "le", "xiè", "xie", "yī", "shēng", "wǒ", "huí", "qù", "hǎo", "hǎo", "xiū", "xi"],
        vietnamese: "Tôi hiểu rồi, cảm ơn bác sĩ, tôi về nghỉ ngơi cẩn thận ạ.",
        tip: "好好休息 (hǎohǎo xiūxi) = nghỉ ngơi thật tốt.",
      },
    ],
  },
  {
    id: "dlg-friends",
    hsk: 2,
    topic: "Giao tiếp",
    icon: "💬",
    title: "Kết bạn WeChat & Rủ đi chơi cuối tuần",
    subtitle: "Hỏi sở thích, xin WeChat và hẹn giờ đi cà phê",
    roleA: { name: "Tiểu Lâm (Nữ)", gender: "female" },
    roleB: { name: "Nam (Nam)", gender: "male" },
    cultureNote: "Ở Trung Quốc ít dùng Facebook/Zalo; câu '我们加个微信吧' (Mình kết bạn WeChat nhé) là chìa khóa mở mọi mối quan hệ!",
    turns: [
      {
        id: "dlg-fr-1",
        speaker: "A",
        gender: "female",
        hanzi: "周末你平时有什么爱好？",
        pinyin: "Zhōumò nǐ píngshí yǒu shénme àihào?",
        syllablePinyins: ["zhōu", "mò", "nǐ", "píng", "shí", "yǒu", "shén", "me", "ài", "hào"],
        vietnamese: "Cuối tuần bình thường bạn có sở thích gì?",
        tip: "爱好 (àihào) — chữ 好 đọc thanh 4 'hào' (sở thích), không đọc hǎo!",
      },
      {
        id: "dlg-fr-2",
        speaker: "B",
        gender: "male",
        hanzi: "我喜欢看中国电影，也喜欢听中文歌。",
        pinyin: "Wǒ xǐhuan kàn Zhōngguó diànyǐng, yě xǐhuan tīng Zhōngwén gē.",
        syllablePinyins: ["wǒ", "xǐ", "huan", "kàn", "zhōng", "guó", "diàn", "yǐng", "yě", "xǐ", "huan", "tīng", "zhōng", "wén", "gē"],
        vietnamese: "Mình thích xem phim Trung Quốc, cũng thích nghe nhạc Hoa nữa.",
        tip: "听 (tīng) bật hơi rõ 'th'; 电影 (diànyǐng) = phim điện ảnh.",
      },
      {
        id: "dlg-fr-3",
        speaker: "A",
        gender: "female",
        hanzi: "太巧了！我也是！我们加个微信吧。",
        pinyin: "Tài qiǎo le! Wǒ yě shì! Wǒmen jiā ge Wēixìn ba.",
        syllablePinyins: ["tài", "qiǎo", "le", "wǒ", "yě", "shì", "wǒ", "men", "jiā", "ge", "wēi", "xìn", "ba"],
        vietnamese: "Trùng hợp quá! Mình cũng vậy! Tụi mình kết bạn WeChat đi.",
        tip: "太巧了 (tài qiǎo le) = trùng hợp quá!",
      },
      {
        id: "dlg-fr-4",
        speaker: "B",
        gender: "male",
        hanzi: "好呀，我扫你的二维码。周六下午你有空吗？",
        pinyin: "Hǎo ya, wǒ sǎo nǐ de èrwéimǎ. Zhōuliù xiàwǔ nǐ yǒukòng ma?",
        syllablePinyins: ["hǎo", "ya", "wǒ", "sǎo", "nǐ", "de", "èr", "wéi", "mǎ", "zhōu", "liù", "xià", "wǔ", "nǐ", "yǒu", "kòng", "ma"],
        vietnamese: "Ok luôn, mình quét mã QR của bạn. Chiều thứ Bảy bạn có rảnh không?",
        tip: "二维码 (èrwéimǎ) = mã QR; 有空 (yǒukòng) = có thời gian rảnh.",
      },
      {
        id: "dlg-fr-5",
        speaker: "A",
        gender: "female",
        hanzi: "有空！不如我们一起去新开的咖啡馆聊天儿吧？",
        pinyin: "Yǒukòng! Bùrú wǒmen yìqǐ qù xīn kāi de kāfēiguǎn liáotiānr ba?",
        syllablePinyins: ["yǒu", "kòng", "bù", "rú", "wǒ", "men", "yì", "qǐ", "qù", "xīn", "kāi", "de", "kā", "fēi", "guǎn", "liáo", "tiānr", "ba"],
        vietnamese: "Có rảnh! Hay tụi mình ra quán cà phê mới mở trò chuyện nhé?",
        tip: "聊天儿 (liáotiānr) có âm nhi hóa cực tự nhiên.",
      },
      {
        id: "dlg-fr-6",
        speaker: "B",
        gender: "male",
        hanzi: "一言为定！那我们周六下午三点见！",
        pinyin: "Yì yán wéi dìng! Nà wǒmen zhōuliù xiàwǔ sān diǎn jiàn!",
        syllablePinyins: ["yì", "yán", "wéi", "dìng", "nà", "wǒ", "men", "zhōu", "liù", "xià", "wǔ", "sān", "diǎn", "jiàn"],
        vietnamese: "Nhất trí luôn! Vậy hẹn nhau 3 giờ chiều thứ Bảy nhé!",
        tip: "一言为定 (yì yán wéi dìng) = thành ngữ 'một lời đã định / chốt kèo!'.",
      },
    ],
  },
  {
    id: "dlg-sourcing",
    hsk: 3,
    topic: "Công việc",
    icon: "📦",
    title: "Đàm phán giá sỉ & Đặt hàng xưởng Trung Quốc",
    subtitle: "Hỏi MOQ (số lượng tối thiểu), báo giá sỉ và thời gian giao hàng",
    roleA: { name: "Chủ xưởng Quảng Châu (Nam)", gender: "male" },
    roleB: { name: "Khách nhập hàng VN (Nữ)", gender: "female" },
    cultureNote: "Cẩn thận bẫy đơn vị tiền tệ lớn: 1 万 (yí wàn) = 10.000 (mười nghìn), 10 万 = 100.000! Rất nhiều người Việt dịch nhầm 万 thành nghìn.",
    turns: [
      {
        id: "dlg-src-1",
        speaker: "A",
        gender: "male",
        hanzi: "你好，欢迎咨询！请问您对哪款产品感兴趣？",
        pinyin: "Nǐ hǎo, huānyíng zīxún! Qǐngwèn nín duì nǎ kuǎn chǎnpǐn gǎn xìngqù?",
        syllablePinyins: ["nǐ", "hǎo", "huān", "yíng", "zī", "xún", "qǐng", "wèn", "nín", "duì", "nǎ", "kuǎn", "chǎn", "pǐn", "gǎn", "xìng", "qù"],
        vietnamese: "Xin chào, chào mừng liên hệ! Bạn quan tâm mẫu sản phẩm nào ạ?",
        tip: "对…感兴趣 (duì… gǎn xìngqù) = có hứng thú với… (ngữ pháp HSK 3).",
      },
      {
        id: "dlg-src-2",
        speaker: "B",
        gender: "female",
        hanzi: "我想批量进货，请问这款的起订量和批发价是多少？",
        pinyin: "Wǒ xiǎng pīliàng jìnhuò, qǐngwèn zhè kuǎn de qǐdìngliàng hé pīfājià shì duōshao?",
        syllablePinyins: ["wǒ", "xiǎng", "pī", "liàng", "jìn", "huò", "qǐng", "wèn", "zhè", "kuǎn", "de", "qǐ", "dìng", "liàng", "hé", "pī", "fā", "jià", "shì", "duō", "shao"],
        vietnamese: "Tôi muốn nhập hàng số lượng lớn, xin hỏi MOQ và giá sỉ mẫu này bao nhiêu?",
        tip: "起订量 (qǐdìngliàng) = số lượng đặt tối thiểu (MOQ); 批发价 = giá sỉ.",
      },
      {
        id: "dlg-src-3",
        speaker: "A",
        gender: "male",
        hanzi: "一百件起订，单价三十五块；订五百件可以优惠到三十块。",
        pinyin: "Yìbǎi jiàn qǐdìng, dānjià sānshíwǔ kuài; dìng wǔbǎi jiàn kěyǐ yōuhuì dào sānshí kuài.",
        syllablePinyins: ["yì", "bǎi", "jiàn", "qǐ", "dìng", "dān", "jià", "sān", "shí", "wǔ", "kuài", "dìng", "wǔ", "bǎi", "jiàn", "kě", "yǐ", "yōu", "huì", "dào", "sān", "shí", "kuài"],
        vietnamese: "Tối thiểu 100 chiếc, đơn giá 35 tệ; đặt 500 chiếc ưu đãi còn 30 tệ.",
        tip: "单价 (dānjià) = đơn giá; 优惠 (yōuhuì) = ưu đãi giảm giá.",
      },
      {
        id: "dlg-src-4",
        speaker: "B",
        gender: "female",
        hanzi: "我们可以先拿样品检查质量吗？多久能发货？",
        pinyin: "Wǒmen kěyǐ xiān ná yàngpǐn jiǎnchá zhìliàng ma? Duō jiǔ néng fāhuò?",
        syllablePinyins: ["wǒ", "men", "kě", "yǐ", "xiān", "ná", "yàng", "pǐn", "jiǎn", "chá", "zhì", "liàng", "ma", "duō", "jiǔ", "néng", "fā", "huò"],
        vietnamese: "Bên tôi có thể lấy hàng mẫu kiểm tra chất lượng trước không? Bao lâu phát hàng?",
        tip: "样品 (yàngpǐn) = hàng mẫu; 质量 (zhìliàng) = chất lượng; 发货 = phát hàng.",
      },
      {
        id: "dlg-src-5",
        speaker: "A",
        gender: "male",
        hanzi: "没问题，样品明天就能寄出，大货一般五天内发货。",
        pinyin: "Méi wèntí, yàngpǐn míngtiān jiù néng jìchū, dàhuò yìbān wǔ tiān nèi fāhuò.",
        syllablePinyins: ["méi", "wèntí", "yàng", "pǐn", "míng", "tiān", "jiù", "néng", "jì", "chū", "dà", "huò", "yì", "bān", "wǔ", "tiān", "nèi", "fā", "huò"],
        vietnamese: "Không vấn đề, hàng mẫu mai gửi luôn, đơn lớn thường 5 ngày phát hàng.",
        tip: "寄出 (jìchū) = gửi đi; 大货 (dàhuò) = lô hàng lớn.",
      },
      {
        id: "dlg-src-6",
        speaker: "B",
        gender: "female",
        hanzi: "好的，请把报价单发给我，期待长期合作！",
        pinyin: "Hǎo de, qǐng bǎ bàojiàdān fā gěi wǒ, qīdài chángqī hézuò!",
        syllablePinyins: ["hǎo", "de", "qǐng", "bǎ", "bào", "jià", "dān", "fā", "gěi", "wǒ", "qī", "dài", "cháng", "qī", "hé", "zuò"],
        vietnamese: "Vâng, gửi bảng báo giá cho tôi nhé, mong được hợp tác lâu dài!",
        tip: "Dùng câu chữ 把 chuẩn HSK 3: 把报价单发给我 (gửi bảng báo giá cho tôi).",
      },
    ],
  },
  {
    id: "dlg-interview",
    hsk: 3,
    topic: "Công việc",
    icon: "💼",
    title: "Phỏng vấn xin việc công ty Trung Quốc",
    subtitle: "Tự giới thiệu kinh nghiệm, điểm mạnh và tinh thần cầu tiến",
    roleA: { name: "Quản lý tuyển dụng (Nữ)", gender: "female" },
    roleB: { name: "Ứng viên (Nam)", gender: "male" },
    cultureNote: "Trong phỏng vấn tiếng Trung, nên dùng 您 (nín) và các cụm khiêm tốn nhưng tự tin như 认真负责 (nghiêm túc có trách nhiệm), 善于沟通 (giỏi giao tiếp).",
    turns: [
      {
        id: "dlg-iv-1",
        speaker: "A",
        gender: "female",
        hanzi: "你好，请先简单介绍一下你自己吧。",
        pinyin: "Nǐ hǎo, qǐng xiān jiǎndān jièshào yíxià nǐ zìjǐ ba.",
        syllablePinyins: ["nǐ", "hǎo", "qǐng", "xiān", "jiǎn", "dān", "jiè", "shào", "yí", "xià", "nǐ", "zì", "jǐ", "ba"],
        vietnamese: "Xin chào, mời bạn giới thiệu ngắn gọn về bản thân trước nhé.",
        tip: "简单 (jiǎndān) = đơn giản; 介绍 (jièshào) = giới thiệu.",
      },
      {
        id: "dlg-iv-2",
        speaker: "B",
        gender: "male",
        hanzi: "您好，我来自越南，有两年客户服务和翻译经验。",
        pinyin: "Nín hǎo, wǒ láizì Yuènán, yǒu liǎng nián kèhù fúwù hé fānyì jīngyàn.",
        syllablePinyins: ["nín", "hǎo", "wǒ", "lái", "zì", "yuè", "nán", "yǒu", "liǎng", "nián", "kè", "hù", "fú", "wù", "hé", "fān", "yì", "jīng", "yàn"],
        vietnamese: "Chào chị, tôi đến từ Việt Nam, có 2 năm kinh nghiệm CSKH và biên phiên dịch.",
        tip: "翻译 (fānyì) = biên/phiên dịch; 经验 (jīngyàn) = kinh nghiệm.",
      },
      {
        id: "dlg-iv-3",
        speaker: "A",
        gender: "female",
        hanzi: "你的中文说得很流利！你觉得自己最大的优点是什么？",
        pinyin: "Nǐ de Zhōngwén shuō de hěn liúlì! Nǐ juéde zìjǐ zuì dà de yōudiǎn shì shénme?",
        syllablePinyins: ["nǐ", "de", "zhōng", "wén", "shuō", "de", "hěn", "liú", "lì", "nǐ", "jué", "de", "zì", "jǐ", "zuì", "dà", "de", "yōu", "diǎn", "shì", "shén", "me"],
        vietnamese: "Bạn nói tiếng Trung trôi chảy lắm! Bạn thấy ưu điểm lớn nhất của mình là gì?",
        tip: "说得很流利 dùng bổ ngữ trình độ 得; 优点 (yōudiǎn) = ưu điểm.",
      },
      {
        id: "dlg-iv-4",
        speaker: "B",
        gender: "male",
        hanzi: "我工作认真负责，学习能力强，也善于团队合作。",
        pinyin: "Wǒ gōngzuò rènzhēn fùzé, xuéxí nénglì qiáng, yě shànyú tuánduì hézuò.",
        syllablePinyins: ["wǒ", "gōng", "zuò", "rèn", "zhēn", "fù", "zé", "xué", "xí", "néng", "lì", "qiáng", "yě", "shàn", "yú", "tuán", "duì", "hé", "zuò"],
        vietnamese: "Tôi làm việc nghiêm túc có trách nhiệm, học hỏi nhanh và giỏi phối hợp nhóm.",
        tip: "认真负责 (rènzhēn fùzé) = nghiêm túc có trách nhiệm — câu ăn điểm phỏng vấn!",
      },
      {
        id: "dlg-iv-5",
        speaker: "A",
        gender: "female",
        hanzi: "非常符合我们的要求！请问你什么时候可以入职？",
        pinyin: "Fēicháng fúhé wǒmen de yāoqiú! Qǐngwèn nǐ shénme shíhou kěyǐ rùzhí?",
        syllablePinyins: ["fēi", "cháng", "fú", "hé", "wǒ", "men", "de", "yāo", "qiú", "qǐng", "wèn", "nǐ", "shén", "me", "shí", "hou", "kě", "yǐ", "rù", "zhí"],
        vietnamese: "Rất phù hợp yêu cầu bên chị! Khi nào bạn có thể nhận việc?",
        tip: "入职 (rùzhí) = nhận việc/vào làm chính thức.",
      },
      {
        id: "dlg-iv-6",
        speaker: "B",
        gender: "male",
        hanzi: "我下周一就可以开始上班，感谢您给我这个机会！",
        pinyin: "Wǒ xià zhōuyī jiù kěyǐ kāishǐ shàngbān, gǎnxiè nín gěi wǒ zhège jīhuì!",
        syllablePinyins: ["wǒ", "xià", "zhōu", "yī", "jiù", "kě", "yǐ", "kāi", "shǐ", "shàng", "bān", "gǎn", "xiè", "nín", "gěi", "wǒ", "zhè", "ge", "jī", "huì"],
        vietnamese: "Thứ Hai tuần sau tôi đi làm được ngay, cảm ơn chị đã trao cơ hội ạ!",
        tip: "感谢 (gǎnxiè) trang trọng hơn 谢谢; 机会 (jīhuì) = cơ hội.",
      },
    ],
  },
  {
    id: "dlg-phone",
    hsk: 1,
    topic: "Giao tiếp",
    icon: "📞",
    title: "Gọi điện hẹn giờ & Đọc số điện thoại (1 = yāo)",
    subtitle: "Mở đầu '喂', xác nhận thời gian và hẹn địa điểm rõ ràng",
    roleA: { name: "Tiểu Hoa (Nữ)", gender: "female" },
    roleB: { name: "Tuấn (Nam)", gender: "male" },
    cultureNote: "Khi nghe điện thoại, mở đầu bằng 喂 (wèi — A-lô). Đọc số điện thoại/số phòng luôn đọc 1 là yāo (幺), 0 là líng!",
    turns: [
      {
        id: "dlg-ph-1",
        speaker: "A",
        gender: "female",
        hanzi: "喂，你好！请问是阿俊吗？",
        pinyin: "Wèi, nǐ hǎo! Qǐngwèn shì Ājùn ma?",
        syllablePinyins: ["wèi", "nǐ", "hǎo", "qǐng", "wèn", "shì", "ā", "jùn", "ma"],
        vietnamese: "A-lô, xin chào! Có phải Tuấn đấy không?",
        tip: "喂 (wèi) rơi thanh 4 rõ gọn khi nhấc máy.",
      },
      {
        id: "dlg-ph-2",
        speaker: "B",
        gender: "male",
        hanzi: "是我！小华，你现在在哪儿呢？",
        pinyin: "Shì wǒ! Xiǎohuá, nǐ xiànzài zài nǎr ne?",
        syllablePinyins: ["shì", "wǒ", "xiǎo", "huá", "nǐ", "xiàn", "zài", "zài", "nǎr", "ne"],
        vietnamese: "Mình đây! Tiểu Hoa, bây giờ bạn đang ở đâu thế?",
        tip: "Trợ từ 呢 cuối câu tạo ngữ khí thân mật, hỏi thăm tự nhiên.",
      },
      {
        id: "dlg-ph-3",
        speaker: "A",
        gender: "female",
        hanzi: "我已经在地铁站出口等你了。",
        pinyin: "Wǒ yǐjīng zài dìtiězhàn chūkǒu děng nǐ le.",
        syllablePinyins: ["wǒ", "yǐ", "jīng", "zài", "dì", "tiě", "zhàn", "chū", "kǒu", "děng", "nǐ", "le"],
        vietnamese: "Mình đã đứng đợi bạn ở lối ra ga tàu điện ngầm rồi.",
        tip: "出口 (chūkǒu) = lối ra (khác 入口 rùkǒu = lối vào).",
      },
      {
        id: "dlg-ph-4",
        speaker: "B",
        gender: "male",
        hanzi: "不好意思，路上有点堵，我十分钟后就到！",
        pinyin: "Bù hǎoyìsi, lùshàng yǒudiǎn dǔ, wǒ shí fēnzhōng hòu jiù dào!",
        syllablePinyins: ["bù", "hǎo", "yì", "si", "lù", "shàng", "yǒu", "diǎn", "dǔ", "wǒ", "shí", "fēn", "zhōng", "hòu", "jiù", "dào"],
        vietnamese: "Ngại quá, đường hơi đông, 10 phút nữa mình tới ngay!",
        tip: "不好意思 (bù hǎoyìsi) = ngại quá/xin lỗi nhẹ nhàng thân thiện hơn 对不起.",
      },
      {
        id: "dlg-ph-5",
        speaker: "A",
        gender: "female",
        hanzi: "没关系，慢慢来，注意安全哦！",
        pinyin: "Méi guānxi, mànman lái, zhùyì ānquán o!",
        syllablePinyins: ["méi", "guān", "xi", "màn", "man", "lái", "zhù", "yì", "ān", "quán", "o"],
        vietnamese: "Không sao đâu, cứ đi từ từ cẩn thận nhé!",
        tip: "注意安全 (zhùyì ānquán) = chú ý an toàn!",
      },
      {
        id: "dlg-ph-6",
        speaker: "B",
        gender: "male",
        hanzi: "好，一会儿见，先挂了！",
        pinyin: "Hǎo, yíhuìr jiàn, xiān guà le!",
        syllablePinyins: ["hǎo", "yí", "huìr", "jiàn", "xiān", "guà", "le"],
        vietnamese: "Ok, lát nữa gặp nhé, mình cúp máy trước đây!",
        tip: "一会儿 (yíhuìr) = một lát nữa; 先挂了 = cúp máy trước nhé.",
      },
    ],
  },
  {
    id: "dlg-culture",
    hsk: 3,
    topic: "Du lịch",
    icon: "🏮",
    title: "Hỏi điểm check-in & Khen món ăn địa phương",
    subtitle: "Hỏi chỗ chụp ảnh đẹp, món nên thử và nói lời cảm ơn tự nhiên",
    roleA: { name: "Người bản địa Bắc Kinh (Nam)", gender: "male" },
    roleB: { name: "Du khách VN (Nữ)", gender: "female" },
    cultureNote: "Câu hỏi kinh điển của người Trung khi gặp người quen: '你吃了吗？' (Ăn cơm chưa?) thực chất chỉ tương đương 'Chào bạn, khỏe không?', không nhất thiết là mời đi ăn!",
    turns: [
      {
        id: "dlg-cu-1",
        speaker: "A",
        gender: "male",
        hanzi: "你是第一次来北京旅游吗？觉得这里怎么样？",
        pinyin: "Nǐ shì dì-yī cì lái Běijīng lǚyóu ma? Juéde zhèlǐ zěnmeyàng?",
        syllablePinyins: ["nǐ", "shì", "dì", "yī", "cì", "lái", "běi", "jīng", "lǚ", "yóu", "ma", "jué", "de", "zhè", "lǐ", "zěn", "me", "yàng"],
        vietnamese: "Bạn lần đầu đến Bắc Kinh du lịch à? Thấy nơi đây thế nào?",
        tip: "第一次 (dì-yī cì) = lần đầu tiên (trong số thứ tự 第一, 一 giữ thanh 1 yī!).",
      },
      {
        id: "dlg-cu-2",
        speaker: "B",
        gender: "female",
        hanzi: "是第一次！长城太壮观了，北京烤鸭也特别香！",
        pinyin: "Shì dì-yī cì! Chángchéng tài zhuàngguān le, Běijīng kǎoyā yě tèbié xiāng!",
        syllablePinyins: ["shì", "dì", "yī", "cì", "cháng", "chéng", "tài", "zhuàng", "guān", "le", "běi", "jīng", "kǎo", "yā", "yě", "tè", "bié", "xiāng"],
        vietnamese: "Lần đầu ạ! Vạn Lý Trường Thành hùng vĩ quá, vịt quay Bắc Kinh cũng siêu thơm!",
        tip: "烤鸭 (kǎoyā) = vịt quay; 特别 (tèbié) = đặc biệt/cực kỳ.",
      },
      {
        id: "dlg-cu-3",
        speaker: "A",
        gender: "male",
        hanzi: "除了故宫和长城以外，晚上还可以去胡同逛逛。",
        pinyin: "Chúle Gùgōng hé Chángchéng yǐwài, wǎnshang hái kěyǐ qù hútòng guàngguang.",
        syllablePinyins: ["chú", "le", "gù", "gōng", "hé", "cháng", "chéng", "yǐ", "wài", "wǎn", "shang", "hái", "kě", "yǐ", "qù", "hú", "tòng", "guàng", "guang"],
        vietnamese: "Ngoài Cố Cung và Trường Thành ra, buổi tối còn có thể đi dạo các con ngõ cổ nữa.",
        tip: "Cấu trúc HSK 3: 除了…以外，还… (Ngoài … ra, còn …).",
      },
      {
        id: "dlg-cu-4",
        speaker: "B",
        gender: "female",
        hanzi: "太好了！请问可以帮我拍一张照片吗？",
        pinyin: "Tài hǎo le! Qǐngwèn kěyǐ bāng wǒ pāi yì zhāng zhàopiàn ma?",
        syllablePinyins: ["tài", "hǎo", "le", "qǐng", "wèn", "kě", "yǐ", "bāng", "wǒ", "pāi", "yì", "zhāng", "zhào", "piàn", "ma"],
        vietnamese: "Tuyệt quá! Xin hỏi anh có thể chụp giúp tôi một tấm ảnh được không?",
        tip: "一张照片 (yì zhāng zhàopiàn) — lượng từ 张 dùng cho ảnh/giấy/bàn.",
      },
      {
        id: "dlg-cu-5",
        speaker: "A",
        gender: "male",
        hanzi: "当然没问题！来，看镜头，一、二、三，笑一个！",
        pinyin: "Dāngrán méi wèntí! Lái, kàn jìngtóu, yī, èr, sān, xiào yí gè!",
        syllablePinyins: ["dāng", "rán", "méi", "wèn", "tí", "lái", "kàn", "jìng", "tóu", "yī", "èr", "sān", "xiào", "yí", "gè"],
        vietnamese: "Tất nhiên không vấn đề! Nào nhìn ống kính, 1, 2, 3, cười lên nhé!",
        tip: "镜头 (jìngtóu) = ống kính máy ảnh.",
      },
      {
        id: "dlg-cu-6",
        speaker: "B",
        gender: "female",
        hanzi: "拍得真好看，非常感谢你的推荐！",
        pinyin: "Pāi de zhēn hǎokàn, fēicháng gǎnxiè nǐ de tuījiàn!",
        syllablePinyins: ["pāi", "de", "zhēn", "hǎo", "kàn", "fēi", "cháng", "gǎn", "xiè", "nǐ", "de", "tuī", "jiàn"],
        vietnamese: "Chụp đẹp thật đấy, vô cùng cảm ơn lời giới thiệu của anh!",
        tip: "拍得真好看 dùng bổ ngữ trình độ 得 để khen kỹ năng chụp ảnh.",
      },
    ],
  },
];

/**
 * 32+ câu luyện phát âm mở rộng theo 8 chủ đề giao tiếp thực chiến
 * (kết hợp 7 câu gốc trong curriculum.ts = 39+ câu đơn + 60 lượt đối thoại = ~100 mẫu nói!).
 */
type CompactSentenceTuple = [
  id: string,
  hsk: 1 | 2 | 3,
  topic: string,
  hanzi: string,
  pinyin: string,
  syllables: string[],
  vi: string,
  diff: "Dễ" | "Trung bình" | "Khó",
  tip: string,
];

const EXTRA_SENTENCE_TUPLES: CompactSentenceTuple[] = [
  // Chào hỏi
  ["ps-gr-1", 1, "Chào hỏi", "早上好，你吃早饭了吗？", "zǎoshang hǎo, nǐ chī zǎofàn le ma?", ["zǎo", "shang", "hǎo", "nǐ", "chī", "zǎo", "fàn", "le", "ma"], "Chào buổi sáng, bạn ăn sáng chưa?", "Dễ", "Phân biệt 早 (zǎo lưỡi phẳng) và 吃 (chī uốn lưỡi bật hơi)."],
  ["ps-gr-2", 1, "Chào hỏi", "请问您贵姓？", "qǐngwèn nín guìxìng?", ["qǐng", "wèn", "nín", "guì", "xìng"], "Xin hỏi quý danh (họ) của ngài là gì?", "Dễ", "Cách hỏi họ cực kỳ lịch sự trong công việc; 贵姓 rơi mạnh 2 thanh 4."],
  ["ps-gr-3", 1, "Chào hỏi", "好久不见，你最近怎么样？", "hǎojiǔ bújiàn, nǐ zuìjìn zěnmeyàng?", ["hǎo", "jiǔ", "bú", "jiàn", "nǐ", "zuì", "jìn", "zěn", "me", "yàng"], "Lâu rồi không gặp, dạo này bạn thế nào?", "Trung bình", "好久 biến điệu háojiǔ; 不见 biến điệu bújiàn!"],
  ["ps-gr-4", 2, "Chào hỏi", "很高兴认识各位朋友！", "hěn gāoxìng rènshi gèwèi péngyou!", ["hěn", "gāo", "xìng", "rèn", "shi", "gè", "wèi", "péng", "you"], "Rất vui được làm quen với tất cả các bạn!", "Trung bình", "各位 (gèwèi) = quý vị/các bạn; 朋友 đọc thanh nhẹ ở 友."],

  // Ẩm thực
  ["ps-fd-1", 1, "Ẩm thực", "服务员，请给我看菜单。", "fúwùyuán, qǐng gěi wǒ kàn càidān.", ["fú", "wù", "yuán", "qǐng", "gěi", "wǒ", "kàn", "cài", "dān"], "Phục vụ ơi, cho tôi xem thực đơn nhé.", "Dễ", "给我 biến điệu géi wǒ; 菜 (cài) lưỡi phẳng bật hơi."],
  ["ps-fd-2", 1, "Ẩm thực", "我不吃辣，请不要放辣椒。", "wǒ bù chī là, qǐng búyào fàng làjiāo.", ["wǒ", "bù", "chī", "là", "qǐng", "bú", "yào", "fàng", "là", "jiāo"], "Tôi không ăn cay, xin đừng cho ớt.", "Trung bình", "So sánh 不吃 (bù chī thanh 4) và 不要 (búyào thanh 2)!"],
  ["ps-fd-3", 2, "Ẩm thực", "这家店的牛肉面非常有名。", "zhè jiā diàn de niúròumiàn fēicháng yǒumíng.", ["zhè", "jiā", "diàn", "de", "niú", "ròu", "miàn", "fēi", "cháng", "yǒu", "míng"], "Mì bò của quán này cực kỳ nổi tiếng.", "Trung bình", "常 (cháng) cuộn lưỡi bật hơi; 有名 (yǒumíng) = nổi tiếng."],
  ["ps-fd-4", 2, "Ẩm thực", "我想打包带走，谢谢。", "wǒ xiǎng dǎbāo dàizǒu, xièxie.", ["wǒ", "xiǎng", "dǎ", "bāo", "dài", "zǒu", "xiè", "xie"], "Tôi muốn gói mang về, cảm ơn.", "Dễ", "打包 (dǎbāo) = gói mang đi; 我想 biến điệu wó xiǎng."],

  // Mua sắm
  ["ps-sh-1", 1, "Mua sắm", "我可以试穿一下这件衣服吗？", "wǒ kěyǐ shìchuān yíxià zhè jiàn yīfu ma?", ["wǒ", "kě", "yǐ", "shì", "chuān", "yí", "xià", "zhè", "jiàn", "yī", "fu", "ma"], "Tôi có thể mặc thử chiếc áo này một chút không?", "Trung bình", "试穿 (shìchuān) = mặc thử; 一下 biến điệu yíxià."],
  ["ps-sh-2", 2, "Mua sắm", "这双鞋有点小，有大一号的吗？", "zhè shuāng xié yǒudiǎn xiǎo, yǒu dà yí hào de ma?", ["zhè", "shuāng", "xié", "yǒu", "diǎn", "xiǎo", "yǒu", "dà", "yí", "hào", "de", "ma"], "Đôi giày này hơi nhỏ, có size lớn hơn 1 cỡ không?", "Trung bình", "Lượng từ 双 (shuāng) dùng cho đôi giày/đũa; 一号 biến điệu yí hào."],
  ["ps-sh-3", 2, "Mua sắm", "请问支持支付宝或者刷卡吗？", "qǐngwèn zhīchí Zhīfùbǎo huòzhě shuākǎ ma?", ["qǐng", "wèn", "zhī", "chí", "zhī", "fù", "bǎo", "huò", "zhě", "shuā", "kǎ", "ma"], "Xin hỏi có hỗ trợ Alipay hoặc quẹt thẻ không?", "Khó", "Luyện cụm uốn lưỡi zhī-chí-zhī và 刷卡 (shuākǎ = quẹt thẻ)."],
  ["ps-sh-4", 3, "Mua sắm", "这件衣服的质量很好，而且正在打折。", "zhè jiàn yīfu de zhìliàng hěn hǎo, érqiě zhèngzài dǎzhé.", ["zhè", "jiàn", "yī", "fu", "de", "zhì", "liàng", "hěn", "hǎo", "ér", "qiě", "zhèng", "zài", "dǎ", "zhé"], "Chất lượng chiếc áo này rất tốt, hơn nữa lại đang giảm giá.", "Khó", "打折 (dǎzhé) = giảm giá (ví dụ 八折 = giảm 20%, tức tính 80% giá!)."],

  // Di chuyển
  ["ps-tr-1", 1, "Di chuyển", "请问，最近的地铁站在哪里？", "qǐngwèn, zuìjìn de dìtiězhàn zài nǎlǐ?", ["qǐng", "wèn", "zuì", "jìn", "de", "dì", "tiě", "zhàn", "zài", "nǎ", "lǐ"], "Xin hỏi, ga tàu điện ngầm gần nhất ở đâu?", "Dễ", "哪里 biến điệu nálǐ; 铁 (tiě) bật hơi 'th'."],
  ["ps-tr-2", 2, "Di chuyển", "往前面直走，在第二个路口左转。", "wǎng qiánmiàn zhízǒu, zài dì-èr gè lùkǒu zuǒzhuǎn.", ["wǎng", "qián", "miàn", "zhí", "zǒu", "zài", "dì", "èr", "gè", "lù", "kǒu", "zuǒ", "zhuǎn"], "Đi thẳng phía trước, tới ngã tư thứ hai rẽ trái.", "Trung bình", "Phân biệt 左 (zuǒ lưỡi thẳng) và 转 (zhuǎn uốn lưỡi)."],
  ["ps-tr-3", 2, "Di chuyển", "从酒店坐出租车到机场要多久？", "cóng jiǔdiàn zuò chūzūchē dào jīchǎng yào duō jiǔ?", ["cóng", "jiǔ", "diàn", "zuò", "chū", "zū", "chē", "dào", "jī", "chǎng", "yào", "duō", "jiǔ"], "Từ khách sạn đi taxi ra sân bay mất bao lâu?", "Khó", "Luyện tổ hợp lưỡi chū (uốn) – zū (thẳng) – chē (uốn) trong 出租车!"],
  ["ps-tr-4", 3, "Di chuyển", "请问去上海的高铁几点检票？", "qǐngwèn qù Shànghǎi de gāotiě jǐ diǎn jiǎnpiào?", ["qǐng", "wèn", "qù", "shàng", "hǎi", "de", "gāo", "tiě", "jǐ", "diǎn", "jiǎn", "piào"], "Xin hỏi tàu cao tốc đi Thượng Hải mấy giờ soát vé?", "Khó", "高铁 (gāotiě) = tàu cao tốc; 检票 (jiǎnpiào) = soát vé."],

  // Du lịch
  ["ps-tv-1", 1, "Du lịch", "这是我的护照和登机牌。", "zhè shì wǒ de hùzhào hé dēngjīpái.", ["zhè", "shì", "wǒ", "de", "hù", "zhào", "hé", "dēng", "jī", "pái"], "Đây là hộ chiếu và thẻ lên máy bay của tôi.", "Trung bình", "登机牌 (dēngjīpái) = thẻ lên máy bay (boarding pass)."],
  ["ps-tv-2", 2, "Du lịch", "请问这里可以寄存行李吗？", "qǐngwèn zhèlǐ kěyǐ jìcún xíngli ma?", ["qǐng", "wèn", "zhè", "lǐ", "kě", "yǐ", "jì", "cún", "xíng", "li", "ma"], "Xin hỏi ở đây có gửi giữ hành lý được không?", "Trung bình", "寄存 (jìcún) = ký gửi; 行李 (xíngli) = hành lý."],
  ["ps-tv-3", 2, "Du lịch", "风景太美了，我们拍张合影吧！", "fēngjǐng tài měi le, wǒmen pāi zhāng héyǐng ba!", ["fēng", "jǐng", "tài", "měi", "le", "wǒ", "men", "pāi", "zhāng", "hé", "yǐng", "ba"], "Phong cảnh đẹp quá, tụi mình chụp chung một tấm nhé!", "Trung bình", "拍 (pāi) bật hơi mạnh; 合影 (héyǐng) = ảnh chụp chung."],
  ["ps-tv-4", 3, "Du lịch", "虽然旅途有点累，但是玩得非常开心。", "suīrán lǚtú yǒudiǎn lèi, dànshì wán de fēicháng kāixīn.", ["suī", "rán", "lǚ", "tú", "yǒu", "diǎn", "lèi", "dàn", "shì", "wán", "de", "fēi", "cháng", "kāi", "xīn"], "Tuy chuyến đi hơi mệt nhưng chơi cực kỳ vui.", "Khó", "Luyện cặp 虽然…但是… kết hợp âm tròn môi 旅 (lǚ)."],

  // Giao tiếp
  ["ps-cm-1", 1, "Giao tiếp", "不好意思，请问这个用中文怎么说？", "bù hǎoyìsi, qǐngwèn zhège yòng Zhōngwén zěnme shuō?", ["bù", "hǎo", "yì", "si", "qǐng", "wèn", "zhè", "ge", "yòng", "zhōng", "wén", "zěn", "me", "shuō"], "Ngại quá, xin hỏi cái này nói bằng tiếng Trung thế nào?", "Trung bình", "Câu 'cứu nguy' số 1 cho người mới tự học giao tiếp."],
  ["ps-cm-2", 1, "Giao tiếp", "可以再说一遍吗？我没听清楚。", "kěyǐ zài shuō yíbiàn ma? Wǒ méi tīng qīngchu.", ["kě", "yǐ", "zài", "shuō", "yí", "biàn", "ma", "wǒ", "méi", "tīng", "qīng", "chu"], "Có thể nói lại một lần nữa không? Tôi nghe chưa rõ.", "Trung bình", "听清楚 (tīng qīngchu) = nghe rõ (bổ ngữ kết quả)."],
  ["ps-cm-3", 2, "Giao tiếp", "你的微信二维码可以给我扫一下吗？", "nǐ de Wēixìn èrwéimǎ kěyǐ gěi wǒ sǎo yíxià ma?", ["nǐ", "de", "wēi", "xìn", "èr", "wéi", "mǎ", "kě", "yǐ", "gěi", "wǒ", "sǎo", "yí", "xià", "ma"], "Cho mình quét mã QR WeChat của bạn chút nhé?", "Trung bình", "给我扫 (géi wǒ sǎo) chú ý biến điệu thanh 3."],
  ["ps-cm-4", 3, "Giao tiếp", "没关系，慢慢练习一定会越来越好！", "méi guānxi, mànman liànxí yídìng huì yuèláiyuè hǎo!", ["méi", "guān", "xi", "màn", "man", "liàn", "xí", "yí", "dìng", "huì", "yuè", "lái", "yuè", "hǎo"], "Không sao đâu, cứ từ từ luyện chắc chắn sẽ càng ngày càng tốt!", "Khó", "越来越 (yuèláiyuè) = càng ngày càng (ngữ pháp HSK 3)."],

  // Công việc
  ["ps-wk-1", 2, "Công việc", "请问今天下午的会议几点开始？", "qǐngwèn jīntiān xiàwǔ de huìyì jǐ diǎn kāishǐ?", ["qǐng", "wèn", "jīn", "tiān", "xià", "wǔ", "de", "huì", "yì", "jǐ", "diǎn", "kāi", "shǐ"], "Xin hỏi cuộc họp chiều nay mấy giờ bắt đầu?", "Trung bình", "会议 (huìyì) rơi dứt khoát 2 thanh 4."],
  ["ps-wk-2", 2, "Công việc", "我已经把文件发到您的邮箱里了。", "wǒ yǐjīng bǎ wénjiàn fā dào nín de yóuxiāng lǐ le.", ["wǒ", "yǐ", "jīng", "bǎ", "wén", "jiàn", "fā", "dào", "nín", "de", "yóu", "xiāng", "lǐ", "le"], "Tôi đã gửi tài liệu vào hộp thư email của ngài rồi ạ.", "Khó", "Câu chữ 把 công sở cực hay dùng: 把文件发到邮箱."],
  ["ps-wk-3", 3, "Công việc", "如果价格合适，我们打算长期合作。", "rúguǒ jiàgé héshì, wǒmen dǎsuàn chángqī hézuò.", ["rú", "guǒ", "jià", "gé", "hé", "shì", "wǒ", "men", "dǎ", "suàn", "cháng", "qī", "hé", "zuò"], "Nếu giá cả hợp lý, chúng tôi dự định hợp tác lâu dài.", "Khó", "合适 (héshì) = phù hợp; 合作 (hézuò) = hợp tác."],
  ["ps-wk-4", 3, "Công việc", "辛苦了，麻烦您再核对一下数量。", "xīnkǔ le, máfan nín zài héduì yíxià shùliàng.", ["xīn", "kǔ", "le", "má", "fan", "nín", "zài", "hé", "duì", "yí", "xià", "shù", "liàng"], "Vất vả cho bạn rồi, phiền bạn đối chiếu lại số lượng nhé.", "Khó", "辛苦了 (xīnkǔ le) là câu lịch sự bậc nhất nơi công sở Trung Quốc."],

  // Sức khỏe
  ["ps-hl-1", 1, "Sức khỏe", "我有点头疼，想早点回去休息。", "wǒ yǒudiǎn tóuténg, xiǎng zǎodiǎn huíqù xiūxi.", ["wǒ", "yǒu", "diǎn", "tóu", "téng", "xiǎng", "zǎo", "diǎn", "huí", "qù", "xiū", "xi"], "Tôi hơi đau đầu, muốn về sớm nghỉ ngơi.", "Dễ", "头疼 (tóuténg) hai âm bật hơi t kéo thanh 2 liên tiếp."],
  ["ps-hl-2", 2, "Sức khỏe", "最近天气变冷了，注意多穿衣服。", "zuìjìn tiānqì biàn lěng le, zhùyì duō chuān yīfu.", ["zuì", "jìn", "tiān", "qì", "biàn", "lěng", "le", "zhù", "yì", "duō", "chuān", "yī", "fu"], "Gần đây trời chuyển lạnh rồi, chú ý mặc thêm áo nhé.", "Trung bình", "穿 (chuān) uốn lưỡi + bật hơi + tròn môi."],
  ["ps-hl-3", 2, "Sức khỏe", "请问附近哪里有药店？", "qǐngwèn fùjìn nǎlǐ yǒu yàodiàn?", ["qǐng", "wèn", "fù", "jìn", "nǎ", "lǐ", "yǒu", "yào", "diàn"], "Xin hỏi gần đây ở đâu có hiệu thuốc?", "Dễ", "药店 (yàodiàn) = hiệu thuốc; 附近 (fùjìn) = gần đây."],
  ["ps-hl-4", 3, "Sức khỏe", "每天坚持锻炼身体对健康非常有帮助。", "měitiān jiānchí duànliàn shēntǐ duì jiànkāng fēicháng yǒu bāngzhù.", ["měi", "tiān", "jiān", "chí", "duàn", "liàn", "shēn", "tǐ", "duì", "jiàn", "kāng", "fēi", "cháng", "yǒu", "bāng", "zhù"], "Kiên trì rèn luyện thân thể mỗi ngày rất có ích cho sức khỏe.", "Khó", "锻炼 (duànliàn) = rèn luyện; 健康 (jiànkāng) = sức khỏe."],
];

export const EXTRA_PRONUNCIATION_SENTENCES: PronunciationSentence[] =
  EXTRA_SENTENCE_TUPLES.map(
    ([id, hsk, topic, hanzi, pinyin, syllablePinyins, vietnamese, difficulty, focusTip]) =>
      buildSentenceFromParts({
        id,
        hsk,
        topic,
        hanzi,
        pinyin,
        syllablePinyins,
        vietnamese,
        difficulty,
        focusTip,
      })
  );
