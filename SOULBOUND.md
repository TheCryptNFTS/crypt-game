# The Crypt · Eclipse

## Midnight playtest

- Choose **Daily → Play today’s puzzle**. Everyone gets the same six-energy hand, board and hidden reply for the date. Change the last turn of a simulated defeat. The seven-day calendar includes the previous six dates. A new puzzle opens at 00:00 UTC. The rotation repeats every 90 days. Daily Trial remains available for a full duel.
- Solve a puzzle, then jump straight to the next unsolved date. This browser keeps up to 180 daily records including attempts, first win and best winning power margin. A negative margin can still win on Crypts. Opening analysis before solving marks the win as assisted. Sharing the score sends a dated link or an offline code you can paste in **Versus → Play final turn**. It leaves out your moves.
- Choose **Decks → Explore 18 decks**. Select a faction and a preset, tap the featured cards for their rules or inspect the full list. Load it into the editor or try your current draft against that opponent. In practice, retry the same deal or rematch with a fresh one. Your draft remains in the editor until you change it or reload the page. Save explicitly to equip. Practice and Midnight grant no rewards or rating.
- Eight preset lists changed. Player saves, the five base decks, printed abilities, card art and card IDs stay intact. Update client and server together after outstanding matches settle. The new lists also apply wherever a mode draws from those presets.
- With opt-in, the Arena report distinguishes Midnight participation, finishes, wins, repeat days, share or copy actions and opens. Opens can include a player using their own code. These counts are separate from full-duel retention. Progress on an offline copy stays in that browser and may be lost when changing files or clearing storage.

### Preset comparison

Each build played 29,376 simulated games. Standard bots played each of the 306 ordered non-mirror pairings across the same 96 held-out deals, for 3,264 appearances per preset. The percentages use wins divided by appearances, with draws included in the denominator. Each trial index is mixed across the 32-bit seed space to reduce correlation between nearby shuffles. These are aggregate bot outcomes. Individual matchups, strength in human hands and sustained player interest still need live tests.

Run `node --import tsx scripts/preset-check.cjs 9000 96 4` to repeat the new build. For the baseline, use the same script with the code at `ca858ea`. The 90 puzzle codes are frozen separately. Use `node --import tsx scripts/midnight-puzzles.cjs` to reproduce the bank with this version. Keep the released bank stable so dated links still work.

| Preset | Previous wins | Midnight wins | New draws |
| --- | ---: | ---: | ---: |
| The Bastion | 49.3% | 47.2% | 42 |
| Last Watch | 50.1% | 48.6% | 38 |
| Martyr’s Gate | 46.9% | 47.3% | 44 |
| The Forge | 50.6% | 49.5% | 26 |
| Steel Choir | 43.3% | 51.7% | 42 |
| Salvage | 53.0% | 51.5% | 40 |
| Blood Pact | 51.5% | 50.9% | 44 |
| Raiding Party | 54.9% | 53.7% | 38 |
| Wild Hunt | 50.1% | 49.4% | 30 |
| False Dawn | 51.4% | 48.9% | 32 |
| Dark Mirror | 48.1% | 47.4% | 30 |
| Veilkeepers | 49.1% | 48.1% | 36 |
| King’s Ransom | 48.1% | 48.9% | 49 |
| Sun Court | 42.8% | 46.6% | 37 |
| Trade Winds | 50.6% | 49.9% | 33 |
| Underworld | 58.1% | 49.5% | 29 |
| Allfather | 52.0% | 51.7% | 37 |
| First Sky | 41.1% | 48.9% | 43 |

## Final Turn playtest

