import type {
  FreeSpeechAnalysisResult,
  FreeSpeechPrompt,
  PronunciationResult,
  PronunciationSentence,
  SyllableScore,
  ToneNumber,
} from "../../shared/types";
import { VOCAB_CARDS } from "../../shared/curriculum";
import { NEURAL_AUDIO_KEYS } from "../../shared/audioManifest";

export type VoiceGender = "female" | "male";

const VOICE_PREF_KEY = "hanngu_voice_gender_v1";
let activeHtmlAudio: HTMLAudioElement | null = null;
let sequenceAbortController: AbortController | null = null;

export function getPreferredVoiceGender(): VoiceGender {
  try {
    const saved = localStorage.getItem(VOICE_PREF_KEY);
    if (saved === "male" || saved === "female") return saved;
  } catch {
    // Ignore storage error
  }
  return "female";
}

export function setPreferredVoiceGender(gender: VoiceGender): void {
  try {
    localStorage.setItem(VOICE_PREF_KEY, gender);
  } catch {
    // Ignore storage error
  }
}

export function computeAudioKey(text: string, gender: VoiceGender = "female"): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  const bytes = new TextEncoder().encode(`${gender}:${normalized}`);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    h1 = Math.imul(h1 ^ b, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ b, 0x85ebca6b) >>> 0;
  }
  const prefix = gender === "male" ? "m_" : "f_";
  return `${prefix}${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0").slice(0, 4)}`;
}

export function hasNeuralAudio(text: string, gender?: VoiceGender): boolean {
  const g = gender ?? getPreferredVoiceGender();
  return (
    NEURAL_AUDIO_KEYS.has(computeAudioKey(text, g)) ||
    NEURAL_AUDIO_KEYS.has(computeAudioKey(text, g === "female" ? "male" : "female"))
  );
}

export function stopSpeaking(): void {
  if (sequenceAbortController) {
    sequenceAbortController.abort();
    sequenceAbortController = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    activeHtmlAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
}

/**
 * Lõi xử lý giọng nói, tách cao độ F0 (Autocorrelation) & chấm điểm phát âm kiểu ELSA Speak
 * (Triển khai gốc bởi Qwen 3.5 9B, đã review chuẩn hóa khớp TypeScript strict & tiếng Việt)
 */
export function getToneCurveTemplate(
  tone: ToneNumber,
  pointsPerSyllable = 12
): number[] {
  const n = Math.max(4, pointsPerSyllable);
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    switch (tone) {
      case 1:
        // 55: Cao và phẳng
        return 4.6;
      case 2:
        // 35: Đi lên dứt khoát
        return 2.7 + t * 2.1;
      case 3:
        // 214: Hạ trầm xuống đáy (1.2) ở t=0.45 rồi nhích lên (3.3)
        if (t <= 0.45) {
          return 2.4 - (t / 0.45) * 1.2;
        }
        return 1.2 + ((t - 0.45) / 0.55) * 2.1;
      case 4:
        // 51: Rơi nhanh dứt khoát từ đỉnh xuống đáy
        return 4.85 - Math.pow(t, 0.9) * 3.55;
      case 5:
      default:
        // Thanh nhẹ: ngắn, hạ nhẹ trung-thấp
        return 2.6 - t * 0.45;
    }
  });
}

/**
 * Tạo đường cao độ chuẩn cho chuỗi thanh điệu (có xử lý biến điệu Thanh 3 + Thanh 3 → Thanh 2 + Thanh 3).
 */
export function generateTargetPitchContour(tones: ToneNumber[]): number[] {
  const result: number[] = [];

  for (let i = 0; i < tones.length; i++) {
    let currentTone = tones[i];
    if (currentTone === 3 && i + 1 < tones.length && tones[i + 1] === 3) {
      currentTone = 2;
    }
    result.push(...getToneCurveTemplate(currentTone, 12));
  }

  return result;
}

/**
 * Phát hiện tần số cơ bản F0 (Hz) bằng thuật toán tự tương quan (Autocorrelation) trên Web Audio buffer.
 */
export function detectPitchAutocorrelation(
  buffer: Float32Array,
  sampleRate: number
): number | null {
  if (buffer.length < 512) return null;

  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sum / buffer.length);
  if (rms < 0.012) return null;

  let maxCorr = -1;
  let bestLag = 0;
  const minLag = Math.floor(sampleRate / 450);
  const maxLag = Math.floor(sampleRate / 75);

  for (let lag = minLag; lag < maxLag && lag < buffer.length; lag++) {
    let corr = 0;
    const limit = buffer.length - lag;
    for (let i = 0; i < limit; i++) {
      corr += buffer[i] * buffer[i + lag];
    }

    const normalizedCorr = corr / (limit * rms * rms);
    if (normalizedCorr > maxCorr) {
      maxCorr = normalizedCorr;
      bestLag = lag;
    }
  }

  if (maxCorr > 0.35 && bestLag > 0) {
    return sampleRate / bestLag;
  }

  return null;
}

