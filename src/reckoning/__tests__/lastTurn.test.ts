import { analyse, featuredTurn } from "../lastTurn";
import { expect, it } from "vitest";
import { deckFor } from "../catalog";
import { start, resolve, scores, empty, type Plan } from "../engine";
import { lastCode, lastTurn, compareTurn, wardLesson } from "../lastTurn";
import { planAI } from "../ai";
import { honours } from "../honors";
import { fresh, earn } from "../soul";
import { Arena } from "../../../server/rooms";
import { puzzle } from "../expedition";
it("recreates the original final turn from each deck, both hand orders and a locked reply", () => {
  for (let seed = 0xffffffe0; seed < 2 ** 32; seed++) {
    const deck = deckFor(seed % 5);
    let d = start(seed, deck, deckFor(((seed % 5) + 1 + (seed % 4)) % 5));
    const a: Plan[] = [],
      b: Plan[] = [];
    for (let j = 0; j < 6; j++) {
      const move = [planAI(d, 0), planAI(d, 1)];
      if (move[0].bury) move[0].bluff = true;
      if (j === 5 && d.sides[1].used)
        move[0] = { ...empty(), ward: d.sides[1].grave!.to };
      a.push(move[0]);
      b.push(move[1]);
      const after = resolve(d, move);
      if (j === 5) {
        const code = lastCode(seed, deck, a, b);
        const replay = lastTurn("https://example.test/#last=" + code);
        expect(replay.d).toEqual(d);
        const reply = lastTurn(replay.replyCode(empty()));
        expect(reply.benchmark).toEqual(scores(resolve(d, [empty(), move[1]])));
        expect(reply.d).toEqual(d);
        expect(replay.locked).toEqual(move[1]);
        expect(replay.benchmark).toEqual(scores(after));
        expect(compareTurn(scores(after), replay.benchmark)).toBe(
          "Matched the original",
        );
        expect(() => lastTurn(code.slice(0, -3))).toThrow();
      }
      d = after;
    }
  }
});
it("uses the real lane tiebreak for practice and explains the Ward swing", () => {
  expect(
    compareTurn(
      [
        [2, 2, 0],
        [1, 1, 50],
      ],
      [
        [1, 0, 100],
        [2, 1, 0],
      ],
    ),
  ).toBe("Beat the original");
  expect(wardLesson(puzzle(3), [empty(), empty()])).toContain("Ward right");
  expect(wardLesson(puzzle(3), [{ ...empty(), ward: 2 }, empty()])).toContain(
    "win",
  );
  expect(() => lastTurn("R1-!")).toThrow();
});
it("gives no Ward trophy for repeatedly solving a puzzle", () => {
  const d = resolve(puzzle(3), [{ ...empty(), ward: 2 }, empty()]);
  let v = fresh();
  for (let i = 0; i < 12; i++) v = earn(v, Date.now(), "Puzzles", d, 3);
  expect(honours(v)[0].count).toBe(0);
});
it("requires two consents, survives restart, and starts only one new room per private result", () => {
  let arena = new Arena();
  const req = (action: string, k: string, code?: string, extra = {}) =>
    arena.handle({ action, key: k.repeat(48), code, ...extra });
  const { code } = req("create", "a", undefined, {
    deck: deckFor(0),
    leader: 0,
  });
  req("join", "b", code, { deck: deckFor(1), leader: 1 });
  expect(() => req("again", "a", code)).toThrow();
  for (let round = 1; round <= 6; round++)
    for (const k of ["a", "b"]) req("plan", k, code, { round, plan: empty() });
  expect(req("again", "b", code).next).toBeUndefined();
  expect(req("state", "a", code).invited).toBe(true);
  req("leave", "b", code);
  expect(req("again", "a", code).next).toBeUndefined();
  const snap = JSON.parse(JSON.stringify(arena.snapshot()));
  arena = new Arena();
  arena.restore(snap);
  expect(() => req("again", "c", code)).toThrow();
  const { next } = req("again", "b", code);
  expect(req("again", "a", code).next).toBe(next);
  expect(arena.rooms.size).toBe(2);
  const view = req("state", "a", next);
  expect(view.game.round).toBe(1);
  expect(view.game.sides[1].hand).toEqual([]);
  expect(view.run.reduce((n: number, v: number) => n + v, 0)).toBe(1);
});

it("converts the 0–3 featured loss to a 2–1 win using legal plays against the same reply", () => {
  const { d, locked } = lastTurn(featuredTurn);
  const { best, choice, benchmark } = analyse(featuredTurn);
  expect(benchmark[0].every((n, i) => n < benchmark[1][i])).toBe(true);
  expect(best[0].filter((n, i) => n > best[1][i])).toHaveLength(2);
  expect(scores(resolve(d, [choice!, locked]))).toEqual(best);
});