- Start with **Versus → Try the 0–3 comeback**. Play the last round of a real solo loss. The hand, board and hidden rival move are fixed. A win beats a draw, then power margin breaks equal results. Flip the outcome by winning two lanes even if you trail in total power.
- Finish a **Solo duel**. Replay round six or use **Analyse the final turn** to evaluate alternative legal moves against that fixed reply. Search stops around 1,200 finishes. The analysis is available only after a result and makes no claim to optimal play. Practice does not earn currency, study duel completions or rating.
- In **Share highlight**, copy the final-turn code or hosted link. Friends can paste a code into Versus. Sharing includes the deck, seed and moves. Practice re-shares use your new score. A replay is a friendly puzzle with no leaderboard or prize. Do not use it as a proof of competitive results. Existing local and online saves stay separate.
- Check Profile for five visible honours. Successful Wards in eligible wins start counting with this release. Other honours read existing collection and raid progress. Published profiles show earned badges. Saved rivals now keep the last five results from this release onwards. Both players can request a new private duel after finishing all six rounds. The rematch keeps the decks and series score, deals fresh hands and uses a new room. Ranked matches are excluded.
- The opt-in report counts final-turn copies, starts, completions, browsers reaching ten eligible matches in a day and browsers starting another solo duel after the daily reward limit. These are browser counts. Rematches and local replays do not demonstrate referrals. Run the report against the real playtest database separately from synthetic testing.
- AI evaluation now samples both available returns against matched hands. In 2,000 new self-play games with seeds 1–100, 948 of 1,476 two-option Wards hit. Simply following the omen would have hit 1,060. Switching only the Ward in each such play would improve the predicting player's result 29 times and worsen it 53 times. Accuracy and match outcomes answer different questions. In a separate head-to-head comparison against ecc8221 using seeds 101–150, 20 ordered starter pairings and both bot assignments, the new bot won 1,030, lost 951 and drew 19. These are simulations.
- Before a server update, let any active solo runs settle on the old build. The server replays earned solo matches with its own AI. Serve matching client and server versions together.

## Eclipse rules

- Play the guided duel or choose Learn to play → Read the grave. Burial announces an omen to both players. Telling the truth adds two power on return. Bluffing points to the other lane and gives up that bonus. Ward costs one energy in round six and pays five power on a hit.
- Pull a God and start a Spotlight duel from the pack summary. That God arrives by round two. Saved decks stay intact. Replay the reveal in the Oracle gallery. The motion and sound use existing cards and six new arena backgrounds.
- After the third Oracle seal, win more raids against that God using Burial. Each win earns one mark, or two for a correct Ward. Five marks unlock a title and one premium pack per God.
- Save up to 30 public rivals. Mutual saves show a friend badge. Completed six-round meetings build your head-to-head record. The monthly Order reward requires five personal points and fifty combined points.
- Run `node --import tsx scripts/eclipse-check.cjs` to reproduce 2,000 self-play games. The five starters won between 379 and 420 of their 800 appearances. Removing Ward while keeping all other moves fixed changed 331 outcomes. This test covers the five starter decks and the standard bot only.
- Each Arena needs exclusive access to its own local data directory. A second writer exits at startup. This build is for single-server playtests. Test recovery from a separate backup before opening the server to players.


This playtest extends [Descent](DESCENT.md). Classic remains at `/classic`. All 155 base cards and all battle abilities are available to every player. The 1,395 standard combinations are nine cosmetic finishes applied to 155 existing illustrations. The ten Oracles add original vector designs as optional God portraits. Edition, XP mastery and original art metadata are independent. A pull does not grant NFT ownership.

## Etched collection playtest

