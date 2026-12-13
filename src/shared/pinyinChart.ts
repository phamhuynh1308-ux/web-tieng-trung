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
