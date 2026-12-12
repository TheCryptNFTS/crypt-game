import { Procession } from "./Theatre";
import React, { useState } from "react";
import { oracleArt, oracles } from "./oracles";
import { cards } from "./catalog";
import type { VaultState } from "./useVault";
import { art, chime } from "./visual";

export function OracleGallery({
  state,
  launch,
  god,
  sound,
}: {
  state: VaultState;
  launch: (mode: string, n: number) => void;
  god: number;
  sound: boolean;
}) {
  const [i, pick] = useState(god >= 145 && god <= 154 ? god - 145 : 0);
  const [film, screen] = useState(false);
  const { v, command, busy } = state;
  const [title, quote, story, hue] = oracles[i],
    id = 145 + i,
    c = cards[id],
    n = v.seals?.[i] || 0,
    on = v.illuminated?.includes(id);
  return (
    <section
      className="oracle-gallery"
      style={{ "--ink": hue } as React.CSSProperties}
    >
      <div className="sb-caption">
        Burial collection · {v.seals?.filter((k) => k === 3).length || 0} / 10
      </div>
      <div className="oracle-strip">
        {oracles.map(([, , , color], j) => (
          <button
            key={j}
            aria-pressed={i === j}
            aria-label={cards[j + 145].name}
            style={{ borderColor: i === j ? color : "transparent" }}
            onClick={() => {
              pick(j);
              chime(sound);
            }}
          >
            <img alt="" src={art(j + 180)} />
            {v.seals?.[j] === 3 && <b>✦</b>}
          </button>
        ))}
      </div>
      {film && (
        <button
          className="film-view"
          aria-label="Close cinematic"
          onClick={() => screen(false)}
        >
          <Procession id={id} sound={sound} done={() => screen(false)} />
        </button>
      )}
      <div className="oracle-panel" key={i}>
        <div className="oracle-plate">
          <img src={oracleArt(id)} alt={c.name + " Oracle illustration"} />
          <strong>{c.name}</strong>
        </div>
        <div>
          <h3>{title}</h3>
          <em>“{quote}”</em>
          <p>{story}</p>
          <button className="rk-link" onClick={() => screen(true)}>
            ▷ Play cinematic
          </button>
        </div>
      </div>
      <div className="oracle-progress">
        {[1, 2, 3].map((k) => (
          <span key={k} className={n >= k ? "lit" : ""}>
            ✦
          </span>
        ))}{" "}
        {n}/3 seals
      </div>
      {n === 3 && (
        <div className="sb-tile">
          <b>Eclipse mastery · {v.trials?.[i] || 0}/5</b>
          {v.trials?.[i] === 5 ? (
            <button
              className="rk-line"
              disabled={busy}
              onClick={() => command({ op: "honor", id })}
            >
              {v.honor === id ? "Remove title" : "Equip title · " + title}
            </button>
          ) : (
            <p>
              Win a Burial raid for one mark. Catch a return in that win for a
              second mark. Five marks earn the title “{title}” and one premium
              pack.
            </p>
          )}
        </div>
      )}
      {n === 3 ? (
        <button
          className="rk-line"
          disabled={busy}
          onClick={() => command({ op: "oracle", id })}
        >
          {on ? "Restore original art" : "Equip Oracle art"}
        </button>
      ) : (
        <p>
          Win three raids against {c.name} using Burial to unlock this
          illustration. Your card’s power stays the same.
        </p>
      )}
      <button
        className="rk-gold"
        disabled={busy}
        onClick={() => launch("God raid", i)}
      >
        Challenge {c.name} · {["Left", "Centre", "Right"][i % 3]} +3
      </button>
    </section>
  );
}
