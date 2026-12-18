![FELDGRAU · 1939–1945. Two Stukas pass above a steam train in a snowbound rail yard.](docs/concepts/01-title.png)

# FELDGRAU · 1939–1945

**[Play FELDGRAU](https://vip32.github.io/feldgrau/)** · [Command bunker](docs/art-direction.md#command-bunker) · Use a desktop browser with WebGL 2. Press **H** in the yard for controls.

**A single-player, historical 3D tower defense game for desktop browsers.** The interface is in German, including speech and optional subtitles. Code and documentation are in English.

The platform lights are still on. People wait in the freight shed for the last train. A second order lies on the desk. There is enough money for both requests and only one carriage left.

FELDGRAU follows the Second World War from a German perspective. Players make decisions under time pressure and see what those decisions mean for people on the ground. The historical campaign and a clearly marked alternate timeline share the same settings.

**[Development plan and progress](docs/roadmap.md)** · [Next step](docs/roadmap.md#current-position) · [Architecture and diagrams](docs/architecture.md) · [Completed work](docs/roadmap.md#progress-log)

**Station playtest · 18 December 2026** · Choose the difficulty before deployment. Press **B** before your first order to set a repeatable seed. Try Soldier with seed **1942**, watch the warehouse in wave five and decide whether to spend 50 RM on repairs. From wave six, more guards join the approaches. Try a priority order with **L** when several crews are under pressure. [See the station changes](docs/station-review.md) and [compare the tested openings](docs/balance.md).

**First visit** · Press **Enter** on the train title to enter the [command bunker](docs/prototype/navigation-room.jpg). Choose the gold map table (**1**), select a difficulty and deploy. Watch the train arrive under two Stukas or press **Esc** to skip. The clock stays at 00:00 until you press **V**.

**Returning to the station** · With an unfinished attempt, **Enter** on the title takes you straight back. In this tab the game keeps your current position. After reload, Continue restores the last valid checkpoint in tactical pause or at the unanswered radio call. The map table also continues the mission and shows the report once it ends.

**[New to the game?](docs/tutorial-review.md)** Enter the bunker, then press **8** or click the projector. Quick start covers the objective, firing lanes, upgrades and your first wave. Allow about two to three minutes. Each of the ten lessons also opens on its own, including air defense, Stuka targeting and reserve orders. Try the wrong placement to see why a wall matters.

In a lesson, **Shift+M** toggles audio and **U** toggles captions. Skip the film to practise immediately. **Esc** returns to the index and a second press returns to the bunker. After Quick start, choose the map to deploy, return to the room or explore more lessons. From a running mission use **F2** then **8**. Exercises have their own funds and leave the mission, queued orders and save untouched.

**[Unit archive](docs/station-review.md#explore-the-collection)** · Enter the station, then press **F2** and **9**. Select the arriving aircraft pair with **Enter**. The overview has ten unit types. Meet the German crew once to compare its roof, outpost and tower examples in [one file](docs/prototype/station-crew.jpg). Replay its introduction, turn the model, zoom in on a crew member or open the illustrated manual. The stand highlights your latest unread discovery. The collection stays in this browser profile when you restart the mission.

**Difficulty** · Recruit starts with 1,000 RM, Soldier with 850 RM and Veteran with 750 RM. The browser remembers the last confirmed choice. **B** lets you change it and the seed until your first order. Continue and retry keep the saved rules. Stalingrad remains the only playable mission.

**Ten waves · 10:30** · Keep the station running through the final departure. The [mixed-wave guide](docs/mixed-playtest.md) covers six approaches, three infantry roles, trucks, command cars, tanks and air raids. The [pilot guide](docs/pilot-review.md) explains the two trains, the radio call and the last carriage.

[![An eight-second capture begins at the station gate in the final wave](docs/prototype/yard-capture.jpg)](https://vip32.github.io/feldgrau/)

**Follow the red arrows.** Switch the red paths off or on in settings. The station marker stays visible. All six approaches lead to the striped gate beside the engine. Attackers want to stop the train. Each squad or command car that gets through takes 10 points from the station’s 100. A tank has to hold the gate for eight mission seconds to take 20. Trucks drop off squads and reverse away. If the station reaches zero, the train is stranded. Keep one point or more through 10:30 to win.

**Check the view before building.** Press **Z** and select outpost C on the plan. Gold shows the ground it can cover. Follow the road behind the workshop toward the gate and watch where it crosses into gold. Buildings and factory ruins block both sides. **X** compares the current view with the area upgrade. **L** shows the mobile reserve’s view from its parking spot.

**Watch the first approach.** Start with **V** at normal speed and switch sound on with **Shift+M**. At 00:25 look beyond the broken factory walls. Five walkers emerge from the snow for each squad. At 00:30 they enter play. Hover over a squad to see its health. Watch the second wave from 01:05 for [staggered arrivals](docs/balance.md#spacing-within-waves). Calling a wave early with **N** skips the approach.

**Try the fighting.** Click **B+** on the snow or press **Z** and choose outpost B. Confirm construction, press **N** and confirm the early wave. The warehouse hides the first arrivals from B. Once a squad is in view, the crew fires automatically. Click a visible squad or press **I** for an extra burst. Press **K** to pause over the yard, pick a squad with the mouse or arrows, then confirm with **Enter**. **Esc** cancels for free.

**Try the [two-roof opening](docs/station-review.md#try-the-revised-soldier-curve).** On a fresh Soldier game, staff both roofs and use **X** to choose rapid fire for 100 RM each. Book freight with **L**. The remaining 200 RM buys AP on both roofs. Use **X** to equip each crew. Listen for a deeper shot when the crew targets a visible command car or tank. It switches back to regular attacks against infantry and trucks automatically. You can still buy the final upgrade at dusk.

**Try the new roles.** Look for headlights before the first truck enters at 02:40. The command car joins at 04:34. Use **X** at the water tower or a ground post to choose AA before the first hostile pass at 05:50. From dusk each role can buy a final upgrade. **L** dispatches a mobile reserve after wave three. A tank joins the infantry at 06:45. Watch for the capture ring at the station.

**Play for departure.** Follow the left guide to occupy the warehouse, choose a specialization and book the local delivery before 03:30. Reinforce the approaches as the waves grow. Answer the radio at 03:35. From 07:30, press **C** to choose who gets the last carriage. The game saves locally after the first nine waves and at story decisions. Version 12 continues versions 5–11 with their original balance. Start fresh for [Soldier’s late waves](docs/balance.md#late-pressure-on-soldier). Training remains separate. Winning unlocks optional training and a returning veteran in **B** during setup.

**Read the last wave.** On a fresh attempt, **Z** explains the trade-off at D and the water tower. The last two raids mark productive crews. Repair damage, watch the tower relief timer and listen for the platform call at 10:21. When the yard is clear, the camera moves to the train. Pan or turn to take it back. After the letter, expand the service record. Each loss of station points names the wave and approach and shows the route on a small map.

## Run the demo locally

Use Node.js 24 with npm and a desktop browser with WebGL 2 enabled. Open a terminal in the folder containing [package.json](package.json). Run `npm ci` on first use and whenever the [dependency lockfile](package-lock.json) changes.

```sh
npm ci
npm run dev
```

Leave the terminal running and open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Press **Ctrl+C** in the terminal to stop the server. Next time, `npm run dev` starts it again. If the yard fails to load, check that graphics acceleration is enabled in your browser and retry.

Local development automatically saves [playtest records](docs/playtesting.md) in the Git-ignored `playtest-sessions/` folder for later review by an agent. The files stay on this machine until removed. GitHub Pages and the production preview do not record games.

**First camera check.** [Open the local game](http://127.0.0.1:5173/) and deploy from the map table. Find the outlined workshop at the lower right. Press **E** to turn the yard, then **0** to clear the selection. Click the same workshop again. Repeat until you have seen all four angles. Zoom toward the platform and check whether you can still find the workshop. See the [review guide](docs/decisions.md#what-to-try) for what to look for.

| Action | Controls |
| --- | --- |
| Watch the arrival | Deploy to see the eight-second film. **Esc** skips to setup. For a replay open the chapter tab in the bunker’s field files (**4**). Skipping or finishing a replay returns to that tab. |
| Visit the command bunker | **F2** suspends the yard for a quick visit. **F2** again from the room returns to the same mode. **1** selects the map, **4** field files, **6** settings, **8** training and **9** the unit archive. **Esc** from the room returns to the title. |
| Browse units | Use **9** at the model stand or open a named threat in the tactical plan. Browse the strip with **←** and **→** or scroll over it. Click a file or press **Enter** to read it. **Esc** backs out one level. |
| Turn a model | Drag or use the arrow keys to rotate and tilt. Use the wheel or **+** and **−** to zoom. **Home** fits the full subject again. All controls also have buttons. |
| Inspect personnel | Select an individual in a five-person group or switch a crew between its compatible configurations. Return to the group to see the same member in context. |
| Play a unit film | The first inspection starts a nine-second introduction. **Esc** skips it. The next visit goes to the desk, where you can replay it. Reduced motion opens the desk with the transcript and a choice of stills. **Shift+M** toggles audio and **U** toggles subtitles. |
| Open the manual | Compare side, front and overhead views. On small screens use the values button to jump to the facts. Play the labelled example or step through its stills with reduced motion. **Esc** skips playback and leaves the file open. |
| Show or hide attack paths | Open the graphics and display group on the title, in the bunker or with **Comma** in the yard. Toggle the red paths there. The browser remembers this separately from the checkpoint. |
| Read the tactical plan | **B** or the objective strip shows the waves, timetable and journal. Expand threats or costs for details. Closing the plan returns to the yard or to Pause if opened there. |
| Open [Pause](docs/prototype/navigation-pause.jpg) | **Esc** or the menu button suspends the yard. Resume restores your previous mode. Return to bunker asks for confirmation during an active attempt and leaves it tactically paused in this tab. The last checkpoint stays unchanged. |
| Build and upgrade | **Z** and **X** or the first two order buttons. Use **Tab** and **Enter** to choose and confirm. The plan shows buildings 1–4, prepared grid sites A–D and coverage. **Esc** cancels a preview. |
| Book cargo or spend a command point | **L**, the third order button or the train clock. Delivery is due at 04:55 or 05:25. Priority doubles post activity for 12 seconds, or eight seconds from 05:30 on fresh Soldier games. |
| Start, pause and resume | **V** or the main button under the budget. Paused orders reserve resources until you resume. Undo cancels the last reservation. |
| Change speed | Press **J** or click the multiplier by the mission clock to cycle through 1×, 2×, 3× and 0.5×. |
| Answer the radio | **Tab** and **Enter** choose a reply. **G** skips the aircraft. The clock stays stopped until you reply. |
| Direct a burst | Click a squad or press **I** to let a crew choose. Repeat after five mission seconds. |
| Call the Stukas | **K** suggests a cluster. Red marks current positions and gold predicts impact in two seconds. Click either marker or use the arrow keys. Confirm with **Enter** for one command point. Watch [two bombs fall](docs/mixed-playtest.md#watch-the-drops) toward the same fixed marker. |
| React to an air warning | **O** spends one point on a blackout for exposed crews. AA automatically covers one flight per raid, or two with the final upgrade. |
| Move the reserve | **L**, select A–D and confirm. First call costs 200 RM, subsequent moves are free. |
| Assign the last carriage | **C** or the left guide during waves eight and nine. Review both outcomes and confirm. Without an order the waiting passengers board at 09:30. |
| Skip the departure | **Esc**, **V** or the report button. The report can be reopened after closing it. |
| Start the next wave early | **N** or the wave countdown. Review the warning before confirming. |
| Load or restart | Open Pause from the yard or choose Menu on the report. Load restores the time shown and discards later progress and queued orders. Restart asks for difficulty and confirmation before clearing the slot. During a radio choice, Menu allows restart but blocks loading and leaving. |
| Pan | Drag, use the arrow keys or **W A S D**, or click the minimap |
| Turn 90° | **Q** or **E** |
| Show or hide the minimap, compass and camera buttons | **M** works in setup, play and tactical pause. The full and compact layouts remember separate choices until reload. |
| Zoom | Mouse wheel or **+** and **−**. Click the percentage to return to 100%. |
| Select a building | Click it or press **1** for the workshop, **2** for the warehouse, **3** for the freight shed or **4** for the water tower. **0** clears the selection. |
| Center the selection | **Space** with the yard focused, or click the building name |
| Reset the camera | **R** or **Home** |
| Open settings | **Comma** or Settings in Pause. The clock stops while the menu is open. Click a heading or use **Tab** and **Enter** to expand one group at a time. Find combat cries under sound and the wave zoom under camera. |
| Switch between afternoon and dusk | **T** |
| Pause or resume weather and ambient flights | **F** |
| Replay the flyover from the current view | **G** |
| Toggle speech and effects, initially muted | **Shift+M** |
| Toggle German subtitles | **U** |
| [Compact view](docs/prototype/yard-compact.jpg) | **Tab** during play clears the panels. The map starts hidden in compact view. Click units and posts as usual. The gate, warnings and two quick orders stay available. **Tab** brings the panels back. **Esc** opens Pause. |
| Photo mode | **P** hides the interface and suspends the mission. Pan, turn and zoom as usual. Press **P** or **Esc** to return. |
| Help | **H** or **?** opens seven collapsed shortcut topics. Click a heading or use **Tab** to select it and **Enter** or **Space** to expand it. **Esc** closes help. |

**Can a crew be lost?** All crews can be interrupted. Recruit crews recover automatically. Five interruptions in one wave leave lasting damage on Soldier and Veteran. On Veteran the threshold drops to four from wave six. An amber **!** opens a 50 RM repair. On Veteran, reaching the threshold again in a later wave can leave an unrepaired post vacant. Select **×** to spend 100 RM on a replacement. The site keeps its upgrades. New crews start without experience. See the [crew guide](docs/balance.md#crew-rules).

The tactical plan shows all deadlines in mission time. Opening a dialog, entering photo mode or hiding the tab suspends that clock. With sound enabled, wind, occasional steam and distant echoes continue under yard dialogs. **Shift+M** mutes the yard while you read. The [site plan](src/ui/orders.ts) previews the balance after each purchase. Focus the chevrons beside the budget for the full command point label. Local development and GitHub Pages use separate [checkpoint slots](docs/architecture.md#checkpoint-replay).

With reduced motion enabled deployment skips the arrival. The yard opens at dusk with the aircraft paused overhead. Press **F** to resume or **G** for a fresh pass. Sound and subtitles work independently. Photo mode keeps the keyboard shortcuts for lighting, sound and motion. The demo starts on High each time. Try Low for a 720p rendering budget with full-resolution controls.

## Build and test

To run all checks, install Playwright's headless Chromium once after `npm ci` and again when Playwright changes. This browser download is only needed for automated tests. The command below uses a POSIX shell and preserves other cached Playwright browsers.

```sh
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium --only-shell
npm run check
```

For individual steps, run these from the same folder.

| Command | What it does |
| --- | --- |
| `npm test` | Test mission rules, 30 and 60 fps replay, saves, camera, selection, flyover, graphics and frame statistics. |
| `npm run build` | Check strict TypeScript and create the static site in `dist/`. |
| `npm run preview` | Serve the built site at [http://127.0.0.1:4173/](http://127.0.0.1:4173/). Stop it with **Ctrl+C**. |
| `npm run test:browser` | Exercise the opening, dossier, [projector lessons](docs/tutorial-review.md), archive, recovery and yard controls. Play the full Soldier mission with and without visits to the collection. Build first and leave port 4173 free for the test server. |
| `npm run check` | Run the unit tests, build and browser tests in order. |
| `FELDGRAU_TEST_CHROMIUM=/usr/bin/chromium npm run check` | On a Linux laptop with working OpenGL, use the system Chromium for quicker local checks. The default configuration uses Playwright Chromium with software WebGL. Use the separate visible hardware routes for performance. |
| `npm run benchmark -- low` | After a build, replay the camera route on Low at 1280 × 720 on a real GPU. Use `medium`, `high` and `ultra` for 1080p, 1440p and 2160p. See the [setup and results](docs/flyover-review.md#repeat-the-test). |
| `npm run benchmark -- low wave` | Measure the version 7 mixed finale with sound at 1× and 3× with cold and warm caches. Use `medium wave` for the desktop. See the [procedure](docs/pilot-review.md#repeat-the-measurement). |
| `FELDGRAU_PLAYTEST=1 npx vitest run tests/unit/stationBalance.test.ts --silent=false` | Compare 12 station strategies over 72 identical schedules each (Bash). |
| `npm run benchmark -- low current-wave` | Measure the version 9 station finale on the same camera route. Preserve the earlier fixture for comparisons between releases. |
| `npm run benchmark -- low archive` | Measure the two largest subjects, switches, plates, film, idle draws and 20 return visits on hardware WebGL 2. See the [laptop measurements](docs/performance/unit-archive.md). |

The [automated workflow](.github/workflows/checks.yml) runs the unit tests and builds once. Six parallel jobs split the browser checks against that same build. Each has up to 25 minutes. After all six pass on a push to `main`, the workflow publishes the tested build to [GitHub Pages](docs/architecture.md#build-and-delivery). Pull requests run the checks without publishing.

## From the concept to the playable mission

The [title artwork](docs/concepts/01-title.png) and interface below are AI-generated concept studies. Compare the [first interactive yard](docs/prototype/yard.png) with the [winter scene](docs/prototype/winter-dusk.jpg) and the [Phase 1 flyover](docs/prototype/flight.jpg). See the [mission's historical sources](docs/the-last-train.md#historical-setting) for background.

[![The Last Train · German gameplay interface over the rail yard](docs/concepts/06-gameplay.png)](docs/concepts/06-gameplay.png)

**Chapter VI · Stalingrad · The Last Train** is the first playable story mission. The planned campaign opens in 1939. The camera stays above the freight yard.

The two Stukas from the title return in wave four. A crew radios from overhead. The electricians can still catch the local train if the driver waits. In the [Thirty seconds](docs/the-last-train.md#thirty-seconds) event, the player weighs a late delivery against a second working shed at dusk.

[Freight yard](docs/concepts/03-stalingrad.png) · [Gameplay HUD](docs/concepts/06-gameplay.png) · [Radio choice](docs/concepts/06b-radio.png) · [French river valley](docs/concepts/12-river-valley.png) · [Full gallery](docs/concepts/README.md)

## Reading guide

| Topic | Document |
| --- | --- |
| Agreed direction, proposals and open questions | [Decision log](docs/decisions.md) |
| Play loop, economy, progression and defeat | [Game design](docs/game-design.md) |
| Historical and alternate timelines across twelve chapters | [Campaign](docs/campaign.md) |
| Current objective, ten waves, timetable and choices | [Mixed waves](docs/mixed-playtest.md) · [Pilot playtest](docs/pilot-review.md) · [Voice production](docs/voices.md) |
| Story mission and playtest criteria | [The Last Train](docs/the-last-train.md) |
| Visual direction, sound, camera and interface | [Art direction](docs/art-direction.md) |
| Tailoring, materials, insignia and sources | [Costume guide](docs/costume-guide.md) |
| How the demo starts, draws the yard, handles clicks and reaches GitHub Pages | [Architecture and diagrams](docs/architecture.md) |
| Camera route, screenshots and measurements on real hardware | [Performance baseline](docs/performance-baseline.md) |
| Detailed models, asset sources, 720p captures and hardware follow-up | [Winter yard review](docs/winter-yard.md) |
| Flyover, selection checks and frame times for all four graphics presets | [Phase 1 review](docs/flyover-review.md) |
| Proposed mission systems, graphics targets, saves and performance tests | [Technical design](docs/technical-design.md) |
| Phase checklists, completion criteria and progress log | [Development plan](docs/roadmap.md) |
| Working in this repository | [Agent guide](AGENTS.md) |

The letter writers and the specific station are fictional. Dossiers put historical figures in context. Original designs stand in for Nazi symbols. Each design document links to its historical sources where relevant.
