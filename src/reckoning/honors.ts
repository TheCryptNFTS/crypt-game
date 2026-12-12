import type { Wallet } from "./soul";
export function honours(v: Wallet) {
  const mastered = v.trials?.filter((x) => x === 5).length || 0;
  const trophies = [
    ["Last judgement", v.reads || 0, 10, "Win 10 duels with a successful Ward"],
    ["Godbreaker", v.gods.length, 10, "Defeat all 10 Gods"],
    ["Chronicler", v.pages.length, 10, "Complete 10 album pages"],
    ["Immortal", mastered, 10, "Master all 10 God trials"],
    [
      "Keeper of the Crypt",
      Object.keys(v.wear).length,
      155,
      "Collect all 155 identities",
    ],
  ] as const;
  return trophies.map(([name, count, target, rule]) => ({
    name,
    count: Math.min(count, target),
    target,
    rule,
    earned: count >= target,
  }));
}