- **Play → Explore 12 etched cards** opens twelve stories. Tap a portrait for its second illustration. Your first choice costs nothing. Every 20 eligible matches earns another choice up to twelve. Try the matching deck without replacing your saved decks. Explicit variants take precedence on cards. Voice playback uses device speech synthesis where available.
- **Learn Burial & Ward** teaches a round-six prediction. Spend one energy to predict a rival’s return from Burial. A hit adds five power there before oath settlement. Use the Ward menu to remove a prediction. The grave origin is public and the destination is private until reveal.
- Collect one Crown per UTC calendar month at 500 DP, up to twelve total. Spend it on any unlocked card to see its story ending and equip alternate art. Progress and unspent Crowns survive resets. Missed months carry no penalty.
- **Challenge a friend** opens Burial Bluff. Choose which side to announce, then secretly choose where Echo actually returns. Offline, pass the device. Online, copy a link for up to 128 other accounts, one guess each, with no currency reward. The link expires after 24 hours or when replaced. Refresh the score to see results. The host record keeps guesses by collector tag until replaced. Anyone with the link can participate.
- **Vault → Shop** offers an Eclipse trial until the next eligible duel ends and a permanent unlock for 500 earned Souls. The £3.99 survey measures stated interest only. The opt-in study counts trial starts, completions and earned unlocks. Ward totals include practice. Browser counts can overlap and cannot establish sales or human identity.
- Run `node --import tsx scripts/season-check.ts` to repeat the 500 synthetic November seasons. Each scenario uses 100 seeds, 50% win probability, eligible Burial boards, all track claims, standard pack spending and cheapest missing-card crafting. Daily Trial replaces one duel where enabled. Median columns give track day, album day, total DP, distinct cards and distinct editions. Day zero means unfinished. These scenarios measure pacing only.
- Run `node backup.cjs` in the extracted Arena or `node --import tsx scripts/backup.ts` in the repository. The online SQLite backup includes committed WAL data and verifies integrity and vault parsing. Keep verified copies private and transfer off-host for disaster recovery. Apply a retention policy including deleted study data. To restore, stop the service, keep the old directory intact, copy the selected crypt.sqlite to a fresh private CRYPT_DATA directory and start a single server there. Do not mix in old WAL files. Test a restored copy separately before switching.

The twelve etched cards and Crown variants use illustrations from The Crypt’s existing portrait archive. Each card has a fixed number in the 155-card set. These are catalogue numbers, not print runs. Previous Keeper unlocks, keys and Crowns use the same slots. Open a card from home or Collection and tap Art to see the whole illustration. Drag on the front to move the light. Tap to turn the card over.

## Try the game

1. Open **Play → Open your first pack**. Break the seal, reveal the cards, open the album and tap a card to flip it. The first standard pack includes at least Divine Anunnaki. Closing mid-reveal retains all five items and lets you resume.
2. Start **Learn to play** or try **Enter the Descent → Puzzles → After the storm**. A first solution awards 80 local XP, 50 Souls and 25 DeadPoints. Repeating it earns nothing and has no effect on duel wins, streaks or mastery.
3. Open **Vault → Album**. Select an edition, equip it, pin it to your showcase, recycle a spare or craft a missing finish. Three pins and five wishlist entries are supported. Turn a spare into Shards or exchange it with an arena collector.
4. **Vault → Season** shows daily rewards, the weekly God, a fortnightly Eclipse duel, four monthly story passages, five season portraits and the free season track. **Honours** retains the earlier XP missions and badges.
5. Select **Share highlight** after a match. Export a portrait PNG or record an animated recap from revealed board snapshots. Clips have optional original synthesised music where supported and use the recording format supported by the browser. Native sharing appears when the device supports sharing files. Saving or copying always requires an explicit player action.
6. **Rivals** lets you copy an equipped deck challenge. On hosted builds, share the generated link. On a downloaded copy, paste the deck code into another copy. A challenger plays the deck against AI. A saved clip's challenge uses the currently equipped deck, which can differ from the deck in a puzzle or event.

7. Open **Learn to play → Try a final-round Burial**. For a winning demonstration, play Ascent on the right and The Monk on the left. Echo returns on the right at the final reveal. Fast effects and reduced motion skip the interlude. Recorded highlights include the return when the match frames contain one.
8. Open **Vault → Oracles** and choose a portrait. Defeat that God in three eligible God raids in which you used Burial. Each win gives one seal. The third automatically equips its art. Switch back in the gallery. Seals persist between months. Artwork has no combat bonus.
9. Under **Vault → Shop** preview the animated Eclipse frame. The £3.99 price is an optional interest question for study participants. No checkout is connected.

