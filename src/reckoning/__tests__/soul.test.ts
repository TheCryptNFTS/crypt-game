import { it, expect } from "vitest";
import { Arena } from "../../../server/rooms";
import {
  act,
  fresh,
  roll,
  give,
  earn,
  draw,
  countOf,
  decode,
  challenge,
  calendar,
} from "../soul";
import { blank, reward } from "../progress";
import { deckFor } from "../catalog";
import { empty, start, resolve, type Plan } from "../engine";
import { puzzle } from "../expedition";
import { think } from "../ai";
const now = Date.UTC(2026, 11, 11),
  deck = deckFor(0);
const solve: Plan = { plays: [[150, 0]] };
const key = (s: string) => s.repeat(48);
const call = (server: Arena, k: string, cmd: any, time = now) =>
  server.handle({ action: "soul", key: key(k), cmd }, time);
function full() {
  let d = start(41);
  while (!d.over) d = resolve(d, [think(d, 0), empty()]);
  return d;
}
it("pays a solved puzzle once, never as a full match", () => {
  const d = resolve(puzzle(2), [solve, empty()]);
  let v = fresh(now),
    p = blank();
  for (let i = 0; i < 5; i++) {
    p = reward(p, d, "Puzzles", [150]);
    v = earn(v, now, "Puzzles", d, 2);
  }
  expect(v).toMatchObject({ dp: 25, souls: 50, count: 0, puzzles: [2] });
  expect(p).toMatchObject({ mastery: {}, wins: 0, games: 0, streak: 0, xp: 0 });
});
it("delivers five unique cards, guarantees and one opening per seal", () => {
  for (let i = 0; i < 250; i++) {
    const pack = draw(i, i % 2 === 1, false, i % 5);
    expect(new Set(pack.map((c) => c.id)).size).toEqual(5);
    expect(pack[4].t).toBeGreaterThanOrEqual(i % 2 === 1 ? 4 : 2);
    if (i % 2 === 1) expect(pack[4].id).toBeGreaterThanOrEqual(145);
  }
  const a = fresh(now),
    b = act(a, { op: "open" }, now, 51);
  expect(b.sealed[4].id).toBe(154);
  expect(b.sealed[4].t).toBeGreaterThanOrEqual(6);
  expect(a.free).toBe(1);
  expect(b.free).toBe(0);
  expect(() => act(b, { op: "open" }, now, 10)).toThrow();
  const c = act(b, { op: "done" }, now, 2);
  expect(() => act(c, { op: "open" }, now, 2)).toThrow();
});
it("protects last copies, consumes spares and pays page bonuses once", () => {
  let v = fresh(now);
  for (let i = 0; i < 5; i++) give(v, i, 1);
  give(v, 3, 1);
  expect(v.souls).toBe(20);
  expect(v.dp).toBe(0);
  v.souls += 100;
  v = act(v, { op: "dust", id: 3, t: 1 }, now, 1);
  expect(() => act(v, { op: "dust", id: 3, t: 1 }, now, 1)).toThrow();
  v = act(v, { op: "bundle" }, now, 1);
  v = act(v, { op: "craft", id: 7, t: 0 }, now, 1);
  expect(countOf(v, 7, 0)).toBe(1);
  expect(v.souls).toBe(20);
  expect(() => act(v, { op: "craft", id: 7, t: 0 }, now, 1)).toThrow();
});
it("resets earned seasonal points and preserves lifetime and account items", () => {
  let v = fresh(now);
  v.dp = 190;
  v.career = 190;
  v.souls = 400;
  v = act(v, { op: "claim", id: 0 }, now, 1);
  expect(() => act(v, { op: "claim", id: 0 }, now, 2)).toThrow();
  const future = roll(v, Date.UTC(2027, 0, 1));
  expect(future).toMatchObject({ dp: 0, career: 190, souls: 450, claimed: [] });
});
it("awards capped daily duels, a weekly raid and milestone packs", () => {
  const d = full();
  d.boss = 145 + calendar(now).boss;
  let v = fresh(now);
  for (let i = 0; i < 20; i++) v = earn(v, now, "God raid", d);
  expect(v).toMatchObject({
    count: 20,
    today: 20,
    free: 5,
    premium: 1,
    raid: true,
  });
  expect(earn(v, now, "God raid", d)).toEqual(v);
  expect(earn(v, now + 86400000, "God raid", d).today).toEqual(1);
});
it("issues server tickets and disallows double settlement or incomplete turns", () => {
  const a = new Arena(),
    c = (cmd: any) => call(a, "a", cmd);
  const { ticket } = c({ op: "begin", mode: "Puzzles", deck, n: 2 }).start;
  const x = { op: "finish", ticket, plans: [solve] };
  expect(() => c({ ...x, plans: [] })).toThrow();
  expect(c(x).v.souls).toBe(50);
  expect(() => c(x)).toThrow();
  const t = c({ op: "begin", mode: "Puzzles", deck, n: 2 }).start;
  expect(c({ ...x, ticket: t.ticket }).v.souls).toBe(50);
});
it("synchronises collection and decks across linked profiles, invalidates the code and rejects stale updates", () => {
  const a = new Arena(),
    c = (cmd: any) => call(a, "a", cmd);
  const r = c({ op: "open", rev: 0 });
  expect(() => c({ op: "done", rev: 0 })).toThrow();
  c({ op: "saveDecks", decks: [0, 1, 2, 3, 4].map(deckFor), active: 3 });
  const { pin } = c({ op: "pinCode" });
  expect(call(a, "b", { op: "attach", pin }).id).toBe(r.id);
  expect(() => call(a, "c", { op: "attach", pin })).toThrow();
  const b = new Arena();
  b.restore(JSON.parse(JSON.stringify(a.snapshot())));
  const restored = call(b, "b", { op: "read" });
  expect(restored.v.sealed).toEqual(r.v.sealed);
  expect(restored.library.active).toBe(3);
  expect(() =>
    call(a, "d", { op: "attach", pin: c({ op: "pinCode" }).pin }, now + 310000),
  ).toThrow();
});
it("reserves and swaps spares atomically", () => {
  const arena = new Arena();
  const a = call(arena, "a", { op: "read" }),
    b = call(arena, "b", { op: "read" });
  for (let n = 0; n < 2; n++) {
    give(a.v, 1, 1);
    give(b.v, 2, 1);
  }
  call(arena, "a", { op: "list", id: 1, t: 1, want: 2 });
  expect(countOf(a.v, 1, 1)).toBe(1);
  const offer = call(arena, "b", { op: "town" }).offers[0];
  const trade = { op: "trade", ref: offer.ref };
  expect(() => call(arena, "c", trade)).toThrow();
  call(arena, "b", trade);
  expect(() => call(arena, "b", trade)).toThrow();
  for (const u of [a, b])
    for (const id of [1, 2]) expect(countOf(u.v, id, 1)).toBe(1);
});
it("runs one seeded Creator Cup entry per player with a public score and no currency", () => {
  const a = new Arena(),
    host = call(a, "a", { op: "host", deck }).id;
  const cmd = { op: "begin", mode: "Creator Cup", host, deck };
  const g = call(a, "b", cmd).start,
    h = call(a, "c", cmd).start;
  expect(g.d).toEqual(h.d);
  expect(() => call(a, "b", cmd)).toThrow();
  const result = call(a, "b", {
    op: "finish",
    ticket: g.ticket,
    plans: Array.from({ length: 6 }, empty),
  });
  expect(result.v.souls).toBe(0);
  const room = call(a, "c", { op: "town", host });
  expect(room.contest.results[0].id).toBe(result.id);
  expect(JSON.stringify(room)).not.toContain(key("b"));
});
it("pays earned referrals once and keeps profiles private by default", () => {
  const a = new Arena(),
    x = call(a, "a", { op: "read" });
  call(a, "b", { op: "invite", id: x.id });
  const d = full();
  for (let i = 0; i < 4; i++) a.house.score(key("b"), d, "Ranked", now);
  expect(call(a, "a", { op: "read" }).v.free).toBe(2);
  expect(call(a, "b", { op: "town" }).rows).toHaveLength(0);
  call(a, "a", {
    op: "identity",
    rev: call(a, "a", { op: "read" }).rev,
    name: "Ash",
    deck,
    on: true,
  });
  expect(call(a, "b", { op: "town", lookup: x.id }).person.name).toBe("Ash");
});
it("lets spectators make one early pick, then settles a badge without currency", () => {
  const a = new Arena(),
    send = (s: string, body: any) => a.handle({ key: key(s), ...body }, now);
  const { code } = send("a", { action: "create", deck, leader: 0 });
  send("b", { action: "join", deck, leader: 0, code });
  const pick = { action: "predict", side: 0, code };
  expect(() => send("a", pick)).toThrow();
  send("c", pick);
  expect(() => send("c", pick)).toThrow();
  let d = a.rooms.get(code)!.game!;
  for (let round = 1; round <= 6; round++) {
    send("a", { action: "plan", round, plan: think(d, 0), code });
    send("b", { action: "plan", round, plan: empty(), code });
    d = a.rooms.get(code)!.game!;
  }
  const v = call(a, "c", { op: "read" }).v;
  expect(v.observed).toBe(1);
  expect(v.dp).toBe(0);
});
it("round trips every legal starter deck code and rejects non-decks", () => {
  for (let i = 0; i < 5; i++)
    expect(decode(challenge(deckFor(i)))).toEqual(deckFor(i));
  expect(decode("AA".repeat(12))).toBeUndefined();
});

