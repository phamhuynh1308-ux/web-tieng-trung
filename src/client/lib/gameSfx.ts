import { getSharedAudioContext } from "./speechEngine";
import { haptic } from "./ui";

const SFX_PREF_KEY = "hanngu_game_sfx_v1";

export function getSfxEnabled(): boolean {
  try {
    const saved = localStorage.getItem(SFX_PREF_KEY);
    if (saved === "0") return false;
  } catch {
    // Ignore storage error
  }
  return true;
}

export function setSfxEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SFX_PREF_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage error
  }
}

async function playToneSequence(
  notes: { freq: number; duration: number; delay: number; type?: OscillatorType; gain?: number }[]
): Promise<void> {
  if (!getSfxEnabled()) return;
  const ctx = await getSharedAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  for (const n of notes) {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.type ?? "triangle";
      osc.frequency.setValueAtTime(n.freq, now + n.delay);
      const peak = n.gain ?? 0.14;
      gain.gain.setValueAtTime(0.0001, now + n.delay);
      gain.gain.exponentialRampToValueAtTime(peak, now + n.delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.delay);
      osc.stop(now + n.delay + n.duration + 0.02);
    } catch {
      // Ignore Web Audio oscillator errors
    }
  }
}

export function playSfxCorrect(combo = 1): void {
  haptic("ok");
  const boost = Math.min(1.45, 1 + Math.max(0, combo - 1) * 0.055);
  void playToneSequence([
    { freq: 523.25 * boost, duration: 0.11, delay: 0, type: "triangle", gain: 0.13 },
    { freq: 659.25 * boost, duration: 0.15, delay: 0.075, type: "triangle", gain: 0.15 },
    ...(combo >= 3
      ? [{ freq: 783.99 * boost, duration: 0.18, delay: 0.15, type: "sine" as const, gain: 0.14 }]
      : []),
  ]);
}

export function playSfxWrong(): void {
  haptic("bad");
  void playToneSequence([
    { freq: 230, duration: 0.12, delay: 0, type: "sawtooth", gain: 0.07 },
    { freq: 175, duration: 0.18, delay: 0.09, type: "triangle", gain: 0.09 },
  ]);
}

export function playSfxLaser(): void {
  if (!getSfxEnabled()) return;
  void getSharedAudioContext().then((ctx) => {
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      // Ignore laser sfx error
    }
  });
}

export function playSfxBossHit(isSuper = false): void {
  if (isSuper) {
    void playToneSequence([
      { freq: 330, duration: 0.1, delay: 0, type: "square", gain: 0.1 },
      { freq: 554.37, duration: 0.12, delay: 0.06, type: "triangle", gain: 0.14 },
      { freq: 880, duration: 0.24, delay: 0.13, type: "triangle", gain: 0.16 },
    ]);
  } else {
    void playToneSequence([
      { freq: 280, duration: 0.08, delay: 0, type: "square", gain: 0.08 },
      { freq: 587.33, duration: 0.15, delay: 0.05, type: "triangle", gain: 0.14 },
    ]);
  }
}

export function playSfxTick(): void {
  void playToneSequence([{ freq: 720, duration: 0.035, delay: 0, type: "sine", gain: 0.05 }]);
}

export function playSfxVictory(): void {
  haptic("win");
  void playToneSequence([
    { freq: 523.25, duration: 0.12, delay: 0, type: "triangle", gain: 0.14 },
    { freq: 659.25, duration: 0.12, delay: 0.1, type: "triangle", gain: 0.14 },
    { freq: 783.99, duration: 0.14, delay: 0.2, type: "triangle", gain: 0.15 },
    { freq: 1046.5, duration: 0.34, delay: 0.32, type: "triangle", gain: 0.17 },
  ]);
}
