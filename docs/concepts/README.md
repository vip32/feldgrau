# Concept art

[Overview](../../README.md) · [Art direction](../art-direction.md) · [Costumes and sources](../costume-guide.md) · [Image prompts](prompts.md)

The fifteen studies in this gallery were created with OpenAI's built-in image generator on 11 December 2026. They show the intended look of FELDGRAU before implementation. Maps, aircraft, clothing, dossiers and portraits need independent historical review.

The production captions are in English. German lettering appears where the player would see it on a game screen or in-world object.

**Playable comparison, 12 December 2026.** The [wave ending](../prototype/yard-clear.jpg) and [departure](../prototype/yard-departure.jpg) are Chromium captures of the original Babylon.js scene. Compare their framing and controls with studies 03 and 06. They document the fictional pilot and its German interface. Still frames cannot convey the timing of the camera or sound.

**Gate and unit controls, 12 December 2026.** The [first breach](../prototype/yard-breach.jpg), [compact play](../prototype/yard-compact.jpg) and [tank countdown](../prototype/yard-capture.jpg) show the same original browser scene at 1280 × 720. The wave ending above uses the same build. Compare the railway in study 03 and panel spacing in study 06. The striped gate, tactical markings and outcomes are fictional. The captures use selected mission times and do not measure performance.

**Bunker navigation, 18 December 2026.** The [four-object room](../prototype/navigation-room.jpg) and [Pause menu](../prototype/navigation-pause.jpg) are Chromium captures of the local game at 1280 × 720 with reduced motion. They show the existing illustrated room and rendered yard with German controls in a fresh Soldier setup. Check the map label against the table and the menu against the yard. These stills do not show transitions, keyboard order or checkpoint recovery. Earlier captures below show historical controls.

**Grouped settings, 13 December 2026.** The [settings capture](../prototype/yard-settings.jpg) shows the original Babylon.js yard at 1280 × 720 in Chromium. Compare the panel with study 06. The graphics and display group is open, with the route switch visible above the four yard actions. The still shows one layout. Short landscape windows place the actions to the right.

## From the title to the mission

| [01 · Title screen](01-title.png) | [02 · Command bunker](02-command-bunker.png) |
| --- | --- |
| ![Two Stukas pass above the title and a train at night](01-title.png) | ![Two lamps illuminate the map table in the bunker](02-command-bunker.png) |
| The aircraft cross a break in the clouds above the lettering. The headlamp draws the eye back to the train. | The table, radio and filing cabinet are distinct interaction targets. |
| [**03 · The Last Train**](03-stalingrad.png) | [**06 · Gameplay HUD**](06-gameplay.png) |
| ![Two aircraft above the road between the water tower and the brickworks](03-stalingrad.png) | ![The flight and the train below the German resource counters](06-gameplay.png) |
| The Stukas from the opening reappear over the yard. | Compare with 03. The flight, timetable and selected shed all stay in view. |
| [**04 · Personnel file**](04-personnel-file.png) | [**05 · Campaign map**](05-campaign-map.png) |
| ![Fictional dossier with a draft stamp](04-personnel-file.png) | ![Paper map with one red pin for chapter VI](05-campaign-map.png) |
| AI illustration of Friedrich Paulus. Do not treat it as an archival photograph. | Study of selection state and materials. Verify geography and borders separately. |

## Opening assets

For task 3.1 on 12 December 2026, we encoded two of the project's original generated illustrations as 1672 × 941 WebP files. The [title print](../../src/ui/title.webp) comes from [01](01-title.png). A CSS mask hides its printed prompt under the interactive controls. The [personnel study](../../src/ui/personnel.webp) comes from [04](04-personnel-file.png). The folder displays a static crop with an illustration label. The portrait, uniforms and markings are illustrative and unsuitable as historical evidence.

