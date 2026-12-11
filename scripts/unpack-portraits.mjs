// Keep the original AVIFs outside the application bundle. The browser only
// downloads portraits that are on screen and exports can use same-origin art.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const input = "assets/soulbound",
  output = "public/crypt-assets/portraits";
mkdirSync(output, { recursive: true });
const ids = new Set();
for (const f of readdirSync(input).filter((f) => f.endsWith(".json.gz"))) {
  for (const [id, data] of Object.entries(
    JSON.parse(gunzipSync(readFileSync(input + "/" + f)).toString()),
  )) {
    if (!/^\d{1,3}$/.test(id) || Number(id) >= 190 || ids.has(id))
      throw Error("Invalid portrait index");
    ids.add(id);
    writeFileSync(output + "/" + id + ".avif", Buffer.from(data, "base64"));
  }
}
if (ids.size !== 190) throw Error("Missing portrait");
