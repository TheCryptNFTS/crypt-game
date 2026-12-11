import { cards, deckFor, validDeck, random, shuffle, places } from "./catalog";
export type Unit = {
  id: number;
  t: number;
  extra?: number;
  muted?: boolean;
  returned?: boolean;
  moved?: boolean;
  fed?: boolean;
};
export type Side = {
  leader: number;
  hand: number[];
  deck: number[];
  lanes: Unit[][];
  grave?: { unit: Unit; to: number; from: number };
  used: boolean;
};
export type Plan = { plays: [number, number][]; bury?: [number, number] };
export type Duel = {
  round: number;
  seed: number;
  sites: number[];
  sides: Side[];
  history: string[];
  over: boolean;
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
      places.map((_, i) => i),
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
  return round - p.plays.reduce((v, [id]) => v + cards[id].cost, 0);
}
function clone(s: Side): Side {
  return {
    ...s,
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
  }
  for (const move of p.plays) {
    if (!Array.isArray(move) || move.length !== 2) throw Error("Invalid play");
    const [id, l] = move,
      i = s.hand.indexOf(id);
    if (i < 0 || !lanes.includes(l) || !room(s, l))
      throw Error("No space here");
    s.hand.splice(i, 1);
    s.lanes[l].push({ id, t: r });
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
    units = a.map((u) => power(u, a, b, s, l));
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
    area = bonus(site, a, b, s, l);
    for (let i = 0; i < 3; i++)
      if (l !== i)
        for (const u of s.lanes[i]) if (skill(u) === "signal") support++;
  }
  return {
    units,
    leader,
    area,
    support,
    total: Math.max(
      0,
      units.reduce((x, y) => x + y, 0) + leader + area + support,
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
  for (const [i, s] of sides.entries()) {
    if (log && plans[i].bury)
      lines.push(cards[plans[i].bury![0]].name + " was buried.");
    for (const [id, l] of plans[i].plays) {
      const a = s.lanes[l],
        u = a.find((v) => v.id === id);
      if (!u) continue;
      const skillId = skill(u);
      if (log)
        lines.push(
          cards[id].name +
            " → " +
            (l < r ? places[d.sites[l]][0] : "Crypt " + (l + 1)),
        );
      if (skillId === "eclipse") {
        const m = scores(d);
        if (m[i][l] < m[1 - i][l]) u.extra = cards[id].power;
      }
      if (skillId === "sacrifice" || skillId === "drift") {
        const others = a
          .filter((v) => v !== u && v.t < r)
          .sort((x, y) => base(x) - base(y));
        const target = others[0],
          next = (l + 1) % 3;
        if (!target || (skillId === "drift" && !room(s, next))) continue;
        a.splice(a.indexOf(target), 1);
        if (skillId === "sacrifice") {
          u.extra = base(target) + 3;
          u.fed = true;
          if (log)
            lines.push(
              cards[id].name + " consumed " + cards[target.id].name + ".",
            );
        } else {
          target.extra = (target.extra || 0) + 2;
          target.moved = true;
          s.lanes[next].push(target);
          if (log) lines.push(cards[target.id].name + " moved and gained 2.");
        }
      }
    }
    if (r === 6 && s.grave) {
      const { unit, to } = s.grave;
      s.lanes[to].push({ ...unit, returned: true });
      delete s.grave;
      if (log)
        lines.push(
          cards[unit.id].name + " returned to " + places[d.sites[to]][0] + ".",
        );
    }
    if (r < 6 && s.deck.length) s.hand.push(s.deck.shift()!);
  }
  return {
    ...d,
    sides,
    round: Math.min(6, r + 1),
    over: r === 6,
    history: log
      ? [
          "Round " + r + " · " + (lines.join("  ·  ") || "Both passed"),
          ...d.history,
        ]
      : [],
  };
}
