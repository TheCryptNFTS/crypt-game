import {
  act,
  costs,
  fresh,
  earn,
  collected,
  calendar,
  pass,
} from "../src/reckoning/soul";
import { deckFor, archetype } from "../src/reckoning/catalog";
import { switchBoss } from "../src/reckoning/expedition";
import { start, resolve } from "../src/reckoning/engine";
import { think } from "../src/reckoning/ai";
import assert from "node:assert/strict";

const t = Date.UTC(2026, 11, 11),
  n = (calendar(t).boss + 1) % 10;
const results = [];
for (let seed = 1; seed <= 100; seed++) {
  let v = fresh(t);
  const run = (c: Parameters<typeof act>[1]) => (v = act(v, c, t, seed));
  run({ op: "open" });
  run({ op: "done" });
  let d = start(seed, deckFor(0), archetype(5, n % 3));
  switchBoss(d, n);
  while (!d.over) d = resolve(d, [think(d, 0), think(d, 1)]);
  v = earn(v, t, "God raid", d, n);
  if (!v.victories) continue;
  // Reproduce the original page-order strategy, stopping when funds run out.
  for (let id = 0; id < 155; id++) {
    if (v.wear[id] !== undefined) continue;
    if (v.shards < costs[0] && v.souls < 100) break;
    if (v.shards < costs[0]) run({ op: "bundle" });
    run({ op: "craft", id, t: 0 });
  }
  results.push({
    cards: collected(v).length,
    pages: v.pages.length,
    dp: v.dp,
    souls: v.souls,
  });
}
assert(results.length);
for (const row of results)
  assert(row.cards < 16 && row.dp < pass.at(-1)! && row.pages <= 2);
console.log({
  raids: 100,
  wins: results.length,
  maximum: Object.fromEntries(
    Object.keys(results[0]).map((k) => [
      k,
      Math.max(...results.map((r) => r[k])),
    ]),
  ),
});