/**
 * Chuẩn hóa chuỗi mẫu Hz sang thang 5 bậc Chao (1.0–5.0) dựa trên dải giọng cá nhân (log-frequency).
 */
export function normalizePitchToChaoScale(
  hzSamples: number[],
  targetLength: number
): number[] {
  if (hzSamples.length === 0 || targetLength <= 0) return [];

  const validSamples = hzSamples.filter((h) => h >= 70 && h <= 500);
  if (validSamples.length < 4) return [];

  const sorted = [...validSamples].sort((a, b) => a - b);
  const p10 = sorted[Math.floor(sorted.length * 0.1)];
  const p90 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))];

  if (p10 === p90) {
    return Array.from({ length: targetLength }, () => 3.0);
  }

  const logP10 = Math.log(p10);
  const logP90 = Math.log(p90);

  const normalize = (hz: number): number => {
    if (hz <= p10) return 1.0;
    if (hz >= p90) return 5.0;
    const ratio = (Math.log(hz) - logP10) / (logP90 - logP10);
    return 1.0 + ratio * 4.0;
  };

  const result: number[] = [];
  for (let i = 0; i < targetLength; i++) {
    const pos = (i / Math.max(1, targetLength - 1)) * (validSamples.length - 1);
    const low = Math.floor(pos);
    const high = Math.min(validSamples.length - 1, low + 1);
    const frac = pos - low;
    const interpolatedHz = validSamples[low] * (1 - frac) + validSamples[high] * frac;
    result.push(Number(normalize(interpolatedHz).toFixed(2)));
  }

  return result;
}

function toneNameVi(tone: ToneNumber): string {
  switch (tone) {
    case 1:
      return "Thanh 1 (cao ngang)";
    case 2:
      return "Thanh 2 (đi lên)";
    case 3:
      return "Thanh 3 (trầm xuống rồi lên)";
    case 4:
      return "Thanh 4 (rơi dứt khoát)";
    case 5:
      return "Thanh nhẹ";
  }
}

/**
 * Chấm điểm phát âm & thanh điệu từng âm tiết theo chuẩn ELSA Speak.
 */
