# Freight yard performance baseline

[Development plan](roadmap.md#phase-1) · [Graphics targets](technical-design.md#performance-targets) · [How the camera draws](architecture.md#frame-scheduling) · [Repeat the test](#repeat-the-test)

**Task 1.4 · 12 December 2026.** The Iris Xe laptop averaged **60 fps at 720p**, twice the Low target. At 1080p on the Windows desktop, Edge averaged **55.12 fps on the RTX 3080** and **37.95 fps on the integrated Radeon** it selected by default. Both results fell short of the Medium target.

The [Low and Medium targets](technical-design.md#performance-targets) are 30 fps at 1280 × 720 and 60 fps at 1920 × 1080. For this baseline the benchmark names chose only the resolution. All runs used the same scene, lighting and interface. [Task 1.8](flyover-review.md) repeats the route with graphics presets, moving steam, falling snow and aircraft.

## Results

Each link opens the original timing file, including the renderer, individual passes and every frame interval. Times are in milliseconds. The last column counts intervals strictly longer than 50 ms.

| Device and resolution | Frames | Mean fps | Median | 95th percentile | Worst | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Iris Xe · 720p](performance/iris-xe-720p.json) | 803 | 60.00 | 16.7 | 16.7 | 16.8 | 0 |
| [Iris Xe · 1080p](performance/iris-xe-1080p.json) | 799 | 60.00 | 16.7 | 16.8 | 16.8 | 0 |
| [RTX 3080 · 720p](performance/rtx-3080-720p.json) | 780 | 50.04 | 18.1 | 18.7 | 1,380.1 | 2 |
| [RTX 3080 · 1080p](performance/rtx-3080-1080p.json) | 780 | 55.12 | 18.1 | 18.7 | 19.4 | 0 |
| [Radeon · 720p](performance/radeon-720p.json) | 780 | 55.25 | 18.1 | 18.7 | 19.5 | 0 |
| [Radeon · 1080p](performance/radeon-1080p.json) | 716 | 37.95 | 18.5 | 37.0 | 56.0 | 25 |
| [HD 630 · 720p](performance/hd-630-720p.json) | 768 | 55.06 | 16.7 | 16.8 | 200.0 | 7 |
| [HD 630 · 1080p](performance/hd-630-1080p.json) | 686 | 23.59 | 16.7 | 399.9 | 533.3 | 42 |

**Windows desktop.** The RTX 3080 averaged 55.08, 55.13 and 55.16 fps over three 1080p laps. Its slowest section started at 304° and averaged 54.92 fps. At 720p the first two laps averaged 55.19 and 55.20 fps. During the third lap, zooming out at 34° produced intervals of 1,380.1 and 110.2 ms. Both remain in the average. Their cause is unknown.

The Radeon dropped from 55.25 to 37.95 fps as resolution increased. Its slowest 1080p section also started at 304° and averaged 37.28 fps. At 720p every interval was below 20 ms.

**Older desktop.** At 1080p on the HD 630, 42 long intervals accounted for 18.35 of the 29.08 measured seconds. They occurred during both zooms and turns. The three laps averaged 22.92, 22.98 and 24.95 fps. The slowest section started at 214° and included the zoom and the following turn (22.75 fps). The single longest pause occurred during the turn from 124°. At 720p all seven pauses above 50 ms occurred during turns.

**Follow-up for task 1.5.** The [winter yard review](winter-yard.md#hardware-checks) compares the original yard with an empty page in visible browsers and describes the HD 630 traces. The old headless results above remain the reference for that mode.

## Devices

| Role | Hardware | Software and run conditions |
| --- | --- | --- |
| Low reference | ThinkPad X1 Carbon Gen 9, Core i7-1165G7, Intel Iris Xe, 31.1 GiB usable RAM | Chromium 159.0.8154.58, Mesa 26.3.1-3, on battery with the balanced power profile |
| Medium reference | Ryzen 9 9900X, NVIDIA GeForce RTX 3080, 61.6 GiB usable RAM | Windows 11 Pro 26H2 build 26300.10248, Edge 158.0.4370.61, Direct3D 11, NVIDIA driver 32.0.16.2124 |
| Windows default | Ryzen 9 9900X, AMD Radeon Graphics, 61.6 GiB usable RAM | Windows 11 Pro 26H2 build 26300.10248, Edge 158.0.4370.61, Direct3D 11, AMD driver 32.0.13018.6 |
| Older desktop | Core i5-7600K, Intel HD Graphics 630, 15.5 GiB usable RAM | Chromium 159.0.8154.58, Mesa 26.3.1-3, mains power with desktop applications open |

These four configurations cover three physical machines. The two Windows rows use the same desktop. Both Intel systems ran Omarchy 4.6.1, Linux 7.3.6-17-omarchy, with ANGLE using OpenGL. The runner checked the WebGL 2 drawing buffer and unmasked renderer on each run. Operating system, graphics driver, power state and other applications can all affect timing.

## Screenshots

Open a capture at its native resolution to inspect the controls and the outline around the workshop. The wide view shows the train, water tower and track layout. After the first turn the close view puts the workshop beside the locomotive. Both views keep the camera elevated.

| Device | 34° at 80% zoom | 124° at 185% zoom |
| --- | --- | --- |
| Iris Xe · 720p | [![Wide yard at 720p](performance/iris-xe-720p-wide.jpg)](performance/iris-xe-720p-wide.jpg) | [![Workshop at 720p](performance/iris-xe-720p-close.jpg)](performance/iris-xe-720p-close.jpg) |
| RTX 3080 · 1080p | [![Wide yard on the RTX 3080](performance/rtx-3080-1080p-wide.jpg)](performance/rtx-3080-1080p-wide.jpg) | [![Workshop on the RTX 3080](performance/rtx-3080-1080p-close.jpg)](performance/rtx-3080-1080p-close.jpg) |
| Radeon · 1080p | [![Wide yard in Edge](performance/radeon-1080p-wide.jpg)](performance/radeon-1080p-wide.jpg) | [![Workshop in Edge](performance/radeon-1080p-close.jpg)](performance/radeon-1080p-close.jpg) |
| HD 630 · 1080p | [![Wide yard at 1080p](performance/hd-630-1080p-wide.jpg)](performance/hd-630-1080p-wide.jpg) | [![Workshop at 1080p](performance/hd-630-1080p-close.jpg)](performance/hd-630-1080p-close.jpg) |

## Repeat the test

Use the [local setup](../README.md#run-the-demo-locally) with Node.js 24 and a hardware-accelerated Chromium browser. Run one resolution at a time. To reproduce the original scene and runner together, use [revision 4bc0e49](https://github.com/vip32/feldgrau/commit/4bc0e49c0bffd6982ca3b753801e8b10ba91259d). Running these commands on the current branch measures the latest yard.

```sh
npm ci
npm run build
npm run benchmark -- low
npm run benchmark -- medium
```

The [runner](../tools/benchmark/run.mjs) uses the system Chromium on Linux and Microsoft Edge on Windows. Set `CHROMIUM_PATH` to an installed Chromium executable to override the default. By default it runs headless with GPU acceleration and normal animations. The updated runner also supports [visible windows](winter-yard.md#hardware-checks). It rejects common software renderers, missing renderer information and incorrect buffer sizes. Check the printed GPU name before accepting a result.

**Multiple GPUs.** For a specific GPU, set `BENCHMARK_RENDERER` to part of its name. The runner stops if the WebGL renderer does not match. On Windows you can also set `BENCHMARK_ADAPTER_LUID` to the adapter's current [high and low decimal values](https://chromium.googlesource.com/chromium/src/+/master/content/browser/gpu/gpu_data_manager_impl_private.cc) separated by a comma. This supplies a [browser launch option](https://chromium.googlesource.com/chromium/src/+/main/ui/gl/gl_switches.cc) for this run only. The report records the selected renderer and omits the local identifier.

To repeat the dedicated GPU test, open a fresh PowerShell session in the project directory. List the adapter IDs from Windows performance counters and try one ID at a time. If the renderer check fails, try the next ID. Close the session after testing to clear the overrides.

```powershell
Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory |
  ForEach-Object {
    if ($_.Name -match 'luid_0x([0-9a-f]+)_0x([0-9a-f]+)') {
      '{0},{1}' -f [Convert]::ToInt32($Matches[1], 16), [Convert]::ToUInt32($Matches[2], 16)
    }
  } | Sort-Object -Unique
$env:BENCHMARK_RENDERER = 'RTX 3080'
$env:BENCHMARK_ADAPTER_LUID = Read-Host 'Adapter ID in high,low format'
npm run benchmark -- medium
```

The current runner selects a real preset, starts a flyover on each lap and writes `frames.json`, `wide.jpg` and `close.jpg` under `benchmark-results/flyover/<preset>/`. The original runner wrote directly under `benchmark-results/low/` or `benchmark-results/medium/`. Use the runner from the corresponding revision for archived builds. Save these before repeating the same resolution. Record the driver version and power conditions alongside the files. The benchmark runs separately from [the automated tests](architecture.md#verification).

**Build identity.** The measured game came from [49b503e](https://github.com/vip32/feldgrau/commit/49b503e4a24bc54dabd21c703050553f6e96902f). The benchmark was added separately. For an exact comparison, copy one production build to all machines. The runner hashes the sorted relative paths in `dist/`, each followed by a zero byte and the file contents. All baseline runs used SHA-256 `d0e7c8188b65aafd9bc38c24cab3aec813de0bc7bbb90f1bc3ba92c85cc9cc8e`. For a copied build outside Git, set `BENCHMARK_REVISION` to the full commit hash of its source.

## What one lap measures

1. Reset the camera, select the workshop and zoom out to 80%. Keep the interface visible, with one device pixel per CSS pixel.
2. At 34°, 124°, 214° and 304°, aim at the centre of the workshop outline. Send 24 wheel inputs of −25 pixels to reach 185%, then 24 of +25 pixels to return to 80%. Each input gets its own frame. Zooming off centre also moves the view.
3. After each zoom cycle, turn right using the normal 300 ms camera animation. Wait for the compass to reach the next bearing. The number of frames in a turn depends on browser scheduling.
4. Discard one warm-up lap. Record three more, excluding resets and idle time. Capture both screenshots after timing ends.

The [route](../tools/benchmark/camera.mjs) checks that the workshop outline changes with each sampled view. The [statistics](../tools/benchmark/stats.mjs) pool the intervals between successive browser animation callbacks. Mean fps equals the number of intervals divided by their total duration in seconds. The 95th percentile is the value at rank `ceil(0.95 × count)` in ascending order.

These intervals measure how often the browser advanced the view. They cannot establish GPU render time, frames actually displayed by a monitor or spare capacity above the browser's cadence. Repeat the route on the detailed yard and test an entire wave once the simulation exists.
