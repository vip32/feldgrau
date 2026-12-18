# FELDGRAU architecture

[Open the demo](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Technical design](technical-design.md) · [Roadmap](roadmap.md)

**Station navigation · Phase 4.1 · 18 December 2026.** The [ten-wave pilot](pilot-review.md) with [mixed waves](mixed-playtest.md) runs entirely in the browser. GitHub Pages serves the files. A player can retry from the latest local checkpoint without an account or a game server. Campaign progression remains a proposal.

**Start with the workshop.** On a fresh [local game](../README.md#run-the-demo-locally), press **Enter** at the train title and **1** at the bunker map table. Confirm Soldier and watch the train arrive or skip with **Esc**. In the yard, **1** selects the workshop and **E** turns the camera. The building stays in place and the interface draws a new outline. Follow that action through the code below.

| Question | Where to start |
| --- | --- |
| How does practice stay separate from my game? | [Projector lessons](#projector-lessons) |
| What does Escape do during a wave or a radio call? | [Pause and input priority](#pause-and-input-priority) |
| Which code owns each part of the demo? | [Runtime map](#runtime-map) |
| What sets the timetable, costs and reasons for defeat? | [Mission briefing](#mission-briefing) |
| What happens between opening the page and seeing the train? | [Startup](#startup), [Chapter entry](#chapter-entry) and [Building the yard](#building-the-yard) |
| Why can I switch to dusk while the steam is frozen? | [Snow, steam and dusk](#snow-steam-and-dusk) and [Frame scheduling](#frame-scheduling) |
| How do clicks, camera turns and outlines stay in sync? | [Selecting a building](#selecting-a-building), [Camera coordinates](#camera-coordinates) and [Frame scheduling](#frame-scheduling) |
| Which events trigger the camera, cries and train whistle? | [Wave and departure cues](#wave-and-departure-cues) |
| How does a change reach players? | [Build and delivery](#build-and-delivery) and [Verification](#verification) |
| Where should I make a change? | [Change guide](#change-guide) |
| How do orders, time controls and saves work? | [Playing a mission](#playing-a-mission) and [Checkpoint replay](#checkpoint-replay) |

## Runtime map

The browser combines two layers. [Babylon.js](https://www.babylonjs.com/specifications/) draws the yard into a [WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext) **canvas**. Above it, ordinary HTML and SVG draw the controls, outlines and minimap. Both layers receive the same camera state. This lets the interface stay sharp when the scene renders at a different resolution.

Arrows show where data and commands travel. The scene and overlay share a view. Web Audio follows the friendly pair, hostile flights, vehicles and combat events.

```mermaid
flowchart TD
    Sites["Yard data"] --> Rules["Selection order"]
    Sites --> Scene["Babylon.js scene"]
    Input["Pointer and keyboard"] --> Controls["Controls and view state"]
    Controls <-->|Title choice and film result| Opening["Train title and arrival"]
    Controls <-->|Map action and quick visit| Bunker["Command bunker"]
    Bunker --> File["Field files"]
    Bunker --> Projector["Practice only"]
    Bunker --> Archive["Unit archive"]
    File -->|Replay arrival| Controls
    Panel <-->|Route and scale preferences| Storage
    Opening -->|Arrival and elevated view| Scene
    Opening -->|Film time| Flight
    Opening -->|Wheel rhythm| Sound
    Rules -->|Next site| Controls
    Controls -->|View, weather time, preset and dusk| Scene
    Controls --> Flight["Flight poses"]
    Flight --> Scene
    Flight --> Sound["Web Audio"]
    Controls -->|Mute and pause| Sound
    Scene -->|Picked site| Controls
    Controls -->|View, selection and button states| Panel["Interface"]
    Mission["Mission, packs and flight schedule"] --> Run["Fixed-step rules"]
    Run -->|Victory| Training["Local training award"]
    Training -->|Opt in before start| Session
    Panel -->|Orders| Play["Play adapter"]
    Controls -->|Frame updates| Play
    Controls -->|Deployment| Session["One live session"]
    Play -->|Active time and commands| Session
    Session --> Run
    Run -->|Squads, posts and recent effects| Scene
    Run -->|New event IDs| Sound
    Run -->|Confirmed support pass| Flight
    Session -->|Projected orders and balances| Panel
    Session -->|Projected situation| File
    Play <-->|Single checkpoint| Storage["Browser storage"]
    Text["German labels and topics"] --> Panel
    Panel --> Pause["Pause menu"]
    Pause -->|Confirmed recovery| Play
    Panel --> Plan["Tactical plan"]
    Plan -->|Named threat| Archive
    Panel --> Help["Controls with seven topics"]
    Panel --> Settings["Shared settings with four topics"]
    Help --> Topics["One open topic per menu"]
    Settings --> Topics
    Settings -->|In the yard| Actions["Flyover and photo mode"]
    Scene --> Canvas["WebGL 2 canvas"]
    Panel --> Overlay["HTML and SVG overlay"]
```

### Who owns the state?

| Owner | Responsibility and lifetime |
| --- | --- |
| [Yard content](../src/content/yard.ts) | Defines the ordered `sites` array, track offsets and yard extent. Each site has an ID, X/Z position, width, depth and height. The renderer and interface refer to the same objects. |
| [Opening](../src/ui/opening.ts) | Returns a title choice or a film result. Owns the arrival clock, captions, sound mix and temporary listeners. |
| [Command room](../src/ui/bunker.ts) | Binds four objects and their shortcuts. Refreshes the table label, radio restrictions and unread miniature from the session and collection on each visit. |
| [Field files](../src/ui/dossier.ts) | Renders three tabs from the chapter, session and letter. Restores the chapter after voluntary replay. |
| [Controls](../src/ui/controls.ts) | Coordinates input, screen transitions and focus. Keeps deployment and quick-visit flags for the page. Schedules frames and owns the camera, selection, hover, drag, weather, lighting, flyover, mute and caption choices. The workshop starts selected. |
| [Pause](../src/ui/pause.ts) and [deployment](../src/ui/deployment.ts) | Keep the caller mounted while the player decides. Pause owns the confirmation sequence and temporary restart choice. Deployment supplies the difficulty sheet and preference helpers. |
| [Selection logic](../src/simulation/selection.ts) | `adjacentSite` computes the next or previous site, wrapping at either end. It stores no state. With no selection, moving forward chooses the first site and moving back chooses the last. |
| [Mission content](../src/content/mission.ts) | Defines the station points, cost per breach, departure deadline, wave timings, delivery, starting balances and prices. The module checks the definition once at load time. |
| [Wave mix](../src/content/escalation.ts) and [arrivals](../src/simulation/column.ts) | Expand timetable slots into infantry and vehicles, keep passenger arrivals distinct and expose a shared forecast. |
| [Crew rules](../src/simulation/crew.ts) | Dispatch the reserve, assign experience, mark hostile flights, determine coverage and apply interruptions. |
| [Alerts](../src/ui/alerts.ts) and [forecast](../src/ui/forecast.ts) | Render the next wave, warning countdown, covered sites, blackout button and active capture. |
| [Training](../src/ui/research.ts) | Remember a successful run's optional award. Apply it only in setup and record that choice in the checkpoint. |
| [Mission rules](../src/simulation/mission.ts) | Define the TypeScript contract and validate the timetable and game values. A pure function returns the objective status for one time and condition reading. |
| [Field](../src/content/field.ts) | Combines building footprints with four prepared grid sites. Interpolates group positions on the same lanes used in the plan and scene. |
| [Run](../src/simulation/run.ts) | Owns one seed, mission tick, posts, action times, active groups, wave counts, points, money, booking, crew reply, arrival, carriage and outcome. Contains no DOM or Babylon.js calls. |
| [Session](../src/simulation/session.ts) | Owns the committed run, mode, speed, fractional time, command log, queue, projected run and in-memory checkpoint. Validates replay before replacing a run. |
| [Mission controls](../src/ui/play.ts) | Advance the session during active play, submit orders, apply confirmed recovery and persist checkpoint changes. Keep compact mode and each layout's map choice. Update [HUD elements](../src/ui/mission.ts), [order sheets](../src/ui/orders.ts) and [markers](../src/ui/markers.ts) from current or projected state. |
| [Projector](../src/ui/tutorial.ts) | Owns lesson films, exercise steps and practice funds for one visit. Calls the map's entry function only on explicit selection. |
| [Archive](../src/ui/archive.ts) | Keeps the caller, scroll position, inspection resources and playback state during a visit. [Discovery](../src/ui/discovery.ts) feeds the separate [collection](../src/ui/collection.ts). |
| [Story screens](../src/ui/story.ts) | Derive the mission hints, radio answers, assignment, journal and letter from the run. A tentative carriage selection lives only in the open dialog. |
| [Playback](../src/ui/playback.ts) | Detects crossed milestones. Owns the subtitle timer, speech channel and final shot. A replacement run resets playback. |
| [Platform](../src/presentation/platform.ts) | Projects committed story state onto the workshop lights, door signs, archive cases, passengers and carriage. |
| [Combat](../src/simulation/combat.ts) and [rules](../src/simulation/rules.ts) | Resolve movement, player orders, automatic attacks, interruptions and removals. Store short-lived records on the run. |
| [Crews](../src/presentation/defenses.ts) and [infantry](../src/presentation/infantry.ts) | Own reusable meshes, instance buffers and poses. Read the committed state. |
| [Vehicles](../src/presentation/vehicles.ts), [hostile flights](../src/presentation/airRaid.ts) and [damage](../src/presentation/aftermath.ts) | Project committed positions, intercepts and recent impacts onto reusable scene objects. |
| [Battle effects](../src/presentation/battleEffects.ts) and [sound](../src/presentation/battleSound.ts) | Rebuild visual effects from recent events and consume new audio cues once. |
| [Direct orders](../src/ui/support.ts) and [markers](../src/ui/markers.ts) | Map clicks to squads and show reach, time remaining, pressure and available positions. |
| [View calculations](../src/presentation/view.ts) | Convert between world and screen coordinates. Pan, zoom and reveal return new views. These functions run without Babylon.js or a browser. |
| [Scene](../src/presentation/scene.ts) | Owns the engine, camera, meshes, textures, materials and mesh-to-site mapping. Caches the view, weather time and lighting of the last draw. |
| [Weather](../src/presentation/weather.ts) | Builds a transparent mesh and its shader material at startup. The scene supplies elapsed seconds, lighting and scale. The GPU computes the current position of each flake and puff. |
| [Interface](../src/ui/panel.ts) | Mounts the HUD and shared dialogs before play attaches clock listeners. Caches the previous site, updates atmosphere buttons and applies the route and scale preferences. |

The [German resource](../src/content/de.ts) maps English keys such as `de.buildings.workshop` to player-facing text. [Icons](../src/ui/icons.ts) use the same site IDs. A translated label can change without changing a selection or test. [CSS](../src/ui/style.css) handles the layout, keyboard focus, pointer feedback and locally bundled fonts.

The [panel](../src/ui/panel.ts) builds seven Controls topics from `de.directions` and four Settings groups from `de.settingsGroups`. Both are native dialogs. Each groups native `details` elements under its own name. Opening a topic closes the previous one and scrolls the active section into view. Closing the dialog collapses the topic. The controls stay mounted, so switching topics preserves current values.

The train title, bunker (**6**), yard (**Comma**) and Pause share Settings. Sound takes focus first. The graphics and display group includes quality, interface scale and route visibility. Changing quality closes Settings. In the yard, Weather offers a flyover (**G**) and Camera offers photo mode (**P**). Choosing either dismisses Settings and any parent Pause menu to show the yard. These two actions are hidden in the lobby and during a mandatory call or result. The [yard tests](../tests/browser/yard.spec.ts) check keyboard and pointer access at 640 × 360.

## Startup

[The page](../index.html) provides a full-window canvas, an empty overlay, a field files dialog and a loading status. [The entry point](../src/main.ts) sets the title and accessible canvas label, then waits for `makeYard`.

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
        Yard->>Yard: Build the yard and compile its materials
        Yard-->>Main: Return scene operations
        Main->>Main: Open one session and validate the local slot
        opt Loopback development with Vite
            Main->>Main: Attach recorder after replay
        end
        Main->>Page: Hide loading status
        Main->>UI: Connect the same session, canvas and overlay
        UI->>UI: Mount dialogs, play adapter, archive and bunker
        UI->>Yard: Resize drawing buffer
        UI->>Page: Show train title with the yard suspended
        alt Valid checkpoint
            UI->>Page: Focus Continue with restored time
        else Fresh or invalid slot
            UI->>Page: Focus Enter bunker
        end
    else Initialization fails
        Yard-->>Main: Reject startup
        Main->>Page: Show error and retry button
    end
```

The [renderer](../src/presentation/scene.ts) exposes six operations. `setQuality` replaces the snow and depth textures and updates the particle budget. `resize` updates the drawing buffer and invalidates the last frame. `render` takes the view, viewport size, weather time in seconds, a dusk value from 0 to 1, the current aircraft poses, the run and optional train and motion inputs. `pick` translates a screen position to a site or `null`. `onRestore` registers a callback for WebGL context restoration. `createArchiveScene` creates a temporary inspection scene on the same engine.

**Two recovery paths.** A startup exception produces an English console diagnostic and a German retry button that reloads the page. After successful startup, a restored graphics context uses the same resize handler as a window resize. It recalculates the viewport and requests a fresh frame. The input listeners are installed once per page.

## Chapter entry

[Startup](../src/main.ts) calls `openSession()` once. Every launch, including a legacy `#yard` link, shows the train title. With no unfinished deployment, Enter bunker has focus. Otherwise Continue has focus and shows whole seconds from the current run. Escape on the bare title does nothing. An invalid slot leaves fresh deployment available and triggers a notice in the yard. Blocked storage permits in-memory play.

```mermaid
flowchart TD
    Title["Train title"] -->|Enter bunker| Room["Command bunker"]
    Room -->|Esc| Title
    Unobstructed["Unobstructed yard"] -->|F2| Room
    Room -->|F2 during quick visit only| Unobstructed
    Room -->|1| Map{"One table action"}
    Map -->|Start| Level["Objective and difficulty"]
    Level -->|Cancel| Room
    Level -->|Deploy| Film["Eight visible seconds of arrival"]
    Film -->|End, skip or reduced motion| Setup["Deployed setup at 00:00"]
    Title -->|Continue| Current["Same session in this tab"]
    Map -->|Continue| Current
    Current -->|Ready| Setup
    Current -->|Playing or paused| Yard["Yard in prior mode"]
    Current -->|Pending call| Call["Unanswered radio"]
    Map -->|View report| Report["Frozen result"]
    Room -->|8| Course["Projector lessons"]
    Room -->|9| Stand["Unit archive"]
    Room -->|4| Files["Field files"]
    Files -->|Replay chapter| Replay["Isolated arrival"]
    Replay -->|End or skip| Files
    Files -->|Close| Room
```

[The controller](../src/ui/controls.ts) uses `mapAction()` to label the table. A terminal result takes precedence. Otherwise `needsDeployment` distinguishes a new station from an accepted setup. Both can have `session.mode === 'ready'`, zero elapsed seconds, no orders and no checkpoint. Returning to the title in this tab always keeps the current run, even if its checkpoint is older. Reloading starts from the [validated slot](#checkpoint-replay) in tactical pause or at the pending call. A completed run's report lives only in this tab.

- **Deployment.** [The difficulty sheet](../src/ui/deployment.ts) reads starting funds from the simulation. Recruit, Soldier and Veteran start with 1,000, 850 and 750 RM. Missing or invalid preferences default to Soldier. Cancel restores the initiating button. On acceptance, `enterStation()` applies `Session.configure`, remembers the level under `feldgrau.stalingrad.difficulty`, clears the deployment flag and closes the room before the arrival. Continue bypasses both the sheet and the film.
- **Yard entry.** `showYard()` clears the quick visit and lobby, reactivates the canvas, calls `discoveries.enter()`, refreshes the HUD and resets both time references before focusing the yard. The report route then opens the existing result. On a fresh setup, purchases and bookings are available at 00:00.
- **One canvas.** [The opening controller](../src/ui/opening.ts) draws the arrival on the yard's WebGL context using an isolated fresh run. It samples visible time at up to about 30 frames per second. A frame advances at most half a second. A longer stall stretches the shot and restarts the mixer at the new film time. Hiding the tab stops playback and resets the time reference. **Esc** or reduced motion skips playback, including a preference change mid-film. The controller releases listeners, frame callback and sound device before returning.
- **Movement.** The [shot](../src/presentation/openingShot.ts) brings the locomotive 20 metres to its parked position under constant braking over 7.5 seconds. The elevated camera eases from 185% to 100%. The two Stukas follow the shared flight path, fixed to the framing at 4.25 seconds. Only natural completion on fresh deployment settles dusk and suppresses a duplicate automatic pass. **G** remains available.
- **Audio and captions.** Sound starts muted. The [opening mixer](../src/presentation/openingSound.ts) synthesizes paired wheel impacts spaced by distance travelled, adds steam and lowers the train volume under the two engines at the crossing. Muting or hiding the tab releases the voices. On resumption the wheel track uses the current film time. [Station announcements](../src/content/opening.ts) share their text with two [spoken cues](voices.md). Both preferences carry into the yard for this visit.

**Current captures.** Compare the [four labeled objects](prototype/navigation-room.jpg) and the [Pause menu](prototype/navigation-pause.jpg) over the live station.

**Historical captures.** The [title](prototype/title.jpg), [Continue](prototype/continue.jpg), [arrival](prototype/arrival.jpg), [bunker](prototype/bunker.jpg), [chapter map](prototype/campaign.jpg), [dossier](prototype/dossier.jpg), [briefing](prototype/pilot-journal.jpg) and [settings](prototype/yard-settings.jpg) show earlier controls. The [navigation design](superpowers/specs/2026-12-18-bunker-navigation-design.md) records the changes.

### Command room and route settings

The overlay's `data-lobby` attribute identifies the title, bunker or arrival film. Entering any of them makes the canvas inert, hides yard controls, stops mission sound and clears the frame and mission time references. The scheduler yields to the [archive](#inspection-surface) when active and otherwise skips yard updates in the lobby. The arrival film owns a separate frame callback.

[The bunker](../src/ui/bunker.ts) places four permanently labelled buttons over the [illustration](art-direction.md#command-bunker). [CSS](../src/ui/bunker.css) positions the controls, light and dust. Each shortcut belongs to its button independently of tab order. The table takes focus on entry. **6** opens Settings at upper right. The lower-left button or **Esc** returns to the title from the bare room.

| Object | Action |
| --- | --- |
| **1** · Map table | Start, Continue or View report, selected by the current session and deployment flag. Orders stay in the yard, including **L** for supplies. |
| **8** · Projector | Open [Quick start or an individual lesson](#projector-lessons). |
| **9** · Model stand | Open the [unit archive](#unit-archive). Its miniature signals an unread discovery. |
| **4** · Filing cabinet | Open [field files](../src/ui/dossier.ts). Left and right cycle tabs. Home and End select the first and last. |

The chapter tab separates [historical context and fiction](../src/content/dossier.ts), draws the yard from building footprints, tracks and routes, and uses the committed arrival time in the timetable. The optional campaign map is an illustration. Situation reads `session.preview`, so a reserved booking or purchase affects the displayed balance. Mail calls [`letter(session.run)`](../src/ui/story.ts) for the opening dispatch or the result letter.

Chapter replay temporarily closes the file and hides the room. `replayArrival()` awaits the same arrival film, then restores the bunker. Finishing and skipping both reopen the chapter at the same scroll position with Replay focused. Neither path enters the station, discovers the aircraft pair, changes the live camera or lighting, or reschedules the next flyover.

[Panel](../src/ui/panel.ts) reads `feldgrau.settings.routes` separately from the checkpoint. Only `off` disables the red paths. A missing or unreadable value defaults to visible and a failed write preserves the current choice for this page. The viewer attribute hides the approach layer and the red lines on the minimap, chapter sketch and order plans. The gate, warnings, units and selection markers remain. Compact mode still suppresses the yard arrows independently. No path, travel time or station rule changes.

### Pause and input priority

[The controller](../src/ui/controls.ts) routes shortcuts to the active screen first. Native inputs keep typing and selection keys. A capture listener stops repeated Enter, Space and Escape before a held key reaches a newly focused control. The title, arrival, course and archive handle their own input. Room shortcuts require a visible room with no open dialog. In the yard, Escape has one effect per press.

```mermaid
flowchart TD
    Esc["Escape in the yard"] --> Top{"What owns input?"}
    Top -->|Child dialog or order| Back["Close one level and restore caller"]
    Top -->|Aim or photo| Cancel["Cancel aim or exit photo mode"]
    Top -->|Ending in progress| Report["Show report once"]
    Top -->|Open report| Frozen["Inspect frozen yard"]
    Top -->|Unanswered call| Pause["Pause over caller"]
    Top -->|Full or compact yard| Pause
    Top -->|Pause| Resume["Return to yard, pending call or report"]
    Report -->|Menu| Pause
    Frozen -->|Esc| Pause
    Pause -->|Resume or Esc| Resume
    Pause -->|Leave running or paused mission| Warn["Confirm bunker return"]
    Warn -->|Cancel| Pause
    Warn -->|Confirm| Room["Bunker with mission tactically paused"]
```

| Input in the unobstructed yard | Effect on the live session |
| --- | --- |
| **Esc** or Menu | Suspend the clock and focus Resume. Closing Pause restores the previous mode, speed, selection, queue and HUD layout. |
| **B** or objective | Suspend for the [tactical plan](#mission-briefing). Closing returns directly to the yard. |
| **V** or time control | Start, enter tactical pause or commit the queue and resume. This changes the simulation mode. |
| **F2** | Suspend for a quick visit with the current mode intact. A second **F2** in the bare room returns only during this visit. Returning to the title clears the shortcut. |

[Pause](../src/ui/pause.ts) shows the current mission time, then Resume, Tactical plan, Settings, Controls, Load checkpoint, Restart mission and Return to bunker. The plan, Settings and Controls open above Pause. Closing one returns focus to its button. From the yard, **Comma** opens Settings and **H** or **?** opens Controls directly. The menu uses [localized labels](../src/content/navigation.ts) and keeps `data-pause` choices separate from `data-play` commands. A busy flag guards pending choices and each warning focuses Cancel. The confirmation form rejects the second click of a double-click on Load. It settles the decision during submission, before the next key can reach a different screen.

- **Return to bunker.** Setup and finished attempts leave directly. During play or tactical pause, a warning explains that progress stays in this tab. Confirming calls `game.command('toggle')` only for a running mission. A paused queue stays reserved. Continue returns in tactical pause. Neither route writes a checkpoint.
- **Mandatory radio.** Escape or Menu keeps `#transmission` open under Pause. The controller handles Escape before a browser can force the underlying dialog closed after repeated cancellations. Settings, Controls and confirmed Restart remain available. Plan, Load and Return to bunker are disabled. Resume restores the same unanswered call. Only a reply commits the choice. A player entering the room from the title with a saved call can read the field files, but practice and unit inspection are locked.
- **Result.** [Playback](../src/ui/playback.ts) calls `showReport()` once on completion or skip. The report offers direct bunker return and Menu. Pause leaves the report mounted, preserving focus and scroll on return. From the frozen yard, Resume calls `game.openReport()` to reopen the report. The ending, score and award remain tied to the same run.
- **Recovery.** Only Pause initiates [Load or Restart](#checkpoint-replay). The caller stays mounted through cancelled choices and failed loads.

### Projector lessons

The [bunker](../src/ui/bunker.ts) gives the [projector](../src/ui/tutorial.ts) two access flags, shared media preferences and the table's `enterStation()` callback. A pending call disables the lessons and puts focus on Close. A completed mission sends Quick start back to the index. The course has no session, order dispatcher or checkpoint controls.

```mermaid
flowchart TD
    Room["Bunker · 8"] --> Index["Four linked lessons or ten individual entries"]
    Index -->|Close| Room
    Index -->|Choose a lesson or Quick start| Film["One numbered film"]
    Film -->|15 seconds or skip film| Table["Same SVG, practice controls"]
    Table -->|Replay film, retain step| Film
    Table -->|Retry or repeat| Table
    Table -->|Single lesson| Index
    Table -->|Quick start| Next{"More core lessons?"}
    Film -->|Skip whole lesson| Next
    Table -->|Skip whole lesson| Next
    Next -->|Yes| Film
    Next -->|No, mission finished| Index
    Next -->|No, mission unfinished| Choice["Quick start complete"]
    Choice -->|More lessons| Index
    Choice -->|Return| Room
    Choice -->|Enter fresh station| Level["Choose difficulty"]
    Level -->|Cancel| Choice
    Level -->|Accept| Setup["Arrival and setup"]
    Choice -->|Continue| Current["Existing deployment"]
```

The finish screen stays mounted under the difficulty sheet. Cancelling restores the station button there. Accepting closes the course before playback. Selecting an existing deployment returns directly to its previous mode.

The [catalogue](../src/content/tutorialFilms.ts) defines the sequence and the three lines per chapter. The [registry](../src/ui/tutorialLessons.ts) pairs each ID with an [overhead drawing](../src/ui/tutorialBoard.ts) and [scripted steps](../src/content/tutorialPractice.ts). An allowed action selects a step with an instruction, available choices and optional balances. For example, both sites in 02 lead to a staffed post and zero remaining practice money. Only one has a clear shot. Retry returns to that chapter's initial step. Film replay returns to the interrupted step. Leaving discards the exercise.

```mermaid
flowchart LR
    Prefs["Game sound, captions and motion preferences"] --> Reel
    Reel["Lesson clock in milliseconds"] --> Frame["Five-second beat and progress"]
    Frame --> Art["SVG layers and current caption"]
    Reel -->|Audible| Sound["Abortable fetch and decode"]
    Sound -->|Current offset in seconds| Device["Voice and projector on game audio device"]
    Reel -->|Cut or skip| Stop["Cancel frame and stop both sources"]
    Stop --> Drill["Local step and balances"]
    Buttons["Pointer or keyboard"] --> Drill
    Drill -->|Step, pins and status| Art
```

[Playback](../src/ui/tutorialReel.ts) uses elapsed time excluding pauses. Hiding the tab pauses until explicit resume. [Reduced motion](../src/presentation/tutorialFilm.ts) holds each beat's final pose. The [sound adapter](../src/presentation/tutorialSound.ts) aborts fetches and checks the signal again after decoding. A stale decode cannot start a second voice. Muting stops both sources. Unmuting rejoins the current line. The transcript and all decisions remain available without audio. See [production and credits](voices.md#bunker-tutorial).

A single SVG stays in place at the cut. Native buttons use the same 900 × 410 coordinates, with labels covering units offset from their badges. The decision waits without a running game loop. The strike uses a finite [CSS sequence](../src/ui/tutorialTactics.css), or a still result for reduced motion. The existing modal keeps focus and intercepts lesson shortcuts. Escape returns to the caller in the index, then the projector. The game scheduler remains suspended throughout.

## Building the yard

A **mesh** is a collection of triangles. [`Batch`](../src/presentation/geometry.ts) turns boxes, beams, cylinders and polygon faces into triangles, recording each face's direction, colour and surface type. It groups them according to what the player can select.

```mermaid
flowchart TD
    Models["Train, people, district and buildings"] --> Groups["Geometry batches"]
    Groups --> Bake["Bake surface heights"]
    Groups --> Meshes["Eight opaque scenery meshes"]
    Arrival["Opening offset and speed"] -->|Train transform| Meshes
    Arrival -->|Train shadow and headlamp| Frag
    Arrival -->|Steam and halo| Weather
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
    Run["Mission tick and positions"] --> Actors["Instanced squads, crewed posts and cases"]
    Run --> Upcoming["Next five seconds of scheduled arrivals"]
    Upcoming --> Roads["Extended roads and individual strides"]
    Roads --> Actors
    Lighting --> Mist["Distance, squalls and approach visibility"]
    Mist --> Actors
    Upcoming --> Audio["Distant footsteps and engines"]
    Run --> Effects["Temporary combat effects"]
    Effects --> Blend
    Actors --> Blend
    Weather --> Blend
    Blend --> Output["Canvas pixels"]
```

1. **Place the models.** [Railway](../src/presentation/railway.ts) builds the tracks, locomotive and wagons. [Winter figures](../src/presentation/figures.ts) adds the people and luggage to the railway batch. [District](../src/presentation/district.ts) places ruins, trees, poles, freight, lamps and a brazier. [Buildings](../src/presentation/buildings.ts) supplies the factory shells, sheds, depot, water tower and fixtures. Seeded variation keeps the layout stable across reloads.
2. **Prepare the lighting.** [Shadow baking](../src/presentation/shadows.ts) projects the model triangles into a square texture (2048 × 2048 on High). Red stores the highest surface seen from above. Green stores the height along the light direction. Blue and alpha store the same pair for the moving train in its own coordinates. Heights use twelfths of a metre, so a byte can represent up to 21.25 m. Camera turns reuse this texture.
3. **Paint the ground.** [Snow generation](../src/presentation/snow.ts) draws a second texture at the same resolution in yard coordinates. Rails and building footprints guide the wear patterns. This texture stays fixed as flakes fall.
4. **Group the scenery.** The railway, district and ground each form one fixed mesh excluded from picking. The workshop, store, depot and tower each get a separate selectable mesh. The depot's platform belongs to its mesh. The moving locomotive, tender and two wagons share an eighth mesh excluded from picking. All eight use one material.
5. **Draw solid surfaces.** The [vertex shader](../src/presentation/yard.vert) projects vertices through the camera. The [fragment shader](../src/presentation/yard.frag) combines the material code and baked textures with weathered plaster, wood grain, snow cover and steel reflections. It lights surfaces near the lamps, brazier and headlamp. The 3D scenery is procedural. The title and field files use [optimized illustrations](concepts/README.md#opening-assets).
6. **Blend the atmosphere.** A transparent mesh carries snow, steam and light haze. It tests against the depth of the solid scenery so the roof can hide a flake behind it. The mesh never writes to the depth buffer or intercepts a click.

**Mission models.** The [defense renderer](../src/presentation/defenses.ts) prepares snow-capped foundations and base, rapid, area and AA crews with optional final upgrades. A roof deck uses the building height. A free-standing outpost rests on the snow. Both the renderer and simulation use [common offsets](../src/content/post.ts) for the crew and effects. The station staff stay on the platform while workers clear the approaches at the first wave. Five cases mark a booked arrival. Dynamic models stay out of picking and the static shadow bake.

**Road approaches.** [The road sampler](../src/presentation/roadMotion.ts) extends each first segment beyond the yard, easing around the west and south walls. [Broken factory bays](../src/content/yard.ts) give the elevated camera a view into the approaches. The eastern shed has an open aisle. The existing solid cover volumes and playable road lengths stay fixed. [Shared fog](../src/presentation/mist.glsl) matches the yard at dusk and during the two squalls. Per-instance visibility reveals lamps first, then silhouettes and coat detail. Twenty-four extra patches of ground snow share the weather draw on all presets. Sound uses the same approach clock and favours live groups when voices compete.

**Winter squads.** [Formation sampling](../src/presentation/squadMotion.ts) reads the road just ahead of and behind a squad to smooth turns. Five members share one arrival time and one health bar. The entrance tick and lane keep strides continuous as a preview gains a live ID. Spacing, stride, body size and posture vary by role and member. A wounded walker drops back a step, catches up and favours one leg. [Infantry](../src/presentation/infantry.ts) sends one matrix, a visibility value and two four-value vectors per figure to the [vertex shader](../src/presentation/approach.vert). The shader bends the knees, transfers weight between steps and settles each fall. All approaching, live and fallen figures share up to three draws.

```mermaid
flowchart LR
    Run["Committed mission tick"] --> Group["Squad role, road and injury"]
    Group --> Walk["Member spacing and gait"]
    Walk --> Mesh["Instanced winter figures"]
    Walk --> Breath["Breath and snow at the factory"]
    Run --> Crew["Crew state and last repair"]
    Crew --> Deck["Lanterns, canvas and visiting worker"]
    Crew --> Smoke["Smoke from damaged posts"]
    Run --> Road["Vehicle travel and wreck age"]
    Road --> Tracks["Ruts, lamps and contact shadows"]
    Road --> Spray["Snow spray and drifting smoke"]
    Breath --> Batch["Shared battle effects buffer"]
    Smoke --> Batch
    Spray --> Batch
```

**Crew condition.** A suppressed crew ducks until its recovery tick. Damage leaves one deck lantern dark and smoke over the parapet. An abandoned post has two dark lanterns and a snow-covered frame in place of its crew. After repair or replacement a worker leans over a case for five mission seconds. [Broken glazing](../src/presentation/aftermath.ts) remains visible after service. A retry rebuilds each cue from the run, including the damage record and repair tick. Reduced motion still shows the worker and the condition of the post.

**Train motion.** The train alone has a movable scenery transform. Negative material codes identify the driving spokes and pins by axle and distinguish the coupling rods. The vertex shader rotates the wheels by distance divided by radius. The shader keeps texture grain in local coordinates and computes lighting in world coordinates. Along the track the fragment shader shifts the train shadow lookup and takes the greater of the train and yard heights. At rest both use the same texture samples. The light cone, glow and steam follow the locomotive. Speed approximates the trailing displacement of older puffs. The wheel silhouettes in the baked shadow stay fixed relative to the train.

### Snow, steam and dusk

The [weather builder](../src/presentation/weather.ts) allocates four vertices and two triangles per particle. Each set of four vertices shares a source position, effect type, starting phase and two seeded variations. The GPU reuses these buffers on every frame.

- **Wind.** The [weather vertex shader](../src/presentation/weather.vert) combines two oscillations with a steady crosswind. The distance curve always increases, so a fading gust slows the snow without pulling it backwards. Subtracting the distance at the birth of a puff from the current distance tells us how far the wind has carried the steam or powder. The GPU needs only the weather clock to reconstruct the motion.
- **Falling snow.** Each of up to 5,400 flakes has its own fall speed and sideways flutter. Projecting its velocity through the camera gives the angle and length of its streak on screen. Turning the camera preserves the direction of the wind relative to the tracks. Flakes fade near the edges of the yard before wrapping around.
- **Blowing powder.** Gusts lift up to 160 shallow patches of loose snow. Their corners sit at different depths so a wagon can hide part of a patch as it crosses the tracks. The [fragment shader](../src/presentation/weather.frag) breaks up the edges with two scales of noise. The ground texture and footprints stay fixed.
- **Steam and lights.** The stack plume and smaller wisps from the cylinders bend in the same wind. Three scales of noise give the steam uneven edges. The steam picks up the colour of the sky. Lamp haze stays at the fixtures. Both use rectangles facing the camera.
- **Lighting.** The scenery shader fades the directional sunlight and its cast shadows into blue skylight. The renderer raises lamp power smoothly between dusk values of 0.35 and 0.8. Both shaders receive that value so the station lamps, windows, pools of light and halos brighten together. The headlamp and brazier stay lit throughout. Changing the light reuses the baked shadows and existing meshes.
- **Independent controls.** **F** freezes or resumes the weather clock. **T** reverses the lighting transition from its current point, even when the weather is frozen. Direct entry with normal motion starts 15% into a seven-second fade. Choosing a time with the button or keyboard switches to a 1.2-second full fade. A reversal covers only the remaining distance. The time button's `aria-pressed` reports the target and `aria-busy` reports whether the fade is underway.

These are presentation controls. A future mission can drive lighting from simulation events without letting a player change the delivery deadline by freezing the snow.

## The flyover and mission preview

Skipping the arrival on fresh deployment with normal motion leaves a yard pass scheduled at 2.8 seconds of weather time. **G** restarts it from the current view and resumes the weather. The [route](../src/presentation/flight.ts) takes 9.5 seconds, with a crossing at 4.25 seconds. Each pass stores its initial view. Panning or rotating during the pass changes the player's view and the stereo image while the pair continues along its course. **F** also holds the radio cue. With reduced motion enabled at startup the pair is already paused overhead.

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
- **Sound.** **Shift+M** enables a [Web Audio mixer](../src/presentation/engineSound.ts) on a user gesture. Two sources share a synthesized loop with different pitches and starting offsets. Pan follows camera rotation, pitch follows approach and the mix softens with distance. Muting, pausing, leaving the tab or reaching the end releases the sources. Enabling sound late starts a new pass if motion is running. An unavailable device leaves the scene usable.
- **Interface.** The [mission interface](../src/ui/mission.ts) uses German text and starting values from the content modules. The chevrons represent command points. Focus or hover to read their full name. Three order buttons open placement, upgrades and requests. Two more trigger a direct burst or open the air support preview. The objective opens the timetable. **U** controls a written radio cue between 2.25 and 9 seconds. It works muted. During play the [story calls](#story-decisions-and-playback) replace this preview.

## Mission briefing

[The controller](../src/ui/controls.ts) uses `openPlan()` for **B**, the objective strip, the forecast, relevant guide prompts and Pause. It refreshes the [tactical plan](../src/ui/mission.ts), opens `#briefing` and scrolls to the top. The objective, ten wave compositions, timetable and journal come first. The live readout tracks station points, elapsed time, wave and delivery. Setup controls follow the ledger. Difficulty and seed lock after the first order. Earned [training](../src/ui/research.ts) stays selectable throughout setup.

Threats and costs expand independently. Only named threats link to the [archive](#unit-archive). Closing it restores the same row, then closing the plan returns to its own caller. The HUD refreshes prices and AP visibility for the active rules even when Costs is collapsed. Orders, deployment and recovery have their own screens.

The [mission definition](../src/content/mission.ts) supplies the costs and schedules. The [validator](../src/simulation/mission.ts) checks whole values, positive wave sizes and intervals, a working initial station, ordered entries and a viable delivery window before WebGL startup.

[The station rule](../src/simulation/mission.ts) runs after the losses for that tick. A breach at the exact departure deadline can still cause defeat. The first terminal result stops the clock. Both outcomes have a skippable sequence before the report.

```mermaid
flowchart TD
    Clock["Next 50 ms tick"] --> Due["Regenerate points and settle booking or arrival"]
    Due --> Decisions["Latch radio pause or default the carriage when due"]
    Decisions --> Alert["Mark or resolve incoming flights"]
    Alert --> Enter["Admit the slots due on this tick"]
    Enter --> Travel["Move groups, count down captures and settle breaches"]
    Travel --> Orders["Resolve reserved burst and any due air impact"]
    Orders --> Actions["Resolve ground posts then the parked reserve"]
    Actions --> Respond["Update escorts, pressure and truck passengers"]
    Respond --> Wave["Retain falls and wrecks, settle a completed wave"]
    Wave --> Failed{"Station at or below threshold?"}
    Failed -->|Yes| Loss["Station lost"]
    Failed -->|No| Deadline{"Departure reached?"}
    Deadline -->|Yes| Win["Train departed"]
    Deadline -->|No| Holding["Wait for next tick"]
    Win --> Exit["Skippable departure"]
    Exit --> Result["Localized report and letter"]
    Loss --> Hold["Skippable shot of the stranded train"]
    Hold --> Result
```

## Playing a mission

The [arrival scheduler](../src/simulation/column.ts) expands each wave into timed packs. [Selected infantry packs](../src/content/escalation.ts) have per-slot offsets in seconds. A seeded shift moves the whole pack. The five-second forecast and live admissions share the same tick, role, vehicle slot cost and lane calculation. A preview has negative progress and a placeholder ID of zero. It stays outside the run, targeting, collision rules, HUD, rewards and replay log. The renderer recomputes it after a time jump. Calling a wave early advances straight to its first admission. The unsigned seed, wave and index rotate entries across six distinct roads. The [route sampler](../src/content/field.ts) measures each segment and interpolates by distance. Each squad reaches the station in the time assigned to its role regardless of the path length. The site plan, minimap, renderer and player orders share that sampler. The [combat guide](mixed-playtest.md) lists the fictional game values.

[The session](../src/simulation/session.ts) multiplies active elapsed milliseconds by speed and keeps fractional ticks across frames and speed changes. A long visible frame can run several steps. [Play](../src/ui/play.ts) advances only a playing, ongoing mission with a visible page and overlay, no lobby, no open overlay dialog and no archive. It clears the elapsed-time reference while suspended and on dialog close or visibility change. The first active frame establishes a fresh timestamp. **F** controls weather and ambient flights independently.

The diagram tracks simulation transitions. Opening [Pause](#pause-and-input-priority), reading the plan and making an F2 visit leave the mode unchanged. An unanswered radio call also uses paused mode and requires an explicit reply. A terminal status blocks further ticks.

```mermaid
stateDiagram-v2
    [*] --> Setup
    Setup --> Running: Start or confirm early wave
    Running --> TacticalPause: V or confirmed bunker return
    TacticalPause --> Running: Resume or confirm early wave and commit queue
    Running --> Running: Resolve wave and save between waves
    Running --> Radio: Save pending reply
    Radio --> Running: Confirm once and save
    Running --> Running: Commit carriage or apply passenger default
    Running --> Finished: Departure or loss
    Finished --> [*]
    [*] --> TacticalPause: Restore verified checkpoint
    [*] --> Radio: Restore unanswered call
```

- **Placement.** The [site plan](../src/ui/orders.ts) shows candidate positions and the cost before commitment. Only an available building can be occupied. The spare workshop requires the electricians and dusk. Only a prepared grid cell accepts construction. Both reject duplicate posts. A first upgrade chooses one permanent role. After dusk a specialized crew can buy its role’s final upgrade once.
- **Tactical pause.** During setup or play, valid orders apply directly. Paused orders run against a copy, so the next price check sees the reserved funds. The HUD, markers, order sheets and situation tab read `session.preview`. The 3D scene stays at the last committed tick. Undo rebuilds the projection without the last order. Resuming applies the queue once, in order.
- **Delivery.** Booking before 03:30 consumes 150 RM and the only space. On arrival a reservation adds 350 RM once. Unbooked space expires at 03:30. The electricians can still ride with the crew. Priority consumes one command point, doubles post activity and cannot overlap itself. The accepted order locks a duration of 12 seconds, or eight seconds on version 12 Soldier from 05:30. Points recharge once a minute up to three.
- **Early start.** Only a gap before a wave is eligible. The confirmation reads the projected booking and warns before an unreserved delivery expires or the carriage defaults. On confirmation, the session commits queued orders, discards the fractional remainder and awards 20 RM on fresh Soldier and Veteran attempts, or 50 RM on Recruit and older attempts. It processes all intervening ticks, including deadlines, before the next wave begins.

## Rail yard combat

The simulation advances at 20 ticks per second. It never waits for a tracer to arrive, a voice to end or a mesh to finish moving. Duration and cooldown use the same clock as the waves. A burst reserves a valid crew and group for the next tick. An air order stores a location, even when the chosen squad falls before arrival. After movement and breaches the game resolves player orders, then automatic fire. Each ready post selects the reachable group with the earliest deadline. From version 10 an AP position checks visible armored groups first, using that same ordering within each class. Stable array order breaks ties. A fractional deadline lets the boosted rapid upgrade alternate three and two ticks.

```mermaid
flowchart LR
    Yard["Building and factory footprints"] --> Sight["Height and visibility"]
    Sight --> Map["Gold coverage on order plan"]
    Pick["Click a squad or press I"] --> Burst["Choose a ready post with a clear view"]
    Sight --> Burst
    Sight --> Ground["Check both sides and reserve after movement"]
    Ground --> Tick
    Aim["K opens paused overview"] --> Confirm{"Confirm location?"}
    Confirm -->|Cancel| Back["Restore camera, no charge"]
    Confirm -->|Yes| Command["Reserve one point and record the location"]
    Burst --> Session["Apply now or queue in tactical pause"]
    Command --> Session
    Session --> Tick["Combat step on committed run"]
    Tick --> Target{"Armored primary and equipped crew?"}
    Target -->|Yes| AP["AP multiplier and low sound accent"]
    Target -->|No| Normal["Ordinary damage per target"]
    Tick -->|Area neighbors and reserve| Normal
    AP --> Active["Live groups, pressure, recovery and falls"]
    Normal --> Active
    Tick -->|Air support| Active
    Preview["Project groups two seconds ahead"] --> Suggest["Suggest the largest cluster"]
    Suggest -->|Player confirms| Fixed["Store lane and progress"]
    Fixed --> Active
    Active -->|Blast| Tally["Direct defeats and suppressed survivors"]
    Tick --> Flights["Sample aircraft on the mission clock"]
    Flights -->|Falling silhouettes and shadows| Frames
    Flights -->|Ordered dive and pull-up| Dive["One rising Stuka siren"]
    Dive --> Mixer
    Flights -->|Time left to first exposed impact| Whistle["One descending whistle"]
    Whistle --> Mixer
    Active --> Routes["Highlight occupied approaches"]
    Tick --> Gate["Station condition and capture deadline"]
    Gate --> Sign["Report points lost or seconds left"]
    Routes --> Project["Project with the yard camera"]
    Sign --> Project
    Tick --> History["Timed events with increasing IDs"]
    Active --> Models["Crew and infantry poses"]
    History --> Frames["One reusable effect batch"]
    History -->|Recent unplayed cues| Mixer["Stereo battle mixer"]
```

- **Camera and input.** Starting from the original setup view brings the approaches into frame at 88%, clearing the default workshop highlight. An explicit selection or an adjusted camera stays where the player left it. On wide screens the forecast takes the place of the chapter banner. **R** restores the combat framing during play. The air dialog temporarily projects all six roads at 80%, including squads outside a close-up. The previous view returns on close. Dragging still pans. Clicking near a squad takes precedence over selecting the building behind it.
- **Ground cover.** The [yard](../src/content/yard.ts) supplies the four building footprints and the same factory positions used by the scene. The [visibility check](../src/simulation/sight.ts) treats each as a solid box. After the radius check it clips the segment from a [post](../src/content/post.ts) or [parked reserve](../src/simulation/crew.ts) to the group's reference height against each box. The host building is exempt. Touching a wall counts as blocked. A high position can see past a lower roof. Camera rotation, fog, graphics settings, the train and small props cannot change the result.
- **Orders and preview.** The [order map](../src/ui/coverage.ts) projects the same boxes and height limits into SVG masks over the current and proposed range discs. [Combat](../src/simulation/combat.ts) skips obstructed candidates, including on return fire. A blocked click explains the obstruction. The next step checks the reserved group again after movement and returns the cooldown if the view or range was lost. A ground area effect checks visibility from the impact to each nearby group. Air orders and interceptions are independent.
- **Support preview.** The [sight](../src/ui/support.ts) calls [combat](../src/simulation/combat.ts) to project each live group two seconds along its road. The prediction includes known slow ticks, the truck stop and the gate. Version 12 suggests the earliest target covering the most projected positions within ten metres. Players can select a current or projected marker. Only confirmation spends a point. The order stores a fixed lane and progress for undo and replay. No later event can steer the bombs. The blast deals 14 game damage. Surviving armed groups keep moving and cannot shoot for three seconds. The support event carries the direct result to the HUD before the crews act. Older games retain the original point, nine-metre blast and no suppression.
- **Ground upgrades.** An accepted `ap` order attaches to one specialized position, survives replacement and leaves mastery available. [Combat](../src/simulation/combat.ts) checks reach and cover before preferring AP. A directed burst keeps the selected group and prefers a ready equipped crew. Only a direct AP event carries `BattleEvent.ap`. The [battle mixer](../src/presentation/battleSound.ts) adds a short low pulse to the existing sample within the same voice limit. Regular and legacy cues keep their buffers. [Armor tests](../tests/unit/armor.test.ts) cover mixed primary and neighboring hits, reserve attacks and support.
- **Return fire.** Hits add pressure to a nearby active crew. Four marks interrupt a roof post and seven interrupt an ordinary ground post. Since version 9, D withstands ten marks. [Endurance](../src/simulation/combat.ts) supplies the same threshold to combat, the site preview and the pressure bar. A veteran adds one to the threshold. A relief crew absorbs the first ground interruption in each wave. Ground interruptions last two seconds. [Post markers](../src/ui/markers.ts) show the remaining whole seconds, rounded up from `disabledUntil`. The [crew sheet](../src/ui/orders.ts) reads the same tick and pressure threshold. Repeated interruptions can damage a crew on Soldier and Veteran. On Veteran a damaged crew can be lost in a later wave. A shot toward the station without a nearby post is a visual cue. Breaches and completed captures cost station points. Clearing the last pack pays once and clears residual pressure.
- **The station entrance.** The [railway](../src/presentation/railway.ts) places static striped posts, lamps and a crossing at the common [route endpoint](../src/content/field.ts). [The station overlay](../src/ui/station.ts) projects all six SVG paths with one transform and filters them by active lanes. It draws the destination ring, raises the sign for approaching vehicles, reads the capture deadline and accumulates observed losses over a five-second window. A replacement run clears the loss display. The overview diamond uses the same coordinates. These marks ignore pointer events. [The playtest guide](mixed-playtest.md#follow-the-approaches) explains the loss rules.
- **Presentation.** The run retains defeated squads for 144 ticks and events for 46 ticks after their start. [Frame generation](../src/presentation/battleFrames.ts) writes up to 768 quads into one shared buffer. The [vertex](../src/presentation/battle.vert) and [fragment](../src/presentation/battle.frag) shaders render trails, snow spray, smoke, flashes, the warning and impact. The infantry shader fades bodies between 5.5 and 7 seconds after each stagger. A breach draws no fall or explosion. Overflow drops visuals only. Reduced motion keeps the warning and short hit feedback. The [support flight](../src/presentation/flight.ts) temporarily uses the same aircraft pair as the radio pass. With normal motion, **F** freezes the weather and ambient pass. Ordered support follows mission time and pauses with **V**.
- **Sound.** A user gesture enables the battle mixer on the existing aircraft audio context. It synthesizes short buffers locally and varies pitch, level and stereo position. The mixer skips stale events, caps overlapping sources and stops on mute, suspension or a hidden page. Returning from a checkpoint never replays the entire sound history.

## Mixed waves and hostile flights

[The wave mix](../src/content/escalation.ts) supplies one-based wave numbers and zero-based pack offsets. The schedule has 274 slots. Trucks and cars replace two slots each, tanks replace four. The slot cursor advances once for every replaced slot. A separate counter gives every actual arrival, including passengers, a unique ID. The first two roads have room for vehicles. A command car's escort stores its ID, so another car cannot inherit the link.

```mermaid
flowchart TD
    Plan["Wave and pack data"] --> Forecast["Helmet, vehicle and flight symbols in the plan and forecast"]
    Plan --> Clock["Pack tick, seeded shift and slot offset"]
    Clock -->|Up to five seconds early| Preview["Render and sound only"]
    Clock -->|Due now| Enter["Assign live ID and consume slots"]
    Enter --> Truck{"Truck reaches its stop?"}
    Truck -->|Yes| Two["Two squads and a returning truck"]
    Truck -->|Stopped early| One["One squad and a wreck"]
    Enter --> Car["Car and linked foot squads"]
    Car -->|Car gone| Foot["Survivors lose the pressure bonus"]
    Enter --> Tank["Tank arrives at station"]
    Tank --> Timer{"Eight seconds elapsed?"}
    Timer -->|Removed first| Clear["No loss"]
    Timer -->|Yes| Loss["Deduct 20 once"]
    One --> Done["Wait for every active group and scheduled slot"]
    Two --> Done
    Foot --> Done
    Clear --> Done
    Loss --> Done
    Done --> Reward["Pay once, reset pressure and relief"]
```

A returning truck is visual for seven seconds. Its passengers join the active list after the current combat step. Moving vehicles can lose half their speed for three seconds once. The capture deadline uses absolute ticks and stays fixed through slowdown. The reserve moves to a parking bay in four seconds, then acts once every 1.75 seconds while a group is in reach. Its curved route and wheel motion are presentation details.

```mermaid
sequenceDiagram
    participant Time as Mission clock
    participant Crew as Crew rules
    participant HUD as Alerts and markers
    participant Scene as Scene and mixer
    Time->>Crew: 18 seconds before impact
    opt Soldier version 12 in waves nine and ten
        Crew->>Crew: Rank ground crews by credits and select the pair
    end
    Crew->>HUD: Mark distinct ground sites and preview AA coverage
    Crew->>Scene: Start warning and siren
    opt Orders before impact
        HUD->>Crew: Upgrade AA or spend one point on blackout
        Crew-->>HUD: Refresh exposed sites and duration
    end
    opt Exposed site
        Time->>Scene: Sample the release 1.2 seconds before impact
        Scene->>Scene: Start or update one shared whistle
        Crew-->>Scene: Cancel the drop if the site gains coverage
    end
    Time->>Crew: Impact tick
    alt Covered site
        Crew->>Scene: Bank away and credit the crew
        opt Covered by the tower from version 9
            Crew->>HUD: Count down nine seconds on fresh Soldier, three otherwise
        end
    else Exposed site
        Crew->>Scene: Retain a scar and interrupt for six or two seconds
    end
    Time->>Scene: End flyout after three seconds
    Time->>Crew: Clear the alert when relief ends
```

On version 12 Soldier, the last two warnings rank eligible crews by cumulative credits, breaking ties by site ID. The first target is the leader. When the seed plus wave number is divisible by three, a third crew with positive credit replaces the runner-up. The first raid and other rulesets use deployment order.

Each basic AA crew supplies one response and a mastered one supplies two. The marked locations stay fixed. Upgrades change coverage before impact. From version 9 the tower responds first. The [coverage preview](../src/simulation/crew.ts) records its subset of covered sites in `air.towerCover` and freezes this list on impact. The combat step still records a return event but adds no pressure at those sites while relief lasts. The [aircraft](../src/presentation/airRaid.ts) leaves after 60 ticks. The simulation retains a successful tower response for 180 ticks on version 12 Soldier and 60 ticks otherwise. This does not cancel damage, cooldowns or existing pressure. A blackout shortens every uncovered interruption in that raid. None of the flights deduct station points. The clock, pause queue and checkpoint replay use the same rules.

Four vehicle batches and a [shared ground pass](../src/presentation/vehicles.ts) draw original [models](../src/presentation/vehicleModels.ts), shadows, lamps and disturbed snow. [Road motion](../src/presentation/roadMotion.ts) samples both axles and preserves a truck's stopping distance as it reverses. [Wheel marks](../src/presentation/vehicleGround.frag) follow each bend and stay fixed in the snow while the model moves. The six most recent wrecks settle into low hulls between 17 and 29 seconds after impact. Smoke thins over 90 seconds. The last 18 impact records drive craters and temporary fire. Low reduces the number of smoke layers and visible breaths. Reduced motion suppresses breath and retreating snow spray and keeps damage cues still.

The shared aircraft material supports two friendly and two independently timed hostile models. Reduced motion holds beams and hostile poses steady. The [combat mixer](../src/presentation/battleSound.ts) caches 19 synthesized clips. Its channel limits allow up to 20 concurrent voices, including four engine loops, one dive siren and one falling whistle. A support impact has an explicit source so a burning vehicle or a hostile pass never triggers the friendly flyout.

**Air drops.** [Frame generation](../src/presentation/battleFrames.ts) samples the [support pair](../src/presentation/flight.ts) at 1.30 and 0.95 seconds before the shared road impact. Each exposed [hostile flight](../src/presentation/airRaid.ts) releases 1.2 seconds before its own [visible impact](../src/presentation/aftermath.ts) on a roof or at an outpost. Coverage cancels that site's animation immediately. Blackout leaves it visible. The current mission tick determines the position and direction of each silhouette, so replay and pause need no extra state.

The shared effect batch draws the silhouette, pale trail and ground shadow before processing recent combat events. A light rim keeps the shape visible over dark roofs. At impact the existing flash takes over. The simulation owns the original hit count and timing. Reduced motion omits the descent. [Frame tests](../tests/unit/battleFrames.test.ts) cover simultaneous passes, late coverage and visibility at 720p. The [browser test](../tests/browser/mission.spec.ts) freezes weather during an order.

**Dive audio.** Only a committed support order starts the [Stuka siren](voices.md#playback-and-checks). One loop follows the midpoint of the [rendered pair](../src/presentation/flight.ts) across the camera. It rises from two seconds before impact to the lead plane's low point one second before impact. Pitch and volume then fall until the wingman pulls up 0.35 seconds later. Level passes, the departure and hostile aircraft never start this loop.

**Drop audio.** The renderer and mixer share release times. Each mission tick, the nearest upcoming impact among falling bombs determines the pitch, level and stereo position of one whistle. Ties favor friendly support. The whistle fades out when the last drop lands or gains coverage. Both loops follow mission speed and resume at the current pitch after a mute or pause. The earlier hostile warning remains separate. [Mixer tests](../tests/unit/battleSound.test.ts) exercise timing, coverage, overlap and resume.

**Yard debris.** [Crew history](../src/simulation/crew.ts) retains at most two separated infantry drops per wave and up to ten scrap locations as hulls leave the six detailed wreck slots. The [debris renderer](../src/presentation/yardDebris.ts) moves prebuilt geometry in one non-pickable mesh using the yard material. It places packs beside the routes after a one-second delay, keeps low scrap at retired hull sites and leaves timber where a ground post suffered damage. It updates on a new run or a change to the visible set. Replay reconstructs the locations from orders. No debris enters cover, movement or selection.

## Story decisions and playback

The [mission schedule](../src/content/mission.ts) uses absolute mission seconds. The [run](../src/simulation/run.ts) converts these to integer ticks. The [session](../src/simulation/session.ts) stops at tick 4,300 even if a single long frame at 3× would cross the entire decision. It discards unused elapsed time. The incoming countdown then reads 01:20. The free answer keeps the schedule. The paid answer deducts one point and adds thirty seconds to the local arrival in one operation. Both answers resume the previous speed.

```mermaid
flowchart TD
    Start["03:35 · Save and pause"] --> Reply{"Radio reply"}
    Reply -->|Free| Normal["04:55 · Cargo if booked"]
    Reply -->|One point| Hold["05:25 · Crew and any booked cargo"]
    Normal --> Shut["05:30 · Show closed signs"]
    Hold --> Open["05:30 · Light windows and unlock workshop"]
    Shut --> Request["06:30 · Archive request"]
    Open --> Request
    Request --> Window{"07:30 · Last carriage"}
    Window -->|Choose people| People["Passengers board"]
    Window -->|No order by 09:30| People
    Window -->|Choose files| Files["Load archive cases"]
    People --> Left["Files stay at the station"]
    Files --> Waiting["People stay at the station"]
    Left --> End["10:30 · Depart if operational"]
    Waiting --> End
    End --> Exit{"Skip or reduced motion?"}
    Exit -->|No| Departure["Ten visible seconds of train and flight"]
    Exit -->|Yes| Letter["Manifest, fictional letter and historical context"]
    Departure --> Letter
```

- **Camera and sound.** [Controls](../src/ui/controls.ts) remember the prior view, frame the workshop and start a pass. Skipping the flight leaves the question open. A reply restores the prior selection and camera. The two aircraft, [speech player](../src/presentation/voice.ts) and optional captions have no authority over the simulation. The game keeps both costs and consequences visible with captions off. A single local MP3 plays at a time. Muting or hiding the tab interrupts it.
- **World state.** Starting the clock sets afternoon lighting. Dusk begins at 05:30. Seven window circuits light in sequence on the crew branch. The [platform](../src/presentation/platform.ts) reads the run on each draw, so a replay restores the correct props without replaying prior announcements. The dispatch and tactical plan also explain the current state. The [marker layer](../src/ui/markers.ts) reserves room for the clock and its notices at every rotation.
- **Assignment and report.** Previewing either cargo pauses time. Confirmation writes the order once. At 09:30 a still-open carriage defaults to passengers. Failure at any time leaves the train in place. On success the [departure shot](../src/presentation/departureShot.ts) accelerates the train along its track for ten visible seconds. Matching lights and steam move with it. Reduced motion and skip show the final frame immediately. Opening the report again only renders the frozen result.

## Wave and departure cues

The [frame controller](../src/ui/controls.ts) compares the number of cleared waves immediately before and after the live update. The [shot sampler](../src/presentation/waveShot.ts) accepts a single new clear with a fallen squad or wreck from the last six ticks and no simultaneous or later breach. A truck unloading into an active wave cannot trigger it. Loading a checkpoint establishes the starting count. No new fields enter the version 4 command log.

```mermaid
flowchart TD
    Step["Advance the live session"] --> Clear{"Fresh wave-ending defeat?"}
    Clear -->|No| Fall{"Fresh infantry fall and cries enabled?"}
    Fall -->|Yes| Ready{"Seven audio seconds since the last cry?"}
    Ready -->|Yes or first fall| Call["One short call from the latest fall"]
    Clear -->|Yes| Kind{"Final group?"}
    Kind -->|Infantry| Cry["Optional long cry and landing"]
    Kind -->|Vehicle| Crash["Full metal crash"]
    Clear -->|Yes| Move{"Camera enabled and motion allowed?"}
    Move -->|Yes| Shot["Sample a temporary elevated view"]
    Shot --> Scale["Ease mission time back from 0.22x"]
    Scale --> Step
    Shot --> Draw["Sample poses and project the yard"]
    Move -->|No| Draw
    Step --> End{"Successful departure?"}
    End -->|Yes| Time["Visible exit seconds until skip or report"]
    Time --> Train["Position, whistle, exhaust and wheel rhythm"]
    Time --> Pass["Two planes and stereo engine positions"]
    Train --> Draw
    Pass --> Draw
    Cry --> Mix["Shared audio device when enabled"]
    Crash --> Mix
    Call --> Mix
    Pass --> Mix
    Train --> Mix
```

- **Temporary framing.** A single scene pick at the projected group position checks for a blocking building. A 1.35-second push tightens the view up to 2.1 times its starting magnification, capped at 185%. Only an obstruction increases pitch from 36° to 72°. After a 1.1-second hold, a 1.4-second pullback returns to the unchanged base camera. Camera input, a speed change, another wave, pause, hidden page or reduced motion cancels it.
- **Time.** The shot uses visible frame time. [Play](../src/ui/play.ts) scales the elapsed input to [Session](../src/simulation/session.ts) so that even at 3× the mission advances at 0.22× until the pullback. The multiplier eases back to one while the selected speed stays intact. Only the renderer reads a fractional tick during the shot for smooth motion between 50 ms steps. The rule engine, orders and checkpoints keep their integer ticks. Disabling the camera also disables the time change.
- **Sound.** The [mixer](../src/presentation/battleSound.ts) caches [three short calls, two extended cries and a mechanical crash](../src/presentation/reactionSound.ts). It takes the newest infantry fall since the previous update, up to five ticks old, regardless of squad ID. The first call is a cry, followed in rotation by a gasp and a groan. Each starts 95 ms after the impact. A seven-second interval on the audio clock limits short calls at every mission speed. The final defeat silences any short call and selects its sound by group type, independent of the camera setting. Ordinary wrecks reuse the crash at reduced gain and increased speed. Turning off cries leaves mechanical sounds intact. Muting, pausing and replay discard old events.
- **Train.** The [playback controller](../src/ui/playback.ts) supplies visible departure seconds to both the flight and [rail mixer](../src/presentation/trainSound.ts). The latter samples distance from the same acceleration curve as the scene. The pass crosses at 4.25 seconds, even with ambient weather frozen. Hiding the page stops the sources. Returning resumes the train at the picture offset. The report stops the pass and rail track together.

## Station refinement

[The walkthrough](station-review.md) follows the tenth wave into the report. The diagram separates simulation ticks, visible frame time and local storage. All timings in the balance rules use 20 ticks per mission second.

```mermaid
flowchart LR
    Setup["Deployment, tactical plan and seed"] --> Session["Session and accepted orders"]
    Session --> Run["Run at 20 Hz"]
    Run --> Crew["Pressure and interruptions per wave"]
    Crew --> Cost["Damage, repair or replacement"]
    Cost --> Run
    Run --> Arrival["Seeded arrivals and optional freight"]
    Arrival --> Run
    Run --> Curve["Difficulty and checkpoint version"]
    Curve --> Roles["Guard mix, area damage and early reward"]
    Roles --> Arrival
    Curve --> Check["Version 12 for fresh games, 7 to 11 for older attempts"]
    Check --> Prices["Rapid fire costs 100 RM from version 11, otherwise 200 RM"]
    Prices --> Orders["Tactical plan, orders, paused preview and archive"]
    Prices --> Run
    Curve --> Armor["Ordinary resistance or AP"]
    Armor --> Run
    Curve -->|Veteran wave six onward| Crew
    Curve --> Sites["D endurance and tower relief"]
    Sites --> Crew
    Curve -->|Soldier from version 12| Late["Closing pack intervals and paired raids"]
    Late --> Run
    Late -->|From dusk| Timing["40% damage penalty and eight-second priority"]
    Timing --> Crew
    Run --> Traces["Packs, scrap and post damage"]
    Traces --> Scene
    Check -->|validate and replay| Session
    Run --> Cues["Station condition and train clock"]
    Cues --> Scene["Lights, boarding and winter front"]
    Cues --> Mix["Station mixer"]
    Cues -->|All threats resolved| Platform["Platform shot and music lift"]
    Platform -->|Clock reaches departure| Train["Existing departure and flyover"]
    Screen["Yard dialogs and settings"] -->|Hold mission time| Mix
    Mix -->|Play and dialogs| Weather["Wind, steam and distant echoes"]
    Weather -->|Occasional steam release before 09:30| Horn["Long whistle or short pair"]
    Mix -.->|Fade for speech or a radio decision| Horn
    Mix -->|Live play| Steps["Footsteps and timed platform cues"]
    Mix -->|Play and departure| Music["Yard, countdown and departure themes"]
    Cues -->|Final minute| Steps
    Run --> End["Departure or station loss"]
    End --> Movie["Visible time or skip"]
    Movie --> Report["Letter and chronology"]
    Run --> Breach["Wave, route and points lost"]
    Breach --> Report
    Curve --> Scores["Last and best by curve, difficulty and training"]
    End --> Scores
    Scores --> Report
```

**Difficulty.** [Station rules](../src/simulation/rules.ts) select one set of values for the whole attempt. Recruit and games restored from versions 5–7 retain the original economy and role mix. Version 9 adds the site bonuses on every difficulty. Soldier and Veteran from version 8 onward use the [revised values](balance.md#fresh-soldier-and-veteran-games). From wave six the column planner gives a second role slot to guards only where it would otherwise produce a regular squad. Both the fog preview and admission call the same planner. The upgrade sheet and combat read the same area damage. The early-start confirmation, notice and reward also share one value.

**Closing pressure.** On version 12 Soldier, the four packs after the 09:50 tank each close the gap by half a second. The planner subtracts 10, 20, 30 and 40 ticks from their original times before applying seeded drift and individual stagger. Admission and the fog preview share these times. From 05:30 a damaged crew adds 40% to the interval on its next attack. Repair restores the base interval. The opening, other difficulties and previous versions retain 20%. See the [pressure checks](../tests/unit/latePressure.test.ts), [order tests](../tests/unit/supportOrders.test.ts) and [balance comparison](balance.md#how-soon-can-the-player-stop-giving-orders).

**Orders and replay.** [The tactical plan](../src/ui/refinement.ts) applies a difficulty and seed only before the first order. [The session](../src/simulation/session.ts) rejects changes once commands exist. [The column planner](../src/simulation/column.ts) derives a stable value per pack. The first pack also drives the seven-second route highlight. No renderer or sound generator consumes simulation randomness. [Crew rules](../src/simulation/crew.ts) count interruptions within a wave. The fifth damages a crew on Soldier or Veteran. On Veteran from version 10 onward, the fourth is sufficient from wave six onward. Only Veteran can lose an unrepaired crew in a later wave. [The balance table](balance.md) covers the costs and cash flow. The plan, order sheet, archive totals and simulation use the same rapid-fire price from `costsFor(run)`. The paused preview replays queued orders on a copy. Only a resumed order debits the committed run.

**Presentation.** [Station cues](../src/presentation/stationCues.ts) reconstruct wear at 75, 50, 25 and zero, night, storm intensity, boiler pulses, door and signal from the live run. The two squalls peak at 07:33–07:46 and 09:33–09:40. Station workers and boarding figures share a dynamic batch with the signal, pennant and moving wires. It stays outside the pick list and baked shadows. The late platform walk shows passengers or a porter. The signal changes at 10:00 and the shutter closes by 10:03. Reduced motion removes flicker and camera moves. The [departure view](../src/presentation/departureShot.ts) follows one of two ten-second paths. Failure uses a 4.2-second hold on the stopped train. Neither path advances the run.

**Sound.** [Playback](../src/ui/playback.ts) prioritizes decisions and station announcements over crew events. At 09:30 the automatic choice uses a combined passenger and countdown line. The [station mixer](../src/presentation/yardSound.ts) shares the aircraft device. It pans short effects relative to the camera, schedules wind from the winter front and loads score tracks on demand. At 09:00 it can preload the 20-second countdown loop. From 09:30 this replaces the yard music and the mixer can preload the departure theme. The score continues between groups, then fades from 10:25. The shared timetable drives vents at 09:45, 10:08 and 10:25, a signal at 10:00, a whistle at 10:15 and a platform warning at 10:21. Only an active draw may start a decoded track. Speech lowers the score and combat bus. Hiding the tab, returning to the bunker or muting stops the sources. The [music and voice notes](voices.md) document production and tests.

**Clear platform.** [The end shot](../src/presentation/departureShot.ts) requires ten cleared waves, a surviving station and no live groups, pending support or hostile raid. After the last combat shot, [controls](../src/ui/controls.ts) ease the elevated view toward the locomotive and return to the player’s framing over the last three seconds. A pan or turn dismisses it. Reduced motion and the camera preference bypass the move. Steam and the existing countdown score rise while the platform is clear. No orders, time or save data depend on this shot. The departure and escort still start at 10:30.

**Dialog ambience.** [Mission controls](../src/ui/play.ts) use the same open-dialog check for clock suspension and [audio selection](../src/ui/controls.ts). Opening a sheet requests a frame even if the weather is frozen. The mixer keeps the existing wind loop, fades the score and stops footsteps and timed signals. A single 400 ms timer samples the audio clock for gusts, steam and distant echoes while the mission tick stays fixed. It never requests a draw or advances the simulation. The report retains wind alone. Resuming play or silencing the station clears the timer.

**Waiting train.** The mixer uses the existing steam schedule in both modes. The first release is ordinary steam. After 18 audio seconds a release can use one of two [synthesized whistles](../src/presentation/trainSound.ts) cached on first use. The mixer alternates calls, pans them from the engine and waits 60–80 audio seconds before the next eligible release. Muting and resuming cannot shorten the interval. The mixer fades an active call when speech begins, the radio awaits a reply, the clock reaches 09:30 or the mission ends. Whistles require no extra timers or saved state.

**Interface and history.** The scale preference under `feldgrau.settings.scale` changes the edge controls only. It caps at 100% in windows at most 1120 pixels wide or 590 pixels tall. The projection still uses CSS pixels. The [results adapter](../src/ui/refinement.ts) caches one result per completed run. Keys begin with `feldgrau.stalingrad.record.`, followed by `v12.` for fresh games, the difficulty and an optional `.trained` suffix. Versions 9–11 retain their own prefixes. Version 8 Soldier and Veteran keep `v8.`. Version 8 Recruit and earlier attempts use no version prefix. A blocked write keeps results in memory. Each new attempt also reads the stored record so a higher result already written by another tab survives. Previous and best points, spending, site credits and the incident list are separate from the letter. For a breach or completed capture the combat step records the active wave, lane and actual point deduction. The [report](../src/ui/refinement.ts) draws the same six routes as the plan, highlights the recorded lane and prints its name so the result remains usable without color.

## Local playtest records

Only the loopback development client attaches the [recorder](../src/development/playtest.ts) to the live session after startup replay. It copies committed game values into independent snapshots. Wave events come from inside the fixed clock so a slow frame can capture several waves. Internal replays, lesson exercises and film runs have no observer.

```mermaid
flowchart TD
    Live["Live session"] -->|Checkpoint via play| Store["Browser storage"]
    Live -->|Development observer| Event{"Session event"}
    Event -->|Play, committed order, progress or wave| Snapshot["Start or update one attempt"]
    Snapshot -->|Ongoing| Partial["Partial record"]
    Snapshot -->|Terminal| Result["Departed or station lost"]
    Event -->|Successful Load or confirmed Restart| Active{"Recording active?"}
    Active -->|Yes| Recovery["Close old attempt as retried or restarted"]
    Active -->|No| Ignore["No sample"]
    Partial --> Writer["Local Vite socket and writer"]
    Result --> Writer
    Recovery --> Writer
    Writer -->|Replace by attempt ID| Disk["Ignored JSON files"]
    Disk -->|Read on request| Agent["Local agent"]
```

Menu visits, cancellations and failed loads send no sample. Confirming a return to the bunker while playing produces ordinary pause progress. A successful Load or confirmed Restart closes an active recording exactly once, before the session replaces the run. Recovery before any recorded action or after a result creates no extra attempt. A reply to a restored call can start a recording before the first manual resume.

The [Vite plugin](../tools/playtest/files.ts) validates the attempt ID, setup, timing and event structure. Only a matching partial attempt can advance. Older updates cannot rewind it, and completed files stay closed across server restarts. The writer caps each formatted record at 256 KiB and renames a temporary file into place. It excludes the directory from file serving and hot reload. The game never waits for a write. The production build excludes the observer and sender. See [record fields and limitations](playtesting.md) and the [capture](../tests/unit/playtest.test.ts) and [file tests](../tests/unit/playtestFiles.test.ts).

## Checkpoint replay

The [browser adapter](../src/ui/play.ts) stores one JSON string under `feldgrau.stalingrad.checkpoint` in the current origin's local storage. The [session](../src/simulation/session.ts) saves after the 100 RM reward for each of waves one through nine, at the radio pause, immediately after the reply and on assignment or default. The newest checkpoint replaces its predecessor.

**Continue** uses the run already in memory. **Load checkpoint** in [Pause](../src/ui/pause.ts) uses `session.saved`. The menu displays the live time and the checkpoint's own tick converted to whole seconds. A missing checkpoint or pending call disables Load and gives a reason. Reading the times requires no storage access or replay.

```mermaid
flowchart TD
    Pause["Pause over yard, call or result"] -->|Load when available| Load["Warn about progress since saved time and all reservations"]
    Load -->|Cancel| Pause
    Load -->|Confirm| Retry{"Session.retry succeeds?"}
    Retry -->|No| Error["Keep caller, run and queue. Show error in Pause"]
    Retry -->|Yes| Restore["Replace run and clear queue"]
    Restore --> Paused["Tactical pause or unanswered call"]
    Pause -->|Restart| Level["Choose difficulty, current level selected"]
    Level -->|Cancel| Pause
    Level -->|Next| Warning["Confirm discarding attempt and checkpoint"]
    Warning -->|Cancel| Level
    Warning -->|Confirm| Fresh["Restart once, configure level and retain seed"]
    Fresh --> Clear["Clear in-memory slot and attempt storage removal"]
    Clear --> Setup["Setup at 00:00, normal speed, training off"]
```

- **Load.** `loadCheckpoint()` asks `Session.retry()` to validate the in-memory string before changing the attempt. On failure the attempt stays intact and Pause shows a localized error. Success restores the saved rules, seed, difficulty, speed, training and radio state. `discoveries.restored()` silently merges validated encounters.
- **Restart.** The proposed level stays local to the menu until the second confirmation. `restartMission()` retains the seed, calls `Session.restart()` once, then applies `Session.configure(level, seed)` under current rules and remembers that level. Setup opens directly without the arrival. The queue is empty. The collection, records, earned training and independent preferences survive.
- **Shared return.** Successful recovery dismisses stale report and radio dialogs, refreshes the full HUD, resets elapsed time and returns focus to the yard. The next frame detects the replacement run, resets playback and opens a pending call when required. Restart also restores the setup camera and workshop selection.

**Replay format.** Fresh games write version 12. Before replaying the first order the session maps versions 5–7 to `run.ruleVersion` 7 and keeps versions 8–12 unchanged. Subsequent checkpoints save that rule version. Versions 8–12 reject legacy transition fields. Versions through 4 use incompatible arrival and reward rules. The record includes version, difficulty, seed, training flag and optional veteran site, completed wave, tick, speed and ordered commands with their issue ticks. Early starts, replies and explicit assignments are commands. The passenger default follows from the clock.

```mermaid
sequenceDiagram
    participant UI as Browser adapter
    participant Session
    participant Rules as Mission rules
    participant Store as Local storage
    Rules-->>Session: Wave rewarded or story boundary reached
    Session-->>UI: New serialized checkpoint
    UI->>Store: Replace single slot
    alt Page startup
        UI->>Store: Read once
        Store-->>UI: Candidate checkpoint
        UI->>Session: Construct with candidate
    else Confirmed Load
        UI->>Session: Retry the in-memory checkpoint
    end
    Session->>Rules: Recreate from rule version, difficulty, seed and training choice
    opt Migrated timetable
        Session->>Rules: Keep simultaneous arrivals for previously started waves
    end
    opt Original version 5 cover transition
        Session->>Rules: Replay distance-only orders through the original checkpoint
        Rules-->>Session: Confirm the saved boundary and enable cover
    end
    Session->>Rules: Replay remaining timed orders with cover
    Rules-->>Session: Regenerated checkpoint
    alt Exact match
        Session-->>UI: Restore paused run for title Continue or immediate return after Load
    else Invalid or incompatible
        Session-->>UI: Start fresh on launch or leave current attempt intact on failed Load
    end
```

A version 5 restore reconstructs the recorded portion with the original distance checks. Reaching the saved tick at a genuine checkpoint enables cover for new orders. Later checkpoints carry that tick in `legacyThrough` so retry reproduces both portions. A version 7 save migrated from versions 5 or 6 also records the number of waves already started on the original timetable in `packedWaves`. This includes an active wave at a radio or carriage checkpoint. A later retry reproduces each transition independently. Restart clears both fields. [Cover tests](../tests/unit/sight.test.ts) and [arrival tests](../tests/unit/approach.test.ts) exercise older orders, a mid-wave save and rejection of invented boundaries.

Replay is bounded to 32,768 characters, 320 commands including direct bursts and repeated reserve moves and the 10:30 mission duration. It validates the version, clock, difficulty, seed, speed and order history, then requires an exact match to the regenerated checkpoint. Balances, groups and rewards are reconstructed. No arrival callback or reward is repeated on load. This is a consistency check, with no tamper protection. Bump the version if a rules, map or save change makes a replay incompatible.

A blocked write leaves Load available in memory and shows a warning. A confirmed restart clears the in-memory checkpoint and removes the stored slot, including any invalid candidate. If removal fails, Load stays disabled in the new setup and a separate warning explains that reloading may bring back the old checkpoint. A subsequent confirmed restart tries removal again. Successful removal or the next successful checkpoint write clears the warning. Different browsers, profiles and origins have separate slots. Campaign saves, export, general migration and offline recovery are future work.

The [training adapter](../src/ui/research.ts) writes a separate versioned award under `feldgrau.stalingrad.research` after a successful departure. It records the site of the most experienced veteran ground crew, or null if none qualified. The tactical plan offers the bonus before the clock starts. Switching it on or off recomputes initial experience for existing crews. New posts use the same calculation. The active checkpoint contains a snapshot of the choice, so a later award cannot alter a retry. Restart clears checkpoint progress and leaves training available but off. Blocked storage retains the award in memory for this page.

## Graphics presets

The graphics and display group in settings selects a [preset](../src/presentation/quality.ts) for this page session. High preserves the winter yard's original texture sizes and particle counts. Changing graphics quality rebuilds the two maps from the same geometry and seed, releases the old textures and changes the weather mesh indices. Steam, lamp haze, both aircraft, selectable meshes and the DOM stay in place.

| Preset | Maximum 3D buffer | Map side in pixels | Shadow samples | Flakes and powder patches |
| --- | --- | ---: | ---: | ---: |
| Low | 1280 × 720 | 512 | 2 | 1,350 and 40 |
| Medium | 1920 × 1080 | 1,024 | 4 | 2,700 and 80 |
| High | 2560 × 1440 | 2,048 | 5 | 5,400 and 160 |
| Ultra | 3840 × 2160 | 4,096 | 8 | 5,400 and 160 |

Low uses simple aircraft shadows and distance fog. The other presets add a low mist layer and more detailed shadows. Ultra adds a highlight on steel. Resolution scales down to fit the selected envelope while retaining the canvas aspect ratio. The renderer never enlarges a smaller native buffer. Automatic quality adjustment and volumetric effects remain proposals in the [technical design](technical-design.md#performance-targets).

## Selecting a building

Press **0** to clear the initial selection, then click the workshop. The diagram follows a primary click with the overlay visible.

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
- **Keyboard and buttons.** Yard keys **1–4** index directly into `sites`. **0** clears the selection. The previous and next buttons call `adjacentSite`. All paths converge on `showSite`. Keep the original site references because cycling and the selection counter use `sites.indexOf`.
- **Outline.** The panel projects approximate foundation, eave and roof corners and joins their outermost points into an SVG polygon. The outline stays visible through intervening scenery. Clicking still tests the 3D mesh, so an empty corner inside the outline can miss.
- **Navigation.** [Controls](../src/ui/controls.ts) handles **Shift+M** for sound before dispatching **M** to [the HUD](../src/ui/play.ts). The HUD keeps one visibility choice per layout for this page session. CSS chooses the initial full layout based on available space. Compact play starts with navigation hidden. The first press checks actual map visibility so a short screen can reveal it. The `data-navigation` attribute controls the minimap, compass and camera buttons together. The underlying camera, mission clock and saved commands do not change.
- **Modes.** During play **Tab** toggles the compact layout with `data-minimal`. The overlay stays interactive for unit clicks, flags, reserve placement and quick orders. The gate sign, urgent alerts and enabled captions remain. **Esc** opens Pause in either layout. **P** hides the entire overlay and suspends the clock for photography. **Tab** cannot change layouts while the overlay is hidden. **P** or **Esc** restores the prior layout and its map preference. Both layouts support camera movement. Radio decisions, endings and successful recovery restore the full HUD.

## Camera coordinates

The camera uses **orthographic projection**. Two equal buildings appear the same size at the same zoom, even if one is farther away. The [scene camera](../src/presentation/scene.ts) and [screen projection](../src/presentation/view.ts) must agree for the outline to follow a roof.

| Space | Convention |
| --- | --- |
| Yard | Metres. Tracks run along X, Z spans the ground across the tracks and Y is height. The textured yard spans 160 m. The camera targets a point 1 m above ground and clamps its X and Z coordinates independently to ±18 m. |
| View | `x` and `z` locate the target. Bearing is `34° + 90° × turn`. A fractional `turn` represents a turn in progress. Normal downward pitch is 36°. The [wave camera](#wave-and-departure-cues) can briefly raise it over roofs. Zoom ranges from 0.8 to 1.85. |
| Interface | CSS pixels from the top left. The scale in pixels per metre before foreshortening is `min(width / 68, height / 43) × zoom`. The canvas fills the window, so pointer coordinates currently need no offset. |
| WebGL | The drawing buffer uses the smallest of the device pixel ratio and the two [preset limits](#graphics-presets) divided by the respective CSS dimensions. The SVG and text keep their CSS dimensions regardless of this cap. |

**Worked example.** At 1280 × 720 and 100% zoom, the scale is 16.74 CSS pixels per metre. The workshop sits at X = 10, Z = −14. Its midpoint is 2.35 m above ground. From the home view, `project` puts that point near pixel (910, 401). After **E**, the bearing is 124° and `reveal` also shifts the camera target to leave room for the controls. The same midpoint lands near (741, 218).

[The minimap](../src/ui/map.ts) draws a 100 × 72 m schematic with Z pointing up. Its rotated rectangle represents the visible ground. The rectangle's centre is offset from the camera target because the camera looks through a point 1 m above the ground. Clicking the map converts its local coordinates back into a bounded camera target.

**Why a selection can leave the screen.** A visible selection influences the framing on turns and keyboard or toolbar zoom. Wheel zoom keeps the cursor's ground point anchored where the pan limits allow. When zooming in over the selected building, the camera also keeps the roof clear of the resource strip and the two-line radio cue. Free panning can also move the selection off screen. **Space** brings it back into view.

## Frame scheduling

The [controls](../src/ui/controls.ts) share a single pending `requestAnimationFrame` callback between input, camera turns, lighting, weather and the mission clock. Input and camera turns get the next available frame. During active play it samples every available frame. With the mission stopped and no camera or input change, the callback waits for at least 32 ms between draws, about 30 draws per second on a 60 Hz display.

```mermaid
flowchart TD
    Event["Input, resize, restore or tab shown"] --> Queue["Request one frame"]
    Queue --> Viewer{"Archive open?"}
    Viewer -->|Yes| Inspection["Draw inspection if needed"]
    Inspection -->|More frames needed| Queue
    Viewer -->|No| Location{"Title, bunker or arrival open?"}
    Location -->|Yes| Menu["Refresh bunker if visible and stop yard work"]
    Location -->|No| Due{"Playing, input, turn or 32 ms elapsed?"}
    Due -->|No| Queue
    Due -->|Yes| Step["Advance camera, weather and active mission ticks"]
    Step --> Dirty{"View, atmosphere or models changed?"}
    Dirty -->|Yes| Render["Draw 3D scene"]
    Dirty -->|No| Panel["Refresh overlay if needed"]
    Render --> Panel
    Panel --> More{"Turning, fading, playing, departing or weather running?"}
    More -->|Yes| Queue
    More -->|No| Idle["Wait for another event"]
```

- **Camera.** A turn eases the target and bearing over 300 ms. A new turn builds on the pending destination. The renderer recomputes the camera and particle scale when `x`, `z`, `turn`, `elevation` or `zoom` changes, on the first frame and after a resize.
- **Redraws.** A change to weather time or lighting redraws the scene even if the camera stays still. Weather alone leaves the selection, minimap and camera controls untouched. When camera, atmosphere and mission models match the previous draw, an interface update can reuse the existing 3D image.
- **Pauses.** With mission and weather stopped and no turn or fade in progress, scheduling stops until the next event. Hiding the tab cancels the pending callback and resets the time reference. The weather and fade advance by at most 100 ms per draw to avoid large jumps after a stall.
- **Reduced motion.** The yard opens at dusk with the weather frozen. Turning and switching the light are immediate. Players can still resume snow and steam. A single media query change handler updates the preference for all three effects together. Enabling reduced motion during a turn or fade settles it at its destination and freezes the weather.

### Measuring camera movement

The [benchmark runner](../tools/benchmark/run.mjs) uses Playwright to load the production files from disk. The camera and archive routes share [`deployFresh`](../tools/benchmark/entry.mjs). From the loaded title it enters the bunker, selects the map table and deploys. It skips only a visible film and waits for a focused canvas in ready mode outside the lobby. The runner then selects the named preset and checks the WebGL renderer and drawing buffer. These measurements run separately from GitHub Actions.

The camera route waits for dusk and starts a fresh pass for each lap. The report counts frames within the pass, including approach and departure outside the visible frame. Untimed screenshots restart the pass after framing and pause near the crossing. The [camera route](../tools/benchmark/camera.mjs) sends ordinary keyboard and wheel events to the game. It checks the projected workshop outline after each draw and reads the compass to detect the end of each animated turn.

```mermaid
flowchart TD
    Browser{"Visible browser?"} -->|Yes| Empty["Measure empty page"]
    Browser -->|No| Build["Load local build"]
    Empty --> Build
    Build --> Entry["Train title, bunker, map table and deployment"]
    Entry -->|Yard focused in setup| Check["Select preset and check GPU and resolution"]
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
    PR["Pull request"] --> Install["Install packages"]
    Push["Push"] --> Install
    Install --> Tests["Unit tests and type check"]
    Tests --> Build["Vite builds dist"]
    Build --> Store["Share station-build"]
    Store --> Preview["Six Playwright shards test the same dist · 25 minutes per job"]
    Preview -->|All passed| Gate{"Main push?"}
    Gate -->|No| Stop["Checks only"]
    Gate -->|Yes| Upload["Package station-build for Pages"]
    Upload --> Deploy["GitHub Pages"]
```

- **Development.** [The npm scripts](../package.json) run Vite at `127.0.0.1:5173`. The [lockfile](../package-lock.json) pins the dependency tree. [TypeScript](../tsconfig.json) checks the source, tests and tool configurations in strict mode with ES2022 as the target.
- **Production.** `npm run build` runs `tsc --noEmit`, then [Vite](../vite.config.ts) writes `dist/`. It separates Babylon.js into a cacheable chunk, imports the shader source as text and packages the favicon, WebP illustrations, styles and fonts. The dependency report and both font licenses go under `dist/licenses/`.
- **Paths.** A relative asset base of `./` supports both the local root and [the Pages project path](https://vip32.github.io/feldgrau/). The [Playwright configuration](../playwright.config.ts) starts a separate preview at `127.0.0.1:4173/feldgrau/`. Leave port 4173 free while testing.
- **Continuous integration.** The [GitHub Actions workflow](../.github/workflows/checks.yml) runs the same stages as the local `npm run check`. The first job runs the unit tests and builds once. It [uploads](https://github.com/actions/upload-artifact) the production directory as `station-build`. Each of six parallel Linux jobs [downloads](https://github.com/actions/download-artifact) the same directory and runs one Playwright shard with one Chromium worker. Each browser job has 25 minutes including setup. Playwright splits the suite by test count, so jobs with long mission scenarios can take more time. To reproduce the first shard locally after a build, run `npm run test:browser -- --fully-parallel --shard=1/6 --reporter=list`. Add `--list` to inspect the assignment without running tests.
- **Publication.** Any failed shard stops publication. Only a successful push to `main` can start the deploy job. It gets Pages and identity-token write permissions in the `github-pages` environment and packages the same build for Pages without recompiling.

## Verification

| Check | What it establishes | What still needs review |
| --- | --- | --- |
| [Vitest](../tests/unit/view.test.ts) | Projection, bounded drag and zoom, cursor anchoring, site cycling and workshop visibility at 720p and 1080p. | Actual mesh hits and screen appearance. |
| [Playwright](../tests/browser/yard.spec.ts) | Canvas picks after four turns, drag and zoom, reset, keyboard selection, centring, collapsible help and settings, photo mode and a missing graphics context. After a live change to reduced motion, compare paused frames around the stack and over the upwind ruins before and after playback. Check mean brightness and the proportion of amber pixels on the platform with the weather frozen. | Full fade duration, particle paths, colour and silhouette quality, context restoration and other browser engines. |
| [Site rules](../tests/unit/tower.test.ts), [route history](../tests/unit/incident.test.ts) and [browser checks](../tests/browser/incident.spec.ts) | Pressure thresholds, relief timing, checkpoint compatibility, route labels, maps and actual deductions. |
| [Yard remains](../tests/unit/yardDebris.test.ts) and [last minute](../tests/unit/countdown.test.ts) | Bounded scenery history, restart, voice priority, timing and steam pulses. |
| [Wave camera](../tests/unit/waveShot.test.ts), [mixer](../tests/unit/battleSound.test.ts) and [browser checks](../tests/browser/mission.spec.ts) | Final defeats, breaches, camera return, sound spacing, live hiding, paused settings, crew recovery and exit skip. | Comfort, vocal timbre and the balance between the whistle and aircraft. |
| [Shot](../tests/unit/openingShot.test.ts) and [audio](../tests/unit/openingSound.test.ts) | Braking and framing at the crossing, a missing audio device, gain changes and release of all three voices. | Speaker balance and perceived pacing. |
| [Projector checks](tutorial-review.md#checks-on-18-december-2026) and [Quick start](../tests/browser/tutorialQuick.spec.ts) | Traverse each lesson, compare mission snapshots, decode voice tracks, check three sizes and restore the finish button on deployment cancellation. | First-time timing and a German listener's review. |
| [Command room](../tests/browser/bunker.spec.ts) | Four persistent labels, mouse and keyboard access at 640 × 360, 1280 × 720 and 3840 × 2160, focus return, field tabs, bookings, route visibility and unavailable storage. | Object recognition on a first visit. |
| [Opening paths](../tests/browser/opening.spec.ts) | Untouched setup at zero, cancel, Continue, both cues across a simulated 9.1-second frame gap, hidden tab, media choices, reduced motion, completed and skipped chapter replay, invalid slot and confirmed reset. | Ease of finding deployment. |
| [Pause](../tests/browser/pause.spec.ts) and [mission](../tests/browser/mission.spec.ts) | Nested focus, held keys, hidden tab, 3× timing, full and compact layouts, quick and confirmed bunker visits, queued orders, pending call, saved time, two-stage restart and failed deletion. | Whether a new player distinguishes the menu from tactical pause. |
| [Development recorder](../tests/browser/tutorialRecorder.spec.ts) | A temporary Vite server omits the file writer. Intercepted socket samples compare attempt ID, tick, order count and outcome through visits, cancellation, a rejected load and confirmed recovery before, during and after play. | Review actual attempts separately under the [playtest procedure](playtesting.md). |
| [Flight tests](../tests/unit/flight.test.ts) | Replay framing, stereo direction, duration and resolution caps. | Listening quality and aircraft contrast. |
| [Mission tests](../tests/unit/mission.test.ts) | Schedule validation, starting affordability, invalid values, defeat at the threshold and a simultaneous breach and departure. | Balance after more players try the exercise. |
| [Mission display tests](../tests/browser/yard.spec.ts) | Starting balances, wave and train times, prices, unchanged selection, two lines of muted text, command point label, unavailable audio and Low clearance at maximum zoom. | Independent usability testing. |
| [Mixed-wave tests](../tests/unit/escalation.test.ts), [vehicles](../tests/unit/vehicleModels.test.ts) and [flights](../tests/unit/airRaid.test.ts) | Slot totals, passenger counts, escort links, capture, coverage and blackout, crew progression, reserve timing, replay and six route rotations. | Campaign transfer and balance with new players. |
| [Combat](../tests/unit/combat.test.ts), [figures](../tests/unit/infantry.test.ts), [effects](../tests/unit/battleFrames.test.ts) and [audio](../tests/unit/battleSound.test.ts) | Timed orders, mixed squads, shell overlap, pressure, falls, long replays, instance transforms, bounded effects and mute. | Check spacing, action legibility and the balance with speech by playing at normal speed. |
| [Deployment](../tests/browser/deployment.spec.ts), [AP orders](../tests/browser/apOrders.spec.ts) and [station playtests](../tests/unit/stationBalance.test.ts) | Check fresh difficulty selection, preference and checkpoint boundaries, the keyboard purchase, queued cost and seeded outcomes with and without AP. | Perceived urgency and the sound on physical speakers. |
| [Difficulty and repair](../tests/unit/refinement.test.ts), [station cues](../tests/unit/stationCues.test.ts), [score](../tests/unit/score.test.ts) and [browser checks](../tests/browser/refinement.spec.ts) | Seeded runs, all difficulty levels, crew loss, repair, local scores, weather, delayed audio, wind continuity, timer cleanup, layout and both ending states. | Listen for the radio over a squall and review the balance on laptop speakers. |
| [Winter units](../tests/unit/winterUnits.test.ts) | Formation continuity on six routes, injury reactions, reversing truck tracks, smoke lifetime and deck recovery across retry. | Check clothing contrast, shadows and the visibility of damaged crews from all four bearings at dusk. |
| [Run](../tests/unit/run.test.ts) and [session](../tests/unit/session.test.ts) | Timed orders at 30 and 60 fps, placement, upgrades, lane seeds, bookings, both endings, replay, queued orders, undo, speed changes and invalid saves. | Results on other rules versions. |
| [Collection](../tests/unit/collection.test.ts) and [encounters](../tests/unit/encounters.test.ts) | Ordered discovery, local persistence, storage failure, validated history, undo and triple speed. | Recognition during a busy wave. |
| [Archive](../tests/browser/archive.spec.ts), [3D](../tests/browser/archiveScene.spec.ts), [manual](../tests/browser/archiveManual.spec.ts) and [films](../tests/browser/archiveFilm.spec.ts) | Modal return, active WebGL pixels, failed shader recovery, three changed projections, timed captions, stills, skip and cancellation. | Hands and faces, mix, pace and pronunciation. |
| [Archive journey](../tests/browser/archiveJourney.spec.ts) and [station driver](../tests/browser/stationDriver.ts) | Compare uninterrupted Soldier play with Pause → plan → threat and F2 → stand, files and projector visits during setup, queued orders and live play. Seed 1942 with training off must yield identical checkpoint strings at 12 boundaries, all 12 encounters in order and departure at 100 station points. Check one context, temporary scene and listeners over 20 cycles. | Comfort on physical touchscreens and other GPU drivers. |
| [Browser playthroughs](../tests/browser/mission.spec.ts) | Stereo output and mute in paused dialogs, independent map and audio shortcuts, compact controls, station losses and tank clearance at 640 × 360, browser storage, reserved grid site, direct burst, cancelled and confirmed support, four branch combinations, a mixed finale, optional training after restart, keyboard navigation, zero points, default, defeat, retry and reloads around decisions. Advance the clock in controlled increments while Chromium draws ordinary frames. | Sustained hardware frame rate and campaign progression. |
| [Platform](../tests/unit/platform.test.ts) and [speech](../tests/unit/voice.test.ts) | Sign, light and cargo state, train movement, local clip inventory and mute behaviour. | Visual legibility and German listening quality. |
| [Full-wave runner](../tools/benchmark/wave.mjs) | Replays a verified save through wave ten with audio, a friendly support call and a hostile two-flight pass in four directions at both zoom limits. Records page cadence and WebGL draw intervals separately. See the [procedure](pilot-review.md#repeat-the-measurement). | Monitor scan-out and GPU memory consumption. |
| [Statistics tests](../tests/unit/benchmark.test.mjs) | Elapsed-time FPS, percentiles, rounding, stall counts and invalid input. | Actual browser frame pacing. |
| [Hardware review](flyover-review.md) | The [baseline](performance-baseline.md), winter yard and flyover runs use the same camera route to compare frame intervals and stalls. Screenshots support visual checks. | Frame presentation on a monitor and the cost of a full mission. |

By default the browser suite uses headless Chromium with software rendering. On Linux, `FELDGRAU_TEST_CHROMIUM` can select an installed Chromium executable and hardware OpenGL for local checks. The benchmark verifies hardware separately. Most tests use reduced motion. The default viewport is 1280 × 720 and the scaled laptop case uses 1024 × 640 at 125% scaling. The animated yard test starts with normal motion at 640 × 360 to limit work on software WebGL. It takes still captures before and after a burst of motion, so screenshot timing does not compete with continuous scene updates. The test counts a pixel as changed if any RGB channel moves by more than four levels out of 255. This allows for rounding in the compositor. No pixels may exceed the threshold while paused. After playback, more than 1% of the pixels must change in each sample. Failure screenshots go to `test-results/`. The workflow tests a local copy of the build. After publication, open the public URL to check the live site.

[Station benchmark routes](performance/unit-archive.md) use the same production directory and graphics checks. The [wave route](../tools/benchmark/wave.mjs) uses title Continue for the version 7 and [version 9](../tools/benchmark/currentWave.mjs) fixtures. These timings describe those saved rules. The [archive route](../tools/benchmark/archive.mjs) seeds its own disposable profile, opens the stand via **F2** and **9** and counts actual model renders. The production game contains no benchmark menu or test clock.

## Change guide

| If you want to… | Start here | Check before shipping |
| --- | --- | --- |
| Move a shed | Change its position in [yard content](../src/content/yard.ts). | The site mesh, outline and map marker follow the data. Nearby props, light positions and schematic roads have their own coordinates. Check all four angles. |
| Add a selectable building | Extend the site data, [model dispatch](../src/presentation/scene.ts), [name](../src/content/de.ts) and [icon](../src/ui/icons.ts). | Review the four-key limit, help text, site order and projected silhouette. Test pointer and keyboard selection. |
| Adjust camera pitch or framing | Start with [view calculations](../src/presentation/view.ts). | Compare the 3D camera, roof outline and minimap at both zoom limits. If the canvas moves inside a page, subtract its screen offset before picking. |
| Change a surface or lamp | Follow [surface codes](../src/presentation/geometry.ts) and [lamp coordinates](../src/presentation/buildings.ts) into the [fragment shader](../src/presentation/yard.frag). | Keep material codes and the height encoding in sync with the shader. Check the lit surface and the roof above it. |
| Change steam, snow or haze | Start with the [particle sources](../src/presentation/weather.ts) and [motion shader](../src/presentation/weather.vert). | Check depth against the train and roofs at every bearing. Repeat at both zoom limits, with weather frozen and running. |
| Move a person | Edit the poses and locations in [winter figures](../src/presentation/figures.ts). | Check boot height against the platform and snow, clearance from freight and coat silhouettes at 720p. |
| Adjust the pilot | Edit the [schedule](../src/content/mission.ts), [mixed formations](../src/content/escalation.ts), [lanes](../src/content/field.ts) or [rules](../src/simulation/run.ts), review the [save version](../src/simulation/session.ts) and update the [playtest notes](combat-review.md). | Run the mission tests and inspect **B**, both results, all three order sheets and the two different train times. |
| Change entry, Pause or recovery | Trace [controls](../src/ui/controls.ts), [bunker](../src/ui/bunker.ts) and [Pause](../src/ui/pause.ts) into [play](../src/ui/play.ts). | Compare current and saved time, cancellation, radio and report return, both HUD layouts, recorder events and both fresh entry helpers. |
| Change the interface | Follow [controls](../src/ui/controls.ts) into the [panel](../src/ui/panel.ts) and [styles](../src/ui/style.css). | Exercise keyboard focus, reduced motion, narrow windows and photo mode. Keep German strings in content and developer material in English. |

## Unit archive

For a worked crew example, source files and checks for future troops, see [Maintaining the unit archive](unit-archive.md).

The owner approved the [station design](superpowers/specs/2026-12-13-unit-archive-design.md) and its [implementation plan](superpowers/plans/2026-12-13-unit-archive.md) on 13 December 2026. A separate [local collection](../src/ui/collection.ts) stores three ordered sets of [encounter IDs](../src/content/archive.ts) in `feldgrau.stalingrad.units`. Discovery unlocks an entry. Opening it clears its unread tab. Finishing or skipping its film controls later autoplay. A highlight alone changes none of these. Inaccessible storage keeps the collection in the current page. The archive reports persistence trouble independently of mission saving. Before writing, it reads the latest record and merges earlier discoveries and viewing flags from other tabs in saved order. This protects successive edits from stale pages. Simultaneous writers still share the browser's non-transactional local storage.

```mermaid
flowchart TD
    Stand["Bunker model stand · 9"] --> Ready{"Radio reply pending?"}
    Ready -->|Yes| Wait["Explain why inspection is unavailable"]
    Ready -->|No| Index["Index with highlighted file"]
    Plan["Tactical plan · named threat"] --> Known{"Discovered?"}
    Known -->|No| Index
    Known -->|Yes| Inspector["Desk, film and manual"]
    Index -->|Open discovered file| Inspector
    Inspector --> Scene["Temporary Babylon.js scene on the existing engine"]
    Index -->|Close| Restore["Restore stand or expanded threat row"]
    Inspector -->|Close| Restore
    Restore -->|Plan opened from Pause| Parent["Closing the plan returns to Pause"]

    Live["Committed orders and mission events"] --> Discover["Collect first encounters"]
    Entry["Station entry"] -->|Friendly pair| Discover
    Replay["Validated history"] -->|Station entry or successful Load| Discover
    Discover --> Collection["Separate local collection with in-memory fallback"]
    Collection --> Types["Group twelve encounters into ten unit types"]
    Types --> Index
    Inspector -->|Crew file| Examples["Roof, outpost or tower example"]
    Examples --> Scene
    Inspector -->|Read and viewed flags| Collection
```

[Session](../src/simulation/session.ts) collects each role once per attempt through the [encounter buffer](../src/simulation/encounters.ts). Committed placements and dispatches go through the same acceptance path as queued orders. Arrival and dismount report inside the simulation tick, before any removal. The flight cue uses the shared four-second lead and requires an assigned site. Preview formations, forecasts and an empty warning have no effect.

A temporary replay can gather the same evidence, but only a successful byte-for-byte reconstruction exposes it through `takeRestored()`. Current events go through `drainEncounters()`. Each drain consumes its own list once. Collection writes never enter the command log.

[Discovery](../src/ui/discovery.ts) adds the friendly pair on station entry, then silently merges validated history. A successful Load merges the restored history directly. Screening the arrival from the field files leaves discovery untouched. The collection maps each encounter to a unit type before the HUD groups new files by tick. The first crew encounter produces one notice, even if several placements commit together. The browser remembers new entries even when the reduced HUD, story decision, lobby or closing sequence suppresses the overlay.

**One crew file.** The version 1 record retains each actual placement category in encounter order. The collection groups the discovered, read and viewed lists independently. A read or watched mark on any previously discovered crew example applies to the shared file. New marks use the first encountered example. Opening another example never adds a placement. Existing profiles need no storage rewrite.

The [modal viewer](../src/ui/archive.ts) opens from the stand or a named threat in the tactical plan. The stand highlights the collection's suggested file. A threat link opens a discovered subject directly or highlights its locked silhouette. Moving the highlight never loads a model or consumes an unread marker. Pointer hover leaves the strip in place. Arrow keys move between files and the mouse wheel scrolls the strip on small screens.

A pending transmission blocks the stand and the viewer independently. During inspection [controls](../src/ui/controls.ts) silence the battlefield and give the viewer the frame loop and shortcuts. Escape first skips an active introduction or manual demonstration. Closing disposes the inspection and restores focus to the stand or the exact threat button with the plan still expanded at its prior scroll position. The parent Pause dialog, if present, stays mounted. The controller compensates the camera turn for elapsed inspection time and resets both clocks. Speed, paused orders and undo remain intact.

### Inspection surface

The index needs just HTML and SVG. The first deliberate inspection imports the [turntable](../src/presentation/archiveScene.ts). One [yard engine](../src/presentation/scene.ts) supplies one WebGL context to both scenes. The original canvas moves into the topmost dialog, inert under a separate surface that handles pointer, touch, wheel and keyboard input. Its parent, sibling position and inert state are restored on exit. The ordinary frame scheduler dispatches to a single owner at a time.

**Scene lifetime.** Babylon.js 9.39 keeps a callback to the last rendered scene even with floating origin disabled. The turntable restores the previous callback after each draw, including failed draws. This lets the browser collect the temporary scene while the bunker stays open without waking the yard. The [browser resource check](../tests/browser/archiveResources.ts) uses weak references and Chromium garbage collection to distinguish disposal from actual release.

```mermaid
stateDiagram-v2
    [*] --> Index : Stand or locked threat
    [*] --> Loading : Discovered threat
    Index --> Loading : Open
    Loading --> Inspect : Current load draws
    Loading --> Readable : Renderer unavailable
    Readable --> Loading : Retry
    Inspect --> Loading : Replace subject
    Inspect --> Index : Release scene
    Loading --> Index : Cancel pending work
    Index --> [*] : Close
    Inspect --> [*] : Restore canvas and caller
    Readable --> [*] : Close
```

[Subjects](../src/presentation/archiveSubject.ts) own their local nodes and materials. Replacing a model releases those resources. Closing also disposes the temporary scene. A generation counter rejects late imports. If the scene fails, the document, retry and close controls remain available. Reset projects every transformed mesh bound into the camera plane and fits the larger extent with padding. The live lens starts at 30° and stays between 12° and 75° during a drag. Zoom runs from the fitted view to 3×. For aircraft it shifts towards the nearer fuselage. A failed shader link evicts just that effect. In Babylon 9.39 a synchronous link failure can leave a cached program with no owning effect. The [retry path](../src/presentation/archiveScene.ts) also clears this orphan. Repeat the [pixel recovery test](../tests/browser/archiveScene.spec.ts) in software Chromium and on hardware when upgrading Babylon.

A [selection](../src/presentation/archiveSubject.ts) identifies the model example, crew upgrade, mastery and optional member number. The crew file opens with the first example encountered. Switching examples updates the available upgrades, game values, drawings, exercise, transcript and replay. A compatible upgrade and member stay selected. If the upgrade is unavailable the base configuration takes its place. A missing member means the whole group. [Personnel](../src/presentation/archivePeople.ts) reuse the [yard outfit colours](../src/presentation/infantry.ts), [five-figure formations](../src/presentation/squadMotion.ts) and [post positions](../src/presentation/defenses.ts). The archive builds separate [jointed figures](../src/presentation/archiveFigure.ts) only for the current selection. The simulation owns no portraits, animation clock or drawing resources. The location of an operator within the group determines the coat and facial variation when viewed alone.

The optional [Enhanced gameplay proposal](superpowers/plans/2026-12-13-enhanced-gameplay.md) would share visual assets only. Measure its cost separately from the [existing presets](#graphics-presets) against the [technical targets](technical-design.md#performance-targets).

### Paper manual

[Role notes](../src/content/archive.ts) describe the station game. The desk and manual call the same [facts function](../src/ui/archiveFacts.ts). A cost comes from the current mission definition. Other values use the active rule version and difficulty. A named post gives a consistent reference for an uninjured crew. Group health can scale across waves, so the notes describe shared health without assigning one universal number.

The [plate renderer](../src/presentation/archivePlates.ts) projects a neutral pose onto three flat grids. These are drawings. The 3D camera never visits a ground-level viewpoint. The page replaces the set when the model changes and releases its old bitmaps, including any late result after navigation. A [role example](../src/presentation/archiveDemo.ts) moves paper silhouettes on a six-second clock. The stills sample the same sequence in order. Neither path touches the mission.

```mermaid
flowchart LR
    Run[Current run or setup] --> Facts[Game facts]
    Selection[Role, configuration and member] --> Facts
    Facts --> Paper[Desk and manual]
    Selection --> Subject[Current miniature]
    Subject --> Plates[Three flat projections]
    Plates --> Paper
    Selection -->|Role only| Timeline[Labelled example]
    Timeline --> Sketch[Moving silhouettes or stills]
```

### Three-shot introductions

The [collection](../src/ui/collection.ts) tracks discovery, reading and viewing separately. Finishing or deliberately skipping a film marks it viewed. Hiding the page or switching files interrupts it without changing that flag. The stand highlights unread discoveries. Moving the highlight never reads a file. Deliberate inspection opens the file, and the first visit can play its introduction. Reduced motion starts with the transcript. The three stills use the same poses and captions as the timed film.

The [shot list](../src/presentation/archiveFilm.ts) supplies one sample of an elevated camera at a time. A cold light replaces the desk lamp for the projection. Every three seconds it cuts to the next angle. The [localized script](../src/content/archiveFilms.ts) supplies the transcript and captions. The [sound player](../src/presentation/archiveSound.ts) owns the room, music and one reusable narrator per visit. A blocked or interrupted clip leaves the player able to read, retry and leave.

```mermaid
flowchart TD
    Open[Deliberate opening] --> Mode{New file and motion allowed?}
    Mode -->|Yes| Film[Three shots in nine seconds]
    Mode -->|No| Desk[Inspect and read]
    Desk -->|Replay| Motion{Reduced motion?}
    Motion -->|Yes| Still[Step between stills]
    Motion -->|No| Film
    Film --> Stop[Finish or skip]
    Still --> Stop
    Stop --> Restore[Restore selection and orbit]
    Restore --> Desk
    Desk -->|Close| Exit[Release visit resources]
```

[Voice production](voices.md#unit-introductions) describes synthesis, rights and mix checks. Turning sound on during a projection starts the narration and music at the current film time. If the browser cannot seek to that position, the transcript opens and the player can replay from the beginning. A visibility change cancels pending speech and cuts the score. Closing the archive releases its sound resources. The chapter radio and the projection use separate lifetimes.

The [film test](../tests/browser/archiveFilm.spec.ts) observes visible caption changes in the page before pressing Enter. It compares all three lines in order after the desk returns, so a slow test runner can still check the opening shot and the collection flags at that moment.

The file-switch test holds the first shot on Playwright's clock while the browser starts the truck recording. It checks the real playing track and both Web Audio sources, then resumes the clock before changing files. This isolates cancellation from the 500 ms startup deadline. The missing recording and delayed download tests still use the real clock.

## Planned mission architecture

The [technical design](technical-design.md#proposed-mission-architecture) covers graphics budgets, proposed IndexedDB campaign saves and offline play. The [remaining Phase 4 tasks](roadmap.md#phase-4) are on hold for station review. A second mission and persistent campaign state remain proposals.
