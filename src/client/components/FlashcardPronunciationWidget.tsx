import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Mic, Play, RotateCcw, Sparkles, Square } from "lucide-react";
import type { PronunciationResult, VocabCard } from "../../shared/types";
import { buildSentenceFromParts } from "../../shared/pronunciationDialogues";
import {
  createVoiceRecorder,
  evaluatePronunciationLocal,
  isSpeechRecognitionAvailable,
  markMicReleased,
  stopSpeaking,
  type VoiceRecorderHandle,
} from "../lib/speechEngine";

interface BrowserSpeechRecognitionAlt {
  transcript: string;
}
interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlt;
}
interface BrowserSpeechRecognitionEvent extends Event {
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}
interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
}
interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognition;
interface WindowWithBrowserSpeech extends Window {
  SpeechRecognition?: BrowserSpeechRecognitionCtor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionCtor;
}

export interface FlashcardPronunciationWidgetProps {
  card: VocabCard;
  onScored?: (card: VocabCard, result: PronunciationResult) => void;
}

export function FlashcardPronunciationWidget({
  card,
  onScored,
}: FlashcardPronunciationWidgetProps) {
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionAvailable = useMemo(() => isSpeechRecognitionAvailable(), []);
  const [isRecording, setIsRecording] = useState(false);

  const recorderRef = useRef<VoiceRecorderHandle | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef<string>("");
  const autoStopTimerRef = useRef<number | null>(null);
  const smartEndTimerRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const sessionIdRef = useRef<number>(0);

  const sentence = useMemo(() => {
    const syllablePinyins = card.pinyin
      .replace(/[,，。？！.?!]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return buildSentenceFromParts({
      id: card.id,
      hsk: card.hsk === 4 ? 3 : card.hsk,
      topic: card.topic,
      hanzi: card.hanzi,
      pinyin: card.pinyin,
      syllablePinyins: syllablePinyins.length > 0 ? syllablePinyins : [card.pinyin],
      vietnamese: card.vietnamese,
      difficulty: "Dễ",
      focusTip: card.mnemonic,
    });
  }, [card]);

  const stopActiveCapture = () => {
    if (autoStopTimerRef.current !== null) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (smartEndTimerRef.current !== null) {
      window.clearTimeout(smartEndTimerRef.current);
      smartEndTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        if (typeof rec.abort === "function") {
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        // Ignore already-stopped recognition
      }
      markMicReleased();
    }
  };

  // Reset widget cleanly whenever card changes or unmounts
  useEffect(() => {
    stopActiveCapture();
    if (recorderRef.current) {
      void recorderRef.current.stop().catch(() => undefined);
      recorderRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    transcriptRef.current = "";
    setIsRecording(false);
    setResult(null);
    setUserAudioUrl(null);
    setMicError(null);

    return () => {
      stopActiveCapture();
      if (recorderRef.current) {
        void recorderRef.current.stop().catch(() => undefined);
        recorderRef.current = null;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, [card.id]);

  const finalizeRecording = async () => {
    sessionIdRef.current += 1;
    stopActiveCapture();
    setIsRecording(false);
    let pitchPoints: number[] = [];
    if (recorderRef.current) {
      const handle = recorderRef.current;
      recorderRef.current = null;
      try {
        const recorded = await handle.stop();
        pitchPoints = recorded.pitchPoints;
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current);
        }
        audioUrlRef.current = recorded.audioUrl;
        setUserAudioUrl(recorded.audioUrl);
      } catch {
        // Fallback to transcript-only scoring
      }
    }
    const evalRes = evaluatePronunciationLocal(
      sentence,
      transcriptRef.current,
      pitchPoints,
      "live-mic"
    );
    setResult(evalRes);
    onScored?.(card, evalRes);
  };

  const handleToggleRecord = async () => {
    if (isRecording) {
      await finalizeRecording();
      return;
    }

    const sessionId = ++sessionIdRef.current;
    stopActiveCapture();
    if (recorderRef.current) {
      const prevHandle = recorderRef.current;
      recorderRef.current = null;
      await prevHandle.stop().catch(() => undefined);
    }
    stopSpeaking();
    setMicError(null);
    setResult(null);
    transcriptRef.current = "";

    try {
      const handle = await createVoiceRecorder();
      if (sessionIdRef.current !== sessionId) {
        if (handle) void handle.stop().catch(() => undefined);
        return;
      }
      if (!handle) {
        setMicError("Micro chưa sẵn sàng. Hãy cho phép dùng micro cho trang này rồi thử lại.");
        return;
      }
      recorderRef.current = handle;
      setIsRecording(true);

      const w = window as WindowWithBrowserSpeech;
      const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
      if (SpeechRec) {
        const startRec = (retriesLeft: number) => {
          if (sessionIdRef.current !== sessionId) return;
          try {
            const rec = new SpeechRec();
            rec.continuous = false;
            rec.interimResults = true;
            rec.lang = "zh-CN";
            rec.onresult = (event) => {
              if (sessionIdRef.current !== sessionId) return;
              let text = "";
              let lastIsFinal = false;
              for (let i = 0; i < event.results.length; i += 1) {
                text += event.results[i]?.[0]?.transcript ?? "";
                if (i === event.results.length - 1) {
                  lastIsFinal = Boolean(event.results[i]?.isFinal);
                }
              }
              if (text.trim()) {
                transcriptRef.current = text.trim();
                const spokenCount = text.replace(/[^\u4e00-\u9fff]/g, "").length;
                const targetCount = card.hanzi.replace(/[^\u4e00-\u9fff]/g, "").length;
                if (targetCount > 0 && (spokenCount >= targetCount || lastIsFinal)) {
                  if (smartEndTimerRef.current !== null) {
                    window.clearTimeout(smartEndTimerRef.current);
                  }
                  smartEndTimerRef.current = window.setTimeout(() => {
                    if (sessionIdRef.current === sessionId) {
                      void finalizeRecording();
                    }
                  }, 500);
                }
              }
            };
            rec.onerror = (ev) => {
              if (sessionIdRef.current !== sessionId) return;
              if (
                retriesLeft > 0 &&
                (ev.error === "aborted" || ev.error === "audio-capture" || ev.error === "no-speech")
              ) {
                window.setTimeout(() => startRec(retriesLeft - 1), 180);
              }
            };
            rec.onend = () => {
              if (sessionIdRef.current !== sessionId) return;
              if (retriesLeft > 0 && !transcriptRef.current) {
                window.setTimeout(() => startRec(retriesLeft - 1), 150);
              }
            };
            rec.start();
            recognitionRef.current = rec;
          } catch {
            if (retriesLeft > 0) {
              window.setTimeout(() => startRec(retriesLeft - 1), 200);
            }
          }
        };
        startRec(1);
      }

      // Auto-stop after 4.5s for single-word / short-phrase flashcards
      autoStopTimerRef.current = window.setTimeout(() => {
        if (sessionIdRef.current === sessionId) {
          void finalizeRecording();
        }
      }, 4500);
    } catch {
      setIsRecording(false);
      setMicError("Không thể mở micro. Hãy cấp quyền micro cho trang này rồi thử lại.");
    }
  };

  const handleDemoScore = () => {
    stopSpeaking();
    setMicError(null);
    const evalRes = evaluatePronunciationLocal(sentence, card.hanzi, [], "sample-demo");
    // Chấm mẫu chỉ để xem giao diện: không ghi điểm hay XP cho người học.
    setResult(evalRes);
  };

  const handleReplay = () => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play().catch(() => undefined);
  };

  const scoreTone =
    !result
      ? null
      : result.overallScore >= 85
        ? {
            box: "border-[#0F8B6D]/30 bg-[#E6F5F0] text-[#0B6650]",
            pill: "bg-[#0F8B6D] text-white",
          }
        : result.overallScore >= 65
          ? {
              box: "border-[#D9821E]/35 bg-[#FDF3E3] text-[#9A5511]",
              pill: "bg-[#D9821E] text-white",
            }
          : {
              box: "border-[#D93829]/35 bg-[#FDECEB] text-[#A12317]",
              pill: "bg-[#D93829] text-white",
            };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className="w-full max-w-md space-y-2"
    >
      {/* Primary Inline Action Row (Zero-flip guaranteed via stopPropagation) */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleToggleRecord();
          }}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] ${
            isRecording
              ? "mic-pulse bg-[#D93829] hover:bg-[#B42619]"
              : "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] hover:opacity-95"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Dừng &amp; Chấm</span>
            </>
          ) : (
            <>
              {result ? (
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{result ? "Đọc lại & Chấm" : "Đọc & Chấm phát âm"}</span>
            </>
          )}
        </button>

        {!isRecording && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDemoScore();
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-2xl border border-black/12 bg-white px-3 py-2 text-xs font-bold text-[#181A1F] transition hover:bg-[#FAF8F4]"
            aria-label={`Xem chấm mẫu cho từ ${card.hanzi} (không tính điểm)`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Chấm mẫu</span>
          </button>
        )}

        {userAudioUrl && !isRecording && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleReplay();
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-2xl border border-[#4F46E5]/30 bg-[#EEF2FF] px-3 py-2 text-xs font-bold text-[#4338CA] transition hover:opacity-90"
            aria-label="Nghe lại giọng bạn vừa đọc"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Giọng bạn</span>
          </button>
        )}
      </div>

      {!recognitionAvailable && (
        <p role="note" className="rounded-xl bg-[#EEF0FF] px-3 py-2 text-xs font-semibold text-[#2E2A9C]">
          Trình duyệt này không nhận dạng được lời nói. Mình chấm đường thanh điệu của bạn và cho nghe lại giọng bạn.
        </p>
      )}

      {micError && (
        <p role="status" className="text-center text-xs font-semibold text-[#A12317]">
          {micError}
        </p>
      )}

      {/* Compact Inline Pronunciation Score + Per-Syllable Traffic-Light Pills */}
      {result && scoreTone && (
        <div
          aria-live="polite"
          className={`rounded-2xl border px-3 py-2.5 text-left ${scoreTone.box}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${scoreTone.pill}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {result.overallScore}%
              </span>
              <span className="text-xs font-bold">
                {result.evaluatedBy === "sample-demo"
                  ? "Chấm mẫu · không tính điểm"
                  : result.pitchOnly
                    ? `Thanh điệu ${result.toneScore}% · chưa kiểm tra được âm`
                    : `Thanh điệu ${result.toneScore}% · Phát âm ${result.articulationScore}%`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {result.syllables.map((syl, idx) => {
                const sylColor =
                  syl.status === "perfect"
                    ? "bg-[#0F8B6D]/15 text-[#0B6650]"
                    : syl.status === "close"
                      ? "bg-[#D9821E]/20 text-[#9A5511]"
                      : "bg-[#D93829]/15 text-[#A12317]";
                return (
                  <span
                    key={`${syl.hanzi}-${idx}`}
                    className={`inline-flex items-baseline gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${sylColor}`}
                  >
                    <span lang="zh-Hans" className="font-hanzi text-sm font-extrabold">
                      {syl.hanzi}
                    </span>
                    <span>{syl.score}%</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FlashcardPronunciationWidget;
