process.chdir(__dirname);

// scripts/backup.ts
var import_node_sqlite = require("node:sqlite");
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");
async function snapshot() {
  const root = (0, import_node_path.resolve)(process.env.CRYPT_DATA || "server/.data");
  const source = new import_node_sqlite.DatabaseSync((0, import_node_path.join)(root, "crypt.sqlite"), {
    readOnly: true
  });
  const output = (0, import_node_path.join)(root, "backups");
  (0, import_node_fs.mkdirSync)(output, { recursive: true, mode: 448 });
  const filename = (0, import_node_path.join)(
    (0, import_node_fs.mkdtempSync)(
      (0, import_node_path.join)(output, (/* @__PURE__ */ new Date()).toISOString().replace(/:/g, "-") + "-")
    ),
    "crypt.sqlite"
  );
  try {
    await (0, import_node_sqlite.backup)(source, filename);
  } finally {
    source.close();
  }
  (0, import_node_fs.chmodSync)(filename, 384);
  const copy = new import_node_sqlite.DatabaseSync(filename, { readOnly: true });
  try {
    if (copy.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok")
      throw Error("Snapshot failed integrity check");
    const row = copy.prepare("SELECT body FROM shared WHERE id=1").get();
    if (!JSON.parse(String(row?.body)).house) throw Error("Missing arena");
    let count = 0;
    for (const row2 of copy.prepare("SELECT body FROM collectors").iterate()) {
      if (!JSON.parse(String(row2.body)).v) throw Error("Missing vault");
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
