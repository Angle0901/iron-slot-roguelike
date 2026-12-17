/**
 * 程序化街机合成音效器（默认静音，不抢 iOS Safari 网易云后台音频焦点）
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

const PENTATONIC_FREQS = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
  1760.0 // A6
];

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
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch {
    // 忽略音频上下文限制
  }
}

/** 滚轴机械咔哒声 */
export function playReelTick(enabled: boolean): void {
  playTone(enabled, 170, 28, 'square', 0.03);
}

/** 三列依次落轮声 */
export function playReelStop(enabled: boolean, col: number): void {
  const freqs = [220, 277.18, 329.63];
  playTone(enabled, freqs[col] ?? 260, 85, 'triangle', 0.07);
}

/** 筹码/加倍率连跳：沿五声音阶清脆爬升 */
export function playChipPop(enabled: boolean, stepIdx: number): void {
  const f = PENTATONIC_FREQS[Math.min(stepIdx, PENTATONIC_FREQS.length - 1)];
  playTone(enabled, f, 75, 'triangle', 0.065);
}

/** ×倍率乘区爆发：双音叠和弦 + 上扬滑音 */
export function playMultBurst(enabled: boolean, stepIdx: number): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const base = PENTATONIC_FREQS[Math.min(stepIdx, 6)];
    [base, base * 1.25].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.14);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  } catch {
    // 忽略音频错误
  }
}

/** 军团合击重锤砸血条 */
export function playHeavyImpact(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {
    // 忽略音频错误
  }
}

/** 胜利/省抽速通金币提示音 */
export function playCoinJingle(enabled: boolean): void {
  if (!enabled) return;
  playTone(enabled, 987.77, 65, 'sine', 0.06);
  window.setTimeout(() => playTone(enabled, 1318.51, 130, 'sine', 0.07), 70);
}

/** 组间休息倒计时结束：三连拳击铃提醒 */
export function playRestDoneBell(enabled: boolean): void {
  if (!enabled) return;
  playTone(enabled, 880, 90, 'sine', 0.08);
  window.setTimeout(() => playTone(enabled, 880, 90, 'sine', 0.08), 140);
  window.setTimeout(() => playTone(enabled, 1174.66, 180, 'sine', 0.09), 280);
}
