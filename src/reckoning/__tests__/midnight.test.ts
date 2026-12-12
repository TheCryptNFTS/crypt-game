import { report } from "../../../server/study";
import { expect, it } from "vitest";
import { archetype, cards, validDeck, schools, deckFor } from "../catalog";
import {
  complete,
  night,
  nightText,
  nextNight,
  recentDays,
} from "../nightBook";
import { lastTurn, analyse } from "../lastTurn";
import { scores, resolve, outcome } from "../engine";
import { tactics } from "../tactics";
import positions from "../midnight.json";
const date = "2026-12-12";
it("demonstrates a playable combination from every preset and keeps the five default decks", () => {
  expect(tactics.length).toBe(18);
  const decks = schools
    .flat()
    .map((_, i) => archetype(Math.floor(i / 3), i % 3));
  expect(new Set(decks.map((a) => a.join())).size).toBe(18);
  decks.forEach((deck, i) => {
    expect(validDeck(deck)).toBe(true);
    for (const id of tactics[i].key) expect(deck).toContain(id);
    const effects = deck.map((id) => cards[id].effect);
    if (effects.some((e) => ["raise", "harvest", "anubis"].includes(e)))
      expect(effects).toContain("sacrifice");
  });
  for (let i = 0; i < 5; i++)
    expect(deckFor(i)).toEqual(
      Array.from({ length: 12 }, (_, j) => 29 * i + j),
    );
});
it("replays a loss and proves a legal winning response against every frozen reply", () => {
  expect(positions).toHaveLength(90);
  expect(new Set(positions.map((a) => a[1])).size).toBe(90);
  const presets = schools.flat();
  for (const preset of presets)
    expect(positions.filter((row) => row[0] === preset)).toHaveLength(5);
  for (const [preset, code] of positions) {
    const turn = lastTurn(code),
      i = presets.indexOf(preset);
    expect(turn.deck).toEqual(archetype(Math.floor(i / 3), i % 3));
    expect(turn.d.round).toBe(6);
    expect(outcome(turn.benchmark)).toBe(-1);
    const { choice, best } = analyse(code);
    expect(choice).toBeTruthy();
    const after = resolve(turn.d, [choice!, turn.locked]);
    expect(after.over).toBe(true);
    expect(scores(after)).toEqual(best);
    expect(outcome(best)).toBe(1);
    expect(lastTurn(turn.replyCode(choice!)).benchmark).toEqual(best);
  }
}, 30000);
it("rotates on UTC days, validates calendar dates and crosses year boundaries", () => {
  expect(night("2027-02-29")).toBeUndefined();
  expect(night("2026-13-03")).toBeUndefined();
  expect(night("2027-01-01T12:00")).toBeUndefined();
  expect(night("2026-12-11")?.index).toBe(89);
  expect(night(date)?.index).toBe(0);
  expect(night("2027-03-12")?.code).toBe(night(date)?.code);
  expect(recentDays("2027-01-01")).toEqual([
    "2026-12-26",
    "2026-12-27",
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
  ]);
});
it("records the first solve and the best winning margin, even when negative, without giving away moves", () => {
  let book = complete({}, date, [
    [2, 0, 3],
    [1, 4, 4],
  ]);
  book[date].assisted = true;
  book = complete(book, date, [
    [2, 2, 0],
    [1, 1, 8],
  ]);
  expect(book[date].best).toBe(-6);
  book = complete(book, date, [
    [4, 3, 4],
    [2, 2, 4],
  ]);
  book = complete(book, date, [
    [1, 0, 0],
    [5, 4, 2],
  ]);
  expect(book[date]).toEqual({
    firstWin: 2,
    best: 3,
    tries: 4,
    assisted: true,
  });
  const t = nightText(date, book[date], "https://example.test/");
  expect(t).toContain("2 tries with analysis");
  expect(t).toContain("https://example.test/#midnight=" + date);
  expect(t).not.toContain("R1-");
  expect(nightText(date, book[date], "")).toMatch(/midnight=2026-12-12$/);
});

it("suggests the most recent unsolved puzzle and stops when the whole week is done", () => {
  const week = Object.fromEntries(
    recentDays(date).map((day) => [day, { tries: 1, firstWin: 1 }]),
  );
  expect(nextNight(week, date)).toBeUndefined();
  delete week["2026-12-08"];
  delete week["2026-12-11"];
  expect(nextNight(week, date)).toBe("2026-12-11");
});
it("counts puzzle attempts and returning participants separately from full duels", () => {
  const action = (event: string, day = date, n = 1) => ({
    event,
    day,
    n,
    participant: "one",
  });
  const result = report(
    [
      action("join"),
      action("midnightStart"),
      action("midnightFinish", date, 3),
      action("midnightWin"),
      action("midnightFinish", "2026-12-13"),
      action("midnightShare"),
    ],
    Date.parse("2026-12-14"),
  );
  expect(result.midnight).toEqual({
    starters: 1,
    finishers: 1,
    solvers: 1,
    attempts: 4,
    shared: 1,
    linkOpens: 0,
    repeatDays: 1,
  });
  expect(result.active.last7).toBe(0);
});
