import { TrophyCase } from "./TrophyCase";
import React, { useState, useEffect } from "react";
import { track } from "./Research";
import { oracles } from "./oracles";
import { cards } from "./catalog";
import { Face } from "./visual";
import { copyText, ExportArt, link } from "./Souvenir";
import { grades, orders, decode, challenge, countOf } from "./soul";
import type { VaultState } from "./useVault";
import type { Profile } from "./progress";
export function Rivals({
  state,
  deck,
  launch,
  p,
  update,
}: {
  state: VaultState;
  deck: number[];
  launch: (mode: string, n?: number, d?: number[], host?: string) => void;
  p: Profile;
  update: (q: Partial<Profile>) => void;
}) {
  const { v, id, command, busy } = state;
  const hash = new URLSearchParams(location.hash.slice(1));
  const [who, nick] = useState(v.name),
    [open, publish] = useState(v.published),
    [input, type] = useState(hash.get("deck") || ""),
    [note, say] = useState(""),
    [town, load] = useState<any>(),
    [pin, setPin] = useState(""),
    [code, edit] = useState(""),
    [lookup, find] = useState(hash.get("show") || ""),
    [spare, choose] = useState(""),
    [want, ask] = useState(0);
  const parsed = decode(
    input.toUpperCase().trim().split("DECK=").pop()!.split("&")[0],
  );
  const spares = Object.entries(v.copies).filter(([k, n]) => n > 1);
  const [item, t] = (spare || spares[0]?.[0] || "").split("-").map(Number);
  const ref = hash.get("ref");
  const [host, showCup] = useState(hash.get("cup") || id || "");
  const invite = { dare: hash.get("dare"), seal: hash.get("seal") };
  const [copied, markCopied] = useState(false);
  const [tell, setTell] = useState(0),
    [hidden, hide] = useState<number>(),
    [guess, pick] = useState<number>(),
    [again, reset] = useState(false);
  const side = (n: number) => (n === 0 ? "left" : "right");
  async function play(n: number, answer: boolean) {
    if (!id) {
      if (answer) pick(n);
      else hide(n);
      return;
    }
    const op = answer ? "answer" : "dare";
    const res = await command({ ...invite, op, to: n, tell, pick: n });
    if (res) {
      track(op);
      markCopied(false);
      reset(false);
      say("");
      await refresh();
    }
  }
  const b = id
    ? town?.bluff
    : hidden == null
      ? undefined
      : { tell, pick: guess, to: hidden };
  const mine = town?.mine;
  async function refresh(q = lookup, h = host) {
    const r = await command({
      op: "town",
      ...invite,
      host: h,
      lookup: q.toUpperCase(),
    });
    if (r) load(r);
  }
  useEffect(() => {
    if (id) void refresh();
  }, [id]);
  async function perform(c: any) {
    const r = await command(c);
    if (r) await refresh();
  }
  async function copy(s: string) {
    await copyText(s);
    say("Copied");
  }
  return (
    <>
      <section className="sb-tile bluff">
        <div className="sb-caption">
          Burial bluff · {id ? "24-hour challenge" : "Pass & play"}
        </div>
        <h3>Predict the return</h3>
        {b && (
          <>
            <p>Echo left the centre. “I’ll come back on the {side(b.tell)}.”</p>
            {b.pick != null ? (
              <>
                <b>
                  {b.pick === b.to
                    ? "Correct. A Ward would earn +5 in a duel."
                    : "Miss."}{" "}
                  Echo returned on the {side(b.to)}.
                </b>
                {!id && (
                  <button
                    className="rk-line"
                    onClick={() => {
                      pick(undefined);
                      hide(undefined);
                    }}
                  >
                    Swap roles
                  </button>
                )}
              </>
            ) : b.full ? (
              <p>Challenge full.</p>
            ) : (
              <>
                <p>
                  {!id ? "Hand over the device. " : ""}Which side will you Ward?
                </p>
                <div className="rk-chips">
                  {[0, 2].map((n) => (
                    <button
                      key={n}
                      disabled={busy}
                      onClick={() => play(n, true)}
                    >
                      Ward {side(n)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {id && invite.dare && town && !b && invite.dare !== id && (
          <p>Challenge expired or unavailable.</p>
        )}
        {mine && !again ? (
          <>
            <p>
              {mine.hits} correct out of {mine.total} guesses · Ends{" "}
              {new Date(mine.until).toLocaleString()}
            </p>
            <button
              className="rk-gold"
              onClick={async () => {
                await copyText(
                  location.origin +
                    location.pathname +
                    "#dare=" +
                    id +
                    "&seal=" +
                    mine.seal,
                );
                markCopied(true);
                track("copy");
              }}
            >
              {copied ? "Copied" : "Copy bluff link"}
            </button>
            <button className="rk-link" onClick={() => refresh()}>
              Refresh score
            </button>
            <button className="rk-link" onClick={() => reset(true)}>
              Replace link
            </button>
          </>
        ) : (
          (!b || (b.pick != null && id)) && (
            <>
              <p>
                {b ? "Bluff them back. " : ""}Choose the clue, then hide Echo.{" "}
                {id
                  ? "One guess per account. A new challenge replaces your old link."
                  : "Let a friend try to read your bluff."}
              </p>
              <div className="rk-chips">
                {[0, 2].map((n) => (
                  <button
                    key={n}
                    className={tell === n ? "on" : ""}
                    onClick={() => setTell(n)}
                  >
                    Say {side(n)}
                  </button>
                ))}
              </div>
              <div className="rk-chips">
                {[0, 2].map((n) => (
                  <button
                    key={n}
                    disabled={busy}
                    onClick={() => play(n, false)}
                  >
                    Hide {side(n)}
                  </button>
                ))}
              </div>
              {again && (
                <button className="rk-link" onClick={() => reset(false)}>
                  Cancel
                </button>
              )}
            </>
          )
        )}
      </section>
      <section className="sb-tile">
        <div className="sb-caption">
          {id ? "Arena · " + id : "Local collector"}
        </div>
        <h3>{v.name}</h3>
        <TrophyCase v={v} />
        <small>
          {v.career} lifetime DP · {v.gods.length} Gods defeated ·{" "}
          {Object.keys(v.wear).length}/155 discovered
        </small>
        <div className="pins">
          {v.display.map((i) => (
            <Face key={i} id={i} />
          ))}
        </div>
        {v.display.length > 0 && (
          <ExportArt
            tag={id}
            deck={deck}
            title="My showcase"
            pulls={v.display.map((i) => ({ id: i, t: v.wear[i] }))}
          />
        )}
        <input
          aria-label="Collector name"
          value={who}
          maxLength={18}
          onChange={(e) => nick(e.target.value)}
        />
        {id && (
          <label>
            <input
              type="checkbox"
              checked={open}
              onChange={(e) => publish(e.target.checked)}
            />{" "}
            Publish my profile, honours, showcase, stats and equipped deck to
            the arena
          </label>
        )}
        <button
          className="rk-line"
          disabled={busy}
          onClick={async () => {
            if (await command({ op: "identity", name: who, on: open, deck }))
              say("Profile saved");
          }}
        >
          Save profile
        </button>
        {id && v.published && (
          <button
            className="rk-link"
            onClick={() =>
              copy(location.origin + location.pathname + "#show=" + id)
            }
          >
            Copy public profile link
          </button>
        )}
        <small role="status">{note}</small>
      </section>
      <h3>Challenge my deck</h3>
      <p>
        Send the code to a friend. They can play your deck against their own,
        with AI taking your seat.
      </p>
      <button className="sb-code" onClick={() => copy(challenge(deck))}>
        {challenge(deck)}
      </button>
      <button className="rk-line" onClick={() => copy(link(deck, id))}>
        {location.protocol.startsWith("http")
          ? "Copy challenge link"
          : "Copy deck code"}
      </button>
      <input
        value={input}
        onChange={(e) => type(e.target.value)}
        aria-label="Rival deck"
        placeholder="Paste a deck code or challenge link"
      />
      {input && !parsed && <p>That code does not contain a legal deck.</p>}
      {parsed && (
        <>
          <div className="miniDeck">
            {parsed.map((i) => (
              <Face key={i} id={i} edition={-1} />
            ))}
          </div>
          <button
            className="rk-gold"
            disabled={busy}
            onClick={() => launch("Challenge", 0, parsed)}
          >
            Battle this deck
          </button>
        </>
      )}
      {p.records.length > 0 && (
        <details>
          <summary>Share a saved duel</summary>
          {p.records.map((r, i) => (
            <div key={i}>
              <h3>
                {r.mode} ·{" "}
                {r.result > 0 ? "Win" : r.result < 0 ? "Loss" : "Draw"}
              </h3>
              {r.turnCode && (
                <button
                  className="rk-line"
                  onClick={() =>
                    copyText(
                      (id
                        ? location.origin + location.pathname + "#last="
                        : "") + r.turnCode,
                    ).then(() => say("Final turn copied"))
                  }
                >
                  Copy final turn
                </button>
              )}
              <ExportArt deck={r.deck || deck} frames={r.frames} tag={id} />
            </div>
          ))}
        </details>
      )}
      {!id ? (
        <p>
          Run the arena server to link devices, trade, join an Order and play
          ranked. Your offline collection stays on this device.
        </p>
      ) : (
        <>
          {ref && ref !== id && !state.info.inviter && !v.count && (
            <button
              className="rk-line"
              onClick={() => command({ op: "invite", id: ref })}
            >
              Accept invitation from {ref}
            </button>
          )}
          <p>
            New players can accept an invitation from a challenge link before
            their first eligible match. Both earn a pack after three eligible
            ranked games in one week. Up to ten referral packs per inviter.
          </p>
          <h3>Orders</h3>
          <p>
            Ranked wins earn 3 Order points and other completed eligible matches
            in ranked earn 1. Order allegiance locks after scoring for the
            season.
          </p>
          <div className="twin">
            {orders.map((x, i) => (
              <button
                className={"sb-tile " + (i === v.order ? "chosen" : "")}
                key={i}
                disabled={
                  busy || v.order === i || (v.order >= 0 && v.points > 0)
                }
                onClick={() => perform({ op: "order", id: i })}
              >
                {x}
                <small>
                  {town?.clans?.[i] || 0} pts {v.order === i ? " · Joined" : ""}
                </small>
              </button>
            ))}
          </div>
          {v.order >= 0 && (
            <div className="sb-tile">
              <h3>{orders[v.order]} · Monthly chest</h3>
              <p>
                Reach 50 ranked points together and contribute 5 to claim a
                premium pack. You have {v.points}.
              </p>
              <progress
                max={50}
                value={Math.min(50, town?.clans?.[v.order] || 0)}
              />
              <button
                className="rk-line"
                disabled={
                  busy ||
                  town?.orderClaimed ||
                  v.points < 5 ||
                  !(town?.clans?.[v.order] >= 50)
                }
                onClick={() => perform({ op: "orderChest" })}
              >
                {town?.orderClaimed ? "Claimed" : "Claim Order chest"}
              </button>
            </div>
          )}
          <h3>Community raid · {town?.raid ?? state.info.raid}/5</h3>
          <p>
            Five separate challengers must defeat this week’s God. Every
            participant who wins may claim a premium pack.
          </p>
          <button
            className="rk-line"
            disabled={
              busy ||
              !v.raid ||
              v.trail.includes(v.week) ||
              (town?.raid ?? state.info.raid) < 5
            }
            onClick={() => perform({ op: "raidPrize" })}
          >
            {v.trail.includes(v.week) ? "Claimed" : "Claim community pack"}
          </button>
          <h3>Weekly ranked cup</h3>
          <p>
            {v.cup} wins · {Math.min(5, v.ranked)}/5 games. Win three of your
            first five eligible ranked matches to earn a premium pack on match
            five.
          </p>
          {town?.cup?.map((a: any) => (
            <div className="entry" key={a.id}>
              {a.name} · {a.cup}/5
            </div>
          ))}
          <h3>Creator Cup</h3>
          <p>
            Host one cup each week. Up to 128 entrants face the same Sovereign
            AI with identical decks, draws and locations. Results are ordered by
            outcome, then power margin. Every entrant gets one attempt and their
            public ID appears on the table.
          </p>
          {!town?.hosting ? (
            <button
              className="rk-line"
              disabled={busy}
              onClick={async () => {
                if (
                  confirm("Lock your equipped deck for this week’s cup?") &&
                  (await command({ op: "host", deck }))
                ) {
                  showCup(id);
                  await refresh(lookup, id);
                }
              }}
            >
              Host with my deck
            </button>
          ) : (
            <button
              className="rk-line"
              onClick={() =>
                copy(location.origin + location.pathname + "#cup=" + id)
              }
            >
              Copy my cup invite
            </button>
          )}
          <input
            aria-label="Cup host"
            value={host}
            onChange={(e) => showCup(e.target.value.toUpperCase())}
            placeholder="Enter host ID"
          />
          <button
            className="rk-line"
            disabled={busy || host.length !== 10}
            onClick={() => refresh()}
          >
            Look up cup
          </button>
          {town?.contest && (
            <div className="sb-tile">
              <b>
                {town.contest.host} · {town.contest.count}/128
              </b>
              <div className="miniDeck">
                {town.contest.deck.map((i: number) => (
                  <Face id={i} edition={-1} key={i} />
                ))}
              </div>
              <button
                className="rk-gold"
                disabled={busy || town.contest.entered}
                onClick={() => {
                  if (confirm("Use your one weekly attempt in this cup?"))
                    launch(
                      "Creator Cup",
                      0,
                      town.contest.deck,
                      town.contest.host,
                    );
                }}
              >
                {town.contest.entered ? "Entry used" : "Enter cup"}
              </button>
              {town.contest.results.map((a: any, i: number) => (
                <p key={a.id}>
                  {i + 1}. {a.id === id ? "You" : a.id} ·{" "}
                  {a.win > 0 ? "Win" : a.win < 0 ? "Loss" : "Draw"} ·{" "}
                  {a.margin > 0 ? "+" : ""}
                  {a.margin}
                </p>
              ))}
            </div>
          )}
          <h3>Rivals · {town?.circle?.length || 0}/30</h3>
          <p>
            Save public collectors to track future live duels. If both of you
            publish and save each other, you’ll see a friend badge. Removing a
            rival clears your record.
          </p>
          {town?.circle?.map((person: any) => (
            <section key={person.id} className="sb-tile">
              <b>
                {person.shared ? "✦ Friend · " : ""}
                {person.name}
              </b>
              <p>
                {!!person.form?.length && (
                  <span className="form-strip">
                    Last {person.form.length}{" "}
                    {person.form.map((x: string, i: number) => (
                      <b key={i} data-result={x}>
                        {x}
                      </b>
                    ))}
                  </span>
                )}
                {person.record[0]} wins · {person.record[1]} draws ·{" "}
                {person.record[2]} losses
              </p>
              <div className="rk-chips">
                {person.visible && (
                  <button
                    onClick={() => {
                      find(person.id);
                      refresh(person.id);
                    }}
                  >
                    View deck
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() =>
                    perform({ op: "circle", id: person.id, add: false })
                  }
                >
                  Remove
                </button>
              </div>
            </section>
          ))}
          <h3>Public collectors</h3>
          <input
            aria-label="Public ID"
            placeholder="Collector ID"
            value={lookup}
            onChange={(e) => find(e.target.value)}
          />
          <button className="rk-line" disabled={busy} onClick={() => refresh()}>
            Refresh arena
          </button>
          {town?.person && (
            <div className="sb-tile">
              <h3>{town.person.name}</h3>
              {!!town.person.badges?.length && (
                <div className="ribbon">✦ {town.person.badges.join(" · ")}</div>
              )}
              {town.person.honor != null && (
                <small>✦ {oracles[town.person.honor - 145][0]}</small>
              )}
              <p>
                {town.person.id} · {town.person.rating} rating ·{" "}
                {town.person.count}/155 · {town.person.gods} Gods ·{" "}
                {town.person.career} DP
              </p>
              <div className="pins">
                {town.person.display.map((x: any) => (
                  <Face key={x.id} id={x.id} edition={x.t} />
                ))}
              </div>
              {town.person.id !== id &&
                !town.circle?.some((r: any) => r.id === town.person.id) && (
                  <button
                    disabled={busy}
                    className="rk-line"
                    onClick={() =>
                      perform({ op: "circle", id: town.person.id, add: true })
                    }
                  >
                    Save rival
                  </button>
                )}
              {town.person.deck && (
                <button
                  className="rk-gold"
                  onClick={() => launch("Challenge", 0, town.person.deck)}
                >
                  Challenge {town.person.name}
                </button>
              )}
            </div>
          )}
          {lookup && town && !town.person && (
            <p>No matching public collector on the last refresh.</p>
          )}
          {town?.rows?.map((a: any) => (
            <button
              className="rk-line"
              key={a.id}
              onClick={() => {
                find(a.id);
                refresh(a.id);
              }}
            >
              {a.name} · {orders[a.order] || "Unaffiliated"} · {a.points} pts
            </button>
          ))}
          <h3>Spare exchange</h3>
          <p>
            Swap one spare for another of the same grade. Listing reserves your
            copy. Accepting completes the swap immediately.
          </p>
          {town?.bids?.length ? (
            town.bids.map((o: any) => (
              <button
                className="rk-line"
                key={o.ref}
                onClick={() => perform({ op: "cancel", ref: o.ref })}
              >
                Cancel offer · {cards[o.id].name} for {cards[o.want].name}
              </button>
            ))
          ) : !spares.length ? (
            <p>No spare editions yet.</p>
          ) : (
            <>
              <select
                aria-label="Offer"
                value={spare || spares[0][0]}
                onChange={(e) => choose(e.target.value)}
              >
                {spares.map(([k]) => {
                  const [a, b] = k.split("-").map(Number);
                  return (
                    <option value={k} key={k}>
                      Offer {grades[b]} {cards[a].name}
                    </option>
                  );
                })}
              </select>
              <select
                aria-label="Request"
                value={want}
                onChange={(e) => ask(+e.target.value)}
              >
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    For {c.name}
                  </option>
                ))}
              </select>
              <button
                className="rk-line"
                disabled={busy || item === want}
                onClick={() => perform({ op: "list", id: item, t, want })}
              >
                List spare
              </button>
            </>
          )}
          {town?.offers
            ?.filter((o: any) => o.from !== id)
            .map((o: any) => (
              <button
                key={o.ref}
                disabled={busy || countOf(v, o.want, o.t) < 2}
                className="rk-line"
                onClick={() => {
                  if (
                    confirm(
                      "Trade your " +
                        cards[o.want].name +
                        " spare for " +
                        cards[o.id].name +
                        "?",
                    )
                  )
                    perform({ op: "trade", ref: o.ref });
                }}
              >
                Give {grades[o.t]} {cards[o.want].name} · get {cards[o.id].name}
              </button>
            ))}
          <details>
            <summary>Sync decks & link another device</summary>
            <p>
              Store all five decks and the active slot on your arena account.
              Restore on another linked device from this menu.
            </p>
            <button
              className="rk-line"
              disabled={busy}
              onClick={async () => {
                const x = await command({
                  op: "saveDecks",
                  decks: p.decks,
                  active: p.active,
                });
                if (x) alert("Five decks saved");
              }}
            >
              Save decks to arena
            </button>
            <button
              className="rk-line"
              disabled={busy || !state.info.library}
              onClick={() => {
                if (
                  confirm(
                    "Replace your local decks with your saved arena decks?",
                  )
                ) {
                  update(state.info.library);
                  location.reload();
                }
              }}
            >
              Restore saved decks
            </button>
            <p>
              Link your arena collection and rating. On the original device,
              create a private five-minute code. Enter it on your other browser.
              Anyone with the code gets access to this arena account. Keep it
              private. Local XP, settings and saves stay separate.
            </p>
            <button
              className="rk-line"
              onClick={async () => {
                const a = await command({ op: "pinCode" });
                if (a) setPin(a.pin);
              }}
            >
              Create private code
            </button>
            {pin && <b>{pin}</b>}
            <input
              aria-label="Device code"
              autoComplete="off"
              placeholder="Private code from your other device"
              value={code}
              onChange={(e) => edit(e.target.value)}
            />
            <button
              disabled={busy || code.length !== 16}
              className="rk-line"
              onClick={async () => {
                if (
                  confirm(
                    "Switch this browser to the linked account? Its previous arena collection will no longer be available here.",
                  )
                ) {
                  if (await command({ op: "attach", pin: code.toUpperCase() }))
                    location.reload();
                }
              }}
            >
              Link this browser
            </button>
          </details>
        </>
      )}
    </>
  );
}
