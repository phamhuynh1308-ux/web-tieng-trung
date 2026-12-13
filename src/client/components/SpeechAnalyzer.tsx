import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  Wand2,
} from "lucide-react";
import { FREE_SPEECH_PROMPTS } from "../../shared/soundSets";
import type { FreeSpeechAnalysisResult, FreeSpeechPrompt } from "../../shared/types";
import {
  analyzeFreeSpeech,
  createVoiceRecorder,
  speakChinese,
  type VoiceRecorderHandle,
} from "../lib/speechEngine";
import ScoreRing from "./ScoreRing";

interface SpeechAnalyzerProps {
  onAnalysisComplete?: (result: FreeSpeechAnalysisResult, promptTitle: string) => void;
}

interface SpeechRecResultEvt {
  results: {
    length: number;
    [index: number]: { isFinal?: boolean; [index: number]: { transcript: string } };
  };
}
interface SpeechRecInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecResultEvt) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecCtor = new () => SpeechRecInstance;

const CUSTOM_FALLBACK_PROMPT: FreeSpeechPrompt = {
  id: "fs-custom",
  hsk: 2,
  category: "Tự do",
  title: "Chủ đề nói tự do của riêng bạn",
  promptVi: "Tự chọn bất kỳ chủ đề nào bạn thích và nói liên tục 15–45 giây bằng tiếng Trung.",
  targetSeconds: 30,
  starterHints: [
    { hanzi: "今天我想聊聊…", pinyin: "Jīntiān wǒ xiǎng liáoliao…", vi: "Hôm nay tôi muốn trò chuyện về…" },
    { hanzi: "我觉得最有意思的是…", pinyin: "Wǒ juéde zuì yǒu yìsi de shì…", vi: "Tôi thấy điều thú vị nhất là…" },
    { hanzi: "总的来说，我非常喜欢…", pinyin: "Zǒng de lái shuō, wǒ fēicháng xǐhuan…", vi: "Nói chung là, tôi rất thích…" },
  ],
  sampleAnswer: {
    hanzi: "今天我想聊聊我学中文的经历。刚开始我觉得声调有点儿难，但是每天坚持跟读以后，现在已经越来越自信了！",
    pinyin: "Jīntiān wǒ xiǎng liáoliao wǒ xué Zhōngwén de jīnglì. Gāng kāishǐ wǒ juéde shēngdiào yǒudiǎnr nán, dànshì měitiān jiānchí gēndú yǐhòu, xiànzài yǐjīng yuè lái yuè zìxìn le!",
    vi: "Hôm nay tôi muốn chia sẻ hành trình học tiếng Trung của mình. Lúc đầu tôi thấy thanh điệu hơi khó, nhưng nhờ kiên trì đọc theo mỗi ngày nên giờ càng lúc càng tự tin!",
  },
};

