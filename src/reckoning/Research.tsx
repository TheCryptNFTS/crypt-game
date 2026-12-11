import React, { useState, useEffect } from "react";
import type { StudyEvent } from "../../server/study";
import { read, save, type Profile } from "./progress";
import { Face, offline } from "./visual";
import type { VaultState, Server } from "./useVault";

let send: Server | undefined;
const joined = () => !offline && read("study", false);
export function track(event: StudyEvent) {
  if (joined() && send) void send("study", { event }).catch(() => {});
}
export function useStudy(rpc: Server, ready: boolean) {
  useEffect(() => {
    if (!ready || offline) return;
    send = rpc;
    track("visit");
    return () => {
      send = undefined;
    };
  }, [ready]);
}
export function Study({ rpc, close }: { rpc: Server; close: () => void }) {
  const [on, set] = useState(joined),
    [status, say] = useState(""),
    [busy, wait] = useState(false);
  const url = location.origin + location.pathname + "#playtest=1";
  async function change() {
    if (
      on &&
      !confirm("Leave this study and erase this browser’s playtest data?")
    )
      return;
    wait(true);
    try {
      const result = await rpc("study", { event: on ? "erase" : "join" });
      if (!save("study", !!result.enrolled) && result.enrolled) {
        await rpc("study", { event: "erase" });
        throw Error("Enable browser storage first.");
      }
      set(result.enrolled);
      if (result.enrolled) {
        track("visit");
        const h = new URLSearchParams(location.hash.slice(1));
        if (h.has("deck") || h.has("ref") || h.has("dare")) track("referred");
      } else {
        save("survey", "");
        save("reason", "");
      }
      say(
        result.enrolled
          ? "Joined. You can leave from Profile."
          : "Playtest records erased.",
      );
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        Play a duel today. Come back when you feel like it. There’s no payment,
        token or reward for joining.
      </p>
      <p>
        With your permission this arena records daily action counts under a
        browser ID. We measure duels, Burials, return visits, pack opens,
        challenges, shares and optional survey answers. No names, private codes
        or message contents go into the study.
      </p>
      <p>
        Leave and delete your responses here before clearing browser storage.
        Your game progress stays separate.
      </p>
      <button
        className={on ? "rk-line" : "rk-gold"}
        disabled={busy}
        onClick={change}
      >
        {on ? "Leave & delete my study data" : "Join playtest"}
      </button>
      {status && <p role="status">{status}</p>}
      {on && <Feedback />}
      <button className="rk-line" onClick={close}>
        {on ? "Continue playing" : "Continue without tracking"}
      </button>
      <button
        className="rk-link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            say("Playtest link copied");
          } catch {
            prompt("Copy playtest link", url);
          }
        }}
      >
        Copy playtest link
      </button>
    </>
  );
}
function Feedback() {
  const [reason, pick] = useState(read("reason", ""));
  return (
    <div className="sb-tile">
      <h3>What would bring you back?</h3>
      <div className="rk-chips">
        {(["game", "art", "social", "none"] as const).map((key, i) => (
          <button
            className={reason === key ? "on" : ""}
            key={key}
            onClick={() => {
              track(("reason_" + key) as StudyEvent);
              pick(key);
              save("reason", key);
            }}
          >
            {["Another duel", "Collecting art", "My friends", "Nothing yet"][i]}
          </button>
        ))}
      </div>
      {reason && (
        <small>
          Selected ·{" "}
          {
            (
              {
                game: "Another duel",
                art: "Collecting art",
                social: "My friends",
                none: "Nothing yet",
              } as Record<string, string>
            )[reason]
          }
        </small>
      )}
    </div>
  );
}
export function Concept({ state }: { state: VaultState }) {
  const [open, show] = useState(false),
    [answer, set] = useState(read("survey", ""));
  return (
    <div className="sb-tile">
      <button
        className="rk-line"
        onClick={() => {
          if (!open) track("concept");
          show(!open);
        }}
      >
        {open ? "Hide preview" : "Preview the Eclipse foil"}
      </button>
      {open && (
        <>
          <div className="foil-study">
            <Face id={145} edition={-1} />
          </div>
          <h3>Eclipse foil</h3>
          {!state.v.owned.includes(7) && (
            <button
              className="rk-line"
              disabled={state.busy}
              onClick={async () => {
                if (
                  (await state.command({ op: "tryfoil" })) &&
                  !state.v.foilTrial
                )
                  track("tryfoil");
              }}
            >
              {state.v.foilTrial
                ? "Cancel free trial"
                : "Try free until your next eligible duel ends"}
            </button>
          )}
          <button
            className="rk-gold"
            disabled={
              state.busy || (!state.v.owned.includes(7) && state.v.souls < 500)
            }
            onClick={async () => {
              if (
                (await state.command({ op: "foil" })) &&
                !state.v.owned.includes(7)
              )
                track("foil");
            }}
          >
            {state.v.owned.includes(7)
              ? state.v.active.includes(7)
                ? "Remove foil"
                : "Equip foil"
              : "Unlock forever · 500 Souls"}
          </button>
          <h3>Price survey · £3.99</h3>
          <p>
            Would you pay this price for the frame on your hand cards instead of
            spending earned Souls? Cosmetic only. This is a survey. No sale or
            charge.
          </p>
          {joined() ? (
            <>
              <div className="rk-chips">
                {(["yes", "maybe", "no"] as const).map((x) => (
                  <button
                    key={x}
                    className={answer === x ? "on" : ""}
                    onClick={async () => {
                      try {
                        if (!(await send?.("study", { event: x }))?.enrolled)
                          throw Error();
                        save("survey", x);
                        set(x);
                      } catch {
                        set("unavailable");
                      }
                    }}
                  >
                    {x.toUpperCase()}
                  </button>
                ))}
              </div>
              <small role="status">
                {answer === "unavailable"
                  ? "Could not save. Please try again."
                  : answer
                    ? "Your answer · " + answer
                    : "Optional"}
              </small>
            </>
          ) : (
            <small>
              {offline
                ? "Preview only in the offline edition."
                : "Join the playtest in Profile to respond."}
            </small>
          )}
        </>
      )}
    </div>
  );
}
export function Recovery({
  store,
  p,
  update,
}: {
  store: VaultState;
  p: Profile;
  update: (q: Partial<Profile>) => void;
}) {
  const [secret, type] = useState(""),
    [code, set] = useState(""),
    [msg, say] = useState("");
  const { command, busy, info } = store;
  return (
    <>
      <p>Arena ID · {store.id}</p>
      <p>
        Back up your five current decks and create a single-use code to recover
        your arena collection, rating and rewards on a fresh browser. Local XP,
        replays, settings and runs stay on this device.
      </p>
      <button
        className="rk-gold"
        disabled={busy}
        onClick={async () => {
          if (
            (info.hasRecovery || info.library) &&
            !confirm("Replace your saved decks and previous recovery code?")
          )
            return;
          const r = await command({
            op: "backup",
            decks: p.decks,
            active: p.active,
          });
          if (r) set(r.backup);
        }}
      >
        {info.hasRecovery ? "Replace recovery code" : "Create recovery code"}
      </button>
      {code && (
        <>
          <p>
            Keep this private. Anyone with this code can access your account.
            It’s only shown here.
          </p>
          <code className="recovery-key">{code}</code>
          <button
            className="rk-line"
            onClick={() => {
              const a = document.createElement("a");
              a.download = "Crypt-private-recovery.txt";
              a.href = URL.createObjectURL(
                new Blob(
                  [
                    "The Crypt · Personal recovery code\n" +
                      location.origin +
                      "\n" +
                      code +
                      "\nProfile → Account recovery. Keep private.",
                  ],
                  { type: "text/plain" },
                ),
              );
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 10000);
            }}
          >
            Save private backup
          </button>
        </>
      )}
      <p>
        On a fresh browser, enter your saved code before playing or opening a
        pack. Earlier linked devices stay connected.
      </p>
      <input
        type="password"
        aria-label="Recovery code"
        autoComplete="off"
        value={secret}
        maxLength={60}
        placeholder="Single-use recovery code"
        onChange={(e) => type(e.target.value)}
      />
      <button
        className="rk-line"
        disabled={busy || secret.replace(/[- ]/g, "").length !== 48}
        onClick={async () => {
          if (
            !confirm(
              "Switch to the saved account and replace this browser’s decks?",
            )
          )
            return;
          const r = await command({ op: "restore", secret });
          if (!r) return;
          type("");
          set("");
          if (r.library) update(r.library);
          say("Account recovered. Make a new backup for next time.");
        }}
      >
        Recover account
      </button>
      <p role="status">{store.error || msg}</p>
    </>
  );
}
