import type {
  PronunciationResult,
  PronunciationSentence,
  SyllableScore,
  ToneNumber,
} from "../../shared/types";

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
        ? `Chế độ chấm mẫu ELSA: Câu phát âm khá tự nhiên (${overallScore}%). Hãy bấm trực tiếp vào âm ${hardWords} để xem mẹo đặt lưỡi & đường thanh điệu cho người Việt!`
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
      "Chưa thu rõ giọng nói. Hãy nói gần micro hơn, hoặc bấm nút 'Chấm thử giọng mẫu' để xem minh họa chấm điểm ELSA.";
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

/**
 * Phát âm tiếng Trung bản xứ qua Web Speech Synthesis API (hỗ trợ chế độ chậm 0.7x / chuẩn 1.0x).
 */
export function speakChinese(text: string, rate = 1.0): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = Math.max(0.5, Math.min(1.5, rate));
    utterance.lang = "zh-CN";

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang === "zh-CN") ??
      voices.find((v) => v.lang.startsWith("zh"));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    const timeoutId = window.setTimeout(() => resolve(), 6000);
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
