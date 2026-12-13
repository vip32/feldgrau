# Maintaining the unit archive

**One overview card per unit type.** A new location, outfit, upgrade or individual in a squad belongs inside the existing file. Give a genuinely different unit its own file. This is [decision 60](decisions.md), which supersedes the original placement-based grouping.

This guide describes the station at commit `5691fe5` on 13 December 2026. A later review may add troops on either side. The roster and timing of any additions remain open. [Enhanced models during gameplay](superpowers/plans/2026-12-13-enhanced-gameplay.md) are a separate proposal.

## What the collection remembers

The [catalogue](../src/content/archive.ts) distinguishes the recorded encounter from the file in the index. The current view also tracks which miniature the player selected.

| What the player does | What the game uses | Example |
| --- | --- | --- |
| Encounters a unit | `ArchiveId` identifies an encounter and its model and media. | `roof`, `outpost` or `tower` |
| Opens a card | `fileFor` maps the encounter to an `ArchiveFile`. | All three map to `crew`. |
| Inspects a miniature | [Selection](../src/presentation/archiveSubject.ts) holds an example, upgrade, mastery and optional member index. | A tower crew shown as a group or a single figure. |

**Worked example.** A player first staffs the tower. When the player opens the [crew file](prototype/station-crew.jpg), the tower is selected and the other two examples are available immediately. Looking at the roof changes the model, notes, values, drawings and replay without recording a roof encounter. Staffing a roof later records the encounter silently. All three examples share one unread marker. Watching or skipping one introduction clears autoplay for the whole file.

```mermaid
flowchart TD
    Live["Committed orders and live events"] --> Buffer["First occurrence of each role per attempt"]
    Buffer -->|drainEncounters| Discovery["Discovery"]
    Replay["Validated checkpoint"] -->|takeRestored, silent| Discovery
    Entry["Friendly aircraft on station entry"] --> Discovery
    Discovery --> Store["Local collection of encounter IDs"]
    Store -->|fileFor| Index["Index of unit types"]
    Index -->|Open| Desk["Selected example and member"]
    Desk -->|Read and viewed marks| Store
    Desk --> Scene["Temporary 3D scene"]
```

- **Capture.** [Session](../src/simulation/session.ts) feeds the [encounter buffer](../src/simulation/encounters.ts) from committed orders and simulation events. [Arrivals](../src/simulation/column.ts), [dismounts](../src/simulation/combat.ts) and [flight cues](../src/simulation/run.ts) count even when the camera is elsewhere. Previews and cancelled orders earn nothing. [Discovery](../src/ui/discovery.ts) groups new files by tick for the HUD.
- **Persistence.** [Collection](../src/ui/collection.ts) stores ordered `discovered`, `read` and `viewed` lists under `feldgrau.stalingrad.units` in browser local storage, separately from mission saves. Version 1 stores encounter IDs. Group each list independently so older profiles keep marks earned on any crew example. The current twelve IDs produce ten cards. Keep existing keys stable when extending the roster.

## How the miniature is rendered

The index uses HTML and [SVG silhouettes](../src/ui/archiveStamp.ts). When the player opens a file, the [viewer](../src/ui/archive.ts) loads the [inspection scene](../src/presentation/archiveScene.ts). The viewer borrows the yard canvas, Babylon.js engine and WebGL context. It builds only the selected subject, uses an elevated camera for rotation and zoom, and releases the temporary scene on close. Closing the archive restores the prior clock, camera and pending orders, including any tactical pause. See the [rendering lifecycle](architecture.md#inspection-surface).

| Surface | Where to work |
| --- | --- |
| [Group or portrait](prototype/station-archive.jpg) | [Personnel](../src/presentation/archivePeople.ts) build [jointed figures](../src/presentation/archiveFigure.ts) using yard [outfits](../src/presentation/infantry.ts), [formations](../src/presentation/squadMotion.ts) and [crew positions](../src/presentation/defenses.ts). A null member selects the group. |
| Vehicles and aircraft | [Subject dispatch](../src/presentation/archiveSubject.ts) selects the [machine builder](../src/presentation/archiveMachines.ts). The default branch expects personnel. |
| [Manual](prototype/station-manual.jpg) | [Plates](../src/presentation/archivePlates.ts) project the neutral pose from three directions. The [exercise](../src/presentation/archiveDemo.ts) animates [paper silhouettes](../src/ui/archiveSketch.ts). The desk and manual share [game values](../src/ui/archiveFacts.ts) from the active rules and difficulty. |
| [Introduction](prototype/station-projection.jpg) | [Camera shots](../src/presentation/archiveFilm.ts) show the live miniature. The [script](../src/content/archiveFilms.ts) supplies captions and transcript. [Audio](../src/presentation/archiveSound.ts) plays the local recording. Reduced motion offers three stills. |

## Adding a new troop type

1. **Define the distinction.** Describe what the player should recognize and what event first reveals it. Decide whether it needs a new card, another example or only a model change. Consult the [costume guide](costume-guide.md) for the side, date, weather and role.
2. **Trace the encounter.** For a new role, check the event source, replay, catalogue, grouping, silhouette and briefing links. A visual change alone needs no discovery event. Keep archive browsing independent of the mission command log.
3. **Check the whole file.** For a new squad, review `isSquad`, `members`, formation spacing and every portrait. The archive builds its own detailed figures. Review the yard models separately if the change should also appear during play. Check compatible configurations, facts, drawings, exercise, [voice production](voices.md#unit-introductions) and silent playback. Keep German text in game content.
4. **Verify the roster.** Review the explicit lists and counts in the [collection tests](../tests/unit/collection.test.ts), [mission journeys](../tests/browser/archiveJourney.spec.ts) and [benchmark](../tools/benchmark/archive.mjs). Check that old profiles still open, repeated sightings stay quiet and reviewing an example cannot unlock an unrelated unit.

## Reproduce the review

Run `npm run check` for the unit tests, production build and browser suite. The [paired Soldier runs](station-review.md#repeat-the-archive-checks) use seed 1942 with training off. Compare checkpoints, encounter order and outcome with and without archive visits. For rendering changes, repeat the [laptop inspection benchmark](performance/unit-archive.md#inspection).

For comparison captures, use the [local build](../README.md#run-the-demo-locally) in a disposable profile at 1280 × 720 with reduced motion. Enter the station, encounter the subject, then press **F2** and **9**. Select the card and example. Wait for the chosen `data-subject` and `data-state="ready"` on `#archive .stage`. For the manual, wait for [all three drawings](../tests/browser/archiveManual.spec.ts). Check the same controls on a narrow screen. The [reference captures](concepts/README.md#station-archive--13-december-2026) used a profile with all encounters supplied. Use a fresh profile to verify actual discovery.