export default function SpeechAnalyzer({ onAnalysisComplete }: SpeechAnalyzerProps) {
  const [selectedPromptId, setSelectedPromptId] = useState<string>(FREE_SPEECH_PROMPTS[0].id);
  const [customTopicText, setCustomTopicText] = useState<string>("");
  const [isRecording, setIsRecording] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<FreeSpeechAnalysisResult | null>(null);
  const [showHints, setShowHints] = useState(true);
  const [showSample, setShowSample] = useState(false);
  const [micWarning, setMicWarning] = useState<string | null>(null);

  const recorderRef = useRef<VoiceRecorderHandle | null>(null);
  const recognitionRef = useRef<SpeechRecInstance | null>(null);
  const transcriptRef = useRef<string>("");
  const timerRef = useRef<number | null>(null);

  const activePrompt: FreeSpeechPrompt =
    selectedPromptId === "fs-custom"
      ? {
          ...CUSTOM_FALLBACK_PROMPT,
          title: customTopicText.trim() || CUSTOM_FALLBACK_PROMPT.title,
        }
      : FREE_SPEECH_PROMPTS.find((p) => p.id === selectedPromptId) ?? FREE_SPEECH_PROMPTS[0];

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (recorderRef.current) {
        void recorderRef.current.stop();
      }
      if (userAudioUrl) URL.revokeObjectURL(userAudioUrl);
    };
  }, [userAudioUrl]);

  const clearAudioUrl = () => {
    if (userAudioUrl) {
      URL.revokeObjectURL(userAudioUrl);
      setUserAudioUrl(null);
    }
  };

  const handleSelectPrompt = (id: string) => {
    if (isRecording) return;
    setSelectedPromptId(id);
    setAnalysisResult(null);
    setLiveTranscript("");
    transcriptRef.current = "";
    setTimerSeconds(0);
    setMicWarning(null);
    clearAudioUrl();
  };

  const startRecording = async () => {
    if (isRecording) return;
    setMicWarning(null);
    setAnalysisResult(null);
    setLiveTranscript("");
    transcriptRef.current = "";
    setTimerSeconds(0);
    clearAudioUrl();

    const recorder = await createVoiceRecorder();
    if (!recorder) {
      setMicWarning(
        "Trình duyệt chưa cấp quyền Micro. Bạn hãy bấm 'Chấm thử bài nói mẫu' để xem đầy đủ báo cáo 5 chỉ số ngay!"
      );
      return;
    }

    recorderRef.current = recorder;
    setIsRecording(true);
    timerRef.current = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const RecCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (RecCtor) {
      try {
        const rec = new RecCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "zh-CN";
        rec.onresult = (ev) => {
          let full = "";
          for (let i = 0; i < ev.results.length; i++) {
            full += ev.results[i][0]?.transcript ?? "";
          }
          transcriptRef.current = full;
          setLiveTranscript(full);
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // Continue with MediaRecorder + pitch sampling even without SpeechRecognition
      }
    }
  };

  const stopRecordingAndAnalyze = async () => {
    if (!isRecording) return;
    setIsRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (!recorder) return;

    const { audioUrl, durationSec, pitchPoints } = await recorder.stop();
    if (audioUrl) setUserAudioUrl(audioUrl);
    setTimerSeconds(durationSec);

    const result = analyzeFreeSpeech({
      transcript: transcriptRef.current.trim(),
      pitchPoints,
      durationSec,
      prompt: activePrompt,
      isDemo: false,
    });
    setAnalysisResult(result);
    onAnalysisComplete?.(result, activePrompt.title);
  };

  const handleRunDemo = () => {
    if (isRecording) return;
    setMicWarning(null);
    clearAudioUrl();
    const result = analyzeFreeSpeech({
      transcript: activePrompt.sampleAnswer.hanzi,
      pitchPoints: [],
      durationSec: 20,
      prompt: activePrompt,
      isDemo: true,
    });
    setLiveTranscript(activePrompt.sampleAnswer.hanzi);
    setTimerSeconds(20);
    setAnalysisResult(result);
    onAnalysisComplete?.(result, activePrompt.title);
  };

  const handleReset = () => {
    if (isRecording) {
      void stopRecordingAndAnalyze();
      return;
    }
    setAnalysisResult(null);
    setLiveTranscript("");
    transcriptRef.current = "";
    setTimerSeconds(0);
    setMicWarning(null);
    clearAudioUrl();
  };

  const formatTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  const playUserAudio = () => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play().catch(() => {});
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Prompt Picker */}
      <aside className="min-w-0 space-y-2.5 lg:col-span-4">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#556070]">
          Chọn đề nói tự do ({FREE_SPEECH_PROMPTS.length} chủ đề + Tự do)
        </h2>
        <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1 lg:max-h-[720px]">
          {FREE_SPEECH_PROMPTS.map((p) => {
            const isSelected = p.id === selectedPromptId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPrompt(p.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-[#4F46E5] bg-white shadow-sm ring-2 ring-[#4F46E5]/15"
                    : "border-black/8 bg-white/80 hover:border-black/20 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[#3730A3]">
                    HSK {p.hsk} · {p.category}
                  </span>
                  <span className="text-[#556070]">{p.targetSeconds}s</span>
                </div>
                <p className="mt-1.5 text-sm font-extrabold text-[#0F172A]">{p.title}</p>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => handleSelectPrompt("fs-custom")}
            className={`w-full rounded-2xl border border-dashed p-3.5 text-left transition ${
              selectedPromptId === "fs-custom"
                ? "border-[#0D9488] bg-[#E6F7F5]/60 ring-2 ring-[#0D9488]/20"
                : "border-black/15 bg-white hover:border-[#0D9488]"
            }`}
          >
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F8B6D]">
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              Chủ đề nói tự do của bạn
            </span>
            <p className="mt-0.5 text-[11px] text-[#556070]">
              Nói bất kỳ chủ đề nào để đo 5 chỉ số &amp; kiểm tra từ vựng HSK
            </p>
          </button>
        </div>
      </aside>

      {/* Right: Prompt Stage + Recorder + 5-Axis Report */}
      <section className="min-w-0 space-y-5 lg:col-span-8">
        <div className="studio-card space-y-5 rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/8 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-extrabold text-[#3730A3]">
                <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
                Phân Tích Bài Nói Tự Do · 5 Chỉ Số
              </span>
              <h2 className="mt-2 text-lg font-extrabold text-[#0F172A] sm:text-xl">
                {activePrompt.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#556070]">
                {activePrompt.promptVi}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setShowHints((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-black/10 bg-[#F4F7FC] px-3 py-1.5 text-xs font-bold text-[#1E3A5F]"
              >
                {showHints ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                Gợi ý khung
              </button>
              <button
                type="button"
                onClick={() => setShowSample((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-black/10 bg-[#F4F7FC] px-3 py-1.5 text-xs font-bold text-[#0F8B6D]"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                {showSample ? "Ẩn bài mẫu" : "Xem bài mẫu"}
              </button>
            </div>
          </div>

          {selectedPromptId === "fs-custom" && (
            <input
              type="text"
              value={customTopicText}
              onChange={(e) => setCustomTopicText(e.target.value)}
              placeholder="Nhập tên chủ đề bạn muốn luyện nói (VD: Kể về gia đình / Giới thiệu sản phẩm)..."
              className="w-full rounded-2xl border border-black/12 bg-[#F4F7FC] px-4 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
          )}

          {/* Starter Hints */}
          {showHints && (
            <div className="space-y-2 rounded-2xl border border-black/8 bg-[#F4F7FC] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#556070]">
                Gợi ý mở ý nhanh (bấm loa nghe giọng Neural)
              </p>
              <div className="space-y-2">
                {activePrompt.starterHints.map((hint, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-black/6"
                  >
                    <div>
                      <p lang="zh-Hans" className="font-hanzi text-sm font-bold text-[#0F172A]">
                        {hint.hanzi}
                      </p>
                      <p className="font-mono-code text-[11px] text-[#1E3A5F]">{hint.pinyin}</p>
                      <p className="text-[11px] text-[#556070]">{hint.vi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void speakChinese(hint.hanzi, 0.92)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white"
                      aria-label={`Nghe câu gợi ý ${idx + 1}`}
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional Sample Answer */}
          {showSample && (
            <div className="space-y-2 rounded-2xl border border-[#0D9488]/25 bg-[#E6F7F5]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0B6650]">
                  Bài nói mẫu chuẩn bản xứ (HSK {activePrompt.hsk})
                </span>
                <button
                  type="button"
                  onClick={() => void speakChinese(activePrompt.sampleAnswer.hanzi, 0.92)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#0D9488] px-3.5 py-1.5 text-xs font-bold text-white"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Nghe cả đoạn
                </button>
              </div>
              <p lang="zh-Hans" className="font-hanzi text-base font-bold leading-relaxed text-[#0F172A]">
                {activePrompt.sampleAnswer.hanzi}
              </p>
              <p className="font-mono-code text-xs text-[#1E3A5F]">
                {activePrompt.sampleAnswer.pinyin}
              </p>
              <p className="text-xs text-[#464D59]">{activePrompt.sampleAnswer.vi}</p>
            </div>
          )}

          {/* Recorder Centerpiece */}
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-black/8 bg-[#F4F7FC] p-6 text-center">
            <div className="flex items-center gap-3 font-mono-code text-sm font-extrabold text-[#0F172A]">
              <span className={isRecording ? "text-[#E11D48]" : ""}>
                {formatTime(timerSeconds)}
              </span>
              <span className="text-[#556070]">/ {formatTime(activePrompt.targetSeconds)}</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-[#4F46E5]/25 transition hover:opacity-95"
                >
                  <Mic className="h-5 w-5" aria-hidden="true" />
                  Bắt đầu thu bài nói
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void stopRecordingAndAnalyze()}
                  className="mic-pulse inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#E11D48] px-7 py-3 text-sm font-extrabold text-white shadow-lg"
                >
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                  Dừng &amp; Phân tích 5 chỉ số
                </button>
              )}

              <button
                type="button"
                disabled={isRecording}
                onClick={handleRunDemo}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:border-[#4F46E5] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                Chấm thử bài nói mẫu
              </button>
            </div>

            {micWarning && (
              <p className="max-w-md rounded-xl bg-[#FDF3E3] px-3.5 py-2 text-xs font-semibold text-[#9A5511]">
                {micWarning}
              </p>
            )}

            {liveTranscript && (
              <div className="w-full rounded-2xl border border-black/8 bg-white p-3.5 text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#556070]">
                  Nội dung nhận diện trực tiếp
                </p>
                <p lang="zh-Hans" className="mt-1 font-hanzi text-base font-bold text-[#0F172A]">
                  {liveTranscript}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 5-Axis Speech Analyzer Report */}
        {analysisResult && (
          <div className="studio-card space-y-6 rounded-3xl p-5 sm:p-7">
            <div className="flex flex-col items-center gap-6 border-b border-black/8 pb-6 sm:flex-row">
              <div className="flex flex-col items-center text-center">
                <ScoreRing
                  score={analysisResult.overallScore}
                  size={126}
                  strokeWidth={11}
                  label="TỔNG ĐIỂM"
                />
                <span className="mt-3 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-extrabold text-[#3730A3]">
                  {analysisResult.cefrBand}
                </span>
                <p className="mt-1 text-xs font-semibold text-[#556070]">
                  {analysisResult.syllablesPerSec} âm tiết/giây · {analysisResult.paceLabel}
                </p>
              </div>

              {/* 5-Axis Progress Bars */}
              <div className="w-full flex-1 space-y-3">
                {[
                  { key: "tone" as const, label: "Thanh điệu (Chao 1–5)", bar: "bg-[#4F46E5]" },
                  { key: "pronunciation" as const, label: "Phụ âm & Vận mẫu", bar: "bg-[#06B6D4]" },
                  { key: "fluency" as const, label: "Độ trôi chảy", bar: "bg-[#10B981]" },
                  { key: "intonation" as const, label: "Ngữ điệu & Biến điệu", bar: "bg-[#8B5CF6]" },
                  { key: "pace" as const, label: "Tốc độ nói bản xứ", bar: "bg-[#F59E0B]" },
                ].map((axis) => {
                  const val = analysisResult.metrics[axis.key];
                  return (
                    <div key={axis.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#0F172A]">{axis.label}</span>
                        <span className="font-mono-code text-[#1E3A5F]">{val}%</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-black/8">
                        <div
                          className={`h-full rounded-full ${axis.bar} transition-all duration-700`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Playback Compare Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
              {userAudioUrl && (
                <button
                  type="button"
                  onClick={playUserAudio}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#4F46E5] px-5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Nghe lại giọng BẠN thu
                </button>
              )}
              <button
                type="button"
                onClick={() => void speakChinese(activePrompt.sampleAnswer.hanzi, 0.92)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#0D9488]/30 bg-[#E6F7F5] px-5 py-2 text-xs font-bold text-[#0B6650]"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Nghe bài mẫu bản xứ
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#464D59]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Nói lại
              </button>
            </div>

            {/* Coach Summary */}
            <div className="rounded-2xl border border-[#4F46E5]/20 bg-[#EEF2FF]/60 p-4 text-xs leading-relaxed text-[#0F172A]">
              <p className="font-extrabold text-[#3730A3]">Nhận xét tổng thể từ Trợ lý Phát âm:</p>
              <p className="mt-1">{analysisResult.coachSummary}</p>
            </div>

            {/* Vocab Used + Native Upgrade Suggestions */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-black/8 bg-[#F4F7FC] p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#556070]">
                  Từ vựng HSK đã dùng ({analysisResult.detectedVocab.length})
                </h3>
                {analysisResult.detectedVocab.length === 0 ? (
                  <p className="mt-2 text-xs text-[#556070]">
                    Hãy thử chèn thêm các từ vựng gợi ý bên trên để tăng điểm từ vựng HSK.
                  </p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {analysisResult.detectedVocab.map((w) => (
                      <button
                        key={w.hanzi}
                        type="button"
                        onClick={() => void speakChinese(w.hanzi, 0.9)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs ring-1 ring-black/8 hover:ring-[#4F46E5]"
                      >
                        <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-extrabold text-[#3730A3]">
                          HSK {w.hsk}
                        </span>
                        <span lang="zh-Hans" className="font-hanzi font-bold text-[#0F172A]">
                          {w.hanzi}
                        </span>
                        <span className="text-[11px] text-[#556070]">{w.vi}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-black/8 bg-[#F4F7FC] p-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B6650]">
                  Nâng cấp diễn đạt chuẩn bản xứ
                </h3>
                <div className="mt-2.5 space-y-2.5">
                  {analysisResult.nativeUpgrades.map((u, idx) => (
                    <div key={idx} className="rounded-xl bg-white p-3 ring-1 ring-black/6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#556070] line-through">
                          {u.original}
                        </span>
                        <button
                          type="button"
                          onClick={() => void speakChinese(u.upgraded.split("/")[0].trim(), 0.92)}
                          className="rounded-full bg-[#E6F7F5] p-1.5 text-[#0D9488]"
                          aria-label="Nghe câu nâng cấp"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p lang="zh-Hans" className="mt-1 flex items-center gap-1.5 font-hanzi text-sm font-extrabold text-[#0B6650]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {u.upgraded}
                      </p>
                      <p className="font-mono-code text-[11px] text-[#1E3A5F]">{u.pinyin}</p>
                      <p className="mt-0.5 text-[11px] text-[#556070]">{u.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
