import { Concept } from "./Research";
import { OracleGallery } from "./OracleGallery";
import React, { useEffect, useRef, useState } from "react";
import { asset, art, Face, chime, textOf } from "./visual";
import { Modal } from "./Battle";
import { cards, factions } from "./catalog";
import {
  keepers,
  grades,
  tones,
  pieces,
  prices,
  costs,
  countOf,
  found,
  collected,
  calendar,
  pass,
  boons,
  pageList,
  chapterNames,
  type Wallet,
  type Pull,
} from "./soul";
import { ExportArt } from "./Souvenir";
import type { VaultState } from "./useVault";
import type { Profile } from "./progress";
import { Rivals } from "./Rivals";
import { Relic } from "./Theatre";

type Core = { state: VaultState; p: Profile; deck: number[] };
export function Coins({ v }: { v: Wallet }) {
  return (
    <span className="sCoins">
      <b>
        <i /> {v.souls.toLocaleString("en-GB")} <span>Souls</span>
      </b>
      <b>✦ {v.dp} DP</b>
    </span>
  );
}
export function Grim({ style = 0 }: { style?: number }) {
  return (
    <svg
      className="grim"
      viewBox="0 0 152 148"
      role="img"
      aria-label={keepers[style]}
      style={{ filter: "hue-rotate(" + [0, 128, -93, 65, -30][style] + "deg)" }}
    >
      <defs>
        <linearGradient id="cloak" x2=".7" y2=".95">
          <stop stopColor="#745bb6" />
          <stop offset=".5" stopColor="#332357" />
          <stop offset="1" stopColor="#0b111f" />
        </linearGradient>
        <linearGradient id="bone" x2=".2" y2="1">
          <stop stopColor="#fff7d9" />
          <stop offset=".75" stopColor="#e4caab" />
          <stop offset="1" stopColor="#937370" />
        </linearGradient>
      </defs>
      <circle cx="76" cy="72" r="62" fill="#211a32" stroke="#ab8855" />
      <circle
        cx="76"
        cy="72"
        r="56"
        stroke="#f6ce83"
        strokeDasharray="1 5"
        fill="none"
      />
      <path
        d="M36 93Q12 75 38 31Q59 3 112 6L105 20Q142 50 124 87L112 98L132 133L99 126L78 144L48 131L20 136Z"
        fill="url(#cloak)"
        stroke="#c59b77"
        strokeWidth="2"
      />
      <path
        d="M31 70Q48 34 77 28Q115 33 124 68Q117 107 78 110Q31 102 31 70"
        fill="#0b0914"
        stroke="#f9d178"
        strokeWidth="3"
      />
      {style === 1 && (
        <path
          d="M38 40L9 19L12 67L29 62L18 88L42 76M117 40L144 19L140 67L125 62L139 88L113 76"
          fill="#9660ce"
          stroke="#ffe9ae"
          strokeWidth="3"
        />
      )}
      {style === 2 && (
        <path
          d="M9 128L45 9M43 11L21 4L16 20L35 26Z"
          fill="#bd9d6a"
          stroke="#e7c489"
          strokeWidth="4"
        />
      )}
      {style === 3 && (
        <path
          d="M48 38L34 4L64 21L77 2L89 22L119 4L106 38Z"
          fill="#faaf44"
          stroke="#fff1be"
          strokeWidth="3"
        />
      )}
      {style === 4 && (
        <path
          d="M39 37L10 5L11 29L31 56M114 37L142 5L141 29L120 56M78 43L67 22L78 6L89 22Z"
          fill="#c7becf"
          stroke="#fff1be"
          strokeWidth="3"
        />
      )}
      <g transform="rotate(-7 76 72)">
        <path
          d="M50 82C24 23 128 22 106 78L100 82L95 95L60 96L58 85Z"
          fill="url(#bone)"
          stroke="#82565a"
          strokeWidth="1.5"
        />
        <g fill="#1c1129">
          <ellipse cx="62" cy="68" rx="12" ry="13" />
          <ellipse cx="93" cy="68" rx="12" ry="13" />
          <path d="M77 73L72 81L81 81Z" />
        </g>
        <g fill="#83fbfc" className="eyes">
          <circle cx="65" cy="69" r="5" />
          <circle cx="95" cy="69" r="5" />
        </g>
        <path
          d="M60 85Q76 94 96 84M68 85L68 92M77 86L77 93M86 85L86 92"
          fill="none"
          stroke="#543640"
          strokeWidth="2"
        />
      </g>
      <path
        d="M43 102L77 120L107 101M43 109L76 125L108 108"
        fill="none"
        stroke="#dba466"
        strokeWidth="2"
      />
      <path
        d="M77 108L86 118L77 130L68 118Z"
        stroke="#ffcf66"
        strokeWidth="3"
        fill="#75e5ff"
      />
      <path
        d="M33 12L35 22L42 25L35 27L33 37L30 27L22 25L30 22Z"
        fill="#fff3ac"
      />
    </svg>
  );
}
function Casket({ active }: { active: boolean }) {
  return (
    <div className={"tomb" + (active ? " awake" : "")} aria-hidden="true">
      <div className="halo" />
      <div className="ringSun" />
      <svg viewBox="0 0 240 354" className="sarc">
        <defs>
          <linearGradient id="gilt" x1="0" y1="0" x2="1" y2=".7">
            {[
              "#976338",
              "#fff4b7",
              "#b06d2d",
              "#6e3411",
              "#ffdf87",
              "#ffffcc",
              "#a7652d",
            ].map((c, i) => (
              <stop key={i} offset={i / 6} stopColor={c} />
            ))}
          </linearGradient>
          <linearGradient id="slate" x2=".92" y2="1">
            <stop stopColor="#435371" />
            <stop offset=".25" stopColor="#15152c" />
            <stop offset=".62" stopColor="#190e22" />
            <stop offset="1" stopColor="#422e4f" />
          </linearGradient>
          <pattern
            id="etch"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 12L12 0L24 12L12 24Z"
              stroke="#b18f6b"
              fill="none"
              strokeWidth=".6"
            />
          </pattern>
        </defs>
        <path
          d="M77 6H163L195 48L222 94L188 325L163 345H77L52 325L18 94L45 48Z"
          fill="url(#slate)"
          stroke="url(#gilt)"
          strokeWidth="9"
        />
        <path
          d="M79 16H161L212 96L178 319L158 335H82L62 319L28 96Z"
          fill="url(#etch)"
          stroke="#ffde8b"
          opacity=".65"
        />
        {[1, -1].map((sign) => (
          <g key={sign} transform={"translate(120 0) scale(" + sign + " 1)"}>
            <path
              d="M0 10V340M0 22H33L85 98L53 314L36 328H0"
              fill="none"
              stroke="url(#gilt)"
              strokeWidth="3"
            />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                transform={"translate(0 " + i * 10 + ")"}
                d={
                  "M0 151Q45 134 " +
                  (91 - i * 3) +
                  " 90L" +
                  (88 - i * 3) +
                  " 108Q45 147 0 155Z"
                }
                stroke="#b88b50"
                strokeWidth="1.2"
                fill="url(#gilt)"
              />
            ))}
            <path d="M0 324L42 247L35 308Z" fill="url(#gilt)" />
          </g>
        ))}
        <circle
          cx="120"
          cy="87"
          r="36"
          fill="#21162a"
          stroke="url(#gilt)"
          strokeWidth="6"
        />
        <path
          d="M120 83C74 39 166 39 120 83V118M98 85H142"
          fill="none"
          stroke="url(#gilt)"
          strokeWidth="7"
        />
        <path
          d="M120 134L165 179L120 235L75 179Z"
          stroke="url(#gilt)"
          strokeWidth="5"
          fill="#160f1b"
        />
        <path
          d="M120 146L151 179L120 218L89 179Z"
          stroke="#f5d68a"
          strokeWidth="2"
          fill="#681cb4"
        />
        <path
          className="stoneglow"
          d="M120 147L130 179L120 217L110 179Z"
          fill="#fde8ff"
        />
        <path
          d="M40 220L119 269L201 220M42 233L119 282L199 233"
          stroke="url(#gilt)"
          strokeWidth="5"
          fill="none"
        />
      </svg>
      {[0, 1].map((i) => (
        <div key={i} className={"chain c" + i}>
          {Array.from({ length: 13 }, (_, j) => (
            <i key={j} />
          ))}
        </div>
      ))}
    </div>
  );
}
export function Pack({
  state,
  p,
  close,
  album,
  deck,
  premium = false,
}: Core & {
  close: () => void;
  album: (n: number) => void;
  premium?: boolean;
}) {
  const { v, command, busy, error } = state;
  const [step, set] = useState(v.sealed.length ? 0 : -1),
    [burst, open] = useState(false);
  const timer = useRef<any>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const pulls = v.sealed.length ? v.sealed : v.last,
    card = pulls[step];
  const welcome = v.welcome && !premium;
  const next = async () => {
    if (busy || burst) return;
    if (step === -1) {
      chime(p.sound, "unseal");
      open(true);
      const ok = await command({ op: "open", premium });
      if (!ok) {
        open(false);
        return;
      }
      timer.current = setTimeout(
        () => {
          set(0);
          open(false);
          chime(p.sound, "rise");
        },
        p.fast ? 80 : 1150,
      );
    } else {
      chime(p.sound, step === 3 ? "win" : "lock");
      if (p.sound && pulls[step + 1]?.t >= 5) {
        chime(true, "unearth");
      }
      set(step + 1);
    }
  };
  async function finish(id?: number) {
    if (v.sealed.length && !(await command({ op: "done" }))) return;
    if (id !== undefined) album(id);
    else close();
  }
  return (
    <Modal
      title={
        step < 0
          ? "The sealed tomb"
          : step === 5
            ? "Your discoveries"
            : "Card " + (step + 1) + " of 5"
      }
      close={close}
    >
      <div
        className="opening"
        style={
          { "--prize": tones[card?.t] || "#c88aff" } as React.CSSProperties
        }
      >
        {step < 0 ? (
          <>
            <button
              aria-label="Break the seal"
              onClick={next}
              disabled={busy || burst}
            >
              <Casket active={burst} />
            </button>
            <div className="sb-caption">
              {welcome
                ? "Welcome pack"
                : premium
                  ? "Premium pack"
                  : "Standard pack"}
            </div>
            <p>
              {welcome
                ? "Four discoveries and Divine Anunnaki. Your first five editions are free."
                : premium
                  ? "Five editions with a Legendary or higher God."
                  : "Five editions with at least one Rare or higher."}
            </p>
            <button className="rk-gold" disabled={busy || burst} onClick={next}>
              {burst
                ? "Unsealing…"
                : (premium ? v.premium : v.free)
                  ? "Open free pack"
                  : "Open for " + (premium ? 500 : 150) + " Souls"}
            </button>
          </>
        ) : step < 5 && card ? (
          <div className="prize" key={step}>
            <div className="halo" />
            <div className="ringSun" />
            {card.t >= 3 && !p.fast && (
              <div className="sb-embers">
                {Array.from({ length: 36 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      left: ((i * 73) % 100) + "%",
                      top: 29 + ((i * 17) % 48) + "%",
                      animationDelay: -(i % 7) * 0.27 + "s",
                      animationDuration: 1.25 + (i % 7) * 0.21 + "s",
                    }}
                  />
                ))}
              </div>
            )}
            <button aria-label="Reveal next" onClick={next}>
              <Face id={card.id} large edition={card.t} />
            </button>
            <h3>{cards[card.id].name}</h3>
            <div className="sb-caption">
              {grades[card.t]} · {card.extra ? "Spare copy" : "New edition"}
            </div>
            <p>{textOf(card.id)}</p>
            <button className="rk-gold" onClick={next}>
              {step === 4 ? "View all five" : "Reveal next card"}
            </button>
            {step < 4 && (
              <button
                className="rk-link"
                onClick={() => {
                  set(5);
                  chime(p.sound, "win");
                }}
              >
                Reveal all
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="five">
              {pulls.map((q) => (
                <button key={q.id} onClick={() => finish(q.id)}>
                  <Face id={q.id} edition={q.t} />
                  <small style={{ color: tones[q.t] }}>{grades[q.t]}</small>
                </button>
              ))}
            </div>
            <p>
              {pulls.filter((q) => !q.extra).length} new editions ·{" "}
              {pulls.filter((q) => q.extra).length} spares
            </p>
            <button className="rk-gold" onClick={() => finish(pulls[4].id)}>
              View in album
            </button>
            <button className="rk-line" onClick={() => finish()}>
              Keep all & close
            </button>
            <ExportArt
              pulls={pulls}
              deck={deck}
              tag={state.id}
              title="Unearthed"
            />
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </Modal>
  );
}
type Nav = {
  section: (name: string) => void;
  panel: string;
  id: number;
  focus: (i: number) => void;
  launch: (mode: string, n?: number, other?: number[], host?: string) => void;
  update: (q: Partial<Profile>) => void;
};
export function Vault({
  state,
  deck,
  p,
  panel,
  section,
  id,
  focus,
  launch,
  update,
}: Core & Nav) {
  const { v, command, busy, error } = state;
  const [pack, show] = useState(-1),
    [detail, see] = useState(false),
    [tier, choose] = useState(0),
    [filter, setFilter] = useState("All"),
    [search, query] = useState("");
  const { boss, chapter, featured } = calendar(Date.now());
  const pick = (i: number) => {
    focus(i);
    choose(v.wear[i] ?? 0);
    section("Album");
  };
  const pages = pageList
    .map((group, i) => ({ group, i }))
    .filter(({ group, i }) =>
      group.some(
        (n) =>
          (cards[n].name + " " + factions[cards[n].f])
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (filter === "All" ||
            (filter === "Missing" && !found(v, n)) ||
            (filter === "Owned" && found(v, n)) ||
            (filter === "Wanted" && v.wishlist.includes(n)) ||
            (filter === "Spares" &&
              grades.some((_, t) => countOf(v, n, t) > 1))),
      ),
    );
  useEffect(() => {
    choose(v.wear[id] ?? 0);
  }, [id]);
  const most = v.wear[id],
    copies = countOf(v, id, tier);
  const progress = collected(v).length;
  const flip = () => {
    if (v.sealed.length) show(0);
    else if (v.free) show(0);
    else show(1);
  };
  return (
    <div className="sb-vault">
      {panel !== "Oracles" && (
        <>
          {" "}
          <div className="wallet">
            <Coins v={v} />
            <b>◆ {v.shards} Shards</b>
          </div>
          <div className="vault-tabs">
            {["Packs", "Album", "Season", "Rivals", "Shop", "Honours"].map(
              (x) => (
                <button
                  key={x}
                  className={x === panel ? "sel" : ""}
                  onClick={() => {
                    focus(-1);
                    section(x);
                  }}
                >
                  {x}
                </button>
              ),
            )}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {["Packs", "Album", "Season", "Oracles"].includes(panel) && (
        <button
          className="oracle-link"
          onClick={() => section(panel === "Oracles" ? "Season" : "Oracles")}
        >
          {panel === "Oracles"
            ? "‹ Back to season"
            : "✦  Oracles · Earn ten illustrations through Burial  ›"}
        </button>
      )}
      {panel === "Oracles" && (
        <OracleGallery state={state} launch={launch} god={id} sound={p.sound} />
      )}
      {panel === "Packs" && (
        <>
          <div
            className="sb-banner"
            style={{
              backgroundImage:
                "linear-gradient(90deg,#080911 3%,#10091ade 42%,#09091120),url(" +
                art(189) +
                ")",
            }}
          >
            <div className="sb-caption">Hall of souls</div>
            <h3>
              {v.sealed.length
                ? "A seal is broken"
                : v.welcome
                  ? "Your first God awaits"
                  : v.free + v.premium
                    ? v.free + v.premium + " packs waiting"
                    : "The next offering"}
            </h3>
            <p>
              {v.welcome
                ? "Divine Anunnaki is yours to uncover."
                : 5 - (v.count % 5) + " more eligible duels for a free pack."}
            </p>
            <button
              className="rk-gold"
              onClick={() =>
                v.free + v.premium || v.sealed.length
                  ? flip()
                  : section("Season")
              }
            >
              {v.sealed.length
                ? "Resume reveal"
                : v.free + v.premium
                  ? "Open a pack"
                  : "View quests"}
            </button>
          </div>
          <div className="twin">
            {[false, true].map((premium, i) => (
              <div className="sb-tile" key={i}>
                <b>{premium ? "Premium" : "Standard"}</b>
                <small>
                  {premium ? "Legendary God or better" : "Rare or better"} · 5
                  cards
                </small>
                <button
                  className="rk-line"
                  disabled={
                    busy ||
                    !!v.sealed.length ||
                    (!(premium ? v.premium : v.free) &&
                      v.souls < (premium ? 500 : 150))
                  }
                  onClick={() => show(i)}
                >
                  {(premium ? v.premium : v.free)
                    ? (premium ? v.premium : v.free) + " free"
                    : (premium ? 500 : 150) + " Souls"}
                </button>
              </div>
            ))}
          </div>
          <details>
            <summary>Pack chances & guarantees</summary>
            <p>
              Each pack contains five different cards. One comes from{" "}
              {factions[featured]} this fortnight. Standard pack slot five is at
              least Rare. Premium slots start at Uncommon and the last is a
              Legendary or higher God. The welcome pack guarantees at least
              Divine Anunnaki. Floors upgrade lower rolls.
            </p>
            <div className="sb-stats">
              {grades.map((t, i) => (
                <small key={t} style={{ color: tones[i] }}>
                  {t} · {[32, 25, 21, 12, 6, 2.5, 1, 0.4, 0.1][i]}%
                </small>
              ))}
            </div>
            <p>
              Base chance per slot before guarantees. All finishes are cosmetic.
              No paid currency or cash value.
            </p>
          </details>
          {v.last.length > 0 && (
            <>
              <h3>Last pack</h3>
              <div className="spread">
                {v.last.map((c) => (
                  <button key={c.id} onClick={() => pick(c.id)}>
                    <Face id={c.id} edition={c.t} />
                  </button>
                ))}
              </div>
              <ExportArt
                deck={deck}
                tag={state.id}
                pulls={v.last}
                title="Unearthed"
              />
            </>
          )}
          <h3>Vault activity</h3>
          {v.log.length ? (
            v.log.slice(0, 9).map((x, i) => (
              <p key={i} className="entry">
                {x}
              </p>
            ))
          ) : (
            <p>Your discoveries will appear here.</p>
          )}
        </>
      )}
      {panel === "Album" &&
        (id >= 0 ? (
          <div className="case">
            <button className="rk-link" onClick={() => focus(-1)}>
              ‹ All pages
            </button>
            <div className="sb-caption">
              {factions[cards[id].f]} · Page {Math.floor(id / 5) + 1}
            </div>
            <h3>{cards[id].name}</h3>
            <button className="preview" onClick={() => see(true)}>
              <Face large id={id} edition={tier} />
            </button>
            <p>{textOf(id)}</p>
            <div className="vault-tabs">
              {grades.map((g, i) => (
                <button
                  key={g}
                  className={i === tier ? "sel" : ""}
                  onClick={() => choose(i)}
                  style={{ color: tones[i] }}
                >
                  {g}
                  {countOf(v, id, i) ? " ×" + countOf(v, id, i) : ""}
                </button>
              ))}
            </div>
            {copies ? (
              <>
                <button
                  className="rk-gold"
                  disabled={busy || most === tier}
                  onClick={() => command({ op: "wear", id, t: tier })}
                >
                  {most === tier
                    ? "Equipped · " + grades[tier]
                    : "Equip " + grades[tier]}
                </button>
                <div className="rk-chips">
                  <button onClick={() => update({ star: id })}>
                    {p.star === id ? "On home" : "Feature on home"}
                  </button>
                  <button onClick={() => command({ op: "pin", id })}>
                    {v.display.includes(id) ? "Unpin" : "Pin to profile"}
                  </button>
                  {copies > 1 && (
                    <button
                      onClick={() => command({ op: "dust", id, t: tier })}
                    >
                      Recycle spare · +
                      {Math.max(2, Math.floor(costs[tier] / 3))} Shards
                    </button>
                  )}
                </div>
                <ExportArt
                  deck={deck}
                  pulls={[{ id, t: tier }]}
                  tag={state.id}
                  title={grades[tier] + " edition"}
                />
              </>
            ) : (
              <>
                <p>
                  Preview · {grades[tier]} · {costs[tier]} Shards
                </p>
                <button
                  className="rk-gold"
                  disabled={busy || costs[tier] > v.shards}
                  onClick={() => command({ op: "craft", id, t: tier })}
                >
                  Craft for {costs[tier]} Shards
                </button>
                {!found(v, id) && (
                  <button
                    className="rk-line"
                    onClick={() => command({ op: "wish", id })}
                  >
                    {v.wishlist.includes(id)
                      ? "Remove from wishlist"
                      : "Add to wishlist"}
                  </button>
                )}
              </>
            )}
            {detail && (
              <Modal title={cards[id].name} close={() => see(false)}>
                <Relic id={id} p={p} edition={tier} />
              </Modal>
            )}
          </div>
        ) : (
          <>
            <h3>{progress} / 155 discovered</h3>
            <progress max="155" value={progress} />
            <p>
              Complete any row of five to earn 20 Souls once. All cards are
              playable from day one.
            </p>
            <input
              aria-label="Search album"
              placeholder="Search a name or faction"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
            <div className="vault-tabs">
              {["All", "Owned", "Missing", "Wanted", "Spares"].map((f) => (
                <button
                  key={f}
                  className={filter === f ? "sel" : ""}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            {pages.map(({ group, i }) => (
              <div key={i} className="binder">
                <small>
                  Page {i + 1} ·{" "}
                  {v.pages.includes(i)
                    ? "Complete ✓"
                    : group.filter((n) => found(v, n)).length + "/5"}
                </small>
                <div className="spread">
                  {group.map((n) => (
                    <button
                      key={n}
                      aria-label={cards[n].name}
                      className={found(v, n) ? "owned" : "missing"}
                      onClick={() => pick(n)}
                    >
                      <Face lazy id={n} />
                      {v.wishlist.includes(n) && <b>★</b>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!pages.length && <p>No matching pages yet.</p>}
          </>
        ))}
      {panel === "Season" && (
        <>
          <div
            className="sb-banner"
            style={{
              backgroundImage:
                "linear-gradient(90deg,#080911 3%,#10091ad6 43%,#09091120),url(" +
                art(180 + boss) +
                ")",
            }}
          >
            <div className="sb-caption">Weekly raid</div>
            <h3>{cards[145 + boss].name}</h3>
            <p>
              {v.raid
                ? "Victory recorded."
                : "Earn a Legendary edition and a premium pack."}
            </p>
            <button
              className="rk-gold"
              onClick={() => launch("God raid", boss)}
            >
              Challenge God
            </button>
          </div>
          <div className="prize-row">
            <div>
              <b>Eclipse · {factions[featured]}</b>
              <small>
                Fortnightly oath duel ·{" "}
                {v.events.includes(Math.floor(v.week / 2))
                  ? "Premium pack earned"
                  : "Win a premium pack"}
              </small>
            </div>
            <button className="rk-line" onClick={() => launch("Eclipse")}>
              Play event
            </button>
          </div>
          <h3>
            Chapter {chapter + 1} · {chapterNames[chapter]}
          </h3>
          <p>
            {
              [
                "Grim stole a key from the Ferryman. Its teeth glow in the presence of the dead.",
                "Ash can smell the key through the ground. The trail runs beneath the throne.",
                "The Forgotten King offers a crown for the key. One face of the crown bears your name.",
                "At the last gate, the Guardian turns the key. All the voices of the buried answer at once.",
              ][chapter]
            }
          </p>
          <p>
            {v.season} · {v.dp} DeadPoints this season · {v.career} lifetime.
            {v.earnedToday || 0}/150 DP earned today. After the daily limit you
            still earn Souls. DeadPoints stay in the game and have no cash
            value. Monthly progress resets at midnight UTC on the first. Earned
            cosmetics stay.
          </p>
          <div className="sb-tile">
            {[
              ["Daily victory", +v.first, 1, "50 Souls"],
              ["Daily Trial", +v.trial, 1, "50 Souls"],
              ["Weekly wins", v.victories, 5, "200 Souls"],
              ["Weekly Burials", v.burials, 3, "10 Shards"],
              ["Free pack", v.count % 5, 5, "1 pack"],
            ].map(([title, n, total, award]) => (
              <div className="task" key={title}>
                <b>{title}</b>
                <span>
                  {Math.min(+n, +total)}/{total}
                </span>
                <small>{n >= total ? "✓ Paid" : award}</small>
                <progress value={n} max={total} />
              </div>
            ))}
          </div>
          <p>
            {v.today}/20 eligible duels today. Deploy at least two cards that
            finish on the board. Earn 10 Souls and 5 DP, doubled for a win.
            Puzzles pay once on first solution. Pass & play is practice.
          </p>
          <h3>Free season track</h3>
          {pass.map((x, i) => (
            <div className="prize-row" key={x}>
              <div>
                <b>{boons[i]}</b>
                <small>{x} DP</small>
              </div>
              <button
                className="rk-line"
                disabled={busy || v.dp < x || v.claimed.includes(i)}
                onClick={() => command({ op: "claim", id: i })}
              >
                {v.claimed.includes(i)
                  ? "Claimed"
                  : v.dp < x
                    ? x - v.dp + " to go"
                    : "Claim"}
              </button>
            </div>
          ))}
          <h3>Companions</h3>
          <div className="companions">
            {keepers.map((name, i) => (
              <button
                key={i}
                className={"sb-tile " + (v.style === i ? "chosen" : "")}
                disabled={busy || !v.companions.includes(i)}
                onClick={() => command({ op: "companion", id: i })}
              >
                <Grim style={i} />
                {name}
                <small>
                  {v.style === i
                    ? "Selected"
                    : v.companions.includes(i)
                      ? "Choose"
                      : [
                          "",
                          "Finish 3 duels",
                          "3 weekly Burials",
                          "Defeat a God",
                          "Finish a run",
                        ][i]}
                </small>
              </button>
            ))}
          </div>
          <details>
            <summary>Meet the keepers</summary>
            <p>
              Grim, the little keeper, stole a key from the Ferryman. The lock
              it fits is buried inside a crown.
            </p>
            {[
              "Ash · A hatchling who hoards the last sparks of fallen Gods.",
              "The Ferryman · He gives the dead a second crossing. The third costs a memory.",
              "The Forgotten King · The crown still speaks, even though its owner vanished.",
              "The Last Guardian · She has watched an empty gate for a thousand years.",
            ].map((l, i) => (
              <p key={l}>{l}</p>
            ))}
          </details>
        </>
      )}
      {panel === "Shop" && (
        <>
          <Concept state={state} />
          <h3>The forge</h3>
          <p>
            Use earned Souls to craft the exact edition you want in your album.
            Recycle duplicates or trade spares with other collectors in the
            arena.
          </p>
          <button
            className="rk-line"
            disabled={v.souls < 100 || busy}
            onClick={() => command({ op: "bundle" })}
          >
            100 Souls → 10 Shards
          </button>
          {[...pieces, "Season border", "Season back"].map((s, i) => (
            <div className="prize-row" key={i}>
              <div>
                <b>{s}</b>
                <small>
                  {v.owned.includes(i)
                    ? "Owned"
                    : i > 4
                      ? "Season track"
                      : prices[i] + " Souls"}
                </small>
              </div>
              <button
                className="rk-line"
                disabled={
                  busy ||
                  (!v.owned.includes(i) && (i > 4 || v.souls < prices[i]))
                }
                onClick={() =>
                  command({ op: i > 4 ? "seasonStyle" : "item", id: i })
                }
              >
                {v.active.includes(i)
                  ? "Remove"
                  : v.owned.includes(i)
                    ? "Equip"
                    : "Unlock"}
              </button>
            </div>
          ))}
          <p>
            Cosmetics only. Souls and DeadPoints cannot be sold, withdrawn or
            exchanged for money or tokens.
          </p>
        </>
      )}
      {panel === "Rivals" && <Rivals {...{ state, deck, launch, p, update }} />}
      <small className="sb-foot">
        {state.id
          ? "Arena vault · " + state.id
          : "Offline vault · stored on this device"}
      </small>
      {pack >= 0 && (
        <Pack
          {...{ state, p, deck }}
          premium={pack === 1}
          close={() => show(-1)}
          album={(n) => {
            show(-1);
            pick(n);
          }}
        />
      )}
    </div>
  );
}
