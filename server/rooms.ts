import { Soulhouse, publicTag } from "./soulhouse";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cards, validDeck } from "../src/reckoning/catalog";
import {
  outcome,
  preview,
  resolve,
  scores,
  start,
  type Duel,
  type Plan,
} from "../src/reckoning/engine";

type Player = { key: string; deck: number[]; leader: number };
type Room = {
  again?: boolean[];
  next?: string;
  run?: number[];
  code: string;
  ranked: boolean;
  players: Player[];
  game?: Duel;
  plans: (Plan | null)[];
  until: number;
  quit?: number;
  delta?: number[];
  picks?: Record<string, number>;
};
const hex = (n: number) => randomBytes(n).toString("hex");
const tag = (key: string) =>
  createHash("sha256").update(key).digest("hex").slice(0, 10).toUpperCase();
type Standing = { wins: number; games: number; houses: number[] };
export class Arena {
  house = new Soulhouse();
  month = "";
  table: Record<string, Standing> = {};
  snapshot() {
    return {
      month: this.month,
      house: this.house.data,
      table: this.table,
      ratings: this.ratings,
      rooms: [...this.rooms],
    };
  }
  restore(data: ReturnType<Arena["snapshot"]>) {
    if (data.house) this.house.data = data.house;
    this.month = data.month;
    this.table = data.table;
    this.rooms = new Map(data.rooms);
    this.ratings = data.ratings;
  }
  rooms = new Map<string, Room>();
  constructor(
    public ratings: Record<string, number> = {},
    public save = () => {},
  ) {}
  settle(room: Room) {
    if (room.delta || !room.game || !room.ranked) return;
    const [a, b] = room.players.map((p) => this.ratings[p.key] ?? 1000);
    const result =
      room.quit === undefined
        ? outcome(scores(room.game))
        : room.quit === 0
          ? -1
          : 1;
    const diff = Math.round(
      28 * ((result + 1) / 2 - 1 / (1 + 10 ** ((b - a) / 400))),
    );
    room.delta = [diff, -diff];
    room.players.forEach((p, i) => {
      const row = (this.table[tag(p.key)] ??= {
        wins: 0,
        games: 0,
        houses: Array(6).fill(0),
      });
      row.games++;
      if (result === (i === 0 ? 1 : -1)) {
        row.wins++;
        row.houses[p.leader]++;
      }
      this.ratings[p.key] = (this.ratings[p.key] ?? 1000) + room.delta![i];
    });
  }
  clean(now: number) {
    for (const [code, r] of this.rooms)
      if (now > r.until) {
        if (
          !r.game ||
          r.game.over ||
          r.quit !== undefined ||
          !r.plans.some(Boolean)
        ) {
          this.rooms.delete(code);
          continue;
        }
        this.dirty = true;
        r.quit = r.plans[0] ? 1 : 0;
        r.until = now + 60000;
        this.settle(r);
      }
  }
  handle(x: any, now = Date.now()) {
    const month = new Date(now).toISOString().slice(0, 7);
    if (month !== this.month) {
      this.month = month;
      this.table = {};
    }
    const before = this.rooms.size;
    try {
      const mapped = this.house.owner(x.key);
      if (x.action === "soul") {
        if (typeof x.key !== "string" || !/^[a-f0-9]{48}$/.test(x.key))
          throw Error("Missing player ID");
        if (["attach", "restore"].includes(x.cmd?.op) && mapped !== x.key)
          throw Error("Already linked");
        if (
          ["attach", "restore"].includes(x.cmd?.op) &&
          [...this.rooms.values()].some(
            (r) =>
              r.players.some((p) => p.key === mapped) &&
              !r.game?.over &&
              r.quit === undefined,
          )
        )
          throw Error("Leave the current room first");
        const ratings =
          x.cmd?.op === "town"
            ? Object.fromEntries(
                Object.entries(this.ratings).map(([k, v]) => [publicTag(k), v]),
              )
            : {};
        const res = this.house.handle(mapped, x.cmd, now, ratings);
        this.dirty = x.cmd.op !== "town";
        return res;
      }
      return this.process({ ...x, key: mapped }, now);
    } finally {
      if (
        before !== this.rooms.size ||
        ["plan", "create", "join", "queue", "leave"].includes(x.action) ||
        this.dirty
      ) {
        this.save();
        this.dirty = false;
      }
    }
  }
  dirty = false;
  private process(x: any, now: number) {
    this.clean(now);
    const { action, key } = x;
    if (action === "ping") return { online: true };
    if (typeof key !== "string" || !/^[a-f0-9]{48}$/.test(key))
      throw Error("Missing player ID");
    if (action === "rank") {
      const resume = [...this.rooms.values()].find(
        (r) =>
          r.players.some((p) => p.key === key) &&
          !r.game?.over &&
          r.quit === undefined,
      )?.code;
      const houses = Array(6).fill(0);
      const rows = Object.entries(this.table)
        .map(([id, row]) => {
          row.houses.forEach((v, i) => (houses[i] += v));
          return { id, wins: row.wins, games: row.games };
        })
        .sort(
          (a, b) =>
            b.wins - a.wins || a.games - b.games || a.id.localeCompare(b.id),
        );
      return {
        rating: this.ratings[key] ?? 1000,
        id: tag(key),
        month: this.month,
        houses,
        resume,
        rows: rows.slice(0, 20),
        friends: rows.filter(
          (r) =>
            Array.isArray(x.follow) && x.follow.slice(0, 50).includes(r.id),
        ),
      };
    }
    let room = this.rooms.get(String(x.code));
    if (["queue", "create", "join"].includes(action)) {
      if (!validDeck(x.deck) || cards[x.deck[0]].f !== x.leader)
        throw Error("Check deck");
      const player = {
        key,
        deck: x.deck as number[],
        leader: x.leader as number,
      };
      const open = [...this.rooms.values()].find(
        (r) =>
          r.players.some((p) => p.key === key) &&
          !r.game?.over &&
          r.quit === undefined,
      );
      if (open) room = open;
      else {
        if (action === "queue") {
          const gap = (r: Room) =>
            Math.abs(
              (this.ratings[key] ?? 1000) -
                (this.ratings[r.players[0].key] ?? 1000),
            );
          room = [...this.rooms.values()]
            .filter(
              (r) =>
                r.ranked && !r.game && (r.until - now < 85000 || gap(r) <= 200),
            )
            .sort((a, b) => gap(a) - gap(b))[0];
        }
        if (action === "create" || (action === "queue" && !room)) {
          if (this.rooms.size >= 500) throw Error("Lobby full");
          let code = hex(4).toUpperCase();
          while (this.rooms.has(code)) code = hex(4).toUpperCase();
          room = {
            code,
            ranked: action === "queue",
            players: [player],
            plans: [null, null],
            until: now + 120000,
          };
          this.rooms.set(code, room);
        } else {
          if (!room || room.game || (action === "join" && room.ranked))
            throw Error("Room unavailable");
          room.players.push(player);
          const first = room.players[0];
          room.game = start(
            randomInt(2 ** 32),
            first.deck,
            player.deck,
            first.leader,
            player.leader,
          );
          room.game.variant = room.ranked;
          room.until = now + 120000;
        }
      }
    }
    if (!room) throw Error("Room closed");
    const i = room.players.findIndex((p) => p.key === key);
    if (action === "predict") {
      if (
        i >= 0 ||
        room.ranked ||
        !room.game ||
        room.game.round > 3 ||
        room.quit !== undefined ||
        ![0, 1].includes(x.side)
      )
        throw Error("Pick a side as a spectator in rounds 1–3");
      room.picks ??= {};
      if (
        room.picks[key] !== undefined ||
        Object.keys(room.picks).length >= 100
      )
        throw Error("Predictions closed");
      room.picks[key] = x.side;
      this.dirty = true;
      return { side: x.side };
    }
    if (action === "watch") {
      const d = room.game;
      if (!d || room.ranked)
        throw Error("Enter a private duel already in progress");
      return {
        game: {
          ...d,
          seed: 0,
          sites: d.sites.map((v, l) => (l < d.round ? v : -1)),
          sides: d.sides.map((s) => ({
            ...s,
            deck: [],
            hand: [],
            grave: undefined,
          })),
        },
        ended: d.over || room.quit !== undefined,
        pick: room.picks?.[key],
        round: d.round,
        canPick:
          i < 0 &&
          !d.over &&
          room.quit === undefined &&
          d.round <= 3 &&
          room.picks?.[key] === undefined,
        badges: this.house.user(tag(key), now).v.observed,
      };
    }
    if (i < 0) throw Error("Room unavailable");
    const g = room.game;
    if (action === "again") {
      if (room.ranked || !g?.over || room.quit != null)
        throw Error("Finish a private duel to request a rematch");
      if (!room.next) {
        const players = room.players;
        if (
          [...this.rooms.values()].some(
            (r) =>
              !r.game?.over &&
              r.quit == null &&
              r.players.some((p) => players.some((x) => x.key === p.key)),
          )
        )
          throw Error("A player has already joined another room");
        if (this.rooms.size >= 500) throw Error("Lobby full");
        const again = (room.again ??= [false, false]);
        again[i] = true;
        this.dirty = true;
        if (again.every(Boolean)) {
          let code = hex(4).toUpperCase();
          while (this.rooms.has(code)) code = hex(4).toUpperCase();
          const [a, b] = players;
          this.rooms.set(code, {
            code,
            players,
            ranked: false,
            plans: [null, null],
            game: start(randomInt(2 ** 32), a.deck, b.deck, a.leader, b.leader),
            run: room.run?.slice(),
            until: now + 120000,
          });
          room.next = code;
          room.until = now + 120000;
        }
      }
    }
    if (action === "leave") {
      if (g?.over && room.again) room.again[i] = false;
      if (!g) this.rooms.delete(room.code);
      else if (!g.over && room.quit === undefined) {
        room.quit = i;
        room.until = now + 60000;
        this.settle(room);
      }
      return { left: true };
    }
    if (
      action === "plan" &&
      g &&
      !g.over &&
      room.quit === undefined &&
      x.round === g.round &&
      !room.plans[i]
    ) {
      if (x.plan?.pledge !== undefined && !g.variant)
        throw Error("Oaths disabled");
      const foe = g.sides[1 - i];
      if (
        x.plan?.ward !== undefined &&
        (!foe.used || foe.origin === x.plan.ward)
      )
        throw Error("Choose a possible return");
      preview(g.sides[i], g.round, x.plan);
      room.plans[i] = {
        plays: x.plan.plays,
        pledge: x.plan.pledge,
        ward: x.plan.ward,
        ...(x.plan.bury ? { bury: x.plan.bury, bluff: x.plan.bluff } : {}),
      };
      if (room.plans.every(Boolean)) {
        room.game = resolve(g, room.plans as Plan[]);
        room.plans = [null, null];
        room.until = now + 120000;
        if (room.game.over) {
          this.settle(room);
          const verdict = outcome(scores(room.game));
          if (!room.ranked) (room.run ??= [0, 0, 0])[1 - verdict]++;
          this.house.recordSeries(
            room.players[0].key,
            room.players[1].key,
            verdict,
            now,
          );
          for (const [watcher, prediction] of Object.entries(room.picks || {}))
            if (verdict === (prediction === 0 ? 1 : -1)) {
              const observer = this.house.user(tag(watcher), now);
              observer.v.observed++;
              observer.rev++;
            }
          room.players.forEach((p, index) =>
            this.house.score(
              p.key,
              {
                ...room.game!,
                sides: [room.game!.sides[index], room.game!.sides[1 - index]],
              },
              room.ranked ? "Ranked" : "Private duel",
              now,
            ),
          );
        }
      }
    }
    const d = room.game;
    const data: any = {
      code: room.code,
      ranked: room.ranked,
      rival: room.players[1 - i] ? tag(room.players[1 - i].key) : undefined,
      locked: !!room.plans[i],
      next: room.next,
      requested: room.again?.[i],
      invited: room.again?.[1 - i],
      run: room.run && (i ? room.run.slice().reverse() : room.run),
      seconds: Math.ceil((room.until - now) / 1000),
      rating: this.ratings[key] ?? 1000,
      delta: room.delta?.[i],
    };
    if (room.quit !== undefined)
      data.forfeit = room.quit === i ? "loss" : "win";
    if (d) {
      const other = d.sides[1 - i];
      // Each player sees their own side first. Never send the opponent's hand,
      // future locations, plan, grave destination or either draw pile.
      data.game = {
        ...d,
        seed: 0,
        sites: d.sites.map((x, l) => (l < d.round ? x : -1)),
        sides: [
          { ...d.sides[i], deck: [] },
          { ...other, deck: [], hand: [], grave: undefined },
        ],
      };
    }
    return data;
  }
}
