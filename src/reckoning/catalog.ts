// IDs are stable. Reordering would invalidate saved decks and replays.
export const factions = ["Stone", "Iron", "Bronze", "Silver", "Gold", "Gods"];
export const colours = [
  "#74caff",
  "#b0db56",
  "#ff8c4b",
  "#b1bbff",
  "#ffcf62",
  "#dd92ff",
];
export const leaders = [
  "The Warden",
  "The Smith",
  "The Raider",
  "The Oracle",
  "The Regent",
  "The Immortal",
];
export const passives = [
  "+1 in each Crypt you fill with at least 3 cards.",
  "+1 in each Crypt with two different costs.",
  "+1 in each Crypt you entered by round 2.",
  "+1 in each Crypt with an enemy and an ally.",
  "+1 in each Crypt with a card costing 4 or more.",
  "Your resurrected card gains +2.",
];
export const effects = {
  wall: "Fortify · +2 with at least two allies here.",
  forge: "Forge · +2 beside a more expensive ally.",
  raid: "Raid · +2 if played by round 4.",
  echo: "Echo · +2 if the enemy has a matching cost here.",
  crown: "Dominion · +2 beside a cheaper ally.",
  lone: "+3 if this is your only card here.",
  watch: "+2 against at least two enemies here.",
  lead: "+2 if this is your first card here.",
  dusk: "+2 if played in the last two rounds.",
  gate: "+2 in either outer Crypt.",
  sun: "+3 in the middle Crypt.",
  kin: "+2 beside another card of your faction.",
  haunt: "+2 if you have buried a card anywhere.",
  wake: "+3 if a card resurrected on your side here.",
  rise: "+4 if this card resurrects.",
  tide: "+2 when you occupy all three Crypts.",
  oath: "+3 if both sides have the same number of cards here.",
  swarm: "+1 per other ally here.",
  hunt: "+1 per enemy here.",
  signal: "+1 in each other Crypt you occupy.",
  mirror: "+3 against a higher base power here.",
  tithe: "+3 if the enemy outnumbers you here.",
  quiet: "+2 if no enemy is here.",
  sacrifice:
    "On reveal, consume your weakest earlier-round card here and gain its base power plus 3.",
  drift:
    "On reveal, send your weakest earlier-round ally here one Crypt right, wrapping around. Give it +2 if it moves.",
  mute: "On reveal, silence the first enemy revealed here this round.",
  eclipse: "On reveal, double base power if behind here before this round.",
  twin: "+3 beside a card of the same cost.",
  late: "+3 if played on the final round.",
  ascend: "+4 when resurrected. Otherwise −1.",
};
export type Effect = keyof typeof effects;
export type Card = {
  id: number;
  art: number;
  name: string;
  cost: number;
  power: number;
  effect: Effect;
  f: number;
  rarity: number;
};
const names = [
  "Stonewarden|Vigil|Ascent|Harbinger|Echo|Stoneheart|Fallen Guard|Memory|The Monk|Winter|Sentinel|Ascendant|Warden|Patience|Aftermath|Erosion|The Sage|Keeper|Bastion|Silence|Frost|Emberstone|The Cairn|Watcher|The Scales|Repose|Deepwatch|Howl|Wraith",
  "The Vault|Rustwraith|Grimsteel|Iron Hall|Resolve|The Anvil|Gravebound|Eternal|Shieldbearer|Ironclad|Rust|Ashen Steel|Relentless|Unyielding|Shatter|Iron Judge|Ruin|Steelheart|Vindicator|Ash Ward|Ironbound|The Bell|Templar|Blacksmith|Cinder|The Nail|Slag|Furnace|Hammer",
  "Woodkeeper|Sapling|Arbiter|Verdance|Wildfire|Heartwood|Briar|Vanguard|Thorns|Barkskin|Groveborn|The Root|Rootwatch|Aegis|Greenward|Fang|Leafguard|Oathkeeper|Huntsman|Vigilant|Oathbound|Canopy|Gardener|Withered|Scar|Old Grove|Ledger|Jester|Hokusai",
  "Unblinking|Judgement|Judicator|Veil|Second Sight|The Eye|Spectre|Eclipsed|Nightfall|Whisper|Eternal Vigil|Forgotten|Silencer|Gloom|Lost Page|Reflection|Midnight|Mirror Guard|Twilight|Broken Glass|The Judged|The Witness|Archivist|Vaultkeeper|Fate|The Dream|Truth|Tattered|Stillness",
  "Herald|Sunblade|Starfire|Scion|First Light|Sunder|Radiant|Decree|Gold Tide|Skybreaker|Sundown|Reaver|Razor|The Heir|The Deep|Scorpion|Hourglass|Duskbound|Eclipse|Doomsayer|Ash Crown|Tyrant|Wyrmcaller|Sun King|Solaris|Infernal|Stormborn|Tempest|Daybreak",
  "Anubis|Hades|Vishnu|Loki|Aphrodite|Zeus|Poseidon|Odin",
];
const costs = [
  1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 1, 2, 3, 4,
  5, 6, 3,
];
const shared: Effect[] = [
  "lead",
  "gate",
  "watch",
  "kin",
  "rise",
  "swarm",
  "sun",
  "signal",
  "haunt",
  "hunt",
  "dusk",
  "late",
  "lone",
  "quiet",
  "twin",
  "tide",
  "sacrifice",
  "mute",
  "eclipse",
  "mirror",
  "wake",
  "oath",
  "tithe",
  "echo",
  "drift",
  "wall",
  "forge",
  "crown",
  "drift",
];
const identity: Effect[] = ["wall", "forge", "raid", "echo", "crown", "ascend"];
const divine: Effect[] = [
  "sacrifice",
  "ascend",
  "wake",
  "mute",
  "signal",
  "late",
  "drift",
  "hunt",
];
const signature: Record<number, Effect> = {
  52: "sacrifice",
  100: "drift",
  118: "wake",
  161: "mute",
  162: "eclipse",
};
export const cards: Card[] = names.flatMap((ns, f) =>
  ns.split("|").map((name, i) => {
    const art = f * 36 + i,
      id = f * 29 + i;
    const cost = f === 5 ? [4, 3, 5, 3, 2, 6, 4, 5][i] : costs[i];
    const effect =
      signature[art] ??
      (f === 5
        ? divine[i]
        : [1, 3, 7, 9, 21].includes(i)
          ? identity[f]
          : shared[i]);
    const power =
      effect === "eclipse"
        ? cost + 1
        : Math.max(
            1,
            cost * 2 -
              1 +
              (f === 2 && i === 7 ? 1 : 0) +
              (["mute", "wake", "quiet", "tithe", "ascend"].includes(effect)
                ? 1
                : ["late", "hunt", "sacrifice"].includes(effect)
                  ? -1
                  : 0),
          );
    return {
      id,
      art,
      name,
      cost,
      power,
      effect,
      f,
      rarity:
        f === 5
          ? 4
          : [10, 11, 16, 17, 18, 28].includes(i)
            ? 3
            : cost >= 4
              ? 2
              : i % 3
                ? 1
                : 0,
    };
  }),
);
export const deckFor = (f: number) =>
  Array.from({ length: 12 }, (_, i) => 29 * f + i);
