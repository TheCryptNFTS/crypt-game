import React from "react";
import { honours } from "./honors";
import type { Wallet } from "./soul";
export function TrophyCase({ v }: { v: Wallet }) {
  const items = honours(v),
    earned = items.filter((i) => i.earned),
    next = items
      .filter((i) => !i.earned)
      .sort((a, b) => b.count / b.target - a.count / a.target)[0];
  return (
    <section className="case">
      <small>
        Hall of honours · {earned.length} / {items.length}
      </small>
      <div className="seals">
        {items.map((x, i) => (
          <span
            key={x.name}
            className={x.earned ? "held" : ""}
            aria-label={x.name + (x.earned ? " earned" : " locked")}
          >
            {["◈", "♛", "✥", "☥", "✧"][i]}
          </span>
        ))}
      </div>
      {earned.length > 0 && (
        <strong>{earned.map((x) => x.name).join(" · ")}</strong>
      )}
      <details>
        <summary>
          {next
            ? next.rule + " · " + next.count + "/" + next.target
            : "All honours earned"}
        </summary>
        {items.map((x) => (
          <div key={x.name}>
            <b>
              {x.name} · {x.count}/{x.target}
            </b>
            <small>{x.rule}</small>
            <progress value={x.count} max={x.target} />
          </div>
        ))}
      </details>
    </section>
  );
}
