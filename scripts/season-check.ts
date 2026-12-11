import {
  act,
  costs,
  earn,
  fresh,
  pass,
  collected,
} from "../src/reckoning/soul";
import {
  start,
  outcome,
  scores,
  resolve,
  type Duel,
} from "../src/reckoning/engine";
import { think } from "../src/reckoning/ai";
import { random } from "../src/reckoning/catalog";
const boards: Record<number, Duel> = {};
for (let i = 1; i < 120; i++) {
  let d = start(i);
  while (!d.over) d = resolve(d, [think(d, 0), think(d, 1)]);
  if (d.sides[0].lanes.flat().length >= 2 && d.sides[0].used)
    boards[outcome(scores(d))] = d;
  if (boards[1] && boards[-1]) break;
}
for (const [plays, trial] of [
  [1, false],
  [3, false],
  [3, true],
  [5, false],
  [5, true],
] as const) {
  const runs: number[][] = [];
  for (let seed = 1; seed <= 100; seed++) {
    let t = Date.UTC(2026, 10, 1),
      v = fresh(t),
      rng = random(seed * 321241),
      roll = random(seed * 787),
      clear = 0,
      album = 0;
    function doIt(op: string, more = {}) {
      v = act(v, { op, ...more }, t, Math.floor(roll() * 4294967296));
    }
    for (let day = 1; day <= 30; day++, t += 86400000) {
      for (let j = 0; j < plays; j++)
        v = earn(
          v,
          t,
          j === 0 && trial ? "Daily Trial" : "Solo duel",
          boards[rng() < 0.5 ? 1 : -1],
        );
      if (!clear && v.dp >= pass.at(-1)!) clear = day;
      pass.forEach((p, id) => {
        if (v.dp >= p && !v.claimed.includes(id)) doIt("claim", { id });
      });
      while (v.free || v.premium || v.souls >= 150) {
        doIt("open", { premium: !v.free && !!v.premium });
        doIt("done");
      }
      while (v.shards >= costs[0] && collected(v).length < 155) {
        let id = 0;
        while (v.wear[id] !== undefined) id++;
        doIt("craft", { id, t: 0 });
      }
      if (!album && collected(v).length === 155) album = day;
    }
    runs.push([
      clear,
      album,
      v.dp,
      collected(v).length,
      Object.keys(v.copies).length,
    ]);
  }
  console.log({
    plays,
    trial,
    seasonFinishes: runs.filter((x) => x[0]).length,
    albumFinishes: runs.filter((x) => x[1]).length,
    medians: runs[0].map(
      (_, i) => runs.map((x) => x[i]).sort((a, b) => a - b)[49],
    ),
  });
}
