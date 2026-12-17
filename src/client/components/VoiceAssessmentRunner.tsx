import { useEffect, useRef, useState } from "react";
import { Award, CheckCircle2, Mic, Sparkles, Square, Volume2 } from "lucide-react";
import { DIAGNOSTIC_SPEECH_SENTENCES } from "../../shared/soundSets";
import { buildSentenceFromParts } from "../../shared/pronunciationDialogues";
import type { PronunciationResult } from "../../shared/types";
import {
  createVoiceRecorder,
  evaluatePronunciationLocal,
  speakChinese,
  type VoiceRecorderHandle,
} from "../lib/speechEngine";
import ScoreRing from "./ScoreRing";

export interface VoiceAssessmentSummary {
  overallScore: number;
  tone: number;
  pronunciation: number;
  fluency: number;
  intonation: number;
  weakestSkillId: string;
  weakestSkillName: string;
  /** true khi có câu dùng chấm mẫu: kết quả này không được lưu vào hồ sơ. */
  isSample?: boolean;
}

interface VoiceAssessmentRunnerProps {
  onComplete: (summary: VoiceAssessmentSummary) => void;
}

interface SpeechRecEvt {
  results: { length: number; [i: number]: { [j: number]: { transcript: string } } };
}
interface SpeechRecInst {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecEvt) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}
type SpeechRecCtor = new () => SpeechRecInst;

