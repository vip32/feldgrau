# Stalingrad · Three-wave playtest

[Open the yard](https://vip32.github.io/feldgrau/) · [Phase 2 checklist](roadmap.md#phase-2) · [Mission data](../src/content/mission.ts) · [How outcomes work](architecture.md#mission-briefing)

**Task 2.1 · 12 December 2026.** This short scenario tests a single question. Can the player keep the station operating until the train leaves? The [ten-wave story mission](the-last-train.md) has its own timetable and decisions. All times, prices and station points here are proposed game values.

## Try both endings

1. Open the yard and press **B** or click the objective at the top right. The briefing lists the waves, train times and prices.
2. Drag the slider at the bottom to zero. The report explains why the train cannot depart. Move it one point to the right to see the other ending. With the keyboard, focus the slider, press **Home**, then **Right Arrow**.
3. Press **Esc**. Open the three order buttons to compare costs. The balance and selected building stay unchanged.

[![The German briefing with the departure test set to full station condition](prototype/briefing.jpg)](prototype/briefing.jpg)

The slider asks what would happen **at departure**. It accepts individual points to test the boundary. It never changes the yard or advances time. The flyover, lighting and weather keep their own controls. [Task 2.2](roadmap.md#phase-2) adds a running simulation.

## Hold the station

The station starts with **100 points**. Each group that reaches it costs 10. Resolve all losses for a time step before checking the departure. The first terminal result ends the run.

| Condition after losses | Result |
| --- | --- |
| At or below zero at any time, including the departure step | Defeat. The station stops operating and the train cannot leave. |
| Above zero before 03:30 | The mission continues, even if the last group has already gone. |
| Above zero at 03:30 | Victory. The station stayed open until departure. |

With these values, nine breaches leave 10 points. A tenth breach at 03:30 still loses the mission. Missing the optional delivery alone does not end the run.

## Timetable

Times are minutes and seconds from mission start at normal speed. Groups enter five seconds apart. Each row gives the first and last scheduled entry, independent of how long a group takes to cross the yard.

| Wave | First entry | Groups | Last entry |
| --- | ---: | ---: | ---: |
| 1 | 00:30 | 4 | 00:45 |
| 2 | 01:30 | 6 | 01:55 |
| 3 | 02:30 | 8 | 03:05 |

**One local delivery.** Book the single space before 01:00 for the delivery at 01:20. The bottom-right clock shows the time to this arrival. The top-right objective gives the later departure deadline. Both displays stay at their starting values until the simulation and live interface are connected.

## Budget

Start with **850 RM and three command points**. Occupying a building, buying an upgrade and booking the delivery should all be affordable together. For example, 150 RM for a shed, 250 RM for range and 150 RM for a booking leave 300 RM. Playtesting will determine whether this gives the player enough meaningful choices.

| Decision | Proposed cost |
| --- | ---: |
| Occupy an existing building | 150 RM |
| Build on a grid site | 250 RM |
| Specialize in capacity | 200 RM |
| Specialize in range | 250 RM |
| Book the local delivery | 150 RM |
| Priority order | 1 command point |

The two specializations are mutually exclusive per building. The [game design](game-design.md#three-different-constraints) keeps command points separate from money. Task 2.3 adds building and upgrade choices. Task 2.4 covers spending command points and booking cargo. The effect of a priority order is still open.

## Next check

Use the [mission tests](../tests/unit/mission.test.ts) as examples when connecting the simulation. Replay a run at different rendering speeds and verify that the same groups enter at the same mission times. Check an early failure, a failure at departure and a successful departure. A benchmark of the moving camera alone cannot answer whether a full wave runs smoothly.
