import { legends, skinOf } from "./lineage";
import { awakenedArt } from "./soul";
import { oracleArt } from "./oracles";
import React, { useRef } from "react";
import units from "../data/curatedCoreSetV2.json";
import assets from "../data/openseaAssetsSlim.json";
import { cards, colours, factions, effects } from "./catalog";
export const archive = assets.cards;
const byToken = new Map(assets.cards.map((c) => [String(c.tokenId), c]));
export const pictures = units.units
  .map((u) => byToken.get(String(u.sourceTokenId))!)
  .concat([byToken.get("6665")!, byToken.get("6666")!]);
const embedded = (globalThis as any).cryptFiles as
  Record<string, string> | undefined;
export const offline = !!embedded;
export const asset = (name: string) =>
  embedded?.[name] || "/crypt-assets/" + name;
export const art = (id: number) =>
  embedded?.[id] ||
  asset(pictures[id] ? "portraits/" + id + ".avif" : "card-back.jpg");
const paths = {
  play: "M3 3l4 1 14 14-3 3L4 7z M14 20l6-6M21 3l-4 1-4 4 3 3 4-4zM4 14l6 6M3 18l4-4 3 3-4 4z",
  collection: "M7 5l12-2 2 15-12 2zM4 7l-2 1 2 14 9-1M11 11l3-4 3 3-2 4z",
  decks: "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  rewards: "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 8 6-2 12 8C18-2 22 8 12 8",
  profile: "M20 21a8 8 0 0 0-16 0M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  sound: "M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 4q8 8 0 16",
  mute: "M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 1-1 2M12 17v.3",
  moon: "M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11zM17 2v7m-3-4h6",
  grave: "M3 21h18M6 21V9a6 6 0 1 1 12 0v12M12 7v9M9 10h6",
  back: "M20 12H4m7-7-7 7 7 7",
  undo: "M3 5v6h6M4 10q11-12 17 2 0 9-13 7",
  next: "M4 12h16m-7-7 7 7-7 7",
  close: "M5 5l14 14M19 5 5 19",
  history: "M2 10a10 10 0 1 1 2 9M2 4v6h6M12 6v6l4 3",
  rank: "M7 4h10v6a5 5 0 0 1-10 0zM7 6H3q0 7 5 6M17 6h4q0 7-5 6M12 15v5M8 20h8",
  gem: "M12 2l7 10-7 10-7-10zM5 12h14M12 2v20",
  star: "M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z",
};
export function Icon({ name, size = 21 }: { name: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={(paths as any)[name]} />
    </svg>
  );
}
export function portrait(id: number, token?: string, variant = false) {
  const c = cards[id];
  return (
    (!offline && token && byToken.get(token)?.imageUrl) ||
    art(variant && c.f < 5 ? 36 * c.f + 29 + ((id % 29) % 7) : c.art)
  );
}
import { grades, tones, type Wallet } from "./soul";
export const Wardrobe = React.createContext<Wallet | undefined>(undefined);
export function Filigree() {
  return (
    <svg
      className="rk-filigree"
      aria-hidden="true"
      viewBox="0 0 200 280"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      {[
        "",
        "translate(200 0) scale(-1 1)",
        "translate(0 280) scale(1 -1)",
        "translate(200 280) scale(-1 -1)",
      ].map((t) => (
        <g key={t} transform={t}>
          <path d="M6 140V52L10 47V27L27 10H48L53 6H100 M10 140V87L6 78 M10 56V79L15 68Z M20 8L8 20V13L13 8Z M57 10H86L92 6M61 11L70 15L79 11" />
          <path
            d="M6 89L10 96L6 103L2 96ZM90 6L100 2L110 6L100 10Z"
            fill="currentColor"
          />
          <path d="M12 126V107L9 103M12 139L6 128L2 139" strokeWidth=".6" />
        </g>
      ))}
    </svg>
  );
}
export function Face({
  edition,
  id,
  large = false,
  lazy = false,
  mastery = 0,
  variant = false,
  token,
}: {
  edition?: number;
  token?: string;
  id: number;
  large?: boolean;
  lazy?: boolean;
  mastery?: number;
  variant?: boolean;
}) {
  const outfit = React.useContext(Wardrobe),
    hero =
      edition === undefined && !token && !variant ? skinOf(outfit, id) : -1,
    grade = edition ?? outfit?.wear[id] ?? -1;
  const c = cards[id],
    ref = useRef<HTMLDivElement>(null);

  const press = useRef<{ x: number; y: number; dragged: boolean } | null>(null);
  const tilt = (e: React.PointerEvent) => {
    if (
      press.current &&
      e.buttons &&
      Math.hypot(press.current.x - e.clientX, press.current.y - e.clientY) > 7
    )
      press.current.dragged = true;
    if (!large || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const box = e.currentTarget.getBoundingClientRect(),
      x = (e.clientX - box.left) / box.width,
      y = (e.clientY - box.top) / box.height;
    const el = ref.current!;
    el.style.transform =
      "perspective(750px) rotateY(" +
      (x - 0.5) * 26 +
      "deg) rotateX(" +
      (0.5 - y) * 24 +
      "deg)";
    el.style.setProperty("--light", x * 100 + "%");
    el.style.setProperty("--gx", x * 100 + "%");
    el.style.setProperty("--gy", y * 100 + "%");
    el.dataset.lit = "true";
  };
  function reset() {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    for (const prop of ["--light", "--gx", "--gy"])
      el.style.removeProperty(prop);
    delete el.dataset.lit;
  }
  return (
    <div
      ref={ref}
      data-etched={hero >= 0}
      data-edition={grade}
      data-rare={grade >= 4}
      data-divine={grade >= 6}
      data-prism={mastery >= 10 && c.f === 5}
      data-eternal={mastery >= 100}
      data-stage={mastery >= 20}
      data-crown={mastery >= 50}
      data-ascend={mastery >= 75}
      className={
        "rk-face tier" +
        c.rarity +
        (large ? " big" : "") +
        (mastery >= 5 ? " foil" : "")
      }
      style={{ "--hue": tones[grade] || colours[c.f] } as React.CSSProperties}
      onPointerDown={(e) => {
        if (large && e.isPrimary) {
          press.current = { x: e.clientX, y: e.clientY, dragged: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }}
      onClickCapture={(e) => {
        if (large && press.current?.dragged && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
        press.current = null;
      }}
      onPointerMove={tilt}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={reset}
    >
      {hero >= 0 ? (
        <KeeperArt i={hero} asc={awakenedArt(outfit, hero)} />
      ) : (
        <img
          draggable={false}
          loading={lazy ? "lazy" : "eager"}
          decoding="async"
          src={
            edition === undefined && outfit?.illuminated?.includes(id)
              ? oracleArt(id)
              : portrait(id, token, variant)
          }
          alt=""
          onError={(e) => {
            if (!e.currentTarget.src.endsWith("card-back.jpg"))
              e.currentTarget.src = asset("card-back.jpg");
          }}
        />
      )}
      {grade >= 0 && (
        <>
          <i className="engrave" />
          <span className="edLabel">{grades[grade]}</span>
        </>
      )}
      <div className="rk-sheen" />
      {(large || hero >= 0 || c.f === 5) && <Filigree />}
      {large && (
        <span className="rk-index">
          {String(id + 1).padStart(3, "0")} / 155
        </span>
      )}
      <span className="rk-cost">{c.cost}</span>
      <span className="rk-power">{c.power}</span>
      <div className="rk-label">
        <b>{c.name}</b>
        {large && (
          <small>
            {factions[c.f]} ·{" "}
            {grade >= 0
              ? "Collector"
              : ["Common", "Rare", "Epic", "Legendary", "Mythic"][c.rarity]}
          </small>
        )}
      </div>
    </div>
  );
}
export const textOf = (id: number) => effects[cards[id].effect];
let ac: AudioContext | undefined;
export function chime(on: boolean, event = "tap") {
  if (!on) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    if (event === "unseal" || event === "unearth") {
      const ctx = ac,
        begin = ctx.currentTime;
      for (let k = 0; k < 9; k++) {
        const ascending = event === "unearth",
          start = begin + k * (ascending ? 0.076 : 0.098);
        const osc = ctx.createOscillator(),
          amp = ctx.createGain();
        osc.type = k % 2 ? "triangle" : "sine";
        const pitch = ascending
          ? [110, 165, 220, 330, 440, 554, 659, 880, 1320][k]
          : [62, 310, 415, 96, 57, 75, 152, 304, 608][k];
        osc.frequency.value = pitch;
        osc.frequency.exponentialRampToValueAtTime(
          ascending ? pitch * 1.005 : pitch * 0.47,
          start + (ascending ? 1 : 0.6),
        );
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.exponentialRampToValueAtTime(
          k === 0 ? 0.22 : 0.07,
          start + 0.018,
        );
        amp.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);
        osc.connect(amp).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.7);
      }
      navigator.vibrate?.([15, 60, 42]);
      return;
    }
    const melody =
      event === "win"
        ? [196, 294, 392, 494, 587]
        : event === "grave"
          ? [165, 110, 82]
          : event === "lose"
            ? [220, 165, 110]
            : event === "lock"
              ? [110, 220, 330]
              : event === "rise"
                ? [147, 220, 294, 440]
                : [392];
    melody.forEach((f, i) => {
      const ctx = ac!,
        t = ctx.currentTime + i * 0.084,
        osc = ctx.createOscillator(),
        amp = ctx.createGain();
      osc.type = i % 2 ? "triangle" : "sine";
      osc.frequency.value = f;
      osc.connect(amp);
      amp.connect(ctx.destination);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(0.083, t + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.start(t);
      osc.stop(t + 0.58);
    });
    if (event !== "tap")
      navigator.vibrate?.(event === "win" ? [22, 30, 50] : 16);
  } catch {}
}
export function KeeperArt({ i, asc = false }: { i: number; asc?: boolean }) {
  const [id, name] = legends[i];
  return (
    <span
      className={"kc-crop" + (asc ? " engraved" : "")}
      role="img"
      aria-label={name + (asc ? " · Crown edition" : " · First edition")}
    >
      <span
        style={{
          backgroundImage:
            "url(" + art(asc ? legends[i][9] : cards[id].art) + ")",
        }}
      />
    </span>
  );
}
export function keeperSound(i: number, on: boolean) {
  if (!on) return;
  try {
    const ctx = (ac ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume();
    const key =
      130.81 * 2 ** ([12, 7, -5, 10, -2, 5, 14, 0, 8, -7, 3, 9][i] / 12);
    const notes = [
      [0, 7, 12, 10],
      [0, 7, 15, 19],
      [0, 12, 7, 4],
      [12, 11, 5, 0],
      [0, 4, 7, 12],
      [15, 12, 7, 0],
      [12, 7, 14, 19],
      [0, 12, 0, 7],
      [19, 14, 10, 7],
      [12, 0, -5, 0],
      [7, 3, 10, 15],
      [0, 12, 19, 24],
    ][i];
    notes.forEach((n, j) => {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain(),
        t = ctx.currentTime + j * (0.075 + (i % 4) * 0.018);
      osc.type = j % 2 ? "sine" : "triangle";
      osc.frequency.value = key * 2 ** (n / 12);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(0.085, t + 0.016);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  } catch {}
}
