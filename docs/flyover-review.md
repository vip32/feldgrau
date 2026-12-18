# The Stalingrad flyover

[Open the game](https://vip32.github.io/feldgrau/) · [Phase 1 checklist](roadmap.md#phase-1) · [Graphics settings](architecture.md#graphics-presets) · [Frame data](#frame-times)

**12 December 2026 · Tasks 1.6–1.8.** The screenshots and measurements record the Phase 1 build. The aircraft crossed the lit platform while the player could still select a building. The timetable, wave counter and orders were illustrative and the balances stayed fixed. The [radio decision](the-last-train.md#thirty-seconds) arrived later.

## Visual checks

In the current game enter the bunker from a fresh title, press **1** and deploy. Skip the arrival with **Esc**. Leave the station in setup. Press **Comma** for Settings and select Low under graphics and display. Close Settings with **Esc**, press **1** to select the workshop and **G** to start a pass. You can also replay the flyover from the time of day and weather group. At the crossing, press **F** to freeze the scene. The gold outline should remain visible while you read the two subtitle lines and the train clock. Resume with **F**. Turn with **E** and use **G** again to bring the aircraft across the new view.

| View | 34° at 80% zoom | 124° at 185% zoom |
| --- | --- | --- |
| Low · Iris Xe · 720p | [![Low with both aircraft over the tracks](performance/flight/iris-xe-low-wide.jpg)](performance/flight/iris-xe-low-wide.jpg) | [![Low with the roof below the budget](performance/flight/iris-xe-low-close.jpg)](performance/flight/iris-xe-low-close.jpg) |
| Medium · RTX 3080 · 1080p | [![Medium at the platform crossing](performance/flight/rtx-3080-medium-wide.jpg)](performance/flight/rtx-3080-medium-wide.jpg) | [![Medium with the workshop outlined](performance/flight/rtx-3080-medium-close.jpg)](performance/flight/rtx-3080-medium-close.jpg) |

- **Landmarks.** Compare the [original stops](performance-baseline.md#screenshots) with the captures above. The lamps pick out the platform against blue snow. The tracks still lead past the water tower and train. At maximum zoom part of the train leaves the frame. The minimap keeps the whole yard in view.
- **Selection.** On Iris Xe we cleared and clicked the workshop at the crossing in all four rotations and at both zoom limits on Low. All eight clicks picked the workshop, even when a wing crossed the roof. A first capture showed the budget covering the roof after a wheel zoom. The [browser test](../tests/browser/yard.spec.ts) now checks the corrected framing at 124°.
- **Display.** Both lines fit at 720p. Press **U** to hide them independently of sound. Focus the chevrons to read the command point label. Press **3** to check the longer freight shed name. The three order buttons in these captures showed proposed actions.
- **Audio.** Press **Shift+M** to enable the engines and **G** to replay. A stereo render of the opening view measured more signal on the right during approach and more on the left on departure. Chromium started two sources after opt-in and stopped both on pause and mute. The captions and camera worked without an audio device. Speaker quality and recorded dialogue remain outside this check.

## Frame times

**Low passed the 30 fps target on battery and mains power.** Medium reached 60 fps in visible Chromium on that machine. On the reference Windows desktop, visible Edge averaged 55.15 fps at 1080p and 55.18 fps on an empty page. That leaves the desktop's 60 fps target unverified. These results measure the interval between browser animation callbacks. They cannot establish how many distinct frames reached a monitor or how much GPU capacity remains.

Each preset link opens the original frame data. The slowest section includes the zoom in, zoom out and turn starting at that bearing. Times are in milliseconds. Ties use the reported two decimal places.

| Visible browser | Preset | Empty fps | Yard fps | 95th percentile | Worst | Over 50 ms | Slowest section in fps |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Iris Xe · Chromium on battery | [Low · 720p](performance/flight/iris-battery-low.json) | 60.03 | 60.03 | 16.7 | 16.8 | 0 | All four · 60.03 |
| Iris Xe · Chromium on mains | [Low · 720p](performance/flight/iris-visible-low.json) | 60.03 | 60.03 | 16.7 | 16.8 | 0 | All four · 60.03 |
| Iris Xe · Chromium | [Medium · 1080p](performance/flight/iris-visible-medium.json) | 60.03 | 60.03 | 16.7 | 16.8 | 0 | 124° · 60.02 |
| RTX 3080 · Edge | [Low · 720p](performance/flight/rtx-3080-low.json) | 55.10 | 55.15 | 18.7 | 19.2 | 0 | 304° · 55.07 |
| RTX 3080 · Edge | [Medium · 1080p](performance/flight/rtx-3080-medium.json) | 55.18 | 55.15 | 18.7 | 19.2 | 0 | 34° · 55.09 |

**Battery follow-up · 12 December 2026.** We rebuilt the Phase 1 revision and verified the original build hash, GPU, visible Chromium version and 720p drawing buffer. The laptop reported battery power and the balanced profile before and after the test. The three timed laps contained 804 intervals over 13.39 seconds. This brief check measures callback timing only. Battery life, sustained performance and running waves remain untested.

The [original yard in visible Edge](performance/winter/rtx-3080-original-1080p.json) also averaged 55.15 fps at 1080p. Its slowest section was 214° at 55.03 fps. The [720p reference](performance/winter/rtx-3080-original-720p.json) averaged 55.08 fps, with 34° and 214° tied at 55.07 fps. Neither visible reference had an interval above 50 ms.

| Headless Chromium on Iris Xe | Yard fps | 95th percentile | Worst | Over 50 ms | Slowest section in fps |
| --- | ---: | ---: | ---: | ---: | --- |
| [Low · 720p](performance/flight/iris-xe-low.json) | 60.00 | 16.8 | 16.8 | 0 | All four · 60.00 |
| [Medium · 1080p](performance/flight/iris-xe-medium.json) | 60.00 | 16.8 | 16.8 | 0 | 34°, 124°, 304° · 60.00 |
| [High · 1440p](performance/flight/iris-xe-high.json) | 60.00 | 16.8 | 16.8 | 0 | All four · 60.00 |
| [Ultra · 2160p](performance/flight/iris-xe-ultra.json) | 32.73 | 216.7 | 299.9 | 36 | 304° · 32.41 |

The headless [720p](performance/iris-xe-720p.json) and [1080p](performance/iris-xe-1080p.json) baselines averaged 60 fps at each bearing without long intervals. The laptop ran on battery for that baseline and on mains power for the headless flyover tests. Ultra missed the 60 fps stretch goal. All four bearings had nine long intervals each. **Start with Low on a laptop** and try Medium if turns stay smooth. High remains the prototype default.

**Before adding more scenery**, test Medium on a Windows display and browser delivering at least 60 callbacks per second on an empty page, and profile the 4K stalls. Recheck the older [HD 630](winter-yard.md#hardware-checks) on a higher refresh display before promising 30 fps there. A full wave will need [separate measurements](technical-design.md#performance-targets).

## Repeat the test

Use the [benchmark setup and GPU checks](performance-baseline.md#repeat-the-test) and [reference devices](performance-baseline.md#devices). All nine reports match [build ebe8d41](https://github.com/vip32/feldgrau/commit/ebe8d41784184e1f95ccfc3ae31d21bc7ddb71f7) with SHA-256 `09136c3b9e754667b44fb7cef17f2ef688c0bf899269688904091ff222a243a1`.

- The laptop used Chromium 159, Iris Xe, the performance profile on mains or balanced on battery, and a 1920 × 1200 display at approximately 60 Hz. For visible tests we passed `--force-device-scale-factor=1` to Chromium via a temporary `CHROMIUM_PATH` wrapper. Without it, fractional desktop scaling gave a 1279 × 719 buffer and the runner rejected the run. The operating system settings stayed unchanged.
- The desktop used Windows 11 Pro build 26300, Edge 158, RTX 3080 with driver 621.24 and a 2560 × 1440 display reporting 59 Hz. We selected the adapter for the browser process and verified its WebGL renderer.

After `npm ci` and `npm run build`, run one preset at a time. These examples use a POSIX shell. On Windows set `$env:BENCHMARK_VISIBLE = '1'` in PowerShell before running the visible tests. Save each result before repeating the same preset.

```sh
npm run benchmark -- low
npm run benchmark -- medium
npm run benchmark -- high
npm run benchmark -- ultra
BENCHMARK_VISIBLE=1 npm run benchmark -- low
BENCHMARK_VISIBLE=1 npm run benchmark -- medium
```

The [runner](../tools/benchmark/run.mjs) measures 120 empty-page intervals in visible windows, waits for dusk, warms up once and records three laps per preset. The [camera route](../tools/benchmark/camera.mjs) starts a fresh pass each lap with audio muted. The pass stayed active for every measured interval, including time approaching from outside the view. The runner captures each untimed stop near 4.25 seconds into a new pass. All 27 timed laps were checked against the raw intervals and per-bearing summaries.
