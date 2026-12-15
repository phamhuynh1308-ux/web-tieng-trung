// Từ vựng được inject từ app qua bridge (shared vocabulary/SRS).
window.HSK1_WORDS = [];

// Question types for game
window.QUESTION_TYPES = [
  { id: "hanzi-pinyin",   label: "Chọn pinyin đúng",   promptField: "hanzi",   answerField: "pinyin" },
  { id: "hanzi-meaning",  label: "Chọn nghĩa đúng",    promptField: "hanzi",   answerField: "meaning" },
  { id: "pinyin-hanzi",   label: "Chọn chữ Hán đúng",  promptField: "pinyin",  answerField: "hanzi" },
  { id: "meaning-hanzi",  label: "Chọn chữ Hán đúng",  promptField: "meaning", answerField: "hanzi" }
];

// Character definitions - 4 characters with unique skills
window.CHARACTERS = [
  {
    id: "hoa-long",
    name: "Hỏa Long",
    hanzi: "火龙",
    pinyin: "Huǒlóng",
    glyph: "火",
    element: "Hỏa",
    palette: { from: "#D93829", to: "#F97316", soft: "#FDECEB" },
    maxHp: 100,
    attack: 20,
    skill: {
      name: "Liệt Hỏa Quyền",
      hanzi: "烈火拳",
      type: "burst",
      damage: 40,
      executeBonus: 15,
      executeThreshold: 0.4,
      description: "Gây 40 sát thương. Nếu đối thủ còn dưới 40% HP, thiêu thêm 15."
    }
  },
  {
    id: "tuyet-linh",
    name: "Tuyết Linh",
    hanzi: "雪灵",
    pinyin: "Xuělíng",
    glyph: "雪",
    element: "Băng",
    palette: { from: "#0284C7", to: "#38BDF8", soft: "#E0F2FE" },
    maxHp: 110,
    attack: 18,
    skill: {
      name: "Băng Phong",
      hanzi: "冰封",
      type: "heal",
      damage: 25,
      heal: 25,
      description: "Gây 25 sát thương và hồi 25 HP cho bản thân."
    }
  },
  {
    id: "loi-anh",
    name: "Lôi Ảnh",
    hanzi: "雷影",
    pinyin: "Léiyǐng",
    glyph: "雷",
    element: "Lôi",
    palette: { from: "#4F46E5", to: "#8B5CF6", soft: "#EEF2FF" },
    maxHp: 95,
    attack: 19,
    skill: {
      name: "Lôi Đình",
      hanzi: "雷霆",
      type: "combo",
      baseDamage: 20,
      perCombo: 8,
      maxDamage: 60,
      description: "Sát thương = min(60, 20 + 8 × combo hiện tại)."
    }
  },
  {
    id: "thiet-giap",
    name: "Thiết Giáp",
    hanzi: "铁甲",
    pinyin: "Tiějiǎ",
    glyph: "铁",
    element: "Kim",
    palette: { from: "#0F8B6D", to: "#14B8A6", soft: "#E6F5F0" },
    maxHp: 120,
    attack: 17,
    skill: {
      name: "Kim Cương Hộ Thể",
      hanzi: "金刚护体",
      type: "shield",
      damage: 30,
      description: "Gây 30 sát thương và tạo khiên chặn đòn tấn công kế tiếp của đối phương."
    }
  }
];

// Difficulty settings
window.DIFFICULTIES = {
  easy:   { id: "easy",   label: "Dễ",  timeLimit: 8, aiDamageMul: 0.85, aiEnergyMax: 4 },
  normal: { id: "normal", label: "Vừa", timeLimit: 6, aiDamageMul: 1.00, aiEnergyMax: 4 },
  hard:   { id: "hard",   label: "Khó", timeLimit: 5, aiDamageMul: 1.15, aiEnergyMax: 3 }
};

