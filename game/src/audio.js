// Synthesised sounds, all WebAudio oscillators — no audio files, no network.
// The collect blip climbs in pitch with the combo, so a streak sounds like a
// streak. Nothing here runs until the first user gesture creates the context,
// so the screenshot scenes stay silent.
export function createAudio() {
  const audio = { context: null, muted: false };

  function ensure() {
    if (audio.context) return audio.context;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      audio.context = new Context();
    } catch {
      audio.context = null;
    }
    return audio.context;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (audio.muted) return;
    const context = ensure();
    if (!context) return;
    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
      gain.gain.setValueAtTime(volume, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + seconds);
    } catch {
      // A browser that refuses audio never stops the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    get muted() {
      return audio.muted;
    },
    /** A collect blip; `combo` (1..5) lifts the pitch. */
    collect(combo, sun) {
      const base = sun ? 660 : 440;
      tone(base * (1 + 0.09 * (combo - 1)), 0.12, 'sine', 0.16, base * 1.5 * (1 + 0.09 * (combo - 1)));
    },
    dash() {
      tone(300, 0.18, 'triangle', 0.1, 900);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.2, 55);
    },
    wave() {
      tone(523, 0.1, 'sine', 0.14);
      setTimeout(() => tone(659, 0.1, 'sine', 0.14), 90);
      setTimeout(() => tone(784, 0.16, 'sine', 0.14), 180);
    },
    over() {
      tone(392, 0.22, 'triangle', 0.16, 370);
      setTimeout(() => tone(311, 0.22, 'triangle', 0.16, 294), 200);
      setTimeout(() => tone(233, 0.4, 'triangle', 0.16, 196), 400);
    },
  };
}
