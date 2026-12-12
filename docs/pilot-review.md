# The Last Train · pilot review

[Play Chapter VI](https://vip32.github.io/feldgrau/) · [Direct yard entry](https://vip32.github.io/feldgrau/#yard) · [Local setup](../README.md#run-the-demo-locally) · [Story and historical sources](the-last-train.md) · [Architecture](architecture.md#story-decisions-and-playback)

**12 December 2026 · Soldier difficulty.** Keep the station above zero until **10:30**. The train on the platform is the one you must send away. A second train brings an optional delivery from a nearby siding. Only that delivery can be delayed. This single mission uses fictional characters, journeys, prices and timings. There is no campaign carryover yet.

## Play a first game

1. Press **Enter** to watch the arrival or **Esc** to open the dossier. **M** enables [German speech and effects](voices.md). **U** switches subtitles independently. Press **B** in the yard for the [live timetable and journal](prototype/pilot-journal.jpg).
2. Follow the left guide. Start with **2** to select the warehouse, then **Z** to occupy it for 150 RM. **X** offers double activity for 200 RM or longer reach for 250 RM. Pick one. The choice is permanent for this run. **Tab** and **Enter** work in every order sheet.
3. For an easier first playthrough, choose double activity. Repeat at the freight shed with **3**, **Z** and **X**. Use **L** to book the local delivery for the last 150 RM. The two posts plus the reservation cost exactly 850 RM. A booked delivery returns 350 RM on arrival. The four prepared grid sites cost 250 RM each to build.
4. Press **V** to begin or pause. **J** cycles speeds. Each wave pays 100 RM. A breach costs ten station points from the initial hundred. A priority order costs one command point, doubles activity for twelve seconds and can be repeated after it expires. Recover one point per minute up to three.
5. The clock stops while you consider the radio call. Read both consequences. Press **G** to skip the pass without answering. Later, **C** opens the carriage sheet. Choose a cargo, then confirm separately. Closing the sheet leaves your options open until the deadline.
6. On success, watch the train leave or press **Esc** to read the report immediately. **V** reopens the report. Try the checkpoint to replay the last wave with the same choices, or confirm a restart for different decisions.

[![The aircraft pass over the workshop during the paused radio call](prototype/pilot-radio.jpg)](prototype/pilot-radio.jpg)

## Timetable

Wave one starts at 00:30. Later waves begin one minute apart. The ten waves contain 77 groups. The schedule uses elapsed mission time. Booking a delivery and assigning the last carriage are separate actions.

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
- **Single shed.** The [rules test](../tests/unit/run.test.ts) wins with only the original freight shed, double activity, no delivery and the free reply. Use priority 25 seconds into each of waves six through ten. This also works with only the warehouse.
- **Recovery.** The [checkpoint](architecture.md#checkpoint-replay) updates after waves one through nine, when the radio opens, after the reply and at assignment or default. Reloading a question still requires a reply. Reloading a decision restores the cost and choice once. A blocked write retains retry in that tab. A new successful checkpoint supersedes it. The shorter Phase 2 save is incompatible. Restarting clears the slot.
- **Readability.** At 1280 × 720 on Low with motion reduced, both radio paths showed the workshop outline, clock, two approach routes, live group markers and captions at 80% zoom across 34°, 124°, 214° and 304°. Both assignments swapped the cases and passengers between the platform and train. The scene uses small props at this scale. The guide, journal and manifest also state the result in text.

## What to review with players

The first walkthrough exposed three points of confusion. The workshop starts selected even though it is locked, so the first guide button now opens the usable warehouse. The booking deadline can be mistaken for departure, so the last train has a separate permanent clock. The carriage could be assigned by holding down Enter, so repeated key events cannot trigger confirmation.

The two-post opening can clear all 77 groups without further purchases. The pilot makes its story easy to reach. Review difficulty before reusing the prices. Ask a first-time player to find an open building and distinguish the two trains in under a minute, then explain the workshop and who stayed behind. Review the three synthetic roles with a German listener. Automated checks cannot settle these questions.

## Repeat the measurement

Build once with Node.js 24 and a hardware-accelerated Chromium browser. Use the same production files on both machines. The [runner](../tools/benchmark/run.mjs) defaults to installed Chromium on Linux and Edge on Windows. Set `CHROMIUM_PATH` for another local Chromium executable. The [graphics checks](flyover-review.md#repeat-the-test) reject software fallback. Use `BENCHMARK_VISIBLE=1` for an additional windowed run on an unlocked desktop.

```sh
npm ci
npm run build
npm run benchmark -- low wave
npm run benchmark -- medium wave
```

The [wave route](../tools/benchmark/wave.mjs) serves only the production files on loopback. A verified wave-seven save uses two upgraded posts, booked cargo and the on-time reply. Start wave eight at tick 9,000. Run until its reward at tick 9,884. Verify snow in motion at dusk, four bearings and both 80% and 185% zoom. This covers 44.2 mission seconds at both 1× and 3×. The incoming view includes its turn. Each speed gets a new browser context, followed by a warm reload with script cache hits verified.

Read `benchmark-results/wave/<preset>/waves.json`. Load time ends at the restored HUD and fonts. Ready time includes applying the preset and settling the light. The runner counts WebGL colour clears separately from browser callbacks. Frame intervals measure the spacing of draws, without claiming physical monitor presentation. Stalls are intervals over 50 ms. Heap readings bracket each wave and exclude GPU memory. Loopback loading excludes public network latency.
