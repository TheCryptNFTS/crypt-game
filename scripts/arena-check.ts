import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { openArena } from "../server/vault-db";
import { Arena } from "../server/rooms";
import { deckFor } from "../src/reckoning/catalog";
import { report } from "../server/study";

const dir = mkdtempSync(join(tmpdir(), "oracle-test-"));
const day = 86400000,
  now = Date.UTC(2026, 11, 11);
const id = (i: number) => i.toString(16).padStart(48, "0");
try {
  const old = new Arena();
  const opened = old.handle(
    { key: id(1), action: "soul", cmd: { op: "open", rev: 0 } },
    now,
  );
  writeFileSync(join(dir, "arena.json"), JSON.stringify(old.snapshot()));
  let server = openArena(dir);
  const send = (i: number, op: string, x = {}) =>
    server.handle({ key: id(i), action: "soul", cmd: { op, ...x } }, now);
  assert.deepEqual(send(1, "read").v.sealed, opened.v.sealed);
  const decks = [0, 1, 2, 3, 4].map(deckFor);
  const backup = (rev: number) =>
    send(1, "backup", { decks, active: 3, rev }).backup;
  const first = backup(1),
    second = backup(2);
  assert.throws(() => send(2, "restore", { secret: first }));
  server.db.close();
  server = openArena(dir);
  const recovered = send(2, "restore", { secret: second });
  assert.equal(recovered.id, opened.id);
  assert.equal(recovered.library.active, 3);
  assert.equal(recovered.hasRecovery, false);
  assert.throws(() => send(3, "restore", { secret: second }));
  send(2, "done", { rev: recovered.rev });
  server.db.close();
  server = openArena(dir);
  assert.equal(send(1, "read").v.sealed.length, 0);
  assert.deepEqual(send(1, "read").v, send(2, "read").v);
  assert.throws(() => send(3, "restore", { secret: second }));
  const event = (i: number, event: string, d = 0) =>
    server.handle({ key: id(i), action: "study", event }, now + d * day);
  const totals = (d: number) =>
    report(
      server.db.prepare("SELECT * FROM study").all() as any,
      now + d * day,
    );
  assert.equal(event(1, "visit").enrolled, false);
  event(1, "join");
  event(1, "yes");
  event(1, "no");
  assert.equal(totals(0).priceSurveyGBP399.yes, 0);
  event(1, "erase");
  assert.equal(totals(0).enrolled, 0);
  const t = performance.now();
  for (let i = 10; i < 1010; i++) {
    send(i, "read");
    event(i, "join");
    event(i, "start");
    if (i % 3 === 0) event(i, "start", 1);
    if (i % 5 === 0) event(i, "start", 7);
    if (i % 10 === 0) event(i, "start", 28);
  }
  console.log(
    "1000 synthetic accounts, sequential save and study events (ms)",
    Math.round(performance.now() - t),
  );
  assert.throws(() => event(1010, "join"));
  assert.equal(totals(1).retention[0].percent, null);
  assert.deepEqual(
    totals(29).retention.map((x) => x.returned),
    [333, 200, 100, 0],
  );
  server.db.close();
  server = openArena(dir);
  assert.equal(Object.keys(server.arena.house.data.users).length, 1003);
  assert.equal(totals(29).enrolled, 1000);
  server.db.close();
  console.log(
    "Migration, single-use recovery, restart, opt-in, erasure and cohort checks passed.",
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
