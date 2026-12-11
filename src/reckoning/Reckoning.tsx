import { League, Backup } from "./League";
import { Adventures, DeckTools, Records, Cabinet, titleOf } from "./Adventure";
import {
  expedition,
  puzzle,
  route,
  nextFloor,
  switchBoss,
  frame,
  type Frame,
} from "./expedition";
import { outcome, scores } from "./engine";
import { archetype } from "./catalog";
import { personalities } from "./ai";
import { Relic, Ambience } from "./Theatre";

import React, { useState, useEffect, useRef } from "react";
import { Portraits } from "./Portraits";
import { Battle, Modal, Rules, type Match } from "./Battle";
import {
  cards,
  colours,
  deckFor,
  factions,
  leaders,
  passives,
  validDeck,
} from "./catalog";
import { daily, start, type Plan } from "./engine";
import {
  Face,
  Icon,
  chime,
  asset,
  portrait,
  textOf,
  offline,
  pictures,
} from "./visual";
import {
  reward,
  save,
  loadProfile,
  today,
  read,
  type Profile,
} from "./progress";
import "./reckoning.css";
import "./descent.css";
const tabs = ["Play", "Collection", "Decks", "Rewards", "Profile"];
const frames = ["Gold", "Frost", "Ember", "Amethyst"];
const missions = [
  ["First blood", "Win a duel", "wins", 1],
  ["Gravedigger", "Use Burial in three duels", "buried", 3],
  ["Night watch", "Win three Daily Trials", "dailyWins", 3],
  ["Conqueror", "Win 10 duels this month", "seasonWins", 10],
] as const;
function playerId() {
  let id = read("arena", "");
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    save("arena", id);
  }
  return id;
}
async function rpc(action: string, extra: any = {}) {
  const res = await fetch("/api/reckoning", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, key: playerId(), ...extra }),
    signal: AbortSignal.timeout(7000),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Arena server unavailable");
  const data = await res.json();
  if (data.error) throw Error(data.error);
  return data;
}
export default function Reckoning() {
  const [p, write] = useState(loadProfile),
    [tab, go] = useState(0),
    [popup, show] = useState(""),
    [match, setMatch] = useState<Match | null>(null);
  const [draft, edit] = useState<number[]>(p.decks[p.active]),
    [filter, filterBy] = useState(-1),
    [query, search] = useState(""),
    [note, tell] = useState(""),
    [card, inspect] = useState(-1);
  const [net, setNet] = useState<any>(null),
    [code, typeCode] = useState(""),
    [available, online] = useState(false),
    [err, setError] = useState(""),
    [busy, working] = useState(false),
    [version, bump] = useState(0);
  const request = useRef(0),
    user = useRef(p),
    scroller = useRef<HTMLDivElement>(null),
    inflight = useRef(false),
    current = useRef<Match | null>(null);
  const deck = p.decks[p.active],
    leader = cards[deck[0]].f;
  const setGame = (m: Match | null) => {
    current.current = m;
    setMatch(m);
  };
  function update(fields: Partial<Profile>) {
    const q = { ...user.current, ...fields };
    user.current = q;
    write(q);
    if (!save("profile", q))
      tell("Storage unavailable. Progress lasts until you close the game.");
  }
  useEffect(() => {
    if (note) {
      const id = setTimeout(() => tell(""), 3200);
      return () => clearTimeout(id);
    }
  }, [note]);
  useEffect(() => {
    if (!offline)
      rpc("ping")
        .then((x) => {
          online(x.online);
          if (x.online)
            rpc("rank")
              .then((v) => update({ rating: v.rating }))
              .catch(() => {});
        })
        .catch(() => online(false));
  }, []);
  function nav(i: number) {
    go(i);
    show("");
    filterBy(-1);
    search("");
    inspect(-1);
    scroller.current?.scrollTo(0, 0);
    chime(p.sound);
  }
  function openMatch(mode: string) {
    const seed = Math.floor(Math.random() * 2 ** 32),
      enemy = (leader + 1 + (seed % 4)) % 5;
    const d =
      mode === "Daily Trial"
        ? daily(today())
        : start(
            seed,
            deck,
            mode === "Pass & play"
              ? p.decks[(p.active + 1) % 5]
              : deckFor(enemy),
          );
    setGame({ d, mode, played: [] });
    bump((n) => n + 1);
    show("");
    setError("");
    chime(p.sound, "lock");
  }
  function launch(mode: string, n = 0, custom?: number[]) {
    const seed = Math.floor(Math.random() * 2 ** 32),
      run = p.run?.kind === mode ? p.run : undefined;
    const d = run
      ? expedition(run, n)
      : mode === "Puzzles"
        ? puzzle(n)
        : start(
            seed,
            custom ?? deck,
            archetype(mode === "God raid" ? 5 : (seed + 1) % 5, n % 3),
          );
    if (mode === "God raid") switchBoss(d, n);
    if (mode === "The Reckoning") d.variant = true;
    setGame({
      d,
      mode,
      played: [],
      n,
      custom,
      run: !!run,
      persona: run
        ? route(run, n).persona
        : mode === "God raid"
          ? n % 7
          : p.persona,
    });
    bump((v) => v + 1);
    show("");
    setError("");
    chime(p.sound, "lock");
  }
  function award(m: Match, rating?: number) {
    const before = user.current,
      result = outcome(scores(m.d)),
      win = result > 0;
    const q = reward(before, m.d, m.mode, m.played, rating);
    q.records = [
      {
        time: Date.now(),
        result,
        mode: m.mode,
        frames: m.frames || [frame(m.d)],
      },
      ...q.records,
    ].slice(0, 10);
    if (m.run && q.run) {
      const run = q.run;
      q.run = nextFloor(run, win);
      if (win) {
        q.depth = Math.max(q.depth, run.floor + 1);
        if (!q.run) {
          q.xp += 250;
          if (run.kind === "Crown Cup") q.cups++;
        }
      }
    }
    if (win && m.mode === "Puzzles" && !q.solved.includes(m.n!)) {
      q.solved = [...q.solved, m.n!];
      q.xp += 80;
    }
    if (win && m.d.boss !== undefined && !q.bosses.includes(m.d.boss - 145)) {
      q.bosses = [...q.bosses, m.d.boss - 145];
      q.xp += 100;
    }
    m.gain = q.xp - before.xp;
    update(q);
  }
  function commit(m: Match) {
    if (m.d.over && m.mode !== "Pass & play") award(m);
    setGame(m);
  }
  function receive(data: any) {
    const old = current.current;
    if (old && (!data.game || data.game.history.length < old.d.history.length))
      return;
    setNet(data);
    setError("");
    if (
      data.game &&
      (!old || data.game.history.length !== old.d.history.length)
    ) {
      const played = old?.played || [];
      const m = {
        d: data.game,
        mode: data.ranked ? "Ranked" : "Private duel",
        played,
        code: data.code,
        frames: data.game.history.length
          ? [...(old?.frames ?? []), frame(data.game)]
          : [],
      };
      if (data.game.over) award(m, data.ranked ? data.rating : undefined);
      setGame(m);
      show("");
    }
    if (data.ranked && data.rating !== user.current.rating)
      update({ rating: data.rating });
  }
  async function connect(action: string, resume?: string) {
    if (busy) return;
    working(true);
    setError("");
    const serial = ++request.current;
    try {
      const response = await rpc(action, {
        deck,
        leader,
        code: resume ?? code.trim().toUpperCase(),
      });
      if (serial !== request.current) {
        if (action === "state") return;
        rpc("leave", { code: response.code }).catch(() => {});
        return;
      }
      receive(response);
    } catch (e) {
      if (serial === request.current) setError((e as Error).message);
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    if (!net?.code || net.forfeit || net.game?.over) return;
    let active = true;
    const serial = request.current;
    const interval = setInterval(async () => {
      if (inflight.current) return;
      inflight.current = true;
      try {
        const v = await rpc("state", { code: net.code });
        if (active && serial === request.current) receive(v);
      } catch (e) {
        if (active) setError((e as Error).message);
      } finally {
        inflight.current = false;
      }
    }, 1400);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [net?.code, net?.forfeit, net?.game?.over]);
  async function submit(plan: Plan) {
    if (!match) return;
    const code = match.code;
    try {
      const data = await rpc("plan", { code, round: match.d.round, plan });
      if (current.current?.code !== code) return;
      if (data.locked || data.game.round !== match.d.round || data.game.over) {
        if (current.current?.d.round === match.d.round)
          current.current = {
            ...match,
            played: [...match.played, ...plan.plays.map((x) => x[0])],
          };
      }
      if (
        (data.game?.history.length ?? 0) >=
        (current.current?.d.history.length || 0)
      )
        receive(data);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function leave() {
    if (match?.run && !match.d.over && p.run)
      update({ run: nextFloor(p.run, false) });
    request.current++;
    if (net?.code) rpc("leave", { code: net.code }).catch(() => {});
    setNet(null);
    setGame(null);
    show("");
    setError("");
    nav(0);
  }
  function toggleSound() {
    update({ sound: !p.sound });
    chime(!p.sound);
  }
  function choose(id: number) {
    if (draft.includes(id)) {
      edit(draft.filter((x) => x !== id));
      return;
    }
    if (draft.length === 12) {
      tell("Remove a card from your deck first.");
      return;
    }
    if (new Set([...draft, id].map((i) => cards[i].f)).size > 2) {
      tell("Choose at most two factions.");
      return;
    }
    edit([...draft, id]);
  }
  function view(id: number) {
    inspect(id);
    show("inspect");
    chime(p.sound);
  }
  const list = cards.filter(
    (c) =>
      (filter === -1 ||
        c.f === filter ||
        (filter === -2 && p.faves.includes(c.id))) &&
      [
        c.name,
        textOf(c.id),
        factions[c.f],
        pictures[c.art].tokenId,
        pictures[c.art].name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const skin = frames.indexOf(p.frame);
  const level = Math.floor(p.xp / 250) + 1;
  const cardGrid = (
    <>
      <div className="rk-search">
        <input
          aria-label="Search cards"
          placeholder="Search names, powers or token IDs"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Filter by faction"
          value={filter}
          onChange={(e) => filterBy(Number(e.target.value))}
        >
          <option value={-1}>All factions</option>
          <option value={-2}>★ Favourites</option>
          {factions.map((x, i) => (
            <option value={i} key={x}>
              {x}
            </option>
          ))}
        </select>
      </div>
      <div className="rk-grid">
        {list.map((c) => (
          <button
            className={
              "rk-item " + (tab === 2 && draft.includes(c.id) ? "in" : "")
            }
            key={c.id}
            onClick={() => view(c.id)}
            aria-label={c.name}
          >
            <Face
              id={c.id}
              lazy
              token={p.portraits[c.id]}
              mastery={p.mastery[c.id]}
              variant={p.variants[c.id]}
            />
            <small>
              {tab === 2 && draft.includes(c.id)
                ? "✓ In deck"
                : factions[c.f] + "  ·  " + (p.mastery[c.id] || 0) + " plays"}
            </small>
          </button>
        ))}
      </div>
      {!list.length && <p>No matches. Try another name or faction.</p>}
    </>
  );
  return (
    <main
      className={"rk skin" + skin}
      style={
        {
          "--bg": "url(" + asset("gold-sovereignty-district.jpg") + ")",
          "--crypt": "url(" + asset("the-crypt-entrance.jpg") + ")",
        } as React.CSSProperties
      }
    >
      <Ambience
        sound={p.sound && p.music}
        mode={match?.mode || tabs[tab]}
        round={match?.d.round || 0}
        f={match?.d.boss !== undefined ? 5 : leader}
      />
      {match ? (
        <Battle
          key={version}
          match={match}
          profile={p}
          roomData={net}
          commit={commit}
          leave={leave}
          replay={() => {
            if (match.run) {
              leave();
              show("adventures");
            } else if (match.n != null)
              launch(match.mode, match.n, match.custom);
            else openMatch(match.mode);
          }}
          submit={submit}
          toggleSound={toggleSound}
          error={err}
        />
      ) : (
        <>
          <header className="rk-bar">
            <button className="rk-owner" onClick={() => nav(4)}>
              <img
                src={portrait(p.star, p.portraits[p.star], p.variants[p.star])}
                alt=""
              />
              <span>
                <b>
                  {(p.victories[leader] || 0) >= 5
                    ? leaders[leader]
                    : p.ranked
                      ? titleOf(p.rating)
                      : "Gravekeeper"}
                </b>
                <small>
                  Level {level} · {p.xp} XP
                </small>
              </span>
            </button>
            <div className="rk-brand">✧　THE CRYPT　✧</div>
            <div className="rk-utils">
              <button
                className="rk-icon"
                aria-label="Sound"
                onClick={toggleSound}
              >
                <Icon name={p.sound ? "sound" : "mute"} />
              </button>
              <button
                className="rk-icon"
                aria-label="How to play"
                onClick={() => show("rules")}
              >
                <Icon name="help" />
              </button>
            </div>
          </header>
          <div className="rk-scroll" ref={scroller}>
            {tab === 0 ? (
              <div className="rk-home">
                {!p.fast && (
                  <video
                    className="living"
                    poster={asset("gold-sovereignty-district.jpg")}
                    autoPlay
                    loop
                    muted
                    playsInline
                    src={asset("title-hero-loop.mp4")}
                  />
                )}
                <div className="rk-mist" />
                <div className="rk-stars">
                  {Array.from({ length: 26 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        left: ((i * 37) % 99) + "%",
                        top: ((i * 19) % 98) + "%",
                        animationDelay: -(i * 0.53) + "s",
                      }}
                    />
                  ))}
                </div>
                <div className="rk-headline">
                  <div className="rk-kicker">
                    Season II <span>✦</span> Descent
                  </div>
                  <h1>
                    <img
                      className="signature"
                      src={asset("relic/signature.png")}
                      alt="The Crypt"
                    />
                  </h1>
                  <p>Three Crypts. Six rounds. One resurrection.</p>
                </div>
                <div className="rk-showcase">
                  <div className="rk-orbit" />
                  {[7, 70, p.star].map((id, i) => (
                    <button
                      className={"rk-hero hero" + i}
                      key={i}
                      onClick={() => view(id)}
                      aria-label={"Inspect " + cards[id].name}
                    >
                      <Face
                        id={id}
                        token={p.portraits[id]}
                        variant={p.variants[id]}
                        mastery={8}
                      />
                    </button>
                  ))}
                </div>
                <div className="rk-actions">
                  <button
                    className="rk-loadout"
                    onClick={() => {
                      nav(2);
                      edit(deck);
                    }}
                  >
                    <i style={{ background: colours[leader] }} />
                    {leaders[leader]} · {factions[leader]} deck
                    <Icon name="next" size={16} />
                  </button>
                  <button
                    className="rk-gold rk-mainplay"
                    onClick={() => openMatch("Solo duel")}
                  >
                    <Icon name="play" size={25} />
                    Play duel
                  </button>
                  <button
                    className="journey"
                    onClick={() => show("adventures")}
                  >
                    <Icon name="grave" />
                    <span>
                      {p.run
                        ? p.run.kind + " · Floor " + (p.run.floor + 1)
                        : "Enter the Descent"}
                      <small>
                        {p.run
                          ? "Resume your run"
                          : "Campaign · Raids · Draft · More"}
                      </small>
                    </span>
                    <Icon name="next" />
                  </button>
                  <div className="rk-pair">
                    <button onClick={() => openMatch("Daily Trial")}>
                      <Icon name="moon" />
                      <span>
                        Daily Trial
                        <small>
                          {p.day === today()
                            ? "Best · " + p.dailyScore + " power"
                            : "Shared puzzle"}
                        </small>
                      </span>
                    </button>
                    <button onClick={() => show("versus")}>
                      <Icon name="rank" />
                      <span>
                        Versus
                        <small>
                          {available ? "Ranked & friends" : "Pass & play"}
                        </small>
                      </span>
                    </button>
                  </div>
                  <div className="rk-extras">
                    <button className="rk-link" onClick={() => show("rules")}>
                      How to play
                    </button>
                    {!offline && (
                      <a className="rk-link" href="/classic">
                        Classic mode ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rk-page">
                <small className="rk-kicker">
                  The Crypt ·{" "}
                  {tab === 1
                    ? "155 playable cards"
                    : tab === 2
                      ? "12 cards · two factions"
                      : tab === 3
                        ? "Season II"
                        : "Your record"}
                </small>
                <h2>{tabs[tab]}</h2>
                {tab === 1 && (
                  <>
                    <p>
                      Every card is playable. Inspect a card to see its ability,
                      mastery and original artwork.
                    </p>
                    {cardGrid}
                  </>
                )}
                {tab === 2 && (
                  <>
                    <div className="rk-chips">
                      {p.decks.map((a, i) => (
                        <button
                          className={p.active === i ? "on" : ""}
                          key={i}
                          onClick={() => {
                            update({ active: i });
                            edit(a);
                            filterBy(-1);
                            search("");
                          }}
                        >
                          {i + 1} · {factions[cards[a[0]].f]}
                        </button>
                      ))}
                    </div>
                    <p>
                      {draft.length
                        ? leaders[cards[draft[0]].f] +
                          " · " +
                          passives[cards[draft[0]].f]
                        : "Your first card sets the commander."}
                    </p>
                    <div className="rk-deck">
                      {draft.map((id) => (
                        <button
                          key={id}
                          aria-label={"Remove " + cards[id].name}
                          onClick={() => choose(id)}
                        >
                          <Face
                            id={id}
                            token={p.portraits[id]}
                            variant={p.variants[id]}
                          />
                          <em>×</em>
                        </button>
                      ))}
                    </div>
                    <DeckTools draft={draft} edit={edit} />
                    <div className="rk-save">
                      <b>{draft.length}/12</b>
                      <button onClick={() => edit([])}>Clear</button>
                      <button onClick={() => edit(deckFor(p.active))}>
                        Starter
                      </button>
                      <button
                        className="rk-gold"
                        disabled={!validDeck(draft)}
                        onClick={() => {
                          update({
                            decks: p.decks.map((a, i) =>
                              i === p.active ? draft : a,
                            ),
                          });
                          tell("Deck equipped");
                          nav(0);
                        }}
                      >
                        Equip deck
                      </button>
                    </div>
                    <p>
                      Tap a card above to remove it. Include two 1s, a 2 and a 3
                      for a playable opening. The first card chooses your
                      leader. Equip before switching slots.
                    </p>
                    {cardGrid}
                  </>
                )}
                {tab === 3 && (
                  <>
                    <div className="rk-block">
                      <h3>
                        Level {level} · {p.xp % 250} / 250 XP
                      </h3>
                      <progress max="250" value={p.xp % 250} />
                      <p>
                        30 XP per duel, 60 for victory. Your first Daily Trial
                        each day adds 40 XP.
                      </p>
                    </div>
                    <h3>Campaign · {today().slice(0, 7)}</h3>
                    {missions.map(([name, desc, k, n], i) => {
                      const key =
                          k === "seasonWins" ? k + today().slice(0, 7) : k,
                        done = p.claimed.includes(key),
                        v =
                          k === "seasonWins" && p.season !== today().slice(0, 7)
                            ? 0
                            : p[k];
                      return (
                        <div className="rk-block mission" key={k}>
                          <div>
                            <b>{name}</b>
                            <p>
                              {desc} · {Math.min(v, n)}/{n}
                            </p>
                            <progress max={n} value={v} />
                          </div>
                          <button
                            className="rk-line"
                            disabled={done || v < n}
                            onClick={() => {
                              update({
                                xp: p.xp + 100,
                                claimed: [...p.claimed, key],
                              });
                              chime(p.sound, "win");
                            }}
                          >
                            {done ? "Claimed" : "+100 XP"}
                          </button>
                        </div>
                      );
                    })}
                    <Cabinet p={p} />
                    <h3>Profile frames</h3>
                    <div className="rk-chips">
                      {frames.map((f, i) => (
                        <button
                          className={skin === i ? "on" : ""}
                          onClick={() => update({ frame: f })}
                          key={f}
                          disabled={level < i + 1}
                        >
                          {f} · Lv {i + 1}
                        </button>
                      ))}
                    </div>
                    <p>
                      Play a card in five completed duels to unlock its foil.
                      Ten unlock an alternate portrait for non-divine cards.
                    </p>
                  </>
                )}
                {tab === 4 && (
                  <>
                    <div className="rk-stats">
                      {[
                        ["Duels", p.games],
                        ["Wins", p.wins],
                        ["Best streak", p.best],
                        ["Rating", p.ranked ? p.rating : "—"],
                        ["Burials", p.buried],
                        [
                          "Mastered",
                          Object.values(p.mastery).filter((n) => n >= 5).length,
                        ],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <strong>{v}</strong>
                          <small>{k}</small>
                        </div>
                      ))}
                    </div>
                    <div className="rk-chips">
                      <button onClick={() => show("records")}>
                        Match history · {p.records.length}
                      </button>
                      <button onClick={() => update({ fast: !p.fast })}>
                        {p.fast ? "Fast" : "Full"} effects
                      </button>
                      <button onClick={() => update({ music: !p.music })}>
                        Music · {p.music ? "On" : "Off"}
                      </button>
                      <button onClick={() => update({ voice: !p.voice })}>
                        Narrator · {p.voice ? "On" : "Off"}
                      </button>
                    </div>
                    <h3>Solo opponent</h3>
                    <div className="rk-chips">
                      {personalities.map((name, i) => (
                        <button
                          key={i}
                          className={p.persona === i ? "on" : ""}
                          onClick={() => update({ persona: i })}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                    <div className="rk-chips">
                      {["Initiate", "Veteran", "Sovereign"].map((x, i) => (
                        <button
                          key={i}
                          className={p.level === i ? "on" : ""}
                          onClick={() => update({ level: i })}
                        >
                          {x}
                        </button>
                      ))}
                    </div>
                    <Backup
                      p={p}
                      apply={(x) => {
                        update(x);
                        edit(x.decks![x.active!]);
                      }}
                    />
                    <h3>Most played</h3>
                    <div className="rk-grid">
                      {Object.keys(p.mastery)
                        .map(Number)
                        .sort((a, b) => p.mastery[b] - p.mastery[a])
                        .slice(0, 6)
                        .map((id) => (
                          <button key={id} onClick={() => view(id)}>
                            <Face
                              id={id}
                              token={p.portraits[id]}
                              variant={p.variants[id]}
                              mastery={p.mastery[id]}
                            />
                            <p>{p.mastery[id]} duels</p>
                          </button>
                        ))}
                    </div>
                    <p>
                      Collection and solo progress stay on this device. Pass &
                      play is unranked and grants no XP. Daily Trials use the
                      same draw for everyone until midnight UTC.
                    </p>
                    <button className="rk-line" onClick={toggleSound}>
                      Sound & haptics · {p.sound ? "On" : "Off"}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
          <nav className="rk-nav">
            {tabs.map((x, i) => (
              <button
                key={x}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => nav(i)}
              >
                <Icon name={x.toLowerCase()} />
                <span>{x}</span>
              </button>
            ))}
          </nav>
          {popup === "adventures" && (
            <Modal
              title={p.run?.kind || "Choose a mode"}
              close={() => show("")}
            >
              <Adventures p={p} update={update} launch={launch} />
            </Modal>
          )}
          {popup === "records" && (
            <Modal title="Match history" close={() => show("")}>
              <Records items={p.records} />
            </Modal>
          )}
          {popup === "rules" && (
            <Modal title="How to play" close={() => show("")}>
              <Rules />
            </Modal>
          )}
          {popup === "portraits" && card >= 0 && (
            <Modal title="Art archive" close={() => show("inspect")}>
              <Portraits
                id={card}
                current={p.portraits[card]}
                apply={(token) => {
                  update({ portraits: { ...p.portraits, [card]: token } });
                  show("inspect");
                }}
              />
            </Modal>
          )}
          {popup === "inspect" && card >= 0 && (
            <Modal title={cards[card].name} close={() => show("")}>
              <Relic id={card} p={p} />
              <button
                className="rk-link"
                onClick={() =>
                  update({
                    faves: p.faves.includes(card)
                      ? p.faves.filter((c) => c !== card)
                      : [...p.faves, card],
                  })
                }
              >
                {p.faves.includes(card) ? "★ Favourited" : "☆ Favourite"}
              </button>
              {tab === 2 ? (
                <button
                  className="rk-gold"
                  onClick={() => {
                    choose(card);
                    show("");
                  }}
                >
                  {draft.includes(card) ? "Remove from deck" : "Add to deck"}
                </button>
              ) : (
                <button
                  className="rk-gold"
                  onClick={() => {
                    update({ star: card });
                    show("");
                    tell("Showcase updated");
                  }}
                >
                  Feature on home
                </button>
              )}
              {!offline && (
                <button className="rk-line" onClick={() => show("portraits")}>
                  Art archive · 4,129 portraits
                </button>
              )}
              {p.mastery[card] >= 10 && cards[card].f < 5 && (
                <button
                  className="rk-line"
                  onClick={() =>
                    update({
                      portraits: { ...p.portraits, [card]: "" },
                      variants: { ...p.variants, [card]: !p.variants[card] },
                    })
                  }
                >
                  Switch portrait
                </button>
              )}
            </Modal>
          )}
          {popup === "versus" && (
            <Modal title="Versus" close={leave}>
              {net ? (
                <>
                  <h3>
                    {net.ranked ? "Finding a rival…" : "Room · " + net.code}
                  </h3>
                  <p>
                    {net.ranked
                      ? "Searching the ranked queue."
                      : "Give this code to a friend on the same server."}{" "}
                    {net.seconds}s left.
                  </p>
                  <button className="rk-line" onClick={leave}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="rk-gold"
                    disabled={busy}
                    onClick={() => openMatch("Pass & play")}
                  >
                    Pass & play
                  </button>
                  <p>
                    Two people, one device. Player 1 uses deck {p.active + 1}.
                    Player 2 uses deck {((p.active + 1) % 5) + 1}.
                  </p>
                  {available ? (
                    <>
                      <button
                        disabled={busy}
                        className="rk-line"
                        onClick={() => connect("queue")}
                      >
                        Find ranked duel · {p.rating}
                      </button>
                      <button
                        disabled={busy}
                        className="rk-line"
                        onClick={() => connect("create")}
                      >
                        Create private room
                      </button>
                      <div className="rk-search">
                        <input
                          placeholder="Room code"
                          value={code}
                          onChange={(e) => typeCode(e.target.value)}
                          maxLength={8}
                        />
                        <button
                          disabled={busy || code.length !== 8}
                          onClick={() => connect("join")}
                        >
                          Join
                        </button>
                      </div>
                      <p>
                        Online rounds allow two minutes. Leaving forfeits the
                        duel.
                      </p>
                      <League
                        rpc={rpc}
                        busy={busy}
                        code={code.trim().toUpperCase()}
                        resume={(c) => connect("state", c)}
                      />
                    </>
                  ) : (
                    <p>
                      Private rooms and ranked play require the arena server.
                      This edition works offline.
                    </p>
                  )}
                </>
              )}
              {err && <p>{err}</p>}
            </Modal>
          )}
          {note && (
            <div className="rk-toast" role="status">
              {note}
            </div>
          )}
        </>
      )}
    </main>
  );
}
