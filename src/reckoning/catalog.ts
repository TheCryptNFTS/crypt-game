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
  "+1 where you hold a card played by round 2.",
  "+1 in each Crypt with an enemy and an ally.",
  "+1 in each Crypt with a card costing 4 or more.",
  "Your resurrected card gains +2.",
];
export const effects = {
  martyr: "Haunt · When buried or consumed, leave 2 power at this Crypt.",
  link: "Soulbound · +2 here and +1 next door on the right when both sides of the link are occupied by your cards.",
  harvest: "Harvest · +2 per ally sacrificed this duel.",
  prophet: "Prophecy · Gain 3 if your rival plays here this round.",
  banish:
    "Banish · Exile the most recent enemy sacrifice. Gain 3 if successful.",
  curse: "Corruption · Each enemy played here in a later round loses 1 power.",
  bind: "Possession · The strongest new enemy here loses 2 this round.",
  evolve: "Ascension · Gain 4 once two allies join you here in later rounds.",
  hoard: "Hoard · +1 per unspent energy from earlier rounds, up to 3.",
  gild: "Mint · Gain 1 treasury for Hoard. Gain 2 power if you already had 2 treasury.",
  temper: "Temper · Give the weakest older ally here +2 permanently.",
  migrate:
    "Flight · Move to the next Crypt right at the final reveal if there is room. Gain 3 if moved.",
  ruin: "Ruin · Your opponent loses up to 3 location bonus here.",
  vigil:
    "Vigil · +3 if you occupy both outer Crypts with at least one card each.",
  raise:
    "Unearth · Revive your most recently sacrificed ally here at 2 base power if space permits.",
  anubis:
    "Weigh the Dead · Return your last sacrificed ally one Crypt right at half base power, rounded up. Needs space.",
  hades: "Underworld · +3 for every sacrifice by either side this duel.",
  vishnu:
    "Restoration · Undo the newest enemy play here with cost 3 or less this round. Return it to hand.",
  loki: "Trickster · Swap the oldest earlier ally here with the oldest one to the right. Both gain 2.",
  aphrodite:
    "Charm · The strongest enemy here loses up to 4 power until the next round.",
  zeus: "Storm · Strike the strongest enemy in each Crypt for 2 permanent power.",
  poseidon:
    "Undertow · Rotate your board one Crypt right. A reserved grave blocks an overfull rotation.",
  odin: "Runes · Repeat the last allied Temper, Mint, Flight, Drift, Prophecy or Sacrifice here.",
  thor: "Thunder · Gain 3 for each Crypt where you overturn a deficit on reveal.",
  anunnaki:
    "First Sky · Transform this location. Each side gains its strongest card’s base power here.",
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
  "Anubis|Hades|Vishnu|Loki|Aphrodite|Zeus|Poseidon|Odin|Thor|Anunnaki",
];
const costs = [
  1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 1, 2, 3, 4,
  5, 6, 3,
];
// Within each line, order follows the original token list. Each entry is a
// rule and its printed power. Printed cost stays stable for saved decks.
const designs = [
  "lead1 martyr1 watch3 wall3 rise3 swarm5 sun4 link3 haunt7 evolve7 dusk9 late10 lone1 quiet4 twin4 tide6 sacrifice4 mute8 eclipse6 mirror10 wake10 oath12 tithe1 echo4 drift6 wall8 ruin10 crown11 temper4",
  "forge1 kin1 temper3 prophet2 twin2 forge5 temper6 kin5 twin7 drift6 forge9 swarm11 martyr2 echo2 link2 raise4 evolve5 hunt6 temper7 mute9 mirror8 lead11 watch1 drift3 gate5 kin7 raise8 haunt11 hoard5",
  "raid1 gate1 sacrifice3 lead3 kin3 raid5 sacrifice5 rise5 hunt7 harvest7 raid9 sacrifice10 swarm1 haunt3 martyr3 harvest6 drift4 migrate7 dusk7 raise9 harvest9 raid11 prophet1 raid3 raise5 sacrifice7 late9 hunt10 banish5",
  "quiet1 echo1 bind3 echo3 prophet3 echo5 mirror5 mute6 curse7 echo8 tithe9 eclipse7 gate2 watch2 mute3 bind5 curse5 prophet7 banish7 echo9 ruin9 mute11 bind1 lone3 tithe5 mirror7 oath9 bind11 vigil5",
  "gild1 link1 crown3 hoard2 gild3 crown5 gild5 signal4 crown6 hoard6 gild9 crown10 tithe2 sun2 forge2 quiet5 link5 gild6 hoard5 crown9 signal8 gild10 rise1 migrate2 oath5 signal7 hoard8 hoard10 wake5",
  "anubis7 hades5 vishnu7 loki4 aphrodite2 zeus8 poseidon7 odin8 thor7 anunnaki6",
].map((line) => line.split(" "));
export const cards: Card[] = names.flatMap((line, f) =>
  line.split("|").map((name, i) => {
    const spec = designs[f][i],
      effect = spec.replace(/\d+$/, "") as Effect;
    if (!effects[effect]) throw Error("Unknown rule for " + name);
    const cost = f === 5 ? [4, 3, 5, 3, 2, 6, 4, 5, 4, 5][i] : costs[i];
    return {
      id: f * 29 + i,
      art: f * 36 + i,
      name,
      cost,
      power: Number(spec.slice(effect.length)),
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
export const schools = [
  ["The Bastion", "Last Watch", "Martyr’s Gate"],
  ["The Forge", "Steel Choir", "Salvage"],
  ["Blood Pact", "Raiding Party", "Wild Hunt"],
  ["False Dawn", "Dark Mirror", "Veilkeepers"],
  ["King’s Ransom", "Sun Court", "Trade Winds"],
  ["Underworld", "Allfather", "First Sky"],
];
export function archetype(f: number, index: number) {
  if (f === 5) {
    const base = [2, 1, 4][index],
      divine = [
        [145, 146, 149, 151],
        [152, 150, 153, 147],
        [154, 148, 149, 153],
      ][index];
    const allies = [
      [0, 1, 3, 14, 5, 6, 7, 9],
      [0, 1, 2, 4, 5, 6, 7, 9],
      [12, 22, 2, 23, 5, 24, 25, 19],
    ][index];
    return divine.concat(allies.map((i) => base * 29 + i));
  }
  if (f === 1 && index === 2)
    return [30, 51, 52, 31, 33, 53, 16, 36, 54, 38, 55, 56];
  const kits = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    [0, 12, 13, 14, 3, 15, 16, 17, 8, 19, 20, 21],
    [1, 22, 23, 2, 4, 24, 28, 7, 25, 9, 26, 27],
  ];
  // Override only the named library presets. Saved decks contain explicit IDs.
  const signature: Record<number, number[]> = {
    2: [1, 22, 23, 2, 4, 24, 28, 7, 25, 9, 26, 11],
    4: [0, 12, 13, 14, 3, 7, 16, 17, 8, 19, 20, 21],
    7: [0, 12, 13, 14, 3, 6, 16, 9, 8, 10, 20, 21],
    12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 25, 10, 11],
    13: [0, 12, 13, 2, 3, 15, 16, 17, 25, 19, 20, 21],
  };
  return (signature[f * 3 + index] ?? kits[index]).map((i) => f * 29 + i);
}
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
  ["First Sky", "Add the base power of your strongest card here."],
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
