// Synthesized at a fixed sample rate so timing and pitch are independent of the
// device's output rate. All randomness here is separate from the simulation.
const rate = 24000,
  tau = 2 * Math.PI;
function createBank(ctx) {
  const bank = {};
  let seed = 74011;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function clip(name, duration, channels = 1) {
    const buffer = (bank[name] = ctx.createBuffer(
      channels,
      Math.ceil(duration * rate),
      rate,
    ));
    // f1 and f2 are the initial and final tone pitches. A negative f1 selects
    // filtered noise, with f2 controlling the low-pass corner.
    return (
      at,
      seconds,
      volume,
      f1,
      f2 = f1,
      attack = 0.002,
      pan = 0,
      decay = 5,
    ) => {
      const start = Math.round(at * rate),
        length = Math.ceil(seconds * rate);
      let phase = 0,
        low = 0,
        base = 0;
      const k = 1 - Math.exp((-tau * f2) / rate),
        hp = 1 - Math.exp((-tau * -f1) / rate);
      const left = buffer.getChannelData(0),
        right = channels === 2 ? buffer.getChannelData(1) : null;
      for (let j = 0; j < length; j++) {
        let i = (start + j) % buffer.length,
          t = j / length,
          s;
        if (f1 < 0) {
          low += k * (random() * 2 - 1 - low);
          base += hp * (low - base);
          s = low - base;
        } else {
          phase += (tau * (f2 + (f1 - f2) * Math.exp(-t * 8))) / rate;
          s = Math.sin(phase);
        }
        const a =
          volume *
          Math.min(1, j / (attack * rate), (length - j) / 120) *
          Math.exp(-t * decay) *
          s;
        left[i] += a * (1 - Math.max(0, pan));
        if (right) right[i] += a * (1 + Math.min(0, pan));
      }
    };
  }
  function chord(name, notes, len = 0.17, gain = 0.16) {
    const layer = clip(name, notes.length * len + 0.58);
    notes.forEach((f, i) => {
      layer(i * len, 0.48, gain, f, f, 0.006);
      layer(i * len, 0.27, gain * 0.3, 2.003 * f, 2 * f, 0.003);
    });
  }
  chord("start", [196, 294, 392], 0.095);
  chord("Victory", [293.66, 370, 440, 587.33, 880], 0.13);
  chord("Defeat", [293.66, 246.94, 196, 146.83], 0.17);
  chord("Draw", [220, 294, 220]);
  chord("rotate", [660, 440, 660], 0.075, 0.11);
  chord("held", [392, 587], 0.08, 0.105);
  chord("lost", [330, 220], 0.08, 0.105);
  chord("out", [698, 932], 0.055, 0.14);
  chord("respawn", [220, 440], 0.075, 0.1);
  chord("warning", [660, 660], 0.125, 0.12);
  let layer = clip("click", 0.11);
  layer(0, 0.062, 0.13, 910, 485);
  layer(0, 0.07, 0.17, -900, 5200);
  layer = clip("hit", 0.18);
  layer(0, 0.08, 0.25, -2000, 9200);
  layer(0.009, 0.125, 0.15, 1580, 1140);
  layer = clip("hurt", 0.35);
  layer(0, 0.31, 0.49, 121, 48);
  layer(0.005, 0.26, 0.52, -70, 1100);
  layer = clip("thump", 0.21);
  layer(0, 0.15, 0.37, -200, 2300);
  layer(0.014, 0.18, 0.18, 268, 133);
  layer = clip("ping", 0.38);
  layer(0, 0.14, 0.34, -880, 6300);
  layer(0.009, 0.24, 0.13, 1620, 1577);
  layer(0, 0.31, 0.093, 918, 869);
  for (let i = 0; i < 6; i++) {
    const f = [108, 86, 154, 175, 189, 145][i],
      l = [0.36, 0.45, 0.25, 0.22, 0.28, 0.31][i];
    layer = clip("fire" + i, 0.62);
    layer(0, 0.058, 0.54, -1100, 7100 + i * 330, 0.0004);
    layer(0.002, l, 0.53, 2.7 * f, f * 0.68, 0.001);
    layer(0.001, l * 0.83, 0.83, -90, 1680 + 250 * i);
    layer(0.013, l * 0.6, 0.18, f * 4.26, f * 2.1);
    layer(0.047, l, 0.32, -160, 1500, 0.013);
    layer(0.092, 0.46, 0.21, -75, 970, 0.021);
  }
  for (const [name, high, low, duration] of [
    ["snow", 3800, 140, 0.24],
    ["deck", 1550, 103, 0.17],
    ["rail", 5200, 155, 0.21],
    ["land", 1300, 78, 0.32],
  ]) {
    for (let v = 0; v < 3; v++) {
      layer = clip(name + v, duration + 0.18);
      layer(
        0,
        duration,
        name === "snow" ? 0.13 : 0.23,
        low * 1.51,
        low * 0.62,
        0.004,
      );
      layer(0, duration, 0.42, -55, high, 0.004);
      layer(0.038, duration * 0.72, 0.21, -220, high * 1.3, 0.006);
      if (name === "rail") {
        layer(0.004, 0.31, 0.109, 564 + v * 25, 538 + v * 25);
        layer(0.018, 0.22, 0.06, 1437, 1417);
      }
      if (name === "snow")
        for (let j = 0; j < 12; j++)
          layer(random() * 0.105, 0.082, 0.11, -840, 6500, 0.009);
    }
  }
  for (let [name, f] of [
    ["cloth", 840],
    ["draw", 1450],
    ["clack", 3400],
    ["snap", 4700],
  ]) {
    layer = clip(name, 0.31);
    layer(0, 0.22, 0.34, -155, f, 0.024);
    if (name !== "cloth") {
      layer(0.044, 0.09, 0.31, -780, f * 2, 0.0007);
      layer(0.047, 0.1, 0.14, f * 0.47, f * 0.22);
      layer(0.093, 0.11, 0.19, -340, f, 0.001);
    }
  }
  // Stereo ambience loops. Layers crossing the loop boundary wrap in clip().
  for (let winter of [0, 1]) {
    layer = clip(winter ? "frost" : "port", 12, 2);
    for (let j = 0; j < 12; j++) {
      layer(
        j,
        4,
        0.12,
        -50,
        winter ? 420 : 220,
        1.12,
        Math.sin(j * 1.5) * 0.86,
        2.8,
      );
      layer(
        j + 0.25,
        2.5,
        0.024,
        -430,
        winter ? 1980 : 780,
        0.55,
        Math.cos(j) * 0.8,
        3,
      );
    }
    if (winter) {
      for (let j = 0; j < 2; j++)
        for (let f of [174, 220, 261])
          layer(3 + j * 1.12, 1.43, 0.014, f + 2, f, 0.2, 0.52, 2.3);
      for (let j = 0; j < 9; j++)
        layer(7 + j * 0.29, 0.47, 0.09, -90, 880, 0.025, 0.72 - j * 0.16);
    } else {
      for (let f of [98, 147]) layer(6, 3.9, 0.028, f, f, 0.52, -0.67, 2.4);
      for (let j = 0; j < 4; j++)
        layer(1.35 + j * 0.53, 0.65, 0.023, 990 + j * 47, 630, 0.042, 0.71);
    }
  }
  layer = clip("theme", 16, 2);
  const notes = [
    110, 164.81, 220, 246.94, 130.81, 196, 246.94, 293.66, 98, 146.83, 196, 220,
    87.31, 130.81, 164.81, 196,
  ];
  for (let i = 0; i < 16; i++) {
    let f = notes[i],
      pan = Math.sin(i * 1.3) * 0.42;
    if (i % 4 === 0) {
      layer(i, 5, 0.155, f / 2, f / 2, 0.42, 0, 2.8);
      layer(i, 4.4, 0.064, f * 1.5, f * 1.5, 0.72, 0.56, 3);
    }
    layer(i + 0.25, 1.45, 0.052, f * 2, f * 2, 0.016, pan);
    layer(i + 0.625, 1.74, 0.024, f * 2.002, f * 2, 0.04, -pan);
    layer(i, 0.63, 0.13, 105, 44, 0.016);
    if (i % 2) layer(i + 0.75, 0.36, 0.05, -260, 1650, 0.016, pan);
  }
  return bank;
}

