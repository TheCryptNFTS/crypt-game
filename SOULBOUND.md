# The Crypt · Soulbound

This playtest extends [Descent](DESCENT.md). Classic remains at `/classic`. All 155 base cards and all battle abilities are available to every player. The 1,395 collectible combinations are nine cosmetic finishes applied to 155 cards. They use the existing Crypt illustrations. Edition, XP mastery and original art metadata are independent. A pull does not grant NFT ownership.

## Try the game

1. Open **Play → Open your first pack**. Break the seal, reveal the cards, open the album and tap a card to flip it. The first standard pack includes at least Divine Anunnaki. Closing mid-reveal retains all five items and lets you resume.
2. Start **Learn with Grim** or try **Enter the Descent → Puzzles → After the storm**. A first solution awards 80 local XP, 50 Souls and 25 DeadPoints. Repeating it earns nothing and has no effect on duel wins, streaks or mastery.
3. Open **Vault → Album**. Select an edition, equip it, pin it to your showcase, recycle a spare or craft a missing finish. Three pins and five wishlist entries are supported. Turn a spare into Shards or exchange it with an arena collector.
4. **Vault → Season** shows daily rewards, the weekly God, a fortnightly Eclipse duel, four monthly story passages, five companions and the free season track. **Honours** retains the earlier XP missions and badges.
5. Select **Share highlight** after a match. Export a portrait PNG or record an animated recap from revealed board snapshots. Clips are silent and use the recording format supported by the browser. Native sharing appears when the device supports sharing files. Saving or copying always requires an explicit player action.
6. **Rivals** lets you copy an equipped deck challenge. On hosted builds, share the generated link. On a downloaded copy, paste the deck code into another copy. A challenger plays the deck against AI. A saved clip's challenge uses the currently equipped deck, which can differ from the deck in a puzzle or event.

## Earning and collecting

| Action | Souls | Seasonal DeadPoints |
| --- | ---: | ---: |
| Eligible duel | 10 | 5 |
| Additional win reward | 10 | 5 |
| First eligible victory each day | 50 | 25 |
| Daily Trial once a day | 50 | 25 |
| First solution per puzzle | 50 | 25 |
| First win against each God | 250 | 100 |
| Fifth weekly win | 300 | 150 |
| Finish a multi-floor run with a win | 200 | 100 |
| Complete a five-card album page | 500 | 250 |

Eligible battles require all six rounds and at least two remaining allied units. The first 20 eligible matches a day earn vault rewards. Pass & play, forfeits, Creator Cup and repeated puzzles do not earn duel currency. Every fifth eligible battle grants a standard pack. The first weekly victory against the featured God gives a Legendary edition and a premium pack. Three weekly Burials give 25 Shards. Weekly counters reset Monday UTC. Seasonal DP resets monthly UTC and lifetime DP persists. Claim unlocked track items before the reset.

Standard and premium packs cost 150 and 500 earned Souls. The game lists base odds and slot guarantees before opening. Packs have five distinct card identities. Duplicate protection keeps the final copy of each edition during recycling and trading. Ten Shards cost 100 earned Souls. There are no real-money purchases, crypto assets, cash withdrawals or promises of future conversion.

## Arena

Use Node 20.20+ and a persistent private working directory.

```sh
npm ci
npm run build
npm run arena
```

Open [the local game](http://127.0.0.1:4174) in separate browser profiles. The build and development commands unpack 190 AVIF portraits from the bundled originals. The optional larger archive still uses remote image links.

- A guest arena identity is created per browser. Use **Rivals → Sync decks & link another device** for one-time five-minute device pairing. The second browser switches to the original guest collection and rating. Save and restore the five decks explicitly. XP, local settings, runs and replay history remain on their original device. Offline and arena vaults stay separate. Local profile JSON imports cannot grant arena items.
- Public profiles require opting in and saving. They show the collector tag, chosen name, pinned editions, collection counts, Order, rating, points and published deck. Save again to refresh the shared deck. Keep device codes private. Never post them as public invitations.
- Orders compete on monthly eligible ranked points. Earn three points for a ranked win or one for another eligible result. A five-match weekly ranked cup gives a premium pack at three or more wins after the fifth eligible ranked game.
- A host can lock one deck per week for a Creator Cup. Share the host link. Up to 128 guest accounts each get one attempt from the same seeded board against Sovereign AI. Entry starts on accepting the challenge. Leaving uses the attempt. Results rank by outcome and power margin. The top twenty public guest tags appear on the table.
- The weekly community raid requires five distinct accounts to defeat the featured God. Winners can claim an extra pack. A new player may accept a referral from a deck link before their first eligible match. Three eligible ranked games in one week unlock a pack for each side, capped at ten rewards for the inviter.
- Reserve a spare on the exchange for a specified same-tier spare. The first accepted match completes the trade. Cancel to return your listing. Private room spectators can make one prediction in rounds one to three for a cosmetic Seer badge. No stake is required.

## Verification and limits

Use `npm run verify` and `npm run build`. The test suite includes reward, inventory, arena replay, trade, referral, cup, device-link and spectator cases. The server recomputes solo outcomes from issued games and submitted turns. It settles multiplayer from the authoritative room state. Vault state shares the single-process arena snapshot. No imported balance is accepted.

This remains a playtest. Browser identities can be reset. The arena has no managed sign-in, recovery service, production moderation, independent anti-abuse audit or load-tested database. It uses synchronous snapshots on local disk. Use controlled groups. A server restart needs persistent storage. The offline file needs a browser supporting JavaScript and local storage, and some mobile file viewers only show a preview. Native sharing, speech and recording support varies by device.

The next validation requires people. In a voluntary test with 100 new players, record first duel completion, immediate rematches, days 1, 7 and 30 returns, first-week shares and invitations. Track the denominators and elapsed observation periods. Do not treat simulated games as player retention. The app does not send analytics or invite anyone automatically.
