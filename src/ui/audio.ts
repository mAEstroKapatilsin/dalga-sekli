/** One shared AudioContext for the sound effects and the music, created on first use. */
let audio: AudioContext | null = null;

export function audioContext(): AudioContext | null {
  try {
    if (!audio) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
    }
    if (audio.state === 'suspended') void audio.resume();
    return audio;
  } catch {
    return null;
  }
}
