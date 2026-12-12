import { voice, hall } from "./score";
import { legends, skinOf } from "./lineage";
import { awakenedArt } from "./soul";
import { oracleArt } from "./oracles";
import React, { useEffect, useRef, useState } from "react";
import {
  Face,
  asset,
  art,
  pictures,
  textOf,
  chime,
  portrait,
  Wardrobe,
} from "./visual";
import { type Profile } from "./progress";
import { type Duel } from "./engine";
import { cards, colours, factions, places } from "./catalog";

const seals = [
  ["030", 1, "Each feather on his scale once belonged to a king."],
  ["030", 0, "Every crown cast into the pit returns to his treasury."],
  ["070", 1, "The last light remembers the shape of the first."],
  ["080", 1, "He traded his shadow for a second ending."],
  ["090", 1, "A vow made beneath her moon survives the grave."],
  ["091", 1, "The sky keeps a ledger of unpaid debts."],
  ["090", 0, "The tide carries the names the stones forget."],
  ["070", 0, "Two ravens stand watch over a world that has ended."],
  ["091", 0, "The vault opens to a single note of thunder."],
  ["080", 0, "Before the first tomb there was only the sky."],
] as const;
const lore = [
  "The walls keep a record of every siege. One name is cut deeper than the rest.",
  "The last forge still burns below the city. The dead take turns at the bellows.",
  "Long after the graves were sealed, the roots learned to turn the locks.",
  "A silver mirror shows the choice you almost made.",
  "At the final gate every soul owes a coin.",
];
const tiers = [
  [0, "Bronze"],
  [5, "Foil"],
  [10, "Second portrait"],
  [20, "Living border"],
  [30, "Soul flare"],
  [50, "Crowned"],
  [75, "Ascended"],
  [100, "Eternal"],
] as const;
export function Relic({
  p,
  id,
  edition,
}: {
  p: Profile;
  id: number;
  edition?: number;
}) {
  const [side, flip] = useState(0),
    [record, toggle] = useState(false);
  const c = cards[id],
    wallet = React.useContext(Wardrobe),
    index =
      edition === undefined && !p.portraits[id] && !p.variants[id]
        ? skinOf(wallet, id)
        : -1,
    alt = index >= 0 && awakenedArt(wallet, index),
    activeArt = alt
      ? legends[index][9]
      : p.variants[id] && c.f < 5
        ? 36 * c.f + 29 + ((id % 29) % 7)
        : c.art,
    pic = pictures[activeArt],
    full = alt
      ? art(activeArt)
      : edition === undefined && wallet?.illuminated?.includes(id)
        ? oracleArt(id)
        : portrait(id, p.portraits[id], p.variants[id]),
    n = p.mastery[id] || 0,
    g = seals[id - 145],
    title = tiers.filter(([x]) => n >= x).pop()!,
    next = tiers.find(([x]) => n < x);
  const back = g ? asset("relic/" + g[0] + ".webp") : asset("card-back.jpg");
  return (
    <>
      <button
        aria-label="Flip collectible"
        className={side === 2 ? "flip art-only" : "flip"}
        onClick={() => {
          flip(side === 0 ? 1 : 0);
          chime(p.sound, "lock");
        }}
      >
        <div className={"relic " + (side === 1 ? "turned" : "")}>
          <div className="front">
            {side === 2 ? (
              <img
                src={full}
                alt={c.name + " · full artwork"}
                className="rk-unframed"
              />
            ) : (
              <Face
                large
                edition={edition}
                id={id}
                variant={p.variants[id]}
                token={p.portraits[id]}
                mastery={n}
              />
            )}
          </div>
          <div
            className={
              [146, 154, 148].includes(id) ? "reverse fireback" : "reverse"
            }
            style={{
              backgroundImage:
                "linear-gradient(#0001,transparent 55%,#030511df),url(" +
                back +
                ")",
              backgroundPosition: g ? (g[1] ? "100% 50%" : "0% 50%") : "center",
              backgroundSize: g ? "100% 100%,200% 100%" : "cover",
              ...([146, 154, 148].includes(id)
                ? {
                    backgroundImage: "url(" + asset("relic/fire.webp") + ")",
                    backgroundSize: "210% 315%",
                    backgroundPosition:
                      "97.9% " +
                      [1.5, 50, 98.5][[146, 154, 148].indexOf(id)] +
                      "%",
                  }
                : {}),
            }}
          >
            <img alt="The Crypt" src={asset("relic/signature.png")} />
            <b>{c.name}</b>
            <small>
              {factions[c.f]} · № {pic.tokenId}
            </small>
          </div>
        </div>
      </button>
      <div className="rk-chips faces">
        {["Front", "Reverse", "Art"].map((x, i) => (
          <button
            key={i}
            className={side === i ? "on" : ""}
            onClick={() => flip(i)}
          >
            {x}
          </button>
        ))}
        <button onClick={() => toggle(!record)}>Record</button>
      </div>
      <p>
        {side === 2
          ? "The Crypt · " + String(id + 1).padStart(3, "0") + " / 155"
          : side === 1
            ? g?.[2] || lore[c.f]
            : textOf(id)}
      </p>
      <small>
        {g && title[0] === 10 ? "Prismatic" : title[1]} · {n} duels{" "}
        {next
          ? " · " +
            (g && next[0] === 10 ? "Prismatic" : next[1]) +
            " at " +
            next[0]
          : " · Complete"}
      </small>
      {record && (
        <section className="rk-block">
          <b>
            #{pic.tokenId} · {pic.name}
          </b>
          <p>
            {factions[c.f]} · {c.cost} energy · {c.power} power
          </p>
          <p>
            {tiers
              .map(
                ([x, t]) =>
                  (n >= x ? "✓ " : "") +
                  x +
                  " " +
                  (x === 10 && g ? "Prismatic" : t),
              )
              .join(" · ")}
          </p>
          <img className="original" src={art(activeArt)} alt={pic.name} />
        </section>
      )}
    </>
  );
}
export function announce(line: string, pitch = 0.66) {
  if (!line || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(line);
  u.lang = "en-GB";
  u.rate = 0.87;
  u.pitch = pitch;
  u.volume = 0.72;
  speechSynthesis.speak(u);
}
let audio: AudioContext | undefined;
function tone(
  ac: AudioContext,
  bus: AudioNode,
  f: number,
  t: number,
  len: number,
  volume: number,
  pan: number,
  type: OscillatorType = "sine",
  end = f,
) {
  const o = ac.createOscillator(),
    amp = ac.createGain(),
    p = ac.createStereoPanner();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  amp.gain.setValueAtTime(0.00001, t);
  amp.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.12, len * 0.08));
  amp.gain.exponentialRampToValueAtTime(0.00001, t + len);
  p.pan.value = pan;
  o.connect(amp).connect(p).connect(bus);
  o.start(t);
  o.stop(t + len + 0.01);
}
export function Ambience({
  sound,
  mode,
  round,
  f,
}: {
  sound: boolean;
  mode: string;
  round: number;
  f: number;
}) {
  const phase = round === 6 ? 3 : round > 3 ? 2 : round ? 1 : 0;
  useEffect(() => {
    if (!sound || !window.AudioContext) return;
    const ac = (audio ??= new AudioContext());
    const bus = ac.createGain();
    bus.connect(ac.destination);
    bus.gain.value = 0.54;
    const chapel = hall(ac, bus);
    const unlock = () => {
      if (ac.state === "suspended") void ac.resume();
    };
    document.addEventListener("pointerdown", unlock);
    document.addEventListener("keydown", unlock);
    const motif = [
      [0, 7, 12, 10, 3, 7, 12, 14],
      [0, 3, 7, 12, 15, 14, 7, 3],
      [0, 7, 10, 7, 12, 7, 10, 3],
      [12, 14, 15, 7, 10, 3, 7, 0],
      [0, 7, 15, 19, 14, 10, 7, 3],
      [0, 1, 7, 12, 13, 7, 3, 1],
    ][f] || [0, 7];
    const span =
      phase === 3
        ? 0.29
        : phase === 2
          ? 0.38
          : phase
            ? 0.47
            : mode === "Collection"
              ? 0.72
              : 0.59;
    let step = 0,
      next = ac.currentTime + 0.05;
    const tick = () => {
      if (ac.state !== "running" || document.hidden) return;
      if (next < ac.currentTime) next = ac.currentTime + 0.025;
      while (next < ac.currentTime + 0.22) {
        const root = 55 * 2 ** ([0, -2, -5, -7][Math.floor(step / 8) % 4] / 12);
        if (step % 8 === 0) {
          voice(ac, chapel, "strings", root * 2, next, span * 10, 0.116, -0.38);
          voice(
            ac,
            chapel,
            "strings",
            root * 3,
            next + span * 0.48,
            span * 9,
            0.071,
            0.46,
          );
        }
        if (step % 8 === (phase === 3 ? 4 : 0))
          voice(
            ac,
            chapel,
            "bell",
            root * 4,
            next,
            span * 6,
            0.072,
            Math.sin(step * 0.2) * 0.6,
          );
        if (
          phase &&
          (step % 8 === 0 || step % 8 === 5 || (phase > 1 && step % 8 === 7))
        )
          voice(ac, chapel, "drum", step % 8 === 0 ? 56 : 78, next, 0.5, 0.17);
        if (step % 8 === 0)
          for (const r of [1, 1.5, 2.01])
            tone(
              ac,
              bus,
              root * r,
              next,
              span * 11,
              0.055,
              r - 1.45,
              "triangle",
            );
        if (step % 2 === 0 || phase > 1) {
          const hz = 4 * root * 2 ** (motif[step % motif.length] / 12);
          tone(ac, bus, hz, next, span * 4, 0.041, Math.sin(step * 0.64) * 0.6);
          tone(ac, bus, hz * 2.003, next + 0.038, span * 3, 0.012, -0.55);
        }
        if (phase && step % (phase === 3 ? 2 : 4) === 0)
          tone(ac, bus, 127, next, 0.43, 0.15, 0, "sine", 32);
        next += span;
        step++;
      }
    };
    tick();
    const job = setInterval(tick, 120);
    return () => {
      clearInterval(job);
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      bus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.035);
      setTimeout(() => bus.disconnect(), 300);
    };
  }, [sound, mode, phase, f]);
  return null;
}
const hues = [
  42, 15, 267, 190, 352, 23, 210, 279, 211, 109, 25, 47, 177, 46, 219, 7, 185,
  11, 259, 339, 40, 257, 228, 276, 194, 24, 280, 174, 52, 206, 46,
];
const glyphs = Array.from("☥⚒♔♬♢ϟ⋈☽∞✧☀♛♒♜☾☼♖▼✝♨✥✦☷✵≈⚜⚯◇✴◌☉");
export function Atmosphere({
  site,
  index,
  fast,
  lead,
}: {
  site: number;
  index: number;
  fast: boolean;
  lead: number;
}) {
  const hue = hues[site] ?? 226;
  return (
    <div
      className={"mistbank " + (fast ? "still" : "")}
      style={
        {
          "--tint": "hsl(" + hue + " 93% 68%)",
          "--claim": lead > 0 ? "#48cfea" : lead < 0 ? "#e66934" : "#d6ad63",
        } as React.CSSProperties
      }
    >
      <div className="sunseal">{site < 0 ? "✧" : glyphs[site]}</div>
      {!fast &&
        Array.from({ length: 14 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37 + index * 17) % 97) + "%",
              animationDuration: 3 + (i % 4) + index * 0.37 + "s",
              animationDelay: -i * 0.68 + "s",
            }}
          />
        ))}
    </div>
  );
}
const spells = [
  "Judgement",
  "Underworld",
  "Restoration",
  "Trickster",
  "Charm",
  "Tempest",
  "Undertow",
  "Runes",
  "Thunder",
  "First Sky",
];
const spectrum = [
  "#ffdb7f",
  "#ff7338",
  "#7eeaff",
  "#80ffc6",
  "#ff89b6",
  "#b6deff",
  "#37ceff",
  "#aadaff",
  "#ffd980",
  "#b398ff",
];
// Draw the invocation from mathematical paths at the current viewport size.
function invocation(
  g: CanvasRenderingContext2D,
  id: number,
  w: number,
  h: number,
  t: number,
) {
  const tau = 2 * Math.PI,
    radius = Math.min(w, h) * 0.34;
  g.save();
  g.translate(w / 2, h * 0.45);
  g.strokeStyle = spectrum[id];
  g.lineWidth = 1.75;
  const path = (n: number, at: (u: number) => number[]) => {
    g.beginPath();
    for (let k = 0; k <= n; k++) {
      const [x, y] = at(k / n);
      g.lineTo(radius * x, radius * y);
    }
    g.stroke();
  };
  const arc = (x: number, y: number, r: number, offset = 0) =>
    path(64, (u) => [
      x + Math.cos(u * tau + offset) * r,
      y + Math.sin(u * tau + offset) * r,
    ]);
  switch (id) {
    case 0: {
      const d = Math.sin(t * tau) * 0.28;
      path(1, (u) => [2 * u - 1, (2 * u - 1) * d]);
      path(1, (u) => [0, 2 * u - 1]);
      for (const i of [-1, 1]) {
        for (const j of [-1, 1])
          path(1, (u) => [i + j * u * 0.32, d * i + u * 0.52]);
        path(40, (u) => [
          i + 0.32 * Math.cos(u * Math.PI),
          0.52 + d * i + 0.23 * Math.sin(u * Math.PI),
        ]);
      }
      break;
    }
    case 1:
      for (let i = -5; i <= 5; i++)
        path(42, (u) => [
          i * 0.23 + Math.sin(tau * (u + t) + i) * u * 0.12,
          1.65 - u * (1 + 0.65 * Math.sin(t * 5 + i) + t),
        ]);
      break;
    case 2:
      for (let i = 0; i < 8; i++)
        arc(
          Math.cos((i * tau) / 8 - t * 3) * 0.65,
          Math.sin((i * tau) / 8 - t * 3) * 0.65,
          0.56,
        );
      break;
    case 3:
      for (const sign of [-1, 1])
        path(96, (u) => [
          1.18 * Math.sin(u * tau + t * 5),
          sign * 0.86 * Math.sin(2 * u * tau + 10 * t),
        ]);
      break;
    case 4:
      for (const k of [0.8, 1, 1.2])
        path(96, (u) => [
          k * Math.sin(u * tau) ** 3,
          (k *
            (-13 * Math.cos(u * tau) +
              5 * Math.cos(2 * u * tau) +
              2 * Math.cos(3 * u * tau) +
              Math.cos(4 * u * tau))) /
            16,
        ]);
      break;
    case 5:
    case 8: {
      for (const i of [-1, 0, 1]) {
        const jitter = Math.floor(t * 12);
        path(20, (u) => [
          i * (id === 5 ? u : 1 - u) * 1.25 +
            Math.sin(u * 879 + i * 71 + jitter) * 0.12,
          -2 + u * 3.2,
        ]);
      }
      if (id === 8)
        for (let i = 0; i < 4; i++) arc(0, 0, ((t + i * 0.25) % 1) * 1.35);
      break;
    }
    case 6:
      for (let i = -5; i <= 5; i++)
        path(120, (u) => [
          4 * u - 2,
          i * 0.15 + 0.34 * Math.sin(11 * u + t * 8 + i * 0.15) + 1 - 2 * t,
        ]);
      break;
    case 7:
      for (let i = 0; i < 12; i++) {
        g.rotate(tau / 12);
        path(1, (u) => [0, 0.77 + u * 0.49]);
        path(2, (u) => [(1 - Math.abs(u * 2 - 1)) * 0.16, 0.86 + 0.36 * u]);
      }
      break;
    case 9:
      for (let j = 0; j < 5; j++) {
        g.rotate(tau / 5);
        path(110, (u) => [
          u * 1.5 * Math.cos(5 * u + 4 * t),
          u * 1.5 * Math.sin(5 * u + 4 * t),
        ]);
      }
  }
  g.restore();
}
export function Reveal({ d, sound }: { d: Duel; sound: boolean }) {
  const god = d.flash?.find((id) => cards[id].f === 5);
  const first = god ?? d.flash?.[0],
    f = first === undefined ? 5 : cards[first].f;
  const divine = god === undefined ? -1 : god - 145;
  const souls = d.over
    ? d.sides.flatMap((s, side) =>
        s.lanes.flatMap((lane, l) =>
          lane.filter((u) => u.burialFrom != null).map((u) => ({ side, l, u })),
        ),
      )
    : [];
  const rising = souls.length > 0;
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current,
      ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const w = (el.width = el.clientWidth),
      h = (el.height = el.clientHeight),
      start = performance.now();
    const scale = Math.min(2, devicePixelRatio || 1);
    el.width = Math.round(w * scale);
    el.height = Math.round(h * scale);
    ctx.scale(scale, scale);
    const life = rising ? 2780 : god !== undefined ? 1870 : 670;
    if (sound && god !== undefined && !rising) anthem(god);
    if (sound && window.AudioContext) audio ??= new AudioContext();
    if (sound && audio) {
      const a = audio,
        t = a.currentTime;
      if (rising) {
        const pos = (d.sides[0].ward ?? 1) - 1;
        voice(a, a.destination, "drum", 60, t + 0.31, 0.8, 0.2);
        voice(a, a.destination, "drum", 49, t + 0.93, 0.98, 0.25);
        for (const [i, r] of (d.sides[0].caught
          ? [1, 1.5, 2.5]
          : [1, 1.2, 1.5]
        ).entries())
          voice(
            a,
            a.destination,
            "bell",
            220 * r,
            t + 0.94 + i * 0.11,
            1.69,
            0.088,
            pos * 0.42,
          );
      }
      tone(a, a.destination, 146 + f * 14, t, 0.34, 0.13, 0, "sine", 35);
      if (rising || god !== undefined)
        for (let i = 0; i < 5; i++)
          tone(
            a,
            a.destination,
            (110 + divine * 6) * [1, 1.5, 2, 3, 4][i],
            t + 0.09 * i,
            1.3,
            0.054,
            (i - 2) / 3,
            "triangle",
          );
    }
    let raf = 0;
    function draw(now: number) {
      const g = ctx!,
        t = Math.max(0, Math.min(1, (now - start) / life));
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = Math.sin(t * Math.PI) ** 0.65;
      g.fillStyle = g.strokeStyle = rising
        ? "#bf89ff"
        : spectrum[divine] || colours[f];
      for (let i = 0; i < (divine >= 0 ? 170 : 72); i++) {
        const a = i * 2.39996 + divine + t * (divine === 6 ? 4 : 1),
          v = ((i * 13) % 37) / 37 + 0.36;
        const r = (1 - (1 - t) ** 3) * v * Math.min(w, h) * 0.6;
        const x = w * 0.5 + Math.sin(a) * r,
          y = h * 0.46 + Math.cos(a) * r + (rising ? -1 : 1) * 100 * t * t;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.sin(a) * 9 * (1 - t), y + Math.cos(a) * 10 * (1 - t));
        g.lineWidth = 1 + (i % 3);
        g.stroke();
      }
      if (rising) {
        const t0 = Math.min(1, t * 2.6),
          cy = h * 0.5;
        g.save();
        for (const { side, l, u } of souls) {
          const left = (w - Math.min(w, 920)) / 2,
            dx = Math.min(w, 920) / 3;
          const y = cy + (side ? -0.17 : 0.17) * h;
          g.strokeStyle = g.fillStyle = side ? "#ffad95" : "#76eeff";
          const x = left + (u.burialFrom! + 0.5) * dx;
          const tx = left + (l + 0.5) * dx;
          for (let n = 0; n < 48; n++) {
            const p = Math.max(0, t0 - n * 0.006),
              q = Math.sin(Math.PI * p);
            const px = x + (tx - x) * p,
              py = y + q * (side ? -1 : 1) * h * 0.14;
            g.globalAlpha = (1 - n / 48) * Math.max(0, 1 - t * 1.65);
            g.beginPath();
            g.arc(px, py, Math.max(0.25, 4 - n * 0.076), 0, Math.PI * 2);
            g.fill();
          }
          if (d.sides[1 - side].caught) {
            const k = Math.max(0, Math.min(1, (t - 0.33) * 2.5));
            g.globalAlpha = Math.sin(k * Math.PI);
            g.strokeStyle = "#ffdf89";
            g.lineWidth = 2;
            for (let j = 0; j < 3; j++) {
              g.beginPath();
              g.arc(tx, y, k * (42 + 12 * j), 0, Math.PI * 2);
              g.stroke();
            }
          }
        }
        g.restore();
      }
      if (divine >= 0 && !rising) {
        invocation(g, divine, w, h, t);
        g.save();
        g.translate(w / 2, h * 0.45);
        g.rotate(t * (divine + 2) * 0.32);
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          const n = divine + 3,
            rad =
              Math.min(w * 0.4, h * 0.29) *
              (0.72 + 0.17 * k) *
              Math.min(1, t * 4);
          for (let i = 0; i <= n; i++)
            g.lineTo(
              rad * Math.cos((2 * Math.PI * i) / n),
              rad * Math.sin((2 * Math.PI * i) / n),
            );
          g.stroke();
        }
        g.restore();
      }
      if (t < 1) raf = requestAnimationFrame(draw);
      else g.clearRect(0, 0, w, h);
    }
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [d.history.length]);
  return (
    <div className="ritual">
      {rising && (
        <div className="oracle-rise" role="status">
          <div className="halo-ring" />
          <small className="return-caption">Round VI · The graves open</small>
          <strong>
            {d.sides[0].caught
              ? "Ward struck · +5"
              : d.sides[1].caught
                ? "Rival Ward · +5"
                : "The return"}
          </strong>
          <div>
            {souls.map(({ u, side, l }) => (
              <div className="rising-card" key={side}>
                <small>
                  {side === 0 ? "Ally" : "Rival"} ·{" "}
                  {["I", "II", "III"][u.burialFrom!]} → {["I", "II", "III"][l]}
                </small>
                {side === 0 ? (
                  <Face id={u.id} />
                ) : (
                  <Face id={u.id} edition={-1} />
                )}
                <b>{places[d.sites[l]][0]}</b>
                <small className="verdict">
                  {d.sides[side].omen == null
                    ? "Returned"
                    : d.sides[side].omen === l
                      ? "True omen +2"
                      : "Bluff"}
                  {d.sides[1 - side].caught ? " · Caught" : ""}
                </small>
              </div>
            ))}
          </div>
        </div>
      )}
      {!rising && god !== undefined && (
        <div
          className={"summon eclipse-summon invoke" + divine}
          style={{ backgroundImage: "url(" + art(cards[god].art) + ")" }}
        >
          <b>{cards[god].name}</b>
          <small>{spells[divine]}</small>
        </div>
      )}
      <canvas ref={canvas} />
    </div>
  );
}

