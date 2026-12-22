import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadSettings, saveSettings, type Settings } from '../game';
import { audioContext } from './audio';
import { setMusic, startMusic } from './music';

interface Feedback {
  /** One short detent tick (needle passing an insert). */
  tick(): void;
  /** Flipper press / lock. */
  thunk(): void;
  /** Reveal: a chime whose pitch rises with the points. */
  chime(points: number): void;
}

interface SettingsCtx {
  settings: Settings;
  update(patch: Partial<Settings>): void;
  /** True when the in-app setting or the OS asks for reduced motion. */
  reduced: boolean;
  fx: Feedback;
}

const Ctx = createContext<SettingsCtx | null>(null);

function useSystemReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' && !!window.matchMedia ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return match;
}

/* ---------- Sound effects: tiny synthesized blips, no audio files ---------- */

function blip(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    /* audio unavailable */
  }
}

function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    /* not supported */
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const system = useSystemReducedMotion();
  const reduced = settings.reducedMotion || system;

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  }, [reduced]);

  const current = useRef(settings);
  useEffect(() => {
    startMusic();
    setMusic(current.current.music, current.current.musicVolume);
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    const next = { ...current.current, ...patch };
    current.current = next;
    saveSettings(next);
    // Applied here, inside the tap, so iOS allows the music to start.
    if ('music' in patch || 'musicVolume' in patch) setMusic(next.music, next.musicVolume);
    setSettings(next);
  }, []);

  const fx = useMemo<Feedback>(
    () => ({
      tick() {
        if (settings.haptics) vibrate(6);
        if (settings.sound) blip(1800, 0.025, 'square', 0.03);
      },
      thunk() {
        if (settings.haptics) vibrate(18);
        if (settings.sound) blip(140, 0.12, 'triangle', 0.18);
      },
      chime(points: number) {
        if (settings.haptics) vibrate(points >= 4 ? [30, 40, 30, 40, 60] : points > 0 ? [25, 40, 25] : 20);
        if (!settings.sound) return;
        const base = points >= 4 ? 784 : points >= 3 ? 659 : points >= 2 ? 523 : 262;
        blip(base, 0.18, 'square', 0.06);
        if (points > 0) blip(base * 1.5, 0.22, 'square', 0.05, 0.12);
        if (points >= 4) blip(base * 2, 0.35, 'square', 0.05, 0.26);
      },
    }),
    [settings.haptics, settings.sound],
  );

  const value = useMemo(() => ({ settings, update, reduced, fx }), [settings, update, reduced, fx]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings outside SettingsProvider');
  return v;
}