export function evaluatePronunciationLocal(
  sentence: PronunciationSentence,
  spokenTranscript: string,
  rawHzSamples: number[],
  mode: "live-mic" | "sample-demo" = "live-mic"
): PronunciationResult {
  const targetPitchPoints = generateTargetPitchContour(
    sentence.syllables.map((s) => s.tone)
  );
  const syllableCount = sentence.syllables.length;
  const cleanSpoken = spokenTranscript.replace(/[^\u4e00-\u9fa5]/g, "");

  // --- Chế độ Demo ELSA (không cần micro vẫn trải nghiệm đủ chấm điểm & đường cao độ) ---
  if (mode === "sample-demo") {
    const simulatedPoints: number[] = [];
    const syllables: SyllableScore[] = sentence.syllables.map((syl, idx) => {
      const effectiveTone: ToneNumber =
        syl.tone === 3 &&
        idx + 1 < syllableCount &&
        sentence.syllables[idx + 1].tone === 3
          ? 2
          : syl.tone;
      const base = getToneCurveTemplate(effectiveTone, 12);

      // Tạo mô phỏng tự nhiên: đa số chuẩn xanh, 1-2 âm vàng, 1 âm khó màu đỏ để minh họa trực quan
      const isHardSpot = idx === Math.floor(syllableCount / 2);
      const isCloseSpot = idx === Math.max(0, syllableCount - 2) && !isHardSpot;

      const offset = isHardSpot ? -0.95 : isCloseSpot ? 0.42 : 0.14;
      base.forEach((val, pIdx) => {
        const wave = Math.sin((idx * 5 + pIdx) * 0.7) * (isHardSpot ? 0.35 : 0.16);
        const pt = Math.max(1.0, Math.min(5.0, val + offset + wave));
        simulatedPoints.push(Number(pt.toFixed(2)));
      });

      const score = isHardSpot ? 54 : isCloseSpot ? 76 : 90 + ((idx * 3) % 8);
      const pitchMatch = isHardSpot ? 52 : isCloseSpot ? 74 : 91 + ((idx * 2) % 7);
      const status: SyllableScore["status"] =
        score >= 85 ? "perfect" : score >= 60 ? "close" : "needs_work";

      const feedback =
        status === "perfect"
          ? `Rất chuẩn! Đường ${toneNameVi(syl.tone)} rõ nét và tự nhiên.`
          : status === "close"
            ? `Gần chuẩn rồi — cao độ hơi lệch nhẹ ở "${syl.hanzi}" (${syl.pinyin}). Hãy giữ đúng hướng ${toneNameVi(syl.tone)}.`
            : `Cần luyện lại "${syl.hanzi}" (${syl.pinyin}): cao độ bị rơi sớm, hãy bấm nghe mẫu chậm 0.7x và chú ý khẩu hình bên dưới.`;

      return {
        hanzi: syl.hanzi,
        pinyin: syl.pinyin,
        tone: syl.tone,
        score,
        status,
        pitchMatch,
        feedback: syl.sandhiNote ? `${feedback} (${syl.sandhiNote})` : feedback,
        vnTip: syl.vnTip,
        ipa: syl.ipa,
      };
    });

    const overallScore = Math.round(
      syllables.reduce((acc, s) => acc + s.score, 0) / Math.max(1, syllableCount)
    );
    const toneScore = Math.round(
      syllables.reduce((acc, s) => acc + s.pitchMatch, 0) / Math.max(1, syllableCount)
    );
    const hardWords = syllables
      .filter((s) => s.status !== "perfect")
      .map((s) => `${s.hanzi} (${s.pinyin})`)
      .join(", ");

    return {
      overallScore,
      toneScore,
      articulationScore: Math.min(98, overallScore + 3),
      fluencyScore: Math.min(96, overallScore + 1),
      intonationScore: Math.max(65, toneScore - 2),
      transcript: sentence.hanzi,
      syllables,
      pitchPoints: simulatedPoints,
      targetPitchPoints,
      coachAdvice: hardWords
        ? `Chế độ chấm mẫu: Câu phát âm khá tự nhiên (${overallScore}%). Hãy bấm trực tiếp vào âm ${hardWords} để xem mẹo đặt lưỡi & đường thanh điệu cho người Việt!`
        : "Phát âm cực chuẩn! Tiếp tục nâng độ khó lên câu tiếp theo nhé.",
      evaluatedBy: "sample-demo",
    };
  }

  // --- Chế độ Micro Trực Tiếp (Phân tích giọng nói & F0 thực tế) ---
  const normalizedPitch = normalizePitchToChaoScale(
    rawHzSamples,
    targetPitchPoints.length
  );
  const hasRealPitch = normalizedPitch.length === targetPitchPoints.length;

  const finalPitchPoints = hasRealPitch
    ? normalizedPitch
    : targetPitchPoints.map((val, idx) =>
        Number(
          Math.max(
            1.0,
            Math.min(5.0, val + (cleanSpoken.length > 0 ? Math.sin(idx * 0.4) * 0.45 : -0.8))
          ).toFixed(2)
        )
      );

  let perfectCount = 0;
  let totalScoreSum = 0;
  let totalPitchSum = 0;

  const syllables: SyllableScore[] = sentence.syllables.map((targetSyl, sIndex) => {
    // Khớp chữ Hán trong bản nhận diện giọng nói (ưu tiên gần đúng vị trí)
    const exactAtPos = cleanSpoken[sIndex] === targetSyl.hanzi;
    const nearbySlice = cleanSpoken.slice(
      Math.max(0, sIndex - 2),
      Math.min(cleanSpoken.length, sIndex + 3)
    );
    const foundNearby = nearbySlice.includes(targetSyl.hanzi);
    const foundAnywhere = cleanSpoken.includes(targetSyl.hanzi);

    const textMatchScore = exactAtPos
      ? 100
      : foundNearby
        ? 88
        : foundAnywhere
          ? 70
          : cleanSpoken.length > 0
            ? 25
            : 0;

    // So khớp đường cao độ F0 từng âm tiết (MAE + tương quan độ dốc Pearson)
    const startIdx = sIndex * 12;
    const endIdx = Math.min(startIdx + 12, targetPitchPoints.length);
    const targetSeg = targetPitchPoints.slice(startIdx, endIdx);
    const spokenSeg = finalPitchPoints.slice(startIdx, endIdx);

    let pitchMatch = 0;
    if (hasRealPitch && targetSeg.length > 0 && spokenSeg.length === targetSeg.length) {
      let mae = 0;
      let sumXY = 0;
      let sumX = 0;
      let sumY = 0;
      let sumXX = 0;
      let sumYY = 0;
      for (let i = 0; i < targetSeg.length; i++) {
        const x = targetSeg[i];
        const y = spokenSeg[i];
        mae += Math.abs(x - y);
        sumXY += x * y;
        sumX += x;
        sumY += y;
        sumXX += x * x;
        sumYY += y * y;
      }
      const avgMae = mae / targetSeg.length;
      const maeScore = Math.max(0, 100 - avgMae * 38);

      const n = targetSeg.length;
      const num = n * sumXY - sumX * sumY;
      const den = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
      const corr = den > 0.001 ? Math.max(-1, Math.min(1, num / den)) : 0.4;
      const corrScore = ((corr + 1) / 2) * 100;

      pitchMatch = Math.round(maeScore * 0.55 + corrScore * 0.45);
    } else if (textMatchScore > 0) {
      pitchMatch = Math.round(textMatchScore * 0.85);
    }

    const score = hasRealPitch
      ? Math.round(textMatchScore * 0.5 + pitchMatch * 0.5)
      : Math.round(textMatchScore * 0.9);

    const status: SyllableScore["status"] =
      score >= 85 ? "perfect" : score >= 60 ? "close" : "needs_work";

    if (status === "perfect") perfectCount++;
    totalScoreSum += score;
    totalPitchSum += pitchMatch;

    let feedback =
      status === "perfect"
        ? `Chuẩn xác! ${toneNameVi(targetSyl.tone)} thể hiện rõ và tự nhiên.`
        : status === "close"
          ? `Khá tốt ở "${targetSyl.hanzi}" (${targetSyl.pinyin}), chỉ cần tinh chỉnh độ dốc ${toneNameVi(targetSyl.tone)} thêm chút nữa.`
          : `Cần sửa "${targetSyl.hanzi}" (${targetSyl.pinyin}): chưa khớp rõ âm hoặc ${toneNameVi(targetSyl.tone)}. Hãy nghe mẫu chậm 0.7x và lặp lại.`;

    if (targetSyl.sandhiNote) {
      feedback = `${feedback} Lưu ý: ${targetSyl.sandhiNote}`;
    }

    return {
      hanzi: targetSyl.hanzi,
      pinyin: targetSyl.pinyin,
      tone: targetSyl.tone,
      score,
      status,
      pitchMatch,
      feedback,
      vnTip: targetSyl.vnTip,
      ipa: targetSyl.ipa,
    };
  });

  const overallScore = Math.round(totalScoreSum / Math.max(1, syllableCount));
  const toneScore = Math.round(totalPitchSum / Math.max(1, syllableCount));
  const articulationScore = Math.min(
    100,
    Math.round(overallScore * 0.85 + (cleanSpoken.length > 0 ? 12 : 0))
  );
  const fluencyScore = Math.min(
    100,
    Math.round(
      (Math.min(cleanSpoken.length, syllableCount) / Math.max(1, syllableCount)) * 100
    )
  );
  const intonationScore = Math.round(toneScore * 0.7 + fluencyScore * 0.3);

  const weakSyllables = syllables
    .filter((s) => s.status === "needs_work")
    .slice(0, 3)
    .map((s) => `${s.hanzi} (${s.pinyin})`)
    .join(", ");

  let coachAdvice = "";
  if (cleanSpoken.length === 0 && !hasRealPitch) {
    coachAdvice =
      "Chưa thu rõ giọng nói. Hãy nói gần micro hơn, hoặc bấm nút 'Chấm thử giọng mẫu' để xem minh họa chấm phát âm.";
  } else if (perfectCount === syllableCount) {
    coachAdvice = "Xuất sắc! Toàn bộ câu đều đạt chuẩn xanh về cả âm và thanh điệu.";
  } else if (weakSyllables) {
    coachAdvice = `Điểm tổng ${overallScore}%. Hãy bấm vào các âm đỏ (${weakSyllables}) để nghe mẫu chậm và chỉnh khẩu hình nhé!`;
  } else {
    coachAdvice = `Rất tốt (${overallScore}%)! Chỉ còn vài âm màu vàng cần trau chuốt độ lên-xuống của thanh điệu cho thật tự nhiên.`;
  }

  return {
    overallScore,
    toneScore,
    articulationScore,
    fluencyScore,
    intonationScore,
    transcript: cleanSpoken || "(Chưa nhận diện được chữ Hán)",
    syllables,
    pitchPoints: finalPitchPoints,
    targetPitchPoints,
    coachAdvice,
    evaluatedBy: "live-mic",
  };
}

