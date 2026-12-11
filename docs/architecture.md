# FELDGRAU architecture

[Open the demo](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Technical design](technical-design.md) · [Roadmap](roadmap.md)

**Phase 1 through task 1.4 · 12 December 2026.** The demo lets you explore one static freight yard and select four buildings. GitHub Pages serves the files. Everything else runs in the browser, and a reload returns you to the initial view. There is no game server, account, saved progress or mission clock.

**Start with the workshop.** Open the demo, press **1** to select the workshop and **E** to turn the yard. The building stays in the same place in the world. The camera moves and the interface draws a new outline. Follow that action through the code below.

| Question | Where to start |
| --- | --- |
| Which code owns each part of the demo? | [Runtime map](#runtime-map) |
| What happens between opening the page and seeing the train? | [Startup](#startup) and [Building the yard](#building-the-yard) |
| How do clicks, camera turns and outlines stay in sync? | [Selecting a building](#selecting-a-building), [Camera coordinates](#camera-coordinates) and [Frame scheduling](#frame-scheduling) |
| How does a change reach players? | [Build and delivery](#build-and-delivery) and [Verification](#verification) |
| Where should I make a change? | [Change guide](#change-guide) |
| Where will waves, time controls and saves fit? | [Planned mission architecture](#planned-mission-architecture) |

## Runtime map

The browser combines two layers. [Babylon.js](https://www.babylonjs.com/specifications/) draws the yard into a [WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext) **canvas**. Above it, ordinary HTML and SVG draw the controls, outlines and minimap. Both layers receive the same camera state. This lets the interface stay sharp when the scene renders at a different resolution.

Arrows show where data and commands travel. The two bottom boxes are what the player sees.

```mermaid
flowchart TD
    Sites["Yard data"] --> Rules["Selection order"]
    Sites --> Scene["Babylon.js scene"]
    Input["Pointer and keyboard"] --> Controls["Controls and view state"]
    Rules -->|Next site| Controls
    Controls -->|View| Scene
    Scene -->|Picked site| Controls
    Controls -->|View and selection| Panel["Interface"]
    Text["German text"] --> Panel
    Scene --> Canvas["WebGL 2 canvas"]
    Panel --> Overlay["HTML and SVG overlay"]
```

### Who owns the state?

| Owner | Responsibility and lifetime |
| --- | --- |
| [Yard content](../src/content/yard.ts) | Defines the ordered `sites` array, track offsets and yard extent. Each site has an ID, X/Z position, width, depth and height. The renderer and interface refer to the same objects. |
| [Controls](../src/ui/controls.ts) | Hold the current view, viewport size, selected and hovered sites, drag, pending turn and frame request for the lifetime of the page. The workshop starts selected. |
| [Selection logic](../src/simulation/selection.ts) | `adjacentSite` computes the next or previous site, wrapping at either end. It stores no state. With no selection, moving forward chooses the first site and moving back chooses the last. This is the entire simulation layer today. |
| [View calculations](../src/presentation/view.ts) | Convert between world and screen coordinates. Pan, zoom and reveal return new views. These functions run without Babylon.js or a browser. |
| [Scene](../src/presentation/scene.ts) | Owns the engine, camera, meshes, textures, material, mesh-to-site mapping and last rendered view. |
| [Interface](../src/ui/panel.ts) | Owns the visible controls and caches the previous site to avoid rebuilding its label and icon each frame. The overlay's `hidden` flag records photo mode. The dialog's `open` flag records help mode. |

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
    Main->>Page: Show loading status
    Main->>Yard: Initialize WebGL 2
    alt Scene ready
        Yard->>Yard: Build scene and compile shader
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

The renderer exposes four operations. `resize` updates the drawing buffer and invalidates the last frame. `render` draws a view. `pick` translates a screen position to a site or `null`. `onRestore` registers a callback for WebGL context restoration.

**Two recovery paths.** A startup exception produces an English console diagnostic and a German retry button that reloads the page. After successful startup, a restored graphics context uses the same resize handler as a window resize. It recalculates the viewport and requests a fresh frame. The input listeners are installed once per page.

## Building the yard

A **mesh** is a collection of triangles. [`Batch`](../src/presentation/geometry.ts) turns boxes, beams, cylinders and polygon faces into triangles, recording each face's direction, colour and surface type. It groups them according to what the player can select.

```mermaid
flowchart TD
    Models["Train, district and buildings"] --> Groups["Geometry batches"]
    Groups --> Bake["Bake surface heights"]
    Groups --> Meshes["Seven scene meshes"]
    Ground["Ground plane"] --> Meshes
    Meshes --> Vert["Vertex shader"]
    Vert --> Frag["Fragment shader"]
    Bake -->|Shadow texture| Frag
    Snow["Snow, ruts and footprints"] -->|Ground texture| Frag
    Frag --> Output["Canvas pixels"]
```

1. **Place the models.** [Railway](../src/presentation/railway.ts) builds the tracks, locomotive and wagons. [District](../src/presentation/district.ts) places ruins, trees, poles, freight and lamps. [Buildings](../src/presentation/buildings.ts) supplies the factory shells, sheds, depot, water tower and fixtures. Seeded variation keeps the layout stable across reloads.
2. **Prepare the lighting.** [Shadow baking](../src/presentation/shadows.ts) projects the model triangles into a 2048 × 2048 texture. Red stores the highest surface seen from above. Green stores the height along the light direction. Heights use twelfths of a metre, so a byte can represent up to 21.25 m. Camera turns reuse this texture.
3. **Paint the ground.** [Snow generation](../src/presentation/snow.ts) draws a second 2048 × 2048 texture in yard coordinates. Rails and building footprints guide the wear patterns. The snow is painted on the ground. Falling snow is scheduled for [task 1.5](roadmap.md#phase-1).
4. **Create seven meshes.** The railway, district and ground each form one fixed mesh excluded from picking. The workshop, store, depot and tower each get a separate selectable mesh. The depot's platform belongs to its mesh. All seven share one material.
5. **Draw the scene.** The [vertex shader](../src/presentation/yard.vert) projects vertices through the camera. The [fragment shader](../src/presentation/yard.frag) colours visible surfaces using the material code, snow and shadow textures, lamp positions, fog and grain. The concept images only serve as [visual references](concepts/README.md).

**A constraint for moving models.** Meshes have frozen world matrices, the lighting bake assumes stationary geometry and the shader uses vertex positions as world coordinates. Moving the train will require separating it from the rails and revisiting these assumptions, including the headlamp position in the shader.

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
| WebGL | The drawing buffer uses a scale factor of `min(devicePixelRatio, 1.6, 2400 / CSS width)`. The SVG and text keep their CSS dimensions regardless of this cap. |

**Worked example.** At 1280 × 720 and 100% zoom, the scale is 16.74 CSS pixels per metre. The workshop sits at X = 10, Z = −14. Its midpoint is 2.35 m above ground. From the home view, `project` puts that point near pixel (910, 401). After **E**, the bearing is 124° and `reveal` also shifts the camera target to leave room for the controls. The same midpoint lands near (741, 218).

[The minimap](../src/ui/map.ts) draws a 100 × 72 m schematic with Z pointing up. Its rotated rectangle represents the visible ground. The rectangle's centre is offset from the camera target because the camera looks through a point 1 m above the ground. Clicking the map converts its local coordinates back into a bounded camera target.

**Why a selection can leave the screen.** A visible selection influences the framing on turns and keyboard or toolbar zoom. Wheel zoom instead keeps the cursor's ground point anchored where the pan limits allow. Free panning can also move the selection off screen. **Space** brings it back into view.

## Frame scheduling

The [controls](../src/ui/controls.ts) request frames when state changes. They combine requests that arrive before the next browser frame. A camera turn keeps requesting frames until it finishes. When the yard is idle, there is no continuous game loop.

```mermaid
flowchart TD
    Event["Input, resize or restore"] --> Queue["Request one frame"]
    Queue --> Step["Advance active turn"]
    Step --> Dirty{"New view?"}
    Dirty -->|Yes| Render["Draw 3D scene"]
    Dirty -->|No| Panel["Update visible overlay"]
    Render --> Panel
    Panel --> More{"Turning?"}
    More -->|Yes| Queue
    More -->|No| Idle["Wait for another event"]
```

A normal turn eases the target and bearing over 300 ms. Reduced motion jumps to the destination. A new turn builds on the pending destination. On each `requestAnimationFrame` callback, the renderer compares `x`, `z`, `turn` and `zoom` with the last view. The first frame and a resize always count as a new view. A change to hover or the selection label alone can reuse the existing 3D image.

An animated object that moves under a stationary camera will need a frame request **and** a way to invalidate the cached scene. An idle view cannot establish the frame rate during play.

### Measuring camera movement

The [benchmark runner](../tools/benchmark/run.mjs) uses Playwright to load the production files from disk and check the WebGL renderer and drawing buffer. It runs separately from the game and GitHub Actions. The [camera route](../tools/benchmark/camera.mjs) sends ordinary keyboard and wheel events to the game. It checks the projected workshop outline after each draw and reads the compass to detect the end of each animated turn.

```mermaid
flowchart LR
    Build["Local build"] --> Check["Check GPU and resolution"]
    Check --> Warm["One warm-up lap"]
    Warm --> Laps["Three timed laps"]
    Laps --> Stats["Pool frame intervals"]
    Stats --> Save["Local JSON and two untimed captures"]
```

The [statistics module](../tools/benchmark/stats.mjs) summarizes intervals between browser animation callbacks. The [baseline report](performance-baseline.md) explains how to rerun the route and interpret stalls. The tool leaves the original game loop and the published site unchanged.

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
| [Playwright](../tests/browser/yard.spec.ts) | Real canvas picks after four turns, drag and zoom, reset, keyboard selection, centring, help, photo mode and a missing graphics context. | Pixel accuracy, animated turns, context restoration and other browser engines. |
| [Statistics tests](../tests/unit/benchmark.test.mjs) | Elapsed-time FPS, percentiles, rounding, stall counts and invalid input. | Actual browser frame pacing. |
| [Hardware review](performance-baseline.md) | The initial review checked workshop selection. The benchmark records camera motion and stalls at two resolutions. | Frame presentation on a monitor, the cause of long frames and the cost of the detailed scene. |

The browser suite uses headless Chromium with software rendering and reduced motion. Its default viewport is 1280 × 720. A second case uses 1024 × 640 at 125% scaling. Failure screenshots go to `test-results/`. The workflow tests a local copy of the build. After publication, open the public URL to check the live site.

## Change guide

| If you want to… | Start here | Check before shipping |
| --- | --- | --- |
| Move a shed | Change its position in [yard content](../src/content/yard.ts). | The site mesh, outline and map marker follow the data. Nearby props, light positions and schematic roads have their own coordinates. Check all four angles. |
| Add a selectable building | Extend the site data, [model dispatch](../src/presentation/scene.ts), [name](../src/content/de.ts) and [icon](../src/ui/icons.ts). | Review the four-key limit, help text, site order and projected silhouette. Test pointer and keyboard selection. |
| Adjust camera pitch or framing | Start with [view calculations](../src/presentation/view.ts). | Compare the 3D camera, roof outline and minimap at both zoom limits. If the canvas moves inside a page, subtract its screen offset before picking. |
| Change a surface or lamp | Follow [surface codes](../src/presentation/geometry.ts) and [lamp coordinates](../src/presentation/buildings.ts) into the [fragment shader](../src/presentation/yard.frag). | Keep material codes and the height encoding in sync with the shader. Check the lit surface and the roof above it. |
| Change the interface | Follow [controls](../src/ui/controls.ts) into the [panel](../src/ui/panel.ts) and [styles](../src/ui/style.css). | Exercise keyboard focus, reduced motion, narrow windows and photo mode. Keep German strings in content and developer material in English. |

## Planned mission architecture

**Proposal for later phases.** The following diagram describes how the [playable prototype](roadmap.md#phase-2) could add rules to today's viewer. The current build has no waves, bookings, checkpoints, audio or playable objective.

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
