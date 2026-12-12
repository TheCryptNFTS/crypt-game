import { cards, deckFor, validDeck } from "./catalog";
import {
  start,
  resolve,
  scores,
  sum,
  outcome,
  type Plan,
  type Duel,
} from "./engine";
import { frame } from "./expedition";

// Compact replay of a completed solo game. No account data or server ticket.
// Re-derive the full state by playing the moves through the ordinary rules.
function checksum(bytes: number[]) {
  return bytes.reduce((h, b) => ((h * 31) ^ b) & 65535, 1781);
}
export const featuredTurn =
  "R1-fgRGIgABAgMEBQYHCAkKCwEBAAFXAAEEAQFbAAEHAglXAV4CAQUAAWABAQoBAl0AWAABAgIBYgHLIg";
export function lastCode(
  seed: number,
  deck: number[],
  mine: Plan[],
  other: Plan[],
) {
  if (mine.length !== 6 || other.length !== 6 || !validDeck(deck)) return "";
  const data = [
    seed >>> 24,
    (seed >>> 16) & 255,
    (seed >>> 8) & 255,
    seed & 255,
    ...deck,
  ];
  for (let i = 0; i < 6; i++)
    for (const p of [mine[i], other[i]]) {
      data.push(
        p.plays.length +
          (p.bury ? 8 : 0) +
          (p.bluff ? 16 : 0) +
          ((p.ward ?? -1) + 1) * 32,
      );
      if (p.bury) data.push(...p.bury);
      for (const play of p.plays) data.push(...play);
    }
  const c = checksum(data);
  return (
    "R1-" +
    btoa(String.fromCharCode(...data, c >> 8, c & 255))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
  );
}
export function scoreLabel(m: number[][]) {
  const gap = sum(m[0]) - sum(m[1]);
  return (
    ["Loss", "Draw", "Win"][1 + outcome(m)] +
    " · " +
    (gap > 0 ? "+" : "") +
    gap +
    " power margin"
  );
}
export function lastTurn(input: string) {
  const code = input.trim().split("#last=").pop()!;
  if (!/^R1-[\w-]{40,300}$/.test(code))
    throw Error("Check the final-turn code");
  const data = Array.from(
    atob(code.slice(3).replace(/-/g, "+").replace(/_/g, "/")),
    (x) => x.charCodeAt(0),
  );
  const [a, b] = data.splice(-2);
  if (checksum(data) !== a * 256 + b) throw Error("Incomplete replay");
  const seed = data.splice(0, 4).reduce((n, b) => n * 256 + b, 0),
    deck = data.splice(0, 12);
  if (!validDeck(deck)) throw Error("Deck unavailable");
  let d = start(seed, deck, deckFor((cards[deck[0]].f + 1 + (seed % 4)) % 5));
  const frames = [];
  const opening: Plan[] = [],
    rivals: Plan[] = [];
  function take(): Plan {
    const flags = data.shift();
    if (flags == null || flags >= 128 || (flags & 7) > 6)
      throw Error("Missing move");
    const p: Plan = { plays: [] };
    if (flags & 8) p.bury = [data.shift()!, data.shift()!];
    if (flags & 16) p.bluff = true;
    if (flags >= 32) p.ward = (flags >> 5) - 1;
    for (let i = 0; i < (flags & 7); i++)
      p.plays.push([data.shift()!, data.shift()!]);
    return p;
  }
  for (let i = 0; i < 5; i++) {
    opening.push(take());
    rivals.push(take());
    d = resolve(d, [opening[i], rivals[i]]);
    frames.push(frame(d));
  }
  const mine = take(),
    locked = take();
  const benchmark = scores(resolve(d, [mine, locked]));
  if (data.length) throw Error("Extra moves");
  return {
    d,
    locked,
    frames,
    benchmark,
    code,
    deck,
    replyCode: (move: Plan) =>
      lastCode(seed, deck, [...opening, move], [...rivals, locked]),
  };
}
export type ChallengeTurn = ReturnType<typeof lastTurn>;
function advantage(m: number[][], goal: number[][]) {
  const delta =
    outcome(m) - outcome(goal) ||
    sum(m[0]) - sum(m[1]) - sum(goal[0]) + sum(goal[1]);
  return delta;
}
export function compareTurn(m: number[][], goal: number[][]) {
  const delta = advantage(m, goal);
  return delta === 0
    ? "Matched the original"
    : delta > 0
      ? "Beat the original"
      : "Original still leads";
}
export function wardLesson(d: Duel, plans: Plan[]) {
  if (!d.sides[1].used || d.round !== 6 || d.over) return "";
  const options = [
    undefined,
    ...[0, 1, 2].filter(
      (l) => l !== d.sides[1].origin && d.sides[1].lanes[l].length < 4,
    ),
  ];
  const picked = plans[0].ward;
  const original = outcome(scores(resolve(d, plans, false)));
  for (const ward of options) {
    if (
      ward === picked ||
      (ward != null &&
        plans[0].plays.reduce((t, [id]) => t + cards[id].cost, 0) > 5)
    )
      continue;
    const result = outcome(
      scores(resolve(d, [{ ...plans[0], ward }, plans[1]], false)),
    );
    if (ward == null && result < original)
      return (
        "Your Ward changed a " +
        (result < 0 ? "loss" : "draw") +
        " into a " +
        (original > 0 ? "win." : "draw.")
      );
    if (ward != null && result > original)
      return (
        "Same cards, Ward " +
        ["left", "centre", "right"][ward] +
        " for a " +
        (result > 0 ? "win." : "draw.")
      );
  }
  return "";
}

// Only available after a solo result. The locked reply is held fixed, so the
// comparison answers what would have happened, not what a human would choose.
export function analyse(code: string) {
  const { d, locked, benchmark } = lastTurn(code);
  const [me, foe] = d.sides,
    wards = [
      undefined,
      ...[0, 1, 2].filter(
        (l) => foe.used && foe.origin !== l && foe.lanes[l].length < 4,
      ),
    ];
  let best = benchmark,
    choice: Plan | undefined,
    checked = 0;
  const queue: { plays: Plan["plays"]; left: number }[] = [
    { plays: [], left: 6 },
  ];
  for (let i = 0; i < queue.length && checked < 1200; i++) {
    const { plays, left } = queue[i];
    for (const ward of wards) {
      if (ward != null && !left) continue;
      const move = { plays, ward },
        m = scores(resolve(d, [move, locked], false));
      checked++;
      if (advantage(m, best) > 0) {
        choice = move;
        best = m;
      }
    }
    if (queue.length >= 1200) continue;
    for (const id of me.hand) {
      const cost = cards[id].cost;
      if (cost > left || plays.some(([a]) => a === id)) continue;
      for (let l = 0; l < 3; l++) {
        if (
          me.lanes[l].length +
            Number(me.grave?.to === l) +
            plays.filter(([, a]) => a === l).length >=
          4
        )
          continue;
        queue.push({ plays: [...plays, [id, l]], left: left - cost });
      }
    }
  }
  return { choice, best, checked, benchmark };
}
