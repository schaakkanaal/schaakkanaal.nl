// Original synthesized Schaakkanaal sound effects, selected in Sound Lab 0.1/0.2.
// No external audio samples. The success tone is intentionally kept separate.
export function soundEventForMove(move, isCheck) {
  if (move.promotion || move.flags?.includes("p")) return "promotion";
  if (move.flags?.includes("k") || move.flags?.includes("q")) return "castle";
  if (isCheck) return "check";
  if (move.captured) return "capture";
  return "move";
}

export function createMinimalSounds(context) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  const noiseCache = new Map();

  function mode(t, f, a, d, attack = .002) {
    const o = context.createOscillator(), g = context.createGain();
    o.type = "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(.00001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.00002, a), t + attack);
    g.gain.exponentialRampToValueAtTime(.00001, t + d);
    o.connect(g); g.connect(master);
    o.onended = () => { o.disconnect(); g.disconnect(); };
    o.start(t); o.stop(t + d + .02);
  }

  function noise(t, amp, d, hz, q = .5) {
    let b = noiseCache.get(d);
    if (!b) {
      b = context.createBuffer(1, Math.ceil(context.sampleRate * d), context.sampleRate);
      const x = b.getChannelData(0);
      let seed = 59481;
      for (let i = 0; i < x.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        x[i] = (seed / 2147483648) * Math.min(1, i / (context.sampleRate * .0015)) *
          Math.exp(-i / (context.sampleRate * d * .19));
      }
      noiseCache.set(d, b);
    }
    const s = context.createBufferSource(), f = context.createBiquadFilter(), g = context.createGain();
    s.buffer = b; f.type = "lowpass"; f.frequency.value = hz; f.Q.value = q;
    g.gain.value = amp;
    s.connect(f); f.connect(g); g.connect(master);
    s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    s.start(t);
  }

  function tap(t, strength = 1) {
    noise(t, .08 * strength, .025, 1700);
    mode(t, 480, .18 * strength, .047, .003);
    mode(t, 740, .045 * strength, .028, .002);
  }

  function setVolume(volume) {
    master.gain.setValueAtTime(Math.max(0, Math.min(1, volume / 100)), context.currentTime);
  }

  function play(event, volume) {
    if (!volume || context.state !== "running") return;
    setVolume(volume);
    const t = context.currentTime + .015;
    switch (event) {
      case "capture": // B: deeper single tap
        mode(t, 270, .20, .075, .004);
        mode(t, 520, .06, .04, .003);
        noise(t, .08, .033, 1250);
        break;
      case "check": // A: warm short tone
        tap(t, .55);
        mode(t + .035, 660, .10, .13, .012);
        break;
      case "castle": // C: calm double tap
        tap(t, .7);
        tap(t + .14, .51);
        break;
      case "promotion": // B: warm bell tone
        tap(t, .55);
        mode(t + .045, 440, .10, .23, .015);
        mode(t + .045, 880, .025, .11, .015);
        break;
      default: // Minimal – exact original move from Sound Lab 0.1
        tap(t, .72);
    }
  }
  return { play, setVolume };
}
