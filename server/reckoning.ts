import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { openArena } from "./vault-db";
process.umask(0o077);
const directory = process.env.CRYPT_DATA || "server/.data";
mkdirSync(directory, { recursive: true, mode: 0o700 });
// Keep a separate reservation for the lifetime of this process. Readers may still back up the live database.
const lease = new DatabaseSync(resolve(directory, "writer.sqlite"));
try {
  lease.exec("BEGIN IMMEDIATE");
} catch {
  throw Error(
    "Cannot reserve this Arena directory. Check for a running server.",
  );
}
const arena = openArena(directory);

const root = resolve("dist");
const types: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".mp4": "video/mp4",
};
export const server = createServer(async (req, res) => {
  const path = new URL(req.url || "/", "http://local").pathname;
  if (path === "/api/reckoning" && req.method === "POST") {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (!req.headers["content-type"]?.startsWith("application/json"))
        throw Error("JSON required");
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 4096) throw Error("Request too long");
      }
      res.end(JSON.stringify(arena.handle(JSON.parse(body))));
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: e instanceof Error ? e.message : "Invalid request",
        }),
      );
    }
    return;
  }
  const target = resolve(root, "." + path);
  if (!target.startsWith(root + sep) && target !== root) {
    res.writeHead(404).end();
    return;
  }
  const f =
    existsSync(target) && statSync(target).isFile()
      ? target
      : root + "/index.html";
  if (!existsSync(f)) {
    res.writeHead(503).end("Build first");
    return;
  }
  res.setHeader(
    "Content-Type",
    types[extname(f)] || "application/octet-stream",
  );
  createReadStream(f)
    .on("error", () => res.end())
    .pipe(res);
});
server.once("close", () => {
  arena.db.close();
  lease.close();
});
for (const signal of ["SIGTERM", "SIGINT"] as const)
  process.once(signal, () => server.close());
server.listen(
  Number(process.env.PORT || 4174),
  process.env.HOST || "127.0.0.1",
  () => console.log("Crypt ready", server.address()),
);
