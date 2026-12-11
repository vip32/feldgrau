# Technical design

[Overview](../README.md) · [Roadmap](roadmap.md) · [Pilot mission](the-last-train.md)

**[Phase 1](decisions.md#phase-1-prototype-review) · Tasks 1.1–1.3** · The interactive yard uses Babylon.js, TypeScript in strict mode, Vite and WebGL 2. [Run the demo](../README.md#run-the-demo-locally) to review camera movement and selection. [Task 1.4](roadmap.md#phase-1) will establish a performance baseline on two reference devices.

## How the yard works

[Startup](../src/main.ts) creates the [Babylon.js](https://www.babylonjs.com/specifications/) scene and connects the controls. The renderer requires [WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext). A startup failure displays a German error message and a retry button.

- **Scene.** [The renderer](../src/presentation/scene.ts) builds the train, rails, static ruins and buildings from simple geometry. It generates a snow texture and bakes shadows at startup. The four selectable buildings have separate meshes. Babylon.js ignores the fixed scenery when checking which building the pointer hits.
- **Camera.** The [view calculations](../src/presentation/view.ts) keep the camera at a 36° downward angle. Orthographic projection keeps buildings at the same scale regardless of distance. Zoom ranges from 80% to 185%. Each turn changes the bearing by 90°. The controls honor the browser's reduced motion preference and stop requesting frames when the scene is idle.
- **Selection.** The [interface](../src/ui/panel.ts) projects the selected building's footprint and roof corners onto an SVG layer above the scene. The outline stays visible when another roof obscures part of the building. Photo mode hides the interface and outlines while retaining the elevated camera and its movement limits.

## Source guide

| Area | Current responsibility |
| --- | --- |
| [Content](../src/content/) | Site IDs, dimensions, positions and track locations in `yard.ts`. German player-facing text in `de.ts`. |
| [Simulation](../src/simulation/) | Cycle through sites in a fixed order independently of camera position, translated text and mesh geometry. |
| [Presentation](../src/presentation/) | Build the yard, shade materials, position the camera and identify the building under the pointer. |
| [Interface](../src/ui/) | Handle mouse and keyboard input, display the minimap, compass, selection, zoom and help. |
| [Tests](../tests/) | Check camera calculations and selection with Vitest. Exercise the built demo with Playwright. |

Use English identifiers, resource keys and diagnostics. Both the UI and tests can look up `de.buildings.workshop` in the [localization resource](../src/content/de.ts) without embedding a German label in the source.

## Automated checks

Follow the [build and test instructions](../README.md#build-and-test) from a clean checkout. The [GitHub Actions workflow](../.github/workflows/checks.yml) runs `npm run check` with Node.js 24. [Playwright](../playwright.config.ts) starts Vite's production preview on port 4173 and uses headless Chromium at 1280 × 720. One test runs at 1024 × 640 with 125% display scaling. It saves screenshots of failures in `test-results/`. These browser checks use software rendering and reduced motion. Frame rates on a laptop require a separate hardware test.

## GitHub Pages

The [public demo](https://vip32.github.io/feldgrau/) uses GitHub Actions as its Pages publishing source. On pushes to `main`, the [workflow](../.github/workflows/checks.yml) uploads the same `dist/` directory that passed `npm run check` and deploys it to the `github-pages` environment. Pull requests run the checks without publishing.

[Vite](../vite.config.ts) builds with a relative base of `./` so scripts, styles, fonts and the favicon load under `/feldgrau/` and at the local server root. [Playwright](../playwright.config.ts) serves the build under `/feldgrau/` to catch broken asset paths before deployment.

## Proposed mission architecture

For later phases, keep rules in TypeScript and give Babylon.js responsibility for animation and spatial audio. Use validated mission data for routes, waves and prices. Keep campaign decisions and unlocks separate for each timeline. Group saves, offline loading and measurements in a platform layer. Evaluate the [Babylon.js Editor](https://editor.babylonjs.com/documentation) for visual building placement and [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) as a possible enhancement. Retain the WebGL 2 baseline.

### Booking a carriage

The interface sends a booking request. The simulation checks the deadline, budget and free space together. On success it records the new state and announces the booking. The HUD updates the count and the scene displays the carriage. The booking stays valid if the model loads late. A rejected request leaves all counters unchanged.

The simulation uses fixed time steps. Faster speeds multiply the number of steps. Pause stops them. Rendering interpolates between states. Save the random seed for events. With the same inputs and rules version, a saved scenario should produce the same result at 30 and 60 frames per second.

For the [Stuka event](the-last-train.md#thirty-seconds), the simulation opens the message when the wave 4 delivery clock crosses 80 seconds. Stop any remaining steps for that frame. Save the pending or resolved reply, prior speed, arrival time and crew status. Apply the cost and schedule change together exactly once. Camera position, animation completion and audio playback have no effect on the event.

### Graphics and storage

Export Blender models as GLB with multiple levels of detail. Evaluate KTX2 for suitable textures. Draw repeated static features such as windows and rail ties in spatial groups. With [thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances/) visibility applies to the whole group. Handle moving or frequently replaced objects separately.

The concept PNGs belong to the documentation. Do not download them automatically at runtime. Check licensing and then technical suitability for every production asset. Potential sources include freely licensed models, original models, procedural components, original concept art and cleared archival images. Obtain approval before buying commercial packs. Evaluate Git LFS for large, frequently edited source files before production.

## Performance targets

These are unverified test goals. Resolution refers to the 3D scene. Text and controls must stay sharp when internal rendering resolution drops.

| Preset | Target | Shadows and fog | Particle density | Texture guideline |
| --- | --- | --- | --- | --- |
| Low | 720p, 30 fps on integrated graphics | Baked lighting, simple shadows and distance fog | 25% | 512 px |
| Medium | 1080p, 60 fps | Medium shadows and layered fog | 50% | 1,024 px |
| High | 1440p, 60 fps | Dynamic lighting and optional volumetric fog | 100% | 2,048 px |
| Ultra | 2160p, 60 fps as a stretch goal | Higher shadow resolution and improved reflections | 100% | 4,096 px where useful |

Adjust reflections, ambient occlusion, light scattering, shadow resolution and particles first. Test dynamic resolution especially on Low and Medium. The [Scene Optimizer](https://doc.babylonjs.com/features/featuresDeepDive/scene/sceneOptimizer/) may help. Automated adjustments must preserve every gameplay object, route and rule.

**Benchmark procedure.** Repeat the same full wave at dusk in falling snow on a laptop and a desktop. Check four views, both zoom limits, 1× and 3×. Record hardware, operating system, browser, driver, resolution, preset and revision. Measure load time, frame rate, 95th percentile frame time, memory and visible stalls. Separate cold and warm cache runs. A 30 fps frame budget is about 33.3 ms. At 60 fps it is about 16.7 ms.

## Saves, distribution and verification

- Store versioned local saves in IndexedDB. Autosave between waves and validate file imports and exports. Preserve the last readable save after a corrupt import. Test Ironman and recovery after browser interruption separately.
- Use [Vite](https://vite.dev/guide/build) to build a static site. Offer an optional Docker container for self-hosting and later an installable progressive web app. Only fully cached chapters should be available offline. No sign-in or mandatory backend.
- Use Vitest for simulation, economy, time controls and save formats. Use Playwright for German UI behavior, keyboard input, selection, subtitles, saving and resuming. Measure real hardware performance separately.
- Evaluate a dedicated mission editor once the first reusable mission data set exists.
