export interface PinyinSoundItem {
  symbol: string;
  sampleHanzi: string;
  samplePinyin: string;
  aspirated?: boolean;
  vnApprox: string;
  mouthTip: string;
}

export interface PinyinGroup {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  items: PinyinSoundItem[];
}

/**
 * Giai đoạn 0 cho người tự học từ số 0:
 * Bảng 21 Thanh mẫu (phân theo vị trí phát âm + bật hơi) & nhóm Vận mẫu người Việt hay nhầm nhất.
 */
export const PINYIN_GROUPS: PinyinGroup[] = [
  {
    id: "labials",
    title: "1. Âm hai môi & răng môi (b · p · m · f)",
    subtitle: "Cặp đối lập: b không bật hơi ↔ p bật hơi mạnh",
    accent: "text-[#0F8B6D]",
    items: [
      { symbol: "b", sampleHanzi: "八", samplePinyin: "bā", aspirated: false, vnApprox: "Giống 'p' nhẹ (không bật hơi)", mouthTip: "Mím hai môi rồi mở nhẹ, không bật luồng gió ra." },
      { symbol: "p", sampleHanzi: "怕", samplePinyin: "pà", aspirated: true, vnApprox: "'p' BẬT HƠI mạnh", mouthTip: "Mím môi bật luồng hơi mạnh (để tờ giấy trước miệng sẽ rung rõ)." },
      { symbol: "m", sampleHanzi: "妈", samplePinyin: "mā", aspirated: false, vnApprox: "Giống 'm' tiếng Việt", mouthTip: "Mím hai môi phát âm mũi tự nhiên." },
      { symbol: "f", sampleHanzi: "发", samplePinyin: "fā", aspirated: false, vnApprox: "Giống 'ph' tiếng Việt", mouthTip: "Răng trên chạm nhẹ môi dưới đẩy hơi ra." },
    ],
  },
  {
    id: "alveolars",
    title: "2. Âm đầu lưỡi giữa (d · t · n · l)",
    subtitle: "Cặp đối lập: d không bật hơi ↔ t bật hơi mạnh",
    accent: "text-[#1E3A5F]",
    items: [
      { symbol: "d", sampleHanzi: "大", samplePinyin: "dà", aspirated: false, vnApprox: "Giống 't' tiếng Việt (không bật hơi)", mouthTip: "Đầu lưỡi chạm lợi trên rồi thả nhẹ, không bật hơi." },
      { symbol: "t", sampleHanzi: "他", samplePinyin: "tā", aspirated: true, vnApprox: "'th' BẬT HƠI mạnh", mouthTip: "Vị trí lưỡi giống 'd' nhưng bật luồng hơi rõ rệt ra ngoài." },
      { symbol: "n", sampleHanzi: "你", samplePinyin: "nǐ", aspirated: false, vnApprox: "Giống 'n' tiếng Việt", mouthTip: "Đầu lưỡi chạm chân răng trên, âm thoát qua mũi." },
      { symbol: "l", sampleHanzi: "来", samplePinyin: "lái", aspirated: false, vnApprox: "Giống 'l' tiếng Việt", mouthTip: "Đầu lưỡi chạm lợi trên, luồng hơi đi hai bên mép lưỡi." },
    ],
  },
  {
    id: "velars",
    title: "3. Âm cuống lưỡi (g · k · h)",
    subtitle: "Cặp đối lập: g không bật hơi ↔ k bật hơi sâu",
    accent: "text-[#9A5511]",
    items: [
      { symbol: "g", sampleHanzi: "高", samplePinyin: "gāo", aspirated: false, vnApprox: "Giống 'c / k' không bật hơi", mouthTip: "Gốc lưỡi nâng chạm vòm mềm rồi thả gọn, không bật hơi." },
      { symbol: "k", sampleHanzi: "看", samplePinyin: "kàn", aspirated: true, vnApprox: "'kh' BẬT HƠI mạnh từ cuống họng", mouthTip: "Nén hơi ở gốc lưỡi rồi bật mạnh ra ngoài." },
      { symbol: "h", sampleHanzi: "好", samplePinyin: "hǎo", aspirated: false, vnApprox: "Giữa 'h' và 'kh' nhẹ", mouthTip: "Hơi ma sát nhẹ ở cổ họng (dày hơn chữ 'h' tiếng Việt một chút)." },
    ],
  },
  {
    id: "palatals",
    title: "4. Âm mặt lưỡi (j · q · x) — Luôn đi với i hoặc ü",
    subtitle: "Người Việt hay đọc nhầm q thành k/c — nhớ môi dẹt & bật hơi!",
    accent: "text-[#D93829]",
    items: [
      { symbol: "j", sampleHanzi: "家", samplePinyin: "jiā", aspirated: false, vnApprox: "Giữa 'ch' và 'gi' (không bật hơi)", mouthTip: "Đầu lưỡi hạ sau răng dưới, mặt lưỡi nâng sát vòm miệng, môi cười dẹt." },
      { symbol: "q", sampleHanzi: "请", samplePinyin: "qǐng", aspirated: true, vnApprox: "'ch' BẬT HƠI mạnh + môi dẹt", mouthTip: "Đặt lưỡi giống 'j' nhưng đẩy luồng hơi thật mạnh qua khe răng." },
      { symbol: "x", sampleHanzi: "学", samplePinyin: "xué", aspirated: false, vnApprox: "'x' nhẹ mềm (không cong lưỡi)", mouthTip: "Đầu lưỡi sau răng dưới, luồng hơi xì nhẹ, êm." },
    ],
  },
  {
    id: "retroflex",
    title: "5. Nhóm uốn lưỡi (zh · ch · sh · r)",
    subtitle: "Bẫy lớn nhất của người Việt: nhớ CUỘN ĐẦU LƯỠI lên ngạc cứng!",
    accent: "text-[#D93829]",
    items: [
      { symbol: "zh", sampleHanzi: "中", samplePinyin: "zhōng", aspirated: false, vnApprox: "Giống 'tr' (không bật hơi)", mouthTip: "Cuộn đầu lưỡi chạm vòm miệng cứng, thả gọn không bật hơi." },
      { symbol: "ch", sampleHanzi: "茶", samplePinyin: "chá", aspirated: true, vnApprox: "'tr' UỐN LƯỠI + BẬT HƠI mạnh", mouthTip: "Cuộn lưỡi như 'zh' nhưng bật luồng hơi rất mạnh ra ngoài." },
      { symbol: "sh", sampleHanzi: "书", samplePinyin: "shū", aspirated: false, vnApprox: "Giống 's' nặng miền Nam", mouthTip: "Cuộn đầu lưỡi gần ngạc cứng (không chạm kín), xì hơi đều." },
      { symbol: "r", sampleHanzi: "人", samplePinyin: "rén", aspirated: false, vnApprox: "Giữa 'r' và 'd' (không rung lưỡi)", mouthTip: "Cuộn lưỡi giống 'sh' nhưng làm rung dây thanh quản nhẹ." },
    ],
  },
  {
    id: "sibilants",
    title: "6. Âm đầu lưỡi thẳng (z · c · s) & Vận mẫu khó (ü)",
    subtitle: "Đầu lưỡi PHẲNG sau răng (trái ngược hoàn toàn với zh/ch/sh)",
    accent: "text-[#0F8B6D]",
    items: [
      { symbol: "z", sampleHanzi: "早", samplePinyin: "zǎo", aspirated: false, vnApprox: "'ch/tx' đầu lưỡi phẳng (không bật hơi)", mouthTip: "Đầu lưỡi chạm mặt sau răng cửa trên, phẳng thẳng, không bật hơi." },
      { symbol: "c", sampleHanzi: "菜", samplePinyin: "cài", aspirated: true, vnApprox: "'x/tx' BẬT HƠI mạnh sắc gọn", mouthTip: "Vị trí lưỡi giống 'z' nhưng bật luồng gió sắc bén qua kẽ răng." },
      { symbol: "s", sampleHanzi: "四", samplePinyin: "sì", aspirated: false, vnApprox: "Giống 'x' tiếng Việt", mouthTip: "Đầu lưỡi phẳng gần mặt sau răng, đẩy hơi nhẹ thẳng ra." },
      { symbol: "ü", sampleHanzi: "去", samplePinyin: "qù / lǚ", aspirated: false, vnApprox: "Tròn môi 'u' nhưng đọc 'i'", mouthTip: "Chu môi thật tròn như huýt sáo rồi phát âm 'i'. Sau j/q/x viết là u nhưng vẫn đọc ü!" },
    ],
  },
];

