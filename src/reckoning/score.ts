// Ringing metal, bowed strings and a pitched skin drum. Each voice is routed
// to the supplied bus, so highlights never use a microphone or speaker capture.
export function voice(
  ac: AudioContext,
  out: AudioNode,
  kind: "bell" | "drum" | "strings",
  hz: number,
  t: number,
  length: number,
  volume: number,
  pos = 0,
) {
  const send = ac.createGain(),
    pan = ac.createStereoPanner();
  pan.pan.value = pos;
  send.connect(pan).connect(out);
  const bowed = kind === "strings",
    drum = kind === "drum";
  send.gain.setValueAtTime(0.00001, t);
  send.gain.linearRampToValueAtTime(
    volume,
    t + (bowed ? length * 0.24 : 0.007),
  );
  send.gain.exponentialRampToValueAtTime(
    volume * (bowed ? 0.62 : 0.18),
    t + length * 0.65,
  );
  send.gain.exponentialRampToValueAtTime(0.00001, t + length);
  const partials = bowed
    ? [0.996, 1.004, 2.006]
    : drum
      ? [1, 1.59, 2.14]
      : [1, 2.003, 2.71, 4.08, 5.43];
  for (const [i, r] of partials.entries()) {
    const o = ac.createOscillator(),
      level = ac.createGain();
    o.type = bowed ? "triangle" : "sine";
    const base = hz * r;
    o.frequency.setValueAtTime(base * (drum ? 2.8 : 1), t);
    if (drum) o.frequency.exponentialRampToValueAtTime(base, t + 0.087);
    o.frequency.exponentialRampToValueAtTime(
      base * (drum ? 0.68 : bowed ? 1.009 : 0.997),
      t + length,
    );
    level.gain.setValueAtTime((bowed ? 0.46 : 1) / (1 + i * 0.84), t);
    if (i && !bowed)
      level.gain.exponentialRampToValueAtTime(
        0.0001,
        t + length / (1 + 0.38 * i),
      );
    o.connect(level).connect(send);
    o.start(t);
    o.stop(t + length);
  }
}
export function hall(ac: AudioContext, bus: AudioNode) {
  const echo = ac.createConvolver(),
    wet = ac.createGain();
  const impulse = ac.createBuffer(
    2,
    Math.floor(ac.sampleRate * 1.65),
    ac.sampleRate,
  );
  let seed = 2026;
  for (let i = 0; i < 2; i++) {
    const wave = impulse.getChannelData(i);
    let low = 0;
    for (let j = 1400; j < wave.length; j++) {
      seed = (Math.imul(1664525, seed) + 1013904223) | 0;
      low = low * 0.62 + (0.38 * seed) / 2147483648;
      wave[j] = low * (1 - j / wave.length) ** 3;
    }
  }
  echo.buffer = impulse;
  wet.gain.value = 0.31;
  echo.connect(wet).connect(bus);
  const mix = ac.createGain();
  mix.connect(bus);
  mix.connect(echo);
  return mix;
}
export function highlightScore(
  ac: AudioContext,
  bus: AudioNode,
  duration: number,
  won: boolean,
  ward: boolean,
) {
  const dry = hall(ac, bus);
  const t = ac.currentTime + 0.025,
    beat = (duration - 1.5) / 16;
  const phrase = [0, 7, 15, 14, 10, 5, 12, 7, 3, 10, 15, 17, 19, 14, 10, 7];
  for (let j = 0; j < 16; j++) {
    const at = t + beat * j;
    if (j % 4 === 0)
      voice(
        ac,
        dry,
        "strings",
        [110, 82.41, 65.41, 98][j / 4],
        at,
        beat * 5,
        0.22,
      );
    if (j % 2 === 0 || j >= 12)
      voice(ac, dry, "drum", j % 4 ? 84 : 56, at, 0.48, j % 4 ? 0.12 : 0.26);
    voice(
      ac,
      dry,
      "bell",
      220 * 2 ** (phrase[j] / 12),
      at,
      1.14,
      j % 4 ? 0.048 : 0.095,
      Math.sin(j * 2) * 0.52,
    );
  }
  const end = t + beat * 16;
  voice(ac, dry, "drum", 54, end, 0.9, 0.34);
  for (const [j, r] of (won ? [1, 1.5, 2, 2.5] : [1, 1.2, 1.5, 2]).entries())
    voice(
      ac,
      dry,
      "bell",
      (ward ? 220 : 146.83) * r,
      end + j * 0.073,
      1.23,
      0.102,
      (j - 1.5) * 0.34,
    );
}
