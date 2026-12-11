import { it, expect } from "vitest";
import { Arena } from "../../../server/rooms";
import { deckFor, cards, validDeck, places } from "../catalog";
import {
  start,
  daily,
  empty,
  preview,
  resolve,
  scores,
  room,
  outcome,
  type Plan,
} from "../engine";
import { blank, reward } from "../progress";
import { planAI } from "../ai";
it("deals a deterministic playable curve on each day of 2026", () => {
  for (let i = 0; i < 365; i++) {
    const day = new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10);
    const d = daily(day);
    expect(d).toEqual(daily(day));
    for (const s of d.sides)
      expect(s.hand.map((id) => cards[id].cost)).toEqual([1, 1, 2, 3]);
  }
});
it("checks duplicate, invalid and third-faction cards", () => {
  const deck = deckFor(0);
  expect(validDeck(deck)).toBe(true);
  for (const pair of [
    [0, 1],
    [998, 1],
    [29, 58],
  ])
    expect(validDeck([...deck.slice(0, 10), ...pair])).toBe(false);
  expect(new Set(cards.map((c) => c.name)).size).toBe(153);
});
it("hides unopened sites and reserves a grave through the final round", () => {
  let d = start(111);
  const id = d.sides[0].hand[0];
  const grave: Plan = { plays: [], bury: [id, 0] };
  d = resolve(d, [{ plays: [[id, 2]] }, empty()]);
  expect(d.history[0]).not.toContain(places[d.sites[2]][0]);
  expect(() => preview(d.sides[0], 2, { plays: [], bury: [id, 2] })).toThrow();
  const staged = preview(d.sides[0], 2, grave);
  staged.lanes[0] = [1, 2, 3].map((id) => ({ id, t: 1 }));
  expect(room(staged, 0)).toBe(false);
  expect(() => preview(staged, 3, { plays: [], bury: [2, 1] })).toThrow();
  d = resolve(d, [grave, empty()]);
  for (let i = 3; i <= 6; i++) {
    expect(d.sides[0].lanes.flat()).toHaveLength(0);
    d = resolve(d, [empty(), empty()]);
  }
  expect(d.sides[0].lanes[0][0]).toMatchObject({ id, returned: true });
  expect(d.sides[0].grave).toBeUndefined();
  expect(() => resolve(d, [empty(), empty()])).toThrow();
});
it("resolves both silences together, and breaks tied lanes by total power", () => {
  const d = start(33),
    id = cards.find((c) => c.effect === "mute")!.id;
  d.round = 5;
  d.sides.forEach((s) => (s.hand = [id]));
  const p: Plan = { plays: [[id, 1]] };
  const next = resolve(d, [p, p]);
  expect(next.sides.every((s) => s.lanes[1][0].muted)).toBe(true);
  expect(
    outcome([
      [4, 0, 1],
      [0, 3, 1],
    ]),
  ).toBe(1);
  expect(
    outcome([
      [3, 0, 1],
      [0, 3, 1],
    ]),
  ).toBe(0);
});
it("awards the daily bonus once and records mastery", () => {
  let d = daily("2026-11-01");
  while (!d.over) d = resolve(d, [planAI(d, 0), planAI(d, 1)]);
  const a = reward(blank(), d, "Daily Trial", [3]),
    b = reward(a, d, "Daily Trial", [3]);
  expect(a.xp - (b.xp - a.xp)).toBe(40);
  expect(b.mastery[3]).toBe(2);
});
const a = { key: "a".repeat(48), deck: deckFor(0), leader: 0 },
  b = { key: "b".repeat(48), deck: deckFor(1), leader: 1 };
it("keeps private choices hidden and returns opposite views of the same result", () => {
  const arena = new Arena();
  const { code } = arena.handle({ ...a, action: "create" });
  const rival = arena.handle({ ...b, code, action: "join" });
  const get = () => arena.handle({ ...a, code, action: "state" });
  const id = get().game.sides[0].hand[0];
  expect(rival.game.sites.slice(1)).toEqual([-1, -1]);
  expect(rival.game.sides[1].hand).toEqual([]);
  for (let round = 1; round <= 6; round++) {
    const plan =
      round === 1
        ? { plays: [[id, 0]] }
        : round === 2
          ? { plays: [], bury: [id, 2] }
          : empty();
    const locked = arena.handle({ ...a, code, round, action: "plan", plan });
    expect(locked.locked).toBe(true);
    expect(locked.game.history).toHaveLength(round - 1);
    const r = arena.handle({
      ...b,
      code,
      round,
      action: "plan",
      plan: empty(),
    });
    expect(r.game.sides[1].grave).toBeUndefined();
    expect(scores(r.game)).toEqual(scores(get().game).reverse());
  }
  expect(get().game.sides[0].lanes[2][0].returned).toBe(true);
  expect(get().rating).toBe(1000);
});
it("settles an expired ranked round once", () => {
  const arena = new Arena();
  const { code } = arena.handle({ ...a, action: "queue" }, 100);
  expect(arena.handle({ ...b, action: "queue" }, 100).code).toBe(code);
  arena.handle({ ...a, code, round: 1, action: "plan", plan: empty() }, 200);
  for (let i = 0; i < 2; i++)
    expect(
      arena.handle({ ...a, code, action: "state" }, 120500 + i),
    ).toMatchObject({ rating: 1014, forfeit: "win" });
  expect(arena.handle({ ...b, code, action: "state" }, 120600).rating).toEqual(
    986,
  );
});
