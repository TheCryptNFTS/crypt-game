import { cards, random } from "./catalog";
import {
  base,
  empty,
  lanes,
  room,
  scores,
  type Plan,
  type Duel,
} from "./engine";
export function planAI(d: Duel, side = 1, style = 1): Plan {
  const r = d.round,
    rng = random((d.seed ^ Math.imul(131 * r + side * 17, 0x9e3779b9)) >>> 0);
  const me = d.sides[side],
    hand = me.hand.slice(),
    p = empty();
  const m = scores(d),
    gaps = m[side].map((v, l) => v - m[1 - side][l]);
  const free = lanes.map(
    (l) => 4 - me.lanes[l].length - Number(me.grave?.to === l),
  );
  if (!me.used && r >= 2 && r <= 5 && (r === 5 || rng() < 0.18)) {
    const from = lanes
      .filter((l) => me.lanes[l].length)
      .sort((x, y) => Math.abs(gaps[y]) - Math.abs(gaps[x]))[0];
    const to = lanes
      .filter((l) => l !== from && room(me, l))
      .sort((x, y) => gaps[x] - gaps[y])[0];
    if (from !== undefined && to !== undefined) {
      const u = me.lanes[from]
        .slice()
        .sort(
          (a, b) =>
            Number(cards[b.id].effect === "rise") -
              Number(cards[a.id].effect === "rise") || base(b) - base(a),
        )[0];
      p.bury = [u.id, to];
      free[from]++;
      free[to]--;
      gaps[from] -= base(u);
    }
  }
  let energy = r;
  while (energy > 0) {
    let best = -Infinity,
      pick = -1,
      where = -1;
    for (const id of hand) {
      const c = cards[id];
      if (c.cost > energy) continue;
      for (const l of lanes) {
        if (!free[l]) continue;
        const n = 4 - free[l],
          g = gaps[l];
        const fit =
          (c.effect === "sun" && l === 1 ? 3 : 0) +
          (c.effect === "gate" && l !== 1 ? 2 : 0) +
          (c.effect === "lone" && !n ? 3 : 0) +
          (c.effect === "wall" && n >= 2 ? 2 : 0) +
          (c.effect === "rise" && r < 5 ? 1 : 0) +
          (c.effect === "lead" && !n ? 2 : 0);
        const value =
          c.power +
          fit +
          (c.effect === "hunt" ? d.sides[1 - side].lanes[l].length : 0);
        const v =
          style === 0
            ? c.cost + rng() * 5
            : value +
              (g <= 0 && g + value > 0 ? (style === 2 ? 5 : 2) : 0) -
              Math.abs(g + value - 2) * 0.37 +
              rng() * (style === 2 ? 1.3 : 4);
        if (v > best) {
          best = v;
          pick = id;
          where = l;
        }
      }
    }
    if (pick < 0) break;
    p.plays.push([pick, where]);
    energy -= cards[pick].cost;
    free[where]--;
    gaps[where] += cards[pick].power;
    hand.splice(hand.indexOf(pick), 1);
  }
  return p;
}

