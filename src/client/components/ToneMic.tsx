import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import type { ToneNumber } from "../../shared/types";
import { detectPitchAutocorrelation, speakChinese } from "../lib/speechEngine";
import {
  HOP_MS,
  adviceFor,
  classifySyllable,
  cleanFrames,
  expectedShape,
  hzToSemitone,
  scoreForTone,
  splitSyllables,
  type ToneResult,
} from "../lib/toneAnalysis";
import { track } from "../lib/analytics";

interface Target {
  hanzi: string;
  pinyin: string;
  vi: string;
  tones: ToneNumber[];
}

const TARGETS: Target[] = [
  { hanzi: "妈", pinyin: "mā", vi: "Mẹ", tones: [1] },
  { hanzi: "麻", pinyin: "má", vi: "Cây gai", tones: [2] },
  { hanzi: "马", pinyin: "mǎ", vi: "Con ngựa", tones: [3] },
  { hanzi: "骂", pinyin: "mà", vi: "Mắng", tones: [4] },
  { hanzi: "你好", pinyin: "nǐ hǎo", vi: "Xin chào", tones: [3, 3] },
  { hanzi: "谢谢", pinyin: "xièxie", vi: "Cảm ơn", tones: [4, 5] },
  { hanzi: "中国", pinyin: "Zhōngguó", vi: "Trung Quốc", tones: [1, 2] },
  { hanzi: "学习", pinyin: "xuéxí", vi: "Học tập", tones: [2, 2] },
  { hanzi: "再见", pinyin: "zàijiàn", vi: "Tạm biệt", tones: [4, 4] },
  { hanzi: "老师", pinyin: "lǎoshī", vi: "Giáo viên", tones: [3, 1] },
];

const MAX_RECORD_MS = 3500;
const SILENCE_STOP_MS = 650;

interface SyllableView {
  expected: ToneNumber;
  result: ToneResult | null;
  score: number;
}

