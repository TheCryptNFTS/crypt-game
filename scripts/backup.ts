import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, mkdtempSync, chmodSync } from "node:fs";
import { resolve, join } from "node:path";
async function snapshot() {
  const root = resolve(process.env.CRYPT_DATA || "server/.data");
  const source = new DatabaseSync(join(root, "crypt.sqlite"), {
    readOnly: true,
  });
  const output = join(root, "backups");
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const filename = join(
    mkdtempSync(
      join(output, new Date().toISOString().replace(/:/g, "-") + "-"),
    ),
    "crypt.sqlite",
  );
  try {
    await backup(source, filename);
  } finally {
    source.close();
  }
  chmodSync(filename, 0o600);
  const copy = new DatabaseSync(filename, { readOnly: true });
  try {
    if (copy.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok")
      throw Error("Snapshot failed integrity check");
    const row = copy.prepare("SELECT body FROM shared WHERE id=1").get();
    if (!JSON.parse(String(row?.body)).house) throw Error("Missing arena");
    let count = 0;
    for (const row of copy.prepare("SELECT body FROM collectors").iterate()) {
      if (!JSON.parse(String(row.body)).v) throw Error("Missing vault");
      count++;
    }
    console.log("Verified", count, "vaults at", filename);
  } finally {
    copy.close();
  }
}
snapshot().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
