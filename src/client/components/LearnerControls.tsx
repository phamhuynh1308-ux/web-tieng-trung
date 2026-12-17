import { Volume2, VolumeX } from "lucide-react";
import { useAutoSpeak, useShowPinyin } from "../lib/useLearnerPrefs";
import { speakChinese } from "../lib/speechEngine";

/** Công tắc Pinyin giống nhau ở mọi màn (đồng bộ toàn app, nhớ trên thiết bị). */
export function PinyinSwitch({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const [on, set] = useShowPinyin();
  if (compact) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={on ? "Tắt pinyin" : "Bật pinyin"}
        onClick={() => set()}
        className={`flex h-9 shrink-0 items-center justify-center rounded-xl px-2.5 text-xs font-extrabold transition ${
          on ? "bg-[#EEF2FF] text-[#4338CA]" : "border border-black/10 bg-[#FAF8F4] text-[#5A616E]"
        } ${className}`}
      >
        Pinyin
      </button>
    );
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={on ? "Tắt pinyin" : "Bật pinyin"}
      onClick={() => set()}
      className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-3 text-sm font-extrabold ring-1 transition active:scale-95 ${
        on ? "bg-[#EEF2FF] text-[#3730A3] ring-[#A5B4FC]" : "bg-white text-[#5A616E] ring-black/10"
      } ${className}`}
    >
      Pinyin
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? "bg-[#4F46E5]" : "bg-[#CBD0D8]"}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** Nút loa bật/tắt "Tự đọc đáp án" (dùng chung cho bài học và game). */
export function AutoSpeakSwitch({ className = "" }: { className?: string }) {
  const [on, set] = useAutoSpeak();
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Tắt tự đọc đáp án" : "Bật tự đọc đáp án"}
      onClick={() => set()}
      className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-extrabold ring-1 transition active:scale-95 ${
        on ? "bg-[#CFFAFE] text-[#0E7490] ring-[#67E8F9]" : "bg-white text-[#5A616E] ring-black/10"
      } ${className}`}
    >
      {on ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
      Tự đọc
    </button>
  );
}

/** Nút loa tròn để nghe lại một từ hoặc một câu. */
export function SpeakButton({
  text,
  rate = 0.9,
  label = "Nghe",
  size = "md",
  className = "",
}: {
  text: string;
  rate?: number;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-10 w-10" : "h-12 w-12";
  const icon = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        void speakChinese(text, rate);
      }}
      className={`flex ${box} shrink-0 items-center justify-center rounded-full bg-[#CFFAFE] text-[#0E7490] ring-1 ring-[#67E8F9] transition active:scale-90 ${className}`}
    >
      <Volume2 className={icon} aria-hidden="true" />
    </button>
  );
}

/** Dòng pinyin phụ: tự ẩn khi người học tắt Pinyin. Dùng dưới chữ Hán ở đáp án và câu hỏi. */
export function PinyinHint({ text, className = "" }: { text?: string; className?: string }) {
  const [on] = useShowPinyin();
  if (!on || !text) return null;
  return <span className={`font-mono-code block text-sm font-semibold leading-tight opacity-85 ${className}`}>{text}</span>;
}
