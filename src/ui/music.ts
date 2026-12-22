import { audioContext } from './audio';

/*
 * Background music: one looping track, routed through a Web Audio gain node because iOS ignores
 * HTMLAudioElement.volume. The file is loaded into a blob URL first: Safari asks for media in byte
 * ranges, which the service worker's precache can't answer, so playing the blob also works offline.
 * Browsers only start audio from a tap, so the first tap anywhere starts it.
 */
const SRC = `${import.meta.env.BASE_URL}audio/bouncy-lounge-groove.mp3`;
/** Keeps the music under the clicks and reveal chimes. */
const MAX_GAIN = 0.5;
const FADE_S = 0.4;

let el: HTMLAudioElement | null = null;
let gain: GainNode | null = null;
let wanted = false;
let level = 0.5;
let started = false;

function target(): number {
  // Squared so the slider feels even to the ear.
  return wanted ? level * level * MAX_GAIN : 0;
}

function fadeTo(value: number) {
  if (gain) {
    const ac = gain.context;
    const now = ac.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(value, now + FADE_S);
  } else if (el) {
    el.volume = Math.min(1, value / MAX_GAIN);
  }
}

/** Must run inside a tap handler on iOS. */
function play() {
  if (!el || !wanted || document.hidden) return;
  const ac = audioContext();
  if (ac && !gain) {
    try {
      gain = ac.createGain();
      gain.gain.value = 0;
      ac.createMediaElementSource(el).connect(gain).connect(ac.destination);
    } catch {
      gain = null;
    }
  }
  if (el.paused) el.play().catch(() => undefined);
  fadeTo(target());
}

function stop() {
  fadeTo(0);
  window.setTimeout(() => {
    if (el && !wanted) el.pause();
  }, FADE_S * 1000 + 50);
}

/** Loads the track and starts listening for the first tap. Safe to call more than once. */
export function startMusic() {
  if (started || typeof window === 'undefined') return;
  started = true;
  fetch(SRC)
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((blob) => {
      el = new Audio(URL.createObjectURL(blob));
      el.loop = true;
      el.preload = 'auto';
    })
    .catch(() => undefined);
  const kick = () => {
    if (wanted && el?.paused) play();
  };
  document.addEventListener('pointerdown', kick, true);
  document.addEventListener('keydown', kick, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) el?.pause();
    else if (wanted) play(); // may need the next tap on iOS; kick() covers that
  });
}

/** Applies the music settings. Call it from the tap that changed them so iOS lets it start. */
export function setMusic(on: boolean, volume: number) {
  wanted = on;
  level = volume;
  if (on) play();
  else stop();
}
