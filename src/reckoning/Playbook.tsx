import React, { useState } from "react";
import { art, asset, textOf } from "./visual";
import {
  archetype,
  cards,
  factions,
  colours,
  leaders,
  passives,
  schools,
  validDeck,
} from "./catalog";
import { Modal } from "./Battle";
import { tactics } from "./tactics";
import "./playbook.css";

export function Playbook({
  draft,
  close,
  load,
  test,
}: {
  draft: number[];
  close: () => void;
  load: (ids: number[]) => void;
  test: (rival: number) => void;
}) {
  const [index, choose] = useState(() => {
    const same = schools
      .flat()
      .findIndex(
        (_, i) => archetype(Math.floor(i / 3), i % 3).join() === draft.join(),
      );
    return same >= 0 ? same : (cards[draft[0]]?.f ?? 0) * 3;
  });
  const [detail, inspect] = useState(-1);
  const f = Math.floor(index / 3),
    style = tactics[index],
    name = schools[f][index % 3],
    deck = archetype(f, index % 3);
  function select(i: number) {
    choose(i);
    inspect(-1);
  }
  const canTest = validDeck(draft);
  return (
    <Modal title="Deck library" close={close}>
      <div
        className="pb"
        style={{ "--tone": colours[f] } as React.CSSProperties}
      >
        <div className="pb-tabs">
          {factions.map((n, i) => (
            <button
              key={n}
              aria-pressed={i === f}
              onClick={() => select(i * 3)}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="pb-tabs pb-sets">
          {schools[f].map((n, i) => (
            <button
              key={n}
              aria-pressed={i === index % 3}
              onClick={() => select(f * 3 + i)}
            >
              {n}
            </button>
          ))}
        </div>
        <div
          className="pb-banner"
          style={{
            backgroundImage:
              "linear-gradient(0deg,#0c0b14 2%,#08071655 88%),url(" +
              asset("realm" + f + ".webp") +
              ")",
          }}
        >
          <small>
            {leaders[f]} · {style.style}
          </small>
          <h3>{name}</h3>
          <div className="pb-trio">
            {style.key.map((id) => (
              <button
                key={id}
                aria-pressed={id === detail}
                onClick={() => inspect(detail === id ? -1 : id)}
              >
                <img alt="" src={art(cards[id].art)} />
                <span>{cards[id].name}</span>
              </button>
            ))}
          </div>
        </div>
        <p aria-live="polite">
          {detail < 0 ? (
            style.plan
          ) : (
            <>
              <strong>
                {cards[detail].name} · {cards[detail].cost} energy ·{" "}
                {cards[detail].power} power
              </strong>
              <br />
              {textOf(detail)}
            </>
          )}
        </p>
        <small>{passives[f]}</small>
        <details key={index}>
          <summary>Inspect all 12 cards</summary>
          {deck.map((id) => (
            <button key={id} onClick={() => inspect(id === detail ? -1 : id)}>
              <b>{cards[id].cost}</b> {cards[id].name}
              <span>{cards[id].power} power</span>
              {detail === id && <small>{textOf(id)}</small>}
            </button>
          ))}
        </details>
        <button className="rk-gold" onClick={() => load(deck)}>
          Load {name} into editor
        </button>
        <button
          className="rk-line"
          disabled={!canTest}
          onClick={() => test(index)}
        >
          Test my draft against {name}
        </button>
        <small>
          {canTest
            ? "Practice only · Your equipped deck stays saved"
            : "Complete your draft to practise against this deck."}
        </small>
      </div>
    </Modal>
  );
}
