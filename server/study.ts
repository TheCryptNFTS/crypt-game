import type { DatabaseSync } from "node:sqlite";
const events = [
  "midnightStart",
  "midnightFinish",
  "midnightOpen",
  "midnightShare",
  "midnightWin",
  "lastCopy",
  "lastStart",
  "lastFinish",
  "postCap",
  "tenthDuel",
  "visit",
  "referred",
  "accept",
  "pack",
  "start",
  "finish",
  "rematch",
  "leave",
  "burial",
  "copy",
  "share",
  "export",
  "trade",
  "concept",
  "yes",
  "no",
  "maybe",
  "reason_game",
  "reason_art",
  "reason_social",
  "reason_none",
  "guide",
  "bind",
  "awaken",
  "ward",
  "omenWard",
  "omenHit",
  "eclipseUnlock",
  "saveRival",
  "hit",
  "dare",
  "answer",
  "tryfoil",
  "foil",
  "foilFinish",
  "ranked",
  "win",
] as const;
export type StudyEvent = (typeof events)[number];
const date = (now: number) => new Date(now).toISOString().slice(0, 10);
export function recordStudy(
  db: DatabaseSync,
  id: string,
  event: string,
  time: number,
) {
  const day = date(time);
  if (event === "erase") {
    db.prepare("DELETE FROM study WHERE participant=?").run(id);
    return { enrolled: false };
  }
  if (event === "join") {
    if (
      !db
        .prepare("SELECT 1 FROM study WHERE participant=? AND event='join'")
        .get(id)
    ) {
      if (
        Number(
          db.prepare("SELECT count(*) AS n FROM study WHERE event='join'").get()
            ?.n,
        ) >= 1000
      )
        throw Error("This playtest is full");
      db.prepare("INSERT INTO study VALUES(?,?,'join',1)").run(id, day);
    }
    return { enrolled: true };
  }
  if (!events.includes(event as StudyEvent)) throw Error("Unknown event");
  if (
    !db
      .prepare("SELECT 1 FROM study WHERE participant=? AND event='join'")
      .get(id)
  )
    return { enrolled: false };
  const options = ["yes", "maybe", "no"].includes(event)
    ? ["yes", "maybe", "no"]
    : event.startsWith("reason_")
      ? events.filter((k) => k.startsWith("reason_"))
      : [];
  if (options.length)
    db.prepare(
      "DELETE FROM study WHERE participant=? AND event IN (" +
        options.map(() => "?").join(",") +
        ")",
    ).run(id, ...options);
  db.prepare(
    "INSERT INTO study VALUES(?,?,?,1) ON CONFLICT(participant,day,event) DO UPDATE SET n=min(n+1,1000)",
  ).run(id, day, event);
  return { enrolled: true };
}
type Row = { participant: string; day: string; event: string; n: number };
export function report(rows: Row[], time = Date.now()) {
  const players = new Map<string, Row[]>();
  for (const r of rows) {
    if (!players.has(r.participant)) players.set(r.participant, []);
    players.get(r.participant)!.push(r);
  }
  const asDay = (s: string) => Date.parse(s) / 86400000;
  const users = [...players.values()].filter((a) =>
    a.some((r) => r.event === "join"),
  );
  const has = (a: Row[], k: string) => a.some((r) => r.event === k);
  const count = (k: string) => users.filter((a) => has(a, k)).length;
  const tally = (k: string) =>
    rows.filter((r) => r.event === k).reduce((n, r) => n + r.n, 0);
  const base = users.map((a) => ({
    a,
    day: asDay(a.find((r) => r.event === "join")!.day),
  }));
  const retention = [1, 7, 28, 30].map((d) => {
    const ready = base.filter((x) => x.day + d < Math.floor(time / 86400000));
    const returned = ready.filter((x) =>
      x.a.some((r) => r.event === "start" && asDay(r.day) === x.day + d),
    ).length;
    return {
      day: d,
      eligible: ready.length,
      returned,
      percent: ready.length
        ? +((100 * returned) / ready.length).toFixed(1)
        : null,
    };
  });
  const active = (n: number) =>
    users.filter((a) =>
      a.some(
        (r) =>
          r.event === "start" && asDay(r.day) > Math.floor(time / 86400000) - n,
      ),
    ).length;
  return {
    date: date(time),
    enrolled: users.length,
    goal: 1000,
    active: { today: active(1), last7: active(7), last30: active(30) },
    retention,
    uniqueBrowsers: Object.fromEntries(events.map((k) => [k, count(k)])),
    sessions: {
      startedDuels: tally("start"),
      completedDuels: tally("finish"),
      explicitExits: tally("leave"),
      immediateRematches: tally("rematch"),
    },
    referrals: {
      arrived: count("referred"),
      started: users.filter((a) => has(a, "referred") && has(a, "start"))
        .length,
      finished: users.filter((a) => has(a, "referred") && has(a, "finish"))
        .length,
    },
    midnight: {
      starters: count("midnightStart"),
      finishers: count("midnightFinish"),
      solvers: count("midnightWin"),
      attempts: tally("midnightFinish"),
      shared: count("midnightShare"),
      linkOpens: count("midnightOpen"),
      repeatDays: users.filter(
        (a) =>
          new Set(
            a.filter((r) => r.event === "midnightFinish").map((r) => r.day),
          ).size >= 2,
      ).length,
    },
    finalTurn: {
      copiers: count("lastCopy"),
      players: count("lastStart"),
      finishers: count("lastFinish"),
    },
    returnPlay: {
      tenFullDuelsOneDay: count("tenthDuel"),
      startedAfterDailyRewardLimit: count("postCap"),
    },
    eclipse: {
      markedWards: tally("omenWard"),
      correct: tally("omenHit"),
      masteryUnlocks: count("eclipseUnlock"),
      rivalSavers: count("saveRival"),
    },
    keepers: {
      chose: count("bind"),
      awakened: count("awaken"),
      wardAttempts: tally("ward"),
      wardHits: tally("hit"),
      bluffHosts: count("dare"),
      respondents: count("answer"),
      trial: count("tryfoil"),
      completedTrial: count("foilFinish"),
      unlockedWithSouls: count("foil"),
      triedAndUnlocked: users.filter(
        (a) => has(a, "foilFinish") && has(a, "foil"),
      ).length,
    },
    priceSurveyGBP399: {
      viewers: count("concept"),
      yes: count("yes"),
      maybe: count("maybe"),
      no: count("no"),
    },
  };
}
