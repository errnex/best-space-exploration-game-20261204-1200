// Small synthesised sounds, all made with the Web Audio API and nothing else:
// a filtered-noise engine hum while thrusting, a soft ping while scanning, a
// two-note chime when a discovery lands, and a low thud for docking and hits.
// The context only starts after the player's first key or click, and every
// call is safe when audio is unavailable.

export function createAudio() {
  let context = null;
  let master = null;
  let thrustGain = null;
  let lastPing = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.12;
      master.connect(context.destination);
      const length = context.sampleRate;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      thrustGain = context.createGain();
      thrustGain.gain.value = 0;
      noise.connect(filter);
      filter.connect(thrustGain);
      thrustGain.connect(master);
      noise.start();
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (!ensure()) return;
    try {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const start = context.currentTime + when;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.05);
    } catch {
      // Sound is garnish: a failed note never stops the game.
    }
  }

  return {
    unlock,
    /** Fade the engine hum in or out. */
    setThrust(on) {
      if (!ensure() || !thrustGain) return;
      try {
        thrustGain.gain.setTargetAtTime(on ? 0.5 : 0, context.currentTime, 0.08);
      } catch {
        // Ignore.
      }
    },
    /** One soft ping; throttled by the caller to about twice a second. */
    scanPing(now) {
      if (now - lastPing < 0.45) return;
      lastPing = now;
      tone(1240, 0.14, 'sine', 0.16);
    },
    /** A discovery lands: two rising notes. */
    chime() {
      tone(659, 0.22, 'sine', 0.4);
      tone(988, 0.34, 'sine', 0.35, 0.11);
    },
    /** A low thud for docking, salvage and hull hits. */
    thud() {
      tone(82, 0.28, 'sine', 0.5);
    },
    click() {
      tone(520, 0.07, 'triangle', 0.25);
    },
  };
}
