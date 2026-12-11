import React, { useState } from "react";
import { legends, keeperDeck } from "./lineage";
import { keysLeft, awakenedArt } from "./soul";
import { cards } from "./catalog";
import { Filigree, KeeperArt, chime, textOf, keeperSound } from "./visual";
import type { VaultState } from "./useVault";
import type { Profile } from "./progress";
import { track } from "./Research";
import { announce } from "./Theatre";

export function KeeperCard({ i, asc = false }: { i: number; asc?: boolean }) {
  const [id, name, title, hue] = legends[i];
  return (
    <div
      className={"kc-card" + (asc ? " asc" : "")}
      style={{ "--ink": hue } as React.CSSProperties}
    >
      <KeeperArt i={i} asc={asc} />
      <Filigree />
      <span className="kc-star">✦</span>
      <div>
        <small>{asc ? "Crown" : title}</small>
        <b>{name}</b>
        <span>THE CRYPT · {String(i + 1).padStart(2, "0")} / 12</span>
      </div>
    </div>
  );
}
export function Keepers({
  store,
  p,
  first,
  play,
  lesson,
  close,
  initial,
  onChange,
}: {
  onChange: () => void;
  store: VaultState;
  p: Profile;
  first: boolean;
  play: (d: number[]) => void;
  lesson: () => void;
  close: () => void;
  initial: number;
}) {
  const { v, busy, command } = store;
  const [i, select] = useState(initial),
    [other, flip] = useState(false),
    [reward, setReward] = useState("");
  const [id, name, title, hue, quote, story, ending, , pitch] = legends[i];
  const owned = v.bound?.includes(i),
    asc = v.awakened?.includes(i),
    worn = awakenedArt(v, i),
    show = other ? !worn : worn,
    keys = keysLeft(v),
    crowns = (v.crowns?.length || 0) - (v.awakened?.length || 0);
  function choose(j: number) {
    select(j);
    flip(false);
    setReward("");
    keeperSound(j, p.sound);
    if (p.sound && p.voice) announce(legends[j][4], legends[j][8]);
  }
  async function change(op: string) {
    const r = await command({ op, id: i });
    if (!r) return;
    onChange();
    flip(false);
    setReward(
      op === "awaken"
        ? ending
        : op === "bind"
          ? name + " · Etched edition unlocked."
          : op === "classicArt"
            ? "Original portraits restored."
            : name + " featured on home.",
    );
    if (op === "bind" || op === "awaken") {
      track(op);
      chime(p.sound, "unearth");
    }
  }
  return (
    <section className="kc" style={{ "--ink": hue } as React.CSSProperties}>
      <div className="kc-head">
        <button onClick={close}>‹ Home</button>
        <b>{v.bound?.length || 0} / 12 etchings</b>
        <span>
          {keys} {keys === 1 ? "key" : "keys"} · {crowns} ♛
        </span>
      </div>
      <div className="kc-body">
        <div className="kc-art">
          <button
            aria-label="Previous card"
            onClick={() => choose((i + 11) % 12)}
          >
            ‹
          </button>
          <button
            className="kc-flip"
            aria-label="Preview alternate illustration"
            onClick={() => {
              flip(!other);
              chime(p.sound);
            }}
          >
            <KeeperCard key={i + ":" + show} i={i} asc={show} />
          </button>
          <button aria-label="Next card" onClick={() => choose((i + 1) % 12)}>
            ›
          </button>
        </div>
        <div className="kc-info">
          <div className="sb-caption">
            {show ? (asc ? "Crown" : "Crown · preview") : title}
          </div>
          <h2>{name}</h2>
          <button
            className="kc-quote"
            onClick={() => {
              keeperSound(i, p.sound);
              if (p.sound) announce(quote, pitch);
            }}
          >
            “{quote}” {p.sound ? "♫" : ""}
          </button>
          <p>{show && asc ? ending : story}</p>
          <div className="kc-line">
            {cards[id].name} · {cards[id].cost} energy · {cards[id].power} power
            <br />
            {textOf(id)}
          </div>
          {reward && (
            <p role="status" className="kc-status">
              {reward}
            </p>
          )}
          {store.error && <p role="alert">{store.error}</p>}
          {!owned ? (
            <>
              <button
                className="rk-gold"
                disabled={busy || keys < 1}
                onClick={() => change("bind")}
              >
                {keys
                  ? first
                    ? "Choose " + name + " · Free"
                    : "Unlock " + name + " · 1 key"
                  : "Next key in " + (20 - (v.count % 20)) + " duels"}
              </button>
              {first && (
                <small>
                  {show ? "Crown preview only. " : ""}Choose one free etched
                  edition. Earn the others by playing. All battle abilities are
                  available now.
                </small>
              )}
            </>
          ) : (
            <>
              <button
                className="rk-gold"
                disabled={busy}
                onClick={() => play(keeperDeck(i))}
              >
                Try the {name} deck
              </button>
              {(v.guide !== i || p.preferCards) && (
                <button
                  className="rk-line"
                  disabled={busy}
                  onClick={() => change("guide")}
                >
                  Feature {name} on home
                </button>
              )}
              {asc ? (
                <button
                  className="rk-line"
                  onClick={() => change("revert")}
                  disabled={busy}
                >
                  Equip {worn ? "etched" : "Crown"} portrait
                </button>
              ) : (
                crowns > 0 && (
                  <button
                    className="rk-line"
                    disabled={busy}
                    onClick={() => change("awaken")}
                  >
                    Unlock alternate art · 1 Crown
                  </button>
                )
              )}
            </>
          )}
          <button className="rk-link" onClick={() => flip(!other)}>
            Preview {show ? "etched" : "Crown"} art
          </button>
          {owned && (
            <button className="rk-link" onClick={lesson}>
              Learn Burial & Ward
            </button>
          )}
        </div>
      </div>
      <div className="kc-list">
        {legends.map((x, k) => (
          <button
            key={k}
            aria-pressed={i === k}
            aria-label={x[1]}
            onClick={() => choose(k)}
          >
            <KeeperArt i={k} asc={awakenedArt(v, k)} />
            <span>
              {v.awakened?.includes(k) ? "♛" : v.bound?.includes(k) ? "✦" : ""}
            </span>
          </button>
        ))}
      </div>
      <details>
        <summary>
          Crown collection · {v.awakened?.length || 0}/12 unlocked
        </summary>
        <p>
          Earn one key every 20 eligible duels until you have all twelve. Spend
          each key on any card in this set. The frame appears on your card in
          play.
        </p>
        <p>
          Earn a Crown at 500 DeadPoints each calendar month. A Crown unlocks a
          second illustration and the final chapter of that card’s story. Crowns
          stay with you. Missed months never reset your collection.
        </p>
        <progress value={Math.min(v.dp, 500)} max={500} />
        <p>
          {v.crowns?.includes(v.season)
            ? "Crown earned this month"
            : v.dp + " / 500 DP this month"}{" "}
          · {v.crowns?.length || 0} / 12 Crowns earned
        </p>
        <p>Trying a deck starts a solo duel. Your equipped deck stays saved.</p>
        {v.guide != null && (
          <button
            className="rk-line"
            disabled={busy}
            onClick={() => change("classicArt")}
          >
            Use classic portraits
          </button>
        )}
      </details>
    </section>
  );
}
