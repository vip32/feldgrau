# Decision log

**Design review · 11 December 2026** · [Overview](../README.md) · [Next review](roadmap.md)

These decisions record the intended game. The [roadmap](roadmap.md) tracks what exists. Record later changes with their dates and the decisions they replace.

## Agreed direction

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| 01 | FELDGRAU · 1939–1945, single player in a desktop browser | The campaign spans the war from a German perspective. Chapters can also be played individually. |
| 02 | Historically inspired locations, two timelines and endless mode | The player can distinguish history from fictional outcomes. In the alternate timeline, victories can replace later chapters. |
| 03 | Defined paths, changing objectives and a small number of mobile groups | Events shift priorities mid-wave while keeping planning manageable. Players can use a hidden building grid and occupy existing structures. |
| 04 | Money (RM) for construction and upgrades, command points for abilities, limited deliveries | Carriage capacity remains scarce even when funds are plentiful. This replaces the earlier general supply counter. |
| 05 | Five recurring mechanics | [Game design](game-design.md) connects The Last Train, Field Post, Orders, Course of the War and Dusk. |
| 06 | Handcrafted miniature landscapes with believable materials | Cold industrial architecture, red accents and warm task lighting set the palette. Weather, sound and wear carry the mood. |
| 07 | Elevated camera with pan, zoom and 90° rotation | The final camera decision removes all ground-level views, including fixed spectator positions. Photo mode and cinematic moves stay elevated. |
| 08 | Prebuilt ruins for the first version | This supersedes dynamic destruction. The first release excludes live building collapse, terrain deformation and persistent rubble states. |
| 09 | German-only game with optional German subtitles | This replaces the proposed bilingual interface. Decision 14 defines the boundary between the game and its development materials. |
| 10 | Period clothing for every side and fictional substitutes for Nazi symbols | This replaces the earlier request for original insignia. Cut, fabric, context and scale matter. The [costume guide](costume-guide.md) treats clothing and emblems separately. |
| 11 | Scalable graphics that include older laptops | Plan for integrated graphics from the start. Reducing effects must preserve the rules. |
| 12 | Concept art and documentation before a single pilot mission | Stalingrad will test the visual direction and technology. Twelve chapters remain the long-term goal. |
| 13 | Public GitHub repository with living Markdown documentation | Public visibility supersedes the initial private setup. The project license remains undecided. |
| 14 | English for development, German for the game | On 11 December 2026 the owner clarified decision 09. All code, documentation, paths, prompts and production labels use English. German belongs in player-facing content, including its appearance in screen and prop mockups. See the [agent guide](../AGENTS.md). |
| 15 | Separate officer dress, field clothing and civilian tailoring | On 11 December 2026 the owner clarified the visual reference in decision 10. The [costume guide](costume-guide.md#ss-officer-dress-reference) distinguishes the illustrated SS officer silhouettes from Army field clothing and the stationmaster's suit. Use fictional insignia throughout. |
| 16 | Stukas in the train opening, campaign landscapes and gameplay | On 11 December 2026 the owner requested a recurring aircraft motif with an active role. This extends decisions 05 and 06. The [art direction](art-direction.md#the-stuka-flyover) connects the opening to a choice during play. |
| 17 | [Phase 1 visual prototype and tools](#phase-1-prototype-review) | On 11 December 2026 the owner approved one interactive Stalingrad yard using Babylon.js, strict TypeScript, Vite and WebGL 2. This extends decisions 11, 12 and 16. Test camera controls, readability and laptop performance before building the playable mission. |
| 18 | [Publish the demo on GitHub Pages](technical-design.md#github-pages) | On 12 December 2026 the owner requested a browser demo alongside the public repository so reviewers can try the yard without installing development tools. This extends decisions 13 and 17. Publish the tested build after checks pass on `main`. Keep [local development](../README.md#run-the-demo-locally) available. |
| 19 | [Document TypeScript files and exported functions](../AGENTS.md#typescript-documentation) | On 12 December 2026 the owner requested a purpose header in every TypeScript file and documentation at each exported function. This extends decision 14. Keep JSDoc beside the declaration so readers can see how to call it in their editor. |
| 20 | [Explain the architecture with Mermaid diagrams](architecture.md) | On 12 December 2026 the owner requested a guide to how the parts fit together. This extends decisions 13 and 19. Update the guide alongside the implementation and keep proposed mission behaviour and performance targets in the [technical design](technical-design.md). |
| 21 | [Measure a fixed camera route](performance-baseline.md) | On 12 December 2026 we established a hardware baseline before adding effects. The original viewer drew on demand, so an idle scene could not measure performance during movement. Repeat the four turns and both zoom limits on the same devices in task 1.8. This extends decisions 11 and 17. |
| 22 | [Separate the weather and lighting controls](winter-yard.md) | On 12 December 2026 we extended decisions 06, 11, 17 and 21 so players can compare the same view at two times of day. A single scheduler gives the camera priority and limits weather updates while it is still. Reduced motion starts with the weather paused. This replaces the original draw-on-demand approach while effects are active. A future mission will own its own clock. |
| 23 | [Make the lighting change easy to see](winter-yard.md) | On 12 December 2026 the owner found afternoon and dusk too similar. This refines decision 22. Afternoon uses direct winter sun. At dusk, the sunlight fades and the station lamps and windows come on. A manual switch takes 1.2 seconds, replacing the seven-second manual fade. The opening keeps its slower transition. |
| 24 | [Show harsher winter wind](winter-yard.md#try-it-at-720p) | On 12 December 2026 the owner asked for stronger wind in Stalingrad. Gusts replace the steady snow drift. Loose powder and locomotive steam follow the same wind. This extends decision 22 and keeps the existing weather pause and reduced motion behaviour. |
| 25 | [Preview the radio cue during a replayable pass](architecture.md#the-flyover-and-mission-preview) | On 12 December 2026 we extended decisions 16, 17 and 22 to test the scene without a mission clock. The view at launch fixes the route. Weather pause holds the aircraft and two-line cue. The engine mix uses Web Audio after the player opts in. A radio reply and voice recording belong to the later mission. |
| 26 | [Switch quality without a reload](architecture.md#graphics-presets) | On 12 December 2026 we extended decisions 11 and 21. The demo starts on High to retain the existing winter effects. Presets cap the 3D buffer, adjust snow and lighting work, and leave the interface and building selection intact. Settings last until reload. |
| 27 | [Preview the short mission before simulating it](three-wave-playtest.md) | On 12 December 2026 task 2.1 extended decisions 04, 12 and 25. One definition supplies the station rule, timetable and prices. The objective and radio reminder replace the wave-four sample in this playtest. The slider exercises the departure rule without advancing the yard. The longer radio choice remains in Phase 3. Balance values are proposals. |
| 28 | [Run a short, repeatable defense](architecture.md#playing-a-mission) | On 12 December 2026 the owner requested completion of Phase 2. Live orders and a result report replace the slider and read-only previews in decision 27. The exercise uses 20 steps per second and seed 1942 to compare results across rendering rates. Four prepared grid cells keep construction clear of the tracks. Signal posts, two upgrade branches and one booked delivery test the economy. Prices, rewards, route timings and health remain provisional. |
| 29 | [Replay the last completed wave boundary](architecture.md#checkpoint-replay) | On 12 December 2026 we chose a single local storage slot for the short exercise. The seed and timed orders fit in a bounded record. Replay recomputes rewards and rejects invalid histories. Loading pauses play and confirmed restart clears the slot. A blocked write allows retry within the page. IndexedDB, migration and save export remain proposals for longer campaigns. |
| 30 | [Open Chapter VI before starting the clock](architecture.md#chapter-entry) | On 12 December 2026 task 3.1 extended decisions 07, 09, 16 and 29. The pilot uses a skippable eight-second train arrival and a static chapter file while the campaign bunker is pending. The elevated yard doubles as the film set. Reduced motion skips playback. A validated save now replaces the manual load prompt on startup so returning players reach tactical pause immediately. The slot format stays compatible. |
| 31 | [Play the full pilot](pilot-review.md) | On 12 December 2026 the owner requested all of Phase 3. This supersedes the short timetable in decisions 27–28. A 10:30 mission leaves room for both decisions. The local delivery can slip by thirty seconds without moving the final departure. An unanswered carriage defaults to passengers. Prices, difficulty, timings and the single synthetic voice for three roles remain provisional. |
| 32 | [Save story boundaries](architecture.md#checkpoint-replay) | On 12 December 2026 we extended decision 29 to prevent double charging and preserve unanswered radio calls. Version 2 saves pending and committed replies, assignments and the passenger default as well as cleared waves. The new rules invalidate the compatibility noted in decision 30. Old three-wave checkpoints open fresh setup with a warning. A confirmed restart clears the slot. |
| 33 | [Rework rail yard combat before the campaign](combat-review.md) | On 12 December 2026 the owner found the fighting too quiet and asked for armed attackers, outposts, additional paths, sound and visible defeats. This replaces the walking pairs, passive balance and route assumptions of decisions 28 and 31. Direct bursts and support calls share the mission clock. Six routes and a new schedule require version 3 checkpoints, superseding the format in decision 32. The two trains, story choices and departure deadline stay in place. Counts and costs are provisional. |
| 34 | [Mix vehicle and infantry waves in the train yard](mixed-playtest.md) | On 12 December 2026 the owner accepted the [night raid brief](rail-yard-proposal.md) and asked to introduce heavier units gradually before moving to the campaign. This extends decision 33 with optional AA, a blackout, a mobile reserve, promotions, final upgrades and cosmetic damage. Version 4 supersedes its checkpoint rules. Keep the two trains, six roads, story and 10:30 departure. Use the [campaign review](campaign.md#lessons-from-the-train-yard) to revisit provisional balance. |
| 35 | [Offer training on replay](mixed-playtest.md#crew-choices-and-continuity) | On 12 December 2026 we chose a small local reward to try the veteran and research idea in one mission. Winning makes training and a veteran site available for the next setup. The bonus starts off and is independent of retry. This extends decision 29. Stable crew identities and separate campaign timelines remain open in Phase 4. |

## Phase 1 prototype review

**Task 0.7 · 11 December 2026 · Scope and tools approved by the project owner**

Build one Stalingrad freight yard that the player can explore in a desktop browser. The first question is whether someone can find and select a building as the camera moves. The second is whether the scene keeps its winter atmosphere and stays readable on a laptop. These two concept images show the intended view.

| [The yard](concepts/03-stalingrad.png) | [The same view with controls](concepts/06-gameplay.png) |
| --- | --- |
| ![The water tower, platform and train in the snow](concepts/03-stalingrad.png) | ![The shed outlined at lower right below the two aircraft](concepts/06-gameplay.png) |
| Locate the water tower at the upper left and the lit platform beside the diagonal tracks. | Find the outlined shed and the gold train countdown. Both should stay visible during the flyover. |

### What to try

1. **First demonstration, tasks 1.1–1.3.** Start with simple shapes. Select the shed at the lower right, rotate the yard a quarter turn and find it again. Repeat from all four sides. Zoom in and out. Flag any roof that hides the selection or any turn that makes it hard to keep your bearings.
2. **Detailed scene, tasks 1.4–1.8.** Watch the steam and snow against the platform lights at dusk. Select the shed during the Stuka flyover. With sound muted, read the German countdown and two subtitle lines together. Switch between the four graphics settings. The same controls and landmarks should remain usable.
3. **Performance check.** Repeat the [baseline route](performance-baseline.md) on the reference devices. Report any visible stutter alongside the measurements. The [targets](technical-design.md#performance-targets) are 30 frames per second at 720p on Low and 60 at 1080p on Medium. See the [measured results with effects enabled](flyover-review.md) for the limits of each comparison.

### Tools and scope

Babylon.js brings the camera, selection, animation and sound into one engine. That lets us test whether the same shed stays easy to select as the view rotates and the aircraft pass overhead. WebGL 2 is the browser graphics baseline. Keep the rules in strict TypeScript so they can be tested separately from the scene. Use Vite to run and package the browser build. The [architecture guide](architecture.md) explains how the current components fit together.

The [Phase 1 checklist](roadmap.md#phase-1) covers one interactive scene. The interface uses sample values. Building, waves and a working economy start in [Phase 2](roadmap.md#phase-2). The radio choice and the final carriage decision belong to [Phase 3](roadmap.md#phase-3).

## For review

- **Campaign tuning.** Review the [yard playtests](mixed-playtest.md#what-to-tune-before-expanding-the-campaign) with players before applying its costs, reserve timing or training rewards to other chapters.
- **Mission.** The pilot proposes a fictional local train journey in Stalingrad, ten test waves, a carriage choice and specific mission conditions. The logistics are a gameplay abstraction.
- **Stuka event.** In [Thirty seconds](the-last-train.md#thirty-seconds), a flight crew can relay one timetable change. Test whether a second workshop at dusk is worth a command point and a later delivery.
- **Artwork.** Three chimneys over two rails form the proposed factory emblem. The studies suggest material and scale. Other departments and fictional collar tabs still need their own designs.
- **Open questions.** Choose the exact scope of the first playable build, licenses and the scope of later chapters. There are no plans for real-money purchases or online profiles.

## Recording changes

For each change, record the date, reason, decision, affected documents and any superseded ID. Update the relevant test example when a goal changes.
