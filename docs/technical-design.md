# Technical design

[Overview](../README.md) · [Roadmap](roadmap.md) · [Pilot mission](the-last-train.md)

**[Approved for Phase 1](decisions.md#phase-1-prototype-review) · 11 December 2026** · Babylon.js, TypeScript in strict mode, Vite and WebGL 2. The first technical test should establish whether the freight yard runs smoothly and remains readable on integrated graphics. [Task 1.1](roadmap.md#phase-1) covers package selection, setup and reproducible checks. The layout and additional tools below remain proposals.

## Engine responsibilities

[Babylon.js](https://www.babylonjs.com/specifications/) handles the 3D scene, camera, object selection, lighting, animation and sound. FELDGRAU needs efficient rendering of repeated building components and lighting that scales across hardware. The optional [Babylon.js Editor](https://editor.babylonjs.com/documentation) offers visual building placement. Keep game rules in TypeScript. Use the first station to evaluate whether the editor speeds up scene design.

[WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext) is the graphics baseline. [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) remains a possible later enhancement. The full mission should run on WebGL 2. Show a clear German message if the browser lacks support.

## Proposed repository layout

These are planned areas for implementation. The current repository contains only artwork and documentation.

| Area | Responsibilities | Test question |
| --- | --- | --- |
| `src/simulation/` | Time, orders, budget, routes, waves, experience and results | Can a session run again without graphics? |
| `src/campaign/` | Chapters, territory, decisions and unlocks | Do both timelines and their saves stay separate? |
| `src/presentation/` | Babylon.js, camera, models, weather and spatial audio | Do lower settings change only presentation? |
| `src/ui/` | HTML, CSS, keyboard, mouse, dossiers, HUD and subtitles | Can a player finish a mission without sound? |
| `src/platform/` | Loading, offline support, saves, export and measurements | Can a saved game survive an update? |
| `content/` | Validated JSON for chapters, missions, player text, groups and prices | Can a designer change a wave without touching the engine? |
| `assets/` | Models, textures, audio and provenance | Does every production asset have a source and cleared rights? |
| `tests/` | Rule tests, saved scenarios and browser tests | Do tests cover both choices for the last carriage? |

Use English identifiers, resource keys and diagnostics. Keep German player-facing values in game content and localization resources, separate from executable code. For example, the interface can request the English key `station.bookCarriage` and render the corresponding German label. A test can look up the same key without embedding a German sentence in its source.

## Booking a carriage

The interface sends a booking request. The simulation checks the deadline, budget and free space together. On success it records the new state and announces the booking. The HUD updates the count and the scene displays the carriage. The booking stays valid if the model loads late. A rejected request leaves all counters unchanged.

The simulation uses fixed time steps. Faster speeds multiply the number of steps. Pause stops them. Rendering interpolates between states. Save the random seed for events. With the same inputs and rules version, a saved scenario should produce the same result at 30 and 60 frames per second.

For the [Stuka event](the-last-train.md#thirty-seconds), the simulation opens the message when the wave 4 delivery clock crosses 80 seconds. Stop any remaining steps for that frame. Save the pending or resolved reply, prior speed, arrival time and crew status. Apply the cost and schedule change together exactly once. Camera position, animation completion and audio playback have no effect on the event.

## Graphics and storage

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