These 1280 × 720 Chromium captures show the running game. The [title](../prototype/title.jpg) keeps the dates and both aircraft visible. The [moving train and flyover](../prototype/arrival.jpg) use original Babylon.js geometry, lighting and weather. The [dossier](../prototype/dossier.jpg) pairs the portrait with a schematic generated from game positions. It depicts a fictional yard and uses playtest times. The source studies above remain the references for later art review.

## Command room assets

For task 4.1 on 12 December 2026, the project's original generated [bunker study](02-command-bunker.png) and [map study](05-campaign-map.png) were encoded as 1672 × 941 WebP files for the [room](../../src/ui/bunker.webp) and [chapter selector](../../src/ui/campaign.webp). These are fictional illustrations. The map is a navigation aid with an illustrative pin and borders. Only Stalingrad is interactive.

[Room](../prototype/bunker.jpg), [campaign map](../prototype/campaign.jpg), [Continue](../prototype/continue.jpg) and [settings](../prototype/yard-settings.jpg) are 1280 × 720 Chromium captures of the running game. The updated title and dossier captures above show the new entry controls. The lamp and dust effects, chapter focus, German labels and button actions come from the interface.

### Projector drawings · 18 December 2026

The [field drawing library](../../src/ui/tutorialBoard.ts) and [placement study](../../src/ui/tutorialPlacement.ts) use original SVG paths and the game's own control symbols. The [core exercises](../../src/ui/tutorialQuick.ts), [support lessons](../../src/ui/tutorialSupport.ts) and [air and reserve boards](../../src/ui/tutorialTactics.ts) follow the [approved treatment](../superpowers/specs/2026-12-18-bunker-tutorial-design.md). The drawings move from a monochrome reel to a green light table, retaining their overhead geometry. Roads, units, range and movement illustrate individual decisions. They are schematic and have no geographical scale or historical markings. The earlier room capture predates the new projector label.