## Earning and collecting

| Action | Souls | Seasonal DeadPoints |
| --- | ---: | ---: |
| Eligible duel | 10 | 5 |
| Additional win reward | 10 | 5 |
| First eligible victory each day | 50 | 25 |
| Daily Trial once a day | 50 | 25 |
| First solution per puzzle | 50 | 25 |
| First win against each God | 100 | 25 |
| Fifth weekly win | 200 | 40 |
| Finish a multi-floor run with a win | 120 | 35 |
| Complete a five-card album page | 20 | 0 |

Daily DeadPoints are capped at 150 across all grants, including puzzles. Souls can still be earned after the point cap. The monthly track takes at least nine earning days from zero. The new rates apply going forward. Existing playtest balances and earned items are preserved.

Eligible battles require all six rounds and at least two remaining allied units. The first 20 eligible matches a day earn vault rewards. Pass & play, forfeits, Creator Cup and repeated puzzles do not earn duel currency. Every fifth eligible battle grants a standard pack. The first weekly victory against the featured God gives a Legendary edition and a premium pack. Three weekly Burials give 10 Shards. Weekly counters reset Monday UTC. Seasonal DP resets monthly UTC and lifetime DP persists. Claim unlocked track items before the reset.

Standard and premium packs cost 150 and 500 earned Souls. The game lists base odds and slot guarantees before opening. Packs have five distinct card identities. Duplicate protection keeps the final copy of each edition during recycling and trading. Ten Shards cost 100 earned Souls. There are no real-money purchases, crypto assets, cash withdrawals or promises of future conversion.

## Arena

Use Node.js 24 and a persistent private working directory. For the ready-built arena package see START.txt. For the source repository use these commands.

```sh
npm ci
npm run build
npm run arena
```