const motifs = [
  [0, 7, 12, 11, 3],
  [0, -5, 3, -9, -12],
  [0, 12, 19, 16, 24],
  [0, 6, 13, 1, 7],
  [0, 4, 11, 16, 19],
  [0, 7, 14, 19, 12],
  [0, -2, 5, 10, 17],
  [0, 3, 7, 14, 10],
  [0, 0, 12, 7, -5],
  [0, 7, 15, 19, 26],
];
function anthem(id: number) {
  try {
    const ac = (audio ??= new AudioContext());
    if (ac.state === "suspended") void ac.resume();
    const k = id - 145,
      root = [
        110, 82.4, 146.83, 116.54, 164.81, 123.47, 98, 110, 87.31, 130.81,
      ][k],
      t = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = 0.67;
    out.connect(ac.destination);
    tone(ac, out, 120, t, 0.54, 0.22, 0, "sine", 27);
    motifs[k].forEach((step, j) => {
      const f = root * 2 ** (step / 12),
        at = t + 0.075 + j * 0.114;
      tone(ac, out, f, at, 1.22, 0.078, (j - 2) * 0.37, "triangle");
      tone(ac, out, f * 3.01, at, 0.65, 0.03, (2 - j) * 0.39);
    });
    for (const m of [1, 1.5, 2, 3, 4.01])
      tone(
        ac,
        out,
        (root * m) / 2,
        t + 0.54,
        1.85,
        0.09 / m ** 0.45,
        Math.sin(m) * 0.6,
      );
    tone(ac, out, 86, t + 0.54, 0.9, 0.23, 0, "sine", 32);
  } catch {}
}
export function Procession({
  id,
  sound,
  done,
}: {
  id: number;
  sound: boolean;
  done: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    exit = useRef(done);
  exit.current = done;
  const k = id - 145;
  useEffect(() => {
    const el = canvas.current!,
      g = el.getContext("2d"),
      still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => exit.current(), 2400);
    if (sound) anthem(id);
    let raf = 0;
    if (g && !still) {
      const w = el.clientWidth,
        h = el.clientHeight,
        scale = Math.min(devicePixelRatio, 1.6),
        tau = Math.PI * 2;
      el.width = w * scale;
      el.height = h * scale;
      g.scale(scale, scale);
      const begin = performance.now();
      const paint = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - begin) / 2400)),
          p = Math.min(1, t * 4),
          r = Math.min(w * 0.46, h * 0.32);
        g.clearRect(0, 0, w, h);
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = Math.min(1, t * 12) * (t < 0.24 ? 1 : 0.28);
        invocation(g, k, w, h, t);
        g.translate(w * 0.5, h * 0.45);
        g.strokeStyle = spectrum[k];
        g.fillStyle = "#ffe7ae";
        g.globalAlpha = 0.76;
        for (let j = 0; j < 3; j++) {
          g.save();
          g.rotate(t * (j % 2 ? -0.68 : 0.4));
          g.lineWidth = j === 1 ? 2 : 0.7;
          g.setLineDash(j === 1 ? [1, 6] : [r * 0.49, 4]);
          g.beginPath();
          g.arc(0, 0, r * (0.88 + j * 0.055) * p, 0, tau);
          g.stroke();
          g.restore();
        }
        for (let j = 0; j < 126; j++) {
          const a = j * 2.4 + k * 0.3,
            speed = 0.4 + ((j * 17) % 89) / 89,
            flight = Math.max(0, t - 0.205),
            d = (t < 0.205 ? 1 - p : flight * 3.3) * r * speed;
          const x = Math.cos(a) * d,
            y =
              Math.sin(a) * d +
              (k === 1 || k === 9 ? -1 : 1) * flight * flight * h * 0.48;
          g.globalAlpha =
            Math.max(0, 1 - flight * 1.32) *
            (0.45 + 0.4 * Math.sin(j + t * 18));
          g.fillRect(x, y, 1 + (j % 3), 1 + (j % 2));
        }
        g.restore();
        if (t < 1) raf = requestAnimationFrame(paint);
      };
      raf = requestAnimationFrame(paint);
    }
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [id]);
  return (
    <span
      className="ec-film"
      style={{ "--tone": spectrum[k] } as React.CSSProperties}
    >
      <img src={art(cards[id].art)} alt="" />
      <canvas ref={canvas} />
      <span className="ec-legend">
        <small>{spells[k]}</small>
        <strong>{cards[id].name}</strong>
      </span>
      <small className="ec-skip">Tap to skip</small>
    </span>
  );
}
