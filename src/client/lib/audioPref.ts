import { speakChinese } from "./speechEngine";

/** Tự đọc đáp án sau khi chọn (dùng chung cho bài học và các game). Mặc định bật. */
const KEY = "hanngu_auto_speak_v1";

type Listener = () => void;
const listeners = new Set<Listener>();
let cached: boolean | undefined;

function read(): boolean {
  if (cached === undefined) {
    try {
      // Lần đầu: kế thừa lựa chọn cũ của màn thẻ ghi nhớ để người học không phải chỉnh lại.
      const saved = localStorage.getItem(KEY) ?? localStorage.getItem("hanngu_flashcard_auto_audio_v1");
      cached = saved !== "0";
    } catch {
      cached = true;
    }
  }
  return cached;
}

export function getAutoSpeak(): boolean {
  return read();
}

export function setAutoSpeak(on: boolean): void {
  cached = on;
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* bỏ qua: chế độ riêng tư */
  }
  listeners.forEach((l) => l());
}

export function subscribeAutoSpeak(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cached = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Đọc đáp án nếu người học để "Tự đọc" bật. Luôn truyền đáp án ĐÚNG, kể cả khi vừa chọn sai. */
export function speakAnswer(text: string, rate = 0.9): void {
  if (!text.trim() || !read()) return;
  void speakChinese(text, rate);
}