/**
 * Trọn bộ 36 Vận mẫu (Finals) tiếng Trung chia 4 nhóm chuẩn sư phạm cho người Việt.
 */
export const PINYIN_FINAL_GROUPS: PinyinGroup[] = [
  {
    id: "simple-finals",
    title: "1. 6 Vận mẫu đơn + Vận mẫu uốn lưỡi (a · o · e · i · u · ü · er)",
    subtitle: "Nền tảng khẩu hình — lưu ý 'e' đọc giống 'ưa/ơ', 'o' đọc hơi tròn môi 'ua'",
    accent: "text-[#0F8B6D]",
    items: [
      { symbol: "a", sampleHanzi: "妈", samplePinyin: "mā", vnApprox: "Giống 'a' mở rộng miệng", mouthTip: "Mở miệng rộng tự nhiên, lưỡi hạ thấp." },
      { symbol: "o", sampleHanzi: "波", samplePinyin: "bō", vnApprox: "Giữa 'ô' và 'ua' tròn môi", mouthTip: "Chu môi tròn vừa, âm phát ra mềm gần như 'uô'." },
      { symbol: "e", sampleHanzi: "喝", samplePinyin: "hē", vnApprox: "Giống 'ơ / ưa' (môi dẹt)", mouthTip: "Kéo nhẹ khóe miệng sang hai bên, đẩy gốc lưỡi về sau." },
      { symbol: "i", sampleHanzi: "一", samplePinyin: "yī", vnApprox: "'i' (nhưng sau zh/ch/sh/r/z/c/s đọc 'ư')", mouthTip: "Miệng cười dẹt như đọc 'i'. Riêng nhóm uốn lưỡi/xì đọc 'ư'!" },
      { symbol: "u", sampleHanzi: "五", samplePinyin: "wǔ", vnApprox: "Giống 'u' chu môi tròn", mouthTip: "Chu môi thật nhỏ và nhô ra trước." },
      { symbol: "ü", sampleHanzi: "女", samplePinyin: "nǚ", vnApprox: "Môi 'u' nhưng lưỡi đặt 'i'", mouthTip: "Giữ chặt môi tròn 'u' suốt lúc phát âm 'i', không thả môi." },
      { symbol: "er", sampleHanzi: "二", samplePinyin: "èr", vnApprox: "'ơ' + cuộn đầu lưỡi lên", mouthTip: "Đọc 'ơ' đồng thời cong nhẹ đầu lưỡi lên vòm miệng (không ghép thanh mẫu)." },
    ],
  },
  {
    id: "compound-finals",
    title: "2. 13 Vận mẫu kép (ai · ei · ao · ou · ia · ie · ua · uo · üe · iao · iou/iu · uai · uei/ui)",
    subtitle: "Chú ý cặp người Việt cực dễ lẫn: uo ≠ ou, ui ≠ iu, ie ≠ ei!",
    accent: "text-[#1E3A5F]",
    items: [
      { symbol: "ai", sampleHanzi: "爱", samplePinyin: "ài", vnApprox: "Giống 'ai'", mouthTip: "Trượt nhanh từ 'a' sang 'i'." },
      { symbol: "ei", sampleHanzi: "杯", samplePinyin: "bēi", vnApprox: "Giống 'ây'", mouthTip: "Đọc gọn 'ây', không kéo thành 'ê-i'." },
      { symbol: "ao", sampleHanzi: "好", samplePinyin: "hǎo", vnApprox: "Giống 'ao'", mouthTip: "Mở 'a' rồi thu môi tròn về 'o/u'." },
      { symbol: "ou", sampleHanzi: "狗", samplePinyin: "gǒu", vnApprox: "Giống 'âu' tròn môi", mouthTip: "Bắt đầu 'ô' rồi chu môi về 'u' (khác hoàn toàn 'uo'!)." },
      { symbol: "ia", sampleHanzi: "家", samplePinyin: "jiā", vnApprox: "Giống 'i-a'", mouthTip: "Lướt nhanh 'i' sang 'a' mở rộng." },
      { symbol: "ie", sampleHanzi: "姐", samplePinyin: "jiě", vnApprox: "Giống 'i-ê'", mouthTip: "Đọc liền 'iê', khẩu hình dẹt." },
      { symbol: "ua", sampleHanzi: "花", samplePinyin: "huā", vnApprox: "Giống 'oa'", mouthTip: "Tròn môi 'u' mở nhanh sang 'a'." },
      { symbol: "uo", sampleHanzi: "多", samplePinyin: "duō", vnApprox: "Giống 'ua / uô'", mouthTip: "Bắt đầu 'u' rồi mở nhẹ sang 'ô' (多 = 'tua')." },
      { symbol: "üe", sampleHanzi: "月", samplePinyin: "yuè", vnApprox: "'uy-ê' tròn môi", mouthTip: "Chu môi 'ü' trượt mượt sang 'ê'." },
      { symbol: "iao", sampleHanzi: "小", samplePinyin: "xiǎo", vnApprox: "Giống 'i-eo / i-ao'", mouthTip: "Lướt nhanh 'i' → 'a' → 'o'." },
      { symbol: "iu (iou)", sampleHanzi: "六", samplePinyin: "liù", vnApprox: "Giống 'i-âu'", mouthTip: "Viết tắt là 'iu' nhưng đọc rõ âm 'ô' ở giữa ('li-âu')." },
      { symbol: "uai", sampleHanzi: "块", samplePinyin: "kuài", vnApprox: "Giống 'oai'", mouthTip: "Tròn môi 'u' trượt sang 'ai'." },
      { symbol: "ui (uei)", sampleHanzi: "水", samplePinyin: "shuǐ", vnApprox: "Giống 'uây'", mouthTip: "Viết tắt là 'ui' nhưng có âm 'ê' ở giữa ('shu-ây')." },
    ],
  },
  {
    id: "front-nasal-finals",
    title: "3. 8 Vận mẫu mũi trước -n (an · en · in · ian · uan · un · üan · ün)",
    subtitle: "Kết thúc bằng ĐẦU LƯỠI chạm chân răng trên (âm thanh gọn, mảnh)",
    accent: "text-[#9A5511]",
    items: [
      { symbol: "an", sampleHanzi: "看", samplePinyin: "kàn", vnApprox: "Giống 'an'", mouthTip: "Mở 'a', khép đầu lưỡi chạm lợi trên." },
      { symbol: "en", sampleHanzi: "人", samplePinyin: "rén", vnApprox: "Giống 'ân'", mouthTip: "Đọc gọn 'ân' (không đọc thành 'en' tiếng Việt!)." },
      { symbol: "in", sampleHanzi: "今", samplePinyin: "jīn", vnApprox: "Giống 'in'", mouthTip: "Đầu lưỡi chốt sát lợi trên, hơi mảnh." },
      { symbol: "ian", sampleHanzi: "天", samplePinyin: "tiān", vnApprox: "Giống 'i-en' (KHÔNG phải 'i-an'!)", mouthTip: "Bẫy kinh điển: 'a' trong 'ian' đọc mở nhẹ như 'e' ('thi-en')." },
      { symbol: "uan", sampleHanzi: "关", samplePinyin: "guān", vnApprox: "Giống 'oan'", mouthTip: "Tròn môi 'u' sang 'an'." },
      { symbol: "un (uen)", sampleHanzi: "春", samplePinyin: "chūn", vnApprox: "Giống 'uân'", mouthTip: "Viết tắt 'un' nhưng đọc là 'u-ân'." },
      { symbol: "üan", sampleHanzi: "远", samplePinyin: "yuǎn", vnApprox: "'uy-en' tròn môi", mouthTip: "Chu môi 'ü' trượt sang 'en' ('y-en' tròn môi)." },
      { symbol: "ün", sampleHanzi: "云", samplePinyin: "yún", vnApprox: "'uyn' tròn môi", mouthTip: "Giữ môi tròn 'ü' rồi khép mũi trước '-n'." },
    ],
  },
  {
    id: "back-nasal-finals",
    title: "4. 8 Vận mẫu mũi sau -ng (ang · eng · ing · ong · iang · uang · ueng · iong)",
    subtitle: "Kết thúc bằng GỐC LƯỠI nâng sau vòm mềm (vang rền trong khoang mũi)",
    accent: "text-[#D93829]",
    items: [
      { symbol: "ang", sampleHanzi: "忙", samplePinyin: "máng", vnApprox: "Giống 'ang' vang", mouthTip: "Mở rộng miệng, âm cộng hưởng sâu trong mũi." },
      { symbol: "eng", sampleHanzi: "冷", samplePinyin: "lěng", vnApprox: "Giống 'âng' vang", mouthTip: "Đọc 'âng' có độ vang mũi sau (khác hẳn 'en')." },
      { symbol: "ing", sampleHanzi: "听", samplePinyin: "tīng", vnApprox: "Giống 'inh / i-ơng'", mouthTip: "Âm vang sâu ở gốc lưỡi (tránh đọc mỏng như 'in')." },
      { symbol: "ong", sampleHanzi: "中", samplePinyin: "zhōng", vnApprox: "Giống 'ung' tròn môi", mouthTip: "Chu môi tròn đọc 'ung' vang trong mũi." },
      { symbol: "iang", sampleHanzi: "想", samplePinyin: "xiǎng", vnApprox: "Giống 'i-ang'", mouthTip: "Lướt 'i' sang 'ang' vang rộng." },
      { symbol: "uang", sampleHanzi: "黄", samplePinyin: "huáng", vnApprox: "Giống 'oang'", mouthTip: "Tròn môi 'u' mở vang 'ang'." },
      { symbol: "ueng", sampleHanzi: "翁", samplePinyin: "wēng", vnApprox: "Giống 'u-âng'", mouthTip: "Chỉ đứng độc lập thành 'weng', vang mũi sau." },
      { symbol: "iong", sampleHanzi: "熊", samplePinyin: "xióng", vnApprox: "Giống 'i-ung'", mouthTip: "Lướt 'i' sang 'ung' tròn môi (熊猫 = xióngmāo)." },
    ],
  },
];

