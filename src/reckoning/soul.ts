import { cards, validDeck, random, shuffle } from "./catalog";
import { daySeed, outcome, scores, type Duel } from "./engine";

export const grades = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Divine",
  "Eternal",
  "Relic",
];
export const tones = [
  "#d4cec5",
  "#77edb0",
  "#6acbff",
  "#c29aff",
  "#ffbe55",
  "#fc7e65",
  "#71eeff",
  "#f4e388",
  "#ffd1a0",
];
export const costs = [10, 15, 25, 40, 90, 180, 350, 600, 900];
export const orders = ["Embers", "Eclipse", "Ivory", "Tempest"];
export const keepers = [
  "Anubis",
  "The Pyre",
  "The Ferryman",
  "The Forgotten King",
  "The Last Guardian",
];
export const chapterNames = ["Ash", "Oaths", "The veil", "Rebirth"];
export const pieces = [
  "Ember border",
  "Obsidian back",
  "Sunken battlefield",
  "Celestial aura",
  "Royal profile",
];
export const prices = [750, 1000, 2500, 3500, 10000];
export const dailyDP = 150;
export const pageAward = 20;
export const pass = [50, 125, 225, 350, 500, 700, 950, 1250];
export const boons = [
  "50 Souls",
  "Standard pack",
  "25 Shards",
  "Season border",
  "Premium pack",
  "40 Shards",
  "Season back",
  "Relic God",
];
export const stamp = (now: number) => new Date(now).toISOString().slice(0, 10);
export function calendar(now: number) {
  const day = stamp(now),
    season = day.slice(0, 7),
    monday = Math.floor((now / 86400000 + 3) / 7);
  return {
    day,
    week: monday,
    season,
    boss: monday % 10,
    chapter: Math.min(3, Math.floor((Number(day.slice(8)) - 1) / 7)),
    featured: Math.floor(monday / 2) % 5,
  };
}
export type Pull = { id: number; t: number; extra?: boolean };
export type Wallet = {
  reads?: number;
  companions: number[];
  events: number[];
  observed: number;
  season: string;
  week: number;
  day: string;
  souls: number;
  dp: number;
  shards: number;
  career: number;
  bound?: number[];
  awakened?: number[];
  unmasked?: number[];
  foilTrial?: boolean;
  crowns?: string[];
  guide?: number;
  earnedToday?: number;
  seals?: number[];
  trials?: number[];
  honor?: number;
  illuminated?: number[];
  welcome: boolean;
  free: number;
  premium: number;
  copies: Record<string, number>;
  wear: Record<number, number>;
  display: number[];
  wishlist: number[];
  pages: number[];
  owned: number[];
  active: number[];
  puzzles: number[];
  gods: number[];
  trail: number[];
  today: number;
  first: boolean;
  trial: boolean;
  weekly: number;
  victories: number;
  burials: number;
  raid: boolean;
  seasonWins: number;
  count: number;
  claimed: number[];
  sealed: Pull[];
  last: Pull[];
  log: string[];
  order: number;
  seasonPortrait?: boolean;
  style: number;
  name: string;
  published: boolean;
  ranked: number;
  points: number;
  cup: number;
  bestCup: number;
};
export function fresh(now = Date.now()): Wallet {
  const { season, week, day } = calendar(now);
  return {
    companions: [0],
    events: [],
    observed: 0,
    season,
    week,
    day,
    souls: 0,
    dp: 0,
    shards: 0,
    career: 0,
    earnedToday: 0,
    seals: Array(10).fill(0),
    illuminated: [],
    welcome: true,
    free: 1,
    premium: 0,
    copies: {},
    wear: {},
    display: [],
    wishlist: [],
    pages: [],
    owned: [],
    active: [],
    puzzles: [],
    gods: [],
    trail: [],
    today: 0,
    first: false,
    trial: false,
    weekly: 0,
    victories: 0,
    burials: 0,
    raid: false,
    seasonWins: 0,
    count: 0,
    claimed: [],
    sealed: [],
    last: [],
    log: [],
    order: -1,
    style: 0,
    name: "Gravekeeper",
    published: false,
    ranked: 0,
    points: 0,
    cup: 0,
    bestCup: 0,
  };
}
export function roll(old: Wallet, now: number): Wallet {
  const v = structuredClone(old),
    { season, week, day } = calendar(now);
  if (v.crowns === undefined && v.dp >= 500) v.crowns = [v.season];
  if (v.season !== season)
    Object.assign(v, { season, dp: 0, seasonWins: 0, claimed: [], points: 0 });
  if (v.week !== week)
    Object.assign(v, {
      week,
      weekly: 0,
      victories: 0,
      burials: 0,
      raid: false,
      ranked: 0,
      cup: 0,
      bestCup: 0,
    });
  if (v.day !== day)
    Object.assign(v, {
      day,
      today: 0,
      earnedToday: 0,
      first: false,
      trial: false,
    });
  return v;
}
export const keyOf = (id: number, t: number) => id + "-" + t;
export const countOf = (v: Wallet, id: number, t: number) =>
  v.copies[keyOf(id, t)] || 0;
