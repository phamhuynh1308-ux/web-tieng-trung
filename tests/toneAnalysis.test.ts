import { describe, expect, it } from "vitest";
import { detectPitchAutocorrelation } from "../src/client/lib/speechEngine";
import {
  HOP_MS,
  classifySyllable,
  cleanFrames,
  hzToSemitone,
  scoreForTone,
  splitSyllables,
} from "../src/client/lib/toneAnalysis";

const SR = 44100;

function synth(segments: { dur: number; f0: (t: number) => number }[], gapMs = 120): Float32Array {
  const out: number[] = [];
  let phase = 0;
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
  for (const seg of segments) {
    const n = Math.floor(seg.dur * SR);
    for (let i = 0; i < n; i++) {
      phase += (2 * Math.PI * seg.f0(i / n)) / SR;
      out.push(0.3 * Math.sin(phase) + 0.15 * Math.sin(2 * phase) + 0.08 * Math.sin(3 * phase) + rnd() * 0.01);
    }
    for (let i = 0; i < Math.floor((gapMs / 1000) * SR); i++) out.push(rnd() * 0.002);
  }
  return Float32Array.from(out);
}

function frames(sig: Float32Array): (number | null)[] {
  const hop = Math.floor((HOP_MS / 1000) * SR);
  const win = 2048;
  const f: (number | null)[] = [];
  for (let s = 0; s + win <= sig.length; s += hop) f.push(detectPitchAutocorrelation(sig.slice(s, s + win), SR));
  return f;
}

function analyse(sig: Float32Array, syllables = 1) {
  const cl = cleanFrames(frames(sig));
  const voiced = cl.filter((x): x is number => x !== null).sort((a, b) => a - b);
  const ref = voiced[Math.floor(voiced.length / 2)];
  return splitSyllables(cl, syllables).map((run) =>
    classifySyllable(
      cl
        .slice(run.start, run.end)
        .filter((x): x is number => x !== null)
        .map((h) => hzToSemitone(h, ref))
    )
  );
}

const st = (base: number, x: number) => base * Math.pow(2, x / 12);

describe("nhận dạng thanh điệu từ cao độ", () => {
  // Thử với giọng nữ (~180 Hz) và giọng nam (~110 Hz): dạng đường cong phải ra như nhau.
  for (const base of [180, 110]) {
    const shapes: [string, number, (t: number) => number][] = [
      ["thanh 1 phẳng", 1, () => st(base, 4)],
      ["thanh 2 đi lên", 2, (t) => st(base, -2 + 6 * t)],
      ["thanh 3 võng", 3, (t) => st(base, t < 0.45 ? 1 - 6 * t : -1.7 + 7 * (t - 0.45))],
      ["thanh 4 rơi", 4, (t) => st(base, 5 - 9 * t)],
    ];
    for (const [name, tone, fn] of shapes) {
      it(`${name} (giọng ${base} Hz)`, () => {
        const [r] = analyse(synth([{ dur: 0.45, f0: fn }]));
        expect(r).not.toBeNull();
        expect(r!.heard).toBe(tone);
        expect(scoreForTone(r!, tone as 1 | 2 | 3 | 4)).toBeGreaterThan(70);
      });
    }
  }

  it("tách được hai âm tiết rời nhau", () => {
    const sig = synth([
      { dur: 0.35, f0: () => st(180, 4) },
      { dur: 0.35, f0: (t) => st(180, -2 + 6 * t) },
    ]);
    const r = analyse(sig, 2);
    expect(r).toHaveLength(2);
    expect(r[0]!.heard).toBe(1);
    expect(r[1]!.heard).toBe(2);
  });

  it("im lặng thì không có giọng", () => {
    const silent = new Float32Array(SR);
    expect(cleanFrames(frames(silent)).filter((x) => x !== null)).toHaveLength(0);
  });

  it("nói sai thanh bị chấm thấp", () => {
    const [r] = analyse(synth([{ dur: 0.45, f0: (t) => st(180, -2 + 6 * t) }]));
    expect(scoreForTone(r!, 4)).toBeLessThan(40);
  });
});