Open [the local game](http://127.0.0.1:4174) in separate browser profiles. The build and development commands unpack 190 AVIF portraits from the bundled originals. The optional larger archive still uses remote image links.

- **Profile → Account recovery** saves the five current decks and generates a single-use private recovery code. Download it, keep it private and replace it if lost while still signed in. Restore before opening packs or playing on a fresh browser on the same arena. It restores the shared collection, rewards, rating and the last saved deck library. After recovery create a fresh code. Existing devices stay linked. A player who loses all linked browsers and the code cannot recover this account.
- A guest arena identity is created per browser. Use **Rivals → Sync decks & link another device** for one-time five-minute device pairing. The second browser switches to the original guest collection and rating. Save and restore the five decks explicitly. XP, local settings, runs and replay history remain on their original device. Offline and arena vaults stay separate. Local profile JSON imports cannot grant arena items.
- Public profiles require opting in and saving. They show the collector tag, chosen name, pinned editions, collection counts, Order, rating, points and published deck. Save again to refresh the shared deck. Keep device codes private. Never post them as public invitations.
- Orders compete on monthly eligible ranked points. Earn three points for a ranked win or one for another eligible result. A five-match weekly ranked cup gives a premium pack at three or more wins after the fifth eligible ranked game.
- A host can lock one deck per week for a Creator Cup. Share the host link. Up to 128 guest accounts each get one attempt from the same seeded board against Sovereign AI. Entry starts on accepting the challenge. Leaving uses the attempt. Results rank by outcome and power margin. The top twenty public guest tags appear on the table.
- The weekly community raid requires five distinct accounts to defeat the featured God. Winners can claim an extra pack. A new player may accept a referral from a deck link before their first eligible match. Three eligible ranked games in one week unlock a pack for each side, capped at ten rewards for the inviter.
- Reserve a spare on the exchange for a specified same-tier spare. The first accepted match completes the trade. Cancel to return your listing. Private room spectators can make one prediction in rounds one to three for a cosmetic Seer badge. No stake is required.

## Running a voluntary test

1. Run a single Node process with private persistent storage. Default bindings are 127.0.0.1 and port 4174. Set HOST, PORT and CRYPT_DATA for the intended environment. Use HTTPS for remote players. Only the dist directory is public. Keep the database, backups and reports private. Never run two processes against the same directory.
2. Check **Profile → Account recovery**, the first pack and a complete duel using disposable accounts and a separate data directory. For public use, assign a host and support contact, review the privacy notice and moderation process, check backup restoration and test capacity on that host.
3. Use **Profile → Playtest & feedback → Copy playtest link** on the hosted arena. The link ends in `#playtest=1`. A localhost link works only on the machine running the server. Players can decline and keep playing. Use a fresh study database for each release comparison.
4. Start with 25 unfamiliar players, observe where they get stuck, then admit 100 and review completed duels and rematches. Only expand to 1,000 after confirming the data and checking live service performance. Recruit from outside the existing holder community. Record recruitment source separately. Avoid rewards for enrolling and promises of future tokens.
5. Run `npm run study` in the source project or `node report.cjs` in the compiled package. Both read the same private SQLite database. Results are aggregate JSON. Never distribute the database. A new arena has zero participants.

The playtest allows up to 1,000 enrolled browser identities. It stores daily counters under a pseudonymous browser identifier. No free text, account codes or email addresses are stored in the study table. **Leave & delete my study data** erases that browser’s rows. Gameplay data is separate. Players must do this before clearing browser storage. Survey responses are optional and only the latest answer is counted. There is no automatic study expiry. Set an end date and remove study data and old backups after analysis.

### Reading the results

- A participant is an opted-in browser. A returning participant started a duel on the exact UTC day after enrolment shown in the report. Only completed UTC days enter the denominator. An immature cohort has a null percentage. Track D1, D7, D28 and D30. Proposed internal goals for the first three are 35%, 15% and 8%.
- Compare unique starts, finishes, Burials, immediate rematches, pack opens and responses. Explicit exits exclude closed tabs. Joining midway, blocked requests, cleared storage and multiple devices affect the numbers. Counters are best-effort client signals. Keep synthetic checks separate.
- A copied link, an exported clip, a successful native share and a referred browser finishing a duel represent different stages. Referral arrivals count opt-ins via a deck or referral link. A share does not prove delivery. Responses to the optional foil question show stated interest only. Purchases and revenue are unmeasured.

## Verification and limits

For a new build run `npm run verify`, `npm run raid-check`, `npm run arena-check`, `npm run portable` and `node scripts/arena-rehearsal.mjs`. The last command runs the compiled arena on loopback using a disposable database and 20 concurrent clients. It simulates 1,000 collectors with five requests each, including a welcome pack and study enrolment. The test checks HTTP responses and aggregate counts. It does not simulate 1,000 simultaneous matches.

The first run imports an earlier arena.json or ratings.json once when creating the database. Keep a backup of the earlier files. New progress is in crypt.sqlite with a write-ahead log. Stop the arena before copying the complete data directory. Restore the directory on a separate local server to check data integrity. Each save commits the changed collector rows and shared state in one transaction. The server still keeps active state in memory. A storage failure requires operator intervention and restart.

This is a controlled playtest. It has single-process storage, browser identities with code recovery, and no managed sign-in, account support service, production moderation or independent operations audit. The database is not designed for multiple server replicas. Server replay checks the submitted solo turns and authoritative room state settles multiplayer. Imported local balances cannot grant arena rewards. Browser file previews may not run the offline game. Use a full browser. Local and arena collections remain separate. Native sharing, speech and video recording support varies.

## Acquisition evidence still to collect

Keep source history, test output, build instructions, a register of rights for the artwork, fonts, music and brand, contractor agreements and documentation of holder entitlements. Separate historical NFT activity from game revenue. Record acquisition costs, content and hosting expenses, verified transactions and refunds if a paid pilot is later approved. No current game result establishes a sale price or proves demand.
