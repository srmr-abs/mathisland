// Browsers keep sound off until the player presses something, so the first press turns it on.
const audio = new AudioContext();
for (const type of ['pointerup', 'keydown']) {
  addEventListener(type, () => void audio.resume());
}

// A short tone, handy before there are real sound files.
export function beep(frequency = 440, seconds = 0.12, volume = 0.2) {
  const tone = new OscillatorNode(audio, { frequency });
  const gain = new GainNode(audio, { gain: volume });
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + seconds);
}

// Plays a sound that came from loadSound() in assets.ts.
export function play(sound: AudioBuffer, { volume = 1, loop = false } = {}) {
  const source = new AudioBufferSourceNode(audio, { buffer: sound, loop });
  source.connect(new GainNode(audio, { gain: volume })).connect(audio.destination);
  source.start();
  return source; // call .stop() on it to end a loop
}

export const decode = (data: ArrayBuffer) => audio.decodeAudioData(data);
