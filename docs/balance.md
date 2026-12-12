# The Last Train · station balance

**12 December 2026 · B.1, B.2 and B.9.** The ten waves, prices, crew effects and timetables are fictional game values. This pass replaces the tuning figures in the [earlier mixed-wave playtest](mixed-playtest.md). The [mission](the-last-train.md) still ends at 10:30.

## What changes during play

- **Arrival, waves 1–2.** Wave two starts at 01:10. Its 20 slots arrive in five small groups. In the two-roof opening below, the first two breaks now last 19.6 and 13.1 mission seconds. They previously lasted 39.6 and 27.8 seconds.
- **Pressure, waves 3–5.** Wave three has 20 slots. The truck still arrives at 02:40 and the radio interrupts at 03:35. The first escort arrives at 04:34. Four-second spacing gives the player a reason to intervene before the 05:30 lighting change.
- **Encirclement, waves 6–8.** The first air warning, capture timer and last-carriage choice overlap with decisions about repairs. Once each game, the seed selects a wave from 4–8 for extra freight. Clearing it without a breach or completed capture adds 50 RM to the regular reward. Seed 1942 uses wave seven.
- **Last train, waves 9–10.** The two late raids and 10:30 departure remain fixed. The final vehicle capture still takes eight mission seconds. The weather has no effect on simulation.

## Crew rules

| Difficulty | Starting RM | Persistent consequence |
| --- | ---: | --- |
| Recruit | 1,000 | Crews recover automatically after a temporary interruption. |
| Soldier | 850 | Five interruptions in one wave leave a crew damaged. Its action interval increases by 20% until a 50 RM repair. |
| Veteran | 750 | Soldier rules apply. Five interruptions in a later wave can cost an unrepaired crew all its experience and leave its post vacant. A new crew costs 100 RM. |

Qualifying interruptions are full pressure bars and uncovered air interruptions. Relief and blackout prevent the respective count from rising. Counters reset at each wave boundary. Only one persistent deterioration is possible per post per wave. Repairs preserve experience. A replacement keeps the position and upgrades, starts without experience and can suffer damage again. Neither operation restores lost station points.

## Reproduce the balance check

Run `npx vitest run tests/unit/refinement.test.ts tests/unit/escalation.test.ts` from the [project root](../README.md#run-the-demo-locally). The [simulation checks](../tests/unit/refinement.test.ts) exercise the same session orders as the browser. The [escalation tests](../tests/unit/escalation.test.ts) also cover air warnings, veterans, vehicle timings and reserve moves.

Use Soldier with training off. Start with rapid crews on the warehouse and freight shed. Book freight at 01:00 and keep the original timetable. At 05:30 build the indicated area post and staff the water tower for air cover. Buy the tower's final upgrade at 07:30. Dispatch the reserve to C at 09:30. Let passengers board by default. These runs used no repairs, direct orders, early starts or priority.

| Area post | Station left, seed 1942 | 1943 | 1944 | 1945 | 1946 | 1947 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 30 | 50 | 40 | 80 | 70 | 60 |
| B | 50 | 100 | 90 | 90 | 100 | 100 |
| C | 50 | 70 | 100 | 90 | 40 | 100 |
| D | 40 | 60 | 50 | 60 | 80 | 90 |

The former B plan returned 100 on all six original route rotations. D failed on the original seed. We reduced overlapping coverage at B, increased it on the eastern spur and adjusted the shared area effect. Today's seeds vary pack timing and roles in addition to approaches. The table covers one scripted spending plan. Human win rates remain unknown.

**Watch seed 1942.** The warehouse first shows persistent damage at 04:56.6. Two breaches at 05:09 leave the station at 80. The C plan finishes at 50. With only C added to the two roofs, the last capture completes at 10:15 and the station finishes at 10. A single tower response or a blackout alone also finishes at 10 on this route. Review the relative value of extra ground posts, blackouts and air coverage with players. Ask when they noticed damage and what they spent the final 200 RM on.

**Check the Veteran recovery path.** On seed 1942, add only C at dusk. Repairing the warehouse at 05:00 or replacing its lost crew at 06:29 leaves the new or recovered crew vulnerable. In both tests it suffers damage in wave seven and is lost in wave eight. A separate script checks for repairs every 15 seconds and issues six priority orders. It departs with 100 station points, six repairs and no lost crews.

## Replays and records

[Session](../src/simulation/session.ts) accepts a saved checkpoint, difficulty and unsigned 32-bit seed. A valid checkpoint supplies its own settings. The briefing offers seeds 1–999999. Calling `configure(difficulty, seed)` succeeds only in an empty setup. Restart preserves the difficulty and seed. Version 5 rejects older saves because different schedules would replay old orders against different groups.

The [arrival planner](../src/simulation/column.ts) derives a stable value for each pack. Seed 1942 keeps the authored order. Other seeds shift approaches, vary squad roles and move intermediate infantry packs by up to one second. Opening, closing and vehicle packs keep their times. The warning uses `incomingLanes(run)` so it predicts the same first pack that enters the yard.

[Run](../src/simulation/run.ts) accepts repair and replacement orders by site ID. Tactical pause reserves each cost and allows undo. The mission records spending, losses, repairs, credits by position and timed incidents separately from the story. Replay recomputes these fields from accepted commands. A carriage decision never changes the station score.
