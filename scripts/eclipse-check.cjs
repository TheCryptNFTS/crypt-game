const base = process.cwd() + "/src/reckoning/",
  { start, resolve, scores, outcome } = require(base + "engine.ts"),
  { think } = require(base + "ai.ts"),
  { cards, deckFor, leaders } = require(base + "catalog.ts");
const stat = Array.from({ length: 5 }, (_, i) => [
    leaders[i],
    0,
    0,
    0,
    0,
    0,
    0,
  ]),
  matrix = stat.map(() => stat.map(() => 0));
let follow = 0,
  same = 0,
  better = 0,
  worse = 0;
let forced = 0,
  freehit = 0,
  free = 0,
  changed = 0,
  total = 0;
console.log(
  new Set(cards.map((c) => c.effect)).size,
  new Set(cards.map((c) => [c.cost, c.power, c.effect].join())).size,
  cards.length,
);
for (let a = 0; a < 5; a++)
  for (let b = 0; b < 5; b++)
    if (a !== b)
      for (let seed = 1; seed <= 100; seed++) {
        let d = start(seed, deckFor(a), deckFor(b));
        while (!d.over) {
          const p = [think(d, 0), think(d, 1)],
            end = resolve(d, p);
          if (end.over) {
            total++;
            const result = outcome(scores(end));
            if (
              result !==
              outcome(
                scores(
                  resolve(
                    d,
                    p.map((x) => ({ ...x, ward: undefined })),
                  ),
                ),
              )
            )
              changed++;
            for (let i = 0; i < 2; i++) {
              let k = i ? b : a,
                t = stat[k],
                s = end.sides[i],
                r = i ? -result : result;
              if (s.ward != null) {
                const opp = d.sides[1 - i];
                if (
                  opp.lanes.filter((x, j) => x.length < 4 && j !== opp.origin)
                    .length === 1
                )
                  forced++;
                else {
                  free++;
                  if (opp.omen === opp.grave.to) follow++;
                  if (s.ward === opp.omen) same++;
                  else {
                    const alt = p.slice();
                    alt[i] = { ...p[i], ward: opp.omen };
                    const n = outcome(scores(resolve(d, alt))) * (i ? -1 : 1);
                    if (n > r) better++;
                    if (n < r) worse++;
                  }
                  freehit += +!!s.caught;
                }
              }
              t[2 - r]++;
              t[4] += +s.used;
              t[5] += +(s.ward != null);
              t[6] += +!!s.caught;
              matrix[k][i ? a : b] += (r + 1) / 2;
            }
          }
          d = end;
        }
      }
console.log({
  total,
  changed,
  forced,
  free,
  freehit,
  follow,
  same,
  better,
  worse,
  columns: ["starter", "wins", "ties", "losses", "burials", "wards", "hits"],
  stat,
  matrix,
});
