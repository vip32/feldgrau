# Stalingrad · Three-wave playtest

**Phase 2 archive.** These instructions describe the [three-wave build](https://github.com/vip32/feldgrau/tree/07e2b36). The current game has a new timetable and incompatible checkpoints.

[Play the ten-wave pilot](pilot-review.md) · [Local setup](../README.md#run-the-demo-locally) · [Phase 2 checklist](roadmap.md#phase-2) · [Simulation](architecture.md#mission-briefing)

**Hold the station until 03:30.** The station starts with 100 points. Each group that gets through costs 10. The tenth breach ends the run immediately, even at the departure deadline. With one or more points left at departure, you win. Clearing the last group early leaves the clock running until the train is due to leave.

This fictional exercise uses the winter yard from Phase 1. Its seed, timetable and prices are game values for balancing. The [ten-wave story mission](the-last-train.md) has its own timetable and decisions.

## Enter the yard

On a fresh visit, press **Enter** or **Space** on the [title screen](prototype/title.jpg) to watch the train arrive. The eight-second [opening](prototype/arrival.jpg) has optional effects (**Shift+M**) and written station announcements (**U**). Press **Esc** at the title or during playback to read the [chapter dossier](prototype/dossier.jpg). Reduced motion skips the film. The chapter file separates the historical setting from the fictional journey, shows the yard and lists the first wave, booking deadline, delivery and departure. Confirm to enter the bunker and select the station to reach setup at 00:00. You can spend as long as you like reading it.

Choose the single mission on a fresh [title](https://vip32.github.io/feldgrau/) or use the rightmost button in the film to enter the yard. Inside the mission, open **B** and select the chapter file in the header. Close it to return to the same briefing with your orders intact.

With a valid checkpoint, the title focuses Continue. Use a private window for a fresh run while keeping your save in the original window.

## First minute

1. **Look across the top.** The center shows 850 RM and three command points. The objective at the right shows station points and time left. Open it with **B** for the briefing, prices and timetable. Use **Esc** to return.
2. **Choose a site.** Click a plus over a building or open the first order button at the bottom. The plan shows two approach routes in red and a dashed coverage circle. Select an existing building (1–4) or a prepared grid cell (A–D). Check the effect and the balance after purchase. Click the price panel to confirm, or cancel for free.
3. **Decide on an upgrade.** Use the second order button or click an occupied post marker. Capacity gives two lamps and twice the usual activity. Range gives a taller frame and a wider circle. Each post can take one branch.
4. **Watch the two train times.** The bottom-right button opens the same sheet as the third order button. Reserve the only carriage before 01:00 for an optional delivery at 01:20. Departure is later, at 03:30.
5. **Start when ready.** Use **V** or the highlighted button below the budget. The yard waits while you prepare. Set the speed beside the clock. Red bars follow the incoming groups. The minimap shows both lanes, your posts and the groups even when they are outside the camera view.

[![The site plan shows four buildings, four prepared sites and coverage at the selected workshop](prototype/sites.jpg)](prototype/sites.jpg)

## Timetable and controls

Groups enter five seconds apart. Each takes 14 mission seconds to reach the station unless stopped. The seed fixes which side each group uses. Each completed wave pays 100 RM. A station that fails on the last breach of a wave earns no reward for that wave.

| Wave | First entry | Groups | Last entry |
| --- | ---: | ---: | ---: |
| 1 | 00:30 | 4 | 00:45 |
| 2 | 01:30 | 6 | 01:55 |
| 3 | 02:30 | 8 | 03:05 |

- **V** starts, pauses or resumes. During tactical pause, orders reserve money or points in the display. The counter shows how many are waiting. Undo removes the newest order. Resume applies the remaining orders in order, before the next tick.
- **N** or the wave countdown offers to skip preparation for 50 RM. Confirming starts the next wave. A warning appears if you would lose the carriage. Booking first, including during pause, preserves the delivery. Temporary boosts also use up the skipped time.
- Click the speed to cycle through 1×, 2×, 3× and 0.5×. The schedule uses mission time. Briefings, orders, help, settings, photo mode and a hidden tab suspend that clock. **F** controls only weather and aircraft.
- After wave one or two, a checkpoint records the completed wave automatically. Choose Continue after reloading. You can also retry from **B** or the end report. The recovered game waits in tactical pause. The clock, posts, balance, delivery and speed match the checkpoint. Later actions and unconfirmed orders are discarded.
- Restart from **B** or the result screen. Confirm to erase this checkpoint and return to setup. The seed stays the same. A new playthrough replaces the previous save when its first checkpoint is reached.

## What each purchase does

| Decision | Cost | Effect |
| --- | ---: | --- |
| Occupy a building | 150 RM | Activate one of the four existing sites. |
| Build on a grid cell | 250 RM | Place an independent signal post in a prepared location near the approaches. |
| Capacity | 200 RM | Reduce the interval between actions from two seconds to one. |
| Range | 250 RM | Increase the radius from 18 to 27 yard units. The water tower adds 10 to either value. |
| Reserve the delivery | 150 RM | Receive 350 RM and five cases on the platform at 01:20. An unbooked delivery pays nothing. |
| Priority | 1 command point | Double the activity of all posts for 12 mission seconds. One point returns each minute, up to three. Boosts cannot overlap. |

[![Wave three at dusk with two upgraded posts and the delivered cargo on the platform](prototype/defense.jpg)](prototype/defense.jpg)

## Reproduce both endings

**Win.** Occupy the workshop and warehouse and give both capacity. Book the delivery. These five orders use all 850 RM. Start and let the mission run without more orders or time jumps. With seed 1942 the [departure report](prototype/departure.jpg) shows 60 points and 650 RM. Try spending the delivery on another post to change the result.

**Defeat.** Start without defenses. The tenth breach shuts down the station at 02:09. From the report, reload the first checkpoint. It gives you 60 station points at 00:59, with one second left to reserve the carriage. Queue a booking before resuming, or undo it and inspect the warning when you start wave two early.

**Reload.** Repeat the winning setup. Reload after wave one and before the delivery. Check that you land in tactical pause with the booking already confirmed. Resume through 01:20. The balance rises from 100 to 450 RM. Retry from the second checkpoint and finish again. The delivery and the first two wave rewards should already be included.

The browser stores one versioned checkpoint for this site and browser profile. A local development build and the public site have separate storage. If browser storage is blocked, the current page can still retry in memory. Closing it loses that checkpoint. The train model stays on the track. The clock and report represent departure.

[Rule tests](../tests/unit/run.test.ts) · [Time and replay tests](../tests/unit/session.test.ts) · [Browser playthroughs](../tests/browser/mission.spec.ts) · [Next review](roadmap.md#phase-3)
