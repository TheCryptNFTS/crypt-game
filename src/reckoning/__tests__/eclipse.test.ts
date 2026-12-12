import { expect, it } from "vitest";
import { start, spotlight, preview, empty, resolve, scores } from "../engine";
import { act, earn, fresh } from "../soul";
import { Arena } from "../../../server/rooms";
import { think } from "../ai";
import { deckFor } from "../catalog";
const now = Date.UTC(2026, 11, 12);
it("lets all ten Gods join by round two without changing saved decks", () => {
  for (let i = 145; i <= 154; i++)
    for (let n = 0; n < 25; n++) {
      const d = spotlight(n, i);
      expect(resolve(d, [empty(), empty()]).sides[0].hand).toContain(i);
    }
  expect(() => spotlight(1, 12)).toThrow();
});
it("announces the alternate lane on a bluff and only pays true omens", () => {
  const d = start(73);
  d.round = 5;
  d.sites = [29, 29, 29];
  d.sides[0].lanes[0] = [{ id: 4, t: 1 }];
  const bury: [number, number] = [4, 2];
  const next = (bluff: boolean) =>
    resolve(d, [{ plays: [], bury, bluff }, empty()]);
  const honest = next(false),
    bluffed = next(true);
  expect(honest.sides[0].omen).toBe(2);
  expect(bluffed.sides[0].omen).toBe(1);
  expect(bluffed.sides[0].grave?.to).toBe(2);
  const finish = (g: typeof d) => resolve(g, [empty(), { plays: [], ward: 2 }]);
  expect(finish(bluffed).sides[1].caught).toBe(true);
  expect(scores(finish(honest))[0][2] - scores(finish(bluffed))[0][2]).toBe(2);
  expect(() => preview(d.sides[0], 5, { plays: [], bluff: true })).toThrow();
  const ai = think(bluffed, 1);
  bluffed.sides[0].grave!.to = 1;
  expect(think(bluffed, 1)).toEqual(ai);
});
it("awards a single mastery pack and title without changing an equipped portrait", () => {
  let d = start(41);
  while (!d.over) d = resolve(d, [think(d, 0), empty()]);
  d.boss = 145;
  d.sides[0].used = true;
  d.sides[0].caught = true;
  let v = fresh(now);
  expect(() => act(v, { op: "honor", id: 145 }, now, 1)).toThrow();
  for (let i = 0; i < 5; i++) v = earn(v, now, "God raid", d);
  expect(v.trials?.[0]).toBe(4);
  const packs = v.premium;
  for (let i = 0; i < 4; i++) v = earn(v, now, "God raid", d);
  expect(v.premium).toBe(packs + 1);
  expect(v.illuminated).toContain(145);
  expect(act(v, { op: "honor", id: 145 }, now, 1).honor).toBe(145);
});
it("requires mutual public profiles for badges and respects unpublishing", () => {
  const a = new Arena();
  const send = (c: string, cmd: any) =>
    a.handle({ action: "soul", key: c.repeat(48), cmd }, now);
  const identity = {
    op: "identity",
    rev: 0,
    on: true,
    deck: deckFor(0),
    name: "Tester",
  };
  const x = send("a", identity),
    y = send("b", identity);
  send("a", { op: "circle", id: y.id, add: true });
  const town = () => send("a", { op: "town" }).circle[0];
  expect(town().shared).toBe(false);
  send("b", { op: "circle", id: x.id, add: true });
  expect(town().shared).toBe(true);
  a.house.recordSeries("a".repeat(48), "b".repeat(48), -1, now);
  expect(town().record).toEqual([0, 0, 1]);
  send("b", { ...identity, rev: 2, on: false });
  expect(town()).toMatchObject({
    visible: false,
    shared: false,
    name: "Private collector",
  });
  send("a", { op: "circle", id: y.id, add: false });
  expect(town()).toBeUndefined();
});
it("checks individual and combined monthly Order eligibility and blocks repeats", () => {
  const a = new Arena(),
    get = (k: string, op = "read") =>
      a.handle({ action: "soul", key: k.repeat(48), cmd: { op } }, now);
  const x = get("a"),
    y = get("b");
  Object.assign(a.house.data.users[x.id].v, { order: 2, points: 4 });
  Object.assign(a.house.data.users[y.id].v, { order: 2, points: 45 });
  expect(() => get("a", "orderChest")).toThrow();
  a.house.data.users[x.id].v.points = 5;
  expect(get("a", "orderChest").v.premium).toBe(1);
  expect(() => get("a", "orderChest")).toThrow();
});
