# The Last Train · station balance

**18 December 2026 · Fresh station attempts use version 11.** Start a fresh attempt with training off. Continue keeps the balance of an existing game. The ten waves, prices, crew effects and timetables are fictional game values. The [mission](the-last-train.md) still ends at 10:30.

## Armor and station difficulty

The owner found Soldier much harder after the version 10 armor change. The same two roofs and outposts B and C, fully upgraded for ordinary attacks, fell from 72 departures to 35 across 72 schedules. Stopping purchases at dusk left the last area upgrade unbought and dropped departures to two.

Version 11 cuts rapid fire from **200 to 100 RM per crew** on every difficulty. Two rooftop crews with rapid fire cost 500 RM. Freight costs 150 RM. The remaining 200 RM on Soldier covers AP on both roofs before wave one. Players can also spend those savings on an earlier outpost. Enemy health, attack timing, armor, AP prices and starting funds stay the same.

At 04:00 the guide can open the upgrade sheet for a staffed position. A rapid or area role can add AP for **100 RM per position**. It remains through repair, replacement and the final upgrade. AA and the reserve have no AP slot. For a selected group, the automatic attack and a manual burst use the same factors.

| Target | Ordinary attack | Equipped position |
| --- | ---: | ---: |
| Infantry or truck | 100% | 100% using regular attacks |
| Command car | 50% | 150% using AP |
| Tank | 25% | 150% using AP |

All percentages are relative to the role's base game damage. Equipped positions prefer visible armor in range, then use the usual deadline order. A directed burst honors the player's selection and looks for an eligible AP position first. The reserve and area hits on nearby groups use the ordinary column. Support retains its separate effect. AP adds a short bass pulse only on the equipped crew's direct attack.

### Two roofs with B and C

Run `FELDGRAU_PLAYTEST=1 npx vitest run tests/unit/stationBalance.test.ts --silent=false` in Bash. The [script](../tests/unit/stationBalance.test.ts) checks six scores per case in the regular test suite. The extended mode checks all 1,224 runs, using seeds 1942–1965 and 34001–34048 for every row. Unmarked rows use version 11. Training is off. Defeats count as zero. Perfect means departing with all 100 points. These results measure scripted play. Human win rates are unknown.

- **Build.** Staff the warehouse and freight shed with rapid crews, book freight, keep the timetable and let passengers board by default. Buy the selected roof AP next, then B, C and their area upgrades in order. Buy at the first affordable whole second. For all four positions, add AP to each outpost immediately after its specialization. The tower case uses C and its area upgrade, then the tower and AA.
- **Stop at dusk.** Make no purchases from 05:30 onward. In the other rows, finish the purchase list. No row uses an early start, reserve, manual burst or support flight.
- **Occasional orders.** Request priority at 04:54, 08:52 and 09:58. The active Veteran run requests priority at 04:54, 06:48, 07:55, 08:48, 09:57 and 10:10, responds to air warnings and checks for affordable repairs and replacements every 15 seconds.

| Difficulty and orders | AP | Departures / 72 | Perfect | Mean points | Seed 1942 |
| --- | --- | ---: | ---: | ---: | ---: |
| Soldier v9, stop at dusk | Unavailable | 63 | 0 | 35.4 | 20 |
| Soldier v9, complete build | Unavailable | 72 | 3 | 74.3 | 60 |
| Soldier v10, stop at dusk | None | 2 | 0 | 0.4 | 0 |
| Soldier v10, complete build | None | 35 | 0 | 11.3 | 10 |
| Soldier v10, complete build | Both roofs | 72 | 1 | 68.3 | 50 |
| Recruit, stop at dusk | None | 72 | 0 | 62.5 | 60 |
| Soldier, stop at dusk | None | 43 | 0 | 15.4 | 20 |
| Soldier, stop at dusk | Warehouse | 51 | 0 | 31.0 | 0 |
| Soldier, complete build | None | 43 | 0 | 15.4 | 20 |
| Soldier, complete build | Warehouse | 70 | 0 | 51.5 | 40 |
| Soldier, complete build | Both roofs | 72 | 4 | 71.4 | 90 |
| Soldier, complete build | All four | 72 | 2 | 70.1 | 90 |
| Soldier, area roles on both roofs | Warehouse | 43 | 0 | 14.9 | 0 |
| Soldier, occasional orders | Warehouse | 72 | 21 | 89.2 | 90 |
| Soldier, C and tower with occasional orders | Freight shed | 69 | 4 | 49.7 | 10 |
| Veteran, occasional orders | Warehouse | 47 | 8 | 50.1 | 90 |
| Veteran, active response | Warehouse | 72 | 71 | 99.9 | 100 |

