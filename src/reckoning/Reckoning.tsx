import { Midnight } from "./Midnight";
import { complete, night, nextNight, type Notebook } from "./nightBook";
import "./midnight.css";
import { TrophyCase } from "./TrophyCase";
import { lastTurn, featuredTurn } from "./lastTurn";
import { oracles } from "./oracles";
import { spotlight, spotlightDeck } from "./engine";
import { Keepers } from "./Keepers";
import { legends } from "./lineage";
import { awakenedArt } from "./soul";
import { KeeperArt, art } from "./visual";
import { Study, Recovery, useStudy, track } from "./Research";
import { useVault } from "./useVault";
import { Vault, Pack, Grim, Coins } from "./Vault";
import { Wardrobe } from "./visual";
import { decode, calendar } from "./soul";
import { copyText } from "./Souvenir";
import "./soul.css";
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
import { archetype, schools } from "./catalog";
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
import { daily, start, daySeed, type Plan } from "./engine";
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
import "./keepers.css";
import "./eclipse.css";
import "./reckoning-update.css";
const tabs = ["Play", "Collection", "Decks", "Vault", "Profile"];
const frames = ["Gold", "Frost", "Ember", "Amethyst"];
const missions = [
  ["First blood", "Win a duel", "wins", 1],
  ["Gravedigger", "Use Burial in three duels", "buried", 3],
  ["Night watch", "Win three Daily Trials", "dailyWins", 3],
  ["Conqueror", "Win 10 duels this month", "seasonWins", 10],
] as const;
let temporaryIdentity = "";
function playerId() {
  let id = read("arena", temporaryIdentity);
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    if (!save("arena", id)) temporaryIdentity = id;
  }
  return id;
}
async function rpc(action: string, extra: any = {}) {
  const res = await fetch("/api/reckoning", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, key: playerId(), ...extra }),
    signal: AbortSignal.timeout(7000),
    keepalive: action === "study",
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
  const [removed, restore] = useState<number[] | null>(null);
  const [cost, byCost] = useState(0);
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
  const store = useVault(rpc, tell),
    { v } = store;
  const [panel, section] = useState("Packs"),
    [focused, focus] = useState(-1),
    [receipt, print] = useState(""),
    [guided, guide] = useState(false);
  useStudy(rpc, !!store.id);
  const [shelf, setShelf] = useState(0);
  function showKeepers(index = v.guide ?? 0) {
    setShelf(index);
    vault("Keepers");
  }
  function vault(name = "Packs", id = -1) {
    section(name);
    focus(id);
    nav(3);
  }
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
  const [ending, putEnding] = useState("");
  const [journal, writeJournal] = useState(() =>
    read<Notebook>("midnight", {}),
  );
  const [date, dayChanged] = useState(today);
  useEffect(() => {
    const timer = setInterval(() => dayChanged(today()), 15000);
    return () => clearInterval(timer);
  }, []);
  function spar(i: number, seed = Math.floor(Math.random() * 2 ** 32)) {
    if (!validDeck(draft)) return;
    const rival = archetype(Math.floor(i / 3), i % 3);
    setGame({
      d: start(seed, draft, rival),
      mode: "Practice",
      played: [],
      n: i,
      custom: draft,
      gain: 0,
    });
    print("Practice vs " + schools.flat()[i] + " · No rewards or rating");
    guide(false);
    setError("");
    show("");
    bump((v) => v + 1);
  }
  function rewind(input: string, nightDay?: string) {
    try {
      const sharedDate = input
        .trim()
        .match(/(?:^|#|\s)midnight=(\d{4}-\d\d-\d\d)$/)?.[1];
      if (sharedDate && sharedDate <= today() && night(sharedDate)) {
        nightDay = sharedDate;
        input = night(sharedDate)!.code;
        track("midnightOpen");
      }
      const lockedTurn = lastTurn(input);
      setGame({
        d: lockedTurn.d,
        frames: lockedTurn.frames,
        custom: lockedTurn.deck,
        lockedTurn,
        turnCode: lockedTurn.code,
        mode: nightDay ? "Midnight" : "Final turn",
        nightDay,
        played: [],
        gain: 0,
      });
      guide(false);
      show("");
      setError("");
      print("Practice · No rewards or rating");
      bump((v) => v + 1);
      track(nightDay ? "midnightStart" : "lastStart");
    } catch {
      tell(
        "Couldn’t replay that turn. Copy the complete code from a solo result.",
      );
      setError("Check the final-turn code.");
    }
  }
  function nav(i: number) {
    byCost(0);
    go(i);
    show("");
    filterBy(-1);
    search("");
    inspect(-1);
    scroller.current?.scrollTo(0, 0);
    chime(p.sound);
  }
  useEffect(() => {
    if (!store.checked) return;
    const params = new URLSearchParams(location.hash.slice(1));
    const onDate = params.get("midnight");
    if (onDate && onDate <= today() && night(onDate)) {
      track("midnightOpen");
      rewind(night(onDate)!.code, onDate);
      return;
    }
    if (params.has("last")) {
      rewind(params.get("last")!);
      return;
    }
    if (
      decode(params.get("deck") || "") ||
      params.get("show") ||
      params.get("cup") ||
      params.has("dare")
    )
      vault("Rivals");
    if (
      store.id &&
      (params.get("playtest") === "1" || params.has("ref")) &&
      !read("study", false) &&
      !read("declined", false)
    )
      show("study");
    if (params.get("room") && store.id) {
      typeCode(params.get("room")!.slice(0, 8));
      show("versus");
    }
  }, [store.checked]);
  async function enter(m: Match, lesson = false) {
    if (!store.checked || (store.busy && m.mode !== "Pass & play"))
      return tell("The vault is syncing. Please try again.");
    if (store.id && m.mode !== "Pass & play") {
      const r = await store.command({
        op: "begin",
        host: m.host,
        mode: m.mode,
        n: m.n || 0,
        deck: m.mode === "Draft" || m.mode === "Keeper duel" ? m.custom : deck,
        other: m.mode === "Challenge" ? m.custom : undefined,
        level: p.level,
        persona: m.persona ?? p.persona,
        run: m.run ? p.run : undefined,
      });
      if (!r) return;
      m = {
        ...m,
        ticket: r.start.ticket,
        d: r.start.d,
        persona: r.start.persona,
      };
    }
    if (m.mode !== "Pass & play") {
      if (current.current?.d.over && !current.current.lockedTurn)
        track("rematch");
      if (
        v.today >= 20 &&
        m.mode === "Solo duel" &&
        v.day === calendar(Date.now()).day
      )
        track("postCap");
      track("start");
      if (lesson) track("guide");
    }
    guide(lesson);
    print("");
    setGame(m);
    bump((v) => v + 1);
    show("");
    setError("");
    chime(p.sound, "lock");
  }
  function openMatch(mode: string, lesson = false) {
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
    void enter({ d, mode, played: [] }, lesson);
  }
  function launch(mode: string, n = 0, custom?: number[], host?: string) {
    const seed = Math.floor(Math.random() * 2 ** 32),
      run = p.run?.kind === mode ? p.run : undefined;
    if (mode === "Spotlight") {
      void enter(
        {
          d: spotlight(seed, 145 + n),
          n,
          mode,
          played: [],
          custom: spotlightDeck(145 + n),
        },
        !p.tutorial,
      );
      return;
    }
    const d = run
      ? expedition(run, n)
      : mode === "Challenge"
        ? start(seed, deck, custom!)
        : mode === "Puzzles"
          ? puzzle(n)
          : start(
              seed,
              custom ?? deck,
              archetype(mode === "God raid" ? 5 : (seed + 1) % 5, n % 3),
            );
    if (mode === "Eclipse") {
      const { featured: f, week } = calendar(Date.now());
      const e = start(
        daySeed("eclipse" + Math.floor(week / 2)),
        archetype(f, 1),
        archetype((f + 1) % 5, 2),
      );
      e.variant = true;
      void enter({ d: e, mode, n, persona: 3, played: [] });
      return;
    }
    if (mode === "God raid") switchBoss(d, n);
    if (mode === "The Reckoning") d.variant = true;
    void enter({
      d,
      mode,
      played: [],
      n,
      custom,
      host,
      run: !!run,
      persona: run
        ? route(run, n).persona
        : mode === "God raid"
          ? n % 7
          : p.persona,
    });
  }
  function award(m: Match, rating?: number) {
    const before = user.current,
      result = outcome(scores(m.d)),
      win = result > 0;
    track("finish");
    if (win) track("win");
    if (m.d.sides[0].ward != null) track("ward");
    if (m.d.sides[0].caught) track("hit");
    if (
      m.mode !== "Puzzles" &&
      m.d.sides[0].ward != null &&
      m.d.sides[1].omen != null
    ) {
      track("omenWard");
      if (m.d.sides[0].caught) track("omenHit");
    }
    if (m.d.sides[0].used) track("burial");
    const q = reward(before, m.d, m.mode, m.played, rating);
    q.records = [
      {
        time: Date.now(),
        turnCode: m.turnCode,
        deck: m.turnCode ? deck : undefined,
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
      if (!v.puzzles.includes(m.n!)) q.xp += 80;
    }
    if (win && m.d.boss !== undefined && !q.bosses.includes(m.d.boss - 145)) {
      q.bosses = [...q.bosses, m.d.boss - 145];
      q.xp += 100;
    }
    m.gain = q.xp - before.xp;
    print("Checking rewards…");
    void store.settle(m, !!m.run && win && !q.run).then((text) => {
      if (current.current?.d === m.d) print(text);
    });
    update(q);
  }
  function commit(m: Match) {
    if (m.lockedTurn) {
      if (m.d.over && m.nightDay) {
        const next = complete(journal, m.nightDay, scores(m.d));
        m.report = next[m.nightDay];
        writeJournal(next);
        if (!save("midnight", next))
          print("Progress lasts until this tab closes");
        track("midnightFinish");
        if (outcome(scores(m.d)) > 0) track("midnightWin");
      } else if (m.d.over) track("lastFinish");
    } else if (m.d.over && m.mode !== "Pass & play" && m.mode !== "Practice")
      award(m);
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
      if (!old) {
        track("start");
        if (data.ranked) track("ranked");
        print("");
        guide(false);
      }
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
    if (
      !net?.code ||
      net.forfeit ||
      (net.game?.over && (net.ranked || net.seconds <= 0))
    )
      return;
    let active = true;
    const serial = request.current;
    const interval = setInterval(async () => {
      if (inflight.current) return;
      inflight.current = true;
      try {
        const v = await rpc("state", { code: net.code });
        if (active && serial === request.current) {
          if (v.next && net.game?.over && net.requested) {
            const joined = await rpc("state", { code: v.next });
            if (active && serial === request.current) {
              request.current++;
              setGame(null);
              bump((x) => x + 1);
              track("rematch");
              receive(joined);
            }
          } else receive(v);
        }
      } catch (e) {
        if (active) {
          if (net.game?.over && (e as Error).message === "Room closed")
            setNet((x: any) => ({ ...x, seconds: 0 }));
          else setError((e as Error).message);
        }
      } finally {
        inflight.current = false;
      }
    }, 1400);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [
    net?.code,
    net?.forfeit,
    net?.game?.over,
    net?.requested,
    net?.seconds === 0,
  ]);
  async function again() {
    if (!net?.code || busy) return;
    const serial = request.current;
    working(true);
    try {
      const r = await rpc("again", { code: net.code });
      if (serial === request.current) receive(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      working(false);
    }
  }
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
    if (
      match &&
      match.mode !== "Practice" &&
      !match.lockedTurn &&
      !match.d.over &&
      match.mode !== "Pass & play"
    )
      track("leave");
    if (match?.ticket && !match.d.over)
      void store.command({ op: "abandon", ticket: match.ticket });
    if (match?.run && !match.d.over && p.run)
      update({ run: nextFloor(p.run, false) });
    request.current++;
    if (net?.code) rpc("leave", { code: net.code }).catch(() => {});
    setNet(null);
    setGame(null);
    show("");
    setError("");
    nav(match?.mode === "Practice" ? 2 : 0);
  }
  function toggleSound() {
    update({ sound: !p.sound });
    chime(!p.sound);
  }
  function choose(id: number) {
    restore(draft);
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
      (!cost || c.cost === cost) &&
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
      <div className="costs" role="group" aria-label="Energy cost">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <button key={i} aria-pressed={cost === i} onClick={() => byCost(i)}>
            {i || "All"}
          </button>
        ))}
      </div>
      {!list.length && (
        <p>
          No cards match.{" "}
          <button
            onClick={() => {
              byCost(0);
              search("");
              filterBy(-1);
            }}
          >
            Reset filters
          </button>
        </p>
      )}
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
    </>
  );
  return (
    <Wardrobe.Provider value={v}>
      <main
        className={
          "rk skin" +
          skin +
          " " +
          (v.foilTrial ? [...v.active, 7] : v.active)
            .map((i) => "cos" + i)
            .join(" ")
        }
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
            rewind={(code) => rewind(code, match.nightDay)}
            again={again}
            receipt={receipt}
            guided={guided}
            deck={
              match.mode === "Practice" ||
              match.lockedTurn ||
              match.mode === "Keeper duel" ||
              match.mode === "Spotlight"
                ? match.custom!
                : deck
            }
            vault={() => {
              leave();
              vault();
            }}
            profile={p}
            roomData={net}
            commit={commit}
            leave={leave}
            nextNight={
              match.nightDay && match.report?.firstWin
                ? nextNight(journal, date)
                : undefined
            }
            playNight={(day) => rewind(night(day)!.code, day)}
            studyNight={() => {
              if (
                !match.nightDay ||
                !match.report ||
                match.report.firstWin ||
                match.report.assisted
              )
                return;
              const report = { ...match.report, assisted: true };
              const next = { ...journal, [match.nightDay]: report };
              writeJournal(next);
              if (!save("midnight", next))
                print("Progress lasts until this tab closes");
              setGame({ ...match, report });
            }}
            replay={(same = false) => {
              if (match.mode === "Practice")
                spar(match.n!, same ? match.d.seed : undefined);
              else if (match.lockedTurn)
                rewind(match.lockedTurn.code, match.nightDay);
              else if (match.mode === "Creator Cup") {
                leave();
                vault("Rivals");
              } else if (match.run) {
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
                {!v.seasonPortrait && !p.preferCards && v.guide != null ? (
                  <KeeperArt i={v.guide} asc={awakenedArt(v, v.guide)} />
                ) : v.seasonPortrait || v.style > 0 ? (
                  <Grim style={v.style} />
                ) : (
                  <img
                    src={portrait(
                      p.star,
                      p.portraits[p.star],
                      p.variants[p.star],
                    )}
                    alt=""
                  />
                )}
                <span>
                  <b>
                    {v.name !== "Gravekeeper"
                      ? v.name
                      : (p.victories[leader] || 0) >= 5
                        ? leaders[leader]
                        : p.ranked
                          ? titleOf(p.rating)
                          : "Gravekeeper"}
                  </b>
                  <small>
                    {v.honor != null
                      ? oracles[v.honor - 145][0]
                      : "Level " + level + " · " + p.xp + " XP"}
                  </small>
                </span>
              </button>
              <button
                className="coinsTop"
                aria-label="Soul balance"
                onClick={() => vault("Season")}
              >
                <Coins v={v} />
              </button>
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
              {temporaryIdentity && store.id && (
                <p role="status">
                  This browser cannot save your account. Create a private
                  recovery code in Profile before leaving.
                </p>
              )}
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
                      The Crypt <span>✦</span> Eclipse
                    </div>
                    <h1>
                      <img
                        className="signature"
                        src={asset("relic/signature.png")}
                        alt="The Crypt"
                      />
                    </h1>
                    <p>Death is your next move.</p>
                  </div>
                  <div className="rk-showcase">
                    <div className="rk-orbit" />
                    {[
                      v.display[1] ?? 146,
                      v.display[2] ?? 154,
                      !p.preferCards && v.guide != null
                        ? legends[v.guide][0]
                        : p.star,
                    ].map((id, i) => (
                      <button
                        key={i}
                        className={"rk-hero hero" + i}
                        onClick={() => view(id)}
                        aria-label={"Inspect " + cards[id].name}
                      >
                        <Face
                          id={id}
                          token={p.portraits[id]}
                          variant={p.variants[id]}
                          mastery={p.mastery[id] || 0}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="rk-actions">
                    <button
                      className="rk-loadout kc-enter"
                      disabled={!store.checked}
                      onClick={() => showKeepers()}
                    >
                      {!store.checked
                        ? "Opening the Crypt…"
                        : !v.bound?.length
                          ? "Explore 12 etched cards"
                          : "Etched collection · " + v.bound.length + "/12"}
                      <Icon name="next" size={15} />
                    </button>
                    <button
                      className="rk-gold rk-mainplay"
                      onClick={() => openMatch("Solo duel", !p.tutorial)}
                    >
                      <Icon name="play" size={25} />
                      {p.tutorial ? "Play duel" : "Play guided duel"}
                    </button>
                    <button
                      className="harvest"
                      disabled={!store.checked || store.busy}
                      onClick={() =>
                        v.sealed.length || v.free || v.premium
                          ? show("pack")
                          : vault("Season")
                      }
                    >
                      <span className="gemStone">✦</span>
                      <span>
                        <b>
                          {!store.checked
                            ? "Opening vault…"
                            : v.sealed.length
                              ? "Resume reveal"
                              : v.welcome
                                ? "Open your first pack"
                                : v.free + v.premium
                                  ? "Open a free pack"
                                  : "Earn your next pack"}
                        </b>
                        <small>
                          {v.welcome
                            ? "Includes Divine Anunnaki"
                            : v.free + v.premium
                              ? v.free +
                                v.premium +
                                (v.free + v.premium === 1
                                  ? " pack waiting"
                                  : " packs waiting")
                              : 5 - (v.count % 5) + " more eligible duels"}
                        </small>
                      </span>
                      <Icon name="next" />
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
                      <button
                        onClick={() => {
                          dayChanged(today());
                          show("daily");
                        }}
                      >
                        <Icon name="moon" />
                        <span>
                          Daily
                          <small>
                            {journal[date]?.firstWin
                              ? "✓ Puzzle solved"
                              : "Midnight puzzle"}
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
                      <button className="rk-link" onClick={() => show("learn")}>
                        Learn to play
                      </button>
                      <button
                        className="rk-link"
                        onClick={() => vault("Rivals")}
                      >
                        Challenge a friend
                      </button>
                      {!offline && (
                        <a className="rk-link" href="/classic">
                          Classic mode ↗
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : tab === 3 && panel === "Keepers" ? (
                <Keepers
                  onChange={() => update({ preferCards: false })}
                  key={shelf}
                  store={store}
                  p={p}
                  first={!v.bound?.length}
                  initial={shelf}
                  play={(d) => launch("Keeper duel", 0, d)}
                  lesson={() => launch("Puzzles", 3)}
                  close={() => nav(0)}
                />
              ) : (
                <div className="rk-page">
                  <small className="rk-kicker">
                    The Crypt ·{" "}
                    {tab === 1
                      ? "155 playable cards"
                      : tab === 2
                        ? "12 cards · two factions"
                        : tab === 3
                          ? "Eclipse"
                          : "Your record"}
                  </small>
                  <h2>
                    {tab === 3 && panel === "Oracles" ? "Oracles" : tabs[tab]}
                  </h2>
                  {tab === 1 && (
                    <>
                      <button className="rk-gold" onClick={() => showKeepers()}>
                        Etched collection · {v.bound?.length || 0}/12
                      </button>
                      <button
                        className="rk-line"
                        onClick={() => vault("Album")}
                      >
                        My album · {Object.keys(v.wear).length}/155
                      </button>
                      <p>
                        Every card is playable. Inspect a card to see its
                        ability, mastery and original artwork.
                      </p>
                      {cardGrid}
                    </>
                  )}
                  {tab === 2 && (
                    <>
                      <div className="rk-chips loadouts">
                        {p.decks.map((a, i) => (
                          <button
                            className={p.active === i ? "on" : ""}
                            key={i}
                            onClick={() => {
                              update({ active: i });
                              edit(a);
                              byCost(0);
                              restore(null);
                              filterBy(-1);
                              search("");
                            }}
                          >
                            {factions[cards[a[0]].f]} <small>{i + 1}</small>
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
                      <div className="deck-list">
                        {draft.map((id) => (
                          <div key={id}>
                            <button
                              aria-label={"Inspect " + cards[id].name}
                              onClick={() => view(id)}
                            >
                              <img src={art(cards[id].art)} alt="" />
                              <span>
                                <b>{cards[id].name}</b>
                                <small>
                                  {cards[id].cost} cost · {cards[id].power}{" "}
                                  power
                                </small>
                              </span>
                            </button>
                            <button
                              aria-label={"Remove " + cards[id].name}
                              onClick={() => choose(id)}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                      <DeckTools
                        test={spar}
                        draft={draft}
                        edit={(a) => {
                          restore(draft);
                          edit(a);
                        }}
                      />
                      {removed && (
                        <button
                          className="rk-line"
                          onClick={() => {
                            edit(removed);
                            restore(null);
                          }}
                        >
                          Undo deck change
                        </button>
                      )}
                      <button
                        className="rk-link"
                        onClick={() => vault("Rivals")}
                      >
                        Share equipped deck or enter a challenge
                      </button>
                      <div className="rk-save">
                        <b>{draft.length}/12</b>
                        <button
                          onClick={() => {
                            restore(draft);
                            edit([]);
                          }}
                        >
                          Clear
                        </button>
                        <button
                          onClick={() => {
                            restore(draft);
                            edit(deckFor(p.active));
                          }}
                        >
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
                        Tap a name for abilities or × to remove. Include two 1s,
                        a 2 and a 3 for a playable opening. The first card
                        chooses your leader. Equip before switching slots.
                      </p>
                      {cardGrid}
                    </>
                  )}
                  {tab === 3 && (
                    <Vault
                      state={store}
                      panel={panel}
                      section={(x) => {
                        section(x);
                        scroller.current?.scrollTo(0, 0);
                      }}
                      focus={focus}
                      id={focused}
                      deck={deck}
                      launch={launch}
                      p={p}
                      update={update}
                    />
                  )}
                  {tab === 3 && panel === "Honours" && (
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
                            k === "seasonWins" &&
                            p.season !== today().slice(0, 7)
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
                      <TrophyCase v={v} />
                      {store.id && (
                        <div className="rk-chips">
                          <button onClick={() => show("recover")}>
                            Account recovery
                          </button>
                          <button onClick={() => show("study")}>
                            Playtest & feedback
                          </button>
                        </div>
                      )}
                      <button
                        className="rk-line"
                        onClick={() => vault("Rivals")}
                      >
                        Collector profile · {v.name}
                      </button>
                      <button
                        className="rk-line"
                        onClick={() => vault("Honours")}
                      >
                        Honours & XP rewards
                      </button>
                      <div className="rk-stats">
                        {[
                          ["Duels", p.games],
                          ["Wins", p.wins],
                          ["Best streak", p.best],
                          ["Rating", p.ranked ? p.rating : "—"],
                          ["Burials", p.buried],
                          [
                            "Mastered",
                            Object.values(p.mastery).filter((n) => n >= 5)
                              .length,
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
                  onClick={() => (i === 3 ? vault() : nav(i))}
                >
                  <Icon name={i === 3 ? "rewards" : x.toLowerCase()} />
                  <span>{x}</span>
                </button>
              ))}
            </nav>
            {popup === "pack" && (
              <Pack
                playGod={(id) => launch("Spotlight", id - 145)}
                state={store}
                p={p}
                premium={!v.free && !!v.premium}
                close={() => show("")}
                album={(id) => vault("Album", id)}
                deck={deck}
              />
            )}
            {popup === "recover" && (
              <Modal title="Account recovery" close={() => show("")}>
                <Recovery
                  store={store}
                  p={p}
                  update={(q) => {
                    update(q);
                    if (q.decks) edit(q.decks[q.active ?? 0]);
                    void rpc("rank")
                      .then((x) => update({ rating: x.rating }))
                      .catch(() => {});
                  }}
                />
              </Modal>
            )}
            {popup === "study" && (
              <Modal title="The Crypt playtest" close={() => show("")}>
                <Study
                  rpc={rpc}
                  close={() => {
                    if (!read("study", false)) save("declined", true);
                    show("");
                  }}
                />
              </Modal>
            )}
            {popup === "learn" && (
              <Modal title="First duel" close={() => show("")}>
                <div className="kc-grim">
                  <KeeperArt i={0} />
                </div>
                <p>
                  Win two of three Crypts after six rounds. Play a glowing card
                  into a lane. The higher total wins that lane. During rounds
                  two to five you can bury an ally for a surprise return.
                </p>
                <button
                  className="rk-gold"
                  onClick={() => openMatch("Solo duel", true)}
                >
                  Start guided duel
                </button>
                <button
                  className="rk-line"
                  onClick={() => launch("Puzzles", 3)}
                >
                  Read the grave · Ward lesson
                </button>
                <button
                  className="rk-line"
                  onClick={() => launch("Puzzles", 1)}
                >
                  Try a final-round Burial
                </button>
                <button className="rk-line" onClick={() => show("rules")}>
                  Read the rules
                </button>
              </Modal>
            )}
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
                {card >= 145 && (
                  <button
                    className="rk-line"
                    onClick={() => vault("Oracles", card)}
                  >
                    Oracle story & raid
                  </button>
                )}
                <button
                  className="rk-line"
                  onClick={() => vault("Album", card)}
                >
                  Editions & crafting
                </button>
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
                      update({ star: card, preferCards: true });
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
            {popup === "daily" && (
              <Modal title="Daily challenges" close={() => show("")}>
                <Midnight
                  day={date}
                  key={date}
                  book={journal}
                  start={(day) => rewind(night(day)!.code, day)}
                  full={() => openMatch("Daily Trial")}
                  best={p.day === date ? p.dailyScore : undefined}
                />
              </Modal>
            )}
            {popup === "versus" && (
              <Modal title="Versus" close={leave}>
                {!net && (
                  <section className="last-offer">
                    <b>One turn to change the result</b>
                    <p>Replay a friend’s final round. No rewards or rating.</p>
                    <button
                      className="rk-line"
                      onClick={() => rewind(featuredTurn)}
                    >
                      Try the 0–3 comeback
                    </button>
                    <div className="rk-search">
                      <input
                        aria-label="Final-turn code"
                        value={ending}
                        onChange={(e) => putEnding(e.target.value)}
                        placeholder="Paste code or link"
                        maxLength={600}
                      />
                      <button
                        disabled={!ending.trim()}
                        onClick={() => rewind(ending)}
                      >
                        Play final turn
                      </button>
                    </div>
                  </section>
                )}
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
                    {!net.ranked && (
                      <button
                        className="rk-line"
                        onClick={() =>
                          copyText(
                            location.origin +
                              location.pathname +
                              "#room=" +
                              net.code,
                          ).then(
                            () => setError("Invite copied"),
                            () => setError("Use room code " + net.code),
                          )
                        }
                      >
                        Copy invite link
                      </button>
                    )}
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
    </Wardrobe.Provider>
  );
}
