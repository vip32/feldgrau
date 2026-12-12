# The Last Train · station balance

**12 December 2026 · B.1, B.2 and B.9.** The ten waves, prices, crew effects and timetables are fictional game values. This pass replaces the tuning figures in the [earlier mixed-wave playtest](mixed-playtest.md). The [mission](the-last-train.md) still ends at 10:30.

## What changes during play

- **Arrival, waves 1–2.** Wave two starts at 01:10. Its 20 slots arrive at 17 distinct times. In the two-roof opening below, the first two breaks last 19.80 and 12.85 mission seconds.
- **Pressure, waves 3–5.** Wave three has 20 slots. The truck still arrives at 02:40 and the radio interrupts at 03:35. The first escort arrives at 04:34. Four-second spacing gives the player a reason to intervene before the 05:30 lighting change.
- **Encirclement, waves 6–8.** The first air warning, capture timer and last-carriage choice overlap with decisions about repairs. Once each game, the seed selects a wave from 4–8 for extra freight. Clearing it without a breach or completed capture adds 50 RM to the regular reward. Seed 1942 uses wave seven.
- **Last train, waves 9–10.** The two late raids and 10:30 departure remain fixed. The final vehicle capture still takes eight mission seconds. The weather has no effect on simulation.

## Spacing within waves

[The timings](../src/content/escalation.ts) spread infantry in waves 1, 2, 3, 4 and 6. The first four squads still arrive together at 00:30. The second pack starts 1.2 seconds early. Wave two starts each of its first four packs with a pair one second apart, then adds a squad at four and nine seconds. The final four arrive together at 02:06. All wave start times, vehicle groups, 274 timetable slots, health values, movement speeds, rewards and prices stay fixed. The busiest late waves already overlap. Spreading every pack in a trial changed station scores without filling a gap in waves nine or ten.

**Soldier replay, 12 December 2026.** Compare against [the building-cover revision](https://github.com/vip32/feldgrau/commit/9166274f7bc3332ce9e53e6eeac10efbfb2277ee) with the orders below. Count a tick as empty only after the wave starts, while no live group remains and a later slot is still due in that wave. This excludes repair breaks and counts distant figures as outside play. At 20 ticks per second the reference opening on seed 1942 gave the following results.

| Within-wave measure | Original | Staggered |
| --- | ---: | ---: |
| Wave two, total empty time | 12.25 s | 3.40 s |
| Wave two, longest empty stretch | 5.40 s | 2.00 s |
| Wave three, total empty time | 2.40 s | 0.50 s |
| Wave four, total empty time | 3.85 s | 3.15 s |

Across 24 seed and site combinations, mean empty time across all ten waves fell from 15.31 to 6.95 seconds per run. Each final score stayed the same in both sets of 24 runs, with and without the late priority order. In all 68 empty ticks of wave two on seed 1942, at least one incoming group was already partway through its reveal. The [opening regression](../tests/unit/approach.test.ts) checks this overlap and preserves at least ten seconds before wave three. These are scripted results. Review whether the bursts and repair windows feel right at normal speed before tuning strength.

## Crew rules

| Difficulty | Starting RM | Persistent consequence |
| --- | ---: | --- |
| Recruit | 1,000 | Crews recover automatically after a temporary interruption. |
| Soldier | 850 | Five interruptions in one wave leave a crew damaged. Its action interval increases by 20% until a 50 RM repair. |
| Veteran | 750 | Soldier rules apply. Five interruptions in a later wave can cost an unrepaired crew all its experience and leave its post vacant. A new crew costs 100 RM. |

Qualifying interruptions are full pressure bars and uncovered air interruptions. Relief and blackout prevent the respective count from rising. Counters reset at each wave boundary. Only one persistent deterioration is possible per post per wave. Repairs preserve experience. A replacement keeps the position and upgrades, starts without experience and can suffer damage again. Neither operation restores lost station points.

## Reproduce the balance check

Run `npx vitest run tests/unit/approach.test.ts tests/unit/refinement.test.ts tests/unit/escalation.test.ts tests/unit/sight.test.ts` from the [project root](../README.md#run-the-demo-locally). The [simulation checks](../tests/unit/refinement.test.ts) exercise the same session orders as the browser. The [escalation tests](../tests/unit/escalation.test.ts) also cover air warnings, veterans, vehicle timings and reserve moves.

Use Soldier with training off. Start with rapid crews on the warehouse and freight shed. Book freight at 01:00 and keep the original timetable. At 05:30 build the indicated area post and staff the water tower for air cover. Buy the tower's final upgrade at 07:30. Dispatch the reserve to C at 09:30. Let passengers board by default. These runs used no repairs, direct orders, early starts or priority.

| Area post | Station left, seed 1942 | 1943 | 1944 | 1945 | 1946 | 1947 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 30 | 50 | 30 | 90 | 80 | 80 |
| B | 70 | 100 | 100 | 90 | 100 | 90 |
| C | 50 | 80 | 100 | 90 | 100 | 100 |
| D | 0 | 0 | 60 | 30 | 20 | 50 |

**Effect of cover.** The same orders used to win 24 of 24 runs. With [building cover](architecture.md#rail-yard-combat), two runs at D now strand the train. Giving one priority order at 10:00 on each of the same 24 runs rescues both losses and preserves the other 22 departures. The schedule, unit values and prices stayed fixed. These are scripted outcomes. Human win rates remain unknown.

**Watch seed 1942.** The warehouse first shows persistent damage at 04:56.6. Two breaches at 05:09 leave the station at 80. The full C plan finishes at 50. With only C added to the two roofs, the last capture and breaches strand the train at 10:15. Adding just the tower with one response or using a blackout at every raid instead leaves 10. Ask players when they noticed the workshop blocking the road and what they spent the final 200 RM on.

**Check the Veteran recovery path.** On seed 1942, add only C at dusk. Repairing the warehouse at 05:00 or replacing its lost crew at 06:29 leaves the new or recovered crew vulnerable. In both tests it suffers damage in wave seven and is lost in wave eight. A separate script checks for repairs every 15 seconds and issues six priority orders. It departs with 100 station points, six repairs and no lost crews.

## Replays and records

[Session](../src/simulation/session.ts) accepts a saved checkpoint, difficulty and unsigned 32-bit seed. A valid checkpoint supplies its own settings. The briefing offers seeds 1–999999. Calling `configure(difficulty, seed)` succeeds only in an empty setup. Restart preserves the difficulty and seed. Version 7 resumes version 5 and 6 games with their original station condition and switches timing at the next wave. Use a fresh game to reproduce the table with cover from the start.

The [arrival planner](../src/simulation/column.ts) derives a stable value for each pack. Seed 1942 keeps the authored order. Other seeds shift approaches, vary squad roles and move intermediate infantry packs by up to one second. The seed leaves opening, closing and vehicle pack times fixed. The warning uses `incomingLanes(run)` so it predicts the same first pack that enters the yard.

[Run](../src/simulation/run.ts) accepts repair and replacement orders by site ID. Tactical pause reserves each cost and allows undo. The mission records spending, losses, repairs, credits by position and timed incidents separately from the story. Replay recomputes these fields from accepted commands. A carriage decision never changes the station score.
