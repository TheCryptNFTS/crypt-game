import React, { useState, useEffect } from "react";
import { cards, factions, places, validDeck } from "./catalog";
import { art } from "./visual";
import { frame, type Frame } from "./expedition";
import { read, save, type Profile } from "./progress";

type RPC = (action: string, extra?: any) => Promise<any>;
export function League({
  rpc,
  resume,
  code,
  busy,
}: {
  rpc: RPC;
  resume: (code: string) => void;
  code: string;
  busy: boolean;
}) {
  const [spectator, observe] = useState<any>();
  const [follow, mark] = useState(() => read<string[]>("follow", [])),
    [board, load] = useState<any>(),
    [view, show] = useState(""),
    [live, watch] = useState<Frame>(),
    [error, report] = useState("");
  useEffect(() => {
    let ok = true;
    rpc("rank", { follow })
      .then((x) => {
        if (ok) load(x);
      })
      .catch(() => report("Standings unavailable"));
    return () => {
      ok = false;
    };
  }, [follow]);
  useEffect(() => {
    if (!view) return;
    let ok = true;
    let t: number;
    async function tick() {
      try {
        const r = await rpc("watch", { code: view });
        if (!ok) return;
        watch(frame(r.game));
        observe(r);
        if (!r.ended) t = window.setTimeout(tick, 1300);
        else report("Duel ended");
      } catch (e) {
        if (ok) report((e as Error).message);
      }
    }
    tick();
    return () => {
      ok = false;
      window.clearTimeout(t);
    };
  }, [view]);
  const [friends, filter] = useState(false);
  return (
    <>
      {board?.resume && (
        <button
          className="rk-gold"
          disabled={busy}
          onClick={() => resume(board.resume)}
        >
          Resume · {board.resume}
        </button>
      )}
      <button
        className="rk-line"
        disabled={!view && code.length !== 8}
        onClick={() => {
          watch(undefined);
          report("");
          show(view ? "" : code);
        }}
      >
        {view ? "Stop watching" : "Watch private duel"}
      </button>
      {live && (
        <>
          <div className="replay">
            {live.sites.map((id, l) => (
              <div key={l}>
                <small>{places[id]?.[0] || "Sealed"}</small>
                {[1, 0].map((j) => (
                  <section key={j}>
                    <b>{live.m[j][l]}</b>
                    <div>
                      {live.units[j][l].map((c) => (
                        <img
                          key={c}
                          src={art(cards[c].art)}
                          alt={cards[c].name}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            ))}
          </div>
          <p>{live.line}</p>
          {spectator?.canPick && (
            <>
              <p>Predict the winner for a Seer badge before round four.</p>
              <div className="rk-chips">
                {["Bottom", "Top"].map((text, side) => (
                  <button
                    key={side}
                    onClick={async () => {
                      try {
                        await rpc("predict", { code: view, side });
                        observe({ ...spectator, canPick: false, pick: side });
                      } catch (e) {
                        report((e as Error).message);
                      }
                    }}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </>
          )}
          <p>
            {spectator?.pick != null
              ? "Your pick · " + (spectator.pick ? "Top" : "Bottom") + " · "
              : ""}
            Seer badges · {spectator?.badges || 0}
          </p>
        </>
      )}
      {error && <p>{error}</p>}
      {board && (
        <>
          <h3>{board.month} · Ranked wins</h3>
          <p>Your ID · {board.id} · Follow up to 50 rivals on this device.</p>
          <div className="rk-chips">
            {["Top 20", "Following"].map((x, i) => (
              <button
                key={x}
                className={+friends === i ? "on" : ""}
                onClick={() => filter(!!i)}
              >
                {x}
              </button>
            ))}
          </div>
          {(friends ? board.friends : board.rows).map((a: any) => (
            <button
              key={a.id}
              className="route"
              disabled={a.id === board.id}
              onClick={() => {
                const next = follow.includes(a.id)
                  ? follow.filter((x) => x !== a.id)
                  : [a.id, ...follow].slice(0, 50);
                save("follow", next);
                mark(next);
              }}
            >
              <span>
                <b>{a.id === board.id ? "You" : a.id}</b>
                <small>
                  {a.wins} wins · {a.games} games
                </small>
              </span>
              {follow.includes(a.id) ? "★" : "☆"}
            </button>
          ))}
          {!(friends ? board.friends : board.rows).length && (
            <p>
              {friends
                ? "Follow a ranked rival using the star."
                : "No ranked games yet this month."}
            </p>
          )}
          <h3>Faction standings</h3>
          <p>{factions.map((f, i) => f + " " + board.houses[i]).join(" · ")}</p>
        </>
      )}
    </>
  );
}

export function portable(p: Profile) {
  const { records, run, ranked, rating, ...solo } = p;
  return { version: "descent-1", solo };
}
export function transfer(data: any): Partial<Profile> {
  if (data?.version !== "descent-1") throw Error("Choose a Descent save");
  const a = data.solo;
  const count = (n: any) => Number.isSafeInteger(n) && n >= 0 && n < 1e9;
  const card = (i: any) => count(i) && !!cards[i];
  const valid =
    a &&
    Array.isArray(a.decks) &&
    a.decks.length === 5 &&
    a.decks.every(validDeck) &&
    count(a.active) &&
    a.active < 5 &&
    card(a.star) &&
    count(a.level) &&
    a.level < 3 &&
    count(a.persona) &&
    a.persona < 7 &&
    ["Gold", "Frost", "Ember", "Amethyst"].includes(a.frame);
  if (!valid) throw Error("Invalid profile or deck");
  const out: any = {};
  for (const k of ["active", "decks", "star", "level", "persona", "frame"])
    out[k] = a[k];
  for (const k of [
    "games",
    "wins",
    "xp",
    "streak",
    "best",
    "buried",
    "dailyScore",
    "dailyWins",
    "seasonWins",
    "cups",
    "depth",
  ]) {
    if (!count(a[k])) throw Error("Invalid count");
    out[k] = a[k];
  }
  for (const k of ["day", "season"])
    if (typeof a[k] === "string") out[k] = a[k];
  for (const k of ["fast", "music", "voice", "sound", "tutorial"])
    out[k] = !!a[k];
  for (const k of ["solved", "bosses", "faves"])
    out[k] = [
      ...new Set(
        a[k].filter(
          (i: number) =>
            card(i) && i < ({ solved: 3, bosses: 10, faves: 155 } as any)[k],
        ),
      ),
    ];
  out.claimed = a.claimed.filter((x: any) => typeof x === "string");
  for (const k of ["victories", "mastery", "variants", "portraits"]) {
    out[k] = {};
    for (const [i, n] of Object.entries(a[k]))
      if (
        card(+i) &&
        (k === "portraits"
          ? typeof n === "string" && /^\d{1,8}$/.test(n)
          : k === "variants"
            ? typeof n === "boolean"
            : count(n))
      )
        out[k][+i] = n;
  }
  return out;
}
export function Backup({
  p,
  apply,
}: {
  p: Profile;
  apply: (data: Partial<Profile>) => void;
}) {
  const [message, say] = useState("");
  return (
    <>
      <h3>Transfer solo progress</h3>
      <p>
        Copy decks, honours and cosmetics between devices. Arena identity,
        rating, replays and current runs stay here.
      </p>
      <div className="rk-chips">
        <button
          onClick={() => {
            const a = document.createElement("a");
            a.download = "Crypt-profile.json";
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(portable(p))], {
                type: "application/json",
              }),
            );
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          }}
        >
          Export save
        </button>
        <button onClick={() => document.getElementById("rk-backup")?.click()}>
          Import save
        </button>
        <input
          hidden
          type="file"
          accept=".json"
          id="rk-backup"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 200000) throw Error();
              const data = transfer(JSON.parse(await file.text()));
              if (
                window.confirm(
                  "Replace your solo profile and decks with this save?",
                )
              ) {
                apply(data);
                say("Profile restored");
              }
            } catch {
              say("Could not read this save. Your profile is unchanged.");
            }
          }}
        />
      </div>
      <p>{message}</p>
    </>
  );
}
