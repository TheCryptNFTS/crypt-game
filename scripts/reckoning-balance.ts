import {
  deckFor,
  random,
  shuffle,
  cards,
  validDeck,
} from "../src/reckoning/catalog";
import { resolve, outcome, scores, start } from "../src/reckoning/engine";
import { planAI } from "../src/reckoning/ai";
const N = Number(process.argv[2] || 100000),
  stats = Array.from({ length: 5 }, () => ({ w: 0, n: 0 })),
  rng = random(36065);
let ties = 0,
  skips = 0,
  overflows = 0,
  wins = 0,
  burials = 0;
const split = Array.from({ length: 2 }, () =>
  Array.from({ length: 5 }, () => ({ n: 0, w: 0 })),
);
const pool = new Set<number>();
function build(f: number, mixed: boolean) {
  if (!mixed) return deckFor(f);
  const d = shuffle(
    cards.filter((c) => c.f === f || c.f === 5).map((c) => c.id),
    rng,
  );
  const pick = [1, 1, 2, 3].map(
    (cost) =>
      d.splice(
        d.findIndex((id) => cards[id].cost === cost),
        1,
      )[0],
  );
  return pick.concat(d.slice(0, 8));
}
for (let i = 0; i < N; i++) {
  const a = i % 5,
    b = (a + 1 + (Math.floor(i / 5) % 4)) % 5,
    mixed = Math.floor(i / 20) % 2 === 1;
  const da = build(a, mixed),
    db = build(b, mixed);
  if (!validDeck(da) || !validDeck(db)) throw Error("invalid");
  const skill = Math.floor(i / 40) % 3;
  let s = start(Math.floor(rng() * 2 ** 32), da, db, a, b);
  for (let r = 1; r <= 6; r++) {
    const p = [planAI(s, 0, skill), planAI(s, 1, skill)];
    for (const q of p) {
      if (q.bury) burials++;
      if (r <= 3 && !q.plays.length) skips++;
      for (const [id] of q.plays) pool.add(id);
    }
    s = resolve(s, p, false);
    for (const side of s.sides)
      if (side.lanes.some((l) => l.length > 4)) overflows++;
  }
  const result = outcome(scores(s));
  for (const [f, points] of [
    [a, (1 + result) / 2],
    [b, (1 - result) / 2],
  ]) {
    const row = split[Number(mixed)][f];
    row.n++;
    row.w += points;
  }
  if (!result) ties++;
  wins += result > 0 ? 1 : 0;
  stats[a].w += (1 + result) / 2;
  stats[b].w += (1 - result) / 2;
  stats[a].n++;
  stats[b].n++;
}
console.log(
  JSON.stringify(
    {
      N,
      ties,
      skips,
      overflows,
      burials,
      firstWins: wins,
      ids: pool.size,
      byPool: split.map((set) => set.map(({ n, w }) => w / n)),
      stats: stats.map(({ n, w }) => ({ n, points: w, rate: w / n })),
    },
    null,
    2,
  ),
);
if (skips || overflows) process.exitCode = 1;
