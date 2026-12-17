import { hanVietLabel, isGeneratedCard } from "../lib/hanViet";
import { useEffect, useMemo, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Keyboard,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import { VOCAB_CARDS } from "../../shared/curriculum";
import type { WeakSpotItem } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import DictationAndTyping from "./DictationAndTyping";
import FontScaleButton from "./FontScaleButton";

interface HanziWriterStudioProps {
  initialChar?: string;
  onPracticeComplete?: (char: string) => void;
  onEarnXp?: (xp: number, message: string) => void;
  onRecordMistake?: (item: Omit<WeakSpotItem, "wrongCount" | "updatedAt">) => void;
}

const HANZI_CHARS: string[] = (() => {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const card of VOCAB_CARDS) {
    if (card.hanzi.length === 1 && !seen.has(card.hanzi)) {
      seen.add(card.hanzi);
      list.push(card.hanzi);
    }
  }
  for (const card of VOCAB_CARDS) {
    for (const ch of card.hanzi) {
      if (/[\u4e00-\u9fff]/.test(ch) && !seen.has(ch)) {
        seen.add(ch);
        list.push(ch);
      }
    }
  }
  return list.slice(0, 24);
})();

export default function HanziWriterStudio({
  initialChar = "好",
  onPracticeComplete,
  onEarnXp,
  onRecordMistake,
}: HanziWriterStudioProps) {
  const [studioTab, setStudioTab] = useState<"stroke" | "typing" | "dictation">("stroke");
  const [activeChar, setActiveChar] = useState<string>(initialChar || "好");
  const [customInput, setCustomInput] = useState<string>("");
  const [mode, setMode] = useState<"demo" | "quiz">("demo");
  const [showOutline, setShowOutline] = useState<boolean>(true);
  const [strokeProgress, setStrokeProgress] = useState<number>(0);
  const [mistakes, setMistakes] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>(
    "Bấm 'Xem thứ tự nét' hoặc 'Luyện tự viết' để bắt đầu."
  );
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<boolean>(false);

  const writerContainerRef = useRef<HTMLDivElement | null>(null);
  const writerInstanceRef = useRef<HanziWriter | null>(null);

  useEffect(() => {
    if (initialChar && /[\u4e00-\u9fff]/.test(initialChar)) {
      setActiveChar(initialChar[0]);
    }
  }, [initialChar]);

  const matchedCard = useMemo(() => {
    return (
      VOCAB_CARDS.find((c) => c.hanzi === activeChar) ??
      VOCAB_CARDS.find((c) => c.hanzi.includes(activeChar)) ??
      null
    );
  }, [activeChar]);

  useEffect(() => {
    if (studioTab !== "stroke") return;
    const container = writerContainerRef.current;
    if (!container) return;

    container.innerHTML = "";
    writerInstanceRef.current = null;
    setMode("demo");
    setStrokeProgress(0);
    setMistakes(0);
    setIsComplete(false);
    setLoadError(false);
    setFeedback("Bấm 'Xem thứ tự nét' hoặc 'Luyện tự viết' để bắt đầu.");

    const writer = HanziWriter.create(container, activeChar, {
      width: 280,
      height: 280,
      padding: 18,
      showOutline,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 260,
      strokeColor: "#181A1F",
      radicalColor: "#D93829",
      outlineColor: "#E2DCD2",
      highlightColor: "#0F8B6D",
      drawingColor: "#1E3A5F",
      drawingWidth: 22,
      showHintAfterMisses: 2,
      onLoadCharDataError: () => {
        setLoadError(true);
        setFeedback("Không tải được dữ liệu nét viết (kiểm tra kết nối mạng).");
      },
    });

    writerInstanceRef.current = writer;

    return () => {
      container.innerHTML = "";
      writerInstanceRef.current = null;
    };
  }, [activeChar, studioTab]);

  useEffect(() => {
    const writer = writerInstanceRef.current;
    if (!writer) return;
    if (showOutline) {
      writer.showOutline();
    } else {
      writer.hideOutline();
    }
  }, [showOutline]);

  const handleAnimate = () => {
    const writer = writerInstanceRef.current;
    if (!writer) return;
    writer.cancelQuiz();
    setMode("demo");
    setIsComplete(false);
    setFeedback("Đang trình chiếu thứ tự nét chuẩn (nét đỏ là bộ thủ chính)...");
    void writer.animateCharacter({
      onComplete: () => {
        setFeedback("Xem xong rồi! Thử chuyển sang 'Luyện tự viết' nhé.");
      },
    });
  };

  const handleStartQuiz = () => {
    const writer = writerInstanceRef.current;
    if (!writer) return;
    setMode("quiz");
    setMistakes(0);
    setStrokeProgress(0);
    setIsComplete(false);
    setFeedback("Dùng chuột hoặc ngón tay viết từng nét ngay trên ô 米字格!");

    void writer.quiz({
      onMistake: (strokeData) => {
        setMistakes(strokeData.totalMistakes);
        setFeedback(
          `Chưa đúng hướng nét ${strokeData.strokeNum + 1} (sai 2 lần sẽ hiện gợi ý màu xanh).`
        );
      },
      onCorrectStroke: (strokeData) => {
        setStrokeProgress(strokeData.strokeNum + 1);
        setFeedback(
          `Tuyệt! Đúng nét ${strokeData.strokeNum + 1} (còn ${strokeData.strokesRemaining} nét).`
        );
      },
      onComplete: (summary) => {
        setIsComplete(true);
        setMistakes(summary.totalMistakes);
        setFeedback(
          `Xuất sắc! Hoàn thành chữ "${activeChar}" với ${summary.totalMistakes} lỗi.`
        );
        onPracticeComplete?.(activeChar);
      },
    });
  };

  const handleCustomSubmit = (value: string) => {
    setCustomInput(value);
    const match = value.match(/[\u4e00-\u9fff]/);
    if (match) {
      setActiveChar(match[0]);
      setCustomInput("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            Tập Viết · Gõ Pinyin Đồng Âm · Nghe Chép Chính Tả
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Phòng Luyện Viết Chữ Hán &amp; Chính Tả (米字格)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Luyện thứ tự nét chuẩn, luyện gõ Pinyin phân biệt chữ đồng âm (在/再, 的/得/地) và nghe chép chính tả giọng Neural.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/10 bg-white p-1">
          <button
            type="button"
            aria-pressed={studioTab === "stroke"}
            onClick={() => setStudioTab("stroke")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              studioTab === "stroke"
                ? "bg-[#181A1F] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            Viết nét 米字格
          </button>
          <button
            type="button"
            aria-pressed={studioTab === "typing"}
            onClick={() => setStudioTab("typing")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              studioTab === "typing"
                ? "bg-[#1E3A5F] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            Gõ Pinyin &amp; Đồng âm (12)
          </button>
          <button
            type="button"
            aria-pressed={studioTab === "dictation"}
            onClick={() => setStudioTab("dictation")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              studioTab === "dictation"
                ? "bg-[#D93829] text-white"
                : "text-[#5A616E] hover:text-[#181A1F]"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
            Nghe chép chính tả (12)
          </button>
          <FontScaleButton className="min-h-[36px]" />
        </div>
      </div>

      {studioTab !== "stroke" ? (
        <DictationAndTyping
          mode={studioTab}
          onEarnXp={onEarnXp}
          onRecordMistake={onRecordMistake}
        />
      ) : (
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Character Picker + Chiết tự */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="studio-card rounded-3xl p-5">
            <h2 className="text-sm font-extrabold text-[#181A1F]">
              Chọn chữ Hán HSK để tập viết
            </h2>
            <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-6">
              {HANZI_CHARS.map((char) => {
                const isSelected = char === activeChar;
                return (
                  <button
                    key={char}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveChar(char)}
                    lang="zh-Hans"
                    className={`flex h-11 items-center justify-center rounded-xl border-2 font-hanzi text-xl font-bold transition ${
                      isSelected
                        ? "border-[#D93829] bg-[#FDECEB] text-[#B42619]"
                        : "border-black/8 bg-[#FAF8F4] text-[#181A1F] hover:border-[#D93829]/40"
                    }`}
                  >
                    {char}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <label
                htmlFor="custom-hanzi-input"
                className="block text-xs font-bold text-[#464D59]"
              >
                Hoặc dán bất kỳ 1 chữ Hán nào bạn muốn tập viết:
              </label>
              <input
                id="custom-hanzi-input"
                type="text"
                value={customInput}
                onChange={(e) => handleCustomSubmit(e.target.value)}
                placeholder="Ví dụ: 龙, 福, 汉..."
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#181A1F]"
              />
            </div>
          </div>

          {matchedCard && (
            <div className="studio-card space-y-4 rounded-3xl p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span
                    lang="zh-Hans"
                    className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FAF8F4] font-hanzi text-4xl font-bold text-[#181A1F] ring-1 ring-black/8"
                  >
                    {matchedCard.hanzi}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-base font-bold text-[#1E3A5F]">
                        {matchedCard.pinyin}
                      </span>
                      <span className="rounded-md bg-[#FDF3E3] px-2 py-0.5 text-xs font-extrabold text-[#9A5511]">
                        {hanVietLabel(matchedCard)}
                      </span>
                    </div>
                    <p className="mt-1 text-base font-bold text-[#181A1F]">
                      {matchedCard.vietnamese}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void speakChinese(matchedCard.hanzi, 0.85)}
                  className="rounded-full bg-[#FAF8F4] p-2.5 text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                  aria-label={`Nghe phát âm chữ ${matchedCard.hanzi}`}
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Thẻ HSK 3.0 sinh hàng loạt chưa có bộ thủ / số nét thật: không hiện số liệu ước lượng. */}
              {!isGeneratedCard(matchedCard) && (
                <div className="rounded-2xl bg-[#FAF8F4] p-3.5 text-xs space-y-1.5">
                  <p className="font-bold text-[#D93829]">
                    Bộ thủ: <span lang="zh-Hans" className="font-hanzi text-sm">{matchedCard.radical}</span> · {matchedCard.strokeCount} nét
                  </p>
                  <p className="text-[#464D59]">{matchedCard.radicalMeaning}</p>
                </div>
              )}

              <div className="rounded-2xl border border-[#0F8B6D]/20 bg-[#E6F5F0]/70 p-3.5 text-xs">
                <p className="flex items-center gap-1.5 font-extrabold text-[#0B6650]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Mẹo chiết tự dễ nhớ
                </p>
                <p className="mt-1 leading-relaxed text-[#181A1F]">{matchedCard.mnemonic}</p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-black/8 pt-3 text-xs">
                <div>
                  <p lang="zh-Hans" className="font-hanzi text-base font-bold text-[#181A1F]">
                    {matchedCard.exampleHanzi}
                  </p>
                  <p className="font-mono-code text-[#1E3A5F]">{matchedCard.examplePinyin}</p>
                  <p className="text-[#5A616E]">{matchedCard.exampleVi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void speakChinese(matchedCard.exampleHanzi, 0.9)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1.5 font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                  Nghe câu
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Right: Interactive Mizige Canvas */}
        <section className="studio-card flex flex-col items-center justify-start self-start rounded-3xl p-6 sm:p-8 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleAnimate}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                mode === "demo"
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/12 bg-[#FAF8F4] text-[#181A1F] hover:bg-[#F3EEE5]"
              }`}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Xem thứ tự nét
            </button>
            <button
              type="button"
              onClick={handleStartQuiz}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
                mode === "quiz"
                  ? "bg-[#D93829] text-white shadow-sm"
                  : "bg-[#D93829]/12 text-[#B42619] hover:bg-[#D93829]/20"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Luyện tự viết (Chấm nét)
            </button>
            <button
              type="button"
              onClick={() => setShowOutline((v) => !v)}
              aria-pressed={showOutline}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-2 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
            >
              {showOutline ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {showOutline ? "Ẩn nét mờ" : "Hiện nét mờ"}
            </button>
          </div>

          <div className="relative">
            <div
              ref={writerContainerRef}
              aria-label={`Ô tập viết chữ Hán ${activeChar}`}
              className="mizige-grid h-[280px] w-[280px] touch-none overflow-hidden rounded-2xl border-2 border-[#D93829]/35 shadow-inner"
            />
            {loadError && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/90 p-6 text-center text-xs font-medium text-[#5A616E]">
                Chưa tải được dữ liệu nét viết cho chữ “{activeChar}”. Hãy kiểm tra kết nối mạng và thử lại.
              </div>
            )}
            {isComplete && (
              <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-[#0F8B6D]/30 bg-[#E6F5F0] px-4 py-2 text-xs font-bold text-[#0B6650]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Hoàn thành chữ “{activeChar}” · Lỗi: {mistakes}
              </div>
            )}
          </div>

          <p
            aria-live="polite"
            className="mt-4 text-center text-xs font-semibold text-[#464D59]"
          >
            {feedback}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#5A616E]">
            {mode === "quiz" && (
              <>
                <span className="rounded-full bg-[#FAF8F4] px-3 py-1 font-bold text-[#181A1F]">
                  Nét đúng: {strokeProgress}
                </span>
                <span className="rounded-full bg-[#FAF8F4] px-3 py-1 font-bold text-[#181A1F]">
                  Số lỗi: {mistakes}
                </span>
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1 font-bold text-[#D93829] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Viết lại
                </button>
              </>
            )}
          </div>
        </section>
      </div>
      )}
    </div>
  );
}