export const found = (v: Wallet, id: number) => v.wear[id] !== undefined;
export const collected = (v: Wallet) => Object.keys(v.wear).map(Number);
export const pageList = Array.from({ length: 31 }, (_, i) =>
  Array.from({ length: 5 }, (_, j) => 5 * i + j),
);
export function log(v: Wallet, text: string) {
  v.log = [text, ...v.log].slice(0, 18);
}
export function pay(v: Wallet, souls: number, dp: number, why: string) {
  dp = Math.min(dp, Math.max(0, dailyDP - (v.earnedToday || 0)));
  v.earnedToday = (v.earnedToday || 0) + dp;
  v.souls += souls;
  v.dp += dp;
  if (
    v.dp >= 500 &&
    dp > 0 &&
    !v.crowns?.includes(v.season) &&
    (v.crowns?.length || 0) < 12
  ) {
    (v.crowns ??= []).push(v.season);
    log(v, "Crown earned · Choose alternate art");
  }
  v.career += dp;
  log(v, why + " · +" + souls + " Souls · +" + dp + " DP");
}
export function give(v: Wallet, id: number, t: number): Pull {
  if (!Number.isInteger(id) || !cards[id] || !Number.isInteger(t) || !grades[t])
    throw Error("Unknown edition");
  const k = keyOf(id, t),
    extra = !!v.copies[k];
  v.copies[k] = (v.copies[k] || 0) + 1;
  if ((v.wear[id] ?? -1) < t) v.wear[id] = t;
  if (!v.display.includes(id) && v.display.length < 3) v.display.push(id);
  v.wishlist = v.wishlist.filter((n) => n !== id);
  const page = Math.floor(id / 5);
  if (!v.pages.includes(page) && pageList[page].every((n) => found(v, n))) {
    v.pages.push(page);
    pay(v, pageAward, 0, "Album page " + (page + 1));
  }
  return { id, t, extra };
}
export function earn(
  old: Wallet,
  now: number,
  mode: string,
  d: Duel,
  n?: number,
  complete = false,
): Wallet {
  const v = roll(old, now),
    win = outcome(scores(d)) > 0;
  if (
    !d.over ||
    mode === "Creator Cup" ||
    mode === "Pass & play" ||
    mode === "Tutorial"
  )
    return v;
  if (mode === "Puzzles") {
    if (
      win &&
      Number.isInteger(n) &&
      n! >= 0 &&
      n! < 4 &&
      !v.puzzles.includes(n!)
    ) {
      v.puzzles.push(n!);
      pay(v, 50, 25, "Puzzle solved");
    }
    return v;
  }
  if (
    d.history.length !== 6 ||
    v.today >= 20 ||
    d.sides[0].lanes.flat().length < 2
  )
    return v;
  v.today++;
  if (win && d.sides[0].caught) v.reads = (v.reads || 0) + 1;
  delete v.foilTrial;
  v.count++;
  v.weekly++;
  pay(v, win ? 20 : 10, win ? 10 : 5, win ? "Victory" : "Duel");
  if (v.count % 5 === 0) {
    v.free++;
    log(v, "Five duels · +1 pack");
  }
  if (win) {
    v.seasonWins++;
    v.victories++;
    if (!v.first) {
      v.first = true;
      pay(v, 50, 25, "First win");
    }
    if (v.victories === 5) pay(v, 200, 40, "Five weekly wins");
    if (d.boss !== undefined) {
      const boss = d.boss - 145;
      if (!v.gods.includes(boss)) {
        v.gods.push(boss);
        pay(v, 100, 25, "First God victory");
      }
      if (mode === "God raid" && d.sides[0].used) {
        const marks = (v.seals ??= Array(10).fill(0));
        if (marks[boss] < 3) {
          const n = ++marks[boss];
          if (n === 3) (v.illuminated ??= []).push(d.boss);
          log(
            v,
            cards[d.boss].name +
              (n === 3
                ? " · Oracle art equipped"
                : " · Oracle seal " + n + "/3"),
          );
        }
      }
      if (mode === "God raid" && d.sides[0].used && old.seals?.[boss] === 3) {
        const wins = (v.trials ??= Array(10).fill(0));
        if (wins[boss] < 5) {
          wins[boss] = Math.min(5, wins[boss] + (d.sides[0].caught ? 2 : 1));
          if (wins[boss] === 5) {
            v.premium++;
            log(
              v,
              "Eclipse mastery · " + cards[d.boss].name + " · +1 premium pack",
            );
          }
        }
      }
      if (!v.raid && boss === calendar(now).boss) {
        v.raid = true;
        v.premium++;
        give(v, d.boss, 4);
        log(v, "Weekly God · Legendary edition and premium pack");
      }
    }
    if (complete) {
      pay(v, 120, 35, "Run completed");
    }
  }
  if (d.sides[0].used && ++v.burials === 3) {
    v.shards += 10;
    log(v, "Three weekly Burials · +10 Shards");
  }
  if (mode === "Daily Trial" && !v.trial) {
    v.trial = true;
    pay(v, 50, 25, "Daily Trial");
  }
  if (win && mode === "Eclipse" && !v.events.includes(Math.floor(v.week / 2))) {
    v.events.push(Math.floor(v.week / 2));
    v.premium++;
    log(v, "Eclipse · Premium pack");
  }
  const unlock = [
    true,
    v.count >= 3,
    v.burials >= 3,
    v.gods.length >= 1,
    complete && win,
  ];
  for (let i = 1; i < 5; i++)
    if (unlock[i] && !v.companions.includes(i)) {
      v.companions.push(i);
      v.shards += 10;
      log(v, keepers[i] + " portrait unlocked · +10 Shards");
    }
  if (mode === "Ranked") {
    v.ranked++;
    v.points += win ? 3 : 1;
    if (v.ranked <= 5 && win) v.cup++;
    v.bestCup = Math.max(v.bestCup, v.cup);
    if (v.ranked === 5 && v.cup >= 3) {
      v.premium++;
      log(v, "Five-match cup · +1 premium pack");
    }
  }
  return v;
}
export function draw(
  seed: number,
  premium: boolean,
  welcome: boolean,
  feature: number,
): Pull[] {
  const rng = random(seed),
    pool = shuffle(
      cards.map((c) => c.id),
      rng,
    );
  const god = welcome ? 154 : 145 + Math.floor(rng() * 10);
  const pick = pool.filter((x) => x !== god),
    featured = pick.find((x) => cards[x].f === feature)!;
  const rest = pick.filter((x) => x !== featured);
  return [
    featured,
    ...rest.slice(0, 3),
    welcome || premium ? god : rest[3],
  ].map((id, i) => {
    const a = rng() * 10000;
    const tier =
      a < 10
        ? 8
        : a < 50
          ? 7
          : a < 150
            ? 6
            : a < 400
              ? 5
              : a < 1000
                ? 4
                : a < 2200
                  ? 3
                  : a < 4300
                    ? 2
                    : a < 6800
                      ? 1
                      : 0;
    return {
      id,
      t: Math.max(
        tier,
        i === 4 ? (welcome ? 6 : premium ? 4 : 2) : premium ? 1 : 0,
      ),
    };
  });
}
export type Command = {
  op: string;
  id?: number;
  t?: number;
  premium?: boolean;
  name?: string;
  on?: boolean;
};
export const keysLeft = (v: Wallet) =>
  Math.min(12, 1 + Math.floor(v.count / 20)) - (v.bound?.length || 0);
