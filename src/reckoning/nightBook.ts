import positions from "./midnight.json";
import { outcome, sum } from "./engine";
const dayMs = 86400000;
const epoch = Date.UTC(2026, 11, 12);
export type NightRecord = {
  tries: number;
  firstWin?: number;
  best?: number;
  assisted?: boolean;
};
export type Notebook = Record<string, NightRecord>;
export function night(day: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return;
  const time = Date.parse(day);
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== day
  )
    return;
  const offset = (time - epoch) / dayMs;
  const index =
    ((offset % positions.length) + positions.length) % positions.length;
  const [preset, code] = positions[index];
  return { index, preset, day, code };
}
export function recentDays(day: string) {
  return Array.from({ length: 7 }, (_, i) =>
    new Date(Date.parse(day) - (6 - i) * dayMs).toISOString().slice(0, 10),
  );
}
export function nextNight(book: Notebook, today: string) {
  return recentDays(today)
    .reverse()
    .find((day) => !book[day]?.firstWin);
}
export function complete(old: Notebook, day: string, m: number[][]): Notebook {
  const r = { ...old[day], tries: (old[day]?.tries || 0) + 1 };
  if (outcome(m) > 0) {
    r.firstWin ??= r.tries;
    r.best = Math.max(r.best ?? -Infinity, sum(m[0]) - sum(m[1]));
  }
  return {
    ...Object.fromEntries(
      Object.entries(old)
        .filter(([key]) => key !== day)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 179),
    ),
    [day]: r,
  };
}
export function nightText(day: string, r: NightRecord, host: string) {
  const n = night(day)!;
  const result = r.firstWin
    ? (r.firstWin === 1 ? "Won first try" : "Won in " + r.firstWin + " tries") +
      (r.assisted ? " with analysis" : "")
    : "Still chasing a win";
  const invite = host
    ? host + "#midnight=" + day
    : "Paste into Versus → Play final turn\nmidnight=" + day;
  return (
    "The Crypt · Midnight " +
    day +
    "\n" +
    n.preset +
    " · " +
    result +
    "\nOne round left. Can you turn it around?\n" +
    invite
  );
}
