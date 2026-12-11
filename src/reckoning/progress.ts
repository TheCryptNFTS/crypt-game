import type { Run, RecordItem } from "./expedition";
import { validDeck, deckFor } from "./catalog";
import type { Duel } from "./engine";
import { scores, sum, outcome } from "./engine";
export const today = () => new Date().toISOString().slice(0, 10);
export const blank = () => ({
  run: undefined as Run | undefined,
  records: [] as RecordItem[],
  solved: [] as number[],
  bosses: [] as number[],
  victories: {} as Record<number, number>,
  cups: 0,
  depth: 0,
  faves: [] as number[],
  fast: false,
  music: true,
  voice: false,
  persona: 6,
  theme: 0,
  cardBack: 0,
  games: 0,
  wins: 0,
  streak: 0,
  best: 0,
  xp: 0,
  mastery: {} as Record<number, number>,
  decks: [deckFor(0), deckFor(1), deckFor(2), deckFor(3), deckFor(4)],
  active: 0,
  sound: true,
  portraits: {} as Record<number, string>,
  variants: {} as Record<number, boolean>,
  preferCards: false,
  star: 145,
  day: "",
  dailyScore: 0,
  winDay: "",
  dailyWins: 0,
  buried: 0,
  claimed: [] as string[],
  season: today().slice(0, 7),
  seasonWins: 0,
  frame: "Gold",
  rating: 1000,
  ranked: 0,
  tutorial: false,
  level: 1,
});
export type Profile = ReturnType<typeof blank>;
export function read<T>(key: string, otherwise: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("crypt.rk.1." + key) || "null") ??
      otherwise
    );
  } catch {
    return otherwise;
  }
}
export function save(key: string, v: unknown) {
  try {
    localStorage.setItem("crypt.rk.1." + key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
export function loadProfile() {
  const p = { ...blank(), ...read("profile", {}) };
  if (
    !Array.isArray(p.decks) ||
    !p.decks.every(validDeck) ||
    !p.decks[p.active]
  )
    ((p.decks = blank().decks), (p.active = 0));
  return p;
}
export function reward(
  p: Profile,
  d: Duel,
  mode: string,
  played: number[],
  rating?: number,
) {
  if (mode === "Puzzles" || mode === "Tutorial" || mode === "Pass & play")
    return { ...p };
  const m = scores(d),
    win = outcome(m) > 0,
    day = today(),
    newSeason = p.season !== day.slice(0, 7),
    daily = mode === "Daily Trial";
  const mastery = { ...p.mastery };
  for (const id of new Set(played)) mastery[id] = (mastery[id] || 0) + 1;
  const streak = win ? p.streak + 1 : 0;
  return {
    ...p,
    mastery,
    victories: {
      ...p.victories,
      [d.sides[0].leader]: (p.victories[d.sides[0].leader] || 0) + Number(win),
    },
    tutorial: true,
    games: p.games + 1,
    wins: p.wins + Number(win),
    streak,
    best: Math.max(p.best, streak),
    xp: p.xp + (win ? 60 : 30) + (daily && p.day !== day ? 40 : 0),
    day: daily ? day : p.day,
    dailyScore: daily
      ? Math.max(p.day === day ? p.dailyScore : 0, sum(m[0]))
      : p.dailyScore,
    dailyWins: p.dailyWins + Number(daily && win && p.winDay !== day),
    winDay: daily && win ? day : p.winDay,
    buried: p.buried + Number(d.sides[0].used),
    season: day.slice(0, 7),
    seasonWins: (newSeason ? 0 : p.seasonWins) + Number(win),
    rating: rating ?? p.rating,
    ranked: p.ranked + Number(rating !== undefined),
  };
}
