> For the current Descent build, rules, arena and balance checks, see [DESCENT.md](DESCENT.md). The Reckoning figures below describe the previous version.

# The Crypt · Reckoning

Play at `/`. Classic starts at `/classic` and uses its existing save slots.
The two modes have independent decks and progression.

## Try a duel

Start with Play Duel. Blue is cost and gold is printed power. Tap a glowing
card, then a Crypt. Dragging also works. Lock in when ready. Opponents
plan independently and reveal together. On rounds two through five, tap
one of your deployed cards to bury it in a different Crypt. Its power
leaves the board until the end of round six. Its destination is secret
and one slot is reserved there. Tap any Crypt name or final score row to
inspect the points from cards, commander, location and support.

A deck contains 12 distinct cards from at most two factions. Include two
one-cost cards, a two and a three. The first card selects the commander.
Every card is available from the start. Portraits, foils and frames are
cosmetic. The art archive uses the existing 4,129 entries and their remote
image links. Equipping a portrait has no bearing on ownership or access.

## Run locally

Use Node 20.20 or newer with the development dependencies installed.

```sh
npm ci
npm run build
npm run arena
```

Open http://127.0.0.1:4174 in two separate browser profiles. Choose
Versus and create a private room in the first. Join with the code in the
second, or queue both for ranked. Two tabs in one profile share an ID.
The server accepts HOST and PORT. For solo development use `npm run dev`.
Static hosting automatically leaves online matchmaking unavailable.
Pass & play uses the equipped slot and the next one, wrapping after slot five.

### Multiplayer scope

The server validates plays, resolves both plans and hides hands, draw piles,
unrevealed sites and grave destinations. Online rounds last two minutes.
If one player locks and the other times out, the latter forfeits. A room
with no submissions expires. Leaving an active match concedes it.
In-memory rooms end on restart. Ranked results use a 1000 starting rating
and a 28-point Elo factor, saved to server/.data/ratings.json on one host.
Player IDs and solo progression live in browser storage.

This is a private playtest service. Before a public ladder, add account
recovery, persistent rooms, moderation, rate limits, reconnect handling
and load testing. Device IDs can be reset. XP and cosmetic unlocks are
local. No payments, wallet checks or live entitlements are involved.

## Reproduce the checks

```sh
npm test
npm run balance -- 100000
CURATED_STARTERS=1 PLAYTEST_N=2000 npm run dev:playtest
```

The seeded Reckoning run alternates equal batches of fixed starters and
random lists from one faction plus the Gods pool. It cycles three AI
settings and all 20 ordered faction matchups. A draw counts as half a point
for each side. It covers all 153 card IDs and checks early passes and lane
capacity. Classic runs its own automated report in asset-review/starters.
It uses the Core rules, without the newcomer health bonus or human mulligan.

| Faction | Reckoning points per game | Classic wins excluding mirrors |
| --- | ---: | ---: |
| Stone | 48.28% | 50.9% |
| Iron | 51.80% | 50.8% |
| Bronze | 49.92% | 49.2% |
| Silver | 52.02% | 52.3% |
| Gold | 47.97% | 46.7% |

Reckoning had 937 draws in 100,000 games. Neither side passed in the
opening three rounds and no Crypt overflowed. The bots used Burial in
every match. This limits what the sample tells us about timing or choosing
to skip Burial. The Classic report has 640 non-mirror appearances per
faction. Neither run measures human skill, retention or the full range
of custom decks.

## First human playtest

Give new players the build without coaching. Record time to first placement,
time to finish, mistaken taps, ability to explain the result and whether
they voluntarily replay. Ask where a buried card will return and why a
specific Crypt changed hands. Repeat on physical phones with sound off,
reduced motion and a slow connection. Test simultaneous submissions,
disconnects, stale room codes and opponent forfeits before inviting a
larger group. Review surprising wins and losses before changing card stats.
