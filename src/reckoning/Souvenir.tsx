import { highlightScore } from "./score";
import { oracleArt } from "./oracles";
import { track } from "./Research";
import React, { useState, useContext } from "react";
import { art, asset, Wardrobe } from "./visual";
import { cards, places } from "./catalog";
import { challenge, grades, tones, type Pull } from "./soul";
import { type Frame } from "./expedition";
import { outcome } from "./engine";
export function link(deck: number[], id?: string, profile = false) {
  const code = challenge(deck);
  return location.protocol.startsWith("http")
    ? location.origin +
        location.pathname +
        "#deck=" +
        code +
        (id ? "&" + (profile ? "show" : "ref") + "=" + id : "")
    : code;
}
export async function copyText(s: string) {
  try {
    await navigator.clipboard.writeText(s);
    if (s.includes("#deck=")) track("copy");
  } catch {
    window.prompt("Copy this challenge", s);
  }
}
type Props = {
  last?: string;
  deck: number[];
  frames?: Frame[];
  pulls?: Pull[];
  title?: string;
  tag?: string;
};
async function picture(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}
function design(
  c: HTMLCanvasElement,
  images: Map<number, HTMLImageElement | null>,
  frames: Frame[],
  pulls: Pull[],
  title: string,
  code: string,
  user: string,
  time: number,
) {
  const g = c.getContext("2d")!,
    mid = 360,
    gold = "#ffd788";
  g.fillStyle = "#080813";
  g.fillRect(0, 0, 720, 1280);
  const sky = g.createRadialGradient(mid, 465, 0, mid, 465, 660);
  sky.addColorStop(0, "#553c69");
  sky.addColorStop(0.72, "#131322");
  sky.addColorStop(1, "#050710");
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1280);
  function type(
    text: string,
    y: number,
    size: number,
    color = gold,
    x = 360,
    max = 655,
    serif = false,
  ) {
    g.font =
      "bold " + size + "px " + (serif ? "Georgia,serif" : "Keeper,sans-serif");
    g.fillStyle = color;
    g.textAlign = "center";
    g.fillText(text, x, y, max);
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    fill = "#0c0d19",
  ) {
    g.beginPath();
    g.roundRect(x, y, w, h, 13);
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.stroke();
  }
  function portrait(
    id: number,
    x: number,
    y: number,
    w: number,
    h: number,
    col: string,
  ) {
    const im = images.get(id);
    box(x, y, w, h, col);
    if (im) {
      g.save();
      g.clip();
      const k = Math.max(w / im.width, h / im.height);
      g.drawImage(
        im,
        x + (w - im.width * k) / 2,
        y + (h - im.height * k) * 0.4,
        im.width * k,
        im.height * k,
      );
      g.restore();
      g.stroke();
    } else type(cards[id].name, y + h / 2, 18, col, x + w / 2, w - 8);
  }
  g.strokeStyle = "#b59965";
  g.strokeRect(21, 21, 678, 1238);
  for (let i = 0; i < 88; i++) {
    const y = (i * 97 - time * 95 + 1280) % 1280;
    g.fillStyle = i % 3 ? "#eeb86e77" : "#82e5ff88";
    g.fillRect((i * 277) % 710, y, 2 + (i % 3), 2 + (i % 3));
  }
  const logo = images.get(-1);
  if (logo) g.drawImage(logo, 190, 42, 340, 105);
  else type("THE CRYPT", 117, 52, gold, 360, 660, true);
  type("E C L I P S E", 175, 20, "#e4ba8b");
  if (frames.length) {
    const n = Math.min(
        frames.length - 1,
        Math.floor(time * (frames.length + 0.85)),
      ),
      f = frames[n],
      last = n === frames.length - 1;
    const r = outcome(f.m);
    type(
      last
        ? r > 0
          ? "Victory"
          : r < 0
            ? "Defeat"
            : "Stalemate"
        : "Round " + (7 - frames.length + n),
      262,
      63,
      "#fff2ce",
      360,
      630,
      true,
    );
    for (let l = 0; l < 3; l++) {
      const x = 146 + l * 214;
      box(x - 98, 307, 196, 687, f.m[0][l] > f.m[1][l] ? "#81dbf7" : "#9c7148");
      for (const j of [1, 0]) {
        const list = f.units[j][l],
          y = j ? 326 : 758;
        list.forEach((id, i) => {
          const played = !frames[n - 1]?.units[j][l].includes(id);
          const t = Math.min(
            1,
            Math.max(0, (time * (frames.length + 0.85) - n) * 3),
          );
          const left = x + (list.length === 1 ? -80 : -87 + (i % 2) * 90);
          const top = y + Math.floor(i / 2) * 110;
          const w = list.length === 1 ? 160 : 84,
            h = list.length === 1 ? 211 : 104;
          g.save();
          if (played && t < 1) {
            g.translate(left + w / 2, top + h / 2);
            g.scale(0.3 + 0.7 * Math.sin(t * Math.PI * 0.5), 0.72 + 0.28 * t);
            g.translate(-left - w / 2, -top - h / 2);
            g.shadowColor = j ? "#ff8469" : "#7ee3ff";
            g.shadowBlur = 32 * (1 - t);
          }
          portrait(id, left, top, w, h, played ? "#ffd992" : "#ae9162");
          g.restore();
        });
        type(
          String(f.m[j][l]),
          j ? 601 : 731,
          47,
          j ? "#ff937a" : "#8deaff",
          x,
        );
      }
      type(places[f.sites[l]]?.[0] || "Sealed", 655, 24, gold, x, 184, true);
    }
    if (last && f.returns?.length) {
      const rise =
        f.returns.find((s) => s.side === (f.ward != null ? 1 : 0)) ||
        f.returns[0];
      const k = Math.min(
        1,
        Math.max(0, (time * (frames.length + 0.85) - n) * 1.65),
      );
      if (time < 1 && k < 1) {
        g.save();
        g.globalAlpha = Math.sin(Math.PI * k);
        g.fillStyle = "#130920ee";
        g.fillRect(48, 305, 624, 690);
        g.translate(360, 632);
        for (let j = 0; j < 24; j++) {
          g.rotate(Math.PI / 12);
          g.strokeStyle = "#e6b1619e";
          g.strokeRect(-160, -160, 320, 320);
        }
        g.translate(-360, -632);
        portrait(rise.id, 245, 484 - 24 * k, 230, 314, gold);
        type(
          f.ward != null ? "WARD · +5" : "THE RETURN",
          396,
          39,
          gold,
          360,
          560,
          true,
        );
        type(cards[rise.id].name, 864, 48, "#fff0c7", 360, 550, true);
        g.restore();
      }
      type(
        f.ward != null
          ? "Ward caught the return · +5 on " +
              ["left", "centre", "right"][f.ward]
          : cards[rise.id].name + " returned to " + places[f.sites[rise.to]][0],
        1099,
        25,
        "#e2baff",
        360,
        625,
        true,
      );
    }
    type(
      user +
        "   /   " +
        f.m[0].filter((n, i) => n > f.m[1][i]).length +
        " – " +
        f.m[1].filter((n, i) => n > f.m[0][i]).length +
        " Crypts",
      1054,
      30,
      "#f9f0d9",
    );
  } else {
    const pick =
      pulls[Math.min(pulls.length - 1, Math.floor(time * pulls.length))];
    const color = tones[pick.t] || gold;
    type(title || "Unearthed", 244, 49, gold, 360, 620, true);
    g.save();
    g.translate(360, 568);
    g.rotate(Math.sin(time * 6.28) * 0.07);
    g.shadowColor = color;
    g.shadowBlur = 38;
    portrait(pick.id, -204, -285, 408, 570, color);
    g.restore();
    type(cards[pick.id].name, 919, 56, "#fff4d9", 360, 632, true);
    type(
      (grades[pick.t] || "Standard").toUpperCase() + "   ✦   " + user,
      973,
      26,
      color,
    );
    pulls
      .slice(0, 5)
      .forEach(({ id, t }, i) =>
        portrait(
          id,
          330 + (i - (Math.min(5, pulls.length) - 1) / 2) * 78,
          1001,
          60,
          73,
          tones[t],
        ),
      );
  }
  type("Can you beat my deck?", 1154, 34, gold, 360, 630, true);
  type(code, 1213, 26, "#c5c6d2");
}
export function ExportArt({
  last,
  deck,
  frames = [],
  pulls = [],
  title,
  tag,
}: Props) {
  const v = useContext(Wardrobe),
    [note, say] = useState(""),
    [busy, set] = useState(false),
    [file, offer] = useState<File>();
  const code = challenge(deck),
    url = link(deck, tag);
  const [music, setMusic] = useState(true);
  const video =
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function";
  async function make(movie: boolean) {
    set(true);
    offer(undefined);
    say(movie ? "Recording your highlight…" : "Preparing image…");
    let stream: MediaStream | undefined;
    let ac: AudioContext | undefined;
    try {
      if (movie && music && window.AudioContext) {
        try {
          ac = new AudioContext();
          await ac.resume();
        } catch {
          void ac?.close();
          ac = undefined;
        }
      }
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      const ids = Array.from(
        new Set([
          -1,
          ...frames.flatMap((f) => f.units.flat(2)),
          ...pulls.map((q) => q.id),
        ]),
      );
      const pictures = await Promise.all(
        ids.map((i) =>
          picture(
            i < 0
              ? asset("relic/signature.png")
              : title === "My showcase" && v?.illuminated?.includes(i)
                ? oracleArt(i)
                : art(cards[i].art),
          ),
        ),
      );
      const images = new Map(ids.map((id, i) => [id, pictures[i]]));
      const paint = (t: number) =>
        design(
          c,
          images,
          frames,
          pulls,
          title || "",
          code,
          v?.name || "Gravekeeper",
          t,
        );
      let blob: Blob;
      if (movie) {
        stream = c.captureStream(30);
        const mimeType = [
          ...(ac
            ? [
                "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
                "video/webm;codecs=vp8,opus",
              ]
            : []),
          "video/mp4;codecs=avc1.42E01F",
          "video/webm;codecs=vp8",
          "video/webm",
          "video/mp4",
        ].find((t) => MediaRecorder.isTypeSupported(t));
        const dest = ac?.createMediaStreamDestination();
        if (dest) stream.addTrack(dest.stream.getAudioTracks()[0]);
        const rec = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 4000000,
        });
        const chunks: Blob[] = [];
        const done = new Promise<Blob>((ok, fail) => {
          rec.ondataavailable = (e) => chunks.push(e.data);
          rec.onstop = () =>
            ok(new Blob(chunks, { type: rec.mimeType.split(";")[0] }));
          rec.onerror = fail;
        });
        paint(0);
        rec.start();
        const start = performance.now(),
          duration = frames.length ? 8500 : 6200;
        const final = frames[frames.length - 1];
        if (ac && dest)
          highlightScore(
            ac,
            dest,
            duration / 1000,
            !final || outcome(final.m) > 0,
            final?.ward != null,
          );
        await new Promise<void>((ok) => {
          function animate() {
            const t = Math.min(1, (performance.now() - start) / duration);
            paint(t);
            if (t < 1) requestAnimationFrame(animate);
            else ok();
          }
          animate();
        });
        rec.stop();
        blob = await done;
      } else {
        paint(1);
        blob = await new Promise<Blob>((ok, fail) =>
          c.toBlob((b) => (b ? ok(b) : fail())),
        );
      }
      if (!blob.size) throw Error();
      offer(
        new File(
          [blob],
          "Crypt-Reckoning." +
            (movie ? (blob.type.includes("mp4") ? "mp4" : "webm") : "png"),
          { type: blob.type },
        ),
      );
      track("export");
      say("Your highlight is ready");
    } catch {
      say("Export unavailable here. Try an image or copy your challenge.");
    } finally {
      void ac?.close();
      stream?.getTracks().forEach((t) => t.stop());
      set(false);
    }
  }
  return (
    <div className="sb-export">
      {video && window.AudioContext && (
        <label className="score-switch">
          <input
            type="checkbox"
            checked={music}
            onChange={(e) => setMusic(e.target.checked)}
          />
          Include original music in clip
        </label>
      )}
      <div className="rk-chips">
        <button disabled={busy} onClick={() => make(false)}>
          Make image
        </button>
        {video && (
          <button disabled={busy} onClick={() => make(true)}>
            Make clip
          </button>
        )}
        <button
          onClick={async () => {
            await copyText(url);
            say("Challenge copied");
          }}
        >
          Copy challenge
        </button>
      </div>
      {note && <small role="status">{note}</small>}
      {file && (
        <div className="rk-chips">
          <button
            onClick={() => {
              const a = document.createElement("a");
              a.download = file.name;
              a.href = URL.createObjectURL(file);
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            }}
          >
            Save {file.name.split(".").pop()?.toUpperCase()}
          </button>
          {navigator.canShare?.({ files: [file] }) && (
            <button
              onClick={() =>
                navigator
                  .share({
                    files: [file],
                    text: last
                      ? "One turn left. Can you beat my result? " + last
                      : "The Crypt · Challenge my deck " + url,
                  })
                  .then(() => track("share"))
                  .catch(() => {})
              }
            >
              Share
            </button>
          )}
        </div>
      )}
    </div>
  );
}
