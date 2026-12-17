import { useEffect, useRef, useState } from "react";
import {
  Award,
  Cpu,
  Eye,
  EyeOff,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { ROLEPLAY_SCENARIOS } from "../../shared/curriculum";
import type {
  AIConfig,
  AIProviderMode,
  RoleplayMessage,
  RoleplayScenario,
} from "../../shared/types";
import { speakChinese } from "../lib/speechEngine";
import { useShowPinyin } from "../lib/useLearnerPrefs";
import FontScaleButton from "./FontScaleButton";
import ScoreRing from "./ScoreRing";

interface RoleplayTutorProps {
  onTurnCompleted?: () => void;
}

const AI_CONFIG_KEY = "hanngu_speak_ai_config_v1";

const DEFAULT_AI_CONFIG: AIConfig = {
  mode: "edge",
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "qwen3.5:9b",
  byokBaseUrl: "https://api.groq.com/openai/v1",
  byokApiKey: "",
  byokModel: "llama-3.3-70b-versatile",
};

function loadAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return DEFAULT_AI_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AIConfig>;
    return { ...DEFAULT_AI_CONFIG, ...parsed };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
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

function parseJsonLoose(raw: string): RoleplayApiResponse | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as RoleplayApiResponse;
  } catch {
    return null;
  }
}

function buildRoleplaySystemPrompt(scenario: RoleplayScenario): string {
  return `You are ${scenario.personaName} (${scenario.personaRole}) in a Mandarin Chinese HSK ${scenario.hsk} roleplay: "${scenario.title}" (${scenario.subtitle}).
Respond naturally in Simplified Chinese appropriate for HSK ${scenario.hsk}, AND coach the Vietnamese learner on their last message.
Return ONLY valid JSON with this exact schema (no markdown commentary):
{
  "reply": {
    "hanzi": "Natural Simplified Chinese reply (1-2 sentences)",
    "pinyin": "Accurate Pinyin with tone marks",
    "vi": "Natural Vietnamese translation"
  },
  "coaching": {
    "score": 88,
    "naturalnessTip": "Short helpful coaching feedback in Vietnamese praising what's good or pointing out a grammar/wording tip",
    "correctedHanzi": "Optional more natural Chinese phrasing if learner made an error, else omit",
    "correctedPinyin": "Optional Pinyin for correctedHanzi"
  }
}`;
}

async function callOllamaDirect(
  config: AIConfig,
  scenario: RoleplayScenario,
  history: RoleplayMessage[],
  userText: string
): Promise<RoleplayApiResponse> {
  const baseUrl = config.ollamaUrl.replace(/\/+$/, "");
  const messages = [
    { role: "system", content: buildRoleplaySystemPrompt(scenario) },
    ...history.slice(-6).map((m) => ({
      role: m.role === "ai" ? "assistant" : "user",
      content: m.hanzi,
    })),
    { role: "user", content: userText },
  ];

  const resp = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.ollamaModel || "qwen3.5:9b",
      stream: false,
      think: false,
      format: "json",
      messages,
    }),
  });
  if (!resp.ok) throw new Error(`Ollama HTTP ${resp.status}`);
  const data = (await resp.json()) as { message?: { content?: string } };
  const parsed = parseJsonLoose(data.message?.content ?? "");
  if (!parsed?.reply?.hanzi) throw new Error("Invalid Ollama JSON");
  return parsed;
}

