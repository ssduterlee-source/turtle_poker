let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
const MASTER_VOLUME = 1.4;

function getAudioContext(): AudioContext | null {
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  audioContext ??= new AudioContextConstructor();
  return audioContext;
}

function getMasterGain(context: AudioContext): GainNode {
  if (!masterGain) {
    masterGain = context.createGain();
    masterGain.gain.value = MASTER_VOLUME;
    masterGain.connect(context.destination);
  }
  return masterGain;
}

function withResumedAudio(play: (context: AudioContext) => void) {
  const context = getAudioContext();
  if (!context) return;

  if (context.state === 'suspended') {
    void context.resume().then(() => play(context)).catch(() => undefined);
  } else {
    play(context);
  }
}

function playNoise(
  context: AudioContext,
  start: number,
  duration: number,
  volume: number,
  centerFrequency: number,
) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.random() * 2 - 1;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFrequency, start);
  filter.Q.setValueAtTime(0.65, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.05);
  gain.gain.setValueAtTime(volume, start + duration * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(getMasterGain(context));
  source.start(start);
  source.stop(start + duration);
}

function playTone(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  endingFrequency = frequency,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endingFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endingFrequency, start + duration);
  }
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(getMasterGain(context));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.01);
}

export function playCardFeedback() {
  if (typeof navigator.vibrate === 'function') navigator.vibrate(12);

  withResumedAudio((context) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime;

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(520, start);
    oscillator.frequency.exponentialRampToValueAtTime(310, start + 0.07);
    gain.gain.setValueAtTime(0.055, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);
    oscillator.connect(gain);
    gain.connect(getMasterGain(context));
    oscillator.start(start);
    oscillator.stop(start + 0.08);
  });
}

export function playPyramidPairSound() {
  withResumedAudio((context) => {
    const start = context.currentTime;
    playNoise(context, start, 0.09, 0.045, 2300);
    playTone(context, 659.25, start, 0.2, 0.04, 'sine');
    playTone(context, 987.77, start + 0.055, 0.28, 0.045, 'sine');
  });
}

export function playPyramidKingSound() {
  withResumedAudio((context) => {
    playTone(context, 880, context.currentTime, 0.18, 0.04, 'triangle', 660);
  });
}

export function playPyramidMismatchSound() {
  withResumedAudio((context) => {
    const start = context.currentTime;
    playTone(context, 311.13, start, 0.13, 0.035, 'triangle', 261.63);
    playTone(context, 207.65, start + 0.065, 0.14, 0.03, 'triangle', 196);
  });
}

export function playPyramidStartSounds() {
  withResumedAudio((context) => {
    const start = context.currentTime + 0.02;
    playNoise(context, start, 0.75, 0.12, 1850);

    for (let index = 0; index < 28; index += 1) {
      const noteStart = start + 0.82 + index * 0.045;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(index % 3 === 0 ? 285 : 360, noteStart);
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.035, noteStart + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.055);
      oscillator.connect(gain);
      gain.connect(getMasterGain(context));
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.06);
    }
  });
}

export function playPyramidFlipSound() {
  withResumedAudio((context) => {
    const start = context.currentTime;
    playNoise(context, start, 0.1, 0.09, 2400);

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(760, start);
    oscillator.frequency.exponentialRampToValueAtTime(420, start + 0.09);
    gain.gain.setValueAtTime(0.045, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
    oscillator.connect(gain);
    gain.connect(getMasterGain(context));
    oscillator.start(start);
    oscillator.stop(start + 0.11);
  });
}

export function playWinCelebrationSound() {
  withResumedAudio((context) => {
    const start = context.currentTime;
    const playNote = (
      frequency: number,
      offset: number,
      duration: number,
      volume: number,
      type: OscillatorType = 'sine',
    ) => {
      const noteStart = start + offset;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(volume, noteStart + Math.min(0.06, duration / 4));
      gain.gain.setValueAtTime(volume, noteStart + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + duration);
      oscillator.connect(gain);
      gain.connect(getMasterGain(context));
      oscillator.start(noteStart);
      oscillator.stop(noteStart + duration + 0.01);
    };

    const melody = [
      [659.25, 0, 0.38],
      [783.99, 0.34, 0.38],
      [987.77, 0.68, 0.5],
      [1318.51, 1.12, 0.8],
      [987.77, 2.02, 0.3],
      [1174.66, 2.3, 0.3],
      [1318.51, 2.58, 0.42],
    ] as const;
    melody.forEach(([frequency, offset, duration]) => {
      playNote(frequency, offset, duration, 0.055, 'triangle');
    });

    [523.25, 659.25, 783.99, 1046.5].forEach((frequency) => {
      playNote(frequency, 3.02, 1.05, 0.032);
    });
  });
}

export function playFailureSound() {
  withResumedAudio((context) => {
    const start = context.currentTime;
    const notes = [
      { frequency: 493.88, offset: 0, duration: 0.32 },
      { frequency: 392, offset: 0.28, duration: 0.36 },
      { frequency: 293.66, offset: 0.6, duration: 0.62 },
    ];

    notes.forEach(({ frequency, offset, duration }) => {
      const noteStart = start + offset;
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.94, noteStart + duration);
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.linearRampToValueAtTime(0.045, noteStart + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, noteStart + duration);
      oscillator.connect(gain);
      gain.connect(getMasterGain(context));
      oscillator.start(noteStart);
      oscillator.stop(noteStart + duration + 0.01);
    });
  });
}
