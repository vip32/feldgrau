# The winter freight yard

[Open the yard](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Architecture](architecture.md#building-the-yard) · [Phase 1](roadmap.md#phase-1)

**Task 1.5 · 12 December 2026.** The workshop has a glazed skylight. The warehouse across the road has boards over a roof repair. Find those two roofs, then look for the small circle of light between them. A railway worker and a figure in a long field coat are warming up beside a coal basket.

[![The train beside the lit freight platform, with the workshop selected at dusk](prototype/winter-dusk.jpg)](prototype/winter-dusk.jpg)

## Try it at 720p

1. Reset the camera with **R**. Watch the afternoon fade into dusk. Look for low wisps beside the wheels and a higher plume drifting from the stack. The snow passes both behind and in front of the buildings.
2. Press **F** to hold the flakes and steam in place. Press **T** to reverse the light. The gold workshop outline should stay visible against both the snow and the lamp over the door. Compare the [afternoon](prototype/winter-afternoon.jpg) and [dusk](prototype/winter-dusk.jpg) captures.
3. Clear the selection with **Esc**. Zoom to 185% and click the minimap halfway across and three quarters down. Press **P** for a clear view of the coats, then **E** to look from each side. Both **F** and **T** still work. Press **P** again to restore the controls.
4. With reduced motion enabled, reload the page. It opens at dusk with the weather still. **T** changes the light instantly. **F** starts the weather if desired.

[![A long coat and a short jacket seen from above beside the brazier at 185 percent zoom](prototype/winter-coats.jpg)](prototype/winter-coats.jpg)

**Visual check.** At 1280 × 720, a shed initially hid the hem of the long coat after one turn. We moved the pair, their brazier and nearby crates. The two silhouettes now separate at all four bearings at 185%. At the home view, coat length, headwear and luggage carry more information than faces. The platform canopy hides some of the five people under it when viewed from behind. At 80%, treat the figures as scenery. A future mission that asks players to distinguish people will need an additional cue.

**Interaction check.** In hardware-accelerated Chromium 159 on Intel Iris Xe, we cleared the selection and clicked the workshop after each animated turn with snow and steam running. All 16 picks passed across 80% and 185% zoom at 1280 × 720 and 1920 × 1080. The light reached both endpoints while the weather was paused. After the light settled, two captures matched byte for byte and WebGL submitted no new draws between them. Resuming the weather advanced the shader clock again. The [browser suite](../tests/browser/yard.spec.ts) also compares pixels around the stack when changing the light and resuming movement.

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

Use the [same route and GPU checks](performance-baseline.md#repeat-the-test) at both resolutions. To include a visible window, set `BENCHMARK_VISIBLE=1` before the command in a POSIX shell, or set `$env:BENCHMARK_VISIBLE = '1'` in PowerShell. Keep the desktop unlocked and the test window visible. The runner closes the browser after two minutes if the test stalls.

Visible runs sample 120 empty-page intervals first. The winter build waits for settled dusk, then runs the warm-up lap and three measured laps with snow and steam moving. The profile names select only the resolution. All runs measure the interval between browser animation callbacks while the camera is moving. They cannot establish GPU headroom or how many frames reached a monitor.

### Before adding the winter effects

We repeated the [original build](performance-baseline.md#repeat-the-test) in visible windows on two of the [reference desktops](performance-baseline.md#devices). The build hash matched task 1.4. The empty page helps distinguish browser scheduling from work done by the game.

| Visible browser | Resolution | Empty page fps | Yard fps | Yard p95 ms | Worst ms | Over 50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Edge 158 · RTX 3080 | 1080p | 54.92 | 55.15 | 18.7 | 19.4 | 0 |
| Edge 158 · RTX 3080 | 720p | 55.00 | 55.08 | 18.7 | 19.2 | 0 |
| Chromium 159 · HD 630 | 1080p | 25.46 | 24.73 | 45.0 | 83.4 | 22 |
| Chromium 159 · HD 630 | 720p | 24.48 | 23.51 | 41.8 | 166.6 | 17 |

**Windows.** Edge selected the verified RTX 3080 for these runs. Windows reported 2560 × 1440 at 59 Hz. Both empty-page and yard callbacks ran near 55 fps. The 1.38 s pause in the earlier headless 720p run did not recur here.

**Older desktop.** The HD 630 drove a 4096 × 2160 display at 24 Hz. The median empty-page interval was 41.7 ms at both resolutions. Separate Chromium traces of one additional lap at each resolution showed maximum renderer main-thread tasks of 20.0 ms at 1080p and 34.5 ms at 720p. GPU process main-thread tasks reached 24.0 and 46.4 ms respectively. These are CPU task lengths. The half-second stall from the headless run did not recur in those traces, so its cause remains open. Use the same display mode for future comparisons.