export default function VoiceAssessmentRunner({ onComplete }: VoiceAssessmentRunnerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [resultsByIdx, setResultsByIdx] = useState<Record<number, PronunciationResult>>({});
  const [showSummary, setShowSummary] = useState(false);

  const recorderRef = useRef<VoiceRecorderHandle | null>(null);
  const recognitionRef = useRef<SpeechRecInst | null>(null);
  const transcriptRef = useRef<string>("");

  useEffect(() => {
    return () => {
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
    };
  }, []);

  const sentenceData = DIAGNOSTIC_SPEECH_SENTENCES[currentIdx];
  const targetSentence = buildSentenceFromParts({
    id: sentenceData.id,
    hsk: 1,
    topic: sentenceData.skillName,
    hanzi: sentenceData.hanzi,
    pinyin: sentenceData.pinyin,
    syllablePinyins: sentenceData.pinyin
      .replace(/[,，。？！.?!]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean),
    vietnamese: sentenceData.vietnamese,
    difficulty: "Trung bình",
    focusTip: sentenceData.focusTip,
  });

  const currentResult = resultsByIdx[currentIdx] ?? null;

  const handleStartRecord = async () => {
    if (isRecording) return;
    setMicNote(null);
    transcriptRef.current = "";
    const recorder = await createVoiceRecorder();
    if (!recorder) {
      setMicNote(
        "Chưa có quyền Micro — bấm 'Chấm mẫu' để xem thử giao diện (kết quả mẫu sẽ không được lưu vào hồ sơ)."
      );
      return;
    }
    recorderRef.current = recorder;
    setIsRecording(true);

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
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // continue with recorder
      }
    }
  };

  const handleStopRecord = async () => {
    if (!isRecording) return;
    setIsRecording(false);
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

    const { pitchPoints } = await recorder.stop();
    const res = evaluatePronunciationLocal(
      targetSentence,
      transcriptRef.current.trim(),
      pitchPoints,
      "live-mic"
    );
    setResultsByIdx((prev) => ({ ...prev, [currentIdx]: res }));
  };

  const handleDemoCheck = () => {
    if (isRecording) return;
    setMicNote(null);
    const res = evaluatePronunciationLocal(
      targetSentence,
      targetSentence.hanzi,
      [],
      "sample-demo"
    );
    setResultsByIdx((prev) => ({ ...prev, [currentIdx]: res }));
  };

  const handleNext = () => {
    if (currentIdx + 1 < DIAGNOSTIC_SPEECH_SENTENCES.length) {
      setCurrentIdx((i) => i + 1);
      setMicNote(null);
    } else {
      setShowSummary(true);
    }
  };

  if (showSummary) {
    const scoredItems = DIAGNOSTIC_SPEECH_SENTENCES.map((item, i) => ({
      item,
      res: resultsByIdx[i],
    })).filter((x): x is { item: typeof DIAGNOSTIC_SPEECH_SENTENCES[number]; res: PronunciationResult } =>
      Boolean(x.res)
    );

    const n = Math.max(1, scoredItems.length);
    const overallScore = Math.round(
      scoredItems.reduce((s, x) => s + x.res.overallScore, 0) / n
    );
    const tone = Math.round(scoredItems.reduce((s, x) => s + x.res.toneScore, 0) / n);
    const pronunciation = Math.round(
      scoredItems.reduce((s, x) => s + x.res.articulationScore, 0) / n
    );
    const fluency = Math.round(scoredItems.reduce((s, x) => s + x.res.fluencyScore, 0) / n);
    const intonation = Math.round(
      scoredItems.reduce((s, x) => s + x.res.intonationScore, 0) / n
    );

    const weakest = scoredItems.reduce(
      (min, cur) => (cur.res.overallScore < min.res.overallScore ? cur : min),
      scoredItems[0]
    );

    return (
      <div className="mt-5 space-y-5 text-center">
        <div className="flex flex-col items-center">
          <ScoreRing score={overallScore} size={124} strokeWidth={11} label="PHÁT ÂM" />
          <h3 className="mt-3 text-lg font-extrabold text-[#0F172A]">
            Báo Cáo Chẩn Đoán 5 Nhóm Âm Tiếng Trung
          </h3>
          <p className="mt-1 text-xs text-[#556070]">
            Nhóm cần ưu tiên luyện nhất:{" "}
            <strong className="text-[#E11D48]">{weakest.item.skillName}</strong> (
            {weakest.res.overallScore}%)
          </p>
        </div>

        <div className="space-y-2 text-left">
          {scoredItems.map(({ item, res }) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-black/8 bg-white px-4 py-2.5 text-xs"
            >
              <div>
                <p className="font-extrabold text-[#0F172A]">{item.skillName}</p>
                <p lang="zh-Hans" className="font-hanzi text-[#556070]">
                  {item.hanzi}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 font-extrabold ${
                  res.overallScore >= 85
                    ? "bg-[#E6F7F5] text-[#0B6650]"
                    : res.overallScore >= 65
                      ? "bg-[#FDF3E3] text-[#9A5511]"
                      : "bg-[#FDECEB] text-[#A12317]"
                }`}
              >
                {res.overallScore}%
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onComplete({
              overallScore,
              tone,
              pronunciation,
              fluency,
              intonation,
              weakestSkillId: weakest.item.skillId,
              weakestSkillName: weakest.item.skillName,
              isSample: scoredItems.some((x) => x.res.evaluatedBy === "sample-demo"),
            })
          }
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-6 py-3 text-xs font-extrabold text-white shadow-md hover:opacity-95"
        >
          <Award className="h-4 w-4" aria-hidden="true" />
          {scoredItems.some((x) => x.res.evaluatedBy === "sample-demo")
            ? "Đóng (kết quả mẫu, không lưu)"
            : "Lưu hồ sơ (+40 XP) & Luyện nhóm âm yếu ngay"}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-[#3730A3]">
          {sentenceData.skillName}
        </span>
        <span className="text-[#556070]">
          Câu {currentIdx + 1} / {DIAGNOSTIC_SPEECH_SENTENCES.length}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-black/8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] transition-all"
          style={{
            width: `${((currentIdx + 1) / DIAGNOSTIC_SPEECH_SENTENCES.length) * 100}%`,
          }}
        />
      </div>

      <div className="rounded-2xl border border-black/8 bg-white p-5 text-center">
        <p lang="zh-Hans" className="font-hanzi text-3xl font-extrabold text-[#0F172A]">
          {sentenceData.hanzi}
        </p>
        <p className="mt-1.5 font-mono-code text-sm font-bold text-[#4F46E5]">
          {sentenceData.pinyin}
        </p>
        <p className="mt-1 text-xs text-[#556070]">{sentenceData.vietnamese}</p>

        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => void speakChinese(sentenceData.hanzi, 0.92)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F4F7FC] px-4 py-1.5 text-xs font-bold text-[#1E3A5F] ring-1 ring-black/8 hover:bg-[#EEF2FF]"
          >
            <Volume2 className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
            Nghe giọng mẫu Neural
          </button>
        </div>

        <p className="mt-3 rounded-xl bg-[#FDF3E3] px-3 py-2 text-xs font-semibold text-[#9A5511]">
          💡 {sentenceData.focusTip}
        </p>
      </div>

      {!currentResult ? (
        <div className="space-y-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void handleStartRecord()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-5 py-3 text-xs font-extrabold text-white shadow-md"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              Thu giọng đọc câu này
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleStopRecord()}
              className="mic-pulse flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E11D48] px-5 py-3 text-xs font-extrabold text-white shadow-md"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Dừng &amp; Chấm điểm
            </button>
          )}
          <button
            type="button"
            disabled={isRecording}
            onClick={handleDemoCheck}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-black/12 bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:border-[#4F46E5] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Chấm mẫu (không lưu)
          </button>
          {micNote && (
            <p className="rounded-xl bg-[#FDF3E3] px-3.5 py-2 text-center text-xs font-semibold text-[#9A5511]">
              {micNote}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-[#0D9488]/25 bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <ScoreRing score={currentResult.overallScore} size={74} strokeWidth={7} />
            <div className="flex-1 text-xs">
              <p className="flex items-center gap-1 font-extrabold text-[#0B6650]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Thanh điệu {currentResult.toneScore}% · Phát âm {currentResult.articulationScore}%
              </p>
              <p className="mt-1 text-[#464D59]">{currentResult.coachAdvice}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="min-h-[44px] w-full rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4F46E5]"
          >
            {currentIdx + 1 === DIAGNOSTIC_SPEECH_SENTENCES.length
              ? "Xem báo cáo phát âm tổng hợp"
              : "Câu tiếp theo →"}
          </button>
        </div>
      )}
    </div>
  );
}
