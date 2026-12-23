import type { AnimationId } from "~/types/todo";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
): void {
  const t = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function noiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  filterFreqStart: number,
  filterFreqEnd: number,
  gainPeak = 0.09,
): void {
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const t = ctx.currentTime + startOffset;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(filterFreqStart, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreqEnd), t + duration);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(t);
}

export function playAnimationSfx(animationId: AnimationId, soundEnabled: boolean): void {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (animationId) {
      case "frog-invasion":
        for (let i = 0; i < 6; i++) {
          tone(ctx, 180 + (i % 3) * 40, 320, i * 0.11, 0.09, "square", 0.035);
          tone(ctx, 290, 140, i * 0.11 + 0.08, 0.08, "triangle", 0.045);
        }
        break;

      case "flying-cow":
        // Doppler moo!
        tone(ctx, 195, 130, 0, 0.85, "sawtooth", 0.05);
        tone(ctx, 200, 128, 0.02, 0.82, "triangle", 0.06);
        noiseBurst(ctx, 0.05, 1.1, 1400, 260, 0.05);
        break;

      case "absolute-cinema":
        // Dramatic braam / bass drop
        tone(ctx, 110, 55, 0, 1.5, "sawtooth", 0.06);
        tone(ctx, 165, 82.5, 0, 1.5, "triangle", 0.06);
        tone(ctx, 55, 38, 0.05, 1.7, "sine", 0.14);
        break;

      case "banana-explosion":
        noiseBurst(ctx, 0, 0.25, 2200, 220, 0.09);
        for (let i = 0; i < 8; i++) {
          tone(ctx, 350 + i * 75, 180 + i * 35, i * 0.045, 0.11, "sine", 0.04);
        }
        break;

      case "duck-parade":
        // Cute rhythmic quack march
        for (let i = 0; i < 6; i++) {
          const offset = i * 0.24;
          tone(ctx, 520, 260, offset, 0.1, "sawtooth", 0.035);
          tone(ctx, 640, 320, offset + 0.05, 0.08, "triangle", 0.035);
        }
        break;

      case "task-launch":
        // Ignition rumble + rising rocket whoosh
        noiseBurst(ctx, 0, 1.35, 650, 2600, 0.09);
        tone(ctx, 120, 620, 0.35, 0.95, "sawtooth", 0.04);
        break;

      case "chicken-dance": {
        const notes = [523, 523, 587, 587, 440, 440, 523, 659];
        notes.forEach((n, idx) => {
          tone(ctx, n, n * 1.02, idx * 0.12, 0.1, "square", 0.03);
        });
        break;
      }

      case "toilet-flush":
        // Descending swirl + splash
        noiseBurst(ctx, 0, 1.5, 1800, 240, 0.08);
        tone(ctx, 520, 110, 0.05, 1.35, "sine", 0.055);
        tone(ctx, 680, 150, 0.12, 1.25, "triangle", 0.03);
        break;

      case "gigantic-flex":
        // Power chord punch
        tone(ctx, 130.8, 130.8, 0, 0.55, "sawtooth", 0.06);
        tone(ctx, 196, 196, 0, 0.55, "sawtooth", 0.05);
        tone(ctx, 261.6, 523.2, 0.05, 0.4, "triangle", 0.06);
        break;

      case "alien-abduction":
        // Sci-fi theremin wobble
        for (let i = 0; i < 6; i++) {
          tone(ctx, 540 + (i % 2 ? 220 : -80), 660 + i * 65, i * 0.16, 0.16, "sine", 0.05);
        }
        tone(ctx, 1200, 260, 1.0, 0.35, "triangle", 0.05);
        break;

      case "potato-approval":
        // Wholesome pop + sparkle ding
        tone(ctx, 240, 520, 0, 0.16, "sine", 0.07);
        tone(ctx, 784, 784, 0.25, 0.28, "triangle", 0.07);
        tone(ctx, 1046.5, 1046.5, 0.38, 0.42, "sine", 0.07);
        break;

      case "nuclear-celebration":
        // Big cartoon boom
        tone(ctx, 130, 32, 0, 1.15, "sine", 0.14);
        noiseBurst(ctx, 0, 1.45, 1600, 120, 0.12);
        break;
    }
  } catch {
    // Ignore audio errors in restricted/headless environments
  }
}
