import { it, expect } from "vitest";
import { Arena } from "../../../server/rooms";
import { act, fresh, earn, roll, keysLeft, awakenedArt } from "../soul";
import { validDeck, deckFor, cards } from "../catalog";
import { legends, keeperDeck } from "../lineage";
import { think } from "../ai";
import { puzzle } from "../expedition";
import { empty, resolve, preview, scores, start } from "../engine";
const now = Date.UTC(2026, 10, 12);
const ward = (n: number) => ({ ...empty(), ward: n });
it("allows each Keeper to lead a playable deck", () => {
  expect(new Set(legends.map((x) => x[0])).size).toBe(12);
  legends.forEach(([id], i) => {
    expect(validDeck(keeperDeck(i))).toBe(true);
    expect(keeperDeck(i)).toContain(id);
  });
});
it("settles Wards on both sides without changing the original board", () => {
  const d = puzzle(3),
    hit = resolve(d, [ward(2), ward(2)]);
  expect(hit.sides.map((s) => s.caught)).toEqual([true, true]);
  expect(scores(hit).map((row) => row[2])).toEqual([12, 14]);
  expect(d.sides[0].caught).toBeUndefined();
  const miss = resolve(d, [ward(0), empty()]);
  expect(miss.sides[0].caught).toBe(false);
  expect(scores(miss)).toEqual(scores(resolve(d, [empty(), empty()])));
});
it("rejects impossible, early and unaffordable predictions", () => {
  const d = puzzle(3);
  expect(() => resolve(d, [ward(1), empty()])).toThrow();
  expect(() => preview(d.sides[0], 5, ward(0))).toThrow();
  const id = cards.findIndex((c) => c.cost === 6);
  expect(() =>
    preview({ ...d.sides[0], hand: [id] }, 6, { plays: [[id, 1]], ward: 2 }),
  ).toThrow("energy");
  d.sides[1].used = false;
  expect(() => resolve(d, [ward(2), empty()])).toThrow();
});
it("keeps AI decisions independent of the concealed destination", () => {
  const d = puzzle(3);
  d.sides[1].lanes[0] = [];
  for (let i = 0; i < 12; i++) {
    d.seed = i;
    d.sides[1].grave!.to = 0;
    const a = think(d, 0, 2);
    d.sides[1].grave!.to = 2;
    expect(think(d, 0, 2)).toEqual(a);
  }
});
const arena = () => {
  const server = new Arena();
  return (s: string, cmd: any, time = now) =>
    server.handle({ action: "soul", key: s.repeat(48), cmd }, time);
};
it("replays the Ward lesson server-side", () => {
  const call = arena(),
    { ticket } = call("a", {
      op: "begin",
      mode: "Puzzles",
      deck: deckFor(0),
      n: 3,
    }).start;
  expect(
    call("a", { op: "finish", ticket, plans: [ward(2)] }).v.puzzles,
  ).toEqual([3]);
});
it("keeps the answer secret until a single guess and expires the link", () => {
  const call = arena(),
    a = call("a", { op: "dare", tell: 0, to: 2 }),
    q = { dare: a.id, seal: a.mine.seal };
  const peek = call("b", { op: "town", ...q });
  expect(peek.bluff).toEqual({ tell: 0, full: false });
  expect(
    call("b", { op: "town", ...q, seal: "unknown" }).bluff,
  ).toBeUndefined();
  const cmd = { op: "answer", ...q, pick: 2 };
  expect(() => call("a", cmd)).toThrow();
  expect(call("b", cmd).bluff.to).toBe(2);
  expect(() => call("b", cmd)).toThrow();
  expect(call("a", { op: "town" }).mine).toMatchObject({ hits: 1, total: 1 });
  expect(() => call("c", cmd, now + 86400000)).toThrow();
});
it("limits keys, awards at most one Crown per month and preserves unspent Crowns", () => {
  let v = act(fresh(now), { op: "bind", id: 0 }, now, 1);
  expect(() => act(v, { op: "bind", id: 1 }, now, 1)).toThrow();
  const d = resolve(puzzle(3), [ward(2), empty()]);
  for (let i = 0; i < 12; i++) {
    const t = Date.UTC(2026, 10 + i, 12);
    v = roll(v, t);
    v.dp = 490;
    v.puzzles = [];
    v = earn(v, t, "Puzzles", d, 3);
    v.puzzles = [];
    v = earn(v, t, "Puzzles", d, 3);
    expect(v.crowns?.length).toBe(i + 1);
  }
  const t = Date.UTC(2027, 10, 12);
  v.count = 220;
  expect(keysLeft(v)).toBe(11);
  for (let id = 0; id < 12; id++) {
    if (id) v = act(v, { op: "bind", id }, t, 1);
    v = act(v, { op: "awaken", id }, t, 1);
    expect(awakenedArt(v, id)).toBe(true);
    expect(() => act(v, { op: "awaken", id }, t, 1)).toThrow();
  }
  expect(awakenedArt(act(v, { op: "revert", id: 0 }, t, 1), 0)).toBe(false);
});
it("expires a foil trial after an eligible game and charges earned Souls once", () => {
  let v = act(fresh(now), { op: "tryfoil" }, now, 1);
  expect(v.foilTrial).toBe(true);
  let d = start(53);
  while (!d.over) d = resolve(d, [think(d, 0), empty()]);
  v = earn(v, now, "Solo duel", d);
  expect(v.foilTrial).toBeFalsy();
  expect(() => act(v, { op: "foil" }, now, 1)).toThrow();
  v.souls = 500;
  v = act(v, { op: "foil" }, now, 1);
  expect(v.souls).toBe(0);
  expect(act(v, { op: "foil" }, now, 1).active).not.toContain(7);
});
