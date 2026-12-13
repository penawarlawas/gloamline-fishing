let context;
let enabled = true;

function ctx() {
  if (!context) context = new AudioContext();
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, duration, type = 'sine', volume = .04, slide = 0) {
  if (!enabled) return;
  const audio = ctx();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
  oscillator.frequency.linearRampToValueAtTime(frequency + slide, audio.currentTime + duration);
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(); oscillator.stop(audio.currentTime + duration);
}

export const sound = {
  cast() { tone(210, .32, 'sine', .06, 320); },
  splash() { tone(90, .38, 'triangle', .075, -42); },
  bite() { tone(520, .1, 'square', .045, 160); setTimeout(() => tone(720, .16, 'sine', .035, 80), 85); },
  reel() { tone(125, .055, 'triangle', .018, 25); },
  danger() { tone(72, .12, 'sawtooth', .035, -18); },
  catch() { [262, 330, 392, 523].forEach((n, i) => setTimeout(() => tone(n, .45, 'triangle', .045, 24), i * 95)); },
  lost() { tone(180, .5, 'sine', .05, -110); },
  win() { [196, 247, 294, 392, 494].forEach((n, i) => setTimeout(() => tone(n, .7, 'sine', .045, 18), i * 120)); },
};

export function toggleSound() { enabled = !enabled; return enabled; }
export function soundEnabled() { return enabled; }
