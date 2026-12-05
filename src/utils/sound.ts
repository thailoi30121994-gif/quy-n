// Bộ tổng hợp hiệu ứng âm thanh bằng Web Audio API (không phụ thuộc file âm thanh ngoài)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.22,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playClickSound(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 560, now, 0.06, 'triangle', 0.12);
}

export function playCorrectSound(enabled: boolean, streak = 1) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Chuỗi hợp âm tăng vui tai (C5 - E5 - G5 - C6), cao hơn một chút khi có streak
  const semitoneBoost = Math.min(streak - 1, 5);
  const ratio = Math.pow(2, semitoneBoost / 12);
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((n, i) => {
    playTone(ctx, n * ratio, now + i * 0.065, 0.22, i === 3 ? 'triangle' : 'sine', 0.2);
  });
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Tiếng bíp trầm nhẹ nhàng, thân thiện với trẻ em
  playTone(ctx, 310, now, 0.14, 'triangle', 0.16);
  playTone(ctx, 240, now + 0.12, 0.22, 'sine', 0.15);
}

export function playVictorySound(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Nhạc chúc mừng vui nhộn
  const melody = [
    { f: 523.25, t: 0, d: 0.14 },
    { f: 659.25, t: 0.12, d: 0.14 },
    { f: 783.99, t: 0.24, d: 0.14 },
    { f: 1046.5, t: 0.36, d: 0.35 },
    { f: 783.99, t: 0.54, d: 0.14 },
    { f: 1046.5, t: 0.68, d: 0.5 },
  ];
  melody.forEach((note) => {
    playTone(ctx, note.f, now + note.t, note.d, 'triangle', 0.22);
  });

  // Hiệu ứng tiếng vỗ tay nhẹ tổng hợp từ filtered noise
  const clapTimes = [0.45, 0.58, 0.72, 0.84, 0.96, 1.1, 1.24, 1.38];
  clapTimes.forEach((offset) => {
    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (bufferSize * 0.25));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100 + Math.random() * 450;
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now + offset);
  });
}