it("limits seasonal earnings across all grants and rolls over at UTC midnight", () => {
  const d = full();
  let v = fresh(now);
  for (let i = 0; i < 20; i++) v = earn(v, now, "Solo duel", d);
  expect(v.dp).toBe(150);
  expect(v.career).toBe(150);
  expect(earn(v, now + 86400000, "Solo duel", d)).toMatchObject({
    dp: 185,
    career: 185,
    earnedToday: 35,
  });
});
it("cannot pay for another common page or advance the pass through album completion", () => {
  const v = fresh(now);
  for (let i = 0; i < 155; i++) give(v, i, 0);
  expect(v.pages.length).toBe(31);
  expect(v.souls).toBe(620);
  expect(v.dp).toBe(0);
  for (let i = 0; i < 155; i++) give(v, i, 1);
  expect(v.souls).toBe(620);
});
it("unlocks distinct Oracle art after three winning Burial raids and supports unequipping", () => {
  const d = full();
  d.boss = 145;
  d.sides[0].used = false;
  let v = earn(fresh(now), now, "God raid", d);
  expect(v.seals?.[0]).toBe(0);
  d.sides[0].used = true;
  for (let i = 0; i < 2; i++) v = earn(v, now, "God raid", d);
  expect(() => act(v, { op: "oracle", id: 145 }, now, 1)).toThrow();
  v = earn(v, now, "God raid", d);
  expect(v.illuminated).toEqual([145]);
  v = act(v, { op: "oracle", id: 145 }, now, 1);
  expect(v.illuminated).toEqual([]);
  expect(earn(v, now, "God raid", d).illuminated).toEqual([]);
  expect(act(v, { op: "oracle", id: 145 }, now, 1).illuminated).toEqual([145]);
});
it("only marks actual final-round Burials with a source Crypt", () => {
  const d = resolve(puzzle(1), [empty(), empty()]);
  expect(d.sides[0].lanes[2].filter((u) => u.burialFrom === 0)).toHaveLength(1);
});
