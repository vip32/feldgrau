# The winter freight yard

[Open the yard](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Architecture](architecture.md#building-the-yard) · [Phase 1](roadmap.md#phase-1)

**Task 1.5 · 12 December 2026.** The workshop has a glazed skylight. The warehouse across the road has boards over a roof repair. Find those two roofs, then look for the small circle of light between them. A railway worker and a figure in a long field coat are warming up beside a coal basket.

| Afternoon | Dusk |
| --- | --- |
| [![Winter sunlight on the workshop and snow](prototype/winter-afternoon.jpg)](prototype/winter-afternoon.jpg) | [![Warm platform lamps and workshop windows at dusk](prototype/winter-dusk.jpg)](prototype/winter-dusk.jpg) |

These Phase 1 captures predate the current menus. Both show the same gust, frozen 7.2 seconds into the weather animation. Follow the shadow of the water tower across the snow in the afternoon. At dusk the sun has gone, and the platform lamps pick out the people and freight beneath the canopy. The coal basket and engine headlamp stay lit in both views.

## Try it at 720p

1. [Open the game](https://vip32.github.io/feldgrau/) in a fresh profile with normal motion. Enter the bunker, press **1** and deploy. Skip the arrival with **Esc** to watch the afternoon fade into dusk in setup. **R** resets the camera without changing the light. As the platform lamps come on, watch the snow streak past the dark wagons. The wind lifts loose powder across the rails and bends the plume from the stack. A few seconds later the powder settles and the flakes fall more steeply.
2. Press **F** to freeze the flakes, powder and steam. Turn with **Q** or **E** to check the wind direction against the train. Press **T** to switch in about 1.2 seconds. The gold workshop outline should stay visible against both the snow and the lamp over the door. Compare the [afternoon](prototype/winter-afternoon.jpg) and [dusk](prototype/winter-dusk.jpg) captures.
3. Clear the selection with **0**. Zoom to 185% and click the minimap halfway across and three quarters down. Press **P** for a clear view of the coats or open Settings with **Comma** and choose photo mode under camera and scenes. Press **E** to look from each side. Both **F** and **T** still work. **P** or **Esc** restores the controls.
4. Enable reduced motion, reload and repeat the bunker and map steps. Deployment skips the arrival and opens the yard at dusk with the weather still. **T** changes the light instantly. **F** starts the weather if desired.

[![A long coat and a short jacket seen from above beside the brazier at 185 percent zoom](prototype/winter-coats.jpg)](prototype/winter-coats.jpg)

**Visual check.** At 1280 × 720, a shed initially hid the hem of the long coat after one turn. We moved the pair, their brazier and nearby crates. The two silhouettes now separate at all four bearings at 185%. At the home view, coat length, headwear and luggage carry more information than faces. The platform canopy hides some of the five people under it when viewed from behind. At 80%, treat the figures as scenery. A future mission that asks players to distinguish people will need an additional cue.

**Interaction check.** In hardware-accelerated Chromium 159 on Intel Iris Xe, we cleared the selection and clicked the workshop after each animated turn with snow and steam running. All 32 picks passed across afternoon and dusk, 80% and 185% zoom, and both 1280 × 720 and 1920 × 1080. The light reached both endpoints while the weather was paused. After the light settled, two captures matched byte for byte and WebGL submitted no new draws between them. Resuming the weather advanced the shader clock again. We also forced a WebGL context loss in photo mode. The restored image matched the paused image pixel for pixel and weather resumed on request. The [browser suite](../tests/browser/yard.spec.ts) checks the stack and platform, then samples the ruins upwind to verify that the snow also stops and resumes. Afternoon must be brighter by more than 45 points on a 0–255 luma scale, and at dusk the share of amber pixels must rise by more than two percentage points.

## Asset record

This fictional Stalingrad yard draws on [the rail yard study](concepts/03-stalingrad.png), [interface study](concepts/06-gameplay.png), [winter clothing study](concepts/09-winter.png) and [costume guide](costume-guide.md). The models are original stylized interpretations for the winter mission. They do not reconstruct an identified station, locomotive class, individual or unit.

| Asset | Project source and method |
| --- | --- |
| Locomotive and rolling stock | [Railway](../src/presentation/railway.ts) builds the boiler, fittings, wheel assemblies, cab, tender and wagons from profiles and solid parts. |
| Buildings and surroundings | [Buildings](../src/presentation/buildings.ts) builds timber framing, roof repairs, glazing, metalwork, tower and lamps. [District](../src/presentation/district.ts) places static ruins, bare trees, freight and the coal basket. |
| Twelve figures | [Winter figures](../src/presentation/figures.ts) builds five people on the platform and seven in the yard. Long wool coats, short railway jackets, scarves, caps, fur headwear and bags distinguish the poses. There are no insignia. |
| Surfaces and atmosphere | [Ground snow](../src/presentation/snow.ts), [shadows](../src/presentation/shadows.ts), [surface shader](../src/presentation/yard.frag) and [weather](../src/presentation/weather.ts) generate textures, wear, light and airborne effects in the browser. |
| Controls and captures | [Icons](../src/ui/icons.ts) use original SVG paths. All three JPEGs are direct Playwright captures of the production build on Iris Xe at 1280 × 720. |

**Rights and scope.** The project created these meshes, materials, effects and controls in code. The scene uses no downloaded model, texture pack, photograph, brand mark or concept image. The [gallery](concepts/README.md) records the generated references and existing font licenses. The production build includes dependency notices and both font licenses. The [project license](decisions.md#agreed-direction) remains undecided. The people and train stay in place. Snow and steam are visual effects. They have no effect on a mission clock.

## Hardware checks

The measurements below are from the initial task 1.5 build, before the lighting and wind revisions shown above. Use the [same route and GPU checks](performance-baseline.md#repeat-the-test) at both resolutions. To include a visible window, set `BENCHMARK_VISIBLE=1` before the command in a POSIX shell, or set `$env:BENCHMARK_VISIBLE = '1'` in PowerShell. Keep the desktop unlocked and the test window visible. The runner closes the browser after two minutes if the test stalls.

Visible runs sample 120 empty-page intervals first. The winter build waits for settled dusk, then runs the warm-up lap and three measured laps with snow and steam moving. The profile names select only the resolution. All runs measure the interval between browser animation callbacks while the camera is moving. They cannot establish GPU headroom or how many frames reached a monitor.

### Before adding the winter effects

We repeated the [original build](performance-baseline.md#repeat-the-test) in visible windows on two of the [reference desktops](performance-baseline.md#devices). The build hash matched task 1.4. The visible runner was added locally for this check, so the revision in each original result identifies the game build. The empty page helps distinguish browser scheduling from work done by the game.

| Visible browser | Resolution | Empty page fps | Yard fps | Yard p95 ms | Worst ms | Over 50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Edge 158 · RTX 3080](performance/winter/rtx-3080-original-1080p.json) | 1080p | 54.92 | 55.15 | 18.7 | 19.4 | 0 |
| [Edge 158 · RTX 3080](performance/winter/rtx-3080-original-720p.json) | 720p | 55.00 | 55.08 | 18.7 | 19.2 | 0 |
| [Chromium 159 · HD 630](performance/winter/hd-630-original-1080p.json) | 1080p | 25.46 | 24.73 | 45.0 | 83.4 | 22 |
| [Chromium 159 · HD 630](performance/winter/hd-630-original-720p.json) | 720p | 24.48 | 23.51 | 41.8 | 166.6 | 17 |

**Windows.** Edge selected the verified RTX 3080 for these runs. Windows reported 2560 × 1440 at 59 Hz. Both empty-page and yard callbacks ran near 55 fps. The 1.38 s pause in the earlier headless 720p run did not recur here.

**Older desktop.** The HD 630 drove a 4096 × 2160 display at 24 Hz. The median empty-page interval was 41.7 ms at both resolutions. Separate Chromium traces of one additional lap at each resolution showed maximum renderer main-thread tasks of 20.0 ms at 1080p and 34.5 ms at 720p. GPU process main-thread tasks reached 24.0 and 46.4 ms respectively. These are CPU task lengths. The half-second stall from the headless run did not recur in those traces, so its cause remains open. Use the same display mode for future comparisons.

### Detailed yard at dusk

All three machines used [the same winter build](https://github.com/vip32/feldgrau/commit/772dc3fdb48b24b9cf7d4ca05d0ce30f0a684f67) with SHA-256 `f99e6e7c40685e9a28cabed279cb18cc070a59c8ab914309bc2066ec1ff82262`. Each device link opens the original frame data. The two desktop tests used visible windows. The Iris Xe laptop ran headless as in task 1.4, which skips the empty-page measurement.

| Browser and GPU | Resolution | Empty page fps | Yard fps | Yard p95 ms | Worst ms | Over 50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Chromium 159 · Iris Xe](performance/winter/iris-xe-720p.json) | 720p | — | 60.00 | 16.7 | 16.8 | 0 |
| [Chromium 159 · Iris Xe](performance/winter/iris-xe-1080p.json) | 1080p | — | 60.00 | 16.7 | 16.8 | 0 |
| [Edge 158 · RTX 3080](performance/winter/rtx-3080-1080p.json) | 1080p | 54.97 | 55.18 | 18.7 | 19.4 | 0 |
| [Edge 158 · RTX 3080](performance/winter/rtx-3080-720p.json) | 720p | 54.92 | 55.09 | 18.7 | 20.2 | 0 |
| [Chromium 159 · HD 630](performance/winter/hd-630-1080p.json) | 1080p | 24.00 | 24.07 | 41.8 | 83.4 | 9 |
| [Chromium 159 · HD 630](performance/winter/hd-630-720p.json) | 720p | 24.00 | 23.87 | 41.8 | 162.6 | 6 |

**Reading the results**

- **Laptop.** The Iris Xe cleared the 720p target with moving weather. All four bearings averaged 60 fps at each resolution. The laptop was plugged in on the performance profile for this run. Task 1.4 used the balanced profile on battery. Repeat the winter scene on battery before estimating the cost for unplugged play.
- **Windows.** At 1080p the RTX 3080 averaged 55.18 fps against 54.97 on an empty page, with no measured yard interval over 50 ms. The slowest section started at 214° and averaged 55.12 fps. The 60 fps goal remains unverified. In task 1.8, include a browser and display combination that can deliver at least 60 callbacks per second on an empty page.
- **Older desktop.** At 720p the HD 630 averaged 23.87 fps against 24.00 on an empty page. The slowest section started at 304° and averaged 23.32 fps. Six long intervals remained, including one at 162.6 ms. Check the same route at a higher refresh rate before judging suitability for 30 fps play.

The measurements cover the combined scene. They cannot isolate the cost of each effect. Repeat the route when [the presets and flyover](roadmap.md#phase-1) are ready. Keep the display mode, browser mode and power profile with each result.
