import { cards, archetype, random, validDeck } from "../src/reckoning/catalog";
import { start, scores, outcome, resolve } from "../src/reckoning/engine";
import { think } from "../src/reckoning/ai";
import assert from "node:assert/strict";
const count = Number(process.argv[2] || 600),
  rng = random(9514),
  wins = [0, 0, 0],
  games = [0, 0, 0],
  burials = [0, 0, 0];
let slow = 0,
  millis = 0;
for (let k = 0; k < count; k++) {
  const a = k % 6,
    b = (a + 1 + (Math.floor(k / 6) % 5)) % 6;
  const x = archetype(a, Math.floor(k / 30) % 3),
    y = archetype(b, Math.floor(k / 90) % 3);
  assert(validDeck(x) && validDeck(y));
  const levels = [Math.floor(k / 2) % 3, (Math.floor(k / 2) + 1) % 3];
  if (k % 2) levels.reverse();
  let g = start(Math.floor(rng() * 2 ** 32), x, y);
  g.variant = k % 2 === 0;
  while (!g.over) {
    const plans = levels.map((lv, i) => {
      const t = performance.now(),
        p = think(g, i, lv, (k + i) % 7);
      const delta = performance.now() - t;
      slow = Math.max(slow, delta);
      millis += delta;
      if (p.bury) burials[lv]++;
      return p;
    });
    const next = resolve(g, plans);
    const swapped = resolve(
      { ...g, sides: g.sides.slice().reverse() },
      plans.slice().reverse(),
    );
    assert.deepEqual(scores(next), scores(swapped).reverse());
    for (const s of next.sides) {
      assert(s.lanes.every((a) => a.length <= 4));
      const ids = s.lanes
        .flat()
        .map((u) => u.id)
        .concat(s.hand, s.deck);
      assert.equal(new Set(ids).size, ids.length);
    }
    g = next;
  }
  const result = outcome(scores(g));
  levels.forEach((lv, i) => {
    games[lv]++;
    wins[lv] += (1 + (i ? -result : result)) / 2;
  });
}
console.log({
  count,
  wins,
  games,
  burials,
  msPerMove: millis / (12 * count),
  slowest: slow,
});
