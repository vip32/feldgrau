# The Last Train · pilot review

[Play Chapter VI](https://vip32.github.io/feldgrau/) · [Command bunker](art-direction.md#command-bunker) · [Local setup](../README.md#run-the-demo-locally) · [Story and historical sources](the-last-train.md) · [Architecture](architecture.md#story-decisions-and-playback)

**12 December 2026 · Soldier difficulty.** Keep the station above zero until **10:30**. The train on the platform is the one you must send away. A second train brings an optional delivery from a nearby siding. Only that delivery can be delayed. This single mission uses fictional characters, journeys, prices and timings. Training and a veteran can carry into a yard replay. Further mission work is on hold for the station review.

The [mixed-wave update](mixed-playtest.md) changes the defense and saves. The screenshots, original timing study, player review and hardware results below record the earlier Phase 3 build. The instructions and repeatable benchmark procedure describe the current game.

## Play a first game

1. On a fresh title press **Enter** for the bunker, then **1** for the map table. Confirm Soldier. **Esc** skips the arrival and leaves you in setup. With an unfinished attempt, **Enter** on the title selects Continue. **Shift+M** enables [German speech and effects](voices.md). **U** switches subtitles independently. Press **B** in the yard for the tactical plan with the [timetable and journal](prototype/pilot-journal.jpg).
2. Follow the left guide. Start with **2** to select the warehouse, then **Z** to occupy it for 150 RM. **X** offers rapid fire for 100 RM or longer reach for 250 RM. Pick one. The choice is permanent for this run. **Tab** and **Enter** work in every order sheet.
3. Choose rapid fire. Repeat at the freight shed with **3**, **Z** and **X**. Use **L** to book the local delivery for 150 RM. The two upgraded posts and the reservation cost 650 RM. Spend the remaining 200 RM on [AP for both roofs](station-review.md#try-the-revised-soldier-curve). A booked delivery returns 350 RM on arrival. The four prepared grid sites cost 250 RM each to build.
4. Press **V** to begin or enter tactical pause. **J** cycles speeds. Each wave pays 100 RM. An ordinary breach costs ten station points from the initial hundred. A completed tank capture costs twenty. A priority order costs one command point, doubles activity for twelve seconds before dusk or eight seconds from dusk on a fresh Soldier game. Repeat it after it expires. Recover one point per minute up to three.
5. Click a squad or press **I** for an extra burst. Use **K** to preview a support pass. **Esc** cancels. At 05:30 check your funds. Building outpost C with **Z** and adding area damage with **X** costs 500 RM. The tower and AA cost another 350 RM. Compare these with the [two-outpost plan](station-review.md#try-the-revised-soldier-curve).
6. The clock stops while you consider the radio call. Try **Esc** to open Pause. Resume returns to the unanswered call. Read both consequences. Press **G** to skip the pass without answering. Later, **C** opens the carriage sheet. Choose a cargo, then confirm separately. Closing the sheet leaves your options open until the deadline.
7. On success, watch the train leave or press **Esc** to read the report immediately. Choose Menu on the report to open Pause. Confirm Load checkpoint to replay the last wave with the same choices. To start over, choose Restart in Pause, pick the difficulty, then confirm discarding the attempt and checkpoint.

[![The aircraft pass over the workshop during the paused radio call](prototype/pilot-radio.jpg)](prototype/pilot-radio.jpg)

## Timetable

Wave one starts at 00:30. Later waves begin one minute apart. The [mixed schedule](mixed-playtest.md#what-changes-during-the-ten-waves) uses 262 slots in packs of three to five. Vehicles replace slots and truck passengers join during play. The schedule uses elapsed mission time. Booking a delivery and assigning the last carriage are separate actions.

| Time | What to check |
| --- | --- |
| 00:00–03:30 | Three existing sites and four grid cells are usable. The guide teaches placement, upgrades and booking. Unbooked space expires at 03:30. |
| 03:35 | Wave four pauses with 01:20 left on the incoming clock. A free reply keeps the schedule. One point buys thirty seconds for two electricians. With zero points only the free reply is enabled. |
| 04:55 or 05:25 | The local train arrives on time or late. A booking pays once. The crew can ride even without a reservation. The lower clock now follows the departing train. |
| 05:30 | Dusk. Either the [workshop lights come on](prototype/pilot-workshop.jpg) and a fourth building is available, or closed signs appear. |
| 06:30 | The archive requests the last carriage. Look for red-strapped cases on the platform. |
| 07:30–09:30 | The [carriage sheet](prototype/pilot-carriage.jpg) explains who or what stays behind. The guide announces the passenger default for two waves. |
| 09:30 | With no confirmed choice the passengers board automatically. Starting this wave early warns about the deadline. |
| 10:30 | A surviving station releases the [train](prototype/pilot-departure.jpg). The [report and letter](prototype/pilot-letter.jpg) record both choices separately from historical context. |

## Timed playthrough

**Earlier prices.** With rapid fire at 200 RM per post, two upgraded roofs and the booking used the full 850 RM. In the earlier mixed-wave walkthrough, those two posts alone lost in wave nine on the default seed. See the [current costs and comparison runs](station-review.md#try-the-revised-soldier-curve) for fresh attempts.

A continuous 3× run in Chromium on the Iris Xe laptop reached the radio after 72.1 seconds and the carriage prompt after 152.5 seconds. The train departed 212.8 seconds after starting. The letter appeared at 222.8 seconds, including the ten-second departure. This run held the local service, boarded passengers and restored the last checkpoint at 09:19. Browser automation answered promptly, with about two seconds in decision panels. The timing excludes setup, the opening and dossier reading. At 1× the mission clock spans 10:30 plus player pauses if no waves are started early.

## Results and recovery

The [Chromium playthroughs](../tests/browser/mission.spec.ts) exercise the four combinations with sound off and reduced motion. The tests advance wall time in controlled steps. The first path uses the keyboard from fresh setup. Other paths replay checkpoints through the ordinary browser loader. The [platform tests](../tests/unit/platform.test.ts) check which people, cases and lights are visible.

| Reply | Carriage | Local arrival | Workshop | Left on the platform | Letter |
| --- | --- | --- | --- | --- | --- |
| Keep schedule | Passengers | 04:55 | Closed | Archive | Missed train and a sheet of names |
| Keep schedule | Archive | 04:55 | Closed | Passengers | Missed train and waiting passengers |
| Hold | Passengers | 05:25 | Open | Archive | Lit workshop and a sheet of names |
| Hold | Archive | 05:25 | Open | Passengers | Lit workshop and waiting passengers |

- **No order.** The passenger default has its own letter and manifest marker. Reaching zero station points ends the mission without a departure. The report then shows that neither cargo left.
- **One starting building.** The [rules test](../tests/unit/run.test.ts) wins with either the freight shed or warehouse, rapid fire, no delivery and the free reply. At dusk it adds outposts B and C with different upgrades. It uses priority 25 seconds into each remaining wave.
- **Recovery.** The [checkpoint](architecture.md#checkpoint-replay) updates after waves one through nine, when the radio opens, after the reply and at assignment or default. Select Continue after reloading. The mission returns in tactical pause or at the pending radio question. With a call open, Pause still offers Restart. Resolve the question before loading a checkpoint or leaving for the bunker. Reloading a decision restores the cost and choice once. A blocked write leaves the checkpoint available in that tab. A new successful checkpoint supersedes it. The current build accepts versions 5–12. A confirmed restart clears the slot and reports any storage failure.
- **Readability.** At 1280 × 720 on Low with motion reduced, both radio paths showed the workshop outline, clock, two approach routes, live group markers and captions at 80% zoom across 34°, 124°, 214° and 304°. Both assignments swapped the cases and passengers between the platform and train. The scene uses small props at this scale. The guide, journal and manifest also state the result in text.

## What to review with players

The walkthrough and code review exposed three risks. The workshop starts selected even though it is locked, so the first guide button now opens the usable warehouse. The booking deadline can be mistaken for departure, so the last train has a separate permanent clock. The carriage could be assigned by holding down Enter, so repeated key events cannot trigger confirmation.

A separate AI reviewer saw five story screenshots without access to the code or instructions. It correctly distinguished the budget, available warehouse, booking, local arrival, final departure, workshop lights and carriage outcome. It still found the initial gold outline distracting and needed to match the radio timer to the incoming clock. A human first-run check remains useful.

In the original pilot the two-post opening cleared all 77 groups without further purchases. This prompted the [combat revision](combat-review.md). Review difficulty before reusing the prices. Ask a first-time player to find an available building and distinguish the two trains in under a minute, then explain the workshop and who stayed behind. Review the three synthetic roles with a German listener. Automated checks cannot settle these questions.

## Hardware results

On 12 December 2026 both reference devices ran [the same production revision](https://github.com/vip32/feldgrau/commit/443f9ec32a28a6fa90a8e3002daa907a61929f1e) with build SHA-256 `09b5caad8c1d8a9169fe027f5090739d3746146004308625508a18d7563dfead`. The table links to the raw timings. Each row represents one complete wave. All twelve runs reached tick 9,884. We recomputed the frame summaries from the raw intervals and checked all eight views per run.

- **Laptop.** The Iris Xe averaged 59.75–60.00 fps on Low across the four runs. It met the 30 fps target in each run. Only the cold 1× run had a frame over 50 ms, at 66.6 ms. These figures apply to mains power.
- **Older desktop.** The HD 630 averaged 25.23–29.29 fps on Medium, below the 60 fps target. The 214° close view was slowest in all four runs. At 720p it reached 46.21–52.14 fps. Use Low on this device. The individual stalls still need investigation.
- **Scope.** Both measurements used hardware WebGL 2 and headless Chromium. The [HD 630 reference desktop](performance-baseline.md) was available for the test. The RTX 3080 machine was unreachable through the linked environment. Earlier flyover results cannot establish its full-wave performance.

Both machines ran Linux 7.3.6-17-omarchy, Chromium 159.0.8154.58 and Mesa 26.3.1 with ANGLE OpenGL ES 3.2. The laptop has a Core i7-1165G7 and 31.1 GiB usable RAM. The desktop has a Core i5-7600K and 15.5 GiB usable RAM. Its headless browser needed the logged-in session’s display environment to start WebGL. The first launch timed out before measurement. Temporary test files were removed after transfer.

| Device and raw samples | Run | Load / ready ms | FPS | P95 ms | Worst ms | Over 50 ms | JS heap MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Iris Xe · 720p](performance/pilot/iris-xe-low.json) | 1× cold | 660 / 2488 | 59.75 | 16.7 | 66.6 | 1 | 49.9 → 37.7 |
| [Iris Xe · 720p](performance/pilot/iris-xe-low.json) | 1× warm | 422 / 2242 | 60.00 | 16.7 | 16.8 | 0 | 75.5 → 37.9 |
| [Iris Xe · 720p](performance/pilot/iris-xe-low.json) | 3× cold | 405 / 2224 | 60.00 | 16.8 | 16.8 | 0 | 49.1 → 43.7 |
| [Iris Xe · 720p](performance/pilot/iris-xe-low.json) | 3× warm | 322 / 2151 | 60.00 | 16.7 | 16.8 | 0 | 75.5 → 37.7 |
| [HD 630 · 1080p](performance/pilot/hd-630-medium.json) | 1× cold | 1888 / 3908 | 26.01 | 133.3 | 566.6 | 145 | 36.7 → 37.5 |
| [HD 630 · 1080p](performance/pilot/hd-630-medium.json) | 1× warm | 2402 / 3894 | 29.28 | 83.3 | 566.6 | 77 | 44.5 → 37.5 |
| [HD 630 · 1080p](performance/pilot/hd-630-medium.json) | 3× cold | 2299 / 4008 | 29.29 | 133.4 | 533.3 | 26 | 39.8 → 52.8 |
| [HD 630 · 1080p](performance/pilot/hd-630-medium.json) | 3× warm | 1874 / 3871 | 25.23 | 133.3 | 500.0 | 39 | 82.0 → 37.7 |
| [HD 630 · 720p](performance/pilot/hd-630-low.json) | 1× cold | 3420 / 6578 | 46.21 | 33.4 | 350.0 | 70 | 42.0 → 37.0 |
| [HD 630 · 720p](performance/pilot/hd-630-low.json) | 1× warm | 1561 / 3060 | 51.43 | 33.4 | 350.0 | 45 | 43.9 → 37.2 |
| [HD 630 · 720p](performance/pilot/hd-630-low.json) | 3× cold | 1240 / 2772 | 46.92 | 50.0 | 116.7 | 24 | 45.2 → 37.5 |
| [HD 630 · 720p](performance/pilot/hd-630-low.json) | 3× warm | 1165 / 2705 | 52.14 | 33.3 | 166.7 | 13 | 78.0 → 93.5 |

## Repeat the measurement

Build once with Node.js 24 and a hardware-accelerated Chromium browser. Use the same production files on both machines. The [runner](../tools/benchmark/run.mjs) defaults to installed Chromium on Linux and Edge on Windows. Set `CHROMIUM_PATH` for another local Chromium executable. The [graphics checks](flyover-review.md#repeat-the-test) reject software fallback. Use `BENCHMARK_VISIBLE=1` for an additional windowed run on an unlocked desktop.

```sh
npm ci
npm run build
npm run benchmark -- low wave
npm run benchmark -- medium wave
```

The [wave route](../tools/benchmark/wave.mjs) serves the production files on loopback. The [station revision](station-review.md) uses route `wave-v6` and a version 7 Soldier wave-nine checkpoint at tick 11,204 with two rapid roofs, area outpost C, tower AA, booked freight, the on-time reply and passengers. It enables sound, starts wave ten at tick 11,400 and calls friendly support during the raid warning. It checks all three vehicle roles, an exposed crew, a surviving station, eight views and the wave reward. The last wave leaves the ninth checkpoint intact. The original measurements above used an earlier route.

At dusk with snow moving, verify four bearings at 80% and 185% zoom. Each of the first seven views gets six mission seconds. The eighth lasts until wave clear. Include turns in the incoming view. Each speed gets a new browser context, followed by a warm reload with script cache hits verified. See the [mixed-wave measurements](mixed-playtest.md#laptop-check).

Read `benchmark-results/wave/<preset>/waves.json`. Load time now includes the automated Continue click and ends at the restored HUD and fonts. Earlier measurements bypassed the title. Ready time includes applying the preset and settling the light. The runner counts WebGL colour clears separately from browser callbacks. Frame intervals measure the spacing of draws, without claiming physical monitor presentation. Stalls are intervals over 50 ms. Heap readings bracket each wave and exclude GPU memory. Loopback loading excludes public network latency.