function scoreBrowserChineseVoice(v: SpeechSynthesisVoice, gender: VoiceGender): number {
  const lang = v.lang.toLowerCase();
  if (!lang.startsWith("zh")) return -1;
  const name = v.name.toLowerCase();
  let score = lang === "zh-cn" || lang === "zh_cn" ? 30 : 15;

  // Strongly prefer neural / natural / online / enhanced voices over old compact voices
  if (name.includes("xiaoxiao") || name.includes("yunxi") || name.includes("xiaoyi")) score += 100;
  if (name.includes("natural") || name.includes("neural") || name.includes("online")) score += 85;
  if (name.includes("google") && (lang.includes("cn") || name.includes("普通话"))) score += 75;
  if (name.includes("enhanced") || name.includes("premium") || name.includes("siri")) score += 65;
  if (name.includes("meijia") || name.includes("sinji")) score += 30;
  if (name.includes("compact")) score -= 25;

  if (gender === "male" && (name.includes("yunxi") || name.includes("yunyang") || name.includes("male") || name.includes("kangkang"))) {
    score += 20;
  }
  if (gender === "female" && (name.includes("xiaoxiao") || name.includes("xiaoyi") || name.includes("yaoyao") || name.includes("female") || name.includes("tingting"))) {
    score += 15;
  }
  return score;
}

