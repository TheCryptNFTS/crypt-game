> See [Soulbound](SOULBOUND.md) for the current game, arena and earning rules. The following describes the previous release.

# The Crypt · Descent

Open the game at `/`. The previous Classic game remains at `/classic` with separate saves. This is a playtest build. The standalone HTML includes the main card art, the ten God reverses, music and the solo and shared-device game. The repository build also provides Classic, the remote art archive and an optional arena service.

## First session

1. Pick **Play Duel**. Win more Crypts than your rival in six rounds. Total power breaks a tie. Tap a glowing card and its destination, then **Lock in**. Tap the site label for scoring details and a commander for the treasury and waiting souls.
2. In rounds two to five, tap a deployed ally and choose **Bury this card**. Reserve a different Crypt for its secret return at the final reveal. A Martyr leaves two power behind. Sacrifice and Unearth use a separate pool of fallen allies. An enemy Banish can take the last soul out of that pool.
3. For an immediate endgame, choose **Enter the Descent → Puzzles → After the storm**. The rival passes. Can you win with less total power?
4. Tap a featured God and choose **Reverse** to see the corresponding illustration from the Crypt Relic collection. In Collection, mark favourites or change the home showcase. The card record shows cosmetic milestones through 100 completed appearances.
5. Open **Decks → Explore 18 decks**. Equip a list or build one with 12 distinct cards in up to two factions. Two one-cost cards, one two and one three give each player a playable opening. The first card determines the commander. All gameplay cards are available from the start.

## Adventures

| Mode | Rules |
| --- | --- |
| Descent | Choose a path on each of five floors. Start with one life and collect relics between wins. A Black Anvil marks one card for the rest of that run. |
| Campaign | Five short story chapters. Begin with three lives. A loss, draw or concession costs one. |
| Endless | Keep climbing through recurring chapters and bosses. Enemies gain starting power as you advance. |
| Crown Cup | A solo quarter-final, semi-final and final with oaths. Win all three on one life. |
| God raid | Pick one of ten divine opponents. Their God starts in hand and their chosen Crypt gets three extra power. |
| Draft | Pick one card from three, twelve times. The first four picks secure the energy curve. |
| Puzzles | Three authored final-round positions with a passing opponent. |
| The Reckoning | Each side can choose a Crypt once in rounds two through four. Oaths become public when the round resolves. On the final board, lead there for +2 in every other occupied Crypt or take −1 there. Both use the same pre-bonus scores. |

One active multi-floor run is saved between battles. Finish or abandon it to switch adventures. Closing a solo match mid-round does not save the board. **Profile** includes seven opponent styles, three difficulty levels, fast effects, music and optional system narration. Match history stores the last ten results with a turn slider. A resumed network game only records the rounds observed after resuming. Profile export copies decks, unlocks and solo statistics. Active runs, replay history, arena identity and rating stay on the current device. Imported progress is local and carries no competitive privileges.

## Run the arena

Use Node 20.20 or newer and a writable private data directory.

```sh
npm ci
npm run build
npm run arena
```

Open [the local arena](http://127.0.0.1:4174) in separate browser profiles. One player creates a room in Versus and the other joins with its code. A third profile can watch a private match with that code. Both players can instead queue for ranked play. New arrivals seek a close rating first. After 35 seconds a waiting room accepts a wider match. Ranked play uses oaths. The server awards monthly UTC wins to player tags and commander factions. Stars follow rivals on this browser.

The server validates both moves before resolving them. Spectators receive the public board only. Ranked spectating is disabled. Reopen Versus with the same browser identity to resume an active match. An unopposed locked move wins on a two-minute timeout. If neither player locks, the room expires. The single server writes rooms, ratings and monthly standings to `server/.data/arena.json` via atomic rename. Existing ratings are loaded from the older ratings file on first use. Keep this directory private and persistent. Static hosting alone cannot run the arena.

## Verification

```sh
npm run verify
npm run build
npm run balance -- 1000000
node --import tsx scripts/descent-proof.ts 2400
```

The seeded balance script alternates five starter factions and random lists from a faction plus Gods. It uses a fast policy and all 20 ordered faction pairings. It fixes each commander to the sampled ordinary faction. The table gives points per appearance, with half credit for draws.

| Faction | Starter | Mixed | Combined |
| --- | ---: | ---: | ---: |
| Stone | 51.12% | 48.60% | 49.86% |
| Iron | 49.55% | 51.28% | 50.41% |
| Bronze | 48.99% | 49.39% | 49.19% |
| Silver | 50.27% | 50.99% | 50.63% |
| Gold | 50.07% | 49.74% | 49.91% |

The final million games included 9,563 draws, 494,091 first-seat wins, zero opening passes in rounds one to three and zero overfilled Crypts. All 155 cards were represented. The fast policy always used Burial. This sample cannot assess skipping Burial, competitive deck building, God-led decks or player enjoyment.

A separate 2,400-game test exercised the in-game planner across the 18 decks, checked legal openings, card identity and capacity, and reversed the seats on each resolution to compare scores. Each difficulty had 1,600 appearances. Initiate earned 442.5 points, Veteran 922 and Sovereign 1,035.5. Those are mixed matchup totals. Difficulty, deck and personality combinations were not independently randomised.

## Release limits and human testing

This branch has a single-process guest arena. Public launch still needs recoverable accounts, multi-device sync, service monitoring, abuse controls, backup and load testing. Rankings are tied to resettable guest identities. Following is local. Crown Cup has AI opponents. There are no managed guilds, live event operations, purchases or wallet transactions. The visual effects use procedural drawing and layered card art. The music is synthesised and the optional voice depends on the device. The repository version relies on the project's existing remote portrait URLs.

For the next playtest, observe first-time players without coaching on physical phones and desktops. Record time to first play, missed taps, completed duels and voluntary second games. Ask each player to explain a swing in control and predict a hidden return. Repeat with sound off, reduced motion, interrupted connections and a full hand. Compare repeat play and faction choice across several days before changing balance or assigning a commercial quality grade.