export function createSound(cfg) {
  let ctx,
    master,
    bank,
    channels,
    loops,
    scene = "home",
    map = 0,
    voices = 0,
    variant = 0;
  const targets = (node, value, speed = 0.025) =>
    node.gain.setTargetAtTime(value, ctx.currentTime, speed);
  function mix() {
    if (!ctx) return;
    targets(master, document.hidden ? 0 : cfg.vol / 100);
    targets(
      channels.effects,
      (cfg.effects / 100) * (scene === "paused" ? 0.22 : 1),
    );
    targets(channels.cues, cfg.cues / 100);
    targets(
      channels.ambience,
      (cfg.ambience / 100) * (scene === "paused" ? 0.32 : 1),
    );
    targets(loops.theme, scene === "home" ? cfg.music / 100 : 0, 0.29);
    targets(loops.port, scene === "home" || !map ? 0.85 : 0, 0.33);
    targets(loops.frost, scene !== "home" && map ? 1 : 0, 0.33);
  }
  function unlock() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return;
    }
    if (!window.AudioContext) return;
    try {
      ctx = new AudioContext();
      bank = createBank(ctx);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -11;
      limiter.knee.value = 8;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.18;
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(limiter).connect(ctx.destination);
      channels = {};
      loops = {};
      for (const k of ["effects", "cues", "ambience"]) {
        const node = (channels[k] = ctx.createGain());
        node.connect(master);
      }
      for (const k of ["theme", "port", "frost"]) {
        const source = ctx.createBufferSource(),
          gain = (loops[k] = ctx.createGain());
        source.buffer = bank[k];
        source.loop = true;
        gain.gain.value = 0;
        source
          .connect(gain)
          .connect(k === "theme" ? master : channels.ambience);
        source.start();
      }
      mix();
      ctx.resume().catch(() => {});
    } catch {
      ctx?.close().catch(() => {});
      ctx = null;
    }
  }
  function play(
    name,
    {
      gain = 1,
      pan = 0,
      distance = 0,
      blocked = false,
      channel = "effects",
      pitch = 1,
    } = {},
  ) {
    if (
      !ctx ||
      ctx.state !== "running" ||
      !cfg.vol ||
      !cfg[channel] ||
      document.hidden
    )
      return;
    if (distance > 0 && voices > 28) return;
    if (["snow", "deck", "rail", "land"].includes(name)) name += variant++ % 3;
    const source = ctx.createBufferSource(),
      amp = ctx.createGain();
    source.buffer = bank[name];
    source.playbackRate.value = pitch;
    amp.gain.value = (gain * (blocked ? 0.36 : 1)) / (1 + 0.13 * distance);
    let tail = source;
    if (blocked || distance > 7) {
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = blocked
        ? 930
        : Math.max(1700, 7600 - distance * 150);
      tail = tail.connect(filter);
    }
    if (pan) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = Math.max(-1, Math.min(1, pan));
      tail = tail.connect(stereo);
    }
    tail.connect(amp).connect(channels[channel]);
    voices++;
    source.onended = () => voices--;
    source.start();
  }
  document.addEventListener("visibilitychange", mix);
  return {
    unlock,
    mix,
    play,
    cue: (name) => play(name, { channel: "cues" }),
    setScene(next, index) {
      scene = next;
      map = index;
      mix();
    },
  };
}