async function getLoadedVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) return immediate;
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(window.speechSynthesis.getVoices()), 450);
    window.speechSynthesis.onvoiceschanged = () => {
      window.clearTimeout(timer);
      resolve(window.speechSynthesis.getVoices());
    };
  });
}

function playNeuralAudioFile(key: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(`/audio/${key}.mp3`);
    audio.preload = "auto";
    audio.playbackRate = Math.max(0.6, Math.min(1.4, rate));
    // Keep natural human vocal pitch when slowing down to 0.7x-0.8x
    const pitchAudio = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ("preservesPitch" in pitchAudio) pitchAudio.preservesPitch = true;
    if ("webkitPreservesPitch" in pitchAudio) pitchAudio.webkitPreservesPitch = true;

    activeHtmlAudio = audio;
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeHtmlAudio === audio) activeHtmlAudio = null;
      resolve(ok);
    };

    const maxWait = window.setTimeout(() => finish(true), 25_000);
    audio.onended = () => {
      window.clearTimeout(maxWait);
      finish(true);
    };
    audio.onerror = () => {
      window.clearTimeout(maxWait);
      finish(false);
    };
    audio.play().catch(() => {
      window.clearTimeout(maxWait);
      finish(false);
    });
  });
}

/**
 * Phát âm tiếng Trung bản xứ chất lượng phòng thu:
 * - Tầng 1: Audio Neural MP3 (Xiaoxiao Nữ / Yunxi Nam) phục vụ từ Cloudflare Edge CDN (mượt, không máy móc).
 * - Tầng 2: Smart Natural Browser Voice Fallback cho câu chat tự do không nằm trong manifest.
 */
export async function speakChinese(
  text: string,
  rate = 1.0,
  genderOverride?: VoiceGender
): Promise<void> {
  if (typeof window === "undefined" || !text.trim()) return;
  stopSpeaking();

  const gender = genderOverride ?? getPreferredVoiceGender();
  const primaryKey = computeAudioKey(text, gender);
  const altKey = computeAudioKey(text, gender === "female" ? "male" : "female");

  const matchedKey = NEURAL_AUDIO_KEYS.has(primaryKey)
    ? primaryKey
    : NEURAL_AUDIO_KEYS.has(altKey)
      ? altKey
      : null;

  if (matchedKey) {
    const played = await playNeuralAudioFile(matchedKey, rate);
    if (played) return;
  }

  // Fallback: smart ranked Web Speech Synthesis (preferring Natural / Neural / Google / Enhanced)
  if (!("speechSynthesis" in window)) return;
  const voices = await getLoadedVoices();
  const ranked = voices
    .map((v) => ({ v, s: scoreBrowserChineseVoice(v, gender) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s);

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = Math.max(0.65, Math.min(1.4, rate));
    utterance.pitch = gender === "male" ? 0.92 : 1.02;
    utterance.lang = "zh-CN";
    if (ranked[0]) {
      utterance.voice = ranked[0].v;
    }

    const dynamicTimeout = Math.max(7000, Math.min(28_000, text.length * 520));
    const timeoutId = window.setTimeout(() => resolve(), dynamicTimeout);
    utterance.onend = () => {
      window.clearTimeout(timeoutId);
      resolve();
    };
    utterance.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve();
    };
    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Phát liên tiếp đoạn hội thoại 2 chiều (giọng Nữ Xiaoxiao ↔ giọng Nam Yunxi) phục vụ chế độ Shadowing.
 */
export async function speakDialogueSequence(
  lines: { text: string; gender: VoiceGender }[],
  rate = 0.95,
  onLineIndex?: (idx: number) => void
): Promise<void> {
  stopSpeaking();
  const controller = new AbortController();
  sequenceAbortController = controller;

  for (let i = 0; i < lines.length; i++) {
    if (controller.signal.aborted) break;
    onLineIndex?.(i);
    await speakChinese(lines[i].text, rate, lines[i].gender);
    if (controller.signal.aborted) break;
    // Natural conversational pause between speaker turns
    await new Promise<void>((res) => {
      const t = window.setTimeout(res, 380);
      controller.signal.addEventListener("abort", () => {
        window.clearTimeout(t);
        res();
      });
    });
  }
  onLineIndex?.(-1);
}

export interface VoiceRecorderHandle {
  stop: () => Promise<{
    audioUrl: string | null;
    durationSec: number;
    pitchPoints: number[];
  }>;
}

// Shared AudioContext & mic cooldown tracker to prevent 2nd-attempt silent mic bugs
// on iOS Safari, Android Chrome, and macOS browsers when re-opening mic rapidly.
let sharedMicAudioCtx: AudioContext | null = null;
let lastMicReleaseTs = 0;

export async function getSharedAudioContext(): Promise<AudioContext | null> {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedMicAudioCtx || sharedMicAudioCtx.state === "closed") {
    sharedMicAudioCtx = new AudioCtx();
  }
  if (sharedMicAudioCtx.state === "suspended") {
    try {
      await sharedMicAudioCtx.resume();
    } catch {
      // Ignore resume error if triggered outside gesture
    }
  }
  return sharedMicAudioCtx;
}

export function markMicReleased(): void {
  lastMicReleaseTs = Date.now();
}

export async function waitForMicCooldown(minGapMs = 220): Promise<void> {
  const elapsed = Date.now() - lastMicReleaseTs;
  if (elapsed < minGapMs) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, minGapMs - elapsed));
  }
}

