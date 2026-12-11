import { DatabaseSync } from "node:sqlite";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { Arena } from "./rooms";
import { recordStudy } from "./study";
import { createHash } from "node:crypto";

// The arena owns the in-memory match state. One writer per persistent directory.
export function openArena(dir: string) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dir + "/crypt.sqlite");
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS shared (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS collectors (id TEXT PRIMARY KEY, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS study (participant TEXT, day TEXT, event TEXT, n INTEGER, PRIMARY KEY(participant,day,event));`);
  const shared = db.prepare("INSERT OR REPLACE INTO shared VALUES(1,?)");
  const put = db.prepare("INSERT OR REPLACE INTO collectors VALUES(?,?)");
  const previous = new Map<string, string>();
  let last = "";
  let failed = false;
  const arena: Arena = new Arena({}, () => {
    const { house, ...state } = arena.snapshot();
    const { users, ...rest } = house;
    const sharedState = JSON.stringify({ ...state, house: rest });
    const pending = new Map<string, string>();
    for (const id of arena.house.touched) {
      const body = JSON.stringify(users[id]);
      if (body !== previous.get(id)) pending.set(id, body);
    }
    if (sharedState !== last || pending.size) {
      try {
        db.exec("BEGIN IMMEDIATE");
        if (sharedState !== last) shared.run(sharedState);
        for (const [k, v] of pending) put.run(k, v);
        db.exec("COMMIT");
      } catch {
        failed = true;
        if (db.isTransaction) db.exec("ROLLBACK");
        throw Error("Arena storage unavailable. Restart after checking disk.");
      }
      for (const [k, v] of pending) previous.set(k, v);
      last = sharedState;
    }
    arena.house.touched.clear();
  });
  const row = db.prepare("SELECT body FROM shared WHERE id=1").get();
  if (row) {
    last = String(row.body);
    const snapshot = JSON.parse(last);
    snapshot.house.users = {};
    for (const r of db.prepare("SELECT * FROM collectors").iterate()) {
      snapshot.house.users[String(r.id)] = JSON.parse(String(r.body));
      previous.set(String(r.id), String(r.body));
    }
    arena.restore(snapshot);
  } else {
    const old = dir + "/arena.json",
      ratings = dir + "/ratings.json";
    if (existsSync(old)) arena.restore(JSON.parse(readFileSync(old, "utf8")));
    else if (existsSync(ratings))
      arena.ratings = JSON.parse(readFileSync(ratings, "utf8"));
    Object.keys(arena.house.data.users).forEach((k) =>
      arena.house.touched.add(k),
    );
    arena.save();
  }
  return {
    db,
    arena,
    handle(x: any, now = Date.now()) {
      if (failed) throw Error("Arena temporarily unavailable");
      if (x?.action === "study") {
        if (typeof x.key !== "string" || !/^[a-f0-9]{48}$/.test(x.key))
          throw Error("Missing collector");
        const participant = createHash("sha256")
          .update("oracle-study:" + x.key)
          .digest("hex");
        return recordStudy(db, participant, x.event, now);
      }
      return arena.handle(x, now);
    },
  };
}