export function validDeck(d: number[]) {
  return (
    Array.isArray(d) &&
    d.length === 12 &&
    new Set(d).size === 12 &&
    d.every((id) => Number.isInteger(id) && cards[id]) &&
    new Set(d.map((id) => cards[id].f)).size <= 2 &&
    [1, 2, 3].every(
      (cost) =>
        d.filter((i) => cards[i].cost === cost).length >= (cost === 1 ? 2 : 1),
    )
  );
}
export const places = [
  ["Bone Cathedral", "+3 to a resurrected card here."],
  ["The Foundry", "+2 if you have three different costs here."],
  ["Hollow Throne", "+4 to a lone card."],
  ["Sunken Choir", "+1 per ally here if you have at least two."],
  ["The Blood Well", "+3 here if your consumer is here."],
  ["Shattered Gate", "Cards played after round 4 lose 2 power here."],
  ["Mirror Chamber", "+2 here if both sides have equal numbers."],
  ["The Ossuary", "+1 per enemy here."],
  ["Silver Bridge", "+2 if you hold cards in both other Crypts."],
  ["Black Orchard", "+2 per one-cost card here."],
  ["Temple of Ash", "+2 per card played here by round 2."],
  ["Crown Vault", "+2 per card costing at least 5."],
  ["Old Aqueduct", "+3 if your side has no duplicate costs here."],
  ["Citadel", "+4 for filling all four slots."],
  ["Moon Pool", "+2 per card originally played on an even round."],
  ["Ember Court", "+2 per card originally played on an odd round."],
  ["Watchtower", "+3 if you have more cards here."],
  ["The Pit", "+3 if you are outnumbered here."],
  ["Last Chapel", "+3 to your first card played on round 6 here."],
  ["The Pyre", "+2 here if you have used Burial."],
  ["Ivory Archive", "+2 for playing at least two factions here."],
  ["Obsidian Hall", "+2 for two or more cards of just one faction."],
  [
    "Wailing Steps",
    "+1 for each of your cards in the next Crypt to the right, wrapping around.",
  ],
  ["The Rift", "+2 per card moved or resurrected here."],
  ["Flooded Tomb", "Cards costing 4 or more lose 1 here."],
  ["Cinder Watch", "+3 if your base power here reaches 10."],
  ["Twin Spires", "+3 for exactly two cards here."],
  ["Shadow Market", "+3 if both sides have a matching cost here."],
  ["Dust Library", "+1 per two-cost or three-cost ally here."],
  ["Silent Crypt", "No modifier. Every point counts."],
];
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function shuffle<T>(a: T[], rng: () => number) {
  let b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