// Roll out candidate plans against independently sampled rival hands. The bot
// receives the public board and its own hand, never a rival plan or draw pile.
import { outcome, resolve, preview } from "./engine";
import { shuffle } from "./catalog";
export const personalities = [
  "Butcher",
  "Architect",
  "Oracle",
  "Collector",
  "Deceiver",
  "Immortal",
  "Sovereign",
];
export function think(d: Duel, side = 1, level = 1, persona = 6): Plan {
  const me = d.sides[side],
    foe = d.sides[1 - side],
    round = d.round;
  const seed = (d.seed ^ Math.imul(round + 43 * side, 572311)) >>> 0,
    rng = random(seed);
  const publicSide = { ...foe, hand: [], deck: [], grave: undefined };
  const state: Duel = {
    ...d,
    sites: d.sites.map((v, l) => (l < round ? v : 29)),
    sides: [{ ...me, deck: [] }, publicSide],
  };
  const option = planAI(state, 0, Math.min(2, level));
  const pledge = d.variant && me.pledge === undefined && round === 3;
  function swear(p: Plan) {
    if (pledge) {
      const places = scores({
        ...state,
        sides: [preview(me, round, p), publicSide],
      });
      p.pledge = lanes
        .slice()
        .sort(
          (a, b) => places[0][b] - places[1][b] - places[0][a] + places[1][a],
        )[0];
    }
    return p;
  }
  if (level === 0) return swear(option);
  const allowed = new Set([
    foe.leader,
    ...foe.lanes.flat().map((u) => cards[u.id].f),
  ]);
  const unseen = cards
    .filter(
      (c) =>
        allowed.has(c.f) &&
        c.id !== foe.buriedId &&
        !foe.lanes.flat().some((u) => u.id === c.id),
    )
    .map((c) => c.id);
  const reserve = cards
    .filter(
      (c) =>
        c.f === me.leader &&
        !me.hand.includes(c.id) &&
        !me.lanes.flat().some((u) => u.id === c.id),
    )
    .map((c) => c.id);
  // Evaluate both legal returns with identical hand samples, independent of private information.
  const exits = foe.used
    ? lanes.filter((l) => l !== foe.origin && room(publicSide, l))
    : [];
  const count = round === 6 ? (level > 1 ? 10 : 5) : level > 1 ? 6 : 3;
  const samples = Array.from({ length: count }, (_, idx) => {
    const pool = shuffle(unseen, rng);
    const their = {
      ...publicSide,
      hand: pool.slice(0, 4),
      deck: pool.slice(4, 5),
    };
    const mine = { ...me, deck: shuffle(reserve, rng).slice(0, 1) };
    const split = round === 6 && exits.length === 2;
    const choices = split
      ? exits
      : [exits.includes(foe.omen!) ? foe.omen : exits[idx % exits.length]];
    return choices.map((to) => {
      const grave =
        to == null
          ? undefined
          : {
              from: foe.origin ?? 0,
              to,
              unit: { id: foe.buriedId ?? pool[5], t: 1 },
            };
      const sample: Duel = {
        ...state,
        seed: seed + idx,
        sides: [mine, { ...their, grave }],
      };
      const weight = !split
        ? 1
        : foe.omen == null
          ? 0.5
          : to === foe.omen
            ? 0.74
            : 0.26;
      return { sample, rival: planAI(sample, 1, idx % 3), weight };
    });
  }).flat();
  const set = new Map<string, Plan>();
  function consider(p: Plan) {
    set.set(JSON.stringify(p), p);
  }
  consider(option);
  for (let k = 0; k < (level > 1 ? 26 : 12); k++)
    consider(planAI({ ...state, seed: seed + 37 * k }, 0, k % 3));
  for (const id of me.hand)
    if (cards[id].cost <= round)
      for (const l of lanes) if (room(me, l)) consider({ plays: [[id, l]] });
  if (!me.used && round >= 2 && round <= 5) {
    for (const [l, a] of me.lanes.entries())
      for (const u of a)
        for (const to of lanes)
          if (l !== to && room(me, to)) {
            const p: Plan = { plays: option.plays, bury: [u.id, to] };
            try {
              preview(me, round, p);
              consider(p);
            } catch {}
          }
  }
  if (round === 6 && foe.used) {
    for (const p of [...set.values(), empty()]) {
      if (p.plays.reduce((sum, [id]) => sum + cards[id].cost, 0) > 5) continue;
      for (const l of lanes)
        if (l !== foe.origin && foe.lanes[l].length < 4)
          consider({ ...p, ward: l });
    }
  }
  let best = -Infinity,
    winner = option;
  for (const move of set.values()) {
    const p = swear(move);
    let value = 0;
    for (const { sample, rival, weight } of samples) {
      let next = resolve(sample, [p, rival], false);
      function evaluate(g: Duel) {
        const m = scores(g),
          gap = m[0].map((n, l) => n - m[1][l]);
        return (
          gap.reduce((n, x) => n + Math.tanh(x / 6) * 6 + x * 0.24, 0) +
          (g.over ? outcome(m) * 60 : 0)
        );
      }
      let v = evaluate(next);
      if (level >= 2 && !next.over) {
        next = resolve(next, [planAI(next, 0, 2), planAI(next, 1, 1)], false);
        v = v * 0.42 + 0.77 * evaluate(next);
      }
      value += v * weight;
    }
    const spent = p.plays.reduce((a, [id]) => a + cards[id].cost, 0);
    value /= count;
    value += spent * (persona === 0 ? 1.5 : persona === 3 ? -0.18 : 0.5);
    if (p.bury)
      value +=
        persona === 5 || persona === 4
          ? 5
          : level === 2 && round < 5
            ? -1.2
            : 2;
    for (const [id, l] of p.plays) {
      if (side === 1 && id === d.boss) value += 100;
      if (persona === 1) value += me.lanes[l].length * 0.7;
      if (persona === 2) value += foe.lanes[l].length * 0.6;
      if (persona === 4 && cards[id].effect === "prophet") value += 3;
    }
    if (level === 1 && round < 6) value += rng() * 3.8;
    if (value > best) {
      winner = p;
      best = value;
    }
  }
  if (winner.bury) winner.bluff = rng() < (persona === 3 ? 0.46 : 0.26);
  return winner;
}
