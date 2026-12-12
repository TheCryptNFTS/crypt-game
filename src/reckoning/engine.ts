import { cards, deckFor, validDeck, random, shuffle, places } from "./catalog";
export type Unit = {
  id: number;
  t: number;
  extra?: number;
  muted?: boolean;
  returned?: boolean;
  burialFrom?: number;
  moved?: boolean;
  fed?: boolean;
  loss?: number;
  ascended?: boolean;
};
export type Side = {
  leader: number;
  hand: number[];
  deck: number[];
  lanes: Unit[][];
  grave?: { unit: Unit; to: number; from: number };
  used: boolean;
  origin?: number;
  omen?: number;
  buriedId?: number;
  ward?: number;
  caught?: boolean;
  blessed?: number;
  souls?: Unit[];
  deaths?: number;
  treasury?: number;
  echoes?: number[];
  pledge?: number;
  influence?: number[];
};
export type Plan = {
  pledge?: number;
  plays: [number, number][];
  bury?: [number, number];
  bluff?: boolean;
  ward?: number;
};
export type Duel = {
  round: number;
  seed: number;
  sites: number[];
  sides: Side[];
  history: string[];
  over: boolean;
  boss?: number;
  variant?: boolean;
  flash?: number[];
};
export const empty = (): Plan => ({ plays: [] });
export const lanes = [0, 1, 2];
export function deal(ids: number[], leader: number, seed: number): Side {
  if (!validDeck(ids) || !ids.some((id) => cards[id].f === leader))
    throw Error("Invalid deck");
  let deck = shuffle(ids, random(seed));
  let hand = [1, 1, 2, 3].map(
    (cost) =>
      deck.splice(
        deck.findIndex((i) => cards[i].cost === cost),
        1,
      )[0],
  );
  return { leader, hand, deck, lanes: [[], [], []], used: false };
}
export function start(
  seed: number,
  a = deckFor(0),
  b = deckFor(1),
  al = cards[a[0]].f,
  bl = cards[b[0]].f,
): Duel {
  return {
    seed,
    round: 1,
    over: false,
    history: [],
    sites: shuffle(
      places.slice(0, 30).map((_, i) => i),
      random(seed ^ 45103),
    ).slice(0, 3),
    sides: [deal(a, al, seed ^ 0x45af7d), deal(b, bl, seed ^ 0x33b905)],
  };
}
export function daySeed(date: string) {
  let x = 71;
  for (const c of date) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return x >>> 0;
}
export function daily(date: string) {
  const n = daySeed(date);
  return start(n, deckFor(n % 5), deckFor(((n % 5) + 1 + ((n >>> 8) % 4)) % 5));
}
export function energy(round: number, p: Plan) {
  return (
    round -
    Number(p.ward !== undefined) -
    p.plays.reduce((v, [id]) => v + cards[id].cost, 0)
  );
}
function clone(s: Side): Side {
  return {
    ...s,
    souls: s.souls?.slice(),
    echoes: s.echoes?.slice(),
    hand: s.hand.slice(),
    deck: s.deck.slice(),
    lanes: s.lanes.map((l) => l.map((u) => ({ ...u }))),
  };
}
export function room(s: Side, l: number) {
  return s.lanes[l].length + (s.grave?.to === l ? 1 : 0) < 4;
}
export function preview(orig: Side, r: number, p: Plan) {
  if (!p || !Array.isArray(p.plays) || p.plays.length > 6)
    throw Error("Invalid moves");
  const s = clone(orig);
  if (p.ward !== undefined) {
    if (r !== 6 || !lanes.includes(p.ward))
      throw Error("Ward one Crypt in round six");
    s.ward = p.ward;
  }
  if (p.pledge !== undefined) {
    if (!lanes.includes(p.pledge) || s.pledge !== undefined || r < 2 || r > 4)
      throw Error("Declare one Crypt in rounds 2–4");
    s.pledge = p.pledge;
  }
  for (const a of s.lanes) for (const u of a) if (u.loss) delete u.loss;
  if (
    p.bluff !== undefined &&
    (typeof p.bluff !== "boolean" || p.bury === undefined)
  )
    throw Error("A bluff requires a Burial");
  if (p.bury !== undefined) {
    if (!Array.isArray(p.bury) || p.bury.length !== 2)
      throw Error("Invalid burial");
    const [id, to] = p.bury,
      from = s.lanes.findIndex((l) => l.some((u) => u.id === id));
    if (
      s.used ||
      r < 2 ||
      r >= 6 ||
      from < 0 ||
      from === to ||
      !lanes.includes(to) ||
      !room(s, to)
    )
      throw Error("Choose another Crypt with a free space");
    const src = s.lanes[from];
    s.grave = {
      from,
      to,
      unit: src.splice(
        src.findIndex((c) => c.id === id),
        1,
      )[0],
    };
    s.used = true;
    s.origin = from;
    s.buriedId = id;
    s.omen = p.bluff ? 3 - from - to : to;
    haunt(s, s.grave.unit, from);
  }
  for (const move of p.plays) {
    if (!Array.isArray(move) || move.length !== 2) throw Error("Invalid play");
    const [id, l] = move,
      i = s.hand.indexOf(id);
    if (i < 0 || !lanes.includes(l) || !room(s, l))
      throw Error("No space here");
    s.hand.splice(i, 1);
    s.lanes[l].push({ id, t: r, ...(s.blessed === id ? { extra: 3 } : {}) });
  }
  if (energy(r, p) < 0) throw Error("Out of energy");
  return s;
}
export const base = (u: Unit) => cards[u.id].power + (u.extra || 0);
function total(a: Unit[]) {
  let v = 0;
  for (const u of a) v += base(u);
  return v;
}
const skill = (u: Unit) => (u.muted ? "" : cards[u.id].effect);
function power(u: Unit, a: Unit[], b: Unit[], s: Side, l: number) {
  const c = cards[u.id],
    val = base(u);
  switch (skill(u)) {
    case "link":
      return val + (s.lanes[(l + 1) % 3].length ? 2 : 0);
    case "harvest":
      return val + 2 * (s.deaths || 0);
    case "hoard":
      return val + Math.min(3, s.treasury || 0);
    case "vigil":
      return val + (s.lanes[0].length && s.lanes[2].length ? 3 : 0);
    case "wall":
      return val + (a.length >= 3 ? 2 : 0);
    case "forge":
      return val + (a.some((v) => cards[v.id].cost > c.cost) ? 2 : 0);
    case "raid":
      return val + (u.t <= 4 ? 2 : 0);
    case "echo":
      return val + (b.some((v) => cards[v.id].cost === c.cost) ? 2 : 0);
    case "crown":
      return val + (a.some((v) => cards[v.id].cost < c.cost) ? 2 : 0);
    case "lone":
      return val + (a.length === 1 ? 3 : 0);
    case "watch":
      return val + (b.length >= 2 ? 2 : 0);
    case "lead":
      return val + (u === a[0] ? 2 : 0);
    case "dusk":
      return val + (u.t >= 5 ? 2 : 0);
    case "gate":
      return val + (l !== 1 ? 2 : 0);
    case "sun":
      return val + (l === 1 ? 3 : 0);
    case "kin":
      return val + (a.some((v) => v !== u && cards[v.id].f === c.f) ? 2 : 0);
    case "haunt":
      return val + (s.used ? 2 : 0);
    case "wake":
      return val + (a.some((v) => v.returned) ? 3 : 0);
    case "rise":
      return val + (u.returned ? 4 : 0);
    case "tide":
      return val + (s.lanes.every((x) => x.length) ? 2 : 0);
    case "oath":
      return val + (a.length === b.length ? 3 : 0);
    case "swarm":
      return val + a.length - 1;
    case "hunt":
      return val + b.length;
    case "mirror":
      return val + (b.some((v) => base(v) > val) ? 3 : 0);
    case "tithe":
      return val + (b.length > a.length ? 3 : 0);
    case "quiet":
      return val + (!b.length ? 2 : 0);
    case "twin":
      return (
        val + (a.some((v) => v !== u && cards[v.id].cost === c.cost) ? 3 : 0)
      );
    case "late":
      return val + (u.t === 6 ? 3 : 0);
    case "ascend":
      return val + (u.returned ? 4 : -1);
    default:
      return val;
  }
}
function bonus(site: number, a: Unit[], b: Unit[], s: Side, l: number) {
  switch (site) {
    case 0:
      return a.some((u) => u.returned) ? 3 : 0;
    case 1:
      return new Set(a.map((u) => cards[u.id].cost)).size >= 3 ? 2 : 0;
    case 2:
      return a.length === 1 ? 4 : 0;
    case 3:
      return a.length > 1 ? a.length : 0;
    case 4:
      return a.some((u) => u.fed) ? 3 : 0;
    case 5:
      return -2 * a.filter((u) => u.t > 4).length;
    case 6:
      return a.length === b.length ? 2 : 0;
    case 7:
      return b.length;
    case 8:
      return s.lanes.every((x) => x.length) ? 2 : 0;
    case 9:
      return 2 * a.filter((u) => cards[u.id].cost === 1).length;
    case 10:
      return 2 * a.filter((u) => u.t <= 2).length;
    case 11:
      return 2 * a.filter((u) => cards[u.id].cost >= 5).length;
    case 12:
      return new Set(a.map((u) => cards[u.id].cost)).size === a.length ? 3 : 0;
    case 13:
      return a.length === 4 ? 4 : 0;
    case 14:
    case 15:
      return 2 * a.filter((u) => u.t % 2 === site % 2).length;
    case 16:
      return a.length > b.length ? 3 : 0;
    case 17:
      return a.length < b.length ? 3 : 0;
    case 18:
      return a.some((u) => u.t === 6) ? 3 : 0;
    case 19:
      return s.used ? 2 : 0;
    case 20:
      return new Set(a.map((u) => cards[u.id].f)).size > 1 ? 2 : 0;
    case 21:
      return a.length > 1 && a.every((u) => cards[u.id].f === cards[a[0].id].f)
        ? 2
        : 0;
    case 22:
      return s.lanes[(l + 1) % 3].length;
    case 23:
      return 2 * a.filter((u) => u.returned || u.moved).length;
    case 24:
      return -a.filter((u) => cards[u.id].cost >= 4).length;
    case 25:
      return total(a) >= 10 ? 3 : 0;
    case 26:
      return a.length === 2 ? 3 : 0;
    case 27:
      return a.some((u) => b.some((v) => cards[u.id].cost === cards[v.id].cost))
        ? 3
        : 0;
    case 28:
      return a.filter((u) => [2, 3].includes(cards[u.id].cost)).length;
    default:
      return 0;
  }
}
export function breakdown(s: Side, other: Side, l: number, site: number) {
  const a = s.lanes[l],
    b = other.lanes[l],
    units = a.map((u) =>
      Math.max(
        0,
        power(u, a, b, s, l) +
          (skill(u) === "hades"
            ? 3 * ((s.deaths || 0) + (other.deaths || 0))
            : 0) -
          (u.loss || 0) -
          b.filter((v) => skill(v) === "curse" && v.t < u.t).length,
      ),
    );
  let leader = 0,
    area = 0,
    support = 0;
  if (a.length) {
    switch (s.leader) {
      case 0:
        leader = a.length >= 3 ? 1 : 0;
        break;
      case 1:
        leader = a.some((u) => cards[u.id].cost !== cards[a[0].id].cost)
          ? 1
          : 0;
        break;
      case 2:
        leader = a.some((u) => u.t <= 2) ? 1 : 0;
        break;
      case 3:
        leader = b.length ? 1 : 0;
        break;
      case 4:
        leader = a.some((u) => cards[u.id].cost >= 4) ? 1 : 0;
        break;
      case 5:
        leader = a.some((u) => u.returned) ? 2 : 0;
    }
    area = site === 30 ? Math.max(0, ...a.map(base)) : bonus(site, a, b, s, l);
    if (area > 0 && b.some((u) => skill(u) === "ruin"))
      area = Math.max(0, area - 3);
    support += s.lanes[(l + 2) % 3].filter((u) => skill(u) === "link").length;
    for (let i = 0; i < 3; i++)
      if (l !== i)
        for (const u of s.lanes[i]) if (skill(u) === "signal") support++;
  }
  return {
    units,
    echoes: (s.echoes?.[l] || 0) + (s.influence?.[l] || 0),
    leader,
    area,
    support,
    total: Math.max(
      0,
      units.reduce((x, y) => x + y, 0) +
        leader +
        area +
        support +
        (s.echoes?.[l] || 0) +
        (s.influence?.[l] || 0),
    ),
  };
}
export function scores(d: Duel) {
  return d.sides.map((s, i) =>
    lanes.map(
      (l) =>
        breakdown(s, d.sides[1 - i], l, l < d.round ? d.sites[l] : -1).total,
    ),
  );
}
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export function outcome(m: number[][]) {
  const [a, b] = m,
    margin = sum(a.map((v, l) => Math.sign(v - b[l])));
  return Math.sign(margin || sum(a) - sum(b));
}
function haunt(s: Side, u: Unit, l: number) {
  if (skill(u) === "martyr") {
    s.echoes ??= [0, 0, 0];
    s.echoes[l] += 2;
  }
}
function add(u: Unit, n: number) {
  u.extra = (u.extra || 0) + n;
}
function strongest(a: Unit[]) {
  return a.reduce<Unit | undefined>(
    (best, x) => (!best || base(x) > base(best) ? x : best),
    undefined,
  );
}
function nextTurn(
  d: Duel,
  sides: Side[],
  plans: Plan[],
  lines: string[],
  log: boolean,
) {
  const r = d.round,
    sites = d.sites.slice(),
    events: number[] = [];
  const say = (msg: string) => {
    if (log) lines.push(msg);
  };
  const gain = (s: Side, l: number, u: Unit, n: number) => {
    add(u, n);
    if (log) say(cards[u.id].name + " +" + n);
  };
  // Trigger phases are shared by both seats. Capture simultaneous targets before displacement.
  const triggers = sides.map((s, i) =>
    plans[i].plays.map(([id, l]) => ({
      id,
      l,
      u: s.lanes[l].find((x) => x.id === id)!,
    })),
  );
  const rewind = sides.map((s, i) =>
    triggers[1 - i]
      .filter((t) => skill(t.u) === "vishnu")
      .map((t) =>
        triggers[i]
          .slice()
          .reverse()
          .find((x) => x.l === t.l && cards[x.id].cost <= 3),
      ),
  );
  for (const [i, s] of sides.entries())
    for (const t of rewind[i])
      if (t && s.lanes[t.l].includes(t.u)) {
        s.hand.push(t.id);
        s.lanes[t.l].splice(s.lanes[t.l].indexOf(t.u), 1);
        say(cards[t.id].name + " returned to hand.");
      }
  for (const [i, s] of sides.entries()) {
    if (plans[i].bury && log)
      say(
        cards[plans[i].bury![0]].name +
          " was buried. Omen · " +
          ["Left", "Centre", "Right"][sides[i].omen!],
      );
    if (plans[i].pledge !== undefined)
      say("Oath sworn at Crypt " + (plans[i].pledge! + 1));
    for (const { id, l, u } of triggers[i]) {
      if (!s.lanes[l].includes(u)) continue;
      if (log) {
        events.push(id);
        say(
          cards[id].name +
            " → " +
            (l < r ? places[d.sites[l]][0] : "Crypt " + (l + 1)),
        );
      }
      const a = s.lanes[l],
        next = (l + 1) % 3,
        b = s.lanes[next];
      let k = skill(u);
      if (k === "odin") {
        k =
          a
            .slice()
            .reverse()
            .map(skill)
            .find((z) =>
              [
                "temper",
                "gild",
                "migrate",
                "drift",
                "prophet",
                "sacrifice",
              ].includes(z),
            ) || "";
      }
      if (k === "anunnaki") sites[l] = 30;
      if (k === "gild") {
        if ((s.treasury || 0) >= 2) gain(s, l, u, 2);
        s.treasury = (s.treasury || 0) + 1;
      }
      if (k === "prophet" && plans[1 - i].plays.some((x) => x[1] === l))
        gain(s, l, u, 3);
      if (k === "eclipse") {
        const m = scores(d);
        if (m[i][l] < m[1 - i][l]) gain(s, l, u, cards[id].power);
      }
      if (k === "loki") {
        const x = a.findIndex((v) => v.t < r),
          y = b.findIndex((v) => v.t < r);
        if (x >= 0 && y >= 0) {
          [a[x], b[y]] = [b[y], a[x]];
          for (const w of [a[x], b[y]]) {
            w.moved = true;
            add(w, 2);
          }
          say("Loki exchanged two allies.");
        }
      }
      if (k === "migrate" && skill(u) === "odin" && room(s, next)) {
        a.splice(a.indexOf(u), 1);
        b.push(u);
        u.moved = true;
        add(u, 3);
      }
      if (k === "sacrifice" || k === "drift" || k === "temper") {
        const target = a
          .filter((v) => v !== u && v.t < r)
          .sort((x, y) => base(x) - base(y))[0];
        if (!target || (k === "drift" && !room(s, next))) continue;
        if (k === "temper") {
          gain(s, l, target, 2);
          continue;
        }
        a.splice(a.indexOf(target), 1);
        if (k === "sacrifice") {
          add(u, Math.max(0, base(target)) + 3);
          u.fed = true;
          s.deaths = (s.deaths || 0) + 1;
          (s.souls ??= []).push(target);
          haunt(s, target, l);
          if (log)
            say(cards[id].name + " consumed " + cards[target.id].name + ".");
        } else {
          add(target, 2);
          target.moved = true;
          b.push(target);
          if (log) say(cards[target.id].name + " moved and gained 2.");
        }
      }
    }
    s.treasury = (s.treasury || 0) + energy(r, plans[i]);
  }
  for (const [i, list] of triggers.entries())
    for (const { l, u } of list) {
      const foe = sides[1 - i],
        k = skill(u);
      if (!sides[i].lanes.flat().includes(u)) continue;
      if (k === "banish" && foe.souls?.pop()) gain(sides[i], l, u, 3);
      if (k === "zeus")
        for (const a of foe.lanes) {
          const t = strongest(a);
          if (t) add(t, -Math.min(2, Math.max(0, base(t))));
        }
      if (k === "bind" || k === "aphrodite") {
        const t = strongest(
          foe.lanes[l].filter((x) => k === "aphrodite" || x.t === r),
        );
        if (t) t.loss = (t.loss || 0) + (k === "bind" ? 2 : 4);
      }
    }
  for (const [i, s] of sides.entries()) {
    for (const { l, u } of triggers[i]) {
      const k = skill(u);
      if (s.lanes[l].includes(u) && (k === "raise" || k === "anubis")) {
        const to = k === "raise" ? l : (l + 1) % 3;
        if (room(s, to) && s.souls?.length) {
          const w = s.souls.pop()!;
          s.lanes[to].push({
            ...w,
            extra:
              (k === "raise" ? 2 : Math.max(1, Math.ceil(base(w) / 2))) -
              cards[w.id].power,
            returned: true,
            loss: 0,
          });
          if (log) say(cards[w.id].name + " rose from sacrifice.");
        }
      }
    }
    if (
      triggers[i].some((t) => skill(t.u) === "poseidon") &&
      (!s.grave || s.lanes[(s.grave.to + 2) % 3].length < 4)
    ) {
      s.lanes.unshift(s.lanes.pop()!);
      for (const w of s.lanes.flat()) w.moved = true;
    }
    if (r === 6) {
      const moving = s.lanes.map((a) =>
        a.filter((v) => skill(v) === "migrate"),
      );
      for (const [l, a] of moving.entries())
        for (const u of a)
          if (room(s, (l + 1) % 3)) {
            s.lanes[l].splice(s.lanes[l].indexOf(u), 1);
            s.lanes[(l + 1) % 3].push(u);
            add(u, 3);
            u.moved = true;
          }
      if (s.grave) {
        const { unit, to } = s.grave;
        s.lanes[to].push({ ...unit, returned: true, burialFrom: s.grave.from });
        if (s.omen != null) {
          if (s.omen === to) {
            s.echoes ??= [0, 0, 0];
            s.echoes[to] += 2;
          }
          say(
            cards[unit.id].name +
              (s.omen === to ? " · True omen +2" : " · Bluff"),
          );
        }
        delete s.grave;
        if (log)
          say(
            cards[unit.id].name + " returned to " + places[sites[to]][0] + ".",
          );
      }
    }
    for (const a of s.lanes)
      for (const u of a)
        if (
          !u.ascended &&
          skill(u) === "evolve" &&
          a.filter((v) => v.t > u.t).length >= 2
        ) {
          add(u, 4);
          u.ascended = true;
          if (log) say(cards[u.id].name + " ascended.");
        }
    if (r < 6 && s.deck.length) s.hand.push(s.deck.shift()!);
  }
  if (r === 6)
    for (const [i, s] of sides.entries()) {
      if (s.ward === undefined) continue;
      const rival = d.sides[1 - i];
      if (!rival.used || rival.origin === s.ward)
        throw Error("Choose a possible return");
      s.caught = rival.grave?.to === s.ward;
      if (s.caught) {
        s.echoes ??= [0, 0, 0];
        s.echoes[s.ward] += 5;
      }
      say(
        "Ward at " +
          places[sites[s.ward]][0] +
          (s.caught ? " caught the return · +5" : " missed"),
      );
    }
  const state = {
    ...d,
    sites,
    sides,
    flash: events,
    round: Math.min(r + 1, 6),
    over: r === 6,
  };
  if (triggers.some((list) => list.some((t) => skill(t.u) === "thor"))) {
    const before = scores(d),
      after = scores({ ...state, round: r });
    for (const [i, list] of triggers.entries())
      for (const { u } of list)
        if (skill(u) === "thor")
          add(
            u,
            3 *
              lanes.filter(
                (l) =>
                  before[i][l] < before[1 - i][l] &&
                  after[i][l] > after[1 - i][l],
              ).length,
          );
  }
  if (r === 6 && d.variant) {
    const m = scores(state);
    for (const [i, s] of sides.entries())
      if (s.pledge !== undefined) {
        const l = s.pledge,
          hit = m[i][l] > m[1 - i][l];
        s.influence = lanes.map((j) =>
          j === l || !s.lanes[j].length ? 0 : hit ? 2 : -1,
        );
        say("Oath at Crypt " + (l + 1) + (hit ? " fulfilled." : " broken."));
      }
  }
  return {
    ...state,
    history: log
      ? [
          "Round " + r + " · " + (lines.join("  ·  ") || "Both passed"),
          ...d.history,
        ]
      : [],
  };
}
export function resolve(d: Duel, plans: Plan[], log = true): Duel {
  if (d.over || plans.length !== 2) throw Error("Round closed");
  const r = d.round,
    sides = d.sides.map((s, i) => preview(s, r, plans[i]));
  const lines: string[] = [];
  // Both plans are locked before revealing. Simultaneous silences cancel each other.
  for (const l of lanes) {
    const news = sides.map((s) => s.lanes[l].filter((u) => u.t === r));
    const silencers = news.map((us) => us.some((u) => skill(u) === "mute"));
    for (let i = 0; i < 2; i++)
      if (silencers[i] && news[1 - i].length) {
        const target = news[1 - i][0];
        target.muted = true;
        if (log) lines.push(cards[target.id].name + " fell silent.");
      }
  }
  if (!d.variant && plans.some((p) => p.pledge !== undefined))
    throw Error("Oaths disabled");
  return nextTurn(d, sides, plans, lines, log);
}

// A solo-only deck preview. Ordinary, ranked and private deals are unchanged.
export function spotlightDeck(id: number) {
  if (!Number.isInteger(id) || id < 145 || id > 154)
    throw Error("Choose a God");
  return [id, ...deckFor(0).slice(0, 11)];
}
export function spotlight(seed: number, id: number) {
  const d = start(seed, spotlightDeck(id), deckFor(1 + (seed % 4)));
  const s = d.sides[0],
    i = s.deck.indexOf(id);
  if (i > 0) [s.deck[0], s.deck[i]] = [s.deck[i], s.deck[0]];
  return d;
}
