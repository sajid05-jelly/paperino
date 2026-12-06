let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak: number = 0.055,
  delaySec: number = 0
) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Audio playback may be blocked until gesture; fail silently
  }
}

export const BULB_FREQS: Record<string, number> = {
  red: 329.63,
  green: 392.0,
  gold: 440.0,
  cyan: 523.25,
  white: 587.33,
};

export function playSprintSound(
  kind: "start" | "bulb" | "gateClear" | "error" | "victory",
  bulbId?: string
) {
  switch (kind) {
    case "start":
      playTone(440, 0.09, "triangle", 0.05, 0);
      playTone(587.33, 0.12, "triangle", 0.055, 0.06);
      break;
    case "bulb":
      playTone((bulbId && BULB_FREQS[bulbId]) || 440, 0.18, "sine", 0.05, 0);
      break;
    case "gateClear":
      playTone(523.25, 0.1, "triangle", 0.055, 0);
      playTone(659.25, 0.14, "triangle", 0.06, 0.055);
      break;
    case "error":
      playTone(155, 0.14, "sawtooth", 0.04, 0);
      playTone(120, 0.16, "sawtooth", 0.035, 0.06);
      break;
    case "victory":
      playTone(523.25, 0.14, "triangle", 0.055, 0);
      playTone(659.25, 0.14, "triangle", 0.055, 0.08);
      playTone(783.99, 0.18, "triangle", 0.06, 0.16);
      playTone(1046.5, 0.32, "sine", 0.065, 0.25);
      break;
  }
}
