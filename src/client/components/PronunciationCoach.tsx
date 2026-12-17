import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AudioLines,
  BarChart3,
  CheckCircle2,
  MessagesSquare,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Target,
  Volume2,
} from "lucide-react";
import { PRONUNCIATION_SENTENCES } from "../../shared/curriculum";
import {
  buildSentenceFromParts,
  EXTRA_PRONUNCIATION_SENTENCES,
  INTERACTIVE_DIALOGUES,
  type InteractiveDialogue,
} from "../../shared/pronunciationDialogues";
import {
  V8_EXTRA_DIALOGUES,
  V8_EXTRA_PRONUNCIATION_SENTENCES,
} from "../../shared/pronunciationExtraV8";
import { QWEN_EXTRA_DIALOGUES } from "../../shared/dialoguesQwenPack";
import type {
  FreeSpeechAnalysisResult,
  PronunciationResult,
  PronunciationSentence,
  SyllableScore,
  ToneNumber,
} from "../../shared/types";
import {
  detectPitchAutocorrelation,
  evaluatePronunciationLocal,
  getPreferredVoiceGender,
  getSharedAudioContext,
  isSpeechRecognitionAvailable,
  markMicReleased,
  setPreferredVoiceGender,
  speakChinese,
  speakDialogueSequence,
  stopSpeaking,
  waitForMicCooldown,
  type VoiceGender,
} from "../lib/speechEngine";
import ScoreRing from "./ScoreRing";
import SoundSetsStudio from "./SoundSetsStudio";
import SpeechAnalyzer from "./SpeechAnalyzer";
import MobileItemPicker from "./MobileItemPicker";
import FontScaleButton from "./FontScaleButton";

export type SpeakStudioMode = "dialogue" | "skills" | "sentences" | "analyzer";