**What the savings buy.** With ordinary rounds the cheaper crews can finish both area upgrades before dusk, so stopping purchases then gives the same results as completing the list. Equipping both roofs works across all 72 schedules at either price. The lower price brings the outposts online sooner and raises the mean by 3.1 points. On seed 1942 it also raises the finish from 50 to 90. Adding AP to B before upgrading C delays area coverage and brings no extra departures in this sample.

### How soon can the player stop giving orders?

On 18 December 2026 the owner asked whether an opening that always wins makes Soldier too easy. The complete setup includes several purchases during play. To isolate the late game, repeat the version 11 build above with AP on both roofs and stop at 04:55 after adding area fire at B. Leave C at its base role. This removes every player action in the final 5 minutes 35 seconds.

The follow-up used the original 72 schedules and 144 additional seeds given by `900000 - 5579 * i` for `i` from 0 through 143. Use the same purchase order and the three priority times above. The only other action is the scheduled radio reply. These are scripted comparisons, with training off.

| Area upgrades | Priority orders | Departures / 216 | Mean points | Seed 1942 |
| --- | ---: | ---: | ---: | ---: |
| B | 0 | 213 | 47.0 | 40 |
| B | 3 | 216 | 80.2 | 90 |
| B and C | 0 | 216 | 70.4 | 90 |
| B and C | 3 | 216 | 87.7 | 100 |

With just B upgraded and no priority orders, 203 runs lost points in wave nine and 210 in wave ten. The train still escaped on 71 of the original 72 schedules and 142 of the extra 144. With only the two AP roofs and no outposts, none of the original 72 survived. Placement matters, but the reliable opening makes later responses mostly a way to improve the score.

