// Offline editorial tool. Freeze the selected positions as codes in the client.
// Replacing a rotation will change archived dates. Preserve released rotations.
const {
  deckFor,
  schools,
  archetype,
  cards,
} = require("../src/reckoning/catalog.ts");
const {
  start,
  resolve,
  outcome,
  scores,
} = require("../src/reckoning/engine.ts");
const { planAI, think } = require("../src/reckoning/ai.ts");
const { lastCode, analyse } = require("../src/reckoning/lastTurn.ts");
const bank = [];
for (let n = 0; n < 90; n++) {
  const i = (n * 7) % 18;
  const deck = archetype(Math.floor(i / 3), i % 3);
  let done = false;
  for (let k = 0; k < 500 && !done; k++) {
    const seed = 873415 + 1001 * n + k;
    let d = start(seed, deck, deckFor((cards[deck[0]].f + 1 + (seed % 4)) % 5));
    const a = [],
      b = [];
    for (let j = 0; j < 6; j++) {
      const play = planAI(d, 0, 1),
        reply = think(d, 1);
      a.push(play);
      b.push(reply);
      if (j !== 5) d = resolve(d, [play, reply], false);
    }
    if (
      d.sides[0].hand.length < 3 ||
      !d.sides[1].used ||
      d.sides[1].lanes.filter((x, l) => x.length < 4 && l !== d.sides[1].origin)
        .length < 2
    )
      continue;
    const m = scores(resolve(d, [a[5], b[5]], false));
    if (outcome(m) >= 0) continue;
    const code = lastCode(seed, deck, a, b);
    const { choice, best } = analyse(code);
    if (outcome(best) !== 1 || !choice.plays.length || choice.plays.length > 4)
      continue;
    if (n % 3 === 0 && choice.ward == null && k < 200) continue;
    if (n % 3 === 1 && choice.plays.length < 2 && k < 200) continue;
    if (
      n % 3 === 2 &&
      (d.sides[1].omen === d.sides[1].grave.to || choice.ward == null) &&
      k < 200
    )
      continue;
    bank.push([schools.flat()[i], code]);
    done = true;
  }
  if (!done) throw Error("No position at " + n);
}
console.log(JSON.stringify(bank, null, 2));
