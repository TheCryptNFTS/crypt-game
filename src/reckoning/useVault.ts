import { honours } from "./honors";
import { track } from "./Research";
import { useEffect, useRef, useState } from "react";
import { act, earn, roll, fresh, stamp, type Wallet } from "./soul";
import { read, save } from "./progress";
import { offline } from "./visual";
import type { Match } from "./Battle";
export type Server = (action: string, more?: any) => Promise<any>;
export function useVault(rpc: Server, notify: (s: string) => void) {
  const [info, setInfo] = useState<any>(() => ({
    v: roll(read("localVault", fresh()), Date.now()),
    rev: 0,
  }));
  const [busy, setBusy] = useState(!offline),
    [error, warn] = useState(""),
    [checked, ready] = useState(offline);
  const ref = useRef(info),
    lock = useRef(false);
  const send = (cmd: any) => rpc("soul", { cmd });
  const put = (next: any) => {
    if (!next.id && !save("localVault", next.v))
      notify("Storage unavailable. Keep this tab open.");
    ref.current = next;
    setInfo(next);
  };
  async function command(c: any, force = false) {
    if (lock.current && !force) return null;
    lock.current = true;
    setBusy(true);
    warn("");
    const prev = ref.current;
    try {
      const next =
        prev.id || force
          ? await send({ ...c, rev: prev.rev })
          : {
              v:
                c.op === "read"
                  ? roll(prev.v, Date.now())
                  : act(
                      prev.v,
                      c,
                      Date.now(),
                      crypto.getRandomValues(new Uint32Array(1))[0],
                    ),
              rev: prev.rev + 1,
            };
      const { backup, ...safe } = next;
      put(safe);
      if (c.op === "circle" && c.add) track("saveRival");
      if (c.op === "open") track("pack");
      if (c.op === "invite") track("accept");
      if (c.op === "trade") track("trade");
      return next;
    } catch (e) {
      if (!force) {
        const msg = (e as Error).message;
        warn(msg);
        notify(msg);
        if (prev.id)
          try {
            put(await send({ op: "read" }));
          } catch {}
      }
      return null;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!offline) command({ op: "read" }, true).then(() => ready(true));
    const t = setInterval(() => {
      if (!lock.current && ref.current.v.day !== stamp(Date.now()))
        void command({ op: "read" });
    }, 30000);
    return () => clearInterval(t);
  }, []);
  async function settle(m: Match, complete: boolean) {
    const before = ref.current,
      v = before.v as Wallet;
    let next: any;
    if (before.id)
      next = await command(
        m.code
          ? { op: "read" }
          : { op: "finish", ticket: m.ticket, plans: m.plans },
      );
    else {
      next = {
        v: earn(v, Date.now(), m.mode, m.d, m.n, complete),
        rev: before.rev + 1,
      };
      put(next);
    }
    if (!next) return "Could not confirm rewards. Check your vault.";
    const w: Wallet = next.v,
      ds = w.souls - v.souls,
      dp = w.career - v.career,
      pack = w.free + w.premium - v.free - v.premium;
    if (w.trials?.some((n, i) => n === 5 && v.trials?.[i] !== 5))
      track("eclipseUnlock");
    if (w.today === 10 && w.count > v.count) track("tenthDuel");
    if (v.foilTrial && !w.foilTrial && w.count > v.count) track("foilFinish");
    if (m.mode === "Creator Cup") return "Score submitted · See the cup table";
    return (
      [
        ...honours(w)
          .filter((x, i) => x.earned && !honours(v)[i].earned)
          .map((x) => "✦ " + x.name + " earned"),
        ...(w.trials || []).flatMap((n, i) =>
          n > (v.trials?.[i] || 0)
            ? [
                n === 5
                  ? "Mastery title unlocked · Vault → Oracles"
                  : "Eclipse trial " + n + "/5",
              ]
            : [],
        ),
        ...(w.seals || []).flatMap((n, i) =>
          n > (v.seals?.[i] || 0)
            ? [
                n === 3
                  ? "Oracle art unlocked · Vault → Oracles"
                  : "Oracle seal " + n + "/3",
              ]
            : [],
        ),
        (w.crowns?.length || 0) > (v.crowns?.length || 0)
          ? "Crown earned · Choose alternate art"
          : "",
        w.count > v.count && w.count % 20 === 0 && w.count <= 220
          ? "Etching key earned"
          : "",
        v.foilTrial && !w.foilTrial
          ? "Eclipse trial complete · Vault → Shop"
          : "",
        ds > 0 ? "+" + ds + " Souls" : "",
        dp > 0 ? "+" + dp + " DP" : "",
        pack > 0 ? "+" + pack + " pack" : "",
      ]
        .filter(Boolean)
        .join(" · ") ||
      (m.mode === "Puzzles"
        ? "Practice · no repeat rewards"
        : v.today >= 20
          ? "Daily Soul limit reached"
          : "Deploy at least two cards to earn Souls")
    );
  }
  return {
    v: info.v as Wallet,
    id: info.id as string | undefined,
    info,
    checked,
    busy,
    error,
    command,
    settle,
  };
}
export type VaultState = ReturnType<typeof useVault>;