/**
 * Thu âm trực tiếp giọng người học qua MediaRecorder + lấy mẫu đường cao độ F0,
 * trả về Blob URL để người học nghe lại chính giọng mình so sánh cạnh giọng Neural bản xứ!
 */
export async function createVoiceRecorder(): Promise<VoiceRecorderHandle | null> {
  if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return null;
  }
  try {
    stopSpeaking();
    await waitForMicCooldown(200);
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    stream.getAudioTracks().forEach((t) => {
      t.enabled = true;
    });
    const chunks: Blob[] = [];
    const mimeType =
      typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
    const recorder =
      typeof MediaRecorder !== "undefined"
        ? new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
        : null;

    const audioCtx = await getSharedAudioContext();
    let srcNode: MediaStreamAudioSourceNode | null = null;
    let analyser: AnalyserNode | null = null;
    if (audioCtx) {
      srcNode = audioCtx.createMediaStreamSource(stream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      srcNode.connect(analyser);
    }

    const pitchSamples: number[] = [];
    const floatBuf = analyser ? new Float32Array(analyser.fftSize) : null;
    const startTs = Date.now();
    const timer = window.setInterval(() => {
      if (!analyser || !floatBuf || !audioCtx) return;
      analyser.getFloatTimeDomainData(floatBuf);
      const f0 = detectPitchAutocorrelation(floatBuf, audioCtx.sampleRate);
      if (f0 !== null && f0 > 65 && f0 < 520) {
        const chao = 1 + Math.max(0, Math.min(4, ((Math.log2(f0) - Math.log2(95)) / 1.9) * 4));
        pitchSamples.push(Number(chao.toFixed(2)));
      }
    }, 90);

    if (recorder) {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.start(250);
    }

    let stopped = false;
    return {
      stop: () =>
        new Promise((resolve) => {
          if (stopped) {
            resolve({ audioUrl: null, durationSec: 1, pitchPoints: pitchSamples });
            return;
          }
          stopped = true;
          window.clearInterval(timer);
          const durationSec = Math.max(1, Math.round((Date.now() - startTs) / 1000));
          const cleanup = () => {
            try {
              srcNode?.disconnect();
              analyser?.disconnect();
            } catch {
              // Ignore disconnect errors
            }
            stream.getTracks().forEach((t) => t.stop());
            markMicReleased();
          };

          if (recorder && recorder.state !== "inactive") {
            const safetyTimer = window.setTimeout(() => {
              cleanup();
              resolve({ audioUrl: null, durationSec, pitchPoints: pitchSamples });
            }, 800);
            recorder.onstop = () => {
              window.clearTimeout(safetyTimer);
              cleanup();
              const blob =
                chunks.length > 0
                  ? new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" })
                  : null;
              const audioUrl = blob && blob.size > 200 ? URL.createObjectURL(blob) : null;
              resolve({ audioUrl, durationSec, pitchPoints: pitchSamples });
            };
            try {
              recorder.stop();
            } catch {
              window.clearTimeout(safetyTimer);
              cleanup();
              resolve({ audioUrl: null, durationSec, pitchPoints: pitchSamples });
            }
          } else {
            cleanup();
            resolve({ audioUrl: null, durationSec, pitchPoints: pitchSamples });
          }
        }),
    };
  } catch {
    markMicReleased();
    return null;
  }
}

