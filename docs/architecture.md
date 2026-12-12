# FELDGRAU architecture

[Open the demo](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Technical design](technical-design.md) · [Roadmap](roadmap.md)

**Phase 2 through task 2.1 · 12 December 2026.** The demo lets you explore the [winter freight yard](winter-yard.md), select four buildings and watch the light change while snow falls and the locomotive vents steam. The [mission briefing](#mission-briefing) previews two possible endings. GitHub Pages serves the files. Everything else runs in the browser, and a reload returns you to the initial view. There is no game server, account, saved progress or mission clock.

**Start with the workshop.** Open the demo, press **1** to select the workshop and **E** to turn the yard. The building stays in the same place in the world. The camera moves and the interface draws a new outline. Follow that action through the code below.

| Question | Where to start |
| --- | --- |
| Which code owns each part of the demo? | [Runtime map](#runtime-map) |
| What sets the timetable, costs and reasons for defeat? | [Mission briefing](#mission-briefing) |
| What happens between opening the page and seeing the train? | [Startup](#startup) and [Building the yard](#building-the-yard) |
| Why can I switch to dusk while the steam is frozen? | [Snow, steam and dusk](#snow-steam-and-dusk) and [Frame scheduling](#frame-scheduling) |
| How do clicks, camera turns and outlines stay in sync? | [Selecting a building](#selecting-a-building), [Camera coordinates](#camera-coordinates) and [Frame scheduling](#frame-scheduling) |
| How does a change reach players? | [Build and delivery](#build-and-delivery) and [Verification](#verification) |
| Where should I make a change? | [Change guide](#change-guide) |
| Where will waves, time controls and saves fit? | [Planned mission architecture](#planned-mission-architecture) |

## Runtime map

The browser combines two layers. [Babylon.js](https://www.babylonjs.com/specifications/) draws the yard into a [WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext) **canvas**. Above it, ordinary HTML and SVG draw the controls, outlines and minimap. Both layers receive the same camera state. This lets the interface stay sharp when the scene renders at a different resolution.

Arrows show where data and commands travel. The scene and overlay share a view. Web Audio follows the same pair of aircraft.

```mermaid
flowchart TD
    Sites["Yard data"] --> Rules["Selection order"]
    Sites --> Scene["Babylon.js scene"]
    Input["Pointer and keyboard"] --> Controls["Controls and view state"]
    Rules -->|Next site| Controls
    Controls -->|View, weather time, preset and dusk| Scene
    Controls --> Flight["Flight poses"]
    Flight --> Scene
    Flight --> Sound["Web Audio"]
    Controls -->|Mute and pause| Sound
    Scene -->|Picked site| Controls
    Controls -->|View, selection and button states| Panel["Interface"]
    Mission["Short mission data"] --> Objective["Station rule"]
    Mission -->|Schedule and prices| Panel
    Panel -->|Condition at departure| Objective
    Objective -->|Result| Panel
    Text["German text"] --> Panel
    Scene --> Canvas["WebGL 2 canvas"]
    Panel --> Overlay["HTML and SVG overlay"]
```

### Who owns the state?

| Owner | Responsibility and lifetime |
| --- | --- |
| [Yard content](../src/content/yard.ts) | Defines the ordered `sites` array, track offsets and yard extent. Each site has an ID, X/Z position, width, depth and height. The renderer and interface refer to the same objects. |
| [Controls](../src/ui/controls.ts) | Hold the view, viewport size, selection, hover, drag and pending turn. Schedule frames and track weather time, pause state, target lighting and fade progress. Hold the pass origin, mute and caption choices. The workshop starts selected. |
| [Selection logic](../src/simulation/selection.ts) | `adjacentSite` computes the next or previous site, wrapping at either end. It stores no state. With no selection, moving forward chooses the first site and moving back chooses the last. |
| [Mission content](../src/content/mission.ts) | Defines the station points, cost per breach, departure deadline, wave timings, delivery, starting balances and prices. The module checks the definition once at load time. |
| [Mission rules](../src/simulation/mission.ts) | Define the TypeScript contract and validate the timetable and game values. A pure function returns the objective status for one time and condition reading. |
| [Mission interface](../src/ui/mission.ts) | Formats initial balances and mission times. The condition slider lives in the briefing dialog and keeps its value until reload. Order sheets share the same prices. |
| [View calculations](../src/presentation/view.ts) | Convert between world and screen coordinates. Pan, zoom and reveal return new views. These functions run without Babylon.js or a browser. |
| [Scene](../src/presentation/scene.ts) | Owns the engine, camera, meshes, textures, materials and mesh-to-site mapping. Caches the view, weather time and lighting of the last draw. |
| [Weather](../src/presentation/weather.ts) | Builds a transparent mesh and its shader material at startup. The scene supplies elapsed seconds, lighting and scale. The GPU computes the current position of each flake and puff. |
| [Interface](../src/ui/panel.ts) | Updates the atmosphere buttons and caches the previous site to avoid rebuilding its label and icon each frame. The overlay's `hidden` flag records photo mode. The dialog's `open` flag records help mode. |

The [German resource](../src/content/de.ts) maps English keys such as `de.buildings.workshop` to player-facing text. [Icons](../src/ui/icons.ts) use the same site IDs. A translated label can change without changing a selection or test. [CSS](../src/ui/style.css) handles the layout, keyboard focus, pointer feedback and locally bundled fonts.

## Startup

[The page](../index.html) provides a full-window canvas, an empty overlay and a loading status. [The entry point](../src/main.ts) sets the title and accessible canvas label, then waits for `makeYard`.

```mermaid
sequenceDiagram
    participant Page as Browser page
    participant Main as main.ts
    participant Yard as makeYard
    participant UI as controls
    Page->>Main: Load the entry module
    Main->>Main: Validate the bundled mission definition
    Main->>Page: Show loading status
    Main->>Yard: Initialize WebGL 2
    alt Scene ready
        Yard->>Yard: Build scene and compile all three materials
        Yard-->>Main: Return scene operations
        Main->>UI: Connect canvas and overlay
        UI->>Yard: Resize drawing buffer
        UI->>Page: Request first frame
        Main->>Page: Hide status and focus canvas
    else Initialization fails
        Yard-->>Main: Reject startup
        Main->>Page: Show error and retry button
    end
```

The renderer exposes five operations. `setQuality` replaces the snow and depth textures and updates the particle budget. `resize` updates the drawing buffer and invalidates the last frame. `render` takes the view, viewport size, weather time in seconds, a dusk value from 0 to 1 and the current aircraft poses. `pick` translates a screen position to a site or `null`. `onRestore` registers a callback for WebGL context restoration.

**Two recovery paths.** A startup exception produces an English console diagnostic and a German retry button that reloads the page. After successful startup, a restored graphics context uses the same resize handler as a window resize. It recalculates the viewport and requests a fresh frame. The input listeners are installed once per page.

## Building the yard

A **mesh** is a collection of triangles. [`Batch`](../src/presentation/geometry.ts) turns boxes, beams, cylinders and polygon faces into triangles, recording each face's direction, colour and surface type. It groups them according to what the player can select.

```mermaid
flowchart TD
    Models["Train, people, district and buildings"] --> Groups["Geometry batches"]
    Groups --> Bake["Bake surface heights"]
    Groups --> Meshes["Seven opaque meshes"]
    Ground["Ground plane"] --> Meshes
    Meshes --> Frag["Scenery shaders"]
    Bake -->|Shadow texture| Frag
    Snow["Snow, ruts and footprints"] -->|Ground texture| Frag
    Frag -->|Colour and depth| Blend["Depth test and blend"]
    Sources["Flakes, powder, steam and lights"] --> Air["One transparent mesh"]
    Air --> Weather["Weather shaders"]
    Clock["Weather time"] --> Wind["Wind speed and distance in the vertex shader"]
    Wind --> Weather
    Lighting["Daylight and lamp power"] --> Frag
    Lighting --> Weather
    Aircraft["Two bodies and two propellers"] -->|Pose and depth| Blend
    Aircraft -->|Shadow positions| Frag
    Weather --> Blend
    Blend --> Output["Canvas pixels"]
```

1. **Place the models.** [Railway](../src/presentation/railway.ts) builds the tracks, locomotive and wagons. [Winter figures](../src/presentation/figures.ts) adds the people and luggage to the railway batch. [District](../src/presentation/district.ts) places ruins, trees, poles, freight, lamps and a brazier. [Buildings](../src/presentation/buildings.ts) supplies the factory shells, sheds, depot, water tower and fixtures. Seeded variation keeps the layout stable across reloads.
2. **Prepare the lighting.** [Shadow baking](../src/presentation/shadows.ts) projects the model triangles into a square texture (2048 × 2048 on High). Red stores the highest surface seen from above. Green stores the height along the light direction. Heights use twelfths of a metre, so a byte can represent up to 21.25 m. Camera turns reuse this texture.
3. **Paint the ground.** [Snow generation](../src/presentation/snow.ts) draws a second texture at the same resolution in yard coordinates. Rails and building footprints guide the wear patterns. This texture stays fixed as flakes fall.
4. **Group the scenery.** The railway, district and ground each form one fixed mesh excluded from picking. The workshop, store, depot and tower each get a separate selectable mesh. The depot's platform belongs to its mesh. All seven share one material.
5. **Draw solid surfaces.** The [vertex shader](../src/presentation/yard.vert) projects vertices through the camera. The [fragment shader](../src/presentation/yard.frag) combines the material code and baked textures with weathered plaster, wood grain, snow cover and steel reflections. It lights surfaces near the lamps, brazier and headlamp. The concept images only serve as [visual references](concepts/README.md).
6. **Blend the atmosphere.** A transparent mesh carries snow, steam and light haze. It tests against the depth of the solid scenery so the roof can hide a flake behind it. The mesh never writes to the depth buffer or intercepts a click.

**A constraint for moving models.** The scenery uses frozen world matrices, baked shadows and vertex positions in world coordinates. Moving the train will require separating it from the rails and people, updating its shadow and moving the headlamp and steam sources with it.

### Snow, steam and dusk

The [weather builder](../src/presentation/weather.ts) allocates four vertices and two triangles per particle. Each set of four vertices shares a source position, effect type, starting phase and two seeded variations. The GPU reuses these buffers on every frame.

- **Wind.** The [weather vertex shader](../src/presentation/weather.vert) combines two oscillations with a steady crosswind. The distance curve always increases, so a fading gust slows the snow without pulling it backwards. Subtracting the distance at the birth of a puff from the current distance tells us how far the wind has carried the steam or powder. The GPU needs only the weather clock to reconstruct the motion.
- **Falling snow.** Each of up to 5,400 flakes has its own fall speed and sideways flutter. Projecting its velocity through the camera gives the angle and length of its streak on screen. Turning the camera preserves the direction of the wind relative to the tracks. Flakes fade near the edges of the yard before wrapping around.
- **Blowing powder.** Gusts lift up to 160 shallow patches of loose snow. Their corners sit at different depths so a wagon can hide part of a patch as it crosses the tracks. The [fragment shader](../src/presentation/weather.frag) breaks up the edges with two scales of noise. The ground texture and footprints stay fixed.
- **Steam and lights.** The stack plume and smaller wisps from the cylinders bend in the same wind. Three scales of noise give the steam uneven edges. The steam picks up the colour of the sky. Lamp haze stays at the fixtures. Both use rectangles facing the camera.
- **Lighting.** The scenery shader fades the directional sunlight and its cast shadows into blue skylight. The renderer raises lamp power smoothly between dusk values of 0.35 and 0.8. Both shaders receive that value so the station lamps, windows, pools of light and halos brighten together. The headlamp and brazier stay lit throughout. Changing the light reuses the baked shadows and existing meshes.
- **Independent controls.** **F** freezes or resumes the weather clock. **T** reverses the lighting transition from its current point, even when the weather is frozen. The opening starts 15% into a seven-second fade. Choosing a time with the button or keyboard switches to a 1.2-second full fade. A reversal covers only the remaining distance. The time button's `aria-pressed` reports the target and `aria-busy` reports whether the fade is underway.

These are presentation controls. A future mission can drive lighting from simulation events without letting a player change the delivery deadline by freezing the snow.

## The flyover and mission preview

The opening pass starts after 2.8 seconds of weather time. **G** restarts it from the current view and resumes the weather. The [route](../src/presentation/flight.ts) takes 9.5 seconds, with a crossing at 4.25 seconds. Each pass stores its initial view. Panning or rotating during the pass changes the player's view and the stereo image while the pair continues along its course. **F** also holds the radio cue. With reduced motion enabled at startup the pair is already paused overhead.

```mermaid
flowchart LR
    Clock["Weather seconds"] --> Age["Time since launch"]
    View["View at launch"] --> Path["Formation in yard coordinates"]
    Age --> Path
    Path --> Models["Movable miniatures and projected shadows"]
    Path --> Stereo["Pan, range and movement"]
    Camera["Current camera"] --> Stereo
    Stereo --> Mix["Two engine voices"]
    Age --> Caption["Optional two-line radio cue"]
    Pause["Pause or hide tab"] --> Stop["Stop both voices"]
```

- **Drawing.** Each [miniature](../src/presentation/aircraft.ts) has a movable body and a child propeller. The [flight renderer](../src/presentation/flyover.ts) sends their poses to Babylon.js. Its [vertex shader](../src/presentation/airframe.vert) rotates the normals with the model. The [material](../src/presentation/airframe.frag) lights paint and glass against the sky. The yard shader projects soft silhouettes on the scenery. Neither aircraft intercepts picking.
- **Sound.** **M** enables a [Web Audio mixer](../src/presentation/engineSound.ts) on a user gesture. Two sources share a synthesized loop with different pitches and starting offsets. Pan follows camera rotation, pitch follows approach and the mix softens with distance. Muting, pausing, leaving the tab or reaching the end releases the sources. Enabling sound late starts a new pass if motion is running. An unavailable device leaves the scene usable.
- **Interface.** The [mission interface](../src/ui/mission.ts) uses German text and starting values from the content modules. The chevrons represent command points. Focus or hover to read their full name. The three order buttons show proposed prices, and the objective opens the timetable. **U** controls a written radio cue between 2.25 and 9 seconds. It works muted. Recorded dialogue and the actual decision belong to Phase 3.

## Mission briefing

Press **B** or select the objective to open the [briefing](prototype/briefing.jpg). The [short playtest](three-wave-playtest.md) defines a station deadline and an earlier delivery. Both use whole seconds from mission start. The interface formats them as minutes and seconds. No timer runs during this preview.

```mermaid
flowchart TD
    Values["Authored mission data"] --> Check{"Valid schedule and values?"}
    Check -->|No| Reject["Reject definition with RangeError"]
    Check -->|Yes| Sheet["Show starting values, costs and timetable"]
    Sheet --> Preview["Player adjusts remaining points"]
    Preview --> Snapshot["Evaluate condition at scheduled departure"]
    Snapshot --> Failed{"Condition at or below threshold?"}
    Failed -->|Yes| Loss["Station lost"]
    Failed -->|No| Time{"Departure time reached?"}
    Time -->|Yes| Win["Train departed"]
    Time -->|No, future simulation| Hold["Still holding"]
    Win --> Result["Localized reason in the briefing"]
    Loss --> Result
```

- **Validate once.** [Mission data](../src/content/mission.ts) calls [`assertMission`](../src/simulation/mission.ts) when the module loads. TypeScript checks the fields. Runtime checks require whole game values, positive wave sizes and intervals, a working initial station and a viable delivery window. Each wave must finish entering before the next wave and before departure. The definition ships with the build. An invalid definition fails the tests and module load before WebGL startup.
- **Evaluate one instant.** `missionStatus` takes the definition, elapsed seconds and remaining station points. It returns `stationLost` as soon as the condition reaches the failure threshold, `departed` at or after the deadline if the station still works, or `holding` earlier. The future simulation must apply breaches first and stop on the first terminal result. The preview always supplies the departure time and can therefore show either ending immediately.
- **Keep the preview local.** [Controls](../src/ui/controls.ts) leave keyboard input with the open dialog, so **Home** and the arrow keys operate the slider. [The interface](../src/ui/mission.ts) announces a changed outcome through a status region. Camera, weather, flyover, selection and funds remain independent of the slider. [Briefing styles](../src/ui/briefing.css) allow the sheet to scroll in short windows and stack the timetable in narrow ones.

## Graphics presets

The monitor icon selects a [preset](../src/presentation/quality.ts) for this page session. High preserves the winter yard's original texture sizes and particle counts. Changing settings rebuilds the two maps from the same geometry and seed, releases the old textures and changes the weather mesh indices. Steam, lamp haze, both aircraft, selectable meshes and the DOM stay in place.

| Preset | Maximum 3D buffer | Map side in pixels | Shadow samples | Flakes and powder patches |
| --- | --- | ---: | ---: | ---: |
| Low | 1280 × 720 | 512 | 2 | 1,350 and 40 |
| Medium | 1920 × 1080 | 1,024 | 4 | 2,700 and 80 |
| High | 2560 × 1440 | 2,048 | 5 | 5,400 and 160 |
| Ultra | 3840 × 2160 | 4,096 | 8 | 5,400 and 160 |

Low uses simple aircraft shadows and distance fog. The other presets add a low mist layer and more detailed shadows. Ultra adds a highlight on steel. Resolution scales down to fit the selected envelope while retaining the canvas aspect ratio. The renderer never enlarges a smaller native buffer. Automatic quality adjustment and volumetric effects remain proposals in the [technical design](technical-design.md#performance-targets).

## Selecting a building

Press **Esc** to clear the initial selection, then click the workshop. The diagram follows a primary click with the overlay visible.

```mermaid
sequenceDiagram
    actor Player
    participant UI as Controls
    participant Scene as 3D scene
    participant Panel as Overlay
    Player->>UI: Release primary button
    UI->>Scene: pick at canvas coordinates
    Scene-->>UI: Nearest selectable site or null
    UI->>UI: Select and frame site
    UI->>UI: Request a frame
    UI->>Scene: Render current view
    UI->>Panel: Update outline, label and map
```

- **Pointer.** The canvas captures a press. Moving at least four CSS pixels starts a pan. Releasing after a drag leaves the selection alone. On a click, Babylon.js checks the selectable meshes and a miss clears the selection. Hover uses the same picking operation.
- **Keyboard and buttons.** Keys **1–4** index directly into `sites`. The previous and next buttons call `adjacentSite`. All paths converge on `showSite`. Keep the original site references because cycling and the selection counter use `sites.indexOf`.
- **Outline.** The panel projects approximate foundation, eave and roof corners and joins their outermost points into an SVG polygon. The outline stays visible through intervening scenery. Clicking still tests the 3D mesh, so an empty corner inside the outline can miss.
- **Modes.** Help captures shortcuts while open. Photo mode hides the overlay, clears hover and preserves the selection. The elevated camera still moves. Press **P**, **Esc** or click without dragging to restore the overlay.

## Camera coordinates

The camera uses **orthographic projection**. Two equal buildings appear the same size at the same zoom, even if one is farther away. The [scene camera](../src/presentation/scene.ts) and [screen projection](../src/presentation/view.ts) must agree for the outline to follow a roof.

| Space | Convention |
| --- | --- |
| Yard | Metres. Tracks run along X, Z spans the ground across the tracks and Y is height. The textured yard spans 160 m. The camera targets a point 1 m above ground and clamps its X and Z coordinates independently to ±18 m. |
| View | `x` and `z` locate the target. Bearing is `34° + 90° × turn`. A fractional `turn` represents a turn in progress. Downward pitch stays at 36°. Zoom ranges from 0.8 to 1.85. |
| Interface | CSS pixels from the top left. The scale in pixels per metre before foreshortening is `min(width / 68, height / 43) × zoom`. The canvas fills the window, so pointer coordinates currently need no offset. |
| WebGL | The drawing buffer uses the smallest of the device pixel ratio and the two [preset limits](#graphics-presets) divided by the respective CSS dimensions. The SVG and text keep their CSS dimensions regardless of this cap. |

**Worked example.** At 1280 × 720 and 100% zoom, the scale is 16.74 CSS pixels per metre. The workshop sits at X = 10, Z = −14. Its midpoint is 2.35 m above ground. From the home view, `project` puts that point near pixel (910, 401). After **E**, the bearing is 124° and `reveal` also shifts the camera target to leave room for the controls. The same midpoint lands near (741, 218).

[The minimap](../src/ui/map.ts) draws a 100 × 72 m schematic with Z pointing up. Its rotated rectangle represents the visible ground. The rectangle's centre is offset from the camera target because the camera looks through a point 1 m above the ground. Clicking the map converts its local coordinates back into a bounded camera target.

**Why a selection can leave the screen.** A visible selection influences the framing on turns and keyboard or toolbar zoom. Wheel zoom keeps the cursor's ground point anchored where the pan limits allow. When zooming in over the selected building, the camera also keeps the roof clear of the resource strip and the two-line radio cue. Free panning can also move the selection off screen. **Space** brings it back into view.

## Frame scheduling

The [controls](../src/ui/controls.ts) share a single pending `requestAnimationFrame` callback between input, camera turns, lighting and weather. Input and camera turns get the next available frame. When only the atmosphere is changing, the callback waits for at least 32 ms between draws, about 30 draws per second on a 60 Hz display.

```mermaid
flowchart TD
    Event["Input, resize, restore or tab shown"] --> Queue["Request one frame"]
    Queue --> Due{"Input, turn or 32 ms elapsed?"}
    Due -->|No| Queue
    Due -->|Yes| Step["Advance turn, light and active weather"]
    Step --> Dirty{"View or atmosphere changed?"}
    Dirty -->|Yes| Render["Draw 3D scene"]
    Dirty -->|No| Panel["Refresh overlay if needed"]
    Render --> Panel
    Panel --> More{"Turning, fading or weather running?"}
    More -->|Yes| Queue
    More -->|No| Idle["Wait for another event"]
```

- **Camera.** A turn eases the target and bearing over 300 ms. A new turn builds on the pending destination. The renderer recomputes the camera and particle scale when `x`, `z`, `turn` or `zoom` changes, on the first frame and after a resize.
- **Redraws.** A change to weather time or lighting redraws the scene even if the camera stays still. Weather alone leaves the selection, minimap and camera controls untouched. When the view, time and lighting all match the previous draw, an interface update can reuse the existing 3D image.
- **Pauses.** With weather frozen and no turn or fade in progress, scheduling stops until the next event. Hiding the tab cancels the pending callback and resets the time reference. The weather and fade advance by at most 100 ms per draw to avoid large jumps after a stall.
- **Reduced motion.** The demo opens at dusk with the weather frozen. Turning and switching the light are immediate. Players can still resume snow and steam. A single media query change handler updates the preference for all three effects together. Enabling reduced motion during a turn or fade settles it at its destination and freezes the weather.

### Measuring camera movement

The [benchmark runner](../tools/benchmark/run.mjs) uses Playwright to load the production files from disk and check the WebGL renderer and drawing buffer. It runs separately from GitHub Actions. It selects the named preset, waits for dusk and starts a fresh pass for each lap. The report counts frames within the pass, including approach and departure outside the visible frame. Untimed screenshots restart the pass after framing and pause near the crossing. The [camera route](../tools/benchmark/camera.mjs) sends ordinary keyboard and wheel events to the game. It checks the projected workshop outline after each draw and reads the compass to detect the end of each animated turn.

```mermaid
flowchart TD
    Browser{"Visible browser?"} -->|Yes| Empty["Measure empty page"]
    Browser -->|No| Build["Load local build"]
    Empty --> Build
    Build --> Check["Select preset and check GPU and resolution"]
    Check --> Warm["Wait for dusk and run one warm-up lap"]
    Warm --> Laps["Three timed laps with flyovers"]
    Laps --> Stats["Pool frame intervals by bearing and overall"]
    Stats --> Save["Local JSON and two untimed captures"]
```

Set `BENCHMARK_VISIBLE=1` to open a browser window and measure 120 empty-page frame intervals before loading the game. This gives a reference for the browser's own callback rate on that display. The default headless run skips that step. Compare like browser modes, GPUs and resolutions when reading the [original baseline](performance-baseline.md), [winter yard review](winter-yard.md) and [flyover results](flyover-review.md).

The [statistics module](../tools/benchmark/stats.mjs) summarizes intervals between browser animation callbacks. These intervals include time spent waiting for the browser to schedule the next frame. Measuring GPU time or verifying what reached a physical display requires separate instrumentation.

## Build and delivery

The [local setup and command reference](../README.md#run-the-demo-locally) uses Node.js 24 and npm. Node runs the tools. Players only need a desktop browser with WebGL 2.

```mermaid
flowchart TD
    PR["Pull request"] --> Install["Install packages and Chromium"]
    Push["Push"] --> Install
    Install --> Tests["Unit tests and type check"]
    Tests --> Build["Vite builds dist"]
    Build --> Preview["Playwright tests dist"]
    Preview -->|Passed| Gate{"Main push?"}
    Gate -->|No| Stop["Checks only"]
    Gate -->|Yes| Upload["Upload tested dist"]
    Upload --> Deploy["GitHub Pages"]
```

- **Development.** [The npm scripts](../package.json) run Vite at `127.0.0.1:5173`. The [lockfile](../package-lock.json) pins the dependency tree. [TypeScript](../tsconfig.json) checks the source, tests and tool configurations in strict mode with ES2022 as the target.
- **Production.** `npm run build` runs `tsc --noEmit`, then [Vite](../vite.config.ts) writes `dist/`. It separates Babylon.js into a cacheable chunk, imports the shader source as text and packages the favicon, styles and fonts. The dependency report and both font licenses go under `dist/licenses/`.
- **Paths.** A relative asset base of `./` supports both the local root and [the Pages project path](https://vip32.github.io/feldgrau/). The [Playwright configuration](../playwright.config.ts) starts a separate preview at `127.0.0.1:4173/feldgrau/`. Leave port 4173 free while testing.
- **Publication.** The [GitHub Actions workflow](../.github/workflows/checks.yml) runs `npm run check` on pushes and pull requests. A failed check stops publication. Only pushes to `main` upload the tested directory. The dependent deploy job gets Pages and identity-token write permissions in the `github-pages` environment. It publishes the artifact without rebuilding it.

## Verification

| Check | What it establishes | What still needs review |
| --- | --- | --- |
| [Vitest](../tests/unit/view.test.ts) | Projection, bounded drag and zoom, cursor anchoring, site cycling and workshop visibility at 720p and 1080p. | Actual mesh hits and screen appearance. |
| [Playwright](../tests/browser/yard.spec.ts) | Canvas picks after four turns, drag and zoom, reset, keyboard selection, centring, help, photo mode and a missing graphics context. After a live change to reduced motion, compare paused frames around the stack and over the upwind ruins before and after playback. Check mean brightness and the proportion of amber pixels on the platform with the weather frozen. | Full fade duration, particle paths, colour and silhouette quality, context restoration and other browser engines. |
| [Flight tests](../tests/unit/flight.test.ts) | Replay framing, stereo direction, duration and resolution caps. | Listening quality and aircraft contrast. |
| [Mission tests](../tests/unit/mission.test.ts) | Schedule validation, starting affordability, invalid values, defeat at the threshold and a simultaneous breach and departure. | Play balance, movement and actual spending. |
| [Mission display tests](../tests/browser/yard.spec.ts) | Starting balances, wave and train times, prices, keyboard control of both endings, unchanged selection, two lines of muted text, command point label, unavailable audio and Low clearance at maximum zoom. | A live simulation and voiced dialogue. |
| [Statistics tests](../tests/unit/benchmark.test.mjs) | Elapsed-time FPS, percentiles, rounding, stall counts and invalid input. | Actual browser frame pacing. |
| [Hardware review](flyover-review.md) | The [baseline](performance-baseline.md), winter yard and flyover runs use the same camera route to compare frame intervals and stalls. Screenshots support visual checks. | Frame presentation on a monitor and the cost of a full mission. |

The browser suite uses headless Chromium with software rendering. Most tests use reduced motion. The default viewport is 1280 × 720 and the scaled laptop case uses 1024 × 640 at 125% scaling. The animated yard test starts with normal motion at 640 × 360 to limit work on software WebGL. It takes still captures before and after a burst of motion, so screenshot timing does not compete with continuous scene updates. The test counts a pixel as changed if any RGB channel moves by more than four levels out of 255. This allows for rounding in the compositor. No pixels may exceed the threshold while paused. After playback, more than 1% of the pixels must change in each sample. Failure screenshots go to `test-results/`. The workflow tests a local copy of the build. After publication, open the public URL to check the live site.

## Change guide

| If you want to… | Start here | Check before shipping |
| --- | --- | --- |
| Move a shed | Change its position in [yard content](../src/content/yard.ts). | The site mesh, outline and map marker follow the data. Nearby props, light positions and schematic roads have their own coordinates. Check all four angles. |
| Add a selectable building | Extend the site data, [model dispatch](../src/presentation/scene.ts), [name](../src/content/de.ts) and [icon](../src/ui/icons.ts). | Review the four-key limit, help text, site order and projected silhouette. Test pointer and keyboard selection. |
| Adjust camera pitch or framing | Start with [view calculations](../src/presentation/view.ts). | Compare the 3D camera, roof outline and minimap at both zoom limits. If the canvas moves inside a page, subtract its screen offset before picking. |
| Change a surface or lamp | Follow [surface codes](../src/presentation/geometry.ts) and [lamp coordinates](../src/presentation/buildings.ts) into the [fragment shader](../src/presentation/yard.frag). | Keep material codes and the height encoding in sync with the shader. Check the lit surface and the roof above it. |
| Change steam, snow or haze | Start with the [particle sources](../src/presentation/weather.ts) and [motion shader](../src/presentation/weather.vert). | Check depth against the train and roofs at every bearing. Repeat at both zoom limits, with weather frozen and running. |
| Move a person | Edit the poses and locations in [winter figures](../src/presentation/figures.ts). | Check boot height against the platform and snow, clearance from freight and coat silhouettes at 720p. |
| Adjust the short playtest | Edit [mission data](../src/content/mission.ts), then update the [playtest notes](three-wave-playtest.md). | Run the mission tests and inspect **B**, both results, all three order sheets and the two different train times. |
| Change the interface | Follow [controls](../src/ui/controls.ts) into the [panel](../src/ui/panel.ts) and [styles](../src/ui/style.css). | Exercise keyboard focus, reduced motion, narrow windows and photo mode. Keep German strings in content and developer material in English. |

## Planned mission architecture

**Proposal for later phases.** The following diagram describes how the [playable prototype](roadmap.md#phase-2) could add rules to today's viewer. Task 2.1 supplies the mission definition and objective rule. Running waves, bookings and checkpoints still need a simulation clock. The current flyover and its sound use weather time.

```mermaid
flowchart TD
    Data["Validated mission data"] --> Sim["Fixed-step simulation"]
    Orders["Player commands"] --> Sim
    Time["Speed and pause"] --> Sim
    Sim --> State["Mission state and events"]
    State --> HUD["Interface and subtitles"]
    State --> World["3D scene and sound"]
    State --> Save["Versioned local checkpoint"]
    Save -->|Restore| Sim
```

**Example of the boundary.** A player requests a carriage. The simulation checks the deadline, money and capacity together. An accepted request changes the state once. The interface displays the new count and the renderer shows the carriage when its model is ready. A rejected request leaves the counters unchanged. Loading a model or rotating the camera cannot charge the player again.

The [technical design](technical-design.md#proposed-mission-architecture) covers fixed time steps, the proposed radio pause, graphics budgets, IndexedDB saves and offline play. The [decision log](decisions.md) records approved choices. The [roadmap](roadmap.md#current-position) tracks which parts have actually shipped.