export const awakenedArt = (v: Wallet | undefined, i: number) =>
  !!v?.awakened?.includes(i) && !v.unmasked?.includes(i);
export function act(old: Wallet, x: Command, now: number, seed: number) {
  const v = roll(old, now),
    id = x.id ?? -1,
    t = x.t ?? -1,
    op = x.op;
  function need(ok: any, why = "Unavailable") {
    if (!ok) throw Error(why);
  }
  const has = () =>
    Number.isInteger(id) &&
    !!cards[id] &&
    Number.isInteger(t) &&
    !!grades[t] &&
    countOf(v, id, t) > 0;
  function spend(cost: number) {
    need(v.souls >= cost, "Earn more Souls");
    v.souls -= cost;
  }
  function toggle(a: number[], i: number, max: number) {
    return a.includes(i) ? a.filter((z) => z !== i) : [i, ...a].slice(0, max);
  }
  if (op === "bind" || op === "awaken" || op === "guide" || op === "revert") {
    need(Number.isInteger(id) && id >= 0 && id < 12, "Unknown card");
    const owned = (v.bound ??= []),
      awakened = (v.awakened ??= []);
    if (op === "bind") {
      need(!owned.includes(id) && keysLeft(v) > 0, "Earn another Etching key");
      owned.push(id);
    } else {
      need(owned.includes(id), "Unlock this edition first");
      if (op === "awaken") {
        need(
          !awakened.includes(id) && awakened.length < (v.crowns?.length || 0),
          "Earn a Crown at 500 seasonal DP",
        );
        awakened.push(id);
      }
    }
    if (op === "revert") {
      need(awakened.includes(id));
      v.unmasked = toggle(v.unmasked || [], id, 12);
    }
    v.guide = id;
    v.seasonPortrait = false;
  } else if (op === "classicArt") {
    delete v.guide;
  } else if (op === "open") {
    need(!v.sealed.length, "Finish your reveal");
    const welcome = v.welcome && !x.premium;
    if (welcome) v.welcome = false;
    if (x.premium) {
      if (v.premium) v.premium--;
      else spend(500);
    } else if (v.free) v.free--;
    else spend(150);
    v.sealed = draw(seed, !!x.premium, welcome, calendar(now).featured).map(
      (p) => give(v, p.id, p.t),
    );
    v.last = v.sealed;
    log(
      v,
      (welcome ? "Welcome" : x.premium ? "Premium" : "Standard") +
        " pack · 5 editions",
    );
  } else if (op === "done") v.sealed = [];
  else if (op === "wear") {
    need(has());
    v.wear[id] = t;
  } else if (op === "pin") {
    need(found(v, id) && Number.isInteger(id));
    v.display = toggle(v.display, id, 3);
  } else if (op === "wish") {
    need(!found(v, id) && Number.isInteger(id) && cards[id]);
    v.wishlist = toggle(v.wishlist, id, 5);
  } else if (op === "dust") {
    need(has() && countOf(v, id, t) > 1, "Keep your last copy");
    v.copies[keyOf(id, t)]--;
    const amount = Math.max(2, Math.floor(costs[t] / 3));
    v.shards += amount;
    log(v, "Recycled " + cards[id].name + " · +" + amount + " Shards");
  } else if (op === "craft") {
    need(
      Number.isInteger(id) &&
        cards[id] &&
        Number.isInteger(t) &&
        grades[t] &&
        !has(),
    );
    need(v.shards >= costs[t], "Earn more Shards");
    v.shards -= costs[t];
    give(v, id, t);
    log(v, "Crafted " + grades[t] + " " + cards[id].name);
  } else if (op === "bundle") {
    spend(100);
    v.shards += 10;
    log(v, "100 Souls → 10 Shards");
  } else if (op === "honor") {
    need(
      Number.isInteger(id) &&
        id >= 145 &&
        id < 155 &&
        v.trials?.[id - 145] === 5,
      "Complete the Eclipse trial first",
    );
    if (v.honor === id) delete v.honor;
    else v.honor = id;
  } else if (op === "oracle") {
    need(
      Number.isInteger(id) &&
        id >= 145 &&
        id < 155 &&
        v.seals?.[id - 145] === 3,
      "Win three raids with Burial",
    );

    v.illuminated = toggle(v.illuminated || [], id, 10);
  } else if (op === "tryfoil") {
    need(!v.owned.includes(7));
    v.foilTrial = !v.foilTrial;
  } else if (op === "foil") {
    if (!v.owned.includes(7)) {
      spend(500);
      v.owned.push(7);
      log(v, "Unlocked Eclipse foil");
    }
    delete v.foilTrial;
    v.active = toggle(v.active, 7, 10);
  } else if (op === "item") {
    need(Number.isInteger(id) && pieces[id]);
    if (!v.owned.includes(id)) {
      spend(prices[id]);
      v.owned.push(id);
      log(v, "Unlocked " + pieces[id]);
    }
    v.active = toggle(v.active, id, 10);
  } else if (op === "claim") {
    need(
      Number.isInteger(id) &&
        pass[id] &&
        v.dp >= pass[id] &&
        !v.claimed.includes(id),
    );
    v.claimed.push(id);
    if (id === 0) v.souls += 50;
    if (id === 1) v.free++;
    if (id === 2) v.shards += 25;
    if (id === 3 || id === 6) {
      const reward = id === 3 ? 5 : 6;
      if (!v.owned.includes(reward)) v.owned.push(reward);
      if (!v.active.includes(reward)) v.active.push(reward);
    }
    if (id === 4) v.premium++;
    if (id === 5) v.shards += 40;
    if (id === 7) give(v, 145 + (daySeed(v.season) % 10), 8);
    log(v, "Season · " + boons[id]);
  } else if (op === "seasonStyle") {
    need((id === 5 || id === 6) && v.owned.includes(id));
    v.active = toggle(v.active, id, 10);
  } else if (op === "identity") {
    need(
      typeof x.name === "string" &&
        /^[a-zA-Z0-9 _-]{2,18}$/.test(x.name.trim()),
      "Use 2–18 letters, numbers, spaces or dashes",
    );
    v.name = x.name!.trim();
    v.published = !!x.on;
  } else if (op === "companion") {
    need(v.companions.includes(id));
    v.style = id;
    v.seasonPortrait = true;
  } else if (op === "order") {
    need(
      Number.isInteger(id) && orders[id] && (v.order < 0 || v.points === 0),
      "Order locked for this season",
    );
    v.order = id;
  } else throw Error("Unknown request");
  return v;
}
export function challenge(deck: number[]) {
  if (!validDeck(deck)) throw Error("Check your deck");
  return deck
    .map((i) => i.toString(36).padStart(2, "0"))
    .join("")
    .toUpperCase();
}
export function decode(s: string) {
  const list = /^[a-z0-9]{24}$/i.test(s)
    ? s.match(/../g)!.map((x) => parseInt(x, 36))
    : [];
  return validDeck(list) ? list : undefined;
}