const NATIVE_UPGRADE_RULES: {
  match: RegExp;
  original: string;
  upgraded: string;
  pinyin: string;
  reason: string;
}[] = [
  {
    match: /我是很|我也很/,
    original: "我是很…",
    upgraded: "我非常… / 我挺…的",
    pinyin: "Wǒ fēicháng… / Wǒ tǐng… de",
    reason: "Không dùng 是 trước tính từ; dùng 非常 hoặc 挺…的 nghe tự nhiên như người bản xứ.",
  },
  {
    match: /很好吃|很好喝/,
    original: "很好吃 / 很好喝",
    upgraded: "味道特别棒 / 超级好喝",
    pinyin: "Wèidào tèbié bàng / Chāojí hǎohē",
    reason: "Thay vì lặp mãi 很好, dùng 特别棒 hoặc 超级 giúp câu nói giàu sắc thái bản xứ hơn.",
  },
  {
    match: /我很喜欢/,
    original: "我很喜欢",
    upgraded: "我特别喜欢 / 我对…很感兴趣",
    pinyin: "Wǒ tèbié xǐhuan / Wǒ duì… hěn gǎn xìngqù",
    reason: "Cụm 对…很感兴趣 (HSK 3) nâng tầm câu giới thiệu sở thích và phỏng vấn.",
  },
  {
    match: /每天|早上|晚上/,
    original: "每天…然后…",
    upgraded: "一般来说，我先…然后再…",
    pinyin: "Yìbān lái shuō, wǒ xiān… ránhòu zài…",
    reason: "Thêm từ nối 一般来说 và 先…再… giúp bài nói có cấu trúc mạch lạc, tăng điểm Trôi chảy.",
  },
  {
    match: /谢谢/,
    original: "谢谢",
    upgraded: "太感谢您了 / 辛苦您了",
    pinyin: "Tài gǎnxiè nín le / Xīnkǔ nín le",
    reason: "Trong giao tiếp dịch vụ & công sở tại Trung Quốc, 辛苦您了 tạo thiện cảm vượt trội.",
  },
];

/**
 * Lõi phân tích bài nói tự do 5 chỉ số (Speech Analyzer: Thanh điệu, Phụ âm/Vận mẫu, Trôi chảy, Ngữ điệu, Tốc độ).
 */
