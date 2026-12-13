import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AudioLines,
  CheckCircle2,
  Info,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
} from "lucide-react";
import { PRONUNCIATION_SENTENCES } from "../../shared/curriculum";
import type {
  PronunciationResult,
  PronunciationSentence,
  SyllableScore,
  ToneNumber,
} from "../../shared/types";
import {
  detectPitchAutocorrelation,
  evaluatePronunciationLocal,
  speakChinese,
} from "../lib/speechEngine";

interface PronunciationCoachProps {
  onSessionComplete: (
    sentenceId: string,
    overallScore: number,
    syllables: { tone: ToneNumber; score: number }[]
  ) => void;
}

interface SpeechRecognitionAlt {
  transcript: string;
}

interface SpeechRecognitionRes {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlt;
}

interface SpeechRecognitionEvt extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionRes;
  };
}

interface SpeechRecognitionErrEvt extends Event {
  error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvt) => void) | null;
  onerror: ((event: SpeechRecognitionErrEvt) => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

function buildSvgPolyline(points: number[], width: number, height: number): string {
  if (points.length === 0) return "";
  const padX = 28;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  return points
    .map((val, idx) => {
      const x = padX + (idx / Math.max(1, points.length - 1)) * usableW;
      const clamped = Math.max(1, Math.min(5, val));
      const y = padY + ((5 - clamped) / 4) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function statusStyles(status: SyllableScore["status"]) {
  if (status === "perfect") {
    return {
      card: "border-[#0F8B6D]/40 bg-[#E6F5F0] text-[#0B6650]",
      badge: "bg-[#0F8B6D] text-white",
      label: "Chuẩn",
    };
  }
  if (status === "close") {
    return {
      card: "border-[#D9821E]/45 bg-[#FDF3E3] text-[#8E4F0E]",
      badge: "bg-[#D9821E] text-white",
      label: "Gần đúng",
    };
  }
  return {
    card: "border-[#D93829]/45 bg-[#FDECEB] text-[#A12317]",
    badge: "bg-[#D93829] text-white",
    label: "Cần sửa",
  };
}

export default function PronunciationCoach({
  onSessionComplete,
}: PronunciationCoachProps) {
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(0);
  const [selectedSentence, setSelectedSentence] = useState<PronunciationSentence>(
    PRONUNCIATION_SENTENCES[0]
  );
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [liveBars, setLiveBars] = useState<number[]>(() => Array(24).fill(12));
  const [micError, setMicError] = useState("");
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [serverTip, setServerTip] = useState("");
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [activeSyllableIndex, setActiveSyllableIndex] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const rawHzRef = useRef<number[]>([]);
  const transcriptRef = useRef<string>("");

  const filteredSentences = useMemo(
    () =>
      hskFilter === 0
        ? PRONUNCIATION_SENTENCES
        : PRONUNCIATION_SENTENCES.filter((s) => s.hsk === hskFilter),
    [hskFilter]
  );

  const cleanupRecording = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore already-stopped recorder
      }
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupRecording();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  const fetchServerCoaching = async (
    sentenceId: string,
    transcript: string,
    localScore: number
  ) => {
    try {
      const resp = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentenceId, transcript, localScore }),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { serverFeedback?: string };
      if (data.serverFeedback) {
        setServerTip(data.serverFeedback);
      }
    } catch {
      // Optional edge coaching enrichment
    }
  };

  const applyEvaluation = (evalResult: PronunciationResult) => {
    setResult(evalResult);
    const worstIdx = evalResult.syllables.findIndex((s) => s.status !== "perfect");
    setActiveSyllableIndex(worstIdx >= 0 ? worstIdx : 0);
    onSessionComplete(
      selectedSentence.id,
      evalResult.overallScore,
      evalResult.syllables.map((s) => ({ tone: s.tone, score: s.score }))
    );
    void fetchServerCoaching(
      selectedSentence.id,
      evalResult.transcript,
      evalResult.overallScore
    );
  };

  const stopAndEvaluate = () => {
    cleanupRecording();
    setIsRecording(false);
    const evaluated = evaluatePronunciationLocal(
      selectedSentence,
      transcriptRef.current,
      rawHzRef.current,
      "live-mic"
    );
    applyEvaluation(evaluated);
  };

  const startRecording = async () => {
    setMicError("");
    setServerTip("");
    setResult(null);
    setLiveTranscript("");
    transcriptRef.current = "";
    rawHzRef.current = [];

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Trình duyệt không hỗ trợ ghi âm micro.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(null);
      }
      if (typeof MediaRecorder !== "undefined") {
        audioChunksRef.current = [];
        try {
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };
          recorder.onstop = () => {
            if (audioChunksRef.current.length > 0) {
              const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
              setRecordedAudioUrl(URL.createObjectURL(blob));
            }
          };
          recorder.start();
          mediaRecorderRef.current = recorder;
        } catch {
          // Optional playback capture
        }
      }

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const timeBuf = new Float32Array(analyser.fftSize);
      let frameCount = 0;

      const tick = () => {
        analyser.getFloatTimeDomainData(timeBuf);
        const hz = detectPitchAutocorrelation(timeBuf, audioCtx.sampleRate);
        if (hz !== null) {
          rawHzRef.current.push(hz);
        }
        frameCount++;
        if (frameCount % 3 === 0) {
          let sumSq = 0;
          for (let i = 0; i < timeBuf.length; i += 8) {
            sumSq += timeBuf[i] * timeBuf[i];
          }
          const level = Math.min(100, Math.max(10, Math.round(Math.sqrt(sumSq / (timeBuf.length / 8)) * 420)));
          setLiveBars((prev) => [...prev.slice(1), level]);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      // Start Mandarin Web Speech Recognition if available
      const win = window as WindowWithSpeech;
      const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
      if (SpeechCtor) {
        const rec = new SpeechCtor();
        rec.lang = "zh-CN";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let full = "";
          for (let i = 0; i < event.results.length; i++) {
            full += event.results[i][0]?.transcript ?? "";
          }
          transcriptRef.current = full;
          setLiveTranscript(full);
        };
        rec.onerror = () => {
          // Keep pitch tracking active even if browser speech recognition errors
        };
        rec.start();
        recognitionRef.current = rec;
      }

      setIsRecording(true);
      autoStopRef.current = window.setTimeout(() => {
        stopAndEvaluate();
      }, 7500);
    } catch {
      cleanupRecording();
      setIsRecording(false);
      setMicError(
        "Chưa cấp quyền Micro hoặc trình duyệt chưa hỗ trợ thu âm. Bạn có thể bấm 'Chấm thử giọng mẫu (Demo ELSA)' bên cạnh để trải nghiệm ngay!"
      );
    }
  };

  const handleDemoEvaluate = () => {
    cleanupRecording();
    setIsRecording(false);
    setMicError("");
    setServerTip("");
    const evaluated = evaluatePronunciationLocal(
      selectedSentence,
      selectedSentence.hanzi,
      [],
      "sample-demo"
    );
    applyEvaluation(evaluated);
  };

  const handleSentenceSelect = (sentence: PronunciationSentence) => {
    cleanupRecording();
    setIsRecording(false);
    setSelectedSentence(sentence);
    setResult(null);
    setServerTip("");
    setMicError("");
    setLiveTranscript("");
    setActiveSyllableIndex(0);
  };

  const activeSyllable =
    result && result.syllables[activeSyllableIndex]
      ? result.syllables[activeSyllableIndex]
      : null;

  const targetPoly = result ? buildSvgPolyline(result.targetPitchPoints, 600, 170) : "";
  const userPoly = result ? buildSvgPolyline(result.pitchPoints, 600, 170) : "";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
            <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
            ELSA Speak cho Tiếng Trung
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Phòng Luyện Phát Âm &amp; Đường Thanh Điệu
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Chấm điểm từng âm tiết (Xanh / Vàng / Đỏ), so khớp đường cao độ giọng nói thực tế và chỉ mẹo đặt lưỡi riêng cho người Việt.
          </p>
        </div>

        {/* HSK Filter */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Lọc câu theo cấp độ HSK">
          {([0, 1, 2, 3] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              aria-pressed={hskFilter === lvl}
              onClick={() => setHskFilter(lvl)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                hskFilter === lvl
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              {lvl === 0 ? "Tất cả" : `HSK ${lvl}`}
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout: Sentence List + Practice Studio */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Sentence Selector */}
        <aside className="space-y-2.5 lg:col-span-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
            Chọn mẫu câu luyện nói ({filteredSentences.length})
          </h2>
          <ul className="space-y-2">
            {filteredSentences.map((sentence) => {
              const isSelected = sentence.id === selectedSentence.id;
              return (
                <li key={sentence.id}>
                  <button
                    type="button"
                    onClick={() => handleSentenceSelect(sentence)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/20"
                        : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="rounded-md bg-[#F3EEE5] px-2 py-0.5 text-[#1E3A5F]">
                        HSK {sentence.hsk} · {sentence.topic}
                      </span>
                      <span className="text-[#5A616E]">{sentence.difficulty}</span>
                    </div>
                    <p
                      lang="zh-Hans"
                      className="mt-1.5 font-hanzi text-lg font-bold text-[#181A1F]"
                    >
                      {sentence.hanzi}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5A616E]">{sentence.vietnamese}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Right: Practice Studio */}
        <section className="space-y-5 lg:col-span-8">
          <div className="studio-card rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#1E3A5F]/10 px-3 py-1 text-xs font-bold text-[#1E3A5F]">
                  HSK {selectedSentence.hsk} · {selectedSentence.topic}
                </span>
                <span className="rounded-full bg-[#F3EEE5] px-3 py-1 text-xs font-semibold text-[#5A616E]">
                  {selectedSentence.difficulty}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void speakChinese(selectedSentence.hanzi, 1.0)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-bold text-[#181A1F] transition hover:bg-[#F3EEE5]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                  Nghe mẫu 1.0x
                </button>
                <button
                  type="button"
                  onClick={() => void speakChinese(selectedSentence.hanzi, 0.7)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-bold text-[#181A1F] transition hover:bg-[#F3EEE5]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                  Nghe chậm 0.7x
                </button>
              </div>
            </div>

            {/* Focus Tip */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#1E3A5F]/15 bg-[#F4F7FA] px-4 py-3 text-xs text-[#1E3A5F]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong className="font-bold">Trọng tâm ELSA:</strong> {selectedSentence.focusTip}
              </p>
            </div>

            {/* Sentence Display */}
            <div className="my-7 text-center">
              <p
                lang="zh-Hans"
                className="font-hanzi text-3xl font-bold tracking-wide text-[#181A1F] sm:text-5xl"
              >
                {selectedSentence.hanzi}
              </p>
              <p className="mt-3 font-mono-code text-base font-medium text-[#1E3A5F] sm:text-lg">
                {selectedSentence.pinyin}
              </p>
              <p className="mt-1 text-sm text-[#5A616E]">{selectedSentence.vietnamese}</p>
            </div>

            {/* Live Waveform while recording */}
            {isRecording && (
              <div className="mb-6 rounded-2xl border border-[#D93829]/25 bg-[#FDECEB]/60 p-4">
                <div className="flex items-end justify-center gap-1 h-16" aria-hidden="true">
                  {liveBars.map((val, idx) => (
                    <span
                      key={idx}
                      className="w-2 rounded-full bg-[#D93829] transition-all duration-75"
                      style={{ height: `${val}%` }}
                    />
                  ))}
                </div>
                <p className="mt-2 text-center text-xs font-semibold text-[#B42619]">
                  Đang lắng nghe giọng tiếng Trung...{" "}
                  {liveTranscript && (
                    <span lang="zh-Hans" className="font-hanzi text-sm text-[#181A1F]">
                      “{liveTranscript}”
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!isRecording ? (
                <>
                  <button
                    type="button"
                    onClick={() => void startRecording()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D93829] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#D93829]/25 transition hover:bg-[#B42619] active:scale-[0.98]"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    Nhấn để nói &amp; chấm điểm
                  </button>
                  <button
                    type="button"
                    onClick={handleDemoEvaluate}
                    className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-[#181A1F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2B2F38]"
                  >
                    <Sparkles className="h-4 w-4 text-[#F4B942]" aria-hidden="true" />
                    Chấm thử giọng mẫu (Demo ELSA)
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={stopAndEvaluate}
                  className="inline-flex items-center gap-2 rounded-full bg-[#181A1F] px-7 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#2B2F38]"
                >
                  <MicOff className="h-4 w-4 text-[#D93829]" aria-hidden="true" />
                  Dừng &amp; Chấm điểm ngay
                </button>
              )}
            </div>

            {micError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-2xl border border-[#D9821E]/35 bg-[#FDF3E3] px-4 py-3 text-xs font-medium text-[#8E4F0E]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{micError}</p>
              </div>
            )}
          </div>

          {/* ELSA Evaluation Breakdown */}
          {result && (
            <div className="studio-card space-y-6 rounded-3xl p-6 sm:p-8" aria-live="polite">
              {/* Top Score + 4 ELSA Sub-Metrics */}
              <div className="grid items-center gap-6 sm:grid-cols-12">
                <div className="flex flex-col items-center justify-center rounded-2xl bg-[#FAF8F4] p-5 text-center sm:col-span-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
                    Điểm ELSA tổng
                  </span>
                  <span
                    className={`mt-1 text-5xl font-extrabold tracking-tight ${
                      result.overallScore >= 85
                        ? "text-[#0F8B6D]"
                        : result.overallScore >= 60
                          ? "text-[#D9821E]"
                          : "text-[#D93829]"
                    }`}
                  >
                    {result.overallScore}%
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5A616E]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
                    {result.evaluatedBy === "sample-demo" ? "Chế độ Demo mẫu" : "Thu từ Micro"}
                  </span>
                  {recordedAudioUrl && (
                    <div className="mt-3 w-full">
                      <p className="mb-1 text-[11px] font-bold text-[#1E3A5F]">
                        Nghe lại giọng của bạn:
                      </p>
                      <audio
                        controls
                        src={recordedAudioUrl}
                        aria-label="Bản ghi âm giọng đọc của bạn"
                        className="h-8 w-full"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:col-span-8">
                  {[
                    { label: "Thanh điệu (Tones)", value: result.toneScore },
                    { label: "Phát âm (Articulation)", value: result.articulationScore },
                    { label: "Độ trôi chảy (Fluency)", value: result.fluencyScore },
                    { label: "Ngữ điệu (Intonation)", value: result.intonationScore },
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-2xl border border-black/8 bg-[#FAF8F4]/70 p-3.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#464D59]">{metric.label}</span>
                        <span className="text-[#181A1F]">{metric.value}%</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/8">
                        <div
                          className={`h-full rounded-full ${
                            metric.value >= 85
                              ? "bg-[#0F8B6D]"
                              : metric.value >= 60
                                ? "bg-[#D9821E]"
                                : "bg-[#D93829]"
                          }`}
                          style={{ width: `${metric.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Word-by-word Clickable ELSA Syllables */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#181A1F]">
                    Phân tích từng âm tiết (bấm vào từng chữ để xem mẹo sửa)
                  </h2>
                  <div className="flex items-center gap-3 text-[11px] font-bold">
                    <span className="text-[#0F8B6D]">● Chuẩn (≥85%)</span>
                    <span className="text-[#D9821E]">● Gần đúng (60–84%)</span>
                    <span className="text-[#D93829]">● Cần sửa (&lt;60%)</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {result.syllables.map((syl, idx) => {
                    const st = statusStyles(syl.status);
                    const isActive = idx === activeSyllableIndex;
                    return (
                      <button
                        key={`${syl.hanzi}-${idx}`}
                        type="button"
                        onClick={() => setActiveSyllableIndex(idx)}
                        aria-pressed={isActive}
                        className={`flex min-w-[74px] flex-col items-center rounded-2xl border-2 px-3 py-2.5 transition ${st.card} ${
                          isActive ? "scale-105 ring-2 ring-[#181A1F] ring-offset-2" : "hover:opacity-90"
                        }`}
                      >
                        <span lang="zh-Hans" className="font-hanzi text-2xl font-bold leading-none">
                          {syl.hanzi}
                        </span>
                        <span className="mt-1 font-mono-code text-xs font-semibold">
                          {syl.pinyin}
                        </span>
                        <span className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
                          {syl.score}% · {st.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Syllable ELSA Articulation Inspector */}
                {activeSyllable && (
                  <div className="mt-4 rounded-2xl border border-black/10 bg-[#FAF8F4] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          lang="zh-Hans"
                          className="flex h-12 w-12 items-center justify-center rounded-xl bg-white font-hanzi text-2xl font-bold text-[#181A1F] shadow-sm"
                        >
                          {activeSyllable.hanzi}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-base font-bold text-[#181A1F]">
                              {activeSyllable.pinyin}
                            </span>
                            <span className="rounded-md bg-white px-2 py-0.5 font-mono-code text-xs text-[#5A616E]">
                              IPA {activeSyllable.ipa}
                            </span>
                            <span className="rounded-md bg-[#1E3A5F]/10 px-2 py-0.5 text-xs font-bold text-[#1E3A5F]">
                              Thanh {activeSyllable.tone === 5 ? "nhẹ" : activeSyllable.tone}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#464D59]">
                            {activeSyllable.feedback}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void speakChinese(activeSyllable.hanzi, 0.72)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#181A1F] shadow-sm ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe riêng âm này
                      </button>
                    </div>
                    <p className="mt-3 rounded-xl bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#181A1F]">
                      <strong className="font-bold text-[#0F8B6D]">Mẹo khẩu hình cho người Việt: </strong>
                      {activeSyllable.vnTip}
                    </p>
                  </div>
                )}
              </div>

              {/* SVG Pitch Contour Overlay (Target vs. User Voice) */}
              <figure className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#181A1F]">
                    Biểu đồ đường thanh điệu (Thang Chao 1–5)
                  </span>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-[#0F8B6D]">
                      <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-[#0F8B6D]" />
                      Chuẩn bản xứ
                    </span>
                    <span className="flex items-center gap-1.5 text-[#D93829]">
                      <span className="inline-block h-0.5 w-5 bg-[#D93829]" />
                      Giọng của bạn
                    </span>
                  </div>
                </div>
                <svg
                  role="img"
                  aria-label="Biểu đồ so sánh đường thanh điệu chuẩn tiếng Trung với cao độ giọng nói của bạn"
                  viewBox="0 0 600 170"
                  className="h-44 w-full overflow-visible"
                >
                  {[5, 4, 3, 2, 1].map((level) => {
                    const y = 18 + ((5 - level) / 4) * (170 - 36);
                    return (
                      <g key={level}>
                        <line
                          x1={24}
                          y1={y}
                          x2={580}
                          y2={y}
                          stroke="rgba(24,26,31,0.08)"
                          strokeWidth={1}
                        />
                        <text
                          x={8}
                          y={y + 4}
                          fontSize="10"
                          fill="#5A616E"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {level}
                        </text>
                      </g>
                    );
                  })}
                  <polyline
                    fill="none"
                    stroke="#0F8B6D"
                    strokeWidth={3}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={targetPoly}
                  />
                  <polyline
                    fill="none"
                    stroke="#D93829"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={userPoly}
                  />
                </svg>
                <figcaption className="mt-2 text-xs text-[#5A616E]">
                  Đường nét đứt màu xanh là thanh điệu chuẩn (đã áp dụng biến điệu thanh 3), đường liền màu đỏ là cao độ giọng của bạn.
                </figcaption>
              </figure>

              {/* Coach Advice + Retry */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#181A1F] p-4 text-sm text-white">
                <div className="space-y-1">
                  <p className="font-semibold">{result.coachAdvice}</p>
                  {serverTip && (
                    <p className="text-xs text-white/75">Cloudflare Coach: {serverTip}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Luyện lại
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
