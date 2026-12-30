// Short tones made on the spot. Browsers keep sound off until the player presses something, so the first press turns it on.
const audio = new AudioContext();
for (const type of ['pointerup', 'keydown']) {
  addEventListener(type, () => void audio.resume());
}
document.addEventListener('visibilitychange', () => void (document.hidden ? audio.suspend() : audio.resume()));

const master = new GainNode(audio, { gain: 0.5 });
master.connect(audio.destination);

let muted = false;
export const isMuted = () => muted;
export function mute(value: boolean) {
  muted = value;
  master.gain.value = value ? 0 : 0.5;
}

function tone(frequency: number, { at = 0, long = 0.14, volume = 0.3, type = 'triangle' as OscillatorType, slide = 1 } = {}) {
  if (muted || audio.state !== 'running') return;
  const start = audio.currentTime + at;
  const oscillator = new OscillatorNode(audio, { frequency, type });
  const gain = new GainNode(audio, { gain: 0 });
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * slide, start + long);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + long);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + long);
}

const tune = (notes: number[], step: number, long = 0.22) => notes.forEach((note, i) => tone(note, { at: i * step, long }));

export const sounds = {
  jump: () => tone(330, { slide: 1.9, long: 0.16, volume: 0.18 }),
  thud: () => tone(120, { slide: 0.5, long: 0.12, volume: 0.35, type: 'sine' }),
  right: () => tune([523, 659, 784, 1047], 0.07),
  pick: () => tone(587, { long: 0.12, volume: 0.22 }),
  mend: () => tune([392, 587], 0.08, 0.12),
  wrong: () => {
    tone(220, { slide: 0.7, long: 0.22 });
    tone(165, { at: 0.16, slide: 0.6, long: 0.35 });
  },
  bump: () => tone(160, { slide: 0.5, long: 0.2, type: 'square', volume: 0.14 }),
  tip: () => tone(500, { slide: 0.4, long: 0.25 }),
  home: () => tune([523, 523, 659, 784, 659, 784, 1047], 0.15, 0.4),
};