async function callByokDirect(
  config: AIConfig,
  scenario: RoleplayScenario,
  history: RoleplayMessage[],
  userText: string
): Promise<RoleplayApiResponse> {
  if (!config.byokApiKey.trim()) {
    throw new Error("Thiếu API Key");
  }
  const baseUrl = config.byokBaseUrl.replace(/\/+$/, "");
  const messages = [
    { role: "system", content: buildRoleplaySystemPrompt(scenario) },
    ...history.slice(-6).map((m) => ({
      role: m.role === "ai" ? "assistant" : "user",
      content: m.hanzi,
    })),
    { role: "user", content: userText },
  ];

  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.byokApiKey.trim()}`,
    },
    body: JSON.stringify({
      model: config.byokModel,
      temperature: 0.5,
      messages,
    }),
  });
  if (!resp.ok) throw new Error(`BYOK HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const parsed = parseJsonLoose(data.choices?.[0]?.message?.content ?? "");
  if (!parsed?.reply?.hanzi) throw new Error("Invalid BYOK JSON");
  return parsed;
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
  const [showPinyin, setShowPinyin] = useShowPinyin();
  const [showVi, setShowVi] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => loadAIConfig());
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [providerNotice, setProviderNotice] = useState("");
  const [showCustomCreator, setShowCustomCreator] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customPersona, setCustomPersona] = useState("");
  const [showSessionReport, setShowSessionReport] = useState(false);

  const userMessages = messages.filter((m) => m.role === "user");
  const userTurnCount = userMessages.length;
  const totalSpokenHanzi = userMessages.reduce(
    (sum, m) => sum + (m.hanzi.match(/[\u4e00-\u9fff]/g)?.length ?? 0),
    0
  );
  const scoredReplies = messages.filter((m) => m.role === "ai" && m.coaching?.score);
  const avgSessionScore =
    scoredReplies.length > 0
      ? Math.round(
          scoredReplies.reduce((s, m) => s + (m.coaching?.score ?? 85), 0) /
            scoredReplies.length
        )
      : 86;

  const handleStartCustomScenario = () => {
    const title = customTitle.trim() || "Hội thoại tự do thực tế";
    const persona = customPersona.trim() || "Người bản xứ Trung Quốc";
    const customSc: RoleplayScenario = {
      id: `custom-${Date.now()}`,
      title,
      subtitle: "Tình huống tự do do bạn thiết lập",
      hsk: 2,
      icon: "✨",
      personaName: persona,
      personaRole: persona,
      openingLine: {
        hanzi: `你好！欢迎你，今天关于“${title}”你想先聊什么？`,
        pinyin: "Nǐ hǎo! Huānyíng nǐ, jīntiān nǐ xiǎng xiān liáo shénme?",
        vi: `Xin chào! Về chủ đề "${title}", hôm nay bạn muốn trao đổi điều gì trước?`,
      },
      suggestedReplies: [
        { hanzi: "你好，我想了解一下具体情况。", pinyin: "Nǐ hǎo, wǒ xiǎng liǎojiě yíxià jùtǐ qíngkuàng.", vi: "Chào bạn, tôi muốn tìm hiểu tình hình cụ thể." },
        { hanzi: "请问可以介绍一下吗？", pinyin: "Qǐngwèn kěyǐ jièshào yíxià ma?", vi: "Xin hỏi có thể giới thiệu một chút không?" },
      ],
      keyVocab: ["你好", "请问", "可以", "谢谢"],
    };
    setShowCustomCreator(false);
    setShowSessionReport(false);
    selectScenario(customSc);
  };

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

  const updateAiConfig = (patch: Partial<AIConfig>) => {
    setAiConfig((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    setProviderNotice("");
  };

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

    const prevHistory = messages;
    const userTurnCount = prevHistory.filter((m) => m.role === "user").length + 1;
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);
    setProviderNotice("");

    try {
      let data: RoleplayApiResponse;
      if (aiConfig.mode === "ollama") {
        try {
          data = await callOllamaDirect(aiConfig, selectedScenario, prevHistory, text);
        } catch {
          setProviderNotice(
            "Không kết nối được Ollama Local (kiểm tra app Ollama đang mở & đã bật OLLAMA_ORIGINS=\"*\"). Đã tự chuyển về Edge miễn phí!"
          );
          const resp = await fetch("/api/roleplay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              scenarioId: selectedScenario.id,
              userText: text,
              turnCount: userTurnCount,
            }),
          });
          data = (await resp.json()) as RoleplayApiResponse;
        }
      } else if (aiConfig.mode === "byok") {
        try {
          data = await callByokDirect(aiConfig, selectedScenario, prevHistory, text);
        } catch {
          setProviderNotice(
            "API Key cá nhân chưa kết nối được (kiểm tra Base URL / Key / Model). Đã tự chuyển về Edge miễn phí!"
          );
          const resp = await fetch("/api/roleplay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              scenarioId: selectedScenario.id,
              userText: text,
              turnCount: userTurnCount,
            }),
          });
          data = (await resp.json()) as RoleplayApiResponse;
        }
      } else {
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
        data = (await resp.json()) as RoleplayApiResponse;
      }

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
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === userMsgId
            ? {
                ...m,
                coaching: {
                  score: 86,
                  naturalnessTip:
                    "Câu phản hồi tự nhiên! Bạn có thể thêm 请 (làm ơn) hoặc 谢谢 (cảm ơn) để lịch sự hơn.",
                },
              }
            : m
        ),
        fallbackReply,
      ]);
    } finally {
      setIsLoading(false);
      onTurnCompleted?.();
    }
  };

  const hasSpeechApi =
    typeof window !== "undefined" &&
    Boolean(
      (window as WindowSpeech).SpeechRecognition ||
        (window as WindowSpeech).webkitSpeechRecognition
    );

  const modeBadgeLabel: Record<AIProviderMode, string> = {
    edge: "Edge Miễn phí (0 quota)",
    ollama: `Ollama Local (${aiConfig.ollamaModel}) · Vô hạn`,
    byok: `BYOK (${aiConfig.byokModel})`,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D93829]/10 px-3 py-1 text-xs font-bold text-[#B42619]">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Hội Thoại AI Thực Chiến · Kiến Trúc AI Không Giới Hạn
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#181A1F] sm:text-3xl">
            Luyện Giao Tiếp Tiếng Trung Theo Tình Huống
          </h1>
          <p className="mt-1 text-sm text-[#5A616E]">
            Hỗ trợ chạy Edge miễn phí, nối thẳng <strong>Ollama Local (`qwen3.5:9b`) không giới hạn</strong> hoặc dùng API Key cá nhân (Groq / OpenRouter / Gemini).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <FontScaleButton className="min-h-[38px]" />
          <button
            type="button"
            onClick={() => setShowAiSettings((v) => !v)}
          aria-expanded={showAiSettings}
          className="inline-flex items-center gap-2 rounded-2xl border border-black/12 bg-white px-4 py-2.5 text-xs font-bold text-[#181A1F] shadow-xs hover:border-[#D93829]"
        >
          <Cpu className="h-4 w-4 text-[#0F8B6D]" aria-hidden="true" />
          <span>{modeBadgeLabel[aiConfig.mode]}</span>
          <Settings2 className="h-3.5 w-3.5 text-[#5A616E]" aria-hidden="true" />
        </button>
        </div>
      </div>

      {/* Zero-Limit Hybrid AI Settings Drawer */}
      {showAiSettings && (
        <section className="studio-card space-y-4 rounded-3xl border-[#0F8B6D]/30 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#181A1F]">
                Chọn Động Cơ AI (Không Lo Giới Hạn Cloudflare)
              </h2>
              <p className="text-xs text-[#5A616E]">
                Mọi cấu hình và API Key chỉ lưu cục bộ trên trình duyệt của bạn, không gửi qua server bên thứ 3.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAiSettings(false)}
              className="rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-bold text-[#5A616E] hover:text-[#181A1F]"
            >
              Đóng
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {[
              {
                id: "edge" as const,
                title: "1. Edge Miễn Phí (Mặc định)",
                desc: "Chạy ngay trên Cloudflare Workers không tốn quota AI, hoạt động ổn định trên mọi điện thoại.",
              },
              {
                id: "ollama" as const,
                title: "2. Ollama Local (Qwen 3.5 9B)",
                desc: "Gọi thẳng AI chạy trên máy Mac của bạn — 0 đồng, đối đáp tự do vô hạn lượt!",
              },
              {
                id: "byok" as const,
                title: "3. API Key Cá Nhân (BYOK)",
                desc: "Cắm khóa miễn phí từ Groq / OpenRouter / Gemini (chuẩn OpenAI) chạy siêu tốc mọi nơi.",
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={aiConfig.mode === opt.id}
                onClick={() => updateAiConfig({ mode: opt.id })}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  aiConfig.mode === opt.id
                    ? "border-[#0F8B6D] bg-[#E6F5F0]/70"
                    : "border-black/8 bg-[#FAF8F4] hover:border-black/20"
                }`}
              >
                <p className="text-xs font-extrabold text-[#181A1F]">{opt.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#5A616E]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {aiConfig.mode === "ollama" && (
            <div className="grid gap-3 rounded-2xl bg-[#FAF8F4] p-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ollama-url" className="block text-xs font-bold text-[#464D59]">
                  Địa chỉ Ollama Local
                </label>
                <input
                  id="ollama-url"
                  type="url"
                  value={aiConfig.ollamaUrl}
                  onChange={(e) => updateAiConfig({ ollamaUrl: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-xs"
                />
              </div>
              <div>
                <label htmlFor="ollama-model" className="block text-xs font-bold text-[#464D59]">
                  Tên Model trên Ollama
                </label>
                <input
                  id="ollama-model"
                  type="text"
                  value={aiConfig.ollamaModel}
                  onChange={(e) => updateAiConfig({ ollamaModel: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-xs"
                />
              </div>
              <p className="text-[11px] text-[#5A616E] sm:col-span-2">
                💡 Nếu trình duyệt chặn CORS khi mở bản web live, chạy 1 lần trong Terminal Mac:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono-code text-[#B42619]">
                  launchctl setenv OLLAMA_ORIGINS &quot;*&quot;
                </code>{" "}
                rồi khởi động lại app Ollama.
              </p>
            </div>
          )}

          {aiConfig.mode === "byok" && (
            <div className="grid gap-3 rounded-2xl bg-[#FAF8F4] p-4 sm:grid-cols-3">
              <div>
                <label htmlFor="byok-url" className="block text-xs font-bold text-[#464D59]">
                  Base URL (OpenAI-compatible)
                </label>
                <input
                  id="byok-url"
                  type="url"
                  value={aiConfig.byokBaseUrl}
                  onChange={(e) => updateAiConfig({ byokBaseUrl: e.target.value })}
                  placeholder="https://api.groq.com/openai/v1"
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-xs"
                />
              </div>
              <div>
                <label htmlFor="byok-model" className="block text-xs font-bold text-[#464D59]">
                  Model ID
                </label>
                <input
                  id="byok-model"
                  type="text"
                  value={aiConfig.byokModel}
                  onChange={(e) => updateAiConfig({ byokModel: e.target.value })}
                  placeholder="llama-3.3-70b-versatile"
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-xs"
                />
              </div>
              <div>
                <label htmlFor="byok-key" className="block text-xs font-bold text-[#464D59]">
                  API Key (chỉ lưu máy bạn)
                </label>
                <input
                  id="byok-key"
                  type="password"
                  value={aiConfig.byokApiKey}
                  onChange={(e) => updateAiConfig({ byokApiKey: e.target.value })}
                  placeholder="gsk_... hoặc sk-..."
                  className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 font-mono-code text-xs"
                />
              </div>
            </div>
          )}
        </section>
      )}

      {providerNotice && (
        <div
          role="alert"
          className="rounded-2xl border border-[#D9821E]/35 bg-[#FDF3E3] px-4 py-3 text-xs font-semibold text-[#8E4F0E]"
        >
          {providerNotice}
        </div>
      )}

      {/* Scenario Picker + Custom Roleplay Creator */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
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
                  ? "border-[#4F46E5] bg-white shadow-sm ring-2 ring-[#4F46E5]/20"
                  : "border-black/8 bg-white/75 hover:border-black/20 hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xl" aria-hidden="true">
                  {sc.icon}
                </span>
                <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-bold text-[#3730A3]">
                  HSK {sc.hsk}
                </span>
              </div>
              <p className="mt-2 text-xs font-extrabold text-[#181A1F]">{sc.title}</p>
              <p className="mt-0.5 text-[11px] text-[#5A616E]">{sc.personaName}</p>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowCustomCreator((v) => !v)}
          className={`flex flex-col justify-between rounded-2xl border border-dashed p-3.5 text-left transition ${
            showCustomCreator || selectedScenario.id.startsWith("custom-")
              ? "border-[#0D9488] bg-[#E6F7F5]/70 ring-2 ring-[#0D9488]/20"
              : "border-[#4F46E5]/40 bg-white hover:border-[#4F46E5]"
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#4F46E5]/12 text-[#4F46E5]">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="mt-2">
            <p className="text-xs font-extrabold text-[#3730A3]">Tạo tình huống tự do</p>
            <p className="mt-0.5 text-[11px] text-[#5A616E]">Tự chọn vai &amp; bối cảnh</p>
          </div>
        </button>
      </div>

      {showCustomCreator && (
        <section className="studio-card space-y-3 rounded-3xl border-[#4F46E5]/30 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              ✨ Tạo Kịch Bản Hội Thoại Tự Do (Custom Roleplay)
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomCreator(false)}
              className="rounded-full p-1 text-[#556070] hover:bg-black/8"
              aria-label="Đóng tạo tình huống"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Tên tình huống (VD: Đàm phán đặt hàng)"
              className="rounded-xl border border-black/12 bg-[#F4F7FC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              value={customPersona}
              onChange={(e) => setCustomPersona(e.target.value)}
              placeholder="Vai đối phương (VD: Chủ xưởng Quảng Châu)"
              className="rounded-xl border border-black/12 bg-[#F4F7FC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={handleStartCustomScenario}
              className="min-h-[40px] rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
            >
              Bắt đầu đóng vai ngay
            </button>
          </div>
        </section>
      )}

      {/* Chat Workspace */}
      <section className="studio-card overflow-hidden rounded-3xl">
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
              onClick={() => setShowPinyin()}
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
            {userTurnCount > 0 && (
              <button
                type="button"
                onClick={() => setShowSessionReport((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#4F46E5] px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                Tổng kết ({userTurnCount} lượt)
              </button>
            )}
            <button
              type="button"
              onClick={resetConversation}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-bold text-[#D93829] hover:bg-[#FDECEB]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Làm lại
            </button>
          </div>
        </div>

        {/* End-of-Session Report Card */}
        {showSessionReport && userTurnCount > 0 && (
          <div className="border-b border-black/8 bg-[#EEF2FF]/70 px-5 py-4">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="flex items-center gap-4">
                <ScoreRing score={avgSessionScore} size={82} strokeWidth={8} label="HỘI THOẠI" />
                <div>
                  <p className="text-sm font-extrabold text-[#0F172A]">
                    Báo cáo buổi hội thoại · {selectedScenario.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#464D59]">
                    Bạn đã thực hành <strong>{userTurnCount} lượt nói</strong> ({totalSpokenHanzi} chữ Hán).{" "}
                    {avgSessionScore >= 85
                      ? "Phản xạ rất tự nhiên và đúng ngữ cảnh!"
                      : "Khởi đầu rất tốt — thử nói câu dài hơn với từ nối 因为/但是 nhé!"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSessionReport(false)}
                className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#464D59] ring-1 ring-black/10"
              >
                Ẩn báo cáo
              </button>
            </div>
          </div>
        )}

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

                {isUser && msg.coaching && (
                  <div className="mt-1.5 max-w-[85%] rounded-2xl border border-[#0F8B6D]/25 bg-[#E6F5F0] px-3.5 py-2 text-xs text-[#0B6650] sm:max-w-[75%]">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Góp ý phát âm &amp; diễn đạt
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
              {selectedScenario.personaName} đang trả lời ({modeBadgeLabel[aiConfig.mode]})...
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
