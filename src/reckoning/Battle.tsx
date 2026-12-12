import { NightShare } from "./Midnight";
import type { NightRecord } from "./nightBook";
import { legends, skinOf, sigils } from "./lineage";
import { KeeperArt, keeperSound } from "./visual";
import { awakenedArt } from "./soul";
import { oracleArt } from "./oracles";
import { Wardrobe } from "./visual";
import {
  analyse,
  lastCode,
  wardLesson,
  compareTurn,
  scoreLabel,
  type ChallengeTurn,
} from "./lastTurn";
import { track } from "./Research";
import { ExportArt, copyText } from "./Souvenir";
import { tones } from "./soul";
import { frame, highlights, puzzles, type Frame } from "./expedition";
import { Reveal, Atmosphere, announce } from "./Theatre";
import { think } from "./ai";
import React, { useState, useRef, useEffect } from "react";
import {
  schools,
  cards,
  colours,
  places,
  leaders,
  passives,
  factions,
} from "./catalog";
import {
  type Duel,
  type Plan,
  preview,
  breakdown,
  scores,
  energy,
  empty,
  lanes,
  resolve,
  outcome,
  sum,
  room,
} from "./engine";
import { planAI } from "./ai";
import { art, portrait, asset, chime, Face, Icon, textOf } from "./visual";
import { type Profile, today } from "./progress";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="rk-modal"
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <button className="rk-icon rk-x" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </dialog>
  );
}
export function Rules() {
  return (
    <div className="rk-guide">
      <h3>Take two of three Crypts</h3>
      <p>
        After six rounds, win the most Crypts by power. Tied on Crypts? Total
        power decides. Equal totals are a draw.
      </p>
      <h3>Choose, then reveal</h3>
      <p>
        Blue is energy cost. Gold is base power. Tap a card and a Crypt, or drag
        it there. Both players lock in secret. Energy refills each round and
        never carries over.
      </p>
      <h3>Read the ground</h3>
      <p>
        One location wakes each round for the first three rounds. Tap its name
        for the rule and score breakdown. Card bonuses update with the board.
      </p>
      <h3>Use Burial once</h3>
      <p>
        On rounds 2–5, tap one of your deployed cards and bury it in a different
        Crypt. Its power vanishes until it returns after the final reveal. A
        slot stays reserved. Your rival sees the burial but never the
        destination.
      </p>
      <h3>Oaths and death</h3>
      <p>
        In ranked, both Cups, Eclipse and The Reckoning, swear an oath in rounds
        2–4. Win that Crypt before oath bonuses to gain 2 power at each other
        occupied Crypt. Miss it and lose 1 there. Both vows are revealed after
        lock.
      </p>
      <p>
        Sacrifice consumes an older ally. Banish removes a soul before
        resurrection. A Martyr leaves 2 power behind. The treasury stores
        unspent energy for Hoard cards.
      </p>
      <h3>Reveal order</h3>
      <p>
        When you bury a card an omen marks its return. Keep it true for +2 at
        the destination or tap Bluff before locking to mark the other Crypt
        instead. In round six, spend one energy on a Ward to predict a rival’s
        Burial. A correct prediction adds five power at the destination. A miss
        loses that energy.
      </p>
      <p>
        Silence and rewinds resolve first, then allied triggers in play order,
        attacks and movement. Moved cards keep bonuses. Resurrection happens
        last and does not repeat reveal abilities.
      </p>
    </div>
  );
}
export type Match = {
  nightDay?: string;
  report?: NightRecord;
  replies?: Plan[];
  turnCode?: string;
  lockedTurn?: ChallengeTurn;
  lesson?: string;
  host?: string;
  ticket?: string;
  plans?: Plan[];
  d: Duel;
  mode: string;
  played: number[];
  code?: string;
  frames?: Frame[];
  gain?: number;
  run?: boolean;
  persona?: number;
  custom?: number[];
  n?: number;
};
export function Battle({
  receipt,
  guided,
  deck,
  vault,
  match,
  profile,
  roomData,
  commit,
  leave,
  replay,
  studyNight,
  nextNight,
  playNight,
  submit,
  toggleSound,
  again,
  rewind,
  error,
}: {
  receipt: string;
  guided: boolean;
  deck: number[];
  vault: () => void;
  match: Match;
  profile: Profile;
  roomData: any;
  commit: (m: Match) => void;
  leave: () => void;
  replay: (same?: boolean) => void;
  studyNight: () => void;
  nextNight?: string;
  playNight: (day: string) => void;
  submit: (plan: Plan) => Promise<void>;
  toggleSound: () => void;
  rewind: (code: string) => void;
  again: () => void;
  error: string;
}) {
  const wallet = React.useContext(Wardrobe);
  const { d, mode } = match,
    r = d.round,
    online = !!match.code,
    local = mode === "Pass & play";
  const [stagedPlan, setPlan] = useState<Plan>(empty),
    [picked, pick] = useState<number | null>(null),
    [grave, bury] = useState<number | null>(null),
    [dialog, show] = useState(""),
    [hint, say] = useState(""),
    [turn, setTurn] = useState(0),
    [waiting, setWait] = useState(false),
    [curtain, cover] = useState(false),
    [motion, animate] = useState(false),
    [copied, copy] = useState(false);
  const first = useRef<Plan>(empty()),
    drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(
      null,
    ),
    ghost = useRef<HTMLDivElement>(null);
  const [dragId, setDrag] = useState<number | null>(null);
  const me = d.sides[turn],
    foe = d.sides[1 - turn],
    lock =
      waiting || roomData?.locked || motion || d.over || !!roomData?.forfeit;
  const prev = useRef(d.history.length);
  const plan =
    prev.current === d.history.length && !roomData?.forfeit
      ? stagedPlan
      : empty();
  const canWard = r === 6 && foe.used && !d.over && !roomData?.forfeit;
  const finalBoard = d.over || roomData?.forfeit;
  const staged = finalBoard ? me : preview(me, r, plan),
    board = [
      staged,
      { ...(finalBoard ? foe : preview(foe, r, empty())), grave: undefined },
    ],
    left = energy(r, plan);
  const m = scores({ ...d, sides: board }),
    result = roomData?.forfeit
      ? roomData.forfeit === "win"
        ? 1
        : -1
      : outcome(m);
  const wins = m.map((a, i) => a.filter((v, l) => v > m[1 - i][l]).length);

  useEffect(() => {
    if (prev.current === d.history.length) return;
    prev.current = d.history.length;
    animate(true);
    setPlan(empty());
    pick(null);
    bury(null);
    setWait(false);
    say("");
    show("");
    const who = d.flash?.map((id) => skinOf(wallet, id)).find((i) => i >= 0);
    if (who != null && !d.over) {
      keeperSound(who, profile.sound);
      if (profile.sound && profile.voice)
        announce(legends[who][7], legends[who][8]);
    } else if (profile.sound && profile.voice)
      announce(
        d.over
          ? result > 0
            ? "The Crypt is yours."
            : "The dead remember."
          : d.round === 6
            ? "The Reckoning approaches."
            : d.flash?.some((id) => cards[id].f === 5)
              ? "A god awakens."
              : "",
      );
    const rise =
      d.over &&
      d.sides.some((s) => s.lanes.flat().some((u) => u.burialFrom != null)) &&
      !profile.fast &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rise) chime(profile.sound, "unearth");
    const verdict = setTimeout(
      () =>
        chime(profile.sound, d.over ? (result > 0 ? "win" : "lose") : "lock"),
      rise ? 1850 : 0,
    );
    const id = setTimeout(
      () => animate(false),
      profile.fast
        ? 180
        : d.over
          ? rise
            ? 3050
            : 2050
          : d.flash?.some((id) => cards[id].f === 5)
            ? 1910
            : 740,
    );
    return () => {
      clearTimeout(id);
      clearTimeout(verdict);
    };
  }, [d.history.length]);
  function reset() {
    setPlan(empty());
    pick(null);
    bury(null);
    say("");
  }
  function place(l: number, id = picked) {
    if (lock) return;
    let next: Plan;
    if (grave !== null) next = { ...plan, bury: [grave, l] };
    else if (id !== null) next = { ...plan, plays: [...plan.plays, [id, l]] };
    else {
      show("lane" + l);
      return;
    }
    try {
      preview(me, r, next);
    } catch (e) {
      say((e as Error).message);
      return;
    }
    setPlan(next);
    pick(null);
    bury(null);
    say("");
    chime(profile.sound, grave !== null ? "grave" : "tap");
  }
  function select(id: number) {
    if (lock) return;
    if (cards[id].cost > left || picked === id) {
      show("card" + id);
      return;
    }
    say("");
    bury(null);
    pick(id);
    chime(profile.sound);
  }
  function undo() {
    if (grave !== null || picked !== null) {
      pick(null);
      bury(null);
    } else if (plan.plays.length)
      setPlan({ ...plan, plays: plan.plays.slice(0, -1) });
    else setPlan(empty());
    say("");
  }
  function end() {
    if (lock) return;
    if (
      plan.ward === undefined &&
      !plan.plays.length &&
      staged.hand.some((i) => cards[i].cost <= left) &&
      dialog !== "pass"
    ) {
      show("pass");
      return;
    }
    show("");
    say("");
    if (online) {
      setWait(true);
      submit(plan).finally(() => setWait(false));
      return;
    }
    if (local && turn === 0) {
      first.current = plan;
      reset();
      setTurn(1);
      cover(true);
      return;
    }
    const plans = local
      ? [first.current, plan]
      : [
          plan,
          match.lockedTurn?.locked ??
            (mode === "Puzzles"
              ? empty()
              : think(
                  d,
                  1,
                  mode === "Creator Cup"
                    ? 2
                    : mode === "Eclipse" || mode === "Daily Trial"
                      ? 1
                      : match.run
                        ? Math.min(2, Math.floor((profile.run?.floor || 0) / 2))
                        : mode === "God raid"
                          ? 2
                          : profile.level,
                  mode === "Creator Cup" || mode === "Daily Trial"
                    ? 6
                    : (match.persona ?? profile.persona),
                )),
        ];
    const next = resolve(d, plans);
    reset();
    setTurn(0);
    if (local && !next.over) cover(true);
    const replies = [...(match.replies || []), plans[1]];
    const mine = [...(match.plans || []), plan];
    commit({
      ...match,
      replies: mode === "Solo duel" ? replies : undefined,
      turnCode:
        mode === "Solo duel" && next.over
          ? lastCode(d.seed, deck, mine, replies)
          : (match.lockedTurn?.replyCode(plan) ?? match.turnCode),
      lesson: next.over && !local ? wardLesson(d, plans) : "",
      d: next,
      plans: [...(match.plans || []), plan],
      frames: [...(match.frames ?? []), frame(next)],
      played: [...match.played, ...plans[0].plays.map((x) => x[0])],
    });
  }
  const info = dialog.startsWith("card") ? Number(dialog.slice(4)) : -1;
  const loc = dialog.startsWith("lane") ? Number(dialog.slice(4)) : -1;
  const canBury =
    info >= 0 &&
    !staged.used &&
    r >= 2 &&
    r <= 5 &&
    me.lanes.some((a) => a.some((u) => u.id === info)) &&
    !lock &&
    dialog === "card" + info;
  function tell() {
    if (error) return error;
    if (hint) return hint;
    if (roomData?.locked || waiting)
      return "Locked in · waiting for your rival";
    if (grave !== null) return "Choose a different Crypt for the return.";
    if (picked !== null) return cards[picked].name + " · " + textOf(picked);
    if (motion)
      return d.over && d.sides.some((s) => s.used)
        ? "The graves open. The buried return."
        : "Round " +
            d.history.length +
            " revealed · " +
            m[0].map((v, l) => v + "–" + m[1][l]).join("   /   ");
    if (d.over) return "The final reckoning";
    if (match.nightDay && !plan.plays.length && plan.ward == null)
      return "Turn this loss into a win. Play cards or Ward for 1 energy.";
    if (match.lockedTurn && !plan.plays.length && plan.ward == null)
      return "Beat the original · " + scoreLabel(match.lockedTurn.benchmark);
    if (canWard && plan.ward !== undefined)
      return (
        "Ward · " +
        places[d.sites[plan.ward]][0] +
        " · Correct prediction adds 5 power"
      );
    if (canWard && left > 0 && foe.omen != null)
      return (
        "Omen · " +
        ["Left", "Centre", "Right"][foe.omen] +
        " · Ward for +5 or call the bluff."
      );
    if (canWard && left > 0)
      return "Predict their return for +5. Tap Ward to spend 1 energy.";
    if (left === 0) return "Ready to reveal. Undo to change your plan.";
    if (!staged.hand.some((i) => cards[i].cost <= left))
      return "No affordable card. Lock in to continue.";
    if (mode === "Puzzles") return puzzles[match.n ?? 0][1];
    if (d.boss !== undefined && r === 1)
      return (
        cards[d.boss].name +
        " has +3 in Crypt " +
        (((d.boss - 145) % 3) + 1) +
        "."
      );
    if (guided && !plan.plays.length)
      return [
        "",
        "Tap a bright 1, then choose a Crypt.",
        "Tap your deployed card. Bury it elsewhere for round six.",
        "Tap a Crypt name to see its bonus.",
        "Fill two Crypts. Save one space for a return.",
        "This is your last chance to bury an ally.",
        "Win two Crypts. Your buried ally returns now.",
      ][r];
    if (r === 1)
      return "Win two Crypts. Tap a glowing card, then its destination.";
    if (r === 3 && !profile.tutorial)
      return "Blue is your power. Tap a Crypt name for its scoring rule.";
    if (r === 4 && !profile.tutorial)
      return "Each side fits four cards per Crypt. A grave reserves one space.";
    if (r === 2 && !staged.used)
      return "Tap a deployed card to try Burial. It returns on round 6.";
    if (r === 5 && !staged.used)
      return "Last chance for Burial. Tap a card on your board.";
    if (r === 6) return "Final round. Buried cards return after the reveal.";
    return "Tap a Crypt name to see how its power adds up.";
  }
  const scoreline = wins[0] + " – " + wins[1];
  const cardButton = (id: number) => {
    const enabled = cards[id].cost <= left && !lock;
    return (
      <button
        key={id}
        data-hand={id}
        aria-label={
          cards[id].name +
          ", cost " +
          cards[id].cost +
          ", power " +
          cards[id].power
        }
        aria-pressed={picked === id}
        className={
          "rk-handcard " +
          (enabled ? "lit" : "dim") +
          (picked === id ? " picked" : "")
        }
        onClick={(e) => {
          if (drag.current?.moved) {
            drag.current = null;
            return;
          }
          select(id);
        }}
        onPointerDown={(e) => {
          drag.current = null;
          if (!enabled || grave !== null) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id, x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={(e) => {
          const g = drag.current;
          if (!g || id !== g.id) return;
          if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) {
            if (
              e.pointerType === "touch" &&
              Math.abs(e.clientX - g.x) > Math.abs(e.clientY - g.y) * 1.4
            ) {
              drag.current = null;
              return;
            }
            g.moved = true;
            pick(id);
            setDrag(id);
          }
          if (g.moved && ghost.current)
            ghost.current.style.transform =
              "translate(" +
              (e.clientX - 42) +
              "px," +
              (e.clientY - 90) +
              "px)";
        }}
        onPointerUp={(e) => {
          if (!drag.current?.moved) return;
          setDrag(null);
          const el = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest("[data-lane]");
          if (el) place(Number(el.getAttribute("data-lane")), id);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDrag(null);
        }}
      >
        <Face
          id={id}
          token={profile.portraits[id]}
          mastery={profile.mastery[id]}
          variant={profile.variants[id]}
        />
      </button>
    );
  };
  const score = (l: number, i: number) =>
    breakdown(board[i], board[1 - i], l, l < r ? d.sites[l] : -1);
  const finalLink = match.turnCode
    ? (location.protocol.startsWith("http")
        ? location.origin + location.pathname + "#last="
        : "") + match.turnCode
    : "";
  const finish = d.over || roomData?.forfeit;
  return (
    <div
      className={
        "rk-fight " + (motion ? "revealing " : "") + (finish ? "ended" : "")
      }
    >
      {curtain ? null : (
        <>
          <div className="rk-top">
            <button
              className="rk-icon"
              aria-label="Leave duel"
              onClick={() => show("leave")}
            >
              <Icon name="back" />
            </button>
            <button className="rk-rival" onClick={() => show("command")}>
              <img src={art(foe.leader * 36 + 3)} alt="" />
              <span>
                <small>
                  {local
                    ? "Player " + (2 - turn)
                    : online
                      ? "Rival"
                      : mode === "Practice"
                        ? schools.flat()[match.n!]
                        : mode}
                </small>
                <b>{leaders[foe.leader]}</b>
              </span>
              {foe.used && <Icon name="grave" size={16} />}
            </button>
            <div className="rk-round">
              <small>Round</small>
              <strong>
                {r} <em>/ 6</em>
              </strong>
            </div>
            <button
              className="rk-icon"
              aria-label="Match history"
              onClick={() => show("history")}
            >
              <Icon name="history" />
            </button>
            <button
              className="rk-icon"
              aria-label="Rules"
              onClick={() => show("rules")}
            >
              <Icon name="help" />
            </button>
          </div>
          {d.variant && (
            <div className="vow">
              <small>
                {foe.pledge === undefined
                  ? "Rival undecided"
                  : "Rival · " + (foe.pledge + 1)}
              </small>
              {staged.pledge !== undefined ? (
                "Your oath · " + (staged.pledge + 1)
              ) : r < 2 ? (
                "Oaths unlock in round 2"
              ) : r > 4 ? (
                "Oaths closed"
              ) : (
                <>
                  Swear{" "}
                  {lanes.map((l) => (
                    <button
                      key={l}
                      disabled={!!lock}
                      onClick={() => setPlan({ ...plan, pledge: l })}
                    >
                      {l + 1}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
          <div className="rk-board">
            {lanes.map((l) => {
              const realm = (Math.max(0, d.sites[0]) + l * 5) % 6,
                active = l < r,
                site = d.sites[l],
                title = active ? places[site][0] : "Awakens R" + (l + 1);
              const target =
                (picked !== null || grave !== null) &&
                room(staged, l) &&
                !(grave !== null && me.lanes[l].some((u) => u.id === grave));
              const before = match.frames?.[match.frames.length - 2]?.m;
              const flip =
                before &&
                (before[0][l] - before[1][l]) * (m[0][l] - m[1][l]) < 0;
              const lead = m[0][l] - m[1][l];
              const projected =
                target &&
                picked != null &&
                grave == null &&
                left >= cards[picked].cost
                  ? scores({
                      ...d,
                      sides: [
                        preview(me, r, {
                          ...plan,
                          plays: [...plan.plays, [picked, l]],
                        }),
                        board[1],
                      ],
                    })[0][l]
                  : null;
              const panel = (i: number) => {
                const side = board[i],
                  a = side.lanes[l],
                  nums = score(l, i);
                return (
                  <div
                    className={"rk-half side" + i}
                    data-count={a.length + Number(side.grave?.to === l)}
                  >
                    {a.map((u, k) => {
                      const c = cards[u.id],
                        pending = u.t === r && !d.over && i === 0,
                        newly =
                          motion &&
                          (u.t === (d.over ? 6 : r - 1) || u.returned);
                      return (
                        <button
                          key={u.id}
                          data-flare={
                            !i &&
                            (profile.mastery[u.id] >= 30 ||
                              wallet?.wear[u.id] >= 4)
                          }
                          aria-label={(i ? "Rival " : "Your ") + c.name}
                          className={
                            "rk-unit " +
                            (pending ? "pending " : "") +
                            (newly ? "enter " : "") +
                            (u.returned ? "risen " : "") +
                            (c.rarity >= 3 ? "rare" : "")
                          }
                          style={
                            {
                              "--hue":
                                (!i && tones[wallet?.wear[u.id]]) ||
                                colours[c.f],
                            } as React.CSSProperties
                          }
                          onClick={(e) => {
                            if (picked !== null || grave !== null) return;
                            e.stopPropagation();
                            show((i ? "foe" : "card") + u.id);
                          }}
                        >
                          {!i &&
                          skinOf(wallet, c.id) >= 0 &&
                          !profile.portraits[c.id] &&
                          !profile.variants[c.id] ? (
                            <KeeperArt
                              i={skinOf(wallet, c.id)}
                              asc={awakenedArt(wallet, skinOf(wallet, c.id))}
                            />
                          ) : (
                            <img
                              src={
                                i
                                  ? art(c.art)
                                  : wallet?.illuminated?.includes(c.id)
                                    ? oracleArt(c.id)
                                    : portrait(
                                        c.id,
                                        profile.portraits[c.id],
                                        profile.variants[c.id],
                                      )
                              }
                              onError={(e) => {
                                if (
                                  !e.currentTarget.src.endsWith("card-back.jpg")
                                )
                                  e.currentTarget.src = asset("card-back.jpg");
                              }}
                              alt=""
                            />
                          )}
                          {newly &&
                            !profile.fast &&
                            !i &&
                            skinOf(wallet, c.id) >= 0 && (
                              <span
                                className="kc-burst"
                                aria-hidden="true"
                                style={
                                  {
                                    "--ink": legends[skinOf(wallet, c.id)][3],
                                  } as React.CSSProperties
                                }
                              >
                                <svg viewBox="0 0 100 100">
                                  <path
                                    pathLength="1"
                                    d={sigils[skinOf(wallet, c.id)]}
                                  />
                                </svg>
                                {Array.from(
                                  { length: 10 + skinOf(wallet, c.id) },
                                  (_, n) => (
                                    <i
                                      key={n}
                                      style={{
                                        transform:
                                          "rotate(" +
                                          (n * 360) /
                                            (10 + skinOf(wallet, c.id)) +
                                          "deg)",
                                      }}
                                    />
                                  ),
                                )}
                              </span>
                            )}
                          <b>{nums.units[k]}</b>
                          {u.muted && <i>×</i>}
                          {u.returned && <Icon name="grave" size={15} />}
                        </button>
                      );
                    })}
                    {side.grave?.to === l && (
                      <span className="rk-grave">
                        <Icon name="grave" />
                        R6
                      </span>
                    )}
                    {Array.from(
                      { length: 4 - a.length - Number(side.grave?.to === l) },
                      (_, k) => (
                        <span key={"s" + k} className="rk-slot" />
                      ),
                    )}
                  </div>
                );
              };
              return (
                <div
                  key={l}
                  data-lane={l}
                  data-realm={realm}
                  data-sealed={!active}
                  data-still={profile.fast}
                  className={
                    "rk-lane " +
                    (target ? "target " : "") +
                    (m[0][l] > m[1][l]
                      ? "ahead"
                      : m[0][l] < m[1][l]
                        ? "behind"
                        : "")
                  }
                  onClick={() => place(l)}
                  style={
                    {
                      "--scene":
                        "url(" + asset("realm" + realm + ".webp") + ")",
                    } as React.CSSProperties
                  }
                >
                  <Atmosphere
                    site={active ? site : -1}
                    index={l}
                    fast={profile.fast}
                    lead={Math.sign(m[0][l] - m[1][l])}
                  />
                  {motion && flip && !profile.fast && (
                    <div className="fracture" key={"flip" + d.history.length}>
                      {Array.from({ length: 14 }, (_, n) => (
                        <i
                          key={n}
                          style={
                            {
                              "--angle": n * 25.7 + "deg",
                              "--scale": 0.75 + (n % 4) * 0.21,
                            } as React.CSSProperties
                          }
                        />
                      ))}
                    </div>
                  )}
                  {panel(1)}
                  {!finalBoard && foe.omen === l && (
                    <span className="omen-pin">◇ Omen</span>
                  )}
                  {plan.ward === l && (
                    <span className="omen-pin own">Ward</span>
                  )}
                  <button
                    className="rk-site"
                    aria-label={
                      title +
                      " · You " +
                      m[0][l] +
                      ", rival " +
                      m[1][l] +
                      (lead === 0
                        ? ", tied"
                        : lead > 0
                          ? ", ahead"
                          : ", behind")
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      show("lane" + l);
                    }}
                  >
                    <b key={"them" + m[1][l]} className="enemy">
                      {m[1][l]}
                    </b>
                    <span>{title}</span>
                    {lead !== 0 && (
                      <em className="control-mark" aria-hidden>
                        ◆
                      </em>
                    )}
                    {motion &&
                      before &&
                      !profile.fast &&
                      [0, 1].map((i) => {
                        const change = m[i][l] - before[i][l];
                        return change !== 0 ? (
                          <em
                            className={"swing s" + i}
                            key={d.history.length + "s" + i}
                          >
                            {change > 0 ? "+" : ""}
                            {change}
                          </em>
                        ) : null;
                      })}
                    {active && motion && !profile.fast && (
                      <i key={d.history.length} className="clash-ray" />
                    )}
                    <b key={"me" + m[0][l]}>{m[0][l]}</b>
                  </button>
                  {panel(0)}
                  {target && (
                    <button
                      className="rk-drop"
                      aria-label={
                        "Place in " +
                        title +
                        (projected != null
                          ? ", " + projected + " before reveal"
                          : "")
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        place(l);
                      }}
                    >
                      <span>
                        {grave !== null ? "Bury" : "Place"}
                        {projected != null && (
                          <small className="placement">
                            {m[0][l]} → {projected}
                            <br />
                            before reveal
                          </small>
                        )}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {motion &&
            !profile.fast &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches && (
              <Reveal d={d} sound={profile.sound} />
            )}
          <div className="rk-controls">
            <button className="rk-player" onClick={() => show("command")}>
              <img src={art(me.leader * 36 + 3)} alt="" />
              <span>
                {local ? "P" + (turn + 1) : "You"} · {scoreline}
              </span>
            </button>
            <div className="rk-energy">
              <Icon name="gem" size={20} />
              {left}
              <small>/{r}</small>
            </div>
            {canWard ? (
              <button
                className="ward-btn"
                aria-label="Ward"
                disabled={!!lock}
                onClick={() => show("ward")}
              >
                {plan.ward != null ? "◆ " + (plan.ward + 1) : "Ward"}
              </button>
            ) : (
              <button
                className={"rk-icon " + (staged.used ? "spent" : "")}
                aria-label="Burial"
                onClick={() => show("burial")}
              >
                <Icon name="grave" />
              </button>
            )}
            <button
              className="rk-icon"
              aria-label="Undo"
              disabled={!!lock}
              onClick={undo}
            >
              <Icon name="undo" />
            </button>
            <button className="rk-gold" disabled={!!lock} onClick={end}>
              {roomData?.locked ? "Waiting" : r === 6 ? "Finish" : "Lock in"}
              {online && " " + (roomData?.seconds ?? "")}
            </button>
          </div>
          <div className="rk-hint" role="status">
            {plan.bury && !lock ? (
              <button
                className="omen-switch"
                onClick={() => setPlan({ ...plan, bluff: !plan.bluff })}
                aria-pressed={!!plan.bluff}
              >
                Show {["left", "centre", "right"][staged.omen!]} ·{" "}
                {plan.bluff
                  ? "Bluff active · Tap for true +2"
                  : "True +2 · Tap to bluff"}
              </button>
            ) : (
              tell()
            )}
          </div>
          <div className="rk-hand">
            {mode === "Puzzles" && match.n === 3 ? (
              <div className="kc-coach">
                <KeeperArt i={0} />
                <span>
                  {plan.ward === 2
                    ? "Perfect. Tap Finish to bring Echo back with five extra power."
                    : "The omen says left, but that lane is full. Call the bluff. Tap Ward and choose right."}
                </span>
              </div>
            ) : (
              staged.hand.map(cardButton)
            )}
          </div>
          <div className="rk-ghost" ref={ghost}>
            {dragId !== null && <Face id={dragId} />}
          </div>
        </>
      )}
      {curtain && (
        <div className="rk-cover">
          <Icon name="grave" size={56} />
          <h2>Pass to Player {turn + 1}</h2>
          <p>Your choices stay hidden until both players lock in.</p>
          <button className="rk-gold" onClick={() => cover(false)}>
            I’m ready
          </button>
        </div>
      )}
      {dialog && (
        <Modal
          title={
            loc >= 0
              ? loc < r
                ? places[d.sites[loc]][0]
                : "Sealed Crypt"
              : info >= 0 || dialog.startsWith("foe")
                ? "Card detail"
                : (
                    {
                      rules: "How to play",
                      leave: "Leave duel?",
                      command: "Commanders",
                      history: "The battle so far",
                      pass: "Pass this round?",
                      share: "Share your duel",
                      burial: "Burial",
                      ward: "Predict the return",
                      study: "Replay analysis",
                    } as any
                  )[dialog]
          }
          close={() => show("")}
        >
          {dialog === "share" && (
            <>
              {match.turnCode ? (
                <section className="last-offer">
                  <h3>Can they beat your last turn?</h3>
                  <p>
                    Share the deck and moves from this solo duel. They get the
                    same hand and hidden rival move. Best result wins, then
                    power margin.
                  </p>
                  <button
                    className="rk-gold"
                    onClick={async () => {
                      await copyText(finalLink);
                      track("lastCopy");
                      copy(true);
                    }}
                  >
                    {copied
                      ? "Final turn copied"
                      : finalLink.startsWith("http")
                        ? "Copy final-turn link"
                        : "Copy final-turn code"}
                  </button>
                  {!finalLink.startsWith("http") && (
                    <small>Paste in Versus → Play final turn.</small>
                  )}
                </section>
              ) : (
                <p>
                  Export the revealed board and challenge a friend with your
                  equipped deck.
                </p>
              )}
              <ExportArt
                last={finalLink}
                frames={match.frames?.length ? match.frames : [frame(d)]}
                deck={deck}
              />
            </>
          )}
          {dialog === "study" && match.turnCode && (
            <Review
              code={match.lockedTurn?.code ?? match.turnCode}
              replay={() => rewind(match.lockedTurn?.code ?? match.turnCode!)}
            />
          )}
          {dialog === "rules" && (
            <>
              <button className="rk-line" onClick={toggleSound}>
                Sound & haptics · {profile.sound ? "On" : "Off"}
              </button>
              <Rules />
            </>
          )}
          {dialog === "command" &&
            board.map((s, i) => (
              <section key={i}>
                <h3>
                  {i ? "Rival" : "You"} · {leaders[s.leader]}
                </h3>
                <p>{passives[s.leader]}</p>
                <small>
                  Treasury · {s.treasury || 0}　 Sacrifices · {s.deaths || 0}
                </small>
                {s.souls?.length ? (
                  <p>
                    Waiting to return ·{" "}
                    {s.souls.map((u) => cards[u.id].name).join(", ")}
                  </p>
                ) : null}
              </section>
            ))}
          {dialog === "history" &&
            (d.history.length ? (
              d.history.map((h, i) => <p key={i}>{h}</p>)
            ) : (
              <p>Revealed plays appear here after both sides lock in.</p>
            ))}
          {dialog === "pass" && (
            <>
              <p>
                You still have an affordable card. Unspent energy adds to your
                treasury.
              </p>
              <button className="rk-gold" onClick={end}>
                Pass anyway
              </button>
            </>
          )}
          {dialog === "leave" && (
            <>
              <p>
                {online
                  ? "Leaving concedes the duel."
                  : match.run
                    ? "Leaving costs a life. No rewards will be granted."
                    : "This game will end without rewards."}
              </p>
              <button className="rk-gold" onClick={leave}>
                Leave duel
              </button>
            </>
          )}
          {dialog === "ward" && (
            <>
              {foe.omen != null && (
                <div className="omen-read">
                  <b>
                    {cards[foe.buriedId!].name} · {cards[foe.buriedId!].power}{" "}
                    base power
                  </b>
                  <p>
                    The omen points {["left", "centre", "right"][foe.omen]}. A
                    true omen adds 2 there. A bluff points the wrong way and
                    forfeits the bonus.
                  </p>
                </div>
              )}
              <p>
                Spend 1 energy to mark a Crypt. If your rival’s buried card
                returns there, you gain 5 power there. A miss spends the energy.
              </p>
              {lanes.map((l) => (
                <button
                  key={l}
                  className={plan.ward === l ? "rk-gold" : "rk-line"}
                  disabled={
                    !!lock ||
                    foe.origin === l ||
                    foe.lanes[l].length === 4 ||
                    (!left && plan.ward == null)
                  }
                  onClick={() => {
                    setPlan({ ...plan, ward: l });
                    pick(null);
                    say("");
                    show("");
                    chime(profile.sound, "rise");
                  }}
                >
                  {["Left", "Centre", "Right"][l]} · {places[d.sites[l]][0]}
                  {foe.origin !== l && foe.lanes[l].length < 4 && (
                    <small className="ward-stakes">
                      {foe.omen == null
                        ? "Possible"
                        : foe.omen === l
                          ? "Trust omen"
                          : "Call bluff"}{" "}
                      · You {m[0][l]} → {m[0][l] + 5} on hit · Rival {m[1][l]}{" "}
                      before return
                    </small>
                  )}
                  {foe.origin === l
                    ? " · Left from here"
                    : foe.lanes[l].length === 4
                      ? " · Full"
                      : ""}
                </button>
              ))}
              {plan.ward !== undefined ? (
                <button
                  className="rk-link"
                  onClick={() => {
                    setPlan({ ...plan, ward: undefined });
                    show("");
                  }}
                >
                  Remove Ward
                </button>
              ) : (
                !left && <p>Undo a play to free up energy.</p>
              )}
            </>
          )}
          {dialog === "burial" && (
            <>
              <p>
                {staged.used
                  ? "Your Burial is spent."
                  : "Between rounds 2 and 5, move a deployed card into a hidden grave in another Crypt. It will return after the final reveal. You can do this once."}
              </p>
              {staged.grave && (
                <h3>
                  {cards[staged.grave.unit.id].name} · Crypt{" "}
                  {staged.grave.to + 1}
                </h3>
              )}
              {!staged.used &&
                r >= 2 &&
                r < 6 &&
                !lock &&
                me.lanes.flat().map((u) => (
                  <button
                    key={u.id}
                    className="rk-line"
                    onClick={() => {
                      bury(u.id);
                      pick(null);
                      show("");
                    }}
                  >
                    Bury {cards[u.id].name}
                  </button>
                ))}
            </>
          )}
          {loc >= 0 && (
            <>
              <p>
                {loc < r
                  ? places[d.sites[loc]][1]
                  : "Reveals on round " +
                    (loc + 1) +
                    ". You can play here before it opens."}
              </p>
              {board.map((s, i) => {
                const n = score(loc, i);
                return (
                  <section key={i}>
                    <h3>
                      {i ? "Rival" : "You"} · {n.total} power
                    </h3>
                    {s.lanes[loc].map((u, k) => (
                      <p key={u.id}>
                        {cards[u.id].name} · {n.units[k]}{" "}
                        {u.muted ? "(silenced)" : ""}
                      </p>
                    ))}
                    <small>
                      Commander {n.leader} · Location {n.area} · Support{" "}
                      {n.support} · Spirits {n.echoes}
                    </small>
                  </section>
                );
              })}
            </>
          )}
          {(info >= 0 || dialog.startsWith("foe")) &&
            (() => {
              const id = info >= 0 ? info : Number(dialog.slice(3));
              return (
                <>
                  <Face
                    large
                    id={id}
                    token={info >= 0 ? profile.portraits[id] : undefined}
                    variant={info >= 0 && profile.variants[id]}
                    mastery={info >= 0 ? profile.mastery[id] : 0}
                  />
                  <p>{textOf(id)}</p>
                  {canBury && (
                    <button
                      className="rk-gold"
                      onClick={() => {
                        show("");
                        pick(null);
                        bury(info);
                      }}
                    >
                      Bury this card
                    </button>
                  )}
                </>
              );
            })()}
        </Modal>
      )}
      {finish && !motion && !dialog && (
        <div
          className="rk-cover result"
          style={{
            backgroundImage:
              "linear-gradient(#070914aa,#070914f5),url(" +
              asset(result > 0 ? "wc-victory.jpg" : "wc-defeat.jpg") +
              ")",
          }}
        >
          <small>
            {mode} {roomData?.rival && "· " + roomData.rival} ·{" "}
            {roomData?.forfeit ? "Conceded" : "Final verdict"}
          </small>
          <h2>
            {local
              ? result === 0
                ? "Draw"
                : "Player " + (result > 0 ? 1 : 2) + " wins"
              : result > 0
                ? "Victory"
                : result < 0
                  ? "Defeat"
                  : "Stalemate"}
          </h2>
          <h3>
            {scoreline} Crypts · {sum(m[0])} – {sum(m[1])} power
          </h3>
          {d.over && !roomData?.forfeit && wins[0] === wins[1] && (
            <small>
              {result
                ? "Tied on Crypts · Total power decided the duel"
                : "Level on Crypts and total power"}
            </small>
          )}
          {d.over &&
            !roomData?.forfeit &&
            wins[0] !== wins[1] &&
            result * (sum(m[0]) - sum(m[1])) < 0 && (
              <small>Winning more Crypts beats higher total power</small>
            )}
          {d.over &&
            d.sides.map(
              (s, i) =>
                s.ward !== undefined && (
                  <small key={i}>
                    {local ? "P" + (i + 1) : i ? "Rival" : "Your"} Ward ·{" "}
                    {["Left", "Centre", "Right"][s.ward]} ·{" "}
                    {s.caught ? "Hit +5" : "Miss"}
                  </small>
                ),
            )}
          {d.over &&
            d.sides.map(
              (s, i) =>
                s.omen != null &&
                s.buriedId != null && (
                  <small key={"omen" + i}>
                    {local ? "P" + (i + 1) : i ? "Rival" : "Your"}{" "}
                    {cards[s.buriedId].name} ·{" "}
                    {s.lanes[s.omen].some((x) => x.burialFrom != null)
                      ? "True omen +2"
                      : "Bluff"}
                  </small>
                ),
            )}
          {mode === "Puzzles" && match.n === 3 && (
            <p>
              {me.caught
                ? "You read the grave. Echo won the right Crypt."
                : "Echo needed your help. Try a Ward on the right."}
            </p>
          )}
          {match.nightDay && match.report && (
            <div className="turn-feedback">
              <b>
                {match.nightDay} · Attempt {match.report.tries}
              </b>
              <small>
                {match.report.firstWin
                  ? "Solved in " +
                    match.report.firstWin +
                    (match.report.firstWin === 1 ? " try" : " tries") +
                    (match.report.assisted ? " with analysis" : "")
                  : "The rival will play the same move. Try another line."}
              </small>
            </div>
          )}
          {!match.nightDay && match.lockedTurn && (
            <div className="turn-feedback">
              <b>{compareTurn(m, match.lockedTurn.benchmark)}</b>
              <small>Original · {scoreLabel(match.lockedTurn.benchmark)}</small>
            </div>
          )}
          {match.lesson && <div className="turn-feedback">{match.lesson}</div>}
          <Aftermath match={match} />
          {lanes.map((l) => (
            <button
              className="rk-recap"
              onClick={() => show("lane" + l)}
              key={l}
            >
              <b>{m[0][l]}</b>
              {places[d.sites[l]]?.[0] || "Sealed"}
              <b>{m[1][l]}</b>
            </button>
          ))}
          <small>Tap a Crypt to see the score breakdown.</small>
          <p>
            {!local &&
              !roomData?.forfeit &&
              match.gain !== 0 &&
              "+" + (match.gain ?? (result > 0 ? 60 : 30)) + " match XP"}
            {roomData?.delta != null
              ? " · Rating " +
                roomData.rating +
                " (" +
                (roomData.delta >= 0 ? "+" : "") +
                roomData.delta +
                ")"
              : ""}
          </p>
          {!local && !roomData?.forfeit && (
            <div className="goldReceipt">{receipt}</div>
          )}
          {online && !roomData?.ranked && d.over && (
            <>
              {roomData?.run && (
                <small>
                  Series · {roomData.run[0]} W · {roomData.run[1]} D ·{" "}
                  {roomData.run[2]} L
                </small>
              )}
              {roomData?.seconds > 0 && (
                <button
                  className="rk-gold"
                  disabled={roomData.requested}
                  onClick={again}
                >
                  {roomData.requested
                    ? "Waiting for rematch"
                    : roomData.invited
                      ? "Accept rematch"
                      : "Request rematch"}{" "}
                  · {roomData.seconds}s
                </button>
              )}
              {error && <small>{error}</small>}
            </>
          )}
          {match.nightDay && match.report && (
            <NightShare day={match.nightDay} record={match.report} />
          )}
          <div className="sb-final">
            {!match.nightDay && (
              <button onClick={() => show("share")}>Share highlight</button>
            )}
            {!match.nightDay && !local && mode !== "Practice" && (
              <button onClick={vault}>My vault</button>
            )}
          </div>
          {match.turnCode && !match.lockedTurn && (
            <button className="rk-line" onClick={() => rewind(match.turnCode!)}>
              Replay round six · Practice
            </button>
          )}
          {nextNight && (
            <button className="rk-gold" onClick={() => playNight(nextNight)}>
              Next unsolved ·{" "}
              {new Date(nextNight).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                timeZone: "UTC",
              })}
            </button>
          )}
          <button
            className={nextNight ? "rk-line" : "rk-gold"}
            onClick={online ? leave : () => replay()}
          >
            {match.lockedTurn
              ? "Retry final turn"
              : mode === "Creator Cup"
                ? "Back to cups"
                : online
                  ? "Back to lobby"
                  : match.run
                    ? profile.run
                      ? "Continue run"
                      : "Choose a mode"
                    : mode === "Practice"
                      ? "Rematch · New deal"
                      : "Play again"}
          </button>
          {mode === "Practice" && (
            <button className="rk-line" onClick={() => replay(true)}>
              Retry the same deal
            </button>
          )}
          {match.turnCode && (
            <button
              className="rk-line"
              onClick={() => {
                studyNight();
                show("study");
              }}
            >
              Analyse the final turn
            </button>
          )}
          <button className="rk-line" onClick={() => show("history")}>
            Review the duel
          </button>
          {mode === "Daily Trial" && (
            <button
              className="rk-line"
              onClick={async () => {
                const t =
                  "The Crypt · " +
                  today() +
                  " · " +
                  scoreline +
                  " · " +
                  sum(m[0]) +
                  " power. Can you beat it?";
                try {
                  await navigator.clipboard.writeText(t);
                  copy(true);
                } catch {
                  window.prompt("Copy score", t);
                }
              }}
            >
              {copied ? "Score copied" : "Share score"}
            </button>
          )}
          {!online && (
            <button className="rk-link" onClick={leave}>
              {mode === "Practice" ? "Back to decks" : "Return home"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Aftermath({ match }: { match: Match }) {
  const { d, frames = [] } = match;
  if (!d.over) return null;
  const { round, swing } = highlights(frames);
  const best = lanes
    .flatMap((l) =>
      breakdown(d.sides[0], d.sides[1], l, d.sites[l]).units.map((n, i) => ({
        n,
        id: d.sides[0].lanes[l][i].id,
      })),
    )
    .sort((a, b) => b.n - a.n)[0];
  return best ? (
    <div className="laurel">
      <img alt="" src={art(cards[best.id].art)} />
      <span>
        <b>
          {cards[best.id].name} · {best.n} power
        </b>
        <small>
          Biggest swing · R{d.round - frames.length + round} ·{" "}
          {swing > 0 ? "+" : ""}
          {swing}
        </small>
      </span>
    </div>
  ) : null;
}

function Review({ code, replay }: { code: string; replay: () => void }) {
  const { best, choice, checked, benchmark } = React.useMemo(
    () => analyse(code),
    [code],
  );
  const names = ["Left", "Centre", "Right"];
  return (
    <>
      <p>Original · {scoreLabel(benchmark)}</p>
      <h3>{choice ? "A stronger finish" : "No improvement found"}</h3>
      {choice && (
        <section className="turn-feedback">
          {choice.plays.map(([id, l]) => (
            <div className="review-pick" key={id}>
              <img alt="" src={art(cards[id].art)} />
              <b>{cards[id].name}</b> → {names[l]}
            </div>
          ))}
          {!choice.plays.length && <p>Play no cards</p>}
          <p>
            {choice.ward == null ? "No Ward" : "Ward " + names[choice.ward]}
          </p>
          <b>{scoreLabel(best)}</b>
        </section>
      )}
      <p>
        Checked {checked} legal finishes against the same revealed move. A live
        opponent could play differently.
      </p>
      <button className="rk-gold" onClick={replay}>
        Try this position
      </button>
    </>
  );
}
