import { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import { ROLEPLAY_SCENARIOS } from "../../shared/curriculum";
import type { RoleplayMessage, RoleplayScenario } from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";

interface RoleplayTutorProps {
  onTurnCompleted?: () => void;
}

interface SpeechAlt {
  transcript: string;
}

interface SpeechEvt extends Event {
  results: {
    length: number;
    [index: number]: { [index: number]: SpeechAlt };
  };
}

interface SpeechRec extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechEvt) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecCtor = new () => SpeechRec;

interface WindowSpeech extends Window {
  SpeechRecognition?: SpeechRecCtor;
  webkitSpeechRecognition?: SpeechRecCtor;
}

interface RoleplayApiResponse {
  reply?: {
    hanzi: string;
    pinyin: string;
    vi: string;
  };
  coaching?: RoleplayMessage["coaching"];
}

function makeOpeningMessage(scenario: RoleplayScenario): RoleplayMessage {
  return {
    id: crypto.randomUUID(),
    role: "ai",
    hanzi: scenario.openingLine.hanzi,
    pinyin: scenario.openingLine.pinyin,
    vi: scenario.openingLine.vi,
    timestamp: Date.now(),
  };
}

export default function RoleplayTutor({ onTurnCompleted }: RoleplayTutorProps) {
  const [selectedScenario, setSelectedScenario] = useState<RoleplayScenario>(
    ROLEPLAY_SCENARIOS[0]
  );
  const [messages, setMessages] = useState<RoleplayMessage[]>(() => [
    makeOpeningMessage(ROLEPLAY_SCENARIOS[0]),
  ]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showVi, setShowVi] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const recognitionRef = useRef<SpeechRec | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  const selectScenario = (scenario: RoleplayScenario) => {
    setSelectedScenario(scenario);
    setMessages([makeOpeningMessage(scenario)]);
    setInputText("");
    setIsLoading(false);
  };

  const resetConversation = () => {
    setMessages([makeOpeningMessage(selectedScenario)]);
    setInputText("");
  };

  const toggleMic = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      setIsListening(false);
      return;
    }

    const win = window as WindowSpeech;
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = "zh-CN";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const spoken = event.results[0]?.[0]?.transcript ?? "";
      if (spoken) {
        setInputText((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    try {
      rec.start();
      recognitionRef.current = rec;
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || isLoading) return;

    const userMsgId = crypto.randomUUID();
    const userMsg: RoleplayMessage = {
      id: userMsgId,
      role: "user",
      hanzi: text,
      timestamp: Date.now(),
    };

    const userTurnCount = messages.filter((m) => m.role === "user").length + 1;
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);

    try {
      const resp = await fetch("/api/roleplay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: selectedScenario.id,
          userText: text,
          turnCount: userTurnCount,
        }),
      });

      if (!resp.ok) throw new Error("API error");
      const data = (await resp.json()) as RoleplayApiResponse;

      setMessages((prev) => {
        const withCoaching = prev.map((m) =>
          m.id === userMsgId && data.coaching ? { ...m, coaching: data.coaching } : m
        );
        const aiMsg: RoleplayMessage = {
          id: crypto.randomUUID(),
          role: "ai",
          hanzi: data.reply?.hanzi ?? "很好！我们继续练习吧。",
          pinyin: data.reply?.pinyin ?? "Hěn hǎo! Wǒmen jìxù liànxí ba.",
          vi: data.reply?.vi ?? "Rất tốt! Chúng ta luyện tiếp nhé.",
          timestamp: Date.now(),
        };
        return [...withCoaching, aiMsg];
      });
    } catch {
      const fallbackReply: RoleplayMessage = {
        id: crypto.randomUUID(),
        role: "ai",
        hanzi: "说得很好！可以再多说一点吗？",
        pinyin: "Shuō de hěn hǎo! Kěyǐ zài duō shuō yìdiǎn ma?",
        vi: "Bạn nói tốt lắm! Có thể nói thêm một chút nữa không?",
        timestamp: Date.now(),
      };
      setMessages((prev) =>
        [
          ...prev.map((m) =>
            m.id === userMsgId
              ? {
                  ...m,
                  coaching: {
                    score: 86,
                    naturalnessTip: "Câu phản hồi tự nhiên! Bạn có thể thêm 请 (làm ơn) hoặc 谢谢 (cảm ơn) để lịch sự hơn.",
                  },
                }
              : m
          ),
          fallbackReply,
        ]
      );
    } finally {
      setIsLoading(false);
      onTurnCompleted?.();
    }
  };

  const hasSpeechApi =
    typeof window !== "undefined" &&
    Boolean((window as WindowSpeech).SpeechRecognition || (window as WindowSpeech).webkitSpeechRecognition);

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          ELSA AI Roleplay · Hội Thoại Thực Chiến
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
          Luyện Giao Tiếp Tiếng Trung Theo Tình Huống
        </h1>
        <p className="mt-1 text-sm text-[#5A616E]">
          Đóng vai nói chuyện trực tiếp với nhân vật bản xứ, nhận chấm điểm tự nhiên &amp; gợi ý sửa câu tức thì qua Cloudflare Workers API.
        </p>
      </div>

      {/* Scenario Picker */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLEPLAY_SCENARIOS.map((sc) => {
          const isSelected = sc.id === selectedScenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => selectScenario(sc)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                isSelected
                  ? "border-[#D93829] bg-white shadow-sm ring-1 ring-[#D93829]/25"
                  : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xl" aria-hidden="true">
                  {sc.icon}
                </span>
                <span className="rounded-md bg-[#F3EEE5] px-2 py-0.5 text-[10px] font-bold text-[#1E3A5F]">
                  HSK {sc.hsk}
                </span>
              </div>
              <p className="mt-2 text-xs font-extrabold text-[#181A1F]">{sc.title}</p>
              <p className="mt-0.5 text-[11px] text-[#5A616E]">{sc.personaName}</p>
            </button>
          );
        })}
      </div>

      {/* Chat Workspace */}
      <section className="studio-card overflow-hidden rounded-3xl">
        {/* Persona Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/8 bg-[#FAF8F4] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-xl shadow-sm ring-1 ring-black/8"
              aria-hidden="true"
            >
              {selectedScenario.icon}
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#181A1F]">
                {selectedScenario.personaName}
              </h2>
              <p className="text-xs text-[#5A616E]">
                {selectedScenario.personaRole} · {selectedScenario.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={showPinyin}
              onClick={() => setShowPinyin((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
            >
              {showPinyin ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
              Pinyin
            </button>
            <button
              type="button"
              aria-pressed={showVi}
              onClick={() => setShowVi((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#464D59] hover:text-[#181A1F]"
            >
              {showVi ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
              Dịch Việt
            </button>
            <button
              type="button"
              onClick={resetConversation}
              className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#D93829] hover:bg-[#FDECEB]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Làm lại
            </button>
          </div>
        </div>

        {/* Message List */}
        <div
          aria-live="polite"
          className="h-[380px] space-y-4 overflow-y-auto bg-white p-5"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                    isUser
                      ? "bg-[#181A1F] text-white"
                      : "border border-black/8 bg-[#FAF8F4] text-[#181A1F]"
                  }`}
                >
                  <p lang="zh-Hans" className="font-hanzi text-lg font-bold leading-snug">
                    {msg.hanzi}
                  </p>
                  {showPinyin && msg.pinyin && (
                    <p
                      className={`mt-1 font-mono-code text-xs ${
                        isUser ? "text-white/80" : "text-[#1E3A5F]"
                      }`}
                    >
                      {msg.pinyin}
                    </p>
                  )}
                  {showVi && msg.vi && (
                    <p
                      className={`mt-1 text-xs ${
                        isUser ? "text-white/75" : "text-[#5A616E]"
                      }`}
                    >
                      {msg.vi}
                    </p>
                  )}

                  {!isUser && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void speakChinese(msg.hanzi, 0.95)}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#181A1F] ring-1 ring-black/8 hover:bg-[#F3EEE5]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
                        Nghe
                      </button>
                      <button
                        type="button"
                        onClick={() => void speakChinese(msg.hanzi, 0.7)}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F8B6D] ring-1 ring-black/8 hover:bg-[#E6F5F0]"
                      >
                        Chậm 0.7x
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline ELSA Coaching Badge for User Turn */}
                {isUser && msg.coaching && (
                  <div className="mt-1.5 max-w-[85%] rounded-2xl border border-[#0F8B6D]/25 bg-[#E6F5F0] px-3.5 py-2 text-xs text-[#0B6650] sm:max-w-[75%]">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Góp ý ELSA AI
                      </span>
                      <span className="rounded-full bg-[#0F8B6D] px-2 py-0.5 text-[11px] text-white">
                        {msg.coaching.score}/100
                      </span>
                    </div>
                    <p className="mt-1 text-[#181A1F]">{msg.coaching.naturalnessTip}</p>
                    {msg.coaching.correctedHanzi && (
                      <p className="mt-1 font-medium text-[#1E3A5F]">
                        Cách nói tự nhiên hơn:{" "}
                        <span lang="zh-Hans" className="font-hanzi font-bold">
                          {msg.coaching.correctedHanzi}
                        </span>{" "}
                        {msg.coaching.correctedPinyin && (
                          <span className="font-mono-code">({msg.coaching.correctedPinyin})</span>
                        )}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="inline-flex items-center gap-2 rounded-2xl border border-black/8 bg-[#FAF8F4] px-4 py-2.5 text-xs font-semibold text-[#5A616E]">
              {selectedScenario.personaName} đang trả lời...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggested Replies */}
        <div className="border-t border-black/8 bg-[#FAF8F4]/70 px-5 py-3">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5A616E]">
            <Sparkles className="h-3.5 w-3.5 text-[#D9821E]" aria-hidden="true" />
            Gợi ý câu nói nhanh (bấm để gửi ngay)
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {selectedScenario.suggestedReplies.map((reply, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => void sendMessage(reply.hanzi)}
                disabled={isLoading}
                className="shrink-0 rounded-2xl border border-black/10 bg-white px-3.5 py-2 text-left transition hover:border-[#D93829] disabled:opacity-50"
              >
                <p lang="zh-Hans" className="font-hanzi text-sm font-bold text-[#181A1F]">
                  {reply.hanzi}
                </p>
                {showPinyin && (
                  <p className="font-mono-code text-[11px] text-[#1E3A5F]">{reply.pinyin}</p>
                )}
                {showVi && <p className="text-[11px] text-[#5A616E]">{reply.vi}</p>}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex items-center gap-2 border-t border-black/8 bg-white p-4"
        >
          <label htmlFor="roleplay-input" className="visually-hidden">
            Nhập câu tiếng Trung hoặc Pinyin để trả lời
          </label>
          <input
            id="roleplay-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Nói qua micro hoặc gõ tiếng Trung / Pinyin..."
            className="flex-1 rounded-2xl border border-black/15 bg-[#FAF8F4] px-4 py-3 text-sm text-[#181A1F] outline-none focus:border-[#D93829]"
          />

          {hasSpeechApi && (
            <button
              type="button"
              onClick={toggleMic}
              aria-label={isListening ? "Dừng thu âm giọng nói" : "Nói tiếng Trung qua micro"}
              className={`rounded-2xl p-3 transition ${
                isListening
                  ? "bg-[#D93829] text-white"
                  : "border border-black/12 bg-[#FAF8F4] text-[#181A1F] hover:bg-[#F3EEE5]"
              }`}
            >
              {isListening ? (
                <MicOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            aria-label="Gửi tin nhắn"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[#D93829] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#B42619] disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Gửi
          </button>
        </form>
      </section>
    </div>
  );
}
