# The Last Train · station balance

**13 December 2026 · Soldier review.** Start a fresh attempt with training off. Continue keeps the balance of an existing game. The ten waves, prices, crew effects and timetables are fictional game values. The [mission](the-last-train.md) still ends at 10:30.

## Fresh Soldier and Veteran games

The player found Soldier too forgiving. In the previous build a four-area opening finished all 24 test runs with an undamaged station. Starting every wave early also supplied 500 RM, enough for a new outpost and an area upgrade. Three changes make the late waves depend more on decisions during play.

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
| Veteran | 750 | Soldier rules apply. Five interruptions in a later wave can cost an unrepaired crew all its experience and leave its post vacant. A new crew costs 100 RM. |

Qualifying interruptions are full pressure bars and uncovered air interruptions. Relief and blackout prevent the respective count from rising. Counters reset at each wave boundary. Only one persistent deterioration is possible per post per wave. Repairs preserve experience. A replacement keeps the position and upgrades, starts without experience and can suffer damage again. Neither operation restores lost station points.

## Reproduce the balance check

Run `npx vitest run tests/unit/approach.test.ts tests/unit/refinement.test.ts tests/unit/escalation.test.ts tests/unit/sight.test.ts` from the [project root](../README.md#run-the-demo-locally). The [simulation checks](../tests/unit/refinement.test.ts) exercise the same session orders as the browser. The [escalation tests](../tests/unit/escalation.test.ts) also cover air warnings, veterans, vehicle timings and reserve moves.

### Comparing the same construction plan

Use Soldier, seeds 1942–1947 and training off. Start with rapid crews on the warehouse and freight shed. Book freight at 01:00 and keep the original timetable. At 05:30 build an area post at A, B, C or D and staff the water tower for air cover. Buy the tower's final upgrade at 07:30. Dispatch the reserve to C at 09:30 if the station is still standing. Let passengers board by default. No repairs, early starts, support passes, manual bursts or blackouts. Use **L** for the listed priority orders. They each cost one point and last 12 mission seconds.

Each row covers the same 24 combinations of four sites and six seeds. The [previous build](https://github.com/vip32/feldgrau/commit/ea73411f6ec754ddaa0d7e61ccc275262a2f92c4) used version 7. A perfect result requires all 100 station points at departure. Defeats count as zero. These are deterministic scripts, so the results measure sensitivity to orders and placement. Human win rates are unknown.

| Priority orders, mission clock | Departures before | Departures now | Perfect now | Mean points now |
| --- | ---: | ---: | ---: | ---: |
| None | 22/24 | 3/24 | 0 | 2.9 |
| 10:00 | 24/24 | 15/24 | 3 | 35.4 |
| 04:54, 08:52, 09:58 | 24/24 | 20/24 | 9 | 64.6 |
| 04:54, 06:48, 08:48, 09:57, 10:10 | 24/24 | 24/24 | 16 | 89.6 |

**Watch seed 1942.** With C and no priority orders, the warehouse takes damage at 04:56.6. Two breaches at 05:09 leave 80 points. The station enters wave ten with 20 points and falls. With the three orders above it departs with 30. The five orders preserve all 100. D is the hardest position in this plan. All four failed three-order runs used D. With five orders D ends on 40–90 points across all six seeds.

### Other builds and difficulty checks

- **Four area upgrades.** Soldier, seeds 1942–1965. Occupy both roofs and take area upgrades. Book the delivery, then build and upgrade C followed by B. Buy in that order at the first affordable whole second. Take the scheduled reply and automatic boarding. Without intervention, departures changed from 24 to 23, perfect results from 24 to zero, and mean points from 100 to 57.9. With the three orders all 24 trains leave, averaging 85.8.
- **Five ground posts.** On the same seeds, buy the rapid roofs and delivery, area posts at C and B, then the tower with its area upgrade as funds allow. Start every wave early. Without manual intervention after purchases this still wins 24/24. Perfect results fell from 24 to 12. This is a strong opening to try in person before weakening it further.
- **Other seeds.** An additional 16 seeds tested C on all three difficulties. With three orders, Recruit and Soldier both cleared all 16. Veteran lost all 16 without maintenance. With six priority orders and a repair check every 15 seconds, Veteran cleared 16/16. Use the same purchase order and defer purchases until affordable on Veteran.
- **Veteran recovery.** On seed 1942, add only C at dusk. Repairing the warehouse at 05:00 leaves it vulnerable again in wave six and it can be lost in wave seven. Replacing the lost crew at 06:29 instead leaves it vulnerable in waves seven and eight. The [recovery test](../tests/unit/refinement.test.ts) combines six priority orders with regular repairs to keep the train moving.

### Next player review

Try the three-order run at normal speed without watching the clock, then try buying the second ground post instead of the tower. Check whether the player can read the danger at D, understand a missed wave-nine warning and recover before departure. Keep these questions open before reusing the balance in another mission.

## Replays and records

[Session](../src/simulation/session.ts) accepts a saved checkpoint, difficulty and unsigned 32-bit seed. A valid checkpoint supplies its own settings. The briefing offers seeds 1–999999. Calling `configure(difficulty, seed)` succeeds only in an empty setup. Restart preserves the difficulty and seed. Fresh attempts save version 8. Version 5–7 attempts retain their original balance through departure and save as version 7 on the next checkpoint. Under the [existing migration rules](architecture.md#checkpoint-replay), cover begins on resuming a version 5 checkpoint and staggered arrivals begin on the next unstarted wave for versions 5 and 6. All 3,442 checkpoints captured from 288 runs on the previous build replayed successfully. New Soldier and Veteran scores have separate records. Recruit shares its existing record.

The [arrival planner](../src/simulation/column.ts) derives a stable value for each pack. Seed 1942 keeps the authored order. Other seeds shift approaches, vary squad roles and move intermediate infantry packs by up to one second. The seed leaves opening, closing and vehicle pack times fixed. The warning uses `incomingLanes(run)` so it predicts the same first pack that enters the yard.

[Run](../src/simulation/run.ts) accepts repair and replacement orders by site ID. Tactical pause reserves each cost and allows undo. The mission records spending, losses, repairs, credits by position and timed incidents separately from the story. Replay recomputes these fields from accepted commands. A carriage decision never changes the station score.
