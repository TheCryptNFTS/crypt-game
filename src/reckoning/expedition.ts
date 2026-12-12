import { archetype, cards, deckFor, random, shuffle } from "./catalog";
import {
  start,
  daySeed,
  resolve,
  empty,
  outcome,
  scores,
  type Duel,
} from "./engine";
export type Run = {
  kind: string;
  seed: number;
  floor: number;
  relics: number[];
  deck: number[];
  upgrade?: number;
  choice?: boolean;
  lives: number;
};
export const relics = [
  ["Ash Lantern", "+2 starting power on the left."],
  ["Sable Chalice", "+2 starting power in the middle."],
  ["Sky Key", "+2 starting power on the right."],
  ["Gold Scarab", "Begin each fight with 2 treasury and an extra card."],
  ["Blood Seal", "Start with one sacrifice counted for harvest powers."],
  ["The Triptych", "+1 starting power in every Crypt."],
  ["Phoenix", "Gain an extra life."],
  [
    "Black Anvil",
    "Give one selected card +3 for this run. Replaces any earlier mark.",
  ],
];
export const chapters = [
  [
    "The Gate",
    "The dead have barred the entrance. Light the gate before the watch changes.",
  ],
  [
    "The Drowned Choir",
    "The singers have traded their names for a second life. Someone is still collecting.",
  ],
  [
    "A Crown of Ash",
    "Through the furnace, you see your own coronation. Your shadow wears the crown.",
  ],
  [
    "The Last Witness",
    "The Oracle will trade a secret for a memory. Keep your grave hidden.",
  ],
  [
    "The Judgement",
    "At the scales, the dead remember every oath you broke. Defeat the keeper of the deep.",
  ],
];
export function newRun(kind: string, deck: number[], seed: number): Run {
  return {
    kind,
    deck,
    seed,
    floor: 0,
    relics: [],
    lives: kind === "Campaign" ? 3 : 1,
  };
}
export const lengthOf = (kind: string) =>
  kind === "Endless" ? Infinity : kind === "Crown Cup" ? 3 : 5;
export const offers = (run: Run) =>
  shuffle(
    relics.map((_, i) => i),
    random((run.seed + run.floor * 72513) >>> 0),
  ).slice(0, 3);
