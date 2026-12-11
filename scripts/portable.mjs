// Bundle the same entry and portraits as the hosted playtest, without a server.
import { build } from "esbuild";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  cpSync,
} from "node:fs";
import "./unpack-portraits.mjs";
const out = process.argv[2] || "release";
mkdirSync(out, { recursive: true });
const result = await build({
  stdin: {
    contents: `import React from 'react'
 import {createRoot} from 'react-dom/client'
 import Reckoning from './src/reckoning/Reckoning'
 createRoot(document.getElementById('root')).render(<Reckoning/>)`,
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  platform: "browser",
  format: "iife",
  external: ["/fonts/*"],
  write: false,
  outfile: "offline.js",
});
function data(path) {
  const type = {
    avif: "image/avif",
    png: "image/png",
    jpg: "image/jpeg",
    mp4: "video/mp4",
    woff2: "font/woff2",
    webp: "image/webp",
  }[path.split(".").at(-1)];
  if (!type) throw Error(path);
  return (
    "data:" +
    type +
    ";base64," +
    readFileSync("public/" + path).toString("base64")
  );
}
const files = {};
for (let i = 0; i < 190; i++)
  files[i] = data("crypt-assets/portraits/" + i + ".avif");
for (const f of [
  "gold-sovereignty-district.jpg",
  "the-crypt-entrance.jpg",
  "card-back.jpg",
  "bound.webp",
  "ascended.webp",
  "wc-victory.jpg",
  "wc-defeat.jpg",
  "title-hero-loop.mp4",
  ...readdirSync("public/crypt-assets").filter((f) =>
    /^(battlefield-.*jpg|sigil-.*png)$/.test(f),
  ),
  ...readdirSync("public/crypt-assets/relic").map((f) => "relic/" + f),
])
  files[f] = data("crypt-assets/" + f);
let css = result.outputFiles.find((f) => f.path.endsWith(".css")).text;
for (const f of ["satoshi-500.woff2", "satoshi-700.woff2"])
  css = css.replaceAll("/fonts/" + f, data("fonts/" + f));
const js = result.outputFiles
  .find((f) => f.path.endsWith(".js"))
  .text.replaceAll("</script", "<\\/script");
writeFileSync(
  out + "/Crypt-Keepers.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>The Crypt · Keepers</title><style>body{margin:0;background:#080b10}${css}</style><div id="root"></div><script>globalThis.cryptFiles=${JSON.stringify(files)};${js}</script></html>`,
);
const dir = out + "/Keepers-Arena";
mkdirSync(dir, { recursive: true });
cpSync("dist", dir + "/dist", { recursive: true });
cpSync("SOULBOUND.md", dir + "/SOULBOUND.md");
for (const [entry, name] of [
  ["server/reckoning.ts", "arena"],
  ["scripts/study-report.ts", "report"],
  ["scripts/backup.ts", "backup"],
]) {
  await build({
    entryPoints: [entry],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile: dir + "/" + name + ".cjs",
    banner: { js: "process.chdir(__dirname);" },
  });
}
writeFileSync(
  dir + "/START.txt",
  `The Crypt · Keepers
Use Node.js 24 and extract the full folder. No npm install is needed for this build.
From this directory run

    node arena.cjs

Open http://127.0.0.1:4174/#playtest=1 in a browser. This address is local to your machine.
To see aggregate playtest results from a second terminal run

    node report.cjs

Stop with Ctrl+C. Keep server/.data private. Run node backup.cjs for a verified live snapshot.
For a new release, keep your data directory and replace the compiled files.
See SOULBOUND.md for hosting, study instructions, upgrade steps and limitations.
`,
);
