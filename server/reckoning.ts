import { createServer } from "node:http";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { resolve, extname, sep } from "node:path";
import { Arena } from "./rooms";
const dir = "server/.data",
  file = dir + "/ratings.json";
mkdirSync(dir, { recursive: true });
const ratings = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const state = dir + "/arena.json";
const arena: Arena = new Arena(ratings, () => {
  writeFileSync(state + ".tmp", JSON.stringify(arena.snapshot()), {
    mode: 0o600,
  });
  renameSync(state + ".tmp", state);
});
if (existsSync(state)) arena.restore(JSON.parse(readFileSync(state, "utf8")));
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
server.listen(
  Number(process.env.PORT || 4174),
  process.env.HOST || "127.0.0.1",
  () => console.log("Crypt ready", server.address()),
);