**Next review.** Compare [local playtests](playtesting.md) against the [timed opening](station-review.md#try-the-revised-soldier-curve). Look for how often players discover AP, when they stop spending and whether responding to a late breach saves a run. Keep rapid fire at 100 RM. A test of one clearly signaled threat in waves nine or ten is a proposal. Check the tower route as well, since it already has a narrow margin on seed 1942.

## Eastern post and water tower

Version 9 introduced these changes for all difficulties. They remain in effect through version 11. The plan in **Z** names the two eastern approaches and warns about the west. D now withstands ten pressure marks before interruption. A–C still withstand seven and roofs four. Veteran crews add one at every site. Increasing D's reach alone did little in the trial. The workshop still blocked its view.

The water tower takes the first response even if a ground AA crew was bought earlier. Crews covered by the tower gain three seconds without new pressure from the moment of interception. The alert counts down this interval. A second tower response extends the benefit to a second crew. Existing pressure, downtime, lasting damage and repair prices remain unchanged. Other AA posts retain normal coverage. No extra command or purchase is required.

## Fresh Soldier and Veteran games

Versions 9–11 retain the following changes from version 8. The player found Soldier too forgiving. In the previous build a four-area opening finished all 24 test runs with an undamaged station. Starting every wave early also supplied 500 RM, enough for a new outpost and an area upgrade. Three changes make the late waves depend more on decisions during play.

- From wave six, some regular squads become guards. The previous guard and runner slots stay intact. The same 274 slots enter on the same roads at the same times. The five-second fog preview uses the new mix. Health and movement for each role stay fixed.
- An area action removes two points per affected group, down from three. The radius, cover checks, upgrade costs and mastery effects stay fixed.
- An early start pays 20 RM, down from 50. Ten early starts can still fund a reserve or a mastery upgrade. The regular wave and optional freight rewards stay at 100 and 50 RM.

Recruit keeps the previous values. The air interruption stays at six seconds on all difficulties. A trial with nine seconds made a missed warning too costly in wave nine. Increasing health across the board also hurt the two-roof opening much more than it challenged a yard full of area upgrades.

## What changes during play

- **Arrival, waves 1–2.** Wave two starts at 01:10. Its 20 slots arrive at 17 distinct times. In the two-roof opening below, the first two breaks last 19.80 and 12.85 mission seconds.
- **Pressure, waves 3–5.** Wave three has 20 slots. The truck still arrives at 02:40 and the radio interrupts at 03:35. The first escort arrives at 04:34. Four-second spacing gives the player a reason to intervene before the 05:30 lighting change.
- **Encirclement, waves 6–8.** The first air warning, capture timer and last-carriage choice overlap with decisions about repairs. Once each game, the seed selects a wave from 4–8 for extra freight. Clearing it without a breach or completed capture adds 50 RM to the regular reward. Seed 1942 uses wave seven.
- **Last train, waves 9–10.** The two late raids and 10:30 departure remain fixed. The final vehicle capture still takes eight mission seconds. The weather has no effect on simulation.

## Spacing within waves

[The timings](../src/content/escalation.ts) spread infantry in waves 1, 2, 3, 4 and 6. The first four squads still arrive together at 00:30. The second pack starts 1.2 seconds early. Wave two starts each of its first four packs with a pair one second apart, then adds a squad at four and nine seconds. The final four arrive together at 02:06. All wave start times, vehicle groups, 274 timetable slots, health values, movement speeds, rewards and prices stayed fixed during the 12 December spacing pass. The busiest late waves already overlap. Spreading every pack in a trial changed station scores without filling a gap in waves nine or ten.

**Soldier replay, 12 December 2026.** Compare against [the building-cover revision](https://github.com/vip32/feldgrau/commit/9166274f7bc3332ce9e53e6eeac10efbfb2277ee) with the orders below. Count a tick as empty only after the wave starts, while no live group remains and a later slot is still due in that wave. This excludes repair breaks and counts distant figures as outside play. At 20 ticks per second the reference opening on seed 1942 gave the following results.

| Within-wave measure | Original | Staggered |
| --- | ---: | ---: |
| Wave two, total empty time | 12.25 s | 3.40 s |
| Wave two, longest empty stretch | 5.40 s | 2.00 s |
| Wave three, total empty time | 2.40 s | 0.50 s |
| Wave four, total empty time | 3.85 s | 3.15 s |

Across 24 seed and site combinations, mean empty time across all ten waves fell from 15.31 to 6.95 seconds per run. Each final score stayed the same in both sets of 24 runs, with and without the late priority order. In all 68 empty ticks of wave two on seed 1942, at least one incoming group was already partway through its reveal. The [opening regression](../tests/unit/approach.test.ts) checks this overlap and preserves at least ten seconds before wave three. These are scripted results. The player subsequently approved the pacing, visibility and density.

## Crew rules

| Difficulty | Starting RM | Persistent consequence |
| --- | ---: | --- |
| Recruit | 1,000 | Crews recover automatically after a temporary interruption. |
| Soldier | 850 | Five interruptions in one wave leave a crew damaged. Its action interval increases by 20% until a 50 RM repair. |
| Veteran | 750 | Five interruptions in a wave cause damage. From wave six the threshold drops to four. Reaching the threshold in a later wave leaves an unrepaired post vacant. A new crew costs 100 RM. |

Qualifying interruptions are full pressure bars and uncovered air interruptions. Relief and blackout prevent the respective count from rising. Counters reset at each wave boundary. Only one persistent deterioration is possible per post per wave. Repairs preserve experience. A replacement keeps the position and upgrades, starts without experience and can suffer damage again. Neither operation restores lost station points.

## Reproduce the balance check

The tables below record earlier versions through version 9. Their regression tests retain the saved rules. For fresh games use the [version 11 comparison](#two-roofs-with-b-and-c).

Run `npx vitest run tests/unit/approach.test.ts tests/unit/tower.test.ts tests/unit/refinement.test.ts tests/unit/escalation.test.ts tests/unit/sight.test.ts` from the [project root](../README.md#run-the-demo-locally). The [simulation checks](../tests/unit/refinement.test.ts) exercise the same session orders as the browser. The [escalation tests](../tests/unit/escalation.test.ts) also cover air warnings, veterans, vehicle timings and reserve moves.

### Comparing the same construction plan

Use Soldier, seeds 1942–1947 and training off. Start with rapid crews on the warehouse and freight shed. Book freight at 01:00 and keep the original timetable. At 05:30 build an area post at A, B, C or D and staff the water tower for air cover. Buy the tower's final upgrade at 07:30. Dispatch the reserve to C at 09:30 if the station is still standing. Let passengers board by default. No repairs, early starts, support passes, manual bursts or blackouts. Use **L** for the listed priority orders. They each cost one point and last 12 mission seconds.

Each row covers 24 combinations of four sites and six seeds. The [previous build](https://github.com/vip32/feldgrau/commit/9ef4551d42421e9ea07adab64d55718ade0cc3ba) used version 8. A perfect result requires all 100 station points at departure. Defeats count as zero. These are deterministic scripts. Human win rates are unknown.

| Priority orders, mission clock | Departures v8 | Departures v9 | Perfect v9 | Mean points v9 |
| --- | ---: | ---: | ---: | ---: |
| None | 3/24 | 4/24 | 0 | 2.9 |
| 10:00 | 15/24 | 18/24 | 3 | 42.9 |
| 04:54, 08:52, 09:58 | 20/24 | 24/24 | 10 | 77.5 |
| 04:54, 06:48, 08:48, 09:57, 10:10 | 24/24 | 24/24 | 20 | 96.7 |

**Watch seed 1942.** With C and no priority orders, the warehouse takes damage at 04:56.6. Two breaches at 05:09 leave 80 points. The station falls in the final wave. With three orders the train leaves with 60 points at C or 30 at D. Five orders preserve 100 at C or 90 at D. The new rules can also change the order in which the crews respond. With three orders A finished on 50 points, down from 70.

### Check unfamiliar seeds

Replay the plan on Soldier with seeds 34001–34048. For the reactive case, from wave five check every three mission seconds and request priority if at least three groups have covered 65% of their approach. Spend a point only when the game accepts the order. The table counts departures with D and the tower.

| Priority orders | Version 8 | Version 9 |
| --- | ---: | ---: |
| None | 0/48 | 0/48 |
| Three, as above | 6/48 | 32/48 |
| Five, as above | 36/48 | 47/48 |
| Reactive | 48/48 | 48/48 |

With three orders the average rose from 1.9 to 29.6 station points at D. One run kept all 100. Across A–D the same orders gave 175 departures in 192 attempts, up from 148. Unassisted runs rose from 7 to 14 departures in 192 attempts. The extra time helps a player who intervenes. There is still a strong alternative. Replacing the tower with a second area post at B or C and buying its final upgrade at 07:30 gave 48 departures in 48 attempts for each pairing with D. Review those choices with a player before changing prices or raising pressure.

**Isolate the tower.** In the [mixed finale test](../tests/unit/escalation.test.ts) on seed 1942, use the same two rapid roofs and C, book immediately, skip the reserve and use priority at 04:54, 08:48, 09:55 and 10:09. The unprotected station finishes with 20, three blackouts with 70, one tower response with 50 and a second response bought at 08:37 with 90. The two tower scores previously stood at 10 and 60.

### Other builds and difficulty checks

The following comparisons measured the earlier change from version 7 to version 8. Keep these as historical checks on the economy and late-wave mix.

- **Four area upgrades.** Soldier, seeds 1942–1965. Occupy both roofs and take area upgrades. Book the delivery, then build and upgrade C followed by B. Buy in that order at the first affordable whole second. Take the scheduled reply and automatic boarding. Without intervention, departures changed from 24 to 23, perfect results from 24 to zero, and mean points from 100 to 57.9. With the three orders all 24 trains leave, averaging 85.8.
- **Five ground posts.** On the same seeds, buy the rapid roofs and delivery, area posts at C and B, then the tower with its area upgrade as funds allow. Start every wave early. Without manual intervention after purchases this still wins 24/24. Perfect results fell from 24 to 12. This is a strong opening to try in person before weakening it further.
- **Other seeds.** An additional 16 seeds tested C on all three difficulties. With three orders, Recruit and Soldier both cleared all 16. Veteran lost all 16 without maintenance. With six priority orders and a repair check every 15 seconds, Veteran cleared 16/16. Use the same purchase order and defer purchases until affordable on Veteran.
- **Veteran recovery.** On seed 1942, add only C at dusk. Repairing the warehouse at 05:00 leaves it vulnerable again in wave six and it can be lost in wave seven. Replacing the lost crew at 06:29 instead leaves it vulnerable in waves seven and eight. The [recovery test](../tests/unit/refinement.test.ts) combines six priority orders with regular repairs to keep the train moving.

### Next player review

Try the [current three-order run](#two-roofs-with-b-and-c) at normal speed without watching the clock, then compare the tower with a second ground post. Check whether the player can read the danger at D, understand a missed wave-nine warning and recover before departure. Keep these questions open before reusing the balance in another mission.

## Replays and records

[Session](../src/simulation/session.ts) accepts a saved checkpoint, difficulty and unsigned 32-bit seed. A valid checkpoint supplies its own settings. The briefing offers seeds 1–999999. Calling `configure(difficulty, seed)` succeeds only in an empty setup. Restart preserves the difficulty and seed. Fresh attempts save version 11. Versions 5–10 keep the 200 RM rapid role through departure. Version 10 keeps the same armor and AP rules as version 11. Version 9 attempts retain full ordinary damage, the earlier Veteran threshold and no AP purchases. Version 8 attempts keep version 8 and its original site rules. Version 5–7 attempts retain their original balance through departure and save as version 7 on the next checkpoint. Under the [existing migration rules](architecture.md#checkpoint-replay), cover begins on resuming a version 5 checkpoint and staggered arrivals begin on the next unstarted wave for versions 5 and 6. The compatibility check replayed 3,442 version 7 checkpoints from 288 attempts and 846 version 8 checkpoints from 72 attempts. Fresh games keep separate records on all difficulties. Recruit shared its original record through version 8.

The [arrival planner](../src/simulation/column.ts) derives a stable value for each pack. Seed 1942 keeps the authored order. Other seeds shift approaches, vary squad roles and move intermediate infantry packs by up to one second. The seed leaves opening, closing and vehicle pack times fixed. The warning uses `incomingLanes(run)` so it predicts the same first pack that enters the yard.

[Run](../src/simulation/run.ts) accepts repair and replacement orders by site ID. Tactical pause reserves each cost and allows undo. The mission records spending, losses, repairs, credits by position and timed incidents separately from the story. Replay recomputes these fields from accepted commands. A carriage decision never changes the station score.
