import React, { useState } from "react";
import {
  cards,
  schools,
  archetype,
  places,
  leaders,
  factions,
} from "./catalog";
import { art, asset, Face, textOf } from "./visual";
import {
  puzzles,
  newRun,
  offers,
  route,
  selectRelic,
  lengthOf,
  relics,
  chapters,
  draftOffers,
  type RecordItem,
} from "./expedition";
import type { Profile } from "./progress";
import { personalities } from "./ai";
export const titleOf = (rating: number) =>
  [
    "Mortal",
    "Forsaken",
    "Revenant",
    "Gravekeeper",
    "Warlord",
    "Necromancer",
    "Ascendant",
    "Immortal",
    "Sovereign",
    "God of the Crypt",
  ][Math.max(0, Math.min(9, Math.floor((rating - 900) / 100)))];
type Props = {
  p: Profile;
  update: (q: Partial<Profile>) => void;
  launch: (mode: string, n?: number, deck?: number[]) => void;
};
const modes = [
  [
    "Descent",
    "Choose your route, earn relics and reach the scales of judgement. One life.",
    145,
  ],
  [
    "Campaign",
    "Five story chapters. Take your equipped deck and three lives.",
    146,
  ],
  ["Endless", "Keep your relics. The enemy gains power as you go deeper.", 154],
  [
    "Crown Cup",
    "Eight contenders · three knockout duels against the house. Oaths enabled.",
    152,
  ],
  ["God raid", "Challenge any of the ten Gods on their own ground.", 153],
  [
    "Draft",
    "Choose one of three cards at each pick. Duel with the twelve you keep.",
    148,
  ],
  [
    "Puzzles",
    "Three final rounds. The rival will pass. Find the winning play.",
    147,
  ],
  [
    "The Reckoning",
    "Swear a public oath in rounds 2–4. Control that Crypt to empower the others.",
    150,
  ],
];
export function Adventures({ p, update, launch }: Props) {
  const [page, go] = useState(""),
    [pick, setPick] = useState<number[]>([]),
    [seed] = useState(() => Math.floor(Math.random() * 2 ** 32)),
    [anvil, mark] = useState(false);
  const deck = p.decks[p.active],
    run = p.run,
    f = cards[deck[0]].f % 5;
  if (run) {
    const [name, line] = chapters[run.floor % 5];
    return (
      <div className="quest">
        <div
          className="chapter"
          style={{
            backgroundImage:
              "linear-gradient(90deg,#050813fa,#090e1560),url(" +
              art(180 + (run.floor % 10)) +
              ")",
          }}
        >
          <small>
            {run.kind} · Floor {run.floor + 1}{" "}
            {run.kind !== "Endless" ? "of " + lengthOf(run.kind) : ""} · ♥{" "}
            {run.lives}
          </small>
          <h3>
            {run.kind === "Crown Cup"
              ? ["Quarter-final", "Semi-final", "Final"][run.floor]
              : name}
          </h3>
          <p>
            {run.kind === "Crown Cup"
              ? "Win to advance. A draw ends the run."
              : line}
          </p>
        </div>
        {run.relics.length > 0 && (
          <p>Relics · {run.relics.map((i) => relics[i][0]).join(" · ")}</p>
        )}
        {run.upgrade !== undefined && (
          <p>Marked · {cards[run.upgrade].name} +3</p>
        )}
        {run.choice ? (
          <>
            <h3>{anvil ? "Mark a card" : "Take a relic"}</h3>
            {anvil
              ? run.deck.map((id) => (
                  <button
                    className="rk-line"
                    key={id}
                    onClick={() => {
                      update({ run: selectRelic(run, 7, id) });
                      mark(false);
                    }}
                  >
                    {cards[id].name}
                  </button>
                ))
              : offers(run).map((i) => (
                  <button
                    className="route"
                    key={i}
                    onClick={() =>
                      i === 7
                        ? mark(true)
                        : update({ run: selectRelic(run, i) })
                    }
                  >
                    <span>
                      <b>{relics[i][0]}</b>
                      <small>{relics[i][1]}</small>
                    </span>
                    ✦
                  </button>
                ))}
          </>
        ) : (
          <>
            <h3>{run.kind === "Crown Cup" ? "Your draw" : "Choose a path"}</h3>
            {(run.kind === "Crown Cup" ? [0] : [0, 1]).map((i) => {
              const x = route(run, i);
              return (
                <button
                  key={i}
                  className="route"
                  onClick={() => launch(run.kind, i)}
                >
                  <img src={art(x.enemy * 36 + 3)} alt="" />
                  <span>
                    <b>{places[x.site][0]}</b>
                    <small>
                      {leaders[x.enemy]} · {personalities[x.persona]} ·{" "}
                      {schools[x.enemy][x.build]}
                    </small>
                  </span>
                  ›
                </button>
              );
            })}
          </>
        )}
        {page === "quit" ? (
          <button
            className="rk-line"
            onClick={() => {
              update({ run: undefined });
              go("");
            }}
          >
            Confirm end run
          </button>
        ) : (
          <button className="rk-link" onClick={() => go("quit")}>
            Abandon run
          </button>
        )}
      </div>
    );
  }
  if (page === "Draft")
    return (
      <>
        <h3>Draft · {pick.length}/12</h3>
        <p>
          {factions[f]} and {factions[(f + 1) % 5]} · The first four picks
          secure your opening curve.
        </p>
        {pick.length < 12 ? (
          draftOffers(seed, pick, f).map((id) => (
            <button
              className="route"
              key={id}
              onClick={() => setPick([...pick, id])}
            >
              <img src={art(cards[id].art)} alt="" />
              <span>
                <b>
                  {cards[id].name} · {cards[id].cost} / {cards[id].power}
                </b>
                <small>{textOf(id)}</small>
              </span>
            </button>
          ))
        ) : (
          <button className="rk-gold" onClick={() => launch("Draft", 0, pick)}>
            Play drafted deck
          </button>
        )}
        <p>{pick.map((id) => cards[id].name).join(" · ")}</p>
        <button className="rk-link" onClick={() => go("")}>
          All modes
        </button>
      </>
    );
  if (page === "Puzzles")
    return (
      <>
        {puzzles.map(([name, line], i) => (
          <button
            key={i}
            className="route"
            onClick={() => launch("Puzzles", i)}
          >
            <span>
              <b>
                {p.solved.includes(i) ? "✓ " : ""}
                {name}
              </b>
              <small>{line}</small>
            </span>
            ›
          </button>
        ))}
        <button className="rk-link" onClick={() => go("")}>
          All modes
        </button>
      </>
    );
  if (page === "God raid")
    return (
      <>
        <p>
          Each God holds +3 at their chosen Crypt and starts with their
          signature card in hand.
        </p>
        {cards.slice(145).map((c, i) => (
          <button
            className="route"
            key={i}
            onClick={() => launch("God raid", i)}
          >
            <img alt="" src={art(c.art)} />
            <span>
              <b>
                {p.bosses.includes(i) ? "✓ " : ""}
                {c.name} · {["Left", "Centre", "Right"][i % 3]}
              </b>
              <small>{textOf(c.id)}</small>
            </span>
          </button>
        ))}
        <button className="rk-link" onClick={() => go("")}>
          All modes
        </button>
      </>
    );
  return (
    <>
      {modes.map(([name, line, id], i) => (
        <button
          className="route"
          key={i}
          onClick={() =>
            i < 4
              ? update({ run: newRun(String(name), deck.slice(), seed) })
              : i === 7
                ? launch(String(name))
                : go(String(name))
          }
        >
          <img alt="" src={art(cards[Number(id)].art)} />
          <span>
            <b>{name}</b>
            <small>{line}</small>
          </span>
          ›
        </button>
      ))}
    </>
  );
}
export function DeckTools({
  draft,
  edit,
}: {
  draft: number[];
  edit: (a: number[]) => void;
}) {
  const [show, toggle] = useState(false);
  const costs = [1, 2, 3, 4, 5, 6].map(
    (k) => draft.filter((i) => cards[i].cost === k).length,
  );
  return (
    <>
      <div className="curve">
        {costs.map((n, i) => (
          <span key={i}>
            <b>{n}</b>
            <i style={{ height: 3 + Math.min(n, 8) * 4 }} />
            {i + 1}
          </span>
        ))}
      </div>
      <small>
        Energy curve ·{" "}
        {draft.length
          ? "Average " +
            (
              draft.reduce((n, id) => n + cards[id].cost, 0) / draft.length
            ).toFixed(1)
          : "Empty"}{" "}
        ·{" "}
        {costs[0] < 2
          ? "Add two 1s"
          : !costs[1]
            ? "Add a 2"
            : !costs[2]
              ? "Add a 3"
              : "Opening ready"}
      </small>
      <button className="rk-line" onClick={() => toggle(!show)}>
        {show ? "Close deck library" : "Explore 18 decks"}
      </button>
      {show &&
        schools.map((names, f) => (
          <div key={f}>
            <small>{factions[f]}</small>
            <div className="rk-chips">
              {names.map((name, i) => (
                <button
                  key={i}
                  onClick={() => {
                    edit(archetype(f, i));
                    toggle(false);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        ))}
    </>
  );
}
export function Records({ items }: { items: RecordItem[] }) {
  const [index, set] = useState(0),
    [turn, seek] = useState(0);
  if (!items.length) return <p>Complete a duel to save a replay.</p>;
  const item = items[index],
    frame = item.frames[turn];
  return (
    <>
      <div className="rk-chips">
        {items.map((x, i) => (
          <button
            key={i}
            className={i === index ? "on" : ""}
            onClick={() => {
              set(i);
              seek(0);
            }}
          >
            {x.mode} · {x.result > 0 ? "W" : x.result < 0 ? "L" : "D"} ·{" "}
            {new Date(x.time).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </button>
        ))}
      </div>
      <div className="replay">
        {frame.sites.map((id, l) => (
          <div key={l}>
            <small>{places[id]?.[0] || "Sealed"}</small>
            {[1, 0].map((j) => (
              <section key={j}>
                <b>{frame.m[j][l]}</b>
                <div>
                  {frame.units[j][l].map((c) => (
                    <img key={c} src={art(cards[c].art)} alt={cards[c].name} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
      <input
        aria-label="Review turn"
        type="range"
        min="0"
        max={item.frames.length - 1}
        value={turn}
        onChange={(e) => seek(+e.target.value)}
        style={{ width: "96%", marginTop: 20 }}
      />
      <p>{frame.line}</p>
    </>
  );
}
export function Cabinet({ p }: { p: Profile }) {
  return (
    <>
      <h3>Vault of honours</h3>
      <div className="badges">
        {[
          ["Godslayer", p.bosses.length, 10],
          ["Seer", p.solved.length, 3],
          ["Delver", p.depth, 5],
          ["Champion", p.cups, 1],
          ["Archivist", Object.keys(p.mastery).length, 155],
          ["Curator", p.faves.length, 10],
        ].map(([name, n, total]) => (
          <div key={name} className={+n >= +total ? "earned" : ""}>
            <b>✦</b>
            {name}
            <small>
              {n} / {total}
            </small>
          </div>
        ))}
      </div>
      <h3>Faction challenges</h3>
      {factions.map((name, i) => (
        <div key={i} className="rk-block">
          <b>
            {name} · {p.victories[i] || 0} wins
          </b>
          <progress max={5} value={p.victories[i] || 0} />
          <small>
            {(p.victories[i] || 0) >= 5
              ? leaders[i] + " banner earned"
              : "Win five duels with " + leaders[i] + " to earn the banner."}
          </small>
        </div>
      ))}
    </>
  );
}
