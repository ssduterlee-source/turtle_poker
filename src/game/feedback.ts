let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  audioContext ??= new AudioContextConstructor();
  return audioContext;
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
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.08);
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
      gain.connect(context.destination);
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
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + duration + 0.01);
    });
  });
}