export interface PinyinRuleNote {
  id: string;
  tag: string;
  title: string;
  sampleHanzi: string;
  samplePinyin: string;
  explanation: string;
}

export const PINYIN_SPELLING_AND_ERHUA_RULES: PinyinRuleNote[] = [
  {
    id: "rule-jqx-u",
    tag: "Quy tắc ghép vần",
    title: "Sau j · q · x · y: bỏ hai chấm của ü nhưng VẪN đọc ü!",
    sampleHanzi: "去学校旅游",
    samplePinyin: "qù xuéxiào lǚyóu (j/q/x viết u, n/l giữ nguyên ü)",
    explanation: "j, q, x không bao giờ ghép với 'u' thường nên người ta bỏ 2 dấu chấm cho gọn: 去 (qù) và 学 (xué) đều phải chu môi tròn đọc âm ü!",
  },
  {
    id: "rule-short-finals",
    tag: "Quy tắc viết tắt",
    title: "3 vận mẫu viết tắt: iou → iu · uei → ui · uen → un",
    sampleHanzi: "六杯热水",
    samplePinyin: "liù bēi rèshuǐ (liù đọc li-âu, shuǐ đọc shu-ây)",
    explanation: "Khi ghép sau thanh mẫu, nguyên âm giữa bị ẩn khi viết nhưng vẫn phát âm lướt nhẹ khi nói — đây là bí quyết nghe chuẩn như người bản xứ.",
  },
  {
    id: "rule-special-i",
    tag: "Bẫy người Việt",
    title: "Chữ i sau zh/ch/sh/r/z/c/s KHÔNG đọc là 'i'!",
    sampleHanzi: "十四只狮子",
    samplePinyin: "shísì zhī shīzi (đọc gần 'sư', giữ nguyên vị trí lưỡi)",
    explanation: "Đây là lỗi phổ biến số 1: 十 (shí), 四 (sì), 吃 (chī), 日 (rì) đều giữ nguyên đầu lưỡi như phụ âm trước rồi ngân nhẹ gần giống 'ư'.",
  },
  {
    id: "rule-triple-tone3",
    tag: "Biến điệu nâng cao",
    title: "Chuỗi 3 thanh 3 liên tiếp (3 + 3 + 3 → 2 + 2 + 3 hoặc 3 + 2 + 3)",
    sampleHanzi: "我也很好",
    samplePinyin: "wǒ yě hěn hǎo → wó yé hén hǎo",
    explanation: "Tùy nhịp nghĩa: cụm (2+1) như 展览馆 đọc 2+2+3 (zhánlánguǎn); cụm (1+2) như 我很好 đọc nửa-3 + 2 + 3 (wǒ hén hǎo).",
  },
  {
    id: "rule-erhua",
    tag: "Nhi hóa (儿化音)",
    title: "Âm uốn lưỡi 儿 ở cuối từ khẩu ngữ Bắc Kinh",
    sampleHanzi: "哪儿 · 一点儿 · 玩儿",
    samplePinyin: "nǎr · yìdiǎnr · wánr",
    explanation: "Chữ 儿 không đọc tách thành 2 âm tiết mà hòa luôn vào vần trước bằng cách cong nhẹ đầu lưỡi lên ở cuối âm (rất hay gặp trong bài nghe HSK!).",
  },
  {
    id: "rule-phone-yao",
    tag: "Văn hóa thực tế",
    title: "Số 1 trong số điện thoại, số phòng, biển xe đọc là yāo (幺)!",
    sampleHanzi: "110 · 301房间",
    samplePinyin: "yāo yāo líng · sān líng yāo fángjiān",
    explanation: "Vì yī (1) rất dễ nghe nhầm với qī (7) qua điện thoại, toàn bộ Trung Quốc đọc số 1 thành 'yāo' khi đọc số điện thoại, số phòng, mã OTP!",
  },
];

