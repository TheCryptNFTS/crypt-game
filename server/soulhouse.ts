import { honours } from "../src/reckoning/honors";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { validDeck, cards, deckFor, archetype } from "../src/reckoning/catalog";
import {
  spotlight,
  daily,
  daySeed,
  empty,
  start,
  outcome,
  resolve,
  scores,
  type Duel,
} from "../src/reckoning/engine";
import { think } from "../src/reckoning/ai";
import {
  newRun,
  expedition,
  nextFloor,
  offers,
  selectRelic,
  puzzle,
  route,
  switchBoss,
  type Run,
} from "../src/reckoning/expedition";
import {
  act,
  earn,
  roll,
  fresh,
  give,
  log,
  calendar,
  stamp,
  countOf,
  keyOf,
  orders,
  type Wallet,
} from "../src/reckoning/soul";
const token = (n = 8) => randomBytes(n).toString("hex").toUpperCase();
const tag = (key: string) =>
  createHash("sha256").update(key).digest("hex").slice(0, 10).toUpperCase();
type Ticket = {
  ticket: string;
  d: Duel;
  mode: string;
  n: number;
  until: number;
  level: number;
  persona: number;
  run?: Run;
  contest?: string;
};
type Offer = { ref: string; from: string; id: number; t: number; want: number };
type User = {
  circle?: string[];
  form?: Record<string, string[]>;
  series?: Record<string, [number, number, number]>;
  orderReward?: string;
  dare?: {
    seal: string;
    to: number;
    tell: number;
    until: number;
    answers: Record<string, number>;
  };
  hasRecovery?: boolean;
  library?: { decks: number[][]; active: number };
  v: Wallet;
  rev: number;
  deck?: number[];
  inviter?: string;
  invites: number;
  refDone?: boolean;
  game?: Ticket;
  run?: Run;
};
type Cup = {
  host: string;
  week: number;
  deck: number[];
  entrants: string[];
  results: { id: string; win: number; margin: number }[];
};
type House = {
  recovery?: Record<string, string>;
  cups: Record<string, Cup>;
  users: Record<string, User>;
  links: Record<string, string>;
  pins: Record<string, { target: string; until: number }>;
  offers: Offer[];
  raid: { week: number; hits: number; won: string[] };
};
function check(ok: unknown, message = "Invalid move"): asserts ok {
  if (!ok) throw Error(message);
}
const index = (n: number, max: number) =>
  Number.isInteger(n) && n >= 0 && n < max;
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export class Soulhouse {
  touched = new Set<string>();
  data: House = {
    cups: {},
    users: {},
    links: {},
    pins: {},
    offers: [],
    raid: { week: -1, hits: 0, won: [] },
  };
  owner(key: string) {
    return this.data.links[key] || key;
  }
  user(id: string, now: number) {
    this.touched.add(id);
    const u = (this.data.users[id] ??= { v: fresh(now), rev: 0, invites: 0 });
    if (u.v.day !== stamp(now)) {
      u.v = roll(u.v, now);
      u.rev++;
    }
    if (this.data.raid.week !== calendar(now).week)
      this.data.raid = { week: calendar(now).week, hits: 0, won: [] };
    return u;
  }
  score(
    key: string,
    d: Duel,
    mode: string,
    now: number,
    n?: number,
    complete = false,
  ) {
    const id = tag(key),
      u = this.user(id, now),
      v = earn(u.v, now, mode, d, n, complete);
    if (v.count > u.v.count) {
      if (
        d.boss === 145 + calendar(now).boss &&
        outcome(scores(d)) > 0 &&
        !this.data.raid.won.includes(id)
      ) {
        this.data.raid.hits++;
        this.data.raid.won.push(id);
      }
      if (u.inviter && !u.refDone && v.ranked >= 3) {
        const ref = this.user(u.inviter, now);
        if (ref.invites < 10) {
          ref.invites++;
          ref.v.free++;
          log(ref.v, "Invited player completed three ranked games · +1 pack");
          ref.rev++;
        }
        u.refDone = true;
        v.free++;
        log(v, "Rival challenge · +1 pack");
      }
    }
    u.v = v;
    u.rev++;
  }
  recordSeries(left: string, right: string, result: number, now: number) {
    for (const [a, b, sign] of [
      [left, right, 1],
      [right, left, -1],
    ] as const) {
      const player = this.user(tag(a), now),
        other = tag(b);
      if (!player.circle?.includes(other)) continue;
      const records = (player.series ??= {});
      const row = (records[other] ??= [0, 0, 0]);
      const index = 1 - Math.sign(sign * result);
      row[index]++;
      const form = (player.form ??= {});
      form[other] = [...(form[other] || []), ["W", "D", "L"][index]].slice(-5);
    }
  }
  profile(id: string, now: number, ratings: Record<string, number>) {
    const u = this.user(id, now),
      v = u.v;
    return {
      id,
      style: v.style,
      badges: honours(v)
        .filter((x) => x.earned)
        .map((x) => x.name),
      honor: v.honor,
      name: v.name,
      display: v.display.map((i) => ({ id: i, t: v.wear[i] })),
      order: v.order,
      points: v.points,
      cup: v.cup,
      ranked: v.ranked,
      dp: v.dp,
      career: v.career,
      count: Object.keys(v.wear).length,
      gods: v.gods.length,
      deck: u.deck,
      rating: ratings[id] ?? 1000,
    };
  }
  handle(key: string, c: any, now: number, ratings: Record<string, number>) {
    check(c && typeof c.op === "string");
    const id = tag(key),
      u = this.user(id, now),
      v = u.v,
      all = this.data,
      op = c.op;
    const info: any = {};
    all.cups ??= {};
    const cid = (host: string) => host + "-" + v.week;
    const host =
      typeof c.host === "string" && /^[A-F0-9]{10}$/.test(c.host) ? c.host : id;
    const cup = all.cups[cid(host)];
    function publicCup(k: Cup) {
      return {
        host: k.host,
        deck: k.deck,
        entered: k.entrants.includes(id),
        count: k.entrants.length,
        results: k.results.slice(0, 20),
      };
    }

    const target =
      typeof c.dare === "string" && /^[A-F0-9]{10}$/.test(c.dare)
        ? all.users[c.dare]?.dare
        : undefined;
    const valid =
      target && target.seal === c.seal && target.until > now && c.dare !== id;
    const orderPoints = (i: number) =>
      Object.values(all.users).reduce(
        (sum, r) =>
          sum + (r.v.order === i && r.v.season === v.season ? r.v.points : 0),
        0,
      );
    if (op === "circle") {
      check(
        typeof c.id === "string" &&
          /^[A-F0-9]{10}$/.test(c.id) &&
          id !== c.id &&
          typeof c.add === "boolean",
        "Choose another collector",
      );
      const saved = (u.circle ??= []);
      if (c.add) {
        check(
          all.users[c.id]?.v.published &&
            saved.length < 30 &&
            !saved.includes(c.id),
          "Choose an unsaved public collector · 30 maximum",
        );
        saved.push(c.id);
      } else {
        u.circle = saved.filter((k) => k !== c.id);
        if (u.series) delete u.series[c.id];
        if (u.form) delete u.form[c.id];
      }
    } else if (op === "orderChest") {
      check(
        v.order >= 0 &&
          v.points >= 5 &&
          orderPoints(v.order) >= 50 &&
          u.orderReward !== v.season,
        "Contribute 5 of 50 Order points this month",
      );
      u.orderReward = v.season;
      v.premium++;
      log(v, "Order chest · +1 premium pack");
    } else if (op === "dare") {
      check(
        [0, 2].includes(c.to) && [0, 2].includes(c.tell),
        "Choose left or right",
      );
      u.dare = {
        seal: token(12),
        to: c.to,
        tell: c.tell,
        until: now + 86400000,
        answers: {},
      };
    } else if (op === "answer") {
      check(
        valid &&
          target &&
          target.answers[id] == null &&
          Object.keys(target.answers).length < 128 &&
          [0, 2].includes(c.pick),
        "Challenge unavailable",
      );
      target!.answers[id] = c.pick;
      this.touched.add(c.dare);
    } else if (op === "read") {
    } else if (op === "host") {
      check(!all.cups[cid(id)] && validDeck(c.deck), "One cup per week");
      for (const [k, entry] of Object.entries(all.cups))
        if (entry.week < v.week - 1) delete all.cups[k];
      all.cups[cid(id)] = {
        host: id,
        week: v.week,
        deck: c.deck,
        entrants: [],
        results: [],
      };
    } else if (op === "town") {
      if (cup) info.contest = publicCup(cup);
      info.hosting = !!all.cups[cid(id)];

      const rows = Object.keys(all.users)
        .filter((i) => all.users[i].v.published)
        .map((i) => this.profile(i, now, ratings));
      info.rows = rows
        .sort((a, b) => b.points - a.points || b.rating - a.rating)
        .slice(0, 30);
      info.cup = rows
        .filter((a) => a.ranked >= 5)
        .sort((a, b) => b.cup - a.cup || b.rating - a.rating)
        .slice(0, 10);
      info.clans = orders.map((_, i) =>
        Object.values(all.users).reduce(
          (sum, r) =>
            sum + (r.v.order === i && r.v.season === v.season ? r.v.points : 0),
          0,
        ),
      );
      info.circle = (u.circle || []).map((k) => {
        const other = all.users[k];
        return {
          id: k,
          name: other?.v.published ? other.v.name : "Private collector",
          shared: !!(
            v.published &&
            other?.v.published &&
            other.circle?.includes(id)
          ),
          form: u.form?.[k] || [],
          record: u.series?.[k] || [0, 0, 0],
          visible: !!other?.v.published,
        };
      });
      info.orderClaimed = u.orderReward === v.season;
      info.offers = all.offers.slice(-80).reverse();
      info.bids = all.offers.filter((o) => o.from === id);
      if (
        c.lookup &&
        /^[0-9A-F]{10}$/.test(c.lookup) &&
        all.users[c.lookup]?.v.published
      )
        info.person = this.profile(c.lookup, now, ratings);
    } else if (op === "saveDecks") {
      check(
        Array.isArray(c.decks) &&
          c.decks.length === 5 &&
          c.decks.every(validDeck) &&
          index(c.active, 5),
        "Invalid deck library",
      );
      u.library = { decks: c.decks, active: c.active };
    } else if (op === "backup") {
      check(c.rev === u.rev, "Refresh before creating a recovery code");
      check(
        Array.isArray(c.decks) &&
          c.decks.length === 5 &&
          c.decks.every(validDeck) &&
          index(c.active, 5),
        "Invalid decks",
      );
      u.library = { decks: c.decks, active: c.active };
      const codes = (all.recovery ??= {});
      for (const [hash, target] of Object.entries(codes))
        if (target === key) delete codes[hash];
      const secret = token(24);
      codes[digest(secret)] = key;
      u.hasRecovery = true;
      info.backup = secret.match(/.{8}/g)!.join("-");
    } else if (op === "restore") {
      check(typeof c.secret === "string", "Enter a recovery code");
      const secret = c.secret.replace(/[- ]/g, "").toUpperCase();
      const hash = digest(secret);
      const target = all.recovery?.[hash];
      check(
        /^[0-9A-F]{48}$/.test(secret) && target && target !== key,
        "Invalid, used or current account code",
      );
      check(
        !u.hasRecovery && !Object.values(all.links).includes(key),
        "Restore in a new browser",
      );
      check(
        !v.count &&
          !v.puzzles.length &&
          v.welcome &&
          !v.published &&
          !u.game &&
          !u.library &&
          !u.inviter &&
          !v.career &&
          v.order < 0 &&
          !this.data.offers.some((x) => x.from === id),
        "Restore before playing or collecting in this browser",
      );
      const owner = this.user(tag(target), now);
      delete all.recovery![hash];
      all.links[key] = target;
      owner.hasRecovery = false;
      owner.rev++;
      return this.handle(target, { op: "read" }, now, ratings);
    } else if (op === "pinCode") {
      for (const [pin, x] of Object.entries(all.pins))
        if (x.target === key || x.until <= now) delete all.pins[pin];
      info.pin = token(8);
      all.pins[info.pin] = { target: key, until: now + 300000 };
    } else if (op === "attach") {
      check(!u.hasRecovery, "Link from a new browser");
      check(typeof c.pin === "string" && /^[0-9A-F]{16}$/.test(c.pin));
      const pin = all.pins[c.pin];
      check(
        pin && pin.until > now && pin.target !== key,
        "Expired or invalid link",
      );
      check(!Object.values(all.links).includes(key), "Link from a new browser");
      all.links[key] = pin.target;
      delete all.pins[c.pin];
      return this.handle(pin.target, { op: "read" }, now, ratings);
    } else if (op === "invite") {
      check(
        typeof c.id === "string" &&
          /^[0-9A-F]{10}$/.test(c.id) &&
          id !== c.id &&
          all.users[c.id] &&
          !u.inviter &&
          !v.count,
        "Invitation is for new players only",
      );
      u.inviter = c.id;
    } else if (op === "raidPrize") {
      check(
        all.raid.hits >= 5 && v.raid && !v.trail.includes(v.week),
        "Defeat the weekly God with four other players this week",
      );
      v.trail.push(v.week);
      v.premium++;
      log(v, "Community raid · +1 premium pack");
    } else if (op === "list") {
      const { id: item, t, want } = c;
      check(
        index(item, 155) &&
          index(want, 155) &&
          item !== want &&
          index(t, 9) &&
          countOf(v, item, t) > 1,
        "Offer a spare edition",
      );
      check(
        !all.offers.some((o) => o.from === id),
        "Cancel your existing offer first",
      );
      v.copies[keyOf(item, t)]--;
      all.offers.push({ id: item, want, t, from: id, ref: token() });
    } else if (op === "cancel" || op === "trade") {
      const i = all.offers.findIndex((o) => o.ref === c.ref),
        o = all.offers[i];
      check(o, "Offer closed");
      if (op === "cancel") {
        check(o.from === id);
        give(v, o.id, o.t);
      } else {
        check(
          o.from !== id && countOf(v, o.want, o.t) > 1,
          "A matching spare is required",
        );
        const seller = this.user(o.from, now);
        v.copies[keyOf(o.want, o.t)]--;
        give(v, o.id, o.t);
        give(seller.v, o.want, o.t);
        log(seller.v, "Trade received · " + cards[o.want].name);
        log(v, "Trade received · " + cards[o.id].name);
        seller.rev++;
      }
      all.offers.splice(i, 1);
    } else if (op === "begin") {
      const { mode, n = 0, deck, other, level = 1, persona = 6 } = c;
      check(
        validDeck(deck) && index(level, 3) && index(persona, 7) && index(n, 10),
      );
      const seed = randomInt(2 ** 32);
      let d: Duel,
        ai = level,
        style = persona,
        run: Run | undefined;
      if (mode === "Creator Cup") {
        check(
          cup && !cup.entrants.includes(id) && cup.entrants.length < 128,
          "Entry already used or cup closed",
        );
        d = start(daySeed(cid(host)), cup.deck, cup.deck);
        d.variant = true;
        ai = 2;
        style = 6;
        cup.entrants.push(id);
      } else if (mode === "Eclipse") {
        const f = calendar(now).featured;
        d = start(
          daySeed("eclipse" + Math.floor(v.week / 2)),
          archetype(f, 1),
          archetype((f + 1) % 5, 2),
        );
        d.variant = true;
        ai = 1;
        style = 3;
      } else if (mode === "Puzzles") {
        check(n < 4);
        d = puzzle(n);
      } else if (mode === "Daily Trial") {
        d = daily(stamp(now));
        ai = 1;
        style = 6;
      } else if (
        ["Descent", "Campaign", "Endless", "Crown Cup"].includes(mode)
      ) {
        check(n < 2 && c.run && Number.isInteger(c.run.seed));
        const saved = u.run;
        if (!saved || saved.seed !== c.run.seed || mode !== saved.kind) {
          check(
            c.run.floor === 0 && validDeck(c.run.deck),
            "Restart this run on the arena",
          );
          run = newRun(mode, c.run.deck, c.run.seed >>> 0);
        } else {
          run = saved;
          if (run.choice) {
            const relic = c.run.relics.at(-1);
            check(
              offers(run).includes(relic) &&
                (relic !== 7 || run.deck.includes(c.run.upgrade)),
              "Choose a valid relic",
            );
            run = selectRelic(
              run,
              relic,
              relic === 7 ? c.run.upgrade : undefined,
            );
          }
        }
        check(run.floor === c.run.floor, "Refresh the campaign");
        u.run = run;
        d = expedition(run, n);
        ai = Math.min(2, Math.floor(run.floor / 2));
        style = route(run, n).persona;
      } else if (mode === "Challenge") {
        check(validDeck(other));
        d = start(seed, deck, other);
      } else if (mode === "Spotlight") {
        check(
          v.last.some((q) => q.id === 145 + n),
          "Choose a God from your last pack",
        );
        d = spotlight(seed, 145 + n);
      } else if (mode === "Solo duel")
        d = start(seed, deck, deckFor((cards[deck[0]].f + 1 + (seed % 4)) % 5));
      else {
        check(
          ["Draft", "The Reckoning", "God raid", "Keeper duel"].includes(mode),
        );
        d = start(
          seed,
          deck,
          archetype(mode === "God raid" ? 5 : (seed + 1) % 5, n % 3),
        );
        if (mode === "God raid") {
          switchBoss(d, n);
          ai = 2;
          style = n % 7;
        }
        if (mode === "The Reckoning") d.variant = true;
      }
      u.game = {
        mode,
        n,
        d,
        level: ai,
        persona: style,
        until: now + 3600000,
        ticket: token(),
        run,
        contest: mode === "Creator Cup" ? cid(host) : undefined,
      };
      info.start = u.game;
    } else if (op === "abandon") {
      if (u.game?.ticket === c.ticket) {
        if (u.game?.run) u.run = nextFloor(u.game.run, false);
        delete u.game;
      }
    } else if (op === "finish") {
      const g = u.game;
      check(
        g && g.ticket === c.ticket && g.until >= now,
        "Match already settled or expired",
      );
      check(
        Array.isArray(c.plans) && c.plans.length === 7 - g.d.round,
        "Incomplete duel",
      );
      let d = g.d;
      for (const p of c.plans)
        d = resolve(d, [
          p,
          g.mode === "Puzzles" ? empty() : think(d, 1, g.level, g.persona),
        ]);
      check(d.over);
      const won = outcome(scores(d)) > 0;
      if (g.contest) {
        const board = all.cups[g.contest],
          m = scores(d);
        if (board) {
          board.results.push({
            id,
            win: outcome(m),
            margin: m[0].reduce((a, b, i) => a + b - m[1][i], 0),
          });
          board.results.sort((a, b) => b.win - a.win || b.margin - a.margin);
        }
      }
      if (g.run) u.run = nextFloor(g.run, won);
      this.score(key, d, g.mode, now, g.n, !!g.run && !u.run && won);
      delete u.game;
    } else {
      check(c.rev === u.rev, "Vault changed. Refresh and try again.");
      if (op === "identity")
        check(validDeck(c.deck), "Choose an equipped deck");
      u.v = act(v, c, now, randomInt(2 ** 32));
      if (op === "identity") u.deck = c.deck;
    }
    if (!["read", "town", "begin", "pinCode", "finish"].includes(op)) u.rev++;
    if (op === "town" || op === "answer" || op === "dare") {
      if (valid && target) {
        const pick = target.answers[id];
        info.bluff = {
          tell: target.tell,
          full: Object.keys(target.answers).length >= 128,
          ...(pick != null ? { pick, to: target.to } : {}),
        };
      }
      if (u.dare && u.dare.until > now) {
        const { answers, ...own } = u.dare,
          picks = Object.values(answers);
        info.mine = {
          ...own,
          hits: picks.filter((x) => x === own.to).length,
          total: picks.length,
        };
      }
    }
    return {
      id,
      hasRecovery: !!u.hasRecovery,
      library: u.library,
      v: u.v,
      rev: u.rev,
      raid: all.raid.hits,
      invites: u.invites,
      inviter: u.inviter,
      ...info,
    };
  }
}
export const publicTag = tag;
