# FELDGRAU development plan and progress

[Overview](../README.md) · [Architecture](architecture.md) · [Decisions](decisions.md) · [Progress log](#progress-log) · [How to update this plan](#how-to-update-this-plan)

## Current position

**18 December 2026 · Station playtests, bunker tutorial and navigation review**

**Navigation review** — The owner approved the [design](superpowers/specs/2026-12-18-bunker-navigation-design.md) and [implementation plan](superpowers/plans/2026-12-18-bunker-navigation.md). Observe a first-time player starting at the train title. Check whether they can deploy, pause and return to the bunker without prompting, then ask how they would queue a purchase.

**Bunker tutorial** — Enter the bunker and press **8** for four quick-start lessons or any of ten independent exercises. The [implementation record](superpowers/plans/2026-12-18-bunker-tutorial.md) covers the films, practice and tests. The next [tutorial review](tutorial-review.md#first-time-player-check) needs a new player for timing and the placement sketch, and a German listener for clarity and sound balance. This follow-up stays within 4.1.

From the title, enter the [command bunker](art-direction.md#command-bunker) and press **1** to choose difficulty and deploy. Use **4** for field files, **6** for settings and **9** for the archive. Continue returns directly to an unfinished station. **Esc** opens Pause, **B** opens the tactical plan and **V** starts or toggles tactical pause. Use **F2** for a quick visit and press it again in the room to return. Restart is available only in Pause. See the [control guide](../README.md#run-the-demo-locally).

[Play the yard](https://vip32.github.io/feldgrau/) or [run locally](../README.md#run-the-demo-locally). The [mixed-wave guide](mixed-playtest.md) covers vehicles, hostile flights, upgrades and the mobile reserve. **B** opens the wave list, **X** selects a role, **L** moves the reserve and **O** orders a blackout. Winning unlocks optional training for a replay. Version 12 resumes versions 5–11 with their original balance. Start fresh for [late pressure on Soldier](balance.md#late-pressure-on-soldier), projected Stuka aim and the platform shot. Rapid fire remains 100 RM. Training remains separate.

**Next review** — [Play locally](playtesting.md) on Soldier, seed 1942, training off. Compare [four eastern positions with a fifth at B](balance.md#how-soon-can-the-player-stop-giving-orders), then try the tower with D. Check whether damage, the eight-second priority window and the gold Stuka markers are readable at normal speed. Listen for the dive, whistle and 10:21 announcement and check the transition to departure. Secondary objectives and medals are deferred. **Hold 4.2 onward and all work on new missions until the owner is satisfied with this station.** Keep [campaign tuning](campaign.md#lessons-from-the-train-yard) open.

**Unit archive** — The [ten unit types](superpowers/specs/2026-12-13-unit-archive-design.md#station-collection-and-discovery) include one German crew with roof, outpost and tower examples. The [ten implementation tasks](superpowers/plans/2026-12-13-unit-archive.md) were approved on 13 December 2026. Enter the station, then press **F2** and **9** to [inspect the first miniature](station-review.md#explore-the-collection). For a specific threat, press **B** in the yard, expand the threats and select its name. Review the [twelve spoken introductions](voices.md#unit-introductions) when convenient. [Enhanced gameplay and 4K testing](superpowers/plans/2026-12-13-enhanced-gameplay.md) remain a separate proposal. No phase counts change.

**Performance follow-up** — Both station finales and the [archive benchmark](performance/unit-archive.md) exceeded the 720p Low target on the Iris Xe laptop. Keep the first-frame pause on the cold 1× run under review. Retest the workload on reference desktops when available. The [original pilot](pilot-review.md#hardware-results) exposed stalls on HD 630. The [earlier 4K issue](flyover-review.md) is still open.

**Development tooling** — Repository-local [Superpowers skills](../.agents/README.md) are installed and verified. The next game review remains the station playtest above.

| Phase | Status | Tasks done | What we can review at the end |
| --- | --- | ---: | --- |
| [0 · Preproduction](#phase-0) | Complete | 7 / 7 | Design record, concept art and a decision on the prototype |
| [1 · Visual prototype](#phase-1) | Complete | 8 / 8 | An interactive freight yard with measured laptop performance |
| [2 · Playable prototype](#phase-2) | Complete | 6 / 6 | A short tower defense game that can be won, lost, saved and replayed |
| [3 · The Last Train](#phase-3) | Complete | 7 / 7 | One complete mission with German audio and consequences |
| [Station refinement](#station-refinement) | Implemented | 10 / 10 | Difficulty, repair, the final minute and a repeatable comparison |
| [4 · Campaign](#phase-4) | Paused for station review | 1 / 4 | A decision that carries between missions and survives a reload |
| [5 · Content production](#phase-5) | Planned | 0 / 5 | Tested chapters, difficulty settings and additional modes |
| [6 · Release](#phase-6) | Planned | 0 / 6 | A reproducible browser release with offline play and save recovery |

The counts reflect checked tasks. Tasks vary in size, so use the review criteria to judge readiness. The sequence below is the proposed order of work. Record changes to it here and keep design decisions in the [decision log](decisions.md).

## Phase 0

### Preproduction and design review

- [x] **0.1** Establish the public repository, [project overview](../README.md) and [working instructions](../AGENTS.md). Use English for development and German for player-facing content.
- [x] **0.2** Document the [play loop, economy and five recurring mechanics](game-design.md), plus the [twelve-chapter outline and timelines](campaign.md).
- [x] **0.3** Produce the [visual studies](concepts/README.md), [art and sound direction](art-direction.md) and [costume guide](costume-guide.md). Record the fictional insignia policy and the limits of the references.
- [x] **0.4** Draft [The Last Train](the-last-train.md), including the proposed Stuka radio choice, final carriage outcomes and playtest cases.
- [x] **0.5** Write the [technical proposal](technical-design.md) covering engine responsibilities, graphics presets, saves and test strategy.
- [x] **0.6** Create the [project icon](../favicon.png) and [browser favicon](../favicon.ico) and document their [source artwork](concepts/13-favicon.png).
- [x] **0.7** Obtain and record the owner's approval of the visual prototype scope and stack in [decision 17](decisions.md#phase-1-prototype-review).

**Pass when** the owner has approved the scope and engine for Phase 1. Start game implementation only after that approval.

## Phase 1

### Can the rail yard work in a browser?

- [x] **1.1** Set up the approved stack, lock dependencies and separate scene, interface, content and simulation code. Document clean install, launch, build and test commands. Run the build and basic checks in continuous integration.
- [x] **1.2** Model the diagonal tracks, platform, train, water tower, brick factory shells and two sheds with simple geometry. Match the elevated view in [scene 03](concepts/03-stalingrad.png). Keep ruins static.
- [x] **1.3** Add pan, bounded zoom, 90° turns and mouse and keyboard selection. Check that the selected shed stays visible behind roofs. Keep the camera elevated during transitions and photo mode.
- [x] **1.4** Choose a laptop with integrated graphics for Low and a second device for Medium. Capture a repeatable camera movement in the simple yard. Record [screenshots, hardware, browsers and baseline frame times](performance-baseline.md).
- [x] **1.5** Replace the simple shapes with original or cleared models and materials. Record asset sources and rights. Add warm lamps, moving steam, snow, a dusk transition and winter figures. Check coat silhouettes at 720p.
- [x] **1.6** Animate the two Stukas and add spatial engine audio. Verify that a player can select the shed during the flyover.
- [x] **1.7** Build a German interface preview using sample values from [HUD 06](concepts/06-gameplay.png). Check the minimap, timetable, command point icon, selection outline and two subtitle lines together. Test long labels and muted audio.
- [x] **1.8** Implement Low, Medium, High and Ultra. Repeat the camera movement from 1.4 with the flyover at dusk. Compare screenshots and timings with the baseline, including the slowest view. Recheck selection on Low.

**Pass when** the train, routes, aircraft and selection are readable at all four rotations and both zoom limits. Compare the results with the [performance targets](technical-design.md#performance-targets), especially Low at 720p and 30 fps and Medium at 1080p and 60 fps. Record any shortfall and the follow-up before expanding the scene.

## Phase 2

### Can a player finish a short defense?

**[First playtest](three-wave-playtest.md)** — One yard, three waves, one scheduled delivery and a clear station objective. The full story follows in Phase 3.

- [x] **2.1** Define the station's failure threshold, wave schedule, resource costs and win condition in mission data. Display the objective and explain why a run ends.
- [x] **2.2** Run the simulation on fixed time steps. Add predefined paths, enemy waves, automatic tower actions, station condition and a repeatable scenario with a saved random seed.
- [x] **2.3** Let the player occupy a shed or build on the optional grid, preview costs, cancel and choose between two upgrade branches. Reject invalid placement without charging money.
- [x] **2.4** Connect the HUD to live balances, wave progress and the train clock. Implement command point spending, limited bookings and a delivery that can arrive or be missed. Reject late and duplicate requests.
- [x] **2.5** Support tactical pause, queued orders, early starts and 0.5×, 1×, 2× and 3× speeds. Warn when an early start could cost an objective.
- [x] **2.6** Save a checkpoint between waves. Add retry and restart. Test a win, a deliberate loss and a reload before delivery using simulation tests and a browser playthrough.

**Pass when** a new player can find the objective, budget, free sites and delivery time within one minute. Repeat the same commands at the same simulation times at 30 and 60 fps. Outcomes and balances must agree, with no duplicate deliveries or rewards after loading.

## Phase 3

### Can the player complete The Last Train and see the consequences?

Use the [pilot script and playtest criteria](the-last-train.md) as the working specification. The [pilot review](pilot-review.md) covers ten waves on Soldier difficulty.

- [x] **3.1** Add the skippable [train opening](concepts/01-title.png) with the two Stukas, a German briefing, the chapter dossier and a direct route into the mission. Allow a saved game to skip the film. Decision 42 now keeps the title visible.
- [x] **3.2** Teach placement, specialization and booking in waves 1–3. Make the incoming local delivery and the final departure distinct on the timetable.
- [x] **3.3** Connect the wave 4 flyover to [Thirty seconds](the-last-train.md#thirty-seconds). Test both replies, zero available points, a skipped flyover and loading before and after the decision. Verify the [radio panel](concepts/06b-radio.png) pauses at 01:20 even at 3×.
- [x] **3.4** In waves 5–7, show the workshop outcome at dusk and introduce the archive request. Confirm the original shed alone can still support a winning run.
- [x] **3.5** In waves 8–10, present the passenger and archive choices, announce the default and show the result on the platform. End with a report, a letter and separate historical context.
- [x] **3.6** Complete German voices, optional German subtitles, sound controls and keyboard navigation. Replay muted with effects reduced. Every deadline and consequence must still be understandable.
- [x] **3.7** Play both radio replies with both carriage outcomes. Test the default, defeat, retry and checkpoint recovery separately. Record full-wave performance on both reference devices using the [benchmark procedure](technical-design.md#performance-targets).

**Pass when** the four choice combinations produce the expected delivery, workshop, platform and letter states. A player can explain what changed and why. Report the measured duration and any confusing choices before building campaign progression.

## Rail yard combat review

The owner prioritized the train map before Phase 4. These checks extend the completed pilot and keep the original task numbers intact.

**Direction accepted on 12 December 2026.** [Vehicles and the night raid](rail-yard-proposal.md) is now implemented in the [current train mission](mixed-playtest.md). The owner asked for gradual introductions within mixed waves and campaign tuning after the yard review.

- [x] Add six routes, mixed packs, armed squads, return fire and non-graphic fall animations.
- [x] Make A–D independent crewed defenses. Provide automatic fire, two specializations, directed bursts and player-called Stuka support.
- [x] Add opt-in combat sounds, visible impacts and warnings. Replay decisions, undo, victory, defeat and retry on the new schedule.
- [x] Show [falling bombs](mixed-playtest.md#watch-the-drops) on both sides. Check simultaneous passes, late interception, reduced motion and weather pause.
- [x] Match the [falling whistle](voices.md#playback-and-checks) to both sides. Check pause, mute, overlapping drops and interception.
- [x] Give the [attacking Stukas](architecture.md#mixed-waves-and-hostile-flights) a shared siren. Check the pull-up, level pass, pause, mute and 3× timing.
- [x] Measure the infantry wave on the low-power laptop and record the result beside the [test route](combat-review.md#laptop-check).
- [x] Introduce the truck, escort, first hostile pass and tank separately while keeping infantry in every wave. Combine them in wave ten.
- [x] Add tower and ground AA, blackout, three final upgrades, the mobile reserve, crew experience and an optional training reward for replay.
- [x] Review damage, warning symbols, searchlights, sound and the German controls in the yard. Keep scenery fixed.
- [x] Play the original story paths and verify the [new outcomes](mixed-playtest.md#reproducible-playtests), undo, storage and six route rotations.
- [x] Measure the final mixed build at 720p Low with sound, a support order and four camera angles.
- [x] Record the owner's last-minute feedback about HUD clutter, unclear crew damage, quiet departures and wave endings.
- [x] Add live HUD hiding, one settings menu, crew recovery timers, occasional cries and a skippable departure with sound and a flyover.
- [x] Test the wave camera with a blocking roof, reduced motion and a reload. Check the radio, both endings and recovery while using the new controls.
- [x] Keep unit orders available in compact mode. Show the common gate, incoming roads, point losses and tank capture deadline.
- [x] Slow the final defeat, replace the bell with infantry or vehicle audio and keep fallen squads visible for about seven mission seconds.
- [x] Give the map, compass and camera controls a single shortcut in each layout and move sound to **Shift+M**.
- [x] Add an independent, persistent switch for the red approaches and keep the station marker visible.
- [ ] Review gate clarity, compact controls, camera comfort and listening balance with the owner before starting 4.2. Retain the open economy checks in the [playtest notes](mixed-playtest.md#what-to-tune-before-expanding-the-campaign).

## Station refinement

**Scope approved 12 December 2026.** Refine the existing mission through B.10 before returning to the campaign. Read the [station review](station-review.md) and [balance checks](balance.md). Keep the 10:30 departure, the elevated camera and a common simulation across graphics settings.

- [x] **B.1** Shorten the first two gaps. Group the ten waves into four acts and compare six seeds across all four ground sites.
  - [x] Stagger the quieter infantry packs. Compare the same [Soldier orders and station scores](balance.md#spacing-within-waves) before and after.
- [x] **B.2** Give persistent damage, repairs, lost crews and replacements distinct rules and flags. Test costs, experience, undo, later damage and checkpoint replay.
- [x] **B.3** Change the roof, lights, smoke and remaining workers at 75, 50, 25 and zero station points without changing paths.
- [x] **B.4** Vary squad spacing, stride and injury reactions. Keep tracks, wrecks and visiting repair workers in view.
  - [x] Render five figures per squad and [five seconds of approach](../tests/unit/approach.test.ts) with drifting snow, lights and sound. Verify continuity at entry.
- [x] **B.5** Build two cosmetic snow squalls into the day, dusk and night progression. Check Low and reduced motion.
- [x] **B.6** Show boarding, pressure releases, door closure and the signal. Give each carriage decision its own departure view and hold on the stopped train after defeat. Test skip.
- [x] **B.7** Add spatial ambience, role-specific speech processing and original music. Keep captions, master sound, music and reactions independently controllable.
  - [x] Restore [short infantry cries](architecture.md#wave-and-departure-cues) on fresh falls. Check normal and triple speed, independent muting and the final cry.
  - [x] Alternate [steam whistle calls](station-review.md#listen-while-giving-orders) while the engine waits. Check the spacing, speech priority and final signals.
  - [x] Keep [station ambience](voices.md#music-and-station-ambience) under yard dialogs. Check the stopped clock, speech, mute and reduced motion.
- [x] **B.8** Add contextual actions, a seven-second route warning, quieter condition markers, cost feedback and scalable edge controls. Check the short landscape layout and map switch.
  - [x] Group [help](architecture.md#who-owns-the-state) into collapsible topics and check pointer and keyboard access on short screens.
  - [x] Open the plan with Escape and [return to the bunker](architecture.md#command-room-and-route-settings). Check setup, cancel, tactical pause, queued orders and the checkpoint.
  - [x] Use a [helmet and count](mixed-playtest.md#what-changes-during-the-ten-waves) for infantry in the timetable and forecast. Keep troop names available on hover and to screen readers.
  - [x] Group [settings](prototype/yard-settings.jpg) on the title, in the bunker and in the yard. Keep all four yard actions accessible with any group open.
  - [x] Apply [building cover](architecture.md#rail-yard-combat) to both sides and show it on the build, upgrade and reserve plans. Verify the workshop corner, old checkpoints and final-wave balance.
- [x] **B.9** Add three difficulty levels, repeatable seeds, optional bonus freight and records per difficulty and training state. Keep the chronology and station score separate from the letter.
  - [x] Offer [three budgets before deployment](../src/ui/deployment.ts), remember confirmed changes and keep Continue separate.
  - [x] Add [per-position AP](../tests/unit/armor.test.ts), automatic switching, audio and a lower interruption threshold on Veteran from wave six. Compare strategies with [72 schedules](balance.md#two-roofs-with-b-and-c).
  - [x] Reduce rapid fire to 100 RM. Compare Soldier before and after the armor and price changes and preserve earlier prices on [continued attempts](../tests/browser/apOrders.spec.ts).
  - [x] Record [local development playtests](playtesting.md) automatically. Verify separate retries, incomplete games, wins and defeats. Keep recordings out of Git and production.
  - [x] Test [late Soldier pressure](balance.md#late-pressure-on-soldier) together, repeat six fresh openings, then tune the priority order, tower relief, Stuka aim and the transition to departure.
- [x] **B.10** Run the full automated suite, replay both choices, check the screens and measure the final wave and camera on the laptop. Record evidence in the [review](station-review.md#laptop-check).

**Owner review still open.** Check whether repairs, the air-cover trade-off, spoken lines and closing shots feel right. Keep all later missions on hold.

### Station collection

- [x] The owner approved the [unit archive design](superpowers/specs/2026-12-13-unit-archive-design.md) on 13 December 2026. The [architecture guide](architecture.md#unit-archive) shows how discovery and inspection work.
- [x] Review the [implementation plan](superpowers/plans/2026-12-13-unit-archive.md) with the owner. Track detailed progress in that plan.
- [x] Tasks 1–4. Meet a unit and find its file at the stand or in the tactical plan’s threat list without disturbing a saved or paused mission.
- [x] Tasks 5–6. Inspect all twelve miniatures, including individual personnel, squads and compatible crew configurations.
- [x] Tasks 7–8. Verify the manual, silent examples, three-beat films and playback of all twelve local recordings.
- [x] Task 9. Compare two full Soldier missions and check repeated visits and compact screens.
- [x] Task 10. Measure the collection and both station rule sets on laptop hardware.
- [x] Group the three German placements into [one crew file](prototype/station-crew.jpg) with one discovery and shared reading and viewing history.
- [ ] Listen to German pronunciation and the music mix. The owner deferred this [listening pass](station-review.md#explore-the-collection) on 13 December.

Use the [unit archive guide](unit-archive.md) for a future roster review. Additional troops remain a possibility. Review [optional Enhanced gameplay](superpowers/plans/2026-12-13-enhanced-gameplay.md) independently.

## Phase 4

### Do decisions carry into another mission?

- [x] **4.1** Build the [command bunker](art-direction.md#command-bunker) with keyboard access to each object. Keep the chapter map in the field files and requisitions in the station.
  - [x] Review the [general tutorial design](superpowers/specs/2026-12-18-bunker-tutorial-design.md) as a follow-up to 4.1. Approved on 18 December 2026.
  - [x] Review the [ten-task tutorial plan](superpowers/plans/2026-12-18-bunker-tutorial.md). Approved on 18 December 2026.
  - [x] Build four linked and six optional [projector lessons](architecture.md#projector-lessons) with German narration, independent practice and lesson replay.
  - [x] Review the [navigation design](superpowers/specs/2026-12-18-bunker-navigation-design.md) for the title, bunker, station and pause menu. Approved on 18 December 2026.
  - [x] Review the [ten-task navigation plan](superpowers/plans/2026-12-18-bunker-navigation.md). Approved on 18 December 2026.
  - [x] Implement the four-object bunker and dedicated pause menu. Verify automated [navigation checks](superpowers/specs/2026-12-18-bunker-navigation-design.md#acceptance-checks).
  - [ ] Observe a new player entering the station, using Pause and returning to the room. Record any confusion about queued orders.
  - [ ] Check the quick start with a first-time player, use the [new sketch](concepts/tutorial-transfer.svg) and [review the voice mix](tutorial-review.md#german-listening-check).
- [ ] **4.2** Add a second short scenario to test a consequence from the pilot. Carry forward one letter, a veteran group and a research unlock. Reset the mission budget.
- [ ] **4.3** Implement Course of the War. Keep the historical chapter order intact. Mark the first alternate divergence and explain the changed follow-up on the map.
- [ ] **4.4** Add multiple campaign saves, standalone replay, recovery after defeat and optional Ironman. Separate permanent unlocks from each campaign's state.

**Pass when** a saved decision changes the follow-up after restarting the browser. Play a standalone mission and load another timeline. Neither action may overwrite the original save.

## Phase 5

### Can the campaign grow without breaking earlier missions?

- [ ] **5.1** Agree on the first release's chapter list and mission count. The [campaign outline](campaign.md#chapter-outline) proposes 12 chapters and 36–48 missions over the long term. Add a checklist here for each selected chapter before producing it.
- [ ] **5.2** Define reusable mission data for routes, objectives, weather, orders, dialogue and outcome links. Validate references and flag missing German content before loading. Evaluate whether an editor would help.
- [ ] **5.3** Test reuse in a contrasting setting. The proposed [French river valley](concepts/12-river-valley.png) replaces the rail deadline with a ferry decision. Track how much new code and art it needs.
- [ ] **5.4** Produce the remaining selected missions in small batches. Include varied locations, changing objectives, mobile groups and recurring characters. Review dates, commanders, fictional events, civilian consequences, clothing and asset rights for each mission.
- [ ] **5.5** Balance Recruit, Soldier, Veteran and Iron. Test standalone chapters, endless scoring and alternate outcomes independently. Check that later content still fits the laptop budget.

**Pass when** each selected mission has a verified start, completion, failure and recovery path, plus a recorded history, language and performance review. Replay the pilot after each batch to catch regressions.

## Phase 6

### Can someone install, play, update and recover their game?

- [ ] **6.1** Confirm licenses for code and creative assets, credits and distribution rights. Remove temporary assets and document the supported desktop browsers and known limitations.
- [ ] **6.2** Produce a versioned static build and a Docker option for self-hosting. Document installation, upgrades and rollback. Test both from clean environments.
- [ ] **6.3** Verify offline access for cached chapters. Show which chapters still need a download. Interrupt an update and confirm the last working version remains usable.
- [ ] **6.4** Test save export, import, migration and restoration. A corrupt file must leave the last readable save intact. Repeat after a browser restart and an interrupted Ironman session.
- [ ] **6.5** Run the release candidate on the reference devices. Record build revision, checks, performance, known issues and recovery steps. Prepare release notes and record the release decision.
- [ ] **6.6** Publish the approved version. Verify a fresh download, launch, first mission, save and reload from the distributed build.

**Pass when** another person can follow the published instructions to start the game, recover a save and roll back an update. Link the verified release and list remaining issues in the log.

## Progress log

| Date | Tasks | Completed work and evidence |
| --- | --- | --- |
| 2026-12-11 | 0.1–0.3 | Created the [initial concept collection](https://github.com/vip32/feldgrau/commit/97dc3b543aa1c90ce2d36add2e4736d7b6dc6c48) and [design documents](https://github.com/vip32/feldgrau/commit/28e611c13359fb50c974983483b34a84dfbeca8c). |
| 2026-12-11 | 0.1, 0.3 | Established the [language policy](https://github.com/vip32/feldgrau/commit/f8760a67cf4ddc7e248cfc64271b3b252e508dae) and [clarified costume references](https://github.com/vip32/feldgrau/commit/525e1f77f8d61f1e6f23dc9b6a1d971c7fc38ced). |
| 2026-12-11 | 0.3–0.5 | Updated the [landscapes and HUD](https://github.com/vip32/feldgrau/commit/433f66f248c12df5b308c55cca37afe43180c3ca) and documented the proposed radio choice and its timing. |
| 2026-12-11 | 0.6 | Added the [favicon and browser sizes](https://github.com/vip32/feldgrau/commit/9879f4e0cc9e10d6162cfe297c34ae3f212ebfa3). |
| 2026-12-11 | Phase 0 | Expanded the [development plan](https://github.com/vip32/feldgrau/commit/71856465c7e9f3d8e1443be92eee97bb5834c8a4) and checked the completed items against the repository. |
| 2026-12-11 | 0.7 | The owner approved [one interactive yard and the Phase 1 tools](decisions.md#phase-1-prototype-review). Phase 0 is complete. The first implementation task is 1.1. |
| 2026-12-12 | 1.1 | Verified [installation and launch](../README.md#run-the-demo-locally) from a clean export with Node.js 24. Strict TypeScript, Vite, eight [unit tests](../tests/unit/view.test.ts) and five [browser tests](../tests/browser/yard.spec.ts) passed locally and in [GitHub Actions](https://github.com/vip32/feldgrau/actions/runs/48895238390) for [the first demo](https://github.com/vip32/feldgrau/commit/bca4d0cac912a9889ad1eab4b7d33ff51f328f3c). |
| 2026-12-12 | 1.2–1.3 | Built the [yard](prototype/yard.png) and [camera controls](../src/ui/controls.ts). In Chromium 159 on Intel Iris Xe, cleared and picked the workshop after each animated turn at 80% and 185% zoom, at 1280 × 720 and 1920 × 1080. All 16 selections passed. Checked photo mode, minimap and help. No frame rates measured. |
| 2026-12-12 | Phase 1 | Configured the [workflow](../.github/workflows/checks.yml) to publish the tested demo to [GitHub Pages](technical-design.md#github-pages). Updated the [browser tests](../playwright.config.ts) to use the project path. |
| 2026-12-12 | Phase 1 | Applied the [TypeScript documentation rules](../AGENTS.md#typescript-documentation) to all 20 files, including tests and configuration. Verified documentation on 21 exported functions and five public [mesh methods](../src/presentation/geometry.ts). Comparing the parsed files confirmed that the executable code stayed unchanged. |
| 2026-12-12 | Phase 1 | Added the [architecture guide](architecture.md) and a separate [proposed radio decision](technical-design.md#mission-time-and-radio-decisions). Rendered the eight Mermaid diagrams locally. Verified both points in the [camera example](architecture.md#camera-coordinates) by clicking the workshop in Chromium at 1280 × 720. Task 1.4 remains next. |
| 2026-12-12 | 1.4 | Recorded [24 timed laps and eight screenshots](performance-baseline.md) on three machines. At 720p the Iris Xe laptop averaged 60 fps in Chromium 159. At 1080p Edge 158 averaged 55.12 fps on the RTX 3080 and 37.95 fps on the default Radeon. Chromium 159 averaged 23.59 fps on the HD 630 with 42 intervals above 50 ms. Test the actual presets in 1.8. |
| 2026-12-12 | 1.5 | Created the [winter yard and asset record](winter-yard.md). Checked the coats beside the brazier from four sides at 720p, verified 16 workshop picks with weather running and reviewed the visible browser baselines. Updated the [rendering and scheduling diagrams](architecture.md#building-the-yard). |
| 2026-12-12 | 1.5 | Verified [30 measured laps on three machines](winter-yard.md#hardware-checks), including 12 before adding effects. The winter scene averaged 60 fps at 720p on Iris Xe in headless Chromium 159, 55.18 fps at 1080p on the RTX 3080 in visible Edge 158 and 23.87 fps at 720p on the HD 630 in visible Chromium 159. All 13 unit tests, 7 browser tests and 9 Mermaid diagrams passed. |
| 2026-12-12 | 1.5 review | Revised the [two lighting settings](winter-yard.md) after the owner found them hard to distinguish. The sun gives way to blue skylight and the lamps come on. Shortened manual transitions to 1.2 seconds. Verified all 32 workshop clicks across both lighting settings, four bearings and both zoom limits at 720p and 1080p in Chromium on Iris Xe. |
| 2026-12-12 | 1.5 review | The first publishing run timed out during an animated screenshot. The [browser test](../tests/browser/yard.spec.ts) now compares two paused frames separated by playback. Fixed inconsistent handling of a live reduced-motion change. Verified three consecutive software-rendered test runs and 24 cycles of the setting during turns and fades on Iris Xe. |
| 2026-12-12 | 1.5 review | Added gusts to the [winter yard](winter-yard.md) and captured the same gust in both lighting settings. Checked the wind direction at all four bearings and repeated the 32 workshop picks on Iris Xe with the weather running. The [browser test](../tests/browser/yard.spec.ts) now checks snow movement away from the train. |
| 2026-12-12 | 1.6 | Added the [flyover and stereo engines](architecture.md#the-flyover-and-mission-preview). Verified two audio sources, silence after pause and mute, and eight workshop clicks during the crossing at both zoom limits and four angles on Low. |
| 2026-12-12 | 1.7 | Added the [German display](prototype/flight.jpg) with the sample train time, command point label, radio captions and three order previews. Adjusted camera framing to clear the controls at 185%. Verified both subtitle lines at 720p, the long freight shed label and operation with audio unavailable. |
| 2026-12-12 | 1.8 | Implemented four presets and updated the [camera route](../tools/benchmark/camera.mjs). All 18 unit tests and nine browser tests passed. Verified 32 workshop clicks across presets, bearings and zoom limits. Hardware comparisons remain open. |
| 2026-12-12 | 1.8 review | The first 720p benchmark showed that a wheel zoom over the selected workshop could hide the roof behind the budget. Applied the [camera framing rule](architecture.md#camera-coordinates) to that case. The [browser regression test](../tests/browser/yard.spec.ts) passed at the 124° close view. |
| 2026-12-12 | 1.8 review | Reproduced a one-level colour difference between paused snow captures in software Chromium. The [weather test](architecture.md#verification) now compares decoded pixels and requires visible motion in both regions after playback. Four consecutive runs passed, followed by all 18 unit tests and nine browser tests on the corrected build. |
| 2026-12-12 | 1.8 complete | Checked [24 timed laps and four captures](flyover-review.md) after the framing fix. Visible Chromium on the plugged-in Iris Xe averaged 60.03 fps on Low and Medium. Visible Edge on the RTX 3080 reached 55.15 fps on Medium against 55.18 on an empty page. Ultra in headless Chromium had 36 long intervals. Repeated all eight Low workshop picks during the pass. Phase 2 starts with mission data. |
| 2026-12-12 | 1.8 follow-up | Repeated [Low on battery](flyover-review.md#frame-times) with the verified Phase 1 build. The Iris Xe laptop ran on the balanced profile. Visible Chromium 159 at 720p averaged 60.03 fps over 804 intervals with a 16.8 ms worst interval. This closes the short unplugged check. |
| 2026-12-12 | 2.1 | Defined the [three-wave mission](three-wave-playtest.md), validated prices and deadlines, and added a [German briefing](prototype/briefing.jpg) that previews both results at departure. The [station rule](../src/simulation/mission.ts) resolves failure first. Verified 26 unit tests, 10 browser tests, eight window sizes and 11 Mermaid diagrams. The wheel test now waits for the compass before aiming at the roof. |
| 2026-12-12 | 2.2 | Added the [20 Hz simulation](../src/simulation/run.ts), two seeded lanes and [moving pairs](../src/presentation/defenses.ts). [Identical orders at 30 and 60 fps](../tests/unit/session.test.ts) produced matching terminal states, balances and both checkpoints. |
| 2026-12-12 | 2.3 | Added the [site plan](prototype/sites.jpg) with four buildings and four prepared grid sites. Checked cost preview, cancellation, occupied and invalid sites, insufficient funds, queued construction, both upgrade branches and visible silhouette changes. [Rule tests](../tests/unit/run.test.ts) verify rejection without spending. |
| 2026-12-12 | 2.4–2.5 | Connected the [HUD](prototype/setup.jpg), three wave schedules, command points, one carriage, four speeds, pause, undo and early start warnings. [Browser tests](../tests/browser/mission.spec.ts) confirmed the booking deadline, delivery, missed booking and projected costs. The setup buttons were reachable at nine tested window sizes. Short windows scroll the order sheets. |
| 2026-12-12 | 2.6 | Added [versioned checkpoint replay](architecture.md#checkpoint-replay), retry and restart. In Chromium, tested a victory, deliberate defeat, reload before delivery and retry after arrival. Headless Chromium on Iris Xe at Low 1280 × 720 also ran the full mission with weather at 3× in 70.3 seconds of wall time. The [report](prototype/departure.jpg) showed 60 station points and 650 RM. Reload restored 02:06, 550 RM and 3×. This checks timing and state, without measuring frame rates. |
| 2026-12-12 | Phase 2 | All 42 unit tests, 14 Chromium tests, strict TypeScript and the production build passed locally. Rendered all 12 Mermaid diagrams. A fresh agent located the objective, resources, sites and delivery in nine seconds across two screenshots. The review prompted clearer site labels and booking countdown. This is a proxy for the one-minute check. A human usability trial remains open. Next is [task 3.1](#phase-3). |
| 2026-12-12 | 3.1 | Added the [title](prototype/title.jpg), [eight-second arrival with two Stukas](prototype/arrival.jpg), optional synthesized sound and German [dossier](prototype/dossier.jpg). Verified direct entry, reduced motion, automatic checkpoint restore and confirmed reset of a corrupt slot. All 46 unit tests, 18 [Chromium tests](../tests/browser/opening.spec.ts), strict TypeScript and the production build passed locally. Rendered all 13 Mermaid diagrams. Checked the dossier at 1024 × 640 with 125% scaling and held an active mission clock while reading it. German voice recording remains in 3.6. |
| 2026-12-12 | 3.1 follow-up | The [first hosted check](https://github.com/vip32/feldgrau/actions/runs/48954026210) missed the second caption. Simulating a 9.1-second gap reproduced the failure locally. Capped each [film step](architecture.md#chapter-entry) at 500 ms and resynchronized the sound. The [browser regression test](../tests/browser/opening.spec.ts) now observes both captions and automatic completion across that gap. |
| 2026-12-12 | 3.2–3.3 | Added [guided setup](prototype/pilot-setup.jpg), two railway clocks and the [radio decision](prototype/pilot-radio.jpg). Chromium stopped at 03:35 with 01:20 remaining at 3×. Verified both costs, zero points, skip and pending and resolved reloads. [Version 2 replay](architecture.md#checkpoint-replay) replaces the short exercise. |
| 2026-12-12 | 3.4–3.5 | Verified both workshop states, the archive request and [four outcomes](pilot-review.md#results-and-recovery). The [single-shed test](../tests/unit/run.test.ts) wins without electricians. Checked the default, departure, defeat, [letter](prototype/pilot-letter.jpg) and retry. |
| 2026-12-12 | 3.6 | Added [thirteen German clips](voices.md), captions, mute and keyboard controls. A muted keyboard run reached the report. At 720p Low with motion reduced, verified both branches from four angles at 80% zoom. Moved the guide and roof markers clear of the controls. |
| 2026-12-12 | 3.7 | [Measured a continuous playthrough](pilot-review.md#timed-playthrough) at 3× and added the [cold and warm wave runner](../tools/benchmark/wave.mjs). The report appeared after 222.8 seconds. |
| 2026-12-12 | Phase 3 | Passed strict TypeScript, 59 unit and 26 Chromium tests and rendered 14 Mermaid diagrams. [Wave eight at dusk](pilot-review.md#hardware-results) in headless Chromium 159 averaged 59.75–60.00 fps on the Iris Xe laptop at 720p Low and 25.23–29.29 fps on the HD 630 desktop at 1080p Medium. A second desktop run on Low averaged 46.21–52.14 fps. Logged the missed Medium target, stalls and [remaining player questions](pilot-review.md#what-to-review-with-players). |
| 2026-12-12 | Train map | Added [six approaches and 262 squads](combat-review.md), ground crews, direct orders, air support, return fire, falls and combat sound. Strict TypeScript, 74 unit tests and 27 production Chromium tests passed. Rendered all 15 Mermaid diagrams. Older saves require a fresh run. |
| 2026-12-12 | Train map performance | Replayed the [updated eighth wave](combat-review.md#laptop-check) four times in Chromium 159.0.8154.58 on Iris Xe, mains power, 720p Low. All four runs met the 30 fps target at 60.00 fps. None of the 7,956 draw intervals exceeded 50 ms. The longest was 16.8 ms. |
| 2026-12-12 | Train map design | Drafted [vehicles and the night raid](rail-yard-proposal.md) in response to the request for more variety. Checked three example budgets against the existing mission. Gameplay and balance testing remain open. |
| 2026-12-12 | Train map variety | Implemented [mixed waves and night raids](mixed-playtest.md) with the original timetable, strengthened the final wave and reduced reserve output after six seed checks. Strict TypeScript, 92 unit tests and 28 production Chromium tests passed. A muted 3× run covered undo, mastery, the passenger default and training on restart. Verified play with and without air cover. Recorded the [campaign handoff](campaign.md#lessons-from-the-train-yard). |
| 2026-12-12 | Train map measurement | Replayed the [mixed finale](mixed-playtest.md#laptop-check) in Chromium 159 on Iris Xe at 1280 × 720 Low with sound, hostile flights, friendly support and eight views. All four cold and warm runs at 1× and 3× averaged 60.00 FPS. Zero of 8,936 draw intervals exceeded 50 ms. The laptop changed power source during the accelerated tests. |
| 2026-12-12 | Train map feedback | Confirmed [live HUD hiding and crew recovery](mixed-playtest.md#watch-a-wave), a single settings menu, wave focus and the closing pass. Strict TypeScript, 96 unit tests and 31 Chromium tests passed. Rendered all 18 Mermaid diagrams. A continuous 3× Low run finished with 100 station points, 14 vocal cues across three variants, ten wave chimes and one train track. The report opened after the flyover and retry restored 09:18. Listening balance still needs a player review. |
| 2026-12-12 | Train map clarity | Marked the [gate and approaches](mixed-playtest.md#follow-the-approaches), kept live orders in compact view and extended the final defeat with slow motion and separate sounds. Verified four crossings at 00:45, the eight-second tank deadline at 640 × 360 and a continuous 3× Chromium run with sound at 1280 × 720. Ten waves ended with infantry, twelve vehicles crashed during the waves, the train departed with 100 points and retry restored 09:18. Checked the full vehicle ending separately in unit tests. The build, 100 unit tests and 33 local browser tests passed. |
| 2026-12-12 | Navigation shortcut | Added **M** for the [map, compass and camera buttons](mixed-playtest.md#watch-a-wave) and **Shift+M** for sound. Verified separate full and compact choices, held keys, tactical pause, the 640 × 360 layout, title audio and the departure. The production build, 100 unit tests and 35 Chromium tests passed. |
| 2026-12-12 | 4.1 | Connected the [eight room objects](art-direction.md#command-bunker) and Chapter VI map to one station session. Restored the title for all launches and added Continue and a persistent route switch. Verified the production build, 100 unit tests and 40 Chromium tests, including [room navigation and save protection](../tests/browser/bunker.spec.ts). Inspected 640 × 360 and 1280 × 720 layouts. A separate accelerated browser playthrough reached departure at 10:30 with 100 station points and returned to setup. Further missions are on hold for owner review. |
| 2026-12-12 | B.1–B.9 | Completed the [station refinements](station-review.md). All 125 unit tests and 45 Chromium tests passed against the local production build and simulation. The [24 balance runs](balance.md) completed with 30–100 points. Replayed both carriage decisions, verified damage and loss from checkpoints and corrected a map overlap at 640 × 360. |
| 2026-12-12 | B.10 | Verified [camera and wave timings](station-review.md#laptop-check) from raw frames on the Iris Xe laptop, 720p Low. Rechecked the automatic boarding call and score updates across tabs. The owner review remains open. |
| 2026-12-12 | B.10 | The [single-runner check](https://github.com/vip32/feldgrau/actions/runs/49016624326) reached the 12-minute job limit before publication. Split the [browser suite](architecture.md#build-and-delivery) across four runners. Compared all four test lists with the full list and verified all 45 tests appear exactly once. |
| 2026-12-12 | B.8 follow-up | Replaced the long controls list with six collapsed topics. Checked [keyboard switching, scrolling and reopening](../tests/browser/yard.spec.ts) at 640 × 360 and inspected all six sections across five window sizes. |
| 2026-12-12 | B.8 follow-up | Fixed ground attacks passing through the workshop and other solid scenery. Checked [cover and checkpoint replay](../tests/unit/sight.test.ts), compared 14,485 points on the plan with all six roads and repeated the [24 Soldier runs](balance.md). The production build, 131 unit tests and 46 Chromium tests passed. Review the two losses at D before retuning the station. |
| 2026-12-12 | B.1, B.4–B.5 follow-up | Added [approaching columns](architecture.md#mixed-waves-and-hostile-flights), selected staggered arrivals and five figures per squad. [Soldier](balance.md#spacing-within-waves) wave two spent 3.40 seconds without a live group, down from 12.25 on seed 1942. All 48 final scores matched. Confirmed all 274 slots across 102 seeds, restored 144 older checkpoints and reloaded 132 subsequent saves. The production build, 136 unit tests, 46 Chromium tests and [four laptop runs](station-review.md#laptop-check) passed. Review the first two waves at normal speed before tuning strength. |
| 2026-12-12 | B.7 follow-up | Kept wind, steam and distant echoes during orders and stopped movement cues. [Chromium](../tests/browser/mission.spec.ts) reproduced the silence on the old build and detected audio after the change. With normal and reduced motion, one wind loop continued through the plan, dossier, settings, help, radio and carriage decision. Confirmed mute and cleanup. The production build, 137 unit tests and 47 local Chromium tests passed. Check speech clarity on laptop speakers. |
| 2026-12-13 | B.7 follow-up | Gave the waiting engine [two low whistle calls](voices.md#music-and-station-ambience). With the plan open and the audio clock advanced separately, Chromium measured both calls in stereo while the mission stayed at 00:00. The [mixer tests](../tests/unit/score.test.ts) verified the cooldown, speech priority and final minute. The production build, 140 unit tests and 47 local Chromium tests passed. Review the whistle level against the wind on laptop speakers. |
| 2026-12-13 | B.7 follow-up | Restored [infantry cries](../tests/unit/battleSound.test.ts) on the first fresh fall after each cooldown. Chromium detected short calls at 00:30 and 00:38 and the longer ending at 00:50 on Soldier. At 3× all three short variants sounded across two waves. Disabling cries left other effects audible. The production build, 142 unit tests and 47 local Chromium tests passed. Review the balance on laptop speakers. |
| 2026-12-13 | B.8 follow-up | Applied four [collapsible settings groups](prototype/yard-settings.jpg) across the title, bunker and yard. Checked six window sizes and [keyboard navigation at 640 × 360](../tests/browser/yard.spec.ts). The largest group fits alongside the yard actions at that size. The production build, 142 unit tests and all 48 local Chromium tests passed across two runs. Review access to sound and the route switch during play. |
| 2026-12-13 | B.1, B.2, B.9 follow-up | [Retuned Soldier and Veteran](balance.md) after the owner found Soldier too easy. The same 24 scripted station plans gave 3 departures unattended, 15 with one priority order, 20 with three and 24 with five. Verified 3,442 old checkpoints, 147 unit tests, the production build and 48 Chromium tests. Check D and the five-post plan with a player before 4.2. |
| 2026-12-13 | Station review | Reinforced D and added three seconds of tower relief, wave and route sketches for lost points, a [scored final minute](voices.md#music-and-station-ambience) and persistent yard debris. With three orders, D plus tower departures rose from 6 to 32 on [48 additional Soldier seeds](balance.md#check-unfamiliar-seeds). Verified 4,288 earlier checkpoints, 159 unit tests, the production build and 50 Chromium tests. Compared the report at 390 and 1280 pixels and inspected the late yard at 720p Low. Review the alternative ground layout and audio with a player. |
| 2026-12-13 | Station collection | Compared the desk, projection and manual in disposable interactive studies. Checked the individual and group controls for six personnel entries in Chromium at 728 and 375 pixels. Recorded [decision 59](decisions.md#agreed-direction) and the [design for review](superpowers/specs/2026-12-13-unit-archive-design.md). The studies used silent captions. No runtime change or new performance measurement. Next, review the proposal with the owner. |
| 2026-12-13 | Station collection planning | The owner approved [decision 59](decisions.md#agreed-direction). Prepared the [archive implementation plan](superpowers/plans/2026-12-13-unit-archive.md) and a separate [Enhanced proposal](superpowers/plans/2026-12-13-enhanced-gameplay.md). All 159 existing unit tests passed. Checked two current-rules simulation scripts on Soldier, seed 1942 with training off. The collection route reached departure and the benchmark route cleared wave ten at 1× and 3×. No archive code, browser timings or new missions. Next, review the plan with the owner. |
| 2026-12-13 | Development tooling | Installed all 15 [Superpowers skills](../.agents/README.md) from upstream commit `522986dabe61efd8bee711a6ffe30df679cf6195`, with supporting files, executable permissions and MIT license. Verified skill frontmatter, complete upstream file coverage, relative link targets outside documentation examples and syntax for 12 shell and JavaScript helpers. Added repository discovery guidance and ignored generated session state. Game tests were not rerun for this tooling-only change. Next: confirm skill discovery on the next agent turn; the station player review remains open. |
| 2026-12-13 | Station archive 1–3 | Implemented the [collection](../src/ui/collection.ts) and first-sighting notices. Passed 192 unit tests and ten [discovery browser cases](../tests/browser/discovery.spec.ts), including triple speed, retry, blocked storage and silent replay. Checked the notice at 640×360 and 1280×720. The existing laptop build completed both mixed-wave routes before comparison. |
| 2026-12-13 | Station archive 4 | Connected the ninth room object and two document links. Eleven [entry and suspension checks](../tests/browser/archive.spec.ts) passed on the laptop, including pending radio, keyboard focus and the order queue. Inspected the compact stand and index at 640 × 360. Added wheel scrolling for offscreen files. |
| 2026-12-13 | Station archive 5 | Added four vehicles and two aircraft pairs on a [shared 3D turntable](architecture.md#inspection-surface). All 204 unit tests and 14 focused browser checks passed. Verified 1× and 3× framing, including a fix for zooming into the space between aircraft. Twenty visits on both Intel and software rendering returned to a single scene and context with the original 196 listeners. Verified that switching back to a stale tab preserves earlier discoveries and viewed flags. |
| 2026-12-13 | Station archive 6 | Added [individual figures and groups](../src/presentation/archivePeople.ts) to all six personnel files. Reviewed both zoom limits and the three-member crews. Checked switching between groups and individuals in accelerated and software Chromium. The [failed shader test](../tests/browser/archiveScene.spec.ts) now also covers synchronous recovery on the software renderer. |
| 2026-12-13 | Station archive 7 | Checked all twelve [illustrated examples](../src/presentation/archiveDemo.ts) with sound off and verified that all three [drawings](architecture.md#paper-manual) change when a different person is selected. Tested a restored version 8 tower and the current station against their own rule values. |
| 2026-12-13 | Station archive 8 | Added twelve [local introductions](voices.md#unit-introductions), a synthesized score, transcripts and stills. Checked the three caption beats against playback on each file and tested interruption, replay and silent recovery. [Human listening](station-review.md#explore-the-collection) remains open. |
| 2026-12-13 | Station archive 9 | Two [complete Soldier missions](station-review.md#repeat-the-archive-checks) finished with 100 station points, identical saves and twelve discoveries in the same order. Checked 20 returns with audio, four screen sizes and silent recovery on versions 5–9. The owner deferred the listening pass. |
| 2026-12-13 | Station archive 10 | The [Iris Xe laptop review](performance/unit-archive.md) measured both station fixtures at 59.96–60.03 fps and the viewer at 60.02–60.03 fps. The version 9 cold start included one 67 ms frame on each build. A static truck issued zero idle draws. The final review added visible radio notices, synchronized sound when unmuting and a separate check of the viewer script cache. Verified 282 unit tests, the production build and 100 Chromium cases. German listener feedback remains open. |
| 2026-12-13 | Station archive follow-up | [One crew file](station-review.md#explore-the-collection) replaced three placement cards. Checked old collections, one notification, all twelve examples and the two Soldier journeys. The production build, 284 unit tests and 101 Chromium cases passed locally. A delayed caption check from the previous release was reproduced and changed to observe the film from the first shot. |
| 2026-12-13 | Station archive documentation | Documented [encounter capture, rendering and future troop checks](unit-archive.md) for future agents. The roster and mission rules are unchanged. |
| 2026-12-16 | B.8–B.10 follow-up | Implemented the [difficulty step and AP decision](station-review.md#start-a-comparison) for fresh station games. The [balance sweep](balance.md#two-roofs-with-b-and-c) compared 12 builds and order patterns across 72 schedules each, with training off. A single AP crew and three priority orders held all 72 Soldier runs and 37 Veteran runs. Active Veteran responses held all 72. The production build, 315 unit tests, 106 Chromium tests on the Iris Xe and 23 architecture diagrams passed verification. Revisit the feel of the tower route and listen to AP on laptop speakers before advancing the campaign. |
| 2026-12-16 | Train map air drops | [Captured support and a hostile pass](mixed-playtest.md#watch-the-drops) at 720p Low. Checked two simultaneous hostile drops at 1080p Medium. Paused both types of pass, rotated through four views and resumed to the original flashes. The production build and 319 unit tests passed locally. Chromium 159 passed 107 browser tests. Hit timing, damage and checkpoint rules remain intact. |
| 2026-12-16 | Train map drop audio | [One whistle](architecture.md#mixed-waves-and-hostile-flights) follows the first release through impact. Captured both passes in Chromium 159 and checked tactical pause, mute, 3× playback and a covered wave-six pass. The production build, 322 unit tests and 107 browser tests passed. |
| 2026-12-18 | Train map dive audio | Recorded the [support pass](mixed-playtest.md#watch-the-drops) on Soldier in Chromium 159 at 1× and 3×. At 1× the whistle began at 0.71 s, the siren ended at 1.37 s and the impact followed at 2.02 s. Checked pause, mute, rejoining mid-dive and a level flyover. The production build, 324 unit tests and 107 browser tests passed locally. Listen again with speech and gunfire. |
| 2026-12-18 | Station archive checks | Reproduced the [failed browser assertion](https://github.com/vip32/feldgrau/actions/runs/49902476066/job/153793383894) by delaying the truck recording 750 ms. The [file-switch test](../tests/browser/archiveFilm.spec.ts) now holds the first shot until real playback begins. The delay check and all 11 archive film tests passed with software rendering. The game's deadline is unchanged. |
| 2026-12-18 | B.9–B.10 Soldier opening | Reduced rapid fire from 200 to 100 RM on new attempts. [1,224 scripted runs](balance.md#two-roofs-with-b-and-c) included 72 schedules for each rule and order combination. On Soldier, seed 1942, training off, the [two roofs and B+C](station-review.md#try-the-revised-soldier-curve) finished in Chromium 159 with 20 points without AP and 90 with AP on both roofs. Checked old prices, paused orders and separate records. The production build, 333 unit tests and 108 browser tests passed locally. |
| 2026-12-18 | B.9–B.10 Local review | [Tested the late waves](balance.md#how-soon-can-the-player-stop-giving-orders). With both AP roofs and B and C built, upgrading just B then stopping at 04:55 won 213 of 216 schedules. No rules changed. [Local recording](architecture.md#local-playtest-records) captured a defeat, retry, reset, ten-wave 90-point departure and continuation in an isolated Chromium run. Direct file requests returned 403. The production build excludes the recorder. Regression tests protect active and finished records against malformed and stale updates. All 344 unit tests, 108 Chromium tests and 1,224 scripted balance cases passed. |
| 2026-12-18 | B.8 Wave symbols | The [forecast](../src/ui/forecast.ts) uses a helmet for infantry. All ten rows fit on one line each at 375, 640, 768, 801 and 1280 pixels wide. The production build, 344 unit tests and four targeted Chromium tests passed, including [counts and accessible names](../tests/browser/yard.spec.ts). |
| 2026-12-18 | B.8 · 4.1 Bunker return | [Chromium tests](../tests/browser/mission.spec.ts) confirmed direct return in setup, cancellation, paused re-entry and preservation of queued orders and the saved checkpoint. Checked the plan footer at twelve viewport sizes from 320 to 1280 pixels wide. The production build, 344 unit tests and 111 browser tests passed. |
| 2026-12-18 | B.9–B.10 Late waves | Verified [1,872 scripted runs](balance.md#two-roofs-with-b-and-c), two batches of [six fresh browser games](balance.md#fresh-browser-games) and a separate Stuka rescue. The production build, 363 unit tests and 111 Chromium tests passed. On 216 schedules the four-position 09:50 priority plan fell from 216 perfect departures to 21. Five positions still won 214 times. Keep human review open. |
| 2026-12-18 | 4.1 Tutorial design | Compared three visual treatments in a disposable line-of-sight exercise and checked retry, pause and the handoff from film to practice. Recorded [decision 69](decisions.md#agreed-direction) and the [ten-lesson proposal](superpowers/specs/2026-12-18-bunker-tutorial-design.md). Narration, course timing and integration remain untested. |
| 2026-12-18 | 4.1 Tutorial planning | The owner approved the design. Checked the [ten-task plan](superpowers/plans/2026-12-18-bunker-tutorial.md) against bunker navigation, order sequences and audio playback. All 44 existing unit tests for archive films, speech, playtest recording, armor and combat passed as a baseline. No tutorial code or assets yet. |
| 2026-12-18 | 4.1 Bunker tutorial | Added [ten projector lessons](tutorial-review.md). All 410 unit and 144 browser tests passed. Rechecked 21 browser cases after adjusting the launcher and plan shortcut. Checks cover spoken windows, linked and direct entry, keyboard retries, practice purchases, saves, queued orders and the local recorder. Compared active controls at 640 × 360, 1280 × 720 and 3840 × 2160. First-time player and listening reviews remain open. No station balance or campaign changes. |
| 2026-12-18 | 4.1 Tutorial delivery | GitHub skipped Pages after [one browser job timed out](https://github.com/vip32/feldgrau/actions/runs/50325764125). Updated the [workflow](../.github/workflows/checks.yml) to six browser jobs with 25 minutes each. Compared their Playwright test lists with the full suite locally. Each job lists 24 tests and all 144 appear exactly once. Check the [published projector](tutorial-review.md#try-it) after deployment. |
| 2026-12-18 | 4.1 Navigation design | Compared three bunker layouts and two restart placements. Recorded the owner's choices in [decision 71](decisions.md#agreed-direction) and the [navigation proposal](superpowers/specs/2026-12-18-bunker-navigation-design.md). The game and checkpoint format are unchanged. Design approval remains open. |
| 2026-12-18 | 4.1 Navigation planning | The owner approved the design. Checked the [implementation plan](superpowers/plans/2026-12-18-bunker-navigation.md) against entry routes, protected calls, recovery, browser tests and benchmark drivers. All 410 existing unit tests passed. The six browser job lists contained all 144 current tests exactly once. Browser execution and menu implementation remain open. |
| 2026-12-18 | 4.1 Navigation implementation | Connected the [four-object room](prototype/navigation-room.jpg), one-action Continue, optional chapter replay, projector and [Pause](prototype/navigation-pause.jpg). Retained one live session and the existing checkpoint format. A paired Soldier run at seed 1942 with training off matched all 12 checkpoint strings and discovery order, with 100 station points at departure. A separate review caught a double-click on Load, repeated radio cancellation, transient storage failure and shortcut focus issues. Added regression checks. |
| 2026-12-18 | 4.1 Navigation verification | The [navigation checks](superpowers/plans/2026-12-18-bunker-navigation.md#verification-on-18-december-2026) passed 410 unit and 160 browser cases locally. All six shard lists matched. The Low flyover and archive measured 60.02–60.03 FPS at 1280 × 720 on Iris Xe in visible Chromium 159 with a 16.7 ms p95. Fixed Tab leaving compact photo mode and reran ten input cases. First-time navigation and listening still need human review. Keep 4.2 on hold. |

## How to update this plan

1. At the start of work, read **Current position** and the first open task. Keep task numbers stable so earlier log entries remain useful.
2. Update the checklist in the same change as the work. Check a box only after verifying the stated result. Leave partial work open and describe what remains. If blocked, record the reason and the action that would unblock it.
3. Append a dated log entry with the task number, result and a link to the artifact, test report or commit. For performance claims, include the device, browser, settings and measurements. Keep private machine paths and personal data out of the log.
4. Refresh the date, current phase, task counts, status and next action. When a phase passes its review, record the evidence and mark it complete. If a check later fails, reopen the task and note the regression.
