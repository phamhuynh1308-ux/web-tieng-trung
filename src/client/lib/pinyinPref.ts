/** Bật/tắt hiển thị pinyin trợ giúp ở các màn bài học (lưu trên thiết bị). */
const KEY = "hanngu_show_pinyin_v1";

/** `null` = người học chưa tự chọn (dùng mặc định). */
export function loadShowPinyin(): boolean | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === "1" ? true : raw === "0" ? false : null;
  } catch {
    return null;
  }
}

export function saveShowPinyin(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* bỏ qua: chế độ riêng tư */
  }
}

/** Chưa từng chọn thì bật sẵn ở mọi màn cho thống nhất; người học tắt một lần là mọi màn đều tắt theo. */
export function defaultShowPinyin(): boolean {
  return true;
}

/** Bỏ dấu từng ký tự (độ dài giữ nguyên để lấy lại vị trí trong chuỗi gốc). */
function stripMarks(text: string): string {
  let out = "";
  for (const ch of text) out += ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return out.toLowerCase();
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Pinyin của câu ví dụ nhưng che phần pinyin của từ cần điền (để không lộ đáp án).
 * So khớp không phân biệt dấu thanh (từ điển ghi "yī" nhưng trong câu đọc "yí", "bié ren" ↔ "bié rén").
 * Trả về `null` nếu không tìm được từ trong câu — khi đó nên ẩn pinyin của câu.
 */
export function maskPinyin(examplePinyin: string, wordPinyin: string): string | null {
  const letters = stripMarks(wordPinyin).replace(/[\s'’]+/g, "");
  if (!letters) return null;
  // Cho phép khoảng trắng/dấu nháy giữa mọi chữ cái (câu viết "xǐhuan" hay "xǐ huan" đều khớp).
  const body = Array.from(letters).map(escapeRe).join("[\\s'’]*");
  const plain = stripMarks(examplePinyin);
  // Ưu tiên khớp trọn từ (tránh che nhầm "yi" nằm giữa "yìqǐ"); không có thì chấp nhận khớp một phần
  // của từ ghép (学 trong 学习 → "＿＿xí").
  const m = new RegExp(`(?<![a-z])${body}(?![a-z])`).exec(plain) ?? new RegExp(body).exec(plain);
  if (!m) return null;
  return `${examplePinyin.slice(0, m.index)}＿＿${examplePinyin.slice(m.index + m[0].length)}`;
}

/* ---------- Kho dùng chung: mọi màn đọc/ghi cùng một lựa chọn và tự cập nhật theo nhau ---------- */

type Listener = () => void;
const listeners = new Set<Listener>();
let explicitPinyin: boolean | null | undefined; // undefined = chưa đọc từ localStorage

function readPinyin(): boolean | null {
  if (explicitPinyin === undefined) explicitPinyin = loadShowPinyin();
  return explicitPinyin;
}

export function subscribePinyin(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      explicitPinyin = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Giá trị hiện tại: người học đã chọn thì dùng lựa chọn đó, chưa chọn thì dùng mặc định. */
export function getShowPinyin(): boolean {
  return readPinyin() ?? defaultShowPinyin();
}

export function setShowPinyinShared(on: boolean): void {
  explicitPinyin = on;
  saveShowPinyin(on);
  listeners.forEach((l) => l());
}
