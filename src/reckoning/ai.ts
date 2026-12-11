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
