// Local only. Always use an isolated disposable database and a child server.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const root = resolve(process.argv[2] || "release/Soulbound-Edition-Arena");
const dir = mkdtempSync(join(tmpdir(), "crypt-rehearsal-"));
const env = { ...process.env, CRYPT_DATA: dir, HOST: "127.0.0.1", PORT: "0" };
const proc = spawn(process.execPath, [join(root, "arena.cjs")], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  const ready = await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("server exited");
    }),
  ]);
  const port = String(ready[0]).match(/port: (\d+)/)[1];
  const url = "http://127.0.0.1:" + port;
  const html = await (await fetch(url)).text();
  assert(html.includes('id="root"'));
  let i = 0;
  const times = [];
  async function work() {
    while (i < 1000) {
      const key = (++i).toString(16).padStart(48, "0");
      for (const body of [
        { action: "soul", cmd: { op: "read" } },
        { action: "study", event: "join" },
        { action: "soul", cmd: { op: "open", rev: 0 } },
        { action: "study", event: "pack" },
        { action: "soul", cmd: { op: "done", rev: 1 } },
      ]) {
        const t = performance.now();
        const r = await fetch(url + "/api/reckoning", {
          method: "POST",
          body: JSON.stringify({ ...body, key }),
          headers: { "Content-Type": "application/json" },
        });
        const data = await r.json();
        assert(r.ok, data.error);
        if (body.cmd?.op === "open") assert.equal(data.v.sealed.length, 5);
        times.push(performance.now() - t);
      }
    }
  }
  const begin = performance.now();
  await Promise.all(Array.from({ length: 20 }, work));
  times.sort((a, b) => a - b);
  const report = JSON.parse(
    execFileSync(process.execPath, [join(root, "report.cjs")], { env }),
  );
  assert.equal(report.enrolled, 1000);
  assert.equal(report.uniqueBrowsers.pack, 1000);
  console.log({
    loopbackClients: 20,
    syntheticCollectors: 1000,
    responses: times.length,
    elapsedMs: Math.round(performance.now() - begin),
    p95Ms: Math.round(times[Math.floor(times.length * 0.95)]),
  });
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