function Curve({ view, color }: { view: SyllableView; color: string }) {
  const W = 120;
  const H = 70;
  const exp = expectedShape(view.expected, false);
  const range = 8;
  const toY = (v: number) => H / 2 - (Math.max(-range / 2, Math.min(range / 2, v)) / range) * (H - 12);
  const toPoints = (arr: number[]) =>
    arr.map((v, i) => `${6 + (i / (arr.length - 1)) * (W - 12)},${toY(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-24 w-full" aria-hidden="true">
      <line x1={6} y1={H / 2} x2={W - 6} y2={H / 2} stroke="rgba(24,26,31,0.1)" strokeWidth={1} strokeDasharray="3 3" />
      <polyline points={toPoints(exp)} fill="none" stroke="rgba(24,26,31,0.28)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      {view.result && (
        <polyline points={toPoints(view.result.contour)} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function ToneMic() {
  const [targetIdx, setTargetIdx] = useState(0);
  const target = TARGETS[targetIdx];
  const [phase, setPhase] = useState<"idle" | "listening" | "done" | "error">("idle");
  const [views, setViews] = useState<SyllableView[]>([]);
  const [message, setMessage] = useState("");
  const [level, setLevel] = useState(0);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const framesRef = useRef<(number | null)[]>([]);
  const startRef = useRef(0);
  const lastVoiceRef = useRef(0);
  const heardRef = useRef(false);
  const stopRef = useRef<() => void>(() => undefined);

  const cleanup = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (ctxRef.current && ctxRef.current.state !== "closed") void ctxRef.current.close();
    ctxRef.current = null;
  };

  useEffect(() => cleanup, []);

  const finish = () => {
    cleanup();
    const frames = cleanFrames(framesRef.current);
    const voiced = frames.filter((x): x is number => x !== null);
    if (voiced.length < 8) {
      setViews([]);
      setMessage("Chưa nghe rõ giọng. Thử nói to hơn, gần micro hơn và ở nơi yên tĩnh.");
      setPhase("done");
      return;
    }
    const sorted = [...voiced].sort((a, b) => a - b);
    const ref = sorted[Math.floor(sorted.length / 2)];
    const runs = splitSyllables(frames, target.tones.length);
    const out: SyllableView[] = target.tones.map((expected, i) => {
      const run = runs[i];
      if (!run) return { expected, result: null, score: 0 };
      const sem = frames
        .slice(run.start, run.end)
        .filter((x): x is number => x !== null)
        .map((h) => hzToSemitone(h, ref));
      const result = classifySyllable(sem);
      // Thanh nhẹ (5) không chấm dạng, chỉ cần nghe được.
      if (expected === 5) return { expected, result, score: result ? 80 : 0 };
      return { expected, result, score: result ? scoreForTone(result, expected) : 0 };
    });
    if (out.every((v) => !v.result)) {
      setViews([]);
      setMessage("Chưa bắt được cao độ. Nói to và rõ hơn, kéo dài âm một chút rồi thử lại.");
      setPhase("done");
      return;
    }
    setViews(out);
    if (runs.length < target.tones.length) {
      setMessage(
        target.tones.length > 1
          ? "Chỉ tách được một phần âm tiết. Hãy nói tách rõ từng chữ, ngắt nhẹ giữa các chữ."
          : ""
      );
    } else setMessage("");
    setPhase("done");
    track("tone_mic", { word: target.hanzi, score: Math.round(out.reduce((a, b) => a + b.score, 0) / out.length) });
  };
  stopRef.current = finish;

  const start = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMessage("Trình duyệt này chưa hỗ trợ micro.");
        setPhase("error");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
      });
      streamRef.current = stream;
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      ctxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);

      framesRef.current = [];
      heardRef.current = false;
      startRef.current = performance.now();
      lastVoiceRef.current = startRef.current;
      let nextTick = startRef.current;
      setViews([]);
      setMessage("");
      setPhase("listening");

      const loop = () => {
        const now = performance.now();
        if (now >= nextTick) {
          nextTick += HOP_MS;
          if (now - nextTick > 200) nextTick = now + HOP_MS;
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const rms = Math.sqrt(sum / buf.length);
          setLevel(Math.min(1, rms * 8));
          const hz = detectPitchAutocorrelation(buf, ctx.sampleRate);
          // Chỉ lưu từ lúc bắt đầu có giọng, để khoảng lặng đầu không làm lệch.
          if (hz !== null) {
            heardRef.current = true;
            lastVoiceRef.current = now;
          }
          if (heardRef.current) framesRef.current.push(hz);
        }
        const elapsed = now - startRef.current;
        const silent = now - lastVoiceRef.current;
        if (elapsed > MAX_RECORD_MS || (heardRef.current && silent > SILENCE_STOP_MS) || (!heardRef.current && elapsed > 5000)) {
          stopRef.current();
          return;
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch {
      cleanup();
      setMessage("Không mở được micro. Hãy cho phép micro cho trang web trong cài đặt trình duyệt.");
      setPhase("error");
    }
  };

  const total = views.length ? Math.round(views.reduce((a, b) => a + b.score, 0) / views.length) : 0;
  const colorFor = (s: number) => (s >= 75 ? "#0F8B6D" : s >= 50 ? "#C77700" : "#D93829");

  return (
    <section aria-label="Luyện thanh điệu bằng micro" className="studio-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-[#181A1F]">Nói thử, xem đường cong giọng</h3>
          <p className="text-sm text-[#5A616E]">
            Nói rõ từng chữ. Đường xám là dạng chuẩn, đường màu là giọng của bạn. Không cần giọng cao hay thấp, app chỉ so dạng lên xuống.
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Chọn từ luyện">
        {TARGETS.map((t, i) => (
          <button
            key={t.hanzi}
            type="button"
            role="tab"
            aria-selected={i === targetIdx}
            onClick={() => {
              cleanup();
              setTargetIdx(i);
              setViews([]);
              setMessage("");
              setPhase("idle");
            }}
            className={`font-hanzi min-h-[44px] shrink-0 rounded-xl px-4 text-xl font-bold ring-1 transition ${
              i === targetIdx ? "bg-[#D93829] text-white ring-[#D93829]" : "bg-white text-[#181A1F] ring-black/10"
            }`}
            lang="zh-Hans"
          >
            {t.hanzi}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col items-center gap-1 text-center">
        <p className="font-hanzi text-6xl font-bold text-[#181A1F] sm:text-7xl" lang="zh-Hans">{target.hanzi}</p>
        <p className="text-xl font-bold text-[#1E3A5F]">{target.pinyin}</p>
        <p className="text-base text-[#0F8B6D]">{target.vi}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => void speakChinese(target.hanzi, 0.8)}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-white px-4 text-base font-bold text-[#181A1F] ring-1 ring-black/10"
        >
          <Volume2 className="h-5 w-5 text-[#D93829]" aria-hidden="true" /> Nghe mẫu
        </button>
        {phase === "listening" ? (
          <button
            type="button"
            onClick={() => stopRef.current()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#D93829] px-5 text-base font-extrabold text-white"
          >
            <Square className="h-5 w-5" aria-hidden="true" /> Dừng
          </button>
        ) : (
          <button
            type="button"
            data-tone-record
            onClick={() => void start()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#0F8B6D] px-5 text-base font-extrabold text-white"
          >
            <Mic className="h-5 w-5" aria-hidden="true" /> {phase === "done" ? "Nói lại" : "Bắt đầu nói"}
          </button>
        )}
      </div>

      {phase === "listening" && (
        <div className="mt-3" aria-live="polite">
          <p className="text-center text-sm font-bold text-[#0F8B6D]">Đang nghe, hãy nói {target.hanzi}</p>
          <div className="mx-auto mt-2 h-2 w-48 overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full bg-[#0F8B6D] transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
          </div>
        </div>
      )}

      {message && <p className="mt-3 text-center text-sm font-semibold text-[#C77700]" role="status">{message}</p>}

      {phase === "done" && views.length > 0 && (
        <div className="mt-4 space-y-3">
          <p className="text-center text-lg font-extrabold" style={{ color: colorFor(total) }}>
            {total >= 75 ? "Rất tốt" : total >= 50 ? "Gần đúng rồi" : "Cần luyện thêm"}: {total}/100
          </p>
          <div className={`grid gap-3 ${views.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {views.map((v, i) => (
              <div key={i} className="rounded-2xl bg-[#FAF8F4] p-3 ring-1 ring-black/5">
                <p className="text-center text-sm font-bold text-[#5A616E]">
                  {target.hanzi.length === views.length ? (
                    <span className="font-hanzi text-xl text-[#181A1F]" lang="zh-Hans">{target.hanzi[i]}</span>
                  ) : (
                    `Chữ ${i + 1}`
                  )}{" "}
                  · thanh {v.expected === 5 ? "nhẹ" : v.expected}
                </p>
                <Curve view={v} color={colorFor(v.score)} />
                {v.result ? (
                  <p className="text-center text-sm font-semibold text-[#181A1F]">
                    {v.expected === 5 ? "Thanh nhẹ: nói ngắn, nhẹ." : adviceFor(v.expected, v.result.heard)}
                  </p>
                ) : (
                  <p className="text-center text-sm text-[#5A616E]">Chưa bắt được chữ này.</p>
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-[#5A616E]">
            Đây là phân tích gần đúng từ micro điện thoại hoặc máy tính. Dùng để tự đối chiếu, không phải điểm thi.
          </p>
        </div>
      )}
    </section>
  );
}
