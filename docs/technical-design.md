# Technical design

[Overview](../README.md) · [Architecture and diagrams](architecture.md) · [Roadmap](roadmap.md) · [Pilot mission](the-last-train.md)

The [architecture guide](architecture.md) explains the working browser demo through the [station refinement](station-review.md) after task 4.1, including [chapter entry](architecture.md#chapter-entry), [mission time and orders](architecture.md#playing-a-mission) and [checkpoint replay](architecture.md#checkpoint-replay). This document describes the proposed mission systems, graphics targets and tests for later phases. The [decision log](decisions.md) records which choices the owner has approved.

## How the yard works

Start with the [runtime map](architecture.md#runtime-map), then follow [startup](architecture.md#startup), [3D scene construction](architecture.md#building-the-yard) and [a building selection](architecture.md#selecting-a-building). The [winter yard](winter-yard.md) animates snow, steam and the changing light independently of camera movement. The mission clock advances separately. The [wave camera and departure](architecture.md#wave-and-departure-cues) consume visible frame time. Hiding the HUD with Tab keeps the mission live. Drawing stops when the mission, effects and camera are all still.

## Source guide

Use the [state ownership table](architecture.md#who-owns-the-state) to find a module and the [change guide](architecture.md#change-guide) to see what else a change affects.

## Automated checks

The [test instructions](../README.md#build-and-test) explain how to run the suite. The [verification table](architecture.md#verification) separates automated interaction checks from [measurements on real hardware](performance-baseline.md).

## GitHub Pages

[Open the yard](https://vip32.github.io/feldgrau/) or follow the [build and delivery diagram](architecture.md#build-and-delivery) from a commit through testing to publication. Pull requests run checks. Only successful pushes to `main` publish the tested build.

## Proposed mission architecture

The [story mission](pilot-review.md) already implements the schedule, prices, movement, outcomes and checkpoints. It uses Babylon.js for rendering and [Web Audio for the pass](architecture.md#the-flyover-and-mission-preview). The [validated definition](../src/content/mission.ts) sets story deadlines. The [site plan](../src/content/field.ts) shares positions with the renderer. Keep campaign decisions and unlocks separate for each timeline. Group saves, offline loading and measurements in a platform layer. Evaluate the [Babylon.js Editor](https://editor.babylonjs.com/documentation) for visual building placement and [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) as a possible enhancement. Retain the WebGL 2 baseline.

### Combat budget

[The yard simulation](architecture.md#rail-yard-combat) owns combat, including interruptions, delayed effects and removals. Render five figures per squad through shared instance buffers. Sample the next five seconds of arrivals for the extended roads, fog and distant sound. Only admitted groups participate in play. Keep impact effects in one bounded batch. Use the same event IDs for the optional Web Audio mix. Keep warning shapes, order previews and the mission clock available at every preset. The [mixed-wave test](mixed-playtest.md#laptop-check) exercises the final wave, sound, vehicles, hostile flights and a player support call. The [runtime diagram](architecture.md#mixed-waves-and-hostile-flights) shows the separate clocks and owners.

### Booking a carriage

The interface sends a booking request. The simulation checks the deadline, budget and free space together. On success it records the new state and announces the booking. The HUD updates the count. The renderer adds green cases to the platform on arrival. The later carriage decision moves either passengers or archive boxes onto the train. The booking stays valid if the model loads late. A rejected request leaves all counters unchanged.

### Mission time and radio decisions

The current simulation advances in 50 ms steps. Faster speeds multiply the number of steps. Pause stops them. The renderer normally shows the latest committed step. A [wave ending](architecture.md#wave-and-departure-cues) slows the clock input and samples animation ages between steps. Commands and saves stay on whole ticks. The [replay tests](../tests/unit/session.test.ts) compare outcomes, balances and checkpoint strings at 30 and 60 frames per second. Continuous interpolation of moving groups remains a possible improvement.

For the [wave 4 radio choice](the-last-train.md#thirty-seconds), the local delivery countdown triggers the pause. Stop any remaining steps in that frame so a player at triple speed sees the same decision as a player at normal speed.

```mermaid
stateDiagram-v2
    state "On schedule" as OnTime
    [*] --> Approaching
    Approaching --> Paused: 80 seconds remaining
    Paused --> OnTime: Confirm free reply
    Paused --> Delayed: Spend one available point
    OnTime --> Confirmed: 80 s without electricians
    Delayed --> Confirmed: 110 s with electricians
    Confirmed --> [*]: Restore prior speed
```

The [version 9 command log](architecture.md#checkpoint-replay) restores the pending or resolved reply, speed, arrival time and crew status by replay. The checkpoint includes difficulty, route seed, selected training bonus and returning site. Versions 5–8 keep their original difficulty curve and site rules until restart. Version 9 adds the eastern post and water tower bonuses. The replay derives the wave and route of each breach and the locations of discarded equipment from the existing log. Version 5 checkpoints retain their original history and use ground cover on resume. Versions 5 and 6 keep their original spacing through any wave already in progress. Earlier formats require a fresh start because the schedule changed. Local best and last station scores have a separate key per difficulty, balance revision and training state. A second local key holds the optional next-run reward. A pending decision must reopen paused. A resolved decision must restore its result without charging again. Apply the cost and schedule change together exactly once. Only the local delivery changes. Dusk, later waves and the final departure keep their original schedules. Camera position, animation and audio playback have no effect on the decision.

### Graphics and storage

The prototype builds original meshes and materials in the browser. For future Blender assets, export models as GLB with multiple levels of detail. Evaluate KTX2 for suitable textures. Draw repeated static features such as windows and rail ties in spatial groups. With [thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances/) visibility applies to the whole group. Handle moving or frequently replaced objects separately.

The concept PNGs belong to the documentation. The title, personnel study, [bunker and map](concepts/README.md#command-room-assets) have [separate WebP copies](concepts/README.md#opening-assets) for the interface. The full PNGs stay out of the browser build. Check licensing and then technical suitability for every production asset. Potential sources include freely licensed models, original models, procedural components, original concept art and cleared archival images. Obtain approval before buying commercial packs. Evaluate Git LFS for large, frequently edited source files before production.

## Performance targets

The table lists design targets. See the [implemented budgets](architecture.md#graphics-presets) for exact settings. Resolution refers to the 3D scene. Text and controls must stay sharp when internal rendering resolution drops.

| Preset | Target | Shadows and fog | Particle density | Texture guideline |
| --- | --- | --- | --- | --- |
| Low | 720p, 30 fps on integrated graphics | Baked lighting, simple shadows and distance fog | 25% | 512 px |
| Medium | 1080p, 60 fps | Medium shadows and layered fog | 50% | 1,024 px |
| High | 1440p, 60 fps | Dynamic lighting and optional volumetric fog | 100% | 2,048 px |
| Ultra | 2160p, 60 fps as a stretch goal | Higher shadow resolution and improved reflections | 100% | 4,096 px where useful |

Adjust reflections, ambient occlusion, light scattering, shadow resolution and particles first. Test dynamic resolution especially on Low and Medium. The [Scene Optimizer](https://doc.babylonjs.com/features/featuresDeepDive/scene/sceneOptimizer/) may help. Automated adjustments must preserve every gameplay object, route and rule.

**Prototype baseline.** [Task 1.4](performance-baseline.md) measured the static yard at both resolutions. The Iris Xe laptop reached 60 fps at 720p. Edge on the RTX 3080 averaged 55.12 fps at 1080p. The HD 630 desktop showed repeated stalls. [Task 1.5](winter-yard.md#hardware-checks) adds visible browser measurements and a review of the winter yard. [Task 1.8](flyover-review.md) compares all four presets at dusk during a flyover. It records the slowest view, long frames, selection visibility and remaining hardware checks.

**[Original pilot results](pilot-review.md#hardware-results).** The Iris Xe laptop met the Low target. The HD 630 desktop missed Medium, with the largest cost at the 214° close view. Low improved average throughput there but left visible stalls. The RTX 3080 still needs a mission run.

**[Full-wave measurement](pilot-review.md#repeat-the-measurement).** For task 3.7, repeat the same full wave at dusk in falling snow on a laptop and a desktop. Check four views, both zoom limits, 1× and 3×. Record hardware, operating system, browser, driver, resolution, preset and revision. Measure load time, frame rate, 95th percentile frame time, memory and visible stalls. Separate cold and warm cache runs. A 30 fps frame budget is about 33.3 ms. At 60 fps it is about 16.7 ms.

**[Station archive](performance/unit-archive.md).** Use the same browser and hardware for the current and preserved finales. Count rendered frames during orbit and projection. Measure time to the first model and to three finished plates separately. A static subject with no animation should stop drawing. Check scene and listener disposal as well as heap size after repeated visits. The shared canvas occupies a smaller part of the 720p page while the desk is open.

## Saves, distribution and verification

- The [local collection](architecture.md#unit-archive) belongs to this browser profile. Clearing the checkpoint or replaying an older attempt leaves discoveries intact.
- The pilot stores [one versioned checkpoint](architecture.md#checkpoint-replay) in local storage. For the campaign, evaluate IndexedDB for multiple saves. Autosave between waves and validate file imports and exports. Preserve the last readable save after a corrupt import. Test Ironman and recovery after browser interruption separately.
- Use [Vite](https://vite.dev/guide/build) to build a static site. Offer an optional Docker container for self-hosting and later an installable progressive web app. Only fully cached chapters should be available offline. No sign-in or mandatory backend.
- Use Vitest for simulation, economy, time controls and save formats. Use Playwright for German UI behavior, keyboard input, selection, subtitles, saving and resuming. Measure real hardware performance separately.
- Evaluate a dedicated mission editor once the first reusable mission data set exists.
