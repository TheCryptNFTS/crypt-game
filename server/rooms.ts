import { randomBytes, randomInt } from "node:crypto";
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
  code: string;
  ranked: boolean;
  players: Player[];
  game?: Duel;
  plans: (Plan | null)[];
  until: number;
  quit?: number;
  delta?: number[];
};
const hex = (n: number) => randomBytes(n).toString("hex");
export class Arena {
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
      this.ratings[p.key] = (this.ratings[p.key] ?? 1000) + room.delta![i];
    });
    this.save();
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
        r.quit = r.plans[0] ? 1 : 0;
        r.until = now + 60000;
        this.settle(r);
      }
  }
  handle(x: any, now = Date.now()) {
    this.clean(now);
    const { action, key } = x;
    if (action === "ping") return { online: true };
    if (typeof key !== "string" || !/^[a-f0-9]{48}$/.test(key))
      throw Error("Missing player ID");
    if (action === "rank") return { rating: this.ratings[key] ?? 1000 };
    let room = this.rooms.get(String(x.code));
    if (["queue", "create", "join"].includes(action)) {
      if (
        !validDeck(x.deck) ||
        !x.deck.some((id: number) => cards[id].f === x.leader)
      )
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
        if (action === "queue")
          room = [...this.rooms.values()].find((r) => r.ranked && !r.game);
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
          room.until = now + 120000;
        }
      }
    }
    if (!room) throw Error("Room closed");
    const i = room.players.findIndex((p) => p.key === key);
    if (i < 0) throw Error("Room unavailable");
    const g = room.game;
    if (action === "leave") {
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
      preview(g.sides[i], g.round, x.plan);
      room.plans[i] = {
        plays: x.plan.plays,
        ...(x.plan.bury ? { bury: x.plan.bury } : {}),
      };
      if (room.plans.every(Boolean)) {
        room.game = resolve(g, room.plans as Plan[]);
        room.plans = [null, null];
        room.until = now + 120000;
        if (room.game.over) this.settle(room);
      }
    }
    const d = room.game;
    const data: any = {
      code: room.code,
      ranked: room.ranked,
      locked: !!room.plans[i],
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