export function nextFloor(run: Run, won: boolean): Run | undefined {
  if (!won) return run.lives > 1 ? { ...run, lives: run.lives - 1 } : undefined;
  const floor = run.floor + 1;
  return floor === lengthOf(run.kind)
    ? undefined
    : { ...run, floor, choice: run.kind !== "Crown Cup" };
}
export function selectRelic(run: Run, index: number, upgrade?: number): Run {
  return {
    ...run,
    choice: false,
    lives: run.lives + Number(index === 6),
    relics: [...run.relics, index],
    upgrade: upgrade ?? run.upgrade,
  };
}
export function route(run: Run, path: number) {
  const rng = random(run.seed ^ Math.imul(run.floor + 1, 7711));
  const boss = (run.floor + 1) % 5 === 0;
  return {
    boss,
    enemy: boss ? 5 : (Math.floor(rng() * 5) + path) % 5,
    site: (Math.floor(rng() * 30) + path * 7) % 30,
    persona: (run.floor + 2 * path) % 7,
    build: (run.floor + path) % 3,
  };
}
export function expedition(run: Run, path: number) {
  const x = route(run, path);
  const d = start(
    (run.seed + run.floor * 6391 + path) >>> 0,
    run.deck,
    archetype(x.enemy, x.build),
  );
  const l = d.sites.indexOf(x.site);
  if (l > 0) d.sites[l] = d.sites[0];
  d.sites[0] = x.site;
  const [s, b] = d.sides;
  b.echoes = [0, 0, 0].map(() => Math.min(8, Math.floor(run.floor / 3)));
  for (const id of run.relics) {
    s.echoes ??= [0, 0, 0];
    if (id <= 2) s.echoes[id] += 2;
    if (id === 3) {
      s.treasury = (s.treasury || 0) + 2;
      if (s.deck.length) s.hand.push(s.deck.shift()!);
    }
    if (id === 4) s.deaths = (s.deaths || 0) + 1;
    if (id === 5) s.echoes = s.echoes.map((x) => x + 1);
  }
  s.blessed = run.upgrade;
  if (x.boss) switchBoss(d, (run.floor + run.seed) % 10);
  d.variant = run.kind === "Crown Cup";
  return d;
}
export function switchBoss(d: Duel, index: number) {
  const s = d.sides[1],
    id = 145 + index;
  s.deck = s.deck.filter((x) => x !== id);
  s.hand = s.hand.filter((x) => x !== id);
  s.leader = 5;
  s.hand.push(id);
  s.echoes ??= [0, 0, 0];
  s.echoes[index % 3] += 3;
  d.boss = id;
}
export function draftOffers(seed: number, picked: number[], f: number) {
  const cost = [1, 1, 2, 3][picked.length];
  return shuffle(
    cards
      .filter(
        (c) =>
          (c.f === f || c.f === (f + 1) % 5) &&
          !picked.includes(c.id) &&
          (!cost || c.cost === cost),
      )
      .map((c) => c.id),
    random(seed + picked.length * 321),
  ).slice(0, 3);
}
export const puzzles = [
  ["One last light", "Win without taking the centre. The enemy will pass."],
  [
    "A second dawn",
    "Your buried Echo returns to the right. The rival will pass.",
  ],
  [
    "After the storm",
    "The enemy is passing. Find a way past two overwhelming forces.",
  ],
  [
    "Read the grave",
    "They left the centre. The left is full. Ward the right to help Echo win.",
  ],
];
export function puzzle(index: number) {
  const d = start(daySeed("vault" + index), deckFor(0), deckFor(4));
  d.round = 6;
  if (index === 3) {
    const [a, b] = d.sides;
    a.hand = b.hand = a.deck = b.deck = [];
    const unit = (id: number, n: number) => ({
      id,
      t: 1,
      extra: n - cards[id].power,
      muted: true,
    });
    a.lanes = [[unit(5, 8)], [], []];
    b.lanes = [
      [unit(116, 1), unit(117, 1), unit(118, 1), unit(119, 1)],
      [unit(121, 9)],
      [],
    ];
    a.used = b.used = true;
    a.origin = 0;
    b.origin = 1;
    b.omen = 0;
    b.buriedId = 122;
    a.grave = { unit: { id: 4, t: 2 }, to: 2, from: 0 };
    b.grave = { unit: unit(122, 9), to: 2, from: 1 };
    d.sites = [29, 29, 29];
    return d;
  }
  d.sites = [
    [2, 29, 18],
    [29, 2, 0],
    [29, 29, 6],
  ][index];
  const [s, b] = d.sides;
  s.hand = [
    [6, 11, 3],
    [5, 2, 8],
    [150, 11, 3],
  ][index];
  b.hand = [];
  s.deck = [];
  b.deck = [];
  if (index === 1) {
    s.grave = { unit: { id: 4, t: 1 }, to: 2, from: 0 };
    s.used = true;
  }
  for (let l = 0; l < 3; l++) {
    const val = [
      [3, 19, 8],
      [5, 12, 9],
      [6, 6, 18],
    ][index][l];
    b.lanes[l] = [
      { id: 116 + l, t: 1, extra: val - cards[116 + l].power, muted: true },
    ];
    if ((index === 0 && l === 2) || (index === 2 && l < 2))
      s.lanes[l] = [
        {
          id: l === 0 ? 5 : 7,
          t: 2,
          extra: (index === 2 ? 5 : 4) - cards[l === 0 ? 5 : 7].power,
          muted: true,
        },
      ];
  }
  return d;
}
export type Frame = {
  ward?: number;
  returns?: { id: number; to: number; side: number }[];
  m: number[][];
  units: number[][][];
  sites: number[];
  line: string;
};
export function frame(d: Duel): Frame {
  return {
    ward: d.over && d.sides[0].caught ? d.sides[0].ward : undefined,
    returns: d.over
      ? d.sides.flatMap((s, side) =>
          s.lanes.flatMap((a, to) =>
            a
              .filter((u) => u.burialFrom != null)
              .map(({ id }) => ({ id, to, side })),
          ),
        )
      : undefined,
    m: scores(d),
    units: d.sides.map((s) => s.lanes.map((a) => a.map((x) => x.id))),
    sites: d.sites.map((x, l) => (l < d.round ? x : -1)),
    line: d.history[0] || "Opening",
  };
}
export type RecordItem = {
  turnCode?: string;
  deck?: number[];
  mode: string;
  time: number;
  result: number;
  frames: Frame[];
};
export function highlights(frames: Frame[]) {
  let swing = 0,
    round = 0;
  frames.forEach(({ m }, i) => {
    const before = frames[i - 1]?.m;
    const margin = (m: number[][]) =>
      m[0].reduce((s, n, l) => s + n - m[1][l], 0);
    const shift = margin(m) - (before ? margin(before) : 0);
    if (Math.abs(shift) > Math.abs(swing)) {
      swing = shift;
      round = i + 1;
    }
  });
  return { swing, round };
}
