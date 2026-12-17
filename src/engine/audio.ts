/**
 * 极简 Web Audio API 合成音（默认静音，不抢 iOS Safari 网易云后台音频焦点）
 */
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  enabled: boolean,
  freq: number,
  durationMs: number = 65,
  type: OscillatorType = 'triangle',
  gainVal: number = 0.06
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000
    );
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // 忽略音频上下文错误
  }
}

export function playStepBeep(enabled: boolean, stepIndex: number): void {
  const baseFreq = 260 + Math.min(stepIndex, 12) * 48;
  playTone(enabled, baseFreq, 70, 'triangle', 0.05);
}

export function playImpactBoom(enabled: boolean): void {
  playTone(enabled, 110, 180, 'sawtooth', 0.09);
}