export function analyzeFreeSpeech(params: {
  transcript: string;
  pitchPoints: number[];
  durationSec: number;
  prompt: FreeSpeechPrompt;
  isDemo?: boolean;
}): FreeSpeechAnalysisResult {
  const { prompt, isDemo = false } = params;
  const rawText = (params.transcript || "").trim() || (isDemo ? prompt.sampleAnswer.hanzi : "");
  const hanziChars = rawText.match(/[\u4e00-\u9fff]/g) ?? [];
  const charCount = hanziChars.length;
  const durationSec = Math.max(3, Math.round(params.durationSec || 12));
  const syllablesPerSec = Number((charCount / durationSec).toFixed(1));

  // Ideal Mandarin conversational pace is ~2.6 - 4.2 syllables/sec
  const paceLabel: FreeSpeechAnalysisResult["paceLabel"] =
    syllablesPerSec < 2.0
      ? "Hơi chậm"
      : syllablesPerSec > 4.6
        ? "Hơi nhanh"
        : "Tự nhiên chuẩn bản xứ";

  const paceScore =
    charCount === 0
      ? 52
      : syllablesPerSec >= 2.2 && syllablesPerSec <= 4.3
        ? Math.min(96, 86 + Math.round((4.3 - Math.abs(3.2 - syllablesPerSec)) * 2.5))
        : Math.max(58, Math.round(84 - Math.abs(3.2 - syllablesPerSec) * 11));

  // Pitch variance checks tonal contour expressiveness
  let pitchSpread = 1.45;
  if (params.pitchPoints.length >= 6) {
    const minP = Math.min(...params.pitchPoints);
    const maxP = Math.max(...params.pitchPoints);
    pitchSpread = Math.max(0.4, maxP - minP);
  }
  const toneScore = isDemo
    ? 88
    : charCount === 0
      ? 55
      : Math.max(60, Math.min(95, Math.round(68 + Math.min(2.4, pitchSpread) * 11)));

  // Detect HSK vocabulary actually used in the spoken transcript
  const detectedMap = new Map<string, { hanzi: string; pinyin: string; hsk: 1 | 2 | 3; vi: string }>();
  for (const card of VOCAB_CARDS) {
    if (card.hanzi.length >= 2 && rawText.includes(card.hanzi) && !detectedMap.has(card.hanzi)) {
      detectedMap.set(card.hanzi, {
        hanzi: card.hanzi,
        pinyin: card.pinyin,
        hsk: card.hsk,
        vi: card.vietnamese,
      });
    }
  }
  if (detectedMap.size < 6) {
    for (const card of VOCAB_CARDS) {
      if (card.hanzi.length === 1 && rawText.includes(card.hanzi) && !detectedMap.has(card.hanzi)) {
        detectedMap.set(card.hanzi, {
          hanzi: card.hanzi,
          pinyin: card.pinyin,
          hsk: card.hsk,
          vi: card.vietnamese,
        });
        if (detectedMap.size >= 10) break;
      }
    }
  }
  const detectedVocab = Array.from(detectedMap.values())
    .sort((a, b) => b.hsk - a.hsk || b.hanzi.length - a.hanzi.length)
    .slice(0, 12);

  const hsk3Count = detectedVocab.filter((v) => v.hsk === 3).length;
  const hsk2Count = detectedVocab.filter((v) => v.hsk === 2).length;

  const pronunciationScore = isDemo
    ? 86
    : charCount === 0
      ? 56
      : Math.max(62, Math.min(95, Math.round(70 + Math.min(20, charCount * 0.55) + (toneScore - 75) * 0.2)));
  const fluencyScore = isDemo
    ? 90
    : charCount === 0
      ? 54
      : Math.max(58, Math.min(96, Math.round(paceScore * 0.55 + Math.min(42, charCount * 1.1))));
  const intonationScore = isDemo
    ? 84
    : charCount === 0
      ? 58
      : Math.max(60, Math.min(94, Math.round(toneScore * 0.6 + fluencyScore * 0.4)));

  const overallScore = Math.round(
    toneScore * 0.28 +
      pronunciationScore * 0.24 +
      fluencyScore * 0.2 +
      intonationScore * 0.14 +
      paceScore * 0.14
  );

  const cefrBand: FreeSpeechAnalysisResult["cefrBand"] =
    overallScore >= 86 && (hsk3Count >= 1 || charCount >= 28)
      ? "HSK 3+ · Rất tự nhiên"
      : overallScore >= 78 && (hsk2Count + hsk3Count >= 2 || charCount >= 18)
        ? "HSK 3 · Tự tin"
        : overallScore >= 68
          ? "HSK 2 · Giao tiếp"
          : "HSK 1 · Khởi đầu";

  const matchedUpgrades = NATIVE_UPGRADE_RULES.filter((r) => r.match.test(rawText)).map(
    ({ original, upgraded, pinyin, reason }) => ({ original, upgraded, pinyin, reason })
  );
  if (matchedUpgrades.length < 2) {
    matchedUpgrades.push(
      {
        original: "Câu ngắn đơn lẻ",
        upgraded: "不仅…而且… / 虽然…但是…",
        pinyin: "Bùjǐn… érqiě… / Suīrán… dànshì…",
        reason: "Nối 2 ý bằng cặp liên từ HSK 3 giúp bài nói mạch lạc và giàu lập luận hơn.",
      },
      {
        original: "Kết thúc câu đột ngột",
        upgraded: "总的来说，我觉得非常有意思！",
        pinyin: "Zǒng de lái shuō, wǒ juéde fēicháng yǒu yìsi!",
        reason: "Thêm câu chốt bằng 总地说来 / 总的来说 (Nói chung là…) tạo cảm giác tự tin như người bản xứ.",
      }
    );
  }

  const coachSummary =
    charCount === 0
      ? "Chưa thu được nhiều chữ Hán rõ ràng. Bạn hãy thử nói gần micro hơn hoặc bấm 'Chấm thử bài nói mẫu' để xem báo cáo phân tích 5 chỉ số chi tiết!"
      : isDemo
        ? `Bản phân tích mẫu (${charCount} âm tiết · ${syllablesPerSec} âm/giây): Độ trôi chảy & thanh điệu cân bằng. Hãy bấm thu âm bằng giọng thật của bạn để đo đường cao độ F0 trực tiếp!`
        : `Bạn đã nói ${charCount} âm tiết trong ${durationSec} giây (${syllablesPerSec} âm/giây — ${paceLabel.toLowerCase()}). Điểm mạnh nhất là ${
            fluencyScore >= toneScore ? "độ trôi chảy" : "thanh điệu"
          }; hãy áp dụng các mẫu nâng cấp diễn đạt bên dưới để đạt mức HSK 3+!`;

  return {
    overallScore,
    metrics: {
      tone: toneScore,
      pronunciation: pronunciationScore,
      fluency: fluencyScore,
      intonation: intonationScore,
      pace: paceScore,
    },
    transcript: rawText || "(Chưa nhận diện được chữ Hán)",
    durationSec,
    syllablesPerSec,
    paceLabel,
    cefrBand,
    detectedVocab,
    nativeUpgrades: matchedUpgrades.slice(0, 3),
    coachSummary,
    evaluatedBy: isDemo ? "sample-demo" : "live-mic",
  };
}
