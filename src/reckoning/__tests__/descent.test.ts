import { it, expect } from "vitest";
import { Arena } from "../../../server/rooms";
import { cards, schools, archetype, deckFor, validDeck } from "../catalog";
import { think } from "../ai";
import {
  draftOffers,
  puzzle,
  expedition,
  newRun,
  nextFloor,
  selectRelic,
  switchBoss,
} from "../expedition";
import { empty, resolve, scores, outcome, start, type Plan } from "../engine";
import { blank } from "../progress";
import { portable, transfer } from "../League";

it("keeps every card distinct and all 18 decks playable", () => {
  expect(
    new Set(cards.map((c) => [c.power, c.cost, c.effect].join("/"))).size,
  ).toBe(155);
  const decks = schools.flatMap((names, f) =>
    names.map((_, n) => archetype(f, n)),
  );
  expect(decks.every(validDeck)).toBe(true);
  expect(new Set(decks.map((d) => d.join())).size).toBe(18);
  for (let k = 0; k < 50; k++) {
    const hand: number[] = [];
    while (hand.length < 12) {
      const options = draftOffers(k, hand, k % 5);
      expect(options.length).toBe(3);
      hand.push(options[k % 3]);
    }
    expect(validDeck(hand)).toBe(true);
  }
});
it("has a winning play in each puzzle", () => {
  const solutions: Plan[] = [
    {
      plays: [
        [6, 0],
        [3, 2],
      ],
    },
    {
      plays: [
        [5, 0],
        [2, 0],
      ],
    },
    { plays: [[150, 0]] },
  ];
  solutions.forEach((p, i) =>
    expect(outcome(scores(resolve(puzzle(i), [p, empty()])))).toBe(1),
  );
});
it("resolves oaths from the same pre-bonus position", () => {
  const d = start(11);
  d.round = 6;
  d.variant = true;
  d.sites = [29, 29, 29];
  d.sides.forEach((s, i) => {
    s.pledge = 0;
    s.lanes = [[{ id: i ? 0 : 11, t: 1 }], [{ id: 3, t: 1 }], []];
  });
  const result = resolve(d, [empty(), empty()]);
  expect(result.sides.map((s) => s.influence)).toEqual([
    [0, 2, 0],
    [0, -1, 0],
  ]);
});
it("stops a rewound Unearth and preserves the soul", () => {
  const d = start(44);
  d.round = 5;
  const id = cards.find((c) => c.effect === "raise" && c.cost === 3)!.id;
  d.sides[0].souls = [{ id: 9, t: 1 }];
  d.sides[0].hand = [id];
  d.sides[1].hand = [147];
  const a = resolve(d, [{ plays: [[id, 0]] }, { plays: [[147, 0]] }]).sides[0];
  expect(a.hand).toContain(id);
  expect(a.souls?.length).toBe(1);
  expect(a.lanes[0]).toHaveLength(0);
});
it("leaves an echo for a martyr and resurrects it at its destination", () => {
  const d = start(1);
  d.round = 2;
  d.sides[0].lanes[1] = [{ id: 1, t: 1 }];
  let m = resolve(d, [{ plays: [], bury: [1, 2] }, empty()]);
  expect(m.sides[0].echoes).toEqual([0, 2, 0]);
  while (!m.over) m = resolve(m, [empty(), empty()]);
  expect(m.sides[0].lanes[2][0]).toMatchObject({ id: 1, returned: true });
});
it("keeps opponent hands, graves and unrevealed locations out of AI decisions", () => {
  const d = start(83);
  d.round = 2;
  d.sides[0].used = true;
  const p = think(d, 1, 2, 1);
  d.sites[2] = 9;
  d.sides[0].hand = [148];
  d.sides[0].deck = [];
  d.sides[0].grave = { unit: { id: 1, t: 1 }, to: 1, from: 0 };
  expect(think(d, 1, 2, 1)).toEqual(p);
});
it("carries lives, relics and marks to the next fight and gives each boss their card", () => {
  const a = newRun("Campaign", deckFor(1), 7);
  expect(nextFloor(a, false)?.lives).toBe(2);
  const b = selectRelic(selectRelic(nextFloor(a, true)!, 2), 7, 29);
  const d = expedition(b, 0);
  expect(d.sides[0].echoes).toEqual([0, 0, 2]);
  expect(d.sides[0].blessed).toBe(29);
  for (let n = 0; n < 10; n++) {
    const x = start(11);
    switchBoss(x, n);
    expect(x.sides[1].hand).toContain(n + 145);
    expect(x.sides[1].deck).not.toContain(n + 145);
  }
  expect(nextFloor({ ...a, floor: 4 }, true)).toBeUndefined();
});
const a = { key: "a".repeat(48), deck: deckFor(0), leader: 0 };
const b = { key: "b".repeat(48), deck: deckFor(1), leader: 1 };
it("recovers a locked private round after a restart without showing it to spectators", () => {
  const server = new Arena(),
    { code } = server.handle({ ...a, action: "create" });
  server.handle({ ...b, action: "join", code });
  const plan = { ...a, action: "plan", code, round: 1 };
  expect(() =>
    server.handle({ ...plan, plan: { plays: [], pledge: 1 } }),
  ).toThrow();
  server.handle({ ...plan, plan: empty() });
  const copy = new Arena();
  copy.restore(JSON.parse(JSON.stringify(server.snapshot())));
  expect(copy.handle({ ...a, action: "rank" }).resume).toBe(code);
  expect(copy.handle({ ...a, code, action: "state" }).locked).toBe(true);
  const view = copy.handle({ key: "c".repeat(48), action: "watch", code });
  expect(view.game.sites.slice(1)).toEqual([-1, -1]);
  expect(
    view.game.sides.every(
      (s: any) => !s.hand.length && !s.deck.length && !s.grave,
    ),
  ).toBe(true);
  expect(view.locked).toBeUndefined();
  expect(
    copy.handle({ ...b, action: "plan", plan: empty(), round: 1, code }).game
      .round,
  ).toBe(2);
});
it("settles ranked games once, conceals IDs and rolls over monthly wins", () => {
  const server = new Arena(),
    now = Date.UTC(2026, 11, 30);
  const { code } = server.handle({ ...a, action: "queue" }, now);
  expect(server.handle({ ...b, action: "queue" }, now).game.variant).toBe(true);
  expect(() => server.handle({ ...a, action: "watch", code }, now)).toThrow();
  for (const round of [1, 2])
    for (const player of [a, b])
      server.handle(
        {
          ...player,
          action: "plan",
          code,
          round,
          plan: round === 2 ? { plays: [], pledge: 0 } : empty(),
        },
        now,
      );
  expect(
    server.handle({ ...a, action: "state", code }, now).game.sides[1].pledge,
  ).toBe(0);
  for (let i = 0; i < 2; i++)
    server.handle({ ...b, action: "leave", code }, now);
  const t = server.handle({ ...a, action: "rank" }, now);
  expect(t.houses[0]).toBe(1);
  expect(JSON.stringify(t)).not.toContain(a.key);
  expect(
    server.handle({ ...a, action: "rank" }, Date.UTC(2027, 0, 2)),
  ).toMatchObject({ rows: [], rating: 1014 });
});
it("transfers solo progress while preserving the receiving arena identity", () => {
  const p = blank();
  p.rating = 1525;
  p.xp = 800;
  p.mastery[3] = 5;
  const file = portable(p),
    copy = transfer(file);
  expect(copy.mastery?.[3]).toBe(5);
  expect(copy.xp).toBe(800);
  expect(copy.rating).toBeUndefined();
  file.solo.decks[0] = [1000];
  expect(() => transfer(file)).toThrow();
});