interface PronunciationCoachProps {
  globalHskLevel?: 0 | 1 | 2 | 3;
  initialMode?: SpeakStudioMode;
  completedSoundDrillIds?: string[];
  completedSentenceIds?: string[];
  completedDialogueIds?: string[];
  onSessionComplete: (
    sentenceId: string,
    overallScore: number,
    syllables: { tone: ToneNumber; score: number }[]
  ) => void;
  onMarkDialogueComplete?: (dialogueId: string) => void;
  onSoundDrillComplete?: (drillId: string, skillId: string, result: PronunciationResult) => void;
  onFreeSpeechComplete?: (result: FreeSpeechAnalysisResult, promptTitle: string) => void;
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
  results: { length: number; [index: number]: SpeechRecognitionRes };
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
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;
interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

const ALL_DIALOGUES: InteractiveDialogue[] = [
  ...INTERACTIVE_DIALOGUES,
  ...V8_EXTRA_DIALOGUES,
  ...QWEN_EXTRA_DIALOGUES,
].sort((a, b) => a.hsk - b.hsk);

const ALL_SENTENCES: PronunciationSentence[] = [
  ...PRONUNCIATION_SENTENCES,
  ...EXTRA_PRONUNCIATION_SENTENCES,
  ...V8_EXTRA_PRONUNCIATION_SENTENCES,
];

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
  globalHskLevel,
  initialMode = "sentences",
  completedSoundDrillIds = [],
  completedSentenceIds = [],
  completedDialogueIds = [],
  onSessionComplete,
  onMarkDialogueComplete,
  onSoundDrillComplete,
  onFreeSpeechComplete,
}: PronunciationCoachProps) {
  const [studioMode, setStudioMode] = useState<SpeakStudioMode>(initialMode);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(() => getPreferredVoiceGender());

  useEffect(() => {
    setStudioMode(initialMode);
  }, [initialMode]);

  // --- Mode 1: 2-Way Interactive Dialogues (A ↔ B) — Auto-resume first uncompleted dialogue! ---
  const [dialogueHskFilter, setDialogueHskFilter] = useState<0 | 1 | 2 | 3>(globalHskLevel ?? 0);
  const [selectedDialogue, setSelectedDialogue] = useState<InteractiveDialogue>(() => {
    const initPool =
      globalHskLevel
        ? ALL_DIALOGUES.filter((d) => d.hsk === globalHskLevel)
        : ALL_DIALOGUES;
    const nextUnread = initPool.find((d) => !completedDialogueIds.includes(d.id));
    return nextUnread ?? initPool[0] ?? ALL_DIALOGUES[0];
  });
  const filteredDialogues = useMemo(
    () =>
      dialogueHskFilter === 0
        ? ALL_DIALOGUES
        : ALL_DIALOGUES.filter((d) => d.hsk === dialogueHskFilter),
    [dialogueHskFilter]
  );
  const [userRole, setUserRole] = useState<"A" | "B">("B");
  const [activeTurnIdx, setActiveTurnIdx] = useState<number>(1);
  const [turnScores, setTurnScores] = useState<Record<string, number>>({});
  const [playingSeqIdx, setPlayingSeqIdx] = useState<number>(-1);

  // --- Mode 2: Sentences by Topic — Auto-resume first uncompleted sentence! ---
  const [hskFilter, setHskFilter] = useState<0 | 1 | 2 | 3>(globalHskLevel ?? 0);
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [selectedSentence, setSelectedSentence] = useState<PronunciationSentence>(() => {
    const initPool =
      globalHskLevel
        ? ALL_SENTENCES.filter((s) => s.hsk === globalHskLevel)
        : ALL_SENTENCES;
    const nextUnread = initPool.find((s) => !completedSentenceIds.includes(s.id));
    return nextUnread ?? initPool[0] ?? ALL_SENTENCES[0];
  });

  useEffect(() => {
    if (globalHskLevel !== undefined) {
      setHskFilter(globalHskLevel);
      setDialogueHskFilter(globalHskLevel);
      setTopicFilter("all");
      const nextSentPool =
        globalHskLevel === 0
          ? ALL_SENTENCES
          : ALL_SENTENCES.filter((s) => s.hsk === globalHskLevel);
      const nextSent = nextSentPool.find((s) => !completedSentenceIds.includes(s.id));
      if (nextSent || nextSentPool[0]) {
        setSelectedSentence(nextSent ?? nextSentPool[0]);
      }
      const nextDlgPool =
        globalHskLevel === 0
          ? ALL_DIALOGUES
          : ALL_DIALOGUES.filter((d) => d.hsk === globalHskLevel);
      const nextDlg = nextDlgPool.find((d) => !completedDialogueIds.includes(d.id));
      if (nextDlg || nextDlgPool[0]) {
        setSelectedDialogue(nextDlg ?? nextDlgPool[0]);
        setActiveTurnIdx(1);
      }
      setResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalHskLevel]);

  // Shared ELSA Recording & Evaluation State
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [liveBars, setLiveBars] = useState<number[]>(() => Array(24).fill(12));
  const [micError, setMicError] = useState("");
  const recognitionAvailable = useMemo(() => isSpeechRecognitionAvailable(), []);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [serverTip, setServerTip] = useState("");
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [activeSyllableIndex, setActiveSyllableIndex] = useState<number>(0);

  const srcNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const smartEndTimerRef = useRef<number | null>(null);
  const rawHzRef = useRef<number[]>([]);
  const transcriptRef = useRef<string>("");
  const sessionIdRef = useRef<number>(0);
  const activeTargetSentenceRef = useRef<PronunciationSentence>(ALL_SENTENCES[0]);
  const stopAndEvaluateRef = useRef<() => void>(() => undefined);
  const dialogueActiveBubbleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (studioMode === "dialogue" && dialogueActiveBubbleRef.current) {
      dialogueActiveBubbleRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [studioMode, activeTurnIdx, playingSeqIdx, selectedDialogue.id]);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    for (const s of ALL_SENTENCES) set.add(s.topic);
    return Array.from(set);
  }, []);

  const filteredSentences = useMemo(() => {
    return ALL_SENTENCES.filter((s) => {
      if (hskFilter !== 0 && s.hsk !== hskFilter) return false;
      if (topicFilter !== "all" && s.topic !== topicFilter) return false;
      return true;
    });
  }, [hskFilter, topicFilter]);

  // Active target sentence (either current dialogue turn or selected single sentence)
  const activeTargetSentence = useMemo<PronunciationSentence>(() => {
    if (studioMode === "sentences") return selectedSentence;
    const turn = selectedDialogue.turns[activeTurnIdx] ?? selectedDialogue.turns[0];
    return buildSentenceFromParts({
      id: turn.id,
      hsk: selectedDialogue.hsk,
      topic: selectedDialogue.topic,
      hanzi: turn.hanzi,
      pinyin: turn.pinyin,
      syllablePinyins: turn.syllablePinyins,
      vietnamese: turn.vietnamese,
      difficulty: selectedDialogue.hsk === 1 ? "Dễ" : selectedDialogue.hsk === 2 ? "Trung bình" : "Khó",
      focusTip: turn.tip,
    });
  }, [studioMode, selectedSentence, selectedDialogue, activeTurnIdx]);

  activeTargetSentenceRef.current = activeTargetSentence;

  const cleanupRecording = (abortSpeech = true) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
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
        if (abortSpeech && typeof rec.abort === "function") {
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        // Ignore already-stopped recognition
      }
    }
    if (mediaRecorderRef.current) {
      const recorder = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore already-stopped recorder
        }
      }
    }
    try {
      srcNodeRef.current?.disconnect();
      analyserRef.current?.disconnect();
    } catch {
      // Ignore Web Audio disconnect errors
    }
    srcNodeRef.current = null;
    analyserRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    markMicReleased();
  };

  useEffect(() => {
    return () => {
      cleanupRecording();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
    };
  }, [recordedAudioUrl]);

  const fetchServerCoaching = async (
    sentenceId: string,
    transcript: string,
    localScore: number
  ) => {
    if (!PRONUNCIATION_SENTENCES.some((s) => s.id === sentenceId)) return;
    try {
      const resp = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentenceId, transcript, localScore }),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as { serverFeedback?: string };
      if (data.serverFeedback) setServerTip(data.serverFeedback);
    } catch {
      // Optional edge coaching enrichment
    }
  };

  const applyEvaluation = (evalResult: PronunciationResult) => {
    setResult(evalResult);
    const worstIdx = evalResult.syllables.findIndex((s) => s.status !== "perfect");
    setActiveSyllableIndex(worstIdx >= 0 ? worstIdx : 0);

    // Chấm mẫu chỉ để xem giao diện: không ghi điểm, XP hay tiến độ của người học.
    if (evalResult.evaluatedBy === "sample-demo") return;

    if (studioMode === "dialogue") {
      const turn = selectedDialogue.turns[activeTurnIdx];
      if (turn) {
        setTurnScores((prev) => ({ ...prev, [turn.id]: evalResult.overallScore }));
      }
      if (evalResult.overallScore >= 60) {
        onMarkDialogueComplete?.(selectedDialogue.id);
      }
    }

    onSessionComplete(
      activeTargetSentence.id,
      evalResult.overallScore,
      evalResult.syllables.map((s) => ({ tone: s.tone, score: s.score }))
    );
    void fetchServerCoaching(
      activeTargetSentence.id,
      evalResult.transcript,
      evalResult.overallScore
    );
  };

  const stopAndEvaluate = () => {
    // Advance session id so any late callbacks from this session are ignored
    sessionIdRef.current += 1;
    cleanupRecording(true);
    setIsRecording(false);
    const target = activeTargetSentenceRef.current;
    const evaluated = evaluatePronunciationLocal(
      target,
      transcriptRef.current,
      rawHzRef.current,
      "live-mic"
    );
    applyEvaluation(evaluated);
  };
  stopAndEvaluateRef.current = stopAndEvaluate;

  const startRecording = async () => {
    // Always tear down any lingering mic/TTS session first and increment session ID
    const sessionId = ++sessionIdRef.current;
    cleanupRecording(true);
    stopSpeaking();
    setPlayingSeqIdx(-1);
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

      // Brief cooldown so OS audio route & previous SpeechRecognition fully release the hardware mic
      await waitForMicCooldown(240);
      if (sessionIdRef.current !== sessionId) return;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (sessionIdRef.current !== sessionId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      streamRef.current = stream;

      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(null);
      }
      if (typeof MediaRecorder !== "undefined") {
        audioChunksRef.current = [];
        try {
          const mimeType = MediaRecorder.isTypeSupported("audio/webm")
            ? "audio/webm"
            : MediaRecorder.isTypeSupported("audio/mp4")
              ? "audio/mp4"
              : "";
          const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };
          recorder.onstop = () => {
            if (audioChunksRef.current.length > 0) {
              const blob = new Blob(audioChunksRef.current, {
                type: recorder.mimeType || mimeType || "audio/webm",
              });
              setRecordedAudioUrl(URL.createObjectURL(blob));
            }
          };
          recorder.start(250);
          mediaRecorderRef.current = recorder;
        } catch {
          // Optional playback capture
        }
      }

      const audioCtx = await getSharedAudioContext();
      if (sessionIdRef.current !== sessionId) return;
      if (audioCtx) {
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        srcNodeRef.current = source;
        analyserRef.current = analyser;

        const timeBuf = new Float32Array(analyser.fftSize);
        let frameCount = 0;

        const tick = () => {
          if (sessionIdRef.current !== sessionId || !analyserRef.current) return;
          analyser.getFloatTimeDomainData(timeBuf);
          const hz = detectPitchAutocorrelation(timeBuf, audioCtx.sampleRate);
          if (hz !== null) rawHzRef.current.push(hz);
          frameCount++;
          if (frameCount % 3 === 0) {
            let sumSq = 0;
            for (let i = 0; i < timeBuf.length; i += 8) sumSq += timeBuf[i] * timeBuf[i];
            const level = Math.min(
              100,
              Math.max(10, Math.round(Math.sqrt(sumSq / (timeBuf.length / 8)) * 420))
            );
            setLiveBars((prev) => [...prev.slice(1), level]);
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      const win = window as WindowWithSpeech;
      const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
      if (SpeechCtor) {
        const startSpeechRec = (retriesLeft: number) => {
          if (sessionIdRef.current !== sessionId) return;
          try {
            const rec = new SpeechCtor();
            rec.lang = "zh-CN";
            rec.continuous = true;
            rec.interimResults = true;
            rec.onresult = (event) => {
              if (sessionIdRef.current !== sessionId) return;
              let full = "";
              let lastIsFinal = false;
              for (let i = 0; i < event.results.length; i++) {
                full += event.results[i][0]?.transcript ?? "";
                if (i === event.results.length - 1) {
                  lastIsFinal = Boolean(event.results[i].isFinal);
                }
              }
              if (full.trim()) {
                transcriptRef.current = full;
                setLiveTranscript(full);

                // Smart Auto-Stop: once user speaks enough characters for the target sentence, auto-finish after 550ms grace
                const spokenCount = full.replace(/[^\u4e00-\u9fff]/g, "").length;
                const targetCount = activeTargetSentenceRef.current.hanzi.replace(/[^\u4e00-\u9fff]/g, "").length;
                if (
                  targetCount > 0 &&
                  (spokenCount >= targetCount || (lastIsFinal && spokenCount >= Math.max(1, targetCount - 1)))
                ) {
                  if (smartEndTimerRef.current !== null) {
                    window.clearTimeout(smartEndTimerRef.current);
                  }
                  smartEndTimerRef.current = window.setTimeout(() => {
                    if (sessionIdRef.current === sessionId) {
                      stopAndEvaluateRef.current();
                    }
                  }, 550);
                }
              }
            };
            rec.onerror = (ev) => {
              if (sessionIdRef.current !== sessionId) return;
              // Retry once if browser hadn't finished releasing previous speech session
              if (
                retriesLeft > 0 &&
                (ev.error === "aborted" || ev.error === "audio-capture" || ev.error === "no-speech")
              ) {
                window.setTimeout(() => startSpeechRec(retriesLeft - 1), 180);
              }
            };
            rec.onend = () => {
              if (sessionIdRef.current !== sessionId) return;
              // If recognition ended early while still recording, restart once so 2nd+ attempts never drop
              if (retriesLeft > 0 && !transcriptRef.current) {
                window.setTimeout(() => startSpeechRec(retriesLeft - 1), 150);
              }
            };
            rec.start();
            recognitionRef.current = rec;
          } catch {
            if (retriesLeft > 0) {
              window.setTimeout(() => startSpeechRec(retriesLeft - 1), 200);
            }
          }
        };
        startSpeechRec(1);
      }

      setIsRecording(true);
      autoStopRef.current = window.setTimeout(() => {
        if (sessionIdRef.current === sessionId) {
          stopAndEvaluateRef.current();
        }
      }, 8500);
    } catch {
      cleanupRecording(true);
      setIsRecording(false);
      setMicError(
        "Chưa mở được micro. Hãy cho phép dùng micro cho trang này trong cài đặt trình duyệt rồi thử lại. Nút 'Chấm mẫu' chỉ để xem giao diện chấm điểm."
      );
    }
  };

  const handleDemoEvaluate = () => {
    cleanupRecording();
    setIsRecording(false);
    setMicError("");
    setServerTip("");
    const evaluated = evaluatePronunciationLocal(
      activeTargetSentence,
      activeTargetSentence.hanzi,
      [],
      "sample-demo"
    );
    applyEvaluation(evaluated);
  };

  const handleSelectDialogue = (dlg: InteractiveDialogue) => {
    cleanupRecording();
    stopSpeaking();
    setPlayingSeqIdx(-1);
    setIsRecording(false);
    setSelectedDialogue(dlg);
    const firstRoleTurn = dlg.turns.findIndex((t) => t.speaker === userRole);
    setActiveTurnIdx(firstRoleTurn >= 0 ? firstRoleTurn : 0);
    setResult(null);
    setServerTip("");
    setMicError("");
  };

  const handleSwitchRole = (role: "A" | "B") => {
    setUserRole(role);
    const idx = selectedDialogue.turns.findIndex((t) => t.speaker === role);
    setActiveTurnIdx(idx >= 0 ? idx : 0);
    setResult(null);
  };

  const handlePlayFullDialogue = async (rate = 0.95) => {
    if (playingSeqIdx >= 0) {
      stopSpeaking();
      setPlayingSeqIdx(-1);
      return;
    }
    await speakDialogueSequence(
      selectedDialogue.turns.map((t) => ({ text: t.hanzi, gender: t.gender })),
      rate,
      (idx) => setPlayingSeqIdx(idx)
    );
  };

  const handlePartnerThenMyTurn = async () => {
    const myTurn = selectedDialogue.turns[activeTurnIdx];
    const prevTurn = activeTurnIdx > 0 ? selectedDialogue.turns[activeTurnIdx - 1] : null;
    if (prevTurn && prevTurn.speaker !== userRole) {
      setPlayingSeqIdx(activeTurnIdx - 1);
      await speakChinese(prevTurn.hanzi, 0.95, prevTurn.gender);
      setPlayingSeqIdx(-1);
    } else if (myTurn) {
      setPlayingSeqIdx(activeTurnIdx);
      await speakChinese(myTurn.hanzi, 0.95, myTurn.gender);
      setPlayingSeqIdx(-1);
    }
  };

  const handleNextUserTurn = () => {
    const nextIdx = selectedDialogue.turns.findIndex(
      (t, i) => i > activeTurnIdx && t.speaker === userRole
    );
    if (nextIdx >= 0) {
      setActiveTurnIdx(nextIdx);
      setResult(null);
      setMicError("");
      // Auto play partner's preceding turn so conversation flows naturally!
      const partnerTurn = selectedDialogue.turns[nextIdx - 1];
      if (partnerTurn && partnerTurn.speaker !== userRole) {
        void speakChinese(partnerTurn.hanzi, 0.95, partnerTurn.gender);
      }
    }
  };

  const activeSyllable =
    result && result.syllables[activeSyllableIndex]
      ? result.syllables[activeSyllableIndex]
      : null;

  const targetPoly = result ? buildSvgPolyline(result.targetPitchPoints, 600, 170) : "";
  const userPoly = result ? buildSvgPolyline(result.pitchPoints, 600, 170) : "";

  const currentDialogueTurn = selectedDialogue.turns[activeTurnIdx] ?? selectedDialogue.turns[0];

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* Header & Mode Switcher (Compact on mobile so Dialogue/Drills start above the fold!) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className="hidden sm:block">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
            <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
            Chấm Phát Âm Tiếng Trung · Giọng Neural Nam &amp; Nữ Bản Xứ
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Hội Thoại Đối Đáp 2 Chiều &amp; Luyện Phát Âm ({ALL_SENTENCES.length + 60} câu mẫu)
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Đóng vai A hoặc B đối đáp qua lại với giọng bản xứ mượt mà, nghe Shadowing cả đoạn và chấm điểm từng âm tiết + thanh điệu.
          </p>
        </div>

        <div className="flex w-full items-center gap-1.5 sm:w-auto">
          <div className="grid flex-1 grid-cols-4 gap-1 rounded-2xl border border-black/10 bg-white p-1 sm:flex sm:flex-none sm:flex-wrap sm:items-center">
            <button
              type="button"
              aria-pressed={studioMode === "sentences"}
              onClick={() => {
                setStudioMode("sentences");
                setResult(null);
              }}
              className={`inline-flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xs ${
                studioMode === "sentences"
                  ? "bg-gradient-to-r from-[#4F46E5] to-[#06B6D4] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Chấm câu</span>
            </button>
            <button
              type="button"
              aria-pressed={studioMode === "dialogue"}
              onClick={() => {
                setStudioMode("dialogue");
                setResult(null);
              }}
              className={`inline-flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xs ${
                studioMode === "dialogue"
                  ? "bg-[#4F46E5] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <MessagesSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Đối đáp</span>
            </button>
            <button
              type="button"
              aria-pressed={studioMode === "skills"}
              onClick={() => {
                setStudioMode("skills");
                setResult(null);
              }}
              className={`inline-flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xs ${
                studioMode === "skills"
                  ? "bg-[#0D9488] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Âm khó</span>
            </button>
            <button
              type="button"
              aria-pressed={studioMode === "analyzer"}
              onClick={() => {
                setStudioMode("analyzer");
                setResult(null);
              }}
              className={`inline-flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-extrabold transition sm:min-h-[40px] sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xs ${
                studioMode === "analyzer"
                  ? "bg-[#181A1F] text-white shadow-xs"
                  : "text-[#5A616E] hover:text-[#181A1F]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Nói tự do</span>
            </button>
          </div>
          <FontScaleButton className="min-h-[40px]" />
        </div>
      </div>

      {/* MODE 1: 2-WAY INTERACTIVE DIALOGUES (A ↔ B) */}
      {studioMode === "skills" ? (
        <SoundSetsStudio
          completedDrillIds={completedSoundDrillIds}
          onDrillScored={(drillId, skillId, res) => {
            onSoundDrillComplete?.(drillId, skillId, res);
            onSessionComplete(
              drillId,
              res.overallScore,
              res.syllables.map((s) => ({ tone: s.tone, score: s.score }))
            );
          }}
        />
      ) : studioMode === "analyzer" ? (
        <SpeechAnalyzer onAnalysisComplete={onFreeSpeechComplete} />
      ) : studioMode === "dialogue" ? (
        <div className="space-y-2 lg:space-y-4">
          {/* HSK 1-3 Filter for 2-Way Dialogues (Desktop only — MobileItemPicker already shows HSK badges) */}
          <div className="hidden items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex" role="group" aria-label="Lọc hội thoại theo HSK">
            {([0, 1, 2, 3] as const).map((lvl) => {
              const cnt =
                lvl === 0
                  ? ALL_DIALOGUES.length
                  : ALL_DIALOGUES.filter((d) => d.hsk === lvl).length;
              return (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={dialogueHskFilter === lvl}
                  onClick={() => {
                    setDialogueHskFilter(lvl);
                    const nextList =
                      lvl === 0
                        ? ALL_DIALOGUES
                        : ALL_DIALOGUES.filter((d) => d.hsk === lvl);
                    if (nextList.length > 0 && !nextList.some((d) => d.id === selectedDialogue.id)) {
                      handleSelectDialogue(nextList[0]);
                    }
                  }}
                  className={`min-h-[36px] shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    dialogueHskFilter === lvl
                      ? "bg-[#D93829] text-white"
                      : "border border-black/10 bg-white text-[#5A616E]"
                  }`}
                >
                  {lvl === 0 ? `Tất cả (${cnt})` : `HSK ${lvl} (${cnt})`}
                </button>
              );
            })}
          </div>

          {/* Mobile Compact Dialogue Picker (Replaces tall sidebar on < lg!) */}
          <MobileItemPicker
            label="Tình huống đối đáp"
            accent="coral"
            activeId={selectedDialogue.id}
            items={filteredDialogues.map((dlg) => {
              const isDone = completedDialogueIds.includes(dlg.id);
              return {
                id: dlg.id,
                title: `${isDone ? "✓ " : ""}${dlg.icon} ${dlg.title}`,
                subtitle: `${dlg.subtitle}${isDone ? " · Đã luyện" : ""}`,
                badge: isDone ? `✓ HSK ${dlg.hsk}` : `HSK ${dlg.hsk} · ${dlg.turns.length} lượt`,
              };
            })}
            onSelect={(id) => {
              const found = filteredDialogues.find((d) => d.id === id);
              if (found) handleSelectDialogue(found);
            }}
          />

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Desktop Scenario Picker */}
            <aside className="hidden min-w-0 space-y-2.5 lg:col-span-4 lg:block">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
              Chọn tình huống đối đáp ({filteredDialogues.length})
            </h2>
            <ul className="max-h-[680px] space-y-2 overflow-y-auto pr-1">
              {filteredDialogues.map((dlg) => {
                const isSelected = dlg.id === selectedDialogue.id;
                return (
                  <li key={dlg.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectDialogue(dlg)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`w-full rounded-2xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/20"
                          : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="rounded-md bg-[#F3EEE5] px-2 py-0.5 text-[#1E3A5F]">
                          {dlg.icon} HSK {dlg.hsk} · {dlg.topic}
                        </span>
                        <span className="text-[#5A616E]">{dlg.turns.length} lượt</span>
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-[#181A1F]">{dlg.title}</p>
                      <p className="mt-0.5 text-xs text-[#5A616E]">{dlg.subtitle}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right: Zero-Scroll Native Chat + Pinned ELSA Speak Dock */}
          <section className="space-y-3 lg:col-span-8">
            <div className="studio-card overflow-hidden rounded-3xl p-2.5 sm:p-5 space-y-2">
              {/* Compact 1-Line Header: Role Switcher + Full Play */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 pb-2">
                <div className="flex items-center gap-1 rounded-full border border-black/10 bg-[#FAF8F4] p-0.5 text-[11px] font-extrabold" role="group" aria-label="Chọn vai đối đáp">
                  <button
                    type="button"
                    aria-pressed={userRole === "B"}
                    onClick={() => handleSwitchRole("B")}
                    className={`min-h-[30px] rounded-full px-3 py-0.5 transition ${
                      userRole === "B" ? "bg-[#4F46E5] text-white shadow-2xs" : "text-[#5A616E]"
                    }`}
                  >
                    Vai B
                  </button>
                  <button
                    type="button"
                    aria-pressed={userRole === "A"}
                    onClick={() => handleSwitchRole("A")}
                    className={`min-h-[30px] rounded-full px-3 py-0.5 transition ${
                      userRole === "A" ? "bg-[#1E3A5F] text-white shadow-2xs" : "text-[#5A616E]"
                    }`}
                  >
                    Vai A
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handlePlayFullDialogue(0.95)}
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#0F8B6D] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#0B6F57]"
                >
                  {playingSeqIdx >= 0 ? (
                    <>
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      Dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Nghe cả bài
                    </>
                  )}
                </button>
              </div>

              {/* Compact Auto-Scrolling Chat Stream (Always leaves room for Speak Dock below — 0 page scrolling!) */}
              <div
                aria-label="Kịch bản hội thoại đối đáp"
                className="max-h-[17dvh] space-y-1.5 overflow-y-auto rounded-2xl bg-[#FAF8F4] p-2 sm:max-h-[30dvh] sm:p-3"
              >
                {selectedDialogue.turns.map((turn, idx) => {
                  const isMyRole = turn.speaker === userRole;
                  const isActiveTurn = idx === activeTurnIdx;
                  const isSeqPlaying = idx === playingSeqIdx;
                  const score = turnScores[turn.id];
                  return (
                    <div
                      key={turn.id}
                      ref={isActiveTurn || isSeqPlaying ? dialogueActiveBubbleRef : null}
                      onClick={() => {
                        setActiveTurnIdx(idx);
                        setResult(null);
                        setMicError("");
                      }}
                      className={`flex cursor-pointer flex-col ${isMyRole ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl border px-3 py-2 transition ${
                          isSeqPlaying
                            ? "border-[#0F8B6D] bg-[#E6F5F0] ring-2 ring-[#0F8B6D]/30"
                            : isActiveTurn
                              ? isMyRole
                                ? "border-[#4F46E5] bg-[#EEF2FF] shadow-xs ring-2 ring-[#4F46E5]/20"
                                : "border-[#D9821E] bg-[#FDF3E3] shadow-xs ring-2 ring-[#D9821E]/20"
                              : isMyRole
                                ? "border-black/10 bg-white"
                                : "border-black/8 bg-[#F1F5F9]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold">
                          <span className={isMyRole ? "text-[#4338CA]" : "text-[#475569]"}>
                            {isMyRole ? `Bạn (${turn.speaker})` : `Đối phương (${turn.speaker})`}
                            {score !== undefined ? ` · ${score}%` : ""}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void speakChinese(turn.hanzi, 1.0, turn.gender);
                            }}
                            aria-label={`Nghe câu ${turn.hanzi}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#4F46E5] ring-1 ring-black/10"
                          >
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p lang="zh-Hans" className="mt-0.5 font-hanzi text-lg font-bold leading-snug text-[#181A1F]">
                          {turn.hanzi}
                        </p>
                        <p className="font-mono-code text-[11px] font-semibold text-[#475569]">
                          {turn.pinyin} · <span className="font-sans font-normal">{turn.vietnamese}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* ALWAYS-VISIBLE PINNED ELSA SPEAK DOCK (Zero Scrolling Needed!) */}
              <div className="rounded-3xl border-2 border-[#4F46E5]/20 bg-white p-3 shadow-sm sm:p-5 space-y-2">
                {/* Active Turn Header */}
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[#4338CA]">
                    Lượt {activeTurnIdx + 1}/{selectedDialogue.turns.length} ·{" "}
                    {currentDialogueTurn.speaker === userRole ? "Đến lượt BẠN nói" : "Tập câu đối phương"}
                  </span>
                  {result ? (
                    <span
                      className={`rounded-full px-2.5 py-1 ${
                        result.overallScore >= 85
                          ? "bg-[#E6F5F0] text-[#0B6650]"
                          : result.overallScore >= 62
                            ? "bg-[#FDF3E3] text-[#9A5511]"
                            : "bg-[#FDECEB] text-[#A12317]"
                      }`}
                    >
                      Điểm: {result.overallScore}%
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handlePartnerThenMyTurn()}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-bold text-[#1E3A5F] ring-1 ring-black/10"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
                      Nghe dẫn lời
                    </button>
                  )}
                </div>

                {/* Active Turn Giant Hanzi / Inline Color-Coded Syllable Tiles */}
                <div className="py-1 text-center">
                  {result ? (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {result.syllables.map((syl, idx) => {
                        const cls =
                          syl.status === "perfect"
                            ? "border-[#0F8B6D]/40 bg-[#E6F5F0] text-[#0B6650]"
                            : syl.status === "close"
                              ? "border-[#D9821E]/40 bg-[#FDF3E3] text-[#9A5511]"
                              : "border-[#D93829]/40 bg-[#FDECEB] text-[#A12317]";
                        return (
                          <button
                            key={`${syl.hanzi}-${idx}`}
                            type="button"
                            onClick={() => {
                              setActiveSyllableIndex(idx);
                              void speakChinese(syl.hanzi, 0.72, currentDialogueTurn.gender);
                            }}
                            className={`flex flex-col items-center rounded-2xl border-2 px-2 py-1.5 transition active:scale-95 ${cls}`}
                          >
                            <span lang="zh-Hans" className="font-hanzi text-2xl font-extrabold leading-none sm:text-3xl">
                              {syl.hanzi}
                            </span>
                            <span className="mt-0.5 font-mono-code text-[10px] font-bold">{syl.pinyin}</span>
                            <span className="text-[9px] font-black">{syl.score}%</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      <p lang="zh-Hans" className="font-hanzi text-2xl font-extrabold leading-snug text-[#181A1F] sm:text-4xl">
                        {currentDialogueTurn.hanzi}
                      </p>
                      <p className="mt-0.5 font-mono-code text-xs font-bold text-[#4F46E5] sm:text-sm">
                        {currentDialogueTurn.pinyin}
                      </p>
                    </>
                  )}
                  <p className="vi-text mt-1 text-xs font-bold text-[#0B6650] sm:text-sm">
                    {currentDialogueTurn.vietnamese}
                  </p>
                </div>

                {/* Live Waveform while recording */}
                {isRecording && (
                  <div className="rounded-2xl bg-[#FDECEB] px-3 py-2 text-center">
                    <div className="flex h-8 items-end justify-center gap-1" aria-hidden="true">
                      {liveBars.map((val, idx) => (
                        <span
                          key={idx}
                          className="w-1.5 rounded-full bg-[#E11D48]"
                          style={{ height: `${val}%` }}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-extrabold text-[#B42619]">
                      Đang lắng nghe… {liveTranscript && <span lang="zh-Hans">“{liveTranscript}”</span>}
                    </p>
                  </div>
                )}

                {/* 3 Big Circular ELSA Action Buttons — ALWAYS ON SCREEN */}
                <div className="flex items-center justify-center gap-5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => void speakChinese(currentDialogueTurn.hanzi, 1.0, currentDialogueTurn.gender)}
                    aria-label="Nghe mẫu 1.0x"
                    className="btn-3d btn-3d-white flex h-12 w-12 flex-col items-center justify-center rounded-full text-[#181A1F]"
                  >
                    <Volume2 className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
                    <span className="text-[10px] font-extrabold">1.0x</span>
                  </button>

                  {!isRecording ? (
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      aria-label="Nhấn để nói lượt này và chấm phát âm"
                      className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#4F46E5] to-[#06B6D4] text-white shadow-xl shadow-[#4F46E5]/30 transition active:scale-95"
                    >
                      <Mic className="h-6 w-6" aria-hidden="true" />
                      <span className="mt-0.5 text-[10px] font-extrabold">NÓI</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopAndEvaluate}
                      aria-label="Dừng ghi âm và chấm điểm ngay"
                      className="mic-pulse flex h-16 w-16 flex-col items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xl transition active:scale-95"
                    >
                      <MicOff className="h-6 w-6" aria-hidden="true" />
                      <span className="mt-0.5 text-[10px] font-extrabold">DỪNG</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void speakChinese(currentDialogueTurn.hanzi, 0.7, currentDialogueTurn.gender)}
                    aria-label="Nghe chậm 0.7x"
                    className="btn-3d btn-3d-white flex h-12 w-12 flex-col items-center justify-center rounded-full text-[#181A1F]"
                  >
                    <Volume2 className="h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
                    <span className="text-[10px] font-extrabold">0.7x</span>
                  </button>
                </div>

                {/* Quick Turn Stepper + Demo Score */}
                <div className="flex items-center justify-between gap-2 border-t border-black/8 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        (activeTurnIdx - 1 + selectedDialogue.turns.length) %
                        selectedDialogue.turns.length;
                      setActiveTurnIdx(prevIdx);
                      setResult(null);
                      setMicError("");
                    }}
                    className="rounded-xl border border-black/10 bg-[#FAF8F4] px-3 py-2 text-xs font-extrabold text-[#181A1F]"
                  >
                    ← Câu trước
                  </button>

                  <button
                    type="button"
                    onClick={handleDemoEvaluate}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FDF3E3] px-3 py-2 text-xs font-extrabold text-[#9A5511]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Chấm mẫu
                  </button>

                  <button
                    type="button"
                    onClick={handleNextUserTurn}
                    className="rounded-xl bg-[#181A1F] px-3 py-2 text-xs font-extrabold text-white"
                  >
                    Lượt tiếp →
                  </button>
                </div>

{!recognitionAvailable && (
                  <p
                    role="note"
                    className="mt-2 rounded-2xl border border-[#4F46E5]/20 bg-[#EEF0FF] px-3 py-2 text-xs font-semibold text-[#2E2A9C]"
                  >
                    Trình duyệt này không nhận dạng được lời nói (thường gặp ở Firefox). Bạn vẫn đọc và thu âm được: mình chấm
                    đường thanh điệu và cho bạn nghe lại giọng mình. Muốn chấm cả việc đọc đúng âm, hãy mở bằng Chrome hoặc Safari mới.
                  </p>
                )}
                {micError && (
                  <p role="alert" className="text-center text-xs font-semibold text-[#A12317]">
                    {micError}
                  </p>
                )}
              </div>
            </div>

            {result && renderResultCard()}
          </section>
          </div>
        </div>
      ) : (
        /* MODE 2: TOPIC SENTENCE PRACTICE — ZERO-SCROLL 1-SCREEN ELSA SPEAK */
        <div className="space-y-2.5 sm:space-y-4">
          {/* Thẻ "Luyện hôm nay": tiến độ + câu mới kế tiếp */}
          {(() => {
            const total = ALL_SENTENCES.length;
            const done = ALL_SENTENCES.filter((x) => completedSentenceIds.includes(x.id)).length;
            const pct = total ? Math.round((done / total) * 100) : 0;
            const pool = ALL_SENTENCES.filter((x) => hskFilter === 0 || x.hsk === hskFilter);
            const nextNew = pool.find((x) => !completedSentenceIds.includes(x.id));
            const r = 22;
            const c = 2 * Math.PI * r;
            return (
              <div className="tab-enter flex items-center gap-3 rounded-3xl bg-gradient-to-br from-[#4F46E5] to-[#06B6D4] p-3.5 text-white shadow-sm">
                <svg width="56" height="56" viewBox="0 0 56 56" className="shrink-0" aria-hidden="true">
                  <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="6" />
                  <circle
                    cx="28"
                    cy="28"
                    r={r}
                    fill="none"
                    stroke="#fff"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - pct / 100)}
                    transform="rotate(-90 28 28)"
                    style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.2,0.8,0.2,1)" }}
                  />
                  <text x="28" y="33" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff">
                    {pct}%
                  </text>
                </svg>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold opacity-85">Luyện hôm nay</p>
                  <p className="text-base font-extrabold leading-tight">
                    Đã luyện {done}/{total} câu
                  </p>
                  <p className="text-xs font-semibold opacity-90">
                    {nextNew ? "Mỗi ngày 3 câu mới là đủ để nói tự tin hơn" : "Bạn đã luyện hết câu ở cấp này!"}
                  </p>
                </div>
                {nextNew && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSentence(nextNew);
                      setResult(null);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-[#4338CA] shadow-xs transition active:scale-95"
                  >
                    Câu mới
                  </button>
                )}
              </div>
            );
          })()}
          {/* Desktop-only topic filter pills (HSK level is controlled cleanly by the Global HSK Bar above!) */}
          <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
            <button
              type="button"
              aria-pressed={topicFilter === "all"}
              onClick={() => setTopicFilter("all")}
              className={`min-h-[34px] shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                topicFilter === "all"
                  ? "bg-[#181A1F] text-white"
                  : "border border-black/10 bg-white text-[#5A616E]"
              }`}
            >
              Tất cả chủ đề
            </button>
            {availableTopics.map((tp) => (
              <button
                key={tp}
                type="button"
                aria-pressed={topicFilter === tp}
                onClick={() => setTopicFilter(tp)}
                className={`min-h-[34px] shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                  topicFilter === tp
                    ? "bg-[#1E3A5F] text-white"
                    : "border border-black/10 bg-white text-[#5A616E]"
                }`}
              >
                {tp}
              </button>
            ))}
          </div>

          {/* Mobile Compact Sentence Picker (Replaces tall 40-item sidebar on < lg!) */}
          <MobileItemPicker
            label="Mẫu câu phát âm"
            accent="indigo"
            activeId={selectedSentence.id}
            items={filteredSentences.map((s) => {
              const isDone = completedSentenceIds.includes(s.id);
              return {
                id: s.id,
                title: `${isDone ? "✓ " : ""}${s.hanzi}`,
                subtitle: `${s.vietnamese}${isDone ? " · Đã luyện" : ""}`,
                badge: isDone ? `✓ HSK ${s.hsk}` : `HSK ${s.hsk} · ${s.topic}`,
              };
            })}
            onSelect={(id) => {
              const found = filteredSentences.find((s) => s.id === id);
              if (!found) return;
              cleanupRecording();
              setIsRecording(false);
              setSelectedSentence(found);
              setResult(null);
              setServerTip("");
              setMicError("");
            }}
          />

          <div className="grid gap-5 lg:grid-cols-12">
            <aside className="hidden min-w-0 space-y-2.5 lg:col-span-4 lg:block">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#5A616E]">
                Chọn mẫu câu luyện nói ({filteredSentences.length})
              </h2>
              <ul className="max-h-[600px] space-y-2 overflow-y-auto pr-1">
                {filteredSentences.map((sentence) => {
                  const isSelected = sentence.id === selectedSentence.id;
                  return (
                    <li key={sentence.id}>
                      <button
                        type="button"
                        onClick={() => {
                          cleanupRecording();
                          setIsRecording(false);
                          setSelectedSentence(sentence);
                          setResult(null);
                          setServerTip("");
                          setMicError("");
                        }}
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
                        <p lang="zh-Hans" className="mt-1.5 font-hanzi text-lg font-bold text-[#181A1F]">
                          {sentence.hanzi}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5A616E]">{sentence.vietnamese}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            <section className="space-y-4 lg:col-span-8">
              {/* 1-SCREEN ELSA SPEAK CARD — Micro immediately visible at scrollY = 0! */}
              <div className="studio-card flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-7">
                {/* Top Minimal Metadata + Compact Voice Gender Toggle */}
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="truncate rounded-full bg-[#EEF2FF] px-3 py-1 text-[#3730A3]">
                    HSK {selectedSentence.hsk} · {selectedSentence.topic}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {result && (
                      <span
                        className={`rounded-full px-2.5 py-1 font-extrabold ${
                          result.overallScore >= 85
                            ? "bg-[#E6F5F0] text-[#0B6650]"
                            : result.overallScore >= 65
                              ? "bg-[#FDF3E3] text-[#9A5511]"
                              : "bg-[#FDECEB] text-[#A12317]"
                        }`}
                      >
                        {result.overallScore}%
                      </span>
                    )}
                    <div className="flex items-center gap-0.5 rounded-full border border-black/10 bg-[#FAF8F4] p-0.5 text-[10px] font-extrabold">
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceGender("female");
                          setPreferredVoiceGender("female");
                        }}
                        className={`rounded-full px-2 py-0.5 ${voiceGender === "female" ? "bg-[#4F46E5] text-white" : "text-[#5A616E]"}`}
                      >
                        Nữ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceGender("male");
                          setPreferredVoiceGender("male");
                        }}
                        className={`rounded-full px-2 py-0.5 ${voiceGender === "male" ? "bg-[#1E3A5F] text-white" : "text-[#5A616E]"}`}
                      >
                        Nam
                      </button>
                    </div>
                  </div>
                </div>

                {/* Center Focus: Giant Hanzi Sentence with Inline ELSA Color-Coded Syllable Scores */}
                <div className="my-2 text-center sm:my-5">
                  {result && result.syllables.length > 0 ? (
                    <div className="flex flex-wrap items-end justify-center gap-2">
                      {result.syllables.map((sy, idx) => {
                        const colorCls =
                          sy.score >= 85
                            ? "text-[#0F8B6D] border-[#0F8B6D]/30 bg-[#E6F5F0]/70"
                            : sy.score >= 65
                              ? "text-[#D97706] border-[#D97706]/30 bg-[#FDF3E3]/70"
                              : "text-[#D93829] border-[#D93829]/30 bg-[#FDECEB]/70";
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setActiveSyllableIndex(idx);
                              void speakChinese(sy.hanzi, 0.85, voiceGender);
                            }}
                            className={`flex flex-col items-center rounded-2xl border-2 px-2.5 py-2 transition ${colorCls}`}
                          >
                            <span lang="zh-Hans" className="font-hanzi text-4xl font-extrabold sm:text-5xl">
                              {sy.hanzi}
                            </span>
                            <span className="mt-0.5 font-mono-code text-xs font-bold">
                              {sy.pinyin}
                            </span>
                            <span className="mt-0.5 text-[10px] font-extrabold">{sy.score}%</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      <p lang="zh-Hans" className="font-hanzi text-3xl font-extrabold leading-snug tracking-wide text-[#181A1F] sm:text-5xl">
                        {selectedSentence.hanzi}
                      </p>
                      <p className="mt-1.5 font-mono-code text-base font-bold text-[#1E3A5F] sm:text-lg">
                        {selectedSentence.pinyin}
                      </p>
                    </>
                  )}
                  <p className="vi-text mt-1.5 text-sm font-bold text-[#0F8B6D] sm:text-base">
                    {selectedSentence.vietnamese}
                  </p>
                  <p className="vi-text mx-auto mt-1.5 line-clamp-2 max-w-md text-xs text-[#5A616E]">
                    💡 {selectedSentence.focusTip}
                  </p>
                </div>

                {isRecording && (
                  <div className="mb-4 rounded-2xl border border-[#D93829]/25 bg-[#FDECEB]/60 p-3.5">
                    <div className="flex h-12 items-end justify-center gap-1" aria-hidden="true">
                      {liveBars.map((val, idx) => (
                        <span
                          key={idx}
                          className="w-2 rounded-full bg-[#D93829]"
                          style={{ height: `${val}%` }}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-center text-xs font-bold text-[#B42619]">
                      Đang lắng nghe… {liveTranscript && <span lang="zh-Hans">“{liveTranscript}”</span>}
                    </p>
                  </div>
                )}

                {/* Bottom ELSA Speak 3 Circular Action Buttons (Nghe 1.0x · 🎙️ Nói ngay · Chậm 0.7x) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-6">
                    <button
                      type="button"
                      onClick={() => void speakChinese(selectedSentence.hanzi, 1.0, voiceGender)}
                      aria-label="Nghe mẫu tốc độ chuẩn 1.0x"
                      className="btn-3d btn-3d-white flex h-14 w-14 flex-col items-center justify-center rounded-full text-[#181A1F]"
                    >
                      <Volume2 className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
                      <span className="text-[10px] font-extrabold">1.0x</span>
                    </button>

                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={() => void startRecording()}
                        aria-label="Nhấn để nói và chấm điểm phát âm"
                        className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#4F46E5] to-[#06B6D4] text-white shadow-xl shadow-[#4F46E5]/30 transition active:scale-95"
                      >
                        <Mic className="h-8 w-8" aria-hidden="true" />
                        <span className="mt-0.5 text-[10px] font-extrabold">NÓI</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopAndEvaluate}
                        aria-label="Dừng ghi âm và chấm điểm ngay"
                        className="mic-pulse flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#E11D48] text-white shadow-xl transition active:scale-95"
                      >
                        <MicOff className="h-8 w-8" aria-hidden="true" />
                        <span className="mt-0.5 text-[10px] font-extrabold">DỪNG</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void speakChinese(selectedSentence.hanzi, 0.7, voiceGender)}
                      aria-label="Nghe chậm 0.7x"
                      className="btn-3d btn-3d-white flex h-14 w-14 flex-col items-center justify-center rounded-full text-[#181A1F]"
                    >
                      <Volume2 className="h-5 w-5 text-[#0F8B6D]" aria-hidden="true" />
                      <span className="text-[10px] font-extrabold">0.7x</span>
                    </button>
                  </div>

                  {/* Quick Sentence Stepper + Demo Score */}
                  <div className="flex items-center justify-between gap-2 border-t border-black/8 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = filteredSentences.findIndex((s) => s.id === selectedSentence.id);
                        const prev = filteredSentences[(idx - 1 + filteredSentences.length) % filteredSentences.length];
                        if (prev) {
                          setSelectedSentence(prev);
                          setResult(null);
                          setMicError("");
                        }
                      }}
                      className="rounded-xl border border-black/10 bg-[#FAF8F4] px-3 py-2 text-xs font-extrabold text-[#181A1F]"
                    >
                      ← Câu trước
                    </button>

                    <button
                      type="button"
                      onClick={handleDemoEvaluate}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#FDF3E3] px-3 py-2 text-xs font-extrabold text-[#9A5511]"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Chấm mẫu
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = filteredSentences.findIndex((s) => s.id === selectedSentence.id);
                        const next = filteredSentences[(idx + 1) % filteredSentences.length];
                        if (next) {
                          setSelectedSentence(next);
                          setResult(null);
                          setMicError("");
                        }
                      }}
                      className="rounded-xl bg-[#181A1F] px-3 py-2 text-xs font-extrabold text-white"
                    >
                      Câu tiếp →
                    </button>
                  </div>
                </div>

{!recognitionAvailable && (
                  <p
                    role="note"
                    className="mt-2 rounded-2xl border border-[#4F46E5]/20 bg-[#EEF0FF] px-3 py-2 text-xs font-semibold text-[#2E2A9C]"
                  >
                    Trình duyệt này không nhận dạng được lời nói (thường gặp ở Firefox). Bạn vẫn đọc và thu âm được: mình chấm
                    đường thanh điệu và cho bạn nghe lại giọng mình. Muốn chấm cả việc đọc đúng âm, hãy mở bằng Chrome hoặc Safari mới.
                  </p>
                )}
                {micError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-2xl border border-[#D9821E]/35 bg-[#FDF3E3] px-4 py-3 text-xs font-medium text-[#8E4F0E]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>{micError}</p>
                  </div>
                )}
              </div>

              {result && renderResultCard()}
            </section>
          </div>
        </div>
      )}
    </div>
  );

  function renderResultCard() {
    if (!result) return null;
    return (
      <div className="studio-card space-y-6 rounded-3xl p-6 sm:p-8" aria-live="polite">
        <div className="grid items-center gap-6 sm:grid-cols-12">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-[#FAF8F4] p-5 text-center sm:col-span-4">
            <ScoreRing
              score={result.overallScore}
              size={112}
              strokeWidth={10}
              label="ĐIỂM TỔNG"
            />
            <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#5A616E]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#0F8B6D]" aria-hidden="true" />
              {result.evaluatedBy === "sample-demo"
                ? "Chấm mẫu · không tính điểm"
                : result.pitchOnly
                  ? "Chấm theo thanh điệu"
                  : "Thu từ Micro"}
            </span>
            {result.transcript && (
              <p className="mt-1.5 rounded-xl bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] ring-1 ring-black/6">
                Máy nghe: <span lang="zh-Hans" className="font-hanzi font-bold text-[#181A1F]">{result.transcript}</span>
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => void speakChinese(activeTargetSentence.hanzi, 1.0, voiceGender)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#4338CA] ring-1 ring-black/10"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Mẫu 1.0x
              </button>
              <button
                type="button"
                onClick={() => void speakChinese(activeTargetSentence.hanzi, 0.7, voiceGender)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#0B6650] ring-1 ring-black/10"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Chậm 0.7x
              </button>
              {recordedAudioUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const a = new Audio(recordedAudioUrl);
                    void a.play().catch(() => undefined);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-[#181A1F] px-3 py-1.5 text-[11px] font-extrabold text-white"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  Giọng bạn
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:col-span-8">
            {(result.pitchOnly
              ? [
                  { label: "Thanh điệu (Tones)", value: result.toneScore },
                  { label: "Ngữ điệu (Intonation)", value: result.intonationScore },
                ]
              : [
                  { label: "Thanh điệu (Tones)", value: result.toneScore },
                  { label: "Phát âm (Articulation)", value: result.articulationScore },
                  { label: "Độ trôi chảy (Fluency)", value: result.fluencyScore },
                  { label: "Ngữ điệu (Intonation)", value: result.intonationScore },
                ]
            ).map((metric) => (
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

        {/* Clickable Syllables */}
        <div>
          <h3 className="mb-3 text-sm font-extrabold text-[#181A1F]">
            Phân tích từng âm tiết (bấm từng chữ xem mẹo sửa)
          </h3>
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
                  className={`flex min-w-[70px] flex-col items-center rounded-2xl border-2 px-2.5 py-2 transition ${st.card} ${
                    isActive ? "scale-105 ring-2 ring-[#181A1F] ring-offset-2" : "hover:opacity-90"
                  }`}
                >
                  <span lang="zh-Hans" className="font-hanzi text-2xl font-bold leading-none">
                    {syl.hanzi}
                  </span>
                  <span className="mt-1 font-mono-code text-xs font-semibold">{syl.pinyin}</span>
                  <span className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
                    {syl.score}%
                  </span>
                </button>
              );
            })}
          </div>

          {activeSyllable && (
            <div className="mt-4 rounded-2xl border border-black/10 bg-[#FAF8F4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span lang="zh-Hans" className="flex h-11 w-11 items-center justify-center rounded-xl bg-white font-hanzi text-2xl font-bold text-[#181A1F] shadow-sm">
                    {activeSyllable.hanzi}
                  </span>
                  <div>
                    <p className="font-mono-code text-sm font-bold text-[#181A1F]">
                      {activeSyllable.pinyin} · Thanh {activeSyllable.tone === 5 ? "nhẹ" : activeSyllable.tone}
                    </p>
                    <p className="text-xs text-[#464D59]">{activeSyllable.feedback}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void speakChinese(activeSyllable.hanzi, 0.78, voiceGender)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#181A1F] ring-1 ring-black/10 hover:bg-[#F3EEE5]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                  Nghe âm này
                </button>
              </div>
              <p className="mt-2.5 rounded-xl bg-white px-3 py-2 text-xs text-[#181A1F]">
                <strong className="font-bold text-[#0F8B6D]">Mẹo khẩu hình: </strong>
                {activeSyllable.vnTip}
              </p>
            </div>
          )}
        </div>

        {/* Pitch Contour Overlay */}
        <figure className="rounded-2xl border border-black/8 bg-[#FAF8F4] p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="uppercase tracking-wider text-[#181A1F]">
              Đường thanh điệu (Thang Chao 1–5)
            </span>
            <div className="flex items-center gap-4">
              <span className="text-[#0F8B6D]">--- Chuẩn bản xứ</span>
              <span className="text-[#D93829]">— Giọng của bạn</span>
            </div>
          </div>
          <svg viewBox="0 0 600 170" className="h-40 w-full overflow-visible" role="img" aria-label="Biểu đồ thanh điệu">
            {[5, 4, 3, 2, 1].map((level) => {
              const y = 18 + ((5 - level) / 4) * (170 - 36);
              return (
                <g key={level}>
                  <line x1={24} y1={y} x2={580} y2={y} stroke="rgba(24,26,31,0.08)" strokeWidth={1} />
                  <text x={8} y={y + 4} fontSize="10" fill="#5A616E">
                    {level}
                  </text>
                </g>
              );
            })}
            <polyline fill="none" stroke="#0F8B6D" strokeWidth={3} strokeDasharray="6 4" points={targetPoly} />
            <polyline fill="none" stroke="#D93829" strokeWidth={3} points={userPoly} />
          </svg>
        </figure>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E6F5F0]/75 p-4 text-xs text-[#0B6650]">
          <p className="font-semibold">
            {result.coachAdvice}
            {serverTip ? ` · ${serverTip}` : ""}
          </p>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 font-bold text-[#181A1F] ring-1 ring-black/10"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Thử lại
          </button>
        </div>
      </div>
    );
  }
}