The [separate review sketch](tutorial-transfer.svg) is an original English-language diagram for the [first-time player check](../tutorial-review.md#first-time-player-check). It changes the road and obstacle to test understanding outside the game.

## Over the yard and the river

| [06b · Radio message](06b-radio.png) | [12 · Western Campaign](12-river-valley.png) |
| --- | --- |
| ![Two German reply buttons show the time, cost and consequences of holding the train](06b-radio.png) | ![Stukas over a silver river between a French castle and a village landing](12-river-valley.png) |
| [Thirty seconds](../the-last-train.md#thirty-seconds) pauses wave 4 for one reply. The amber border shows focus before confirmation. | A [fictional French valley](../campaign.md#a-recurring-flight) in 1940. The water makes the silhouettes visible in rain. |

The [flyover studies](prompts.md#stuka-flyovers) use the original title, yard and interface as references. The river scene is an original composition. Both encounters are fictional. Check scale and separation in the 3D camera before modeling the final aircraft.

## Materials, emblems and tailoring

| [07 · Factory emblem](07-factory-emblem.png) | [07b · Station staff](07b-station-staff.png) |
| --- | --- |
| ![Three chimneys on fabric, metal and enamel](07-factory-emblem.png) | ![Red pennant and cuff for the fictional railway staff](07b-station-staff.png) |
| An original mark for the fictional industrial company. | Civilian workwear and an in-world inventory tag. Keep this design specific to the station. |
| [**08 · Tailoring workshop**](08-tailoring.png) | [**09 · Stalingrad in winter**](09-winter.png) |
| ![Fitted civilian suit on a tailor's form](08-tailoring.png) | ![Two German and two Soviet winter clothing studies](09-winter.png) |
| The civilian suit illustrates shoulder structure, waist and drape only. | Compare German greatcoats and Soviet winter clothing side by side. |
| [**10 · Poland and Western Europe**](10-western-front.png) | [**11 · North Africa**](11-north-africa.png) |
| ![Poland in 1939, France in 1940, Great Britain and the USA in 1944](10-western-front.png) | ![Tropical clothing for Germany, Italy, Great Britain and Australia](11-north-africa.png) |
| Four silhouettes from different years. | Compare cotton, headwear and sun fading. |

## 13 · Project favicon

![A bone-white F over a red underline on charcoal](../../favicon.png)

The [source artwork](13-favicon.png) takes the first letter and red rule from the [title screen](01-title.png). The wider letter and thicker rule keep the mark readable at small sizes. Use the [64 px PNG](../../favicon.png) for the T3 Code project icon. The [browser icon](../../favicon.ico) contains 16, 32 and 64 px versions. Fine print wear fades at the smallest size.

## Prototype capture · 12 December 2026

The [task 1.3 screenshot](../prototype/yard.png) shows the default camera and the workshop outline in Chromium at 1366 × 768. Compare the diagonal tracks and silhouettes with [03](03-stalingrad.png) and the contrast of the controls with [06](06-gameplay.png). The [3D yard](../../src/presentation/) uses original procedural geometry and textures. The [control icons](../../src/ui/icons.ts) are original SVG paths. The buildings and train are static. The controls support scene review and the mission HUD is still planned.

The interface uses [Oswald](https://github.com/googlefonts/OswaldFont) and [IBM Plex Mono](https://github.com/IBM/plex) from Fontsource. The [build](../../vite.config.ts) includes the fonts locally and copies both SIL Open Font License notices into the output.

The [task 1.4 captures](../performance-baseline.md#screenshots) show the same original yard at 720p and 1080p. Playwright captured each view directly in Chromium or Edge after the timed runs. Compare the workshop outline, track spacing and German controls against [03](03-stalingrad.png) and [06](06-gameplay.png). The JPEGs document framing and legibility. They cannot show stutter or the cost of planned effects.

## Winter yard captures · 12 December 2026

The [task 1.5 review](../winter-yard.md) pairs [afternoon](../prototype/winter-afternoon.jpg) and [dusk](../prototype/winter-dusk.jpg) from the same camera position. Both views capture a gust 7.2 seconds into the weather animation. Look for streaks of snow against the dark wagons and loose powder crossing the tracks. The [closer view](../prototype/winter-coats.jpg) shows two different coat lengths beside the brazier. Playwright captured these JPEGs from the running game in Chromium at 1280 × 720. The team built the models and shaders for FELDGRAU using [03](03-stalingrad.png), [06](06-gameplay.png) and [09](09-winter.png) as visual guidance. The figures are posed miniatures. The [asset record](../winter-yard.md#asset-record) covers provenance and limits on reuse.

## Flyover and mission preview · 12 December 2026

[The 720p capture](../prototype/flight.jpg) shows the pair above the platform and both lines of the radio cue. Playwright captured the running game in Chromium on High. The [aircraft](../../src/presentation/aircraft.ts), [shader](../../src/presentation/airframe.frag), [engine sound](../../src/presentation/engineSound.ts) and [interface icons](../../src/ui/icons.ts) are original procedural work for FELDGRAU, guided by [03](03-stalingrad.png) and [06](06-gameplay.png). The models are unmarked miniatures. The engines use synthesized sound. This image documents sample values and a fictional exchange. It cannot demonstrate audio, timing or mission rules.

The [Phase 1 review](../flyover-review.md#visual-checks) adds four Playwright captures from the same models and interface. The Low pair came from Chromium on Iris Xe and the Medium pair from Edge on the RTX 3080. They show the wide and close views with the pass paused near the crossing. Compare these with the [original camera stops](../performance-baseline.md#screenshots) to judge the contrast at dusk.

## Short mission briefing · 12 December 2026

The [yard display](../prototype/playtest.jpg) replaces the wave-four study with the objective from the [three-wave playtest](../three-wave-playtest.md). The [briefing](../prototype/briefing.jpg) shows the arrival, departure, costs and a hypothetical result. Playwright captured both screens in Chromium on Low at 1280 × 720, with the pass paused at dusk.

The [railway header](../../src/ui/siding.svg) is an original hand-coded SVG for this interface. The lit cab, freight wagon and mill roofs refer to the shapes in the [yard](03-stalingrad.png). Its colours follow the [art direction](../art-direction.md) and its line work suggests a printed timetable. The decorative illustration contains no third-party assets or historical markings. The train is a stylized silhouette. The [wave icon](../../src/ui/icons.ts) uses the same original stroke grid as the other controls.

## Playable yard · 12 December 2026

The [setup screen](../prototype/setup.jpg), [site plan](../prototype/sites.jpg) and [briefing](../prototype/mission.jpg) document the same Low 1280 × 720 yard with reduced motion. The [third wave](../prototype/defense.jpg) and [departure report](../prototype/departure.jpg) come from an uninterrupted run at 3× with weather enabled. Playwright captured all five JPEGs directly in Chromium. They document the German controls, camera height, delivery and outcomes. They cannot establish frame pacing or human readability.

The [posts, shelters, cases and walking pairs](../../src/presentation/defenses.ts), [walking shader](../../src/presentation/approach.vert) and [site diagram](../../src/ui/orders.ts) are original procedural work for this fictional exercise. [03](03-stalingrad.png) and [06](06-gameplay.png) guide the composition. The two unmarked figures use the padded jacket, long coat and winter hats from [09](09-winter.png). They stand for an incoming group. The marker bars, routes and coverage circles are game information. The visible cases indicate delivery. The locomotive stays fixed.

## Playable story captures

On 12 December 2026 we captured the original WebGL scene and German interface in Chromium at 1280 × 720, High preset, against the [yard](03-stalingrad.png), [HUD](06-gameplay.png) and [radio](06b-radio.png) studies. The [setup](../prototype/pilot-setup.jpg) shows three available buildings. The [radio call](../prototype/pilot-radio.jpg) and [journal](../prototype/pilot-journal.jpg) distinguish the incoming service from the last train. The [workshop](../prototype/pilot-workshop.jpg), [carriage choice](../prototype/pilot-carriage.jpg), [departure](../prototype/pilot-departure.jpg) and [letter](../prototype/pilot-letter.jpg) follow the electricians and passenger branch.

These are unretouched game screenshots. The journal was opened with stepped mission time. The other captures follow a continuous 3× run. The scenery, signs, archive cases, figures and carriage inserts are procedural project geometry. The figures indicate who travelled at an elevated camera distance. They are illustrative, with simplified clothing and lighting. The game uses no external models or historical recordings. See the [synthetic voice credits](../voices.md).

## Rail yard combat captures

On 12 December 2026 we captured [wave ten](../prototype/combat-wave.jpg), [the support preview](../prototype/combat-support.jpg) and [the impact](../prototype/combat-impact.jpg) in Chromium at 1280 × 720 on High, using stepped mission time. These unretouched screenshots show the original WebGL scene and live German controls. The [three winter silhouettes](../../src/presentation/infantry.ts), [crewed posts](../../src/presentation/defenses.ts), [fall animation](../../src/presentation/approach.vert) and [effects](../../src/presentation/battleFrames.ts) are original procedural work. Studies [03](03-stalingrad.png), [06](06-gameplay.png) and [09](09-winter.png) informed the composition, HUD and clothing. Shapes and proportions exaggerate the game roles for visibility from above. The scene and equipment are fictional. These stills cannot establish timing or audio quality.

## Mixed-wave captures

On 12 December 2026 we captured the [command car and escort](../prototype/mixed-escort.jpg), [interception and friendly support](../prototype/mixed-raid.jpg), [two vehicles in one wave](../prototype/mixed-finale.jpg) and [station capture timer](../prototype/mixed-capture.jpg) directly in Chromium at 1280 × 720, High preset, with stepped mission time. The two runs differ in purchases and story choices. The [yard](03-stalingrad.png), [HUD](06-gameplay.png) and [winter](09-winter.png) studies informed the elevated views.

The [vehicle geometry](../../src/presentation/vehicleModels.ts), [aircraft](../../src/presentation/airRaid.ts), [crew models](../../src/presentation/defenses.ts), [broken roof and glazing overlays](../../src/presentation/aftermath.ts) and [wave symbols](../../src/ui/forecast.ts) are original procedural work. There are no imported vehicle assets. The silhouettes exaggerate role differences and the damage leaves the scenery intact. These captures illustrate play and cannot establish historical appearance, frame pacing or sound quality.

## Station refinement captures

On 12 December 2026 we captured the [briefing](../prototype/station-brief.jpg), [repair order](../prototype/station-repair.jpg), [last snowstorm](../prototype/station-last.jpg), [passenger departure](../prototype/station-fly.jpg) and [chronology](../prototype/station-record.jpg) directly from a scripted 1280 × 720 Chromium playthrough. These images show the original browser scene and German interface with Soldier seed 1942. The test advanced mission time between frames. The screenshots document composition and legibility. They cannot establish smoothness or speech timing. The references were the [yard](03-stalingrad.png), [interface](06-gameplay.png) and the [mission](../the-last-train.md). People, signs and damage are fictional.

## Station archive · 13 December 2026

[Cut-paper silhouettes](../../src/ui/archiveStamp.ts) identify ten station unit types in the discovery cards, on the miniature stand and in the index. They are original SVG paths drawn for this game from the roster and its existing visual cues. They use plain profiles of winter coats, cars and aircraft to keep locked files anonymous. They are illustrations for play, with no attempt at historical dimensions or insignia.

The [original brass stand](../../src/presentation/archivePlinth.ts) and [cool and warm lighting](../../src/presentation/archive.frag) frame [station miniatures](../../src/presentation/archiveMachines.ts). The vehicle bodies and aircraft use the game's existing procedural geometry in new local arrangements. The marks are fictional. The perspective, scale and finishes aid recognition in the game and do not establish historical specifications.

The [original winter figures](../../src/presentation/archiveFigure.ts) use the [costume guide](../costume-guide.md) for December at the station. The German crews have two shades of grey-green cloth. The three Soviet groups retain their brown padded coats, white hoods and heavier winter clothing. Each miniature has modelled seams, scarf folds, mittens, boots and snow. Faces vary by member and are fictional. Reuse is confined to the archive. The yard keeps its existing figures.

## What to check

1. Open 03 and 06 at full size. Can you still read the outline of the station building with the HUD visible? The selection outline must work even without color.
2. Compare the long coats on sheet 09. Wool color alone is unreliable. Headwear, drape and an optional selection marker help at gameplay scale.
3. For production, create original models, verify the map data and render the interface text separately. The portrait in 04, pin position in 05 and numbers in 06 are illustrative.
4. Compare 06 and 06b at 720p. Read both outcomes with sound off, then check the space for two subtitle lines and the workshop outline.

Each [manual plate](../../src/presentation/archivePlates.ts) is drawn in the browser from the current figure or machine. The projection preserves outlines and depth changes, with hatching on the faces. Side, front and overhead views are for silhouette comparison. Fitting each view to its own grid rules out measuring relative size. The [paper exercises](../../src/ui/archiveSketch.ts) reuse the original stamps in twelve short diagrams. Spacing and time are illustrative.

The [projection shots](../../src/presentation/archiveFilm.ts) are original camera paths drawn over the same elevated miniatures in cool light. They take the recognition cues from the [unit archive design](../superpowers/specs/2026-12-13-unit-archive-design.md) and use fictional voices. No newsreel, portrait of a historical commander or third-party game footage is involved. The [voice guide](../voices.md#unit-introductions) records the source and mix.

The [desk](../prototype/station-archive.jpg), [shared crew file](../prototype/station-crew.jpg), [projection](../prototype/station-projection.jpg) and [water tower drawings](../prototype/station-manual.jpg) are unretouched captures of the production build on 13 December 2026. A disposable browser profile supplied the twelve encounter IDs for ten unit types and requested reduced motion. The images document the finished screens and typography. They do not establish an unlock order or a performance result.
