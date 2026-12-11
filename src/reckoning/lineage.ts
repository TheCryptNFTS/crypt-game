import { cards, deckFor, validDeck } from "./catalog";
import type { Wallet } from "./soul";
export const legends = [
  [
    4,
    "Grim",
    "Candle thief",
    "#ffc75a",
    "Leave a light on for me.",
    "Grim stole a candle from the King’s funeral. Every time he blows it out, someone wakes up.",
    "He finally saw the name on the wick. It was his own.",
    "One more light.",
    1.24,
  ],
  [
    62,
    "Ash",
    "The firebird",
    "#ff7654",
    "I remember every fire.",
    "Ash wakes under a different sky each time she burns. Grim keeps a journal so she remembers her friends.",
    "She came back singing the song he sang at their first meeting.",
    "Let the sky burn.",
    1.04,
  ],
  [
    70,
    "Briar",
    "The wandering wood",
    "#97df7b",
    "Stand still. Listen to the roots.",
    "A village grew between his antlers. He walks so gently the bells in its tiny tower never ring.",
    "At sunrise a bell rang once. The village had a visitor.",
    "The roots remember.",
    0.58,
  ],
  [
    102,
    "Vex",
    "Keeper of mirrors",
    "#d790ff",
    "Which of us did you see?",
    "Vex makes a mask for every lie she tells. Her favourite is the one that looks like her.",
    "She broke it in two and gave the other half to her reflection.",
    "You chose the wrong face.",
    1.18,
  ],
  [
    139,
    "Aurel",
    "The hollow king",
    "#f6ba60",
    "A crown makes a poor pillow.",
    "Aurel built a door that would open only for a king. On the day he died, his hound walked straight through.",
    "He left the crown beside the door and heard a familiar bark.",
    "The throne is mine.",
    0.61,
  ],
  [
    130,
    "Nera",
    "The tide keeper",
    "#55e4e0",
    "I saved you a seat.",
    "Nera ferries the forgotten across a black sea. She counts the lanterns each evening. One is always missing.",
    "Tonight a light answered from the far bank.",
    "The tide turns.",
    0.91,
  ],
  [
    27,
    "Pip",
    "Frost cub",
    "#8ddfff",
    "You found me! Again!",
    "Pip leaves a trail of little stars. Everyone thinks he is lost. He is mapping the way back for the others.",
    "His trail reached the sky. Even the oldest wolves followed him home.",
    "Follow my paws!",
    1.55,
  ],
  [
    52,
    "Brass",
    "The heartsmith",
    "#ff9045",
    "Hold still. I can fix that.",
    "Brass spent forty winters making a heart that would never break. On the first spring morning it asked him for a friend.",
    "He made a second heart. The two began to beat in time.",
    "Still ticking.",
    0.77,
  ],
  [
    95,
    "Luma",
    "Moth queen",
    "#cfacff",
    "Whisper. They are sleeping.",
    "Each moth carries a dream too fragile to remember. Luma guides them to the pillows of the sleepless.",
    "One landed in her palm carrying the dream of a little candle thief.",
    "Dream again.",
    1.19,
  ],
  [
    38,
    "Rook",
    "The red watch",
    "#ff5454",
    "Behind me. Always.",
    "Rook promised to hold a bridge until the last child crossed. The river dried up centuries ago. He still counts footsteps.",
    "Pip crossed the empty riverbed. At last Rook lowered his guard.",
    "Nobody gets through.",
    0.64,
  ],
  [
    92,
    "Nyx",
    "The stargazer",
    "#99aaff",
    "That star was missing yesterday.",
    "Nyx knows every star by its sound. A new one started humming beneath the cemetery gates.",
    "She followed the note to a lantern burning under the sea.",
    "I see you.",
    0.94,
  ],
  [
    132,
    "Vesper",
    "The last hour",
    "#ffde91",
    "I can lend you a moment.",
    "Each grain of sand is a second someone wished to live again. Vesper keeps one aside for herself.",
    "She spent it saying goodbye. The glass turned over on its own.",
    "Time is ours.",
    0.85,
  ],
] as const;
export const legendOf = (id: number) => legends.findIndex((x) => x[0] === id);
export function skinOf(v: Wallet | undefined, id: number) {
  const i = legendOf(id);
  return v?.guide != null && v.bound?.includes(i) ? i : -1;
}
export function keeperDeck(i: number) {
  const id = legends[i][0],
    d = deckFor(cards[id].f);
  if (!d.includes(id))
    for (let n = d.length - 1; n >= 1; n--) {
      const list = d.map((x, k) => (n === k ? id : x));
      if (validDeck(list)) return list;
    }
  return d;
}

// One continuous stroke per Keeper, in portrait order.
export const sigils = [
  "M50 8 Q49 28 34 41 Q23 68 50 70 Q79 68 68 40 L60 49 Q62 24 50 8 M50 70V88 M32 88H68",
  "M50 85 L36 63 Q8 57 7 18 L41 45 L50 24 L59 45 L93 18 Q92 57 64 63 L50 85",
  "M50 89 V50 Q12 51 14 13 M14 35 L28 30 V12 M50 50 Q88 51 86 13 M86 35 L72 30 V12",
  "M12 19 Q50 40 88 19 Q93 70 50 89 Q7 70 12 19 M24 44 L43 50 Q34 63 24 44 M76 44 L57 50 Q66 63 76 44",
  "M19 74 L10 24 L35 49 L50 13 L65 49 L90 24 L81 74 Z M23 83H77",
  "M7 61 Q39 -4 78 29 Q37 34 68 60 Q82 68 94 56 Q73 91 48 72 Q26 55 7 73",
  "M29 54 Q50 29 71 54 Q97 86 66 80 L50 76 L34 80 Q3 86 29 54 M13 32 L18 42 M37 15 L40 29 M63 15 L60 29 M87 32 L82 42",
  "M50 84 C-34 32 29 1 50 33 C71 1 134 32 50 84 M12 50H36L44 39L54 64L61 50H88",
  "M50 72 C-19 49 5 0 50 42 C95 0 119 49 50 72 C84 100 95 60 51 55 C5 60 16 100 50 72",
  "M13 25 L50 10 L87 25 Q87 69 50 91 Q13 69 13 25 M50 10V91 M18 48H82",
  "M50 6 L60 40 L94 50 L60 60 L50 94 L40 60 L6 50 L40 40 Z",
  "M21 12 H79 Q79 33 50 50 Q21 67 21 88 H79 Q79 67 50 50 Q21 33 21 12 M33 27H67 M34 78L50 67L66 78Z",
];
