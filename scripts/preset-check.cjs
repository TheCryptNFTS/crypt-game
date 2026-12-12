// node --import tsx scripts/preset-check.cjs [first seed] [seed count] [workers]
// Every ordered pairing uses the same seeds, with standard bots on both sides.
const {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} = require("node:worker_threads");
const {
  archetype,
  schools,
  validDeck,
} = require("../src/reckoning/catalog.ts");
const {
  start,
  resolve,
  outcome,
  scores,
  sum,
} = require("../src/reckoning/engine.ts");
const { think } = require("../src/reckoning/ai.ts");
const decks = schools
  .flat()
  .map((name, i) => ({ name, ids: archetype(Math.floor(i / 3), i % 3) }));
const n = decks.length;
if (!decks.every((x) => validDeck(x.ids))) throw Error("Invalid preset");
const first = +(process.argv[2] || 1),
  count = +(process.argv[3] || 20),
  workers = +(process.argv[4] || 4);
if (isMainThread) {
  const rows = decks.map(({ name }) => ({
    name,
    wins: 0,
    ties: 0,
    losses: 0,
    margin: 0,
  }));
  const work = Array.from(
    { length: workers },
    (_, index) =>
      new Promise((ok, fail) => {
        const worker = new Worker(__filename, {
          workerData: { index, first, count, workers },
        });
        worker.on("message", ([a, b, r, m]) => {
          for (const [i, j] of [
            [a, 1],
            [b, -1],
          ]) {
            const row = rows[i];
            row[r * j > 0 ? "wins" : r * j < 0 ? "losses" : "ties"]++;
            row.margin += m * j;
          }
        });
        worker.on("error", fail);
        worker.on("exit", (c) => (c ? fail(Error(String(c))) : ok()));
      }),
  );
  Promise.all(work).then(() => {
    const games = 2 * count * (n - 1);
    for (const row of rows) {
      if (row.wins + row.losses + row.ties !== games)
        throw Error("Incomplete tournament");
      row.percent = +((100 * row.wins) / games).toFixed(1);
      row.margin = +(row.margin / games).toFixed(2);
    }
    console.log(
      JSON.stringify({ first, count, games: (games * n) / 2, rows }, null, 2),
    );
  });
} else {
  const { index, first, count, workers } = workerData;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++)
      if (a !== b && (a * n + b) % workers === index)
        for (let s = first; s < first + count; s++) {
          // Spread adjacent samples across the 32-bit seed space so early shuffles vary.
          let x = Math.imul(s + 1, 0x9e3779b9);
          x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
          x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
          const seed = (x ^ (x >>> 16)) >>> 0;
          let d = start(seed, decks[a].ids, decks[b].ids);
          while (!d.over) d = resolve(d, [think(d, 0), think(d, 1)], false);
          const board = scores(d);
          parentPort.postMessage([
            a,
            b,
            outcome(board),
            sum(board[0]) - sum(board[1]),
          ]);
        }
}
