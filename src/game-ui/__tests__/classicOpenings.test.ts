import { expect, it } from "vitest";
import {
  generateSealedPool,
  buildLimitedDeckFromPool,
  pickLimitedCommander,
} from "../../engine/sealedMode";
import { makeInitialMatch } from "../useLocalCryptMatch";
import { buildCuratedDeck } from "../../lib/buildCuratedDeck";
import { getPlayableCardById } from "../../engine/cards";
import { createMatchFromDecks } from "../../engine/createMatchFromDecks";
import { CORE_RULESET } from "../../engine/state";
import { applyAction } from "../../engine/reducer";
import { dailySeed } from "../../snap/snapResult";
import { createSnapMatch } from "../../snap/setup";
it("boots the exact sealed run including its selected commander", () => {
  const deck = buildLimitedDeckFromPool(generateSealedPool(4176205596));
  const commander = pickLimitedCommander(deck);
  const p = makeInitialMatch(undefined, {
    p1CommanderId: commander,
    p1Deck: deck,
  }).players.P1;
  expect(p.commanderId).toBe(commander);
  expect([...p.hand, ...p.deck].sort()).toEqual(deck.slice().sort());
});
it("lets a cost-three unit attack immediately when Raid grants Rush", () => {
  const commanderId = "cmd_bronze_raider",
    deck = buildCuratedDeck(commanderId);
  const at = deck.findIndex((id) => {
    const c = getPlayableCardById(id);
    return c?.type === "unit" && c.cost === 3;
  });
  expect(at).toBeGreaterThanOrEqual(0);
  const order = deck.slice();
  order.unshift(...order.splice(at, 1));
  const s = createMatchFromDecks({
    p1: { commanderId, deck: order },
    p2: {
      commanderId: "cmd_iron_warlord",
      deck: buildCuratedDeck("cmd_iron_warlord"),
    },
    seed: 137,
    shuffle: false,
    openingHandSize: 6,
    rules: CORE_RULESET,
  });
  s.players.P1.energy = 3;
  const played = applyAction(s, {
    type: "PLAY_UNIT",
    player: "P1",
    handIndex: 0,
    lane: "front",
  }).state;
  const u = played.players.P1.board.front[0];
  expect(u.summoningSick).toBe(false);
  const attack = applyAction(played, {
    type: "ATTACK_FACE",
    player: "P1",
    attackerInstanceId: u.instanceId,
  });
  expect(attack.events.some((e) => e.type === "NEXUS_DAMAGE")).toBe(true);
});
it("offers a second affordable play on every 2026 legacy daily seed", () => {
  for (let i = 0; i < 365; i++) {
    const seed = dailySeed(
      new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
    );
    for (const p of Object.values(createSnapMatch({ seed }).players)) {
      expect(p.hand.some((c) => c.cost === 1)).toBe(true);
      expect(
        [...p.hand, p.deck[0]].filter((c) => c.cost <= 2).length,
      ).toBeGreaterThanOrEqual(2);
    }
  }
});
