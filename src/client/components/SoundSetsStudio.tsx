import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mic, Play, Sparkles, Square, Volume2 } from "lucide-react";
import { SOUND_SKILL_SETS } from "../../shared/soundSets";
import type { PronunciationResult } from "../../shared/types";
import { buildSentenceFromParts } from "../../shared/pronunciationDialogues";
import {
  createVoiceRecorder,
  evaluatePronunciationLocal,
  speakChinese,
  type VoiceRecorderHandle,
} from "../lib/speechEngine";
import MouthArticulationDiagram from "./MouthArticulationDiagram";
import ScoreRing from "./ScoreRing";

interface SoundSetsStudioProps {
  completedDrillIds?: string[];
  onDrillScored?: (drillId: string, skillId: string, result: PronunciationResult) => void;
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

export default function SoundSetsStudio({
  completedDrillIds = [],
  onDrillScored,
}: SoundSetsStudioProps) {
  const [activeSetIdx, setActiveSetIdx] = useState(0);
  const [activeDrillIdx, setActiveDrillIdx] = useState(0);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [result, setResult] = useState<PronunciationResult | null>(null);

  const recorderRef = useRef<VoiceRecorderHandle | null>(null);
  const recognitionRef = useRef<SpeechRecInst | null>(null);
  const transcriptRef = useRef<string>("");

  const activeSet = SOUND_SKILL_SETS[activeSetIdx] ?? SOUND_SKILL_SETS[0];
  const activeDrill = activeSet.drills[activeDrillIdx] ?? activeSet.drills[0];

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
      if (userAudioUrl) URL.revokeObjectURL(userAudioUrl);
    };
  }, [userAudioUrl]);

  const clearAudio = () => {
    if (userAudioUrl) {
      URL.revokeObjectURL(userAudioUrl);
      setUserAudioUrl(null);
    }
  };

  const buildTargetSentence = () => {
    const syllablePinyins = activeDrill.pinyin
      .replace(/[,，。？！.?!]/g, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return buildSentenceFromParts({
      id: activeDrill.id,
      hsk: 1,
      topic: activeSet.title,
      hanzi: activeDrill.hanzi,
      pinyin: activeDrill.pinyin,
      syllablePinyins,
      vietnamese: activeDrill.vietnamese,
      difficulty: "Trung bình",
      focusTip: activeDrill.mouthTip,
    });
  };

  const handleSelectSet = (idx: number) => {
    if (isRecording) return;
    setActiveSetIdx(idx);
    setActiveDrillIdx(0);
    setResult(null);
    setMicNote(null);
    clearAudio();
  };

  const handleSelectDrill = (idx: number) => {
    if (isRecording) return;
    setActiveDrillIdx(idx);
    setResult(null);
    setMicNote(null);
    clearAudio();
  };

  const handleStartRecord = async () => {
    if (isRecording) return;
    setMicNote(null);
    setResult(null);
    transcriptRef.current = "";
    clearAudio();

    const recorder = await createVoiceRecorder();
    if (!recorder) {
      setMicNote(
        "Chưa cấp quyền Micro — hãy cho phép dùng micro cho trang này rồi thử lại. Nút 'Chấm mẫu' chỉ để xem giao diện (không tính điểm)."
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
        // Continue without SpeechRecognition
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

    const { audioUrl, pitchPoints } = await recorder.stop();
    if (audioUrl) setUserAudioUrl(audioUrl);

    const sentence = buildTargetSentence();
    const evaluated = evaluatePronunciationLocal(
      sentence,
      transcriptRef.current.trim(),
      pitchPoints,
      "live-mic"
    );
    setResult(evaluated);
    onDrillScored?.(activeDrill.id, activeSet.id, evaluated);
  };

  const handleDemoCheck = () => {
    if (isRecording) return;
    setMicNote(null);
    const sentence = buildTargetSentence();
    const evaluated = evaluatePronunciationLocal(
      sentence,
      activeDrill.hanzi,
      [],
      "sample-demo"
    );
    // Chấm mẫu chỉ để xem giao diện: không ghi điểm cho người học.
    setResult(evaluated);
  };

  const playMyVoice = () => {
    if (!userAudioUrl) return;
    const audio = new Audio(userAudioUrl);
    void audio.play().catch(() => {});
  };

  const getChipTone = (score: number) => {
    if (score >= 85) return "border-emerald-500/35 bg-[#E6F7F5] text-[#0B6650]";
    if (score >= 65) return "border-amber-500/35 bg-[#FDF3E3] text-[#9A5511]";
    return "border-rose-500/35 bg-[#FDECEB] text-[#A12317]";
  };

  return (
    <div className="space-y-6">
      {/* 6 Skill Sets Selector Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SOUND_SKILL_SETS.map((set, idx) => {
          const doneCount = set.drills.filter((d) => completedDrillIds.includes(d.id)).length;
          const isSelected = idx === activeSetIdx;
          return (
            <button
              key={set.id}
              type="button"
              onClick={() => handleSelectSet(idx)}
              className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-[#4F46E5] bg-white shadow-md ring-2 ring-[#4F46E5]/15"
                  : "border-black/8 bg-white/80 hover:border-[#4F46E5]/40 hover:bg-white"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                  style={{ backgroundColor: `${set.color}1A` }}
                  aria-hidden="true"
                >
                  {set.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0F172A]">{set.title}</p>
                  <p className="truncate font-mono-code text-[11px] font-semibold text-[#1E3A5F]">
                    {set.subtitle}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-[#F4F7FC] px-2 py-0.5 text-[10px] font-bold text-[#556070]">
                    {set.badge}
                  </span>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-extrabold text-[#3730A3]">
                {doneCount}/{set.drills.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Sound Skill Set Studio */}
      <div className="studio-card space-y-6 rounded-3xl p-5 sm:p-7">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <MouthArticulationDiagram mouthShape={activeSet.tongueGuide.mouthShape} />
          </div>
          <div className="grid gap-2.5 text-xs lg:col-span-6">
            <div className="rounded-2xl border border-black/8 bg-[#F4F7FC] p-3">
              <p className="font-extrabold text-[#1E3A5F]">Vị trí lưỡi &amp; môi:</p>
              <p className="mt-0.5 text-[#464D59]">{activeSet.tongueGuide.position}</p>
            </div>
            <div className="rounded-2xl border border-black/8 bg-[#E6F7F5]/60 p-3">
              <p className="font-extrabold text-[#0B6650]">Cách đẩy hơi:</p>
              <p className="mt-0.5 text-[#464D59]">{activeSet.tongueGuide.airflow}</p>
            </div>
            <div className="rounded-2xl border border-[#E11D48]/20 bg-[#FDECEB]/65 p-3">
              <p className="font-extrabold text-[#A12317]">Bẫy người Việt hay sai:</p>
              <p className="mt-0.5 text-[#464D59]">{activeSet.tongueGuide.vietnameseTrap}</p>
            </div>
          </div>
        </div>

        {/* 4 Drills Picker */}
        <div className="flex flex-wrap gap-2 border-y border-black/8 py-3.5">
          {activeSet.drills.map((d, idx) => {
            const done = completedDrillIds.includes(d.id);
            const active = idx === activeDrillIdx;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => handleSelectDrill(idx)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#4F46E5] text-white shadow-xs"
                    : "border border-black/10 bg-[#F4F7FC] text-[#0F172A] hover:border-[#4F46E5]"
                }`}
              >
                <span lang="zh-Hans" className="font-hanzi text-sm">
                  {idx + 1}. {d.hanzi}
                </span>
                {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {/* Active Drill Stage */}
        <div className="space-y-4 text-center">
          <p lang="zh-Hans" className="font-hanzi text-3xl font-extrabold text-[#0F172A] sm:text-5xl">
            {activeDrill.hanzi}
          </p>
          <p className="font-mono-code text-base font-bold text-[#4F46E5] sm:text-lg">
            {activeDrill.pinyin}
          </p>
          <p className="text-sm font-medium text-[#556070]">{activeDrill.vietnamese}</p>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="rounded-full bg-[#F4F7FC] px-3 py-1 font-mono-code font-bold text-[#1E3A5F] ring-1 ring-black/8">
              IPA: {activeDrill.ipa}
            </span>
            {activeDrill.contrastPair && (
              <span className="rounded-full bg-[#FDF3E3] px-3 py-1 font-bold text-[#9A5511]">
                Đối chiếu: {activeDrill.contrastPair}
              </span>
            )}
          </div>

          <p className="mx-auto max-w-xl rounded-2xl bg-[#EEF2FF]/65 px-4 py-2.5 text-xs font-semibold text-[#3730A3]">
            💡 Mẹo khẩu hình: {activeDrill.mouthTip}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void speakChinese(activeDrill.hanzi, 1.0)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:border-[#4F46E5]"
            >
              <Volume2 className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
              Nghe mẫu 1.0x
            </button>
            <button
              type="button"
              onClick={() => void speakChinese(activeDrill.hanzi, 0.72)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:border-[#0D9488]"
            >
              Chậm 0.72x
            </button>

            {!isRecording ? (
              <button
                type="button"
                onClick={() => void handleStartRecord()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:opacity-95"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                Nói &amp; Chấm điểm
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleStopRecord()}
                className="mic-pulse inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E11D48] px-6 py-2.5 text-xs font-extrabold text-white shadow-md"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Dừng &amp; Chấm ngay
              </button>
            )}

            <button
              type="button"
              disabled={isRecording}
              onClick={handleDemoCheck}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              Chấm mẫu
            </button>

            {userAudioUrl && (
              <button
                type="button"
                onClick={playMyVoice}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0D9488]/30 bg-[#E6F7F5] px-4 py-2 text-xs font-bold text-[#0B6650]"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Nghe lại giọng BẠN
              </button>
            )}
          </div>

          {micNote && (
            <p className="mx-auto max-w-md rounded-xl bg-[#FDF3E3] px-3.5 py-2 text-xs font-semibold text-[#9A5511]">
              {micNote}
            </p>
          )}
        </div>

        {/* Traffic-Light Phoneme Result */}
        {result && (
          <div className="rounded-2xl border border-black/8 bg-[#F4F7FC] p-5">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <ScoreRing score={result.overallScore} size={94} strokeWidth={9} label="ĐIỂM" />
              <div className="flex-1 space-y-3 text-left">
                <div className="flex flex-wrap gap-2">
                  {result.syllables.map((s, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border px-3 py-2 text-center ${getChipTone(s.score)}`}
                    >
                      <p lang="zh-Hans" className="font-hanzi text-lg font-extrabold leading-none">
                        {s.hanzi}
                      </p>
                      <p className="mt-1 font-mono-code text-[11px] font-bold">{s.pinyin}</p>
                      <p className="text-[10px] font-extrabold">{s.score}%</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs leading-relaxed font-medium text-[#464D59]">
                  {result.coachAdvice}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
