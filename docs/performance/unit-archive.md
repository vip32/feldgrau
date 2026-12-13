# Station archive performance

**Laptop review · 13 December 2026.** The Low target is 30 fps at 1280 × 720. Both final waves and the active viewer cleared this target on the test laptop. The frame rates approached the browser’s measured empty-page cadence. The original fixture has a different timetable and balance. Its station result is useful as a regression check. It cannot measure the current difficulty.

## Conditions

The same Linux laptop ran both builds in visible Chromium 159.0.8154.58 with a Core i7-1165G7, 31.1 GiB of RAM and Intel Iris Xe. WebGL 2 reported hardware ANGLE with Mesa and OpenGL ES 3.2. The tests used a fresh browser profile, Low, dusk and a physical yard drawing buffer of 1280 × 720. The local browser launcher included `--force-device-scale-factor=1` to avoid fractional desktop scaling rounding that buffer to 1279 × 719. No display settings changed.

- **Before** · [06c8eb6](https://github.com/vip32/feldgrau/commit/06c8eb61ee2861bff3c5a1c2d4b4237f14ebe5c2), build SHA-256 `9006c6b2266199fef0f5711955c43c4ef0c8190364b90cf0a014fb793cee77cd`.
- **After** · [cd4bc03](https://github.com/vip32/feldgrau/commit/cd4bc031bacc5f746fb9c29865949055f6544bfb), build SHA-256 `28c24b84ae86cdefb55da315a40c3c42dd553f4918b52380c048ddea8dd5754a`.
- **Control** · 60.03 fps on the empty page across the five runs.

## Station results

[Wave](../../tools/benchmark/wave.mjs) retains the historical route identifier `wave-v6`. Its checkpoint uses **rules version 7** at tick 11204. [Current wave](../../tools/benchmark/currentWave.mjs) restores version 9 at tick 11188. Both issue the same early start and support request at the same mission times. Each pair uses a clean cache and a warm reload, with the original camera route and audio active. The table counts intervals between drawn frames. The version 7 recording uses the tower. The version 9 recording uses two outposts. Compare each row with its own baseline. Durations are milliseconds. Stalls are intervals longer than 50 ms.

| Rules | Speed | Cache | Points | FPS before | FPS after | P95 after | Worst before | Worst after | Stalls before | Stalls after |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 7 | 1× | cold | 40 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 7 | 1× | warm | 40 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 7 | 3× | cold | 40 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 7 | 3× | warm | 40 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 9 | 1× | cold | 80 | 59.96 | 59.96 | 16.7 | 66.6 | 66.7 | 1 | 1 |
| 9 | 1× | warm | 80 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 9 | 3× | cold | 80 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |
| 9 | 3× | warm | 80 | 60.03 | 60.03 | 16.7 | 16.8 | 16.8 | 0 | 0 |

**Frame timing.** The cold 1× run under version 9 had one long interval in each build at 34° and 80% zoom. This took 66.6 ms on the first interval before the change and 66.7 ms on the second interval after it. Another interval near the start of the new run took 33.2 ms. The callback and draw timings agreed. The cause remains open. All other runs stayed under 17 ms per frame. Every final score matched its baseline.

## Inspection

[Archive](../../tools/benchmark/archive.mjs) seeds all twelve encounter IDs in a temporary browser profile. These measurements predate [decision 60](../decisions.md). The current runner checks ten distinct unit types after grouping the three crew examples. It enters the station, enables sound and opens the stand with **F2**, **9**. The modal uses a smaller drawing surface inside the 720p page. The test counts a rendered frame when the shared WebGL context clears its color buffer. The buffer dimensions come from the active model or film. The test rotates each miniature for four seconds and plays a nine-second film with narration. The idle check counts draws with a stationary truck for two seconds.

| View | Cache | Buffer | Intervals | FPS | P95 ms | Worst ms | Over 50 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Five figures | cold | 644 × 375 | 240 | 60.03 | 16.7 | 16.8 | 0 |
| Aircraft pair | cold | 644 × 375 | 240 | 60.02 | 16.7 | 16.8 | 0 |
| Introduction | cold | 1193 × 359 | 540 | 60.03 | 16.7 | 16.8 | 0 |
| Five figures | warm | 644 × 375 | 240 | 60.03 | 16.7 | 16.8 | 0 |
| Aircraft pair | warm | 644 × 375 | 240 | 60.03 | 16.7 | 16.8 | 0 |
| Introduction | warm | 1193 × 359 | 540 | 60.03 | 16.7 | 16.8 | 0 |

All timings here are in milliseconds. Setup includes navigation, the title shortcut, the graphics preset and waiting for the dusk transition to finish. First subject measures the time from choosing a file to seeing the model. Each switch and plate cell gives the median and maximum. The heap columns give used JavaScript memory after a forced collection, with the archive closed on both sides of 20 visits.

| Cache | Setup | First subject | Eight switches | Four sets of plates | Idle draws | Heap before | Heap after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cold | 7436 | 317.4 | 49.6 / 61.9 | 33.0 / 75.3 | 0 | 39.29 MiB | 39.93 MiB |
| warm | 6875 | 78.8 | 47.5 / 62.5 | 33.0 / 48.8 | 0 | 39.29 MiB | 39.93 MiB |

**Limits.** The two-second idle checks recorded no draws. Each run ended with 202 browser listeners, the same count as before the 20 visits. Used JavaScript heap rose by about 0.6 MiB in both samples. This measures a short session and excludes GPU allocations. The [separate lifetime test](../../tests/browser/archiveJourney.spec.ts) confirmed release of each temporary scene and audio context after closing. The results do not establish an uncapped frame rate, performance on other GPUs or 4K suitability.

**Validation.** The [measurement checks](https://github.com/vip32/feldgrau/commit/b990457d987bd947985eab9f97a3b7ffc32eb00a) compare the active canvas with its drawing buffer at a device scale of one. They reject samples with more than 100 ms outside the first and last drawn frames combined. The measured gap was at most 34 ms. The runner checks script transfers twice, at startup and after the first model appears. The cold run transferred all four yard scripts and all three viewer scripts. The warm run loaded all seven from cache. All three reports share the release build hash. We recounted frames, stalls and average rates from the raw intervals.

## Repeat

Use the [supported Node version](../../README.md#run-the-demo-locally), install with `npm ci`, and build with `npm run build`. Select the desired Chromium executable with `CHROMIUM_PATH` when needed. Leave the window visible and run one command at a time.

```bash
BENCHMARK_VISIBLE=1 npm run benchmark -- low wave
BENCHMARK_VISIBLE=1 npm run benchmark -- low current-wave
BENCHMARK_VISIBLE=1 npm run benchmark -- low archive
```

For a before-and-after comparison, keep a separate copy of the earlier production build. Set `BENCHMARK_DIST` to its absolute path and `BENCHMARK_REVISION` to its full source commit for the first two commands. Use the same runner, monitor, window visibility and browser for both builds. Preserve each result before repeating the route. Results under `benchmark-results/<route>/low/` stay local. The runner rejects software graphics, inconsistent cache labels and incorrect yard buffers.

[Station playtest](../station-review.md) · [Technical targets](../technical-design.md#performance-targets) · [Station plan](../superpowers/plans/2026-12-13-unit-archive.md)
