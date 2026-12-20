/**
 * 程序化冷峻哥特打击音效器（零外部音频文件，默认静音，不抢 iOS 后台音乐焦点）
 */
let audioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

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

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer) return cachedNoiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.45);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buf;
  return buf;
}

function playNoiseBurst(
  enabled: boolean,
  durationMs: number,
  filterType: BiquadFilterType,
  startFreq: number,
  endFreq: number,
  gainVal: number,
  q: number = 1.2
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = durationMs / 1000;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  } catch {
    // 忽略音频上下文限制
  }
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

/** 石刻滚轴机械咔哒声 */
export function playReelTick(enabled: boolean): void {
  playTone(enabled, 145, 24, 'square', 0.025);
  playNoiseBurst(enabled, 22, 'bandpass', 1200, 500, 0.03, 2.2);
}

/** 三列依次落石锁声 */
export function playReelStop(enabled: boolean, col: number): void {
  const freqs = [165, 196, 246.94];
  playTone(enabled, freqs[col] ?? 180, 75, 'triangle', 0.08);
  playNoiseBurst(enabled, 48, 'lowpass', 950, 180, 0.065, 1.0);
}

/** 近战重劈 / 盾撞：带通刀风噪音 + 金属闷响 */
export function playSlashSfx(enabled: boolean): void {
  playNoiseBurst(enabled, 130, 'bandpass', 2400, 320, 0.11, 1.6);
  playTone(enabled, 160, 100, 'sawtooth', 0.055);
}

/** 游侠疾风连射：高频破风箭啸 + 弓弦微震 */
export function playArrowSfx(enabled: boolean): void {
  playNoiseBurst(enabled, 95, 'highpass', 3200, 900, 0.075, 1.4);
  playTone(enabled, 620, 60, 'triangle', 0.04);
  window.setTimeout(() => playNoiseBurst(enabled, 85, 'highpass', 3500, 1100, 0.06, 1.4), 75);
}

/** 法师骨雷：电弧噼啪爆裂噪音 + 深沉低频轰鸣 */
export function playThunderSfx(enabled: boolean): void {
  playNoiseBurst(enabled, 210, 'bandpass', 1800, 140, 0.13, 0.9);
  playTone(enabled, 92, 200, 'sawtooth', 0.085);
}

/** 战吼旗手：沉稳战号五度双音 */
export function playWarcrySfx(enabled: boolean): void {
  playTone(enabled, 196, 180, 'sawtooth', 0.04);
  playTone(enabled, 293.66, 220, 'triangle', 0.06);
}

/** 护盾完全格挡：厚重铁盾金属撞击鸣响 */
export function playShieldBlockSfx(enabled: boolean): void {
  playNoiseBurst(enabled, 85, 'bandpass', 1600, 700, 0.09, 3.0);
  playTone(enabled, 420, 160, 'triangle', 0.07);
  playTone(enabled, 630, 120, 'sine', 0.05);
}

/** 筹码/加倍率连跳：沿五声音阶清脆爬升 */
export function playChipPop(enabled: boolean, stepIdx: number): void {
  const f = PENTATONIC_FREQS[Math.min(stepIdx, PENTATONIC_FREQS.length - 1)];
  playTone(enabled, f, 70, 'triangle', 0.06);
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

/** 军团合击重锤砸血条：低频重炮 + 低通冲击噪音 */
export function playHeavyImpact(enabled: boolean): void {
  if (!enabled) return;
  playNoiseBurst(enabled, 190, 'lowpass', 720, 95, 0.15, 0.8);
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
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
