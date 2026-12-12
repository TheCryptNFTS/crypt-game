import React, { useState } from "react";
import {
  night,
  nightText,
  recentDays,
  type Notebook,
  type NightRecord,
} from "./nightBook";
import { asset, Icon } from "./visual";
import { lastTurn } from "./lastTurn";
import { places } from "./catalog";
import { scores } from "./engine";
import { track } from "./Research";
import { offline } from "./visual";

const short = (day: string) =>
  new Date(day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export function Midnight({
  day,
  book,
  start,
  full,
  best,
}: {
  day: string;
  book: Notebook;
  start: (day: string) => void;
  full: () => void;
  best?: number;
}) {
  const [selected, select] = useState(day);
  const days = recentDays(day);
  const chosen = night(selected)!;
  const d = React.useMemo(() => lastTurn(chosen.code).d, [chosen.code]);
  const r = book[selected],
    m = scores(d);
  const cleared = days.filter((x) => book[x]?.firstWin).length;
  return (
    <div className="mn">
      <div
        className="mn-sky"
        style={{
          backgroundImage:
            "linear-gradient(180deg,#08081211,#0c0916a3 38%,#0b0913 97%),url(" +
            asset("realm" + (chosen.index % 6) + ".webp") +
            ")",
        }}
      >
        <div className="mn-moon">
          <Icon name="moon" size={32} />
        </div>
        <small>
          {short(selected)} · {chosen.preset}
        </small>
        <h3>Midnight</h3>
        <p>One round left. Turn a loss into a win.</p>
      </div>
      <div className="mn-board" aria-label="Opening scores">
        {d.sites.map((s, l) => (
          <div key={l}>
            <b aria-label={"Rival " + m[1][l]}>{m[1][l]}</b>
            <span>{places[s][0]}</span>
            <b aria-label={"You " + m[0][l]}>{m[0][l]}</b>
          </div>
        ))}
      </div>
      <div className="mn-dates">
        {days.map((x, i) => (
          <button
            key={x}
            aria-label={
              "Select " + short(x) + (book[x]?.firstWin ? " · Solved" : "")
            }
            aria-pressed={x === selected}
            onClick={() => select(x)}
          >
            <small>
              {i === 6
                ? "Now"
                : new Date(x).toLocaleDateString("en-GB", {
                    weekday: "short",
                    timeZone: "UTC",
                  })}
            </small>
            <b>{book[x]?.firstWin ? "✓" : Number(x.slice(-2))}</b>
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {r?.firstWin
          ? "Won in " +
            r.firstWin +
            (r.firstWin === 1 ? " try" : " tries") +
            (r.assisted ? " with analysis" : "") +
            " · Best margin " +
            (r.best! > 0 ? "+" : "") +
            r.best
          : r?.tries
            ? r.tries +
              (r.tries === 1 ? " attempt" : " attempts") +
              " · Same hand on every try"
            : "Blue is yours. Both players have six energy."}
      </p>
      <button className="rk-gold" onClick={() => start(selected)}>
        {r?.firstWin ? "Replay" : r ? "Retry" : "Play"}{" "}
        {selected === day ? "today’s puzzle" : short(selected)}
      </button>
      <small>
        {cleared} of 7 solved on this device · Refreshes at 00:00 UTC
      </small>
      <button className="rk-line" onClick={full}>
        Daily Trial · Full duel{best != null ? " · Best " + best : ""}
      </button>
    </div>
  );
}
export function NightShare({
  day,
  record,
}: {
  day: string;
  record: NightRecord;
}) {
  const [note, set] = useState("");
  const text = nightText(
    day,
    record,
    offline ? "" : location.origin + location.pathname,
  );
  return (
    <div className="mn-share">
      <button
        onClick={async () => {
          if (navigator.share) {
            try {
              await navigator.share({ title: "The Crypt · Midnight", text });
              track("midnightShare");
              return;
            } catch (err) {
              if ((err as Error).name === "AbortError") return;
            }
          }
          try {
            await navigator.clipboard.writeText(text);
            set("Score copied");
            track("midnightShare");
          } catch {
            window.prompt("Copy your Midnight score", text);
          }
        }}
      >
        {note || "Share score · No spoilers"}
      </button>
    </div>
  );
}
