# Unit archive for the station

**13 December 2026 · Design approved · [Implementation plan](../plans/2026-12-13-unit-archive.md) approved · [Verification record](../../station-review.md#explore-the-collection)**

[Development plan](../../roadmap.md#current-position) · [Command bunker](../../art-direction.md#command-bunker) · [The Last Train](../../the-last-train.md) · [Architecture](../../architecture.md#command-room-and-route-settings)

## What the archive is for

Give the player a reason to return to the operations room after meeting someone new at the station. A white hood in the snow should lead to a file where the player can turn the scout around, see the other four members of the squad and understand why that group overtook the others. German crews deserve the same attention as the vehicles and aircraft.

The owner approved discovery through play, all three entry points and the connected desk, films and manual. On 13 December 2026 the owner asked for one entry per unit type. [Decision 60](../../decisions.md) combines the three German crew files from the original release. The interactive studies tested the look with a sample of models and silent captions. They are disposable references. The [implementation](../../architecture.md#unit-archive) uses the station models and local audio. The [listening review](../../voices.md#unit-introductions) is still open. [Enhanced gameplay](../plans/2026-12-13-enhanced-gameplay.md) remains a separate proposal.

## Approaches

| Decision | Options and trade-offs | Chosen direction |
| --- | --- | --- |
| Entry | Cabinet drawers reuse one target. A display table makes the collection visible. A table with shortcuts adds return paths to test. | A physical table plus cabinet and briefing shortcuts keeps the collection visible and close to the wave list. |
| Presentation | The desk keeps model and notes together. A projection gives the introduction room. The manual makes comparisons easier. | Use all three as connected views of the same selected unit. |
| Figures | Exact yard models are cheap but look sparse up close. Richer models everywhere increase the cost of crowded waves. | Add detail for inspection. Keep normal gameplay lightweight and evaluate optional Enhanced gameplay separately. |
| Discovery | An open catalogue explains everything immediately. Hiding every unknown file obscures the size of the collection. | Show silhouettes from the start. The first encounter opens the full file. |

## A visit to the operations room

1. **Display table.** Add a ninth object with key **9** to the [existing room](../../../src/ui/bunker.ts). Place a small lit model stand on the free end of the desk. Keep it clear of the campaign map, lamp and travel controls. Use the existing numbered focus and hover treatment. Update the legend and help. Leave keys **1–8** unchanged. A new miniature on the stand represents the most recent unread discovery. An empty stand with a covered plinth still opens the collection.
2. **Cabinet.** Key **4** continues to open the illustrated chapter file. Add a clearly labelled unit archive action beside the file controls. Preserve the chapter return action and the existing title sequence.
3. **Briefing.** Offer the archive from the shared station briefing in the bunker and yard. Give an already named unit a shortcut to its entry where the briefing references it. A locked entry still shows only its silhouette. Keep existing timetable information available to plan a wave.

All three paths share one viewer. Group the index by side, then personnel, vehicles and aircraft. At narrow widths use a scrollable strip with the current choice in view. With no discoveries, show the full silhouette index and a short explanation of how to fill it. Use a generic side, category and file number for locked entries, including screen reader labels. Keep names, facts and recordings out of locked previews.

**Highlighting and opening are separate actions.** On a general visit highlight the newest unread file, then fall back to the last file inspected this session, then the first discovered file. Show its cover and an open button. Hover, focus and automatic highlighting leave the paper tab and its accessible unread label intact. Clicking a discovered file, pressing Enter on it or following a direct unit shortcut opens the file and clears the tab. A locked shortcut only highlights its silhouette. Returning to the index restores the selection without replaying anything.

The active mission stays suspended while browsing. Close back to the exact caller, restoring focus, scroll, selected site, camera, queued orders, speed and prior pause state. A pending story decision keeps priority. Starting a film or opening a file can never confirm an order, dismiss the radio, advance the clock or restart a run.

## One file, three views

- **Desk.** Use the warm bunker light, a brass turntable and a paper dossier. Show the German name, side, role, one recognition cue, one short description of in-game behaviour and up to three useful facts. Keep the model visible. Drag to orbit and tilt, scroll or use plus and minus to zoom. Provide visible controls and keyboard equivalents for rotation, zoom and reset. Keep all 3D views elevated. Reset fits the whole subject including wings or outlying figures.
- **Film.** On the first deliberate opening of a discovered file, play a short introduction, approximately nine seconds with three caption beats. Never start it on a battlefield discovery, hover or automatic selection. Use an original in-engine shot, fictional German narration, a short musical cue and optional German subtitles. Skip immediately to inspection. Later visits go straight to the desk with replay available. A skipped film counts as seen. Reduced motion starts on the desk with a transcript and a still alternative. Keep a transcript available to everyone.
- **Field manual.** Keep the same unit, selected variant and orientation. Generate the three flat plates (side, front and overhead) from the current figure, group or upgrade. Share annotations by role. The live orbit stays above ground. Give each file one film and one replayable demonstration of a labelled representative configuration. Variants reuse both sequences. A scout group passes a slower group, the truck unloads, or a reserve car arrives at its post. For reduced motion use ordered stills. No real-world operating instructions, scoring, orders or interactions with the mission.

**Game facts.** Read costs and role attributes from the current session's rules, including the preserved balance of an older checkpoint. Identify the difficulty and any site used for a comparison. With no active attempt use the current setup. For an attribute that varies across waves or sites, describe the variation in words unless the example specifies its wave and site. A five-person squad, for instance, shares one health bar even when its health changes between waves. Do not copy a fixed health value into the narration or infer a live crew's condition from the example.

Switching files stops the previous sound, captions and animation. Leaving film or demonstration restores the prior inspection. Escape skips playback first, then closes the viewer. Keep keyboard focus inside while open. Give each control a visible focus state and an accessible German name. Suppress underlying mission and bunker shortcuts. Honour sound, music, subtitle and motion settings. Keep quiet room tone during reading, lower it under narration, and stop archive audio on exit or page hide. Use the [voice production guide](../../voices.md) and original or cleared assets.

## Station collection and discovery

The overview contains **ten files**. Each file represents a unit type. The German crew has three examples within a single file, retaining all twelve model scenes, introductions and manual exercises across both sides. Repeated appearances, route changes, duplicate aircraft, uniform variations and upgrades belong to that file. Keep the train, platform civilians, buildings, future armies and future chapters outside this first roster.

| Side | File | First qualifying encounter |
| --- | --- | --- |
| German | Gun crew | Staff the store, depot, workshop or water tower, or build any yard post. The first placement unlocks all three examples. |
| German | Mobile reserve | Commit the first reserve dispatch. |
| German | Stuka pair | Enter the station for play. The arrival belongs to that mission even if the opening film was skipped. |
| Soviet | Infantry | First regular group enters play, including passengers who dismount. |
| Soviet | Scouts | First scout group enters play. |
| Soviet | Heavy squad | First heavy group enters play. |
| Soviet | Transport truck | First truck enters play. |
| Soviet | Command car | First command car enters play. |
| Soviet | Tank | First tank enters play. |
| Soviet | Hostile flight | First [pass](../../../src/presentation/airRaid.ts) begins with at least one assigned site, four mission seconds before its scheduled arrival. Intercepted passes count. Empty alerts and advance warnings alone do not. |

Classify a vehicle before its underlying infantry variant. Use actual arrivals from the [mission](../../../src/simulation/run.ts), independent of camera, graphics quality, speed or wave number. The five-second [approach preview](../../../src/presentation/roadMotion.ts), forecasts, title playback and archive demonstrations reveal nothing. Observe committed actions on the live run, including setup. A [paused reservation](../../../src/simulation/session.ts) counts only when applied. Rejection, undo and the planning copy never qualify.

Show a quiet, short first-sighting notice with a portrait and name, once per file. Group simultaneous discoveries into a single count. Never take focus, pause play, cover subtitles or add a permanent HUD panel. In minimal HUD, photo mode, story decisions and closing shots, rely on the unread tab instead. The player need not win or keep a unit alive. The fictional request to carry station records has no connection to this collection.

### Personnel and close-ups

Open personnel in context. Show the Soviet five-person formation or a staffed German post. Toggle to a single figure, select another member and return to the group. Preserve formation spacing, coat colours and the visual differences between the three Soviet roles. Show both German winter coat variants where present. Illustrate the actual crew size for each compatible post upgrade. Label the displayed configuration and allow comparison within a discovered file. A single figure has a relaxed pose away from the post.

Add modelled seams, scarves, mittens, boots, subtle facial features, snow on fabric and small variations in wear. Favour an occasional shift of weight or adjustment of clothing over synchronous loops. Breath belongs in cold outdoor scenes. Preserve the miniature style at maximum zoom. Use the [costume guide](../../costume-guide.md) for role, weather and fictional emblems. Separate historical context from the fictional encounter and label gameplay attributes as game values. No invented quotations from historical people.

## Runtime design

Use the existing TypeScript, Babylon.js and WebGL 2 stack. Keep one archive controller and one selected file across all callers. Give the archive its own lazily loaded scene on the existing engine so the yard does not render behind it. Share model builders and materials where appropriate. Instantiate only the selected subject and its optional group. Use lightweight silhouettes for the index. Dispose of scene resources, input handlers and audio on close. Cancel stale loads when switching entries. If a clip or model fails, leave the file, transcript, retry and exit usable.

Use stable English file IDs and localization keys, with German player-facing content. Maintain discovered IDs in encounter order, read IDs and viewed introductions in one versioned browser-local record, separate from [checkpoints](../../architecture.md#checkpoint-replay), training and scores. The collection follows the browser profile and site across defeats, difficulties, seeds, retries and fresh starts. There is no account or cross-device sync. Ignore unknown IDs and malformed entries. On storage failure keep the current session usable and show a small persistence warning in the archive.

Collect encounter facts at committed orders and simulation steps so a fast frame cannot miss a short-lived appearance. Publish them outside the simulation. During checkpoint reconstruction, collect candidates in memory and merge them silently only after full validation and entry into that mission. Restore discoveries supported by the validated history. Discard candidates from rejected saves. Never infer units from a wave number or modify the checkpoint format. A retry may add missing evidence and can never remove a discovery. Do not recover unsupported earlier runs from scores.

### Optional Enhanced gameplay

The owner expressed interest in reusing the richer models on powerful PCs. Treat this as a separately reviewable extension. Propose a per-device switch under graphics, off by default and independent of Low, Medium, High and Ultra. The archive uses its richer models regardless. When enabled in the yard, switch to richer personnel, vehicles and aircraft only when their projected size warrants it. Share silhouettes, animation timing and selection bounds. Keep distant units cheap. Defer additional weather and terrain effects until measured. Neither choice changes mission rules, fog timing, crew visibility, saves or discovery.

## Acceptance and open implementation choices

- Exercise a fresh index, every trigger and duplicate, a paused order and undo, a same-tick removal, a triple-speed wave, a skipped opening, a defeat, a restart and an older valid checkpoint. Reject a corrupted checkpoint without awarding files. Compare mission outcomes and checkpoint bytes with the archive unused and with it opened repeatedly.
- Test all entry and return paths by keyboard and pointer, including a scrolled briefing, a pending radio question and a paused yard with queued orders. Confirm highlighting preserves unread tabs, explicit opening plays an introduction once and changing variants updates all three plates. Compare the manual against fresh and legacy rules. Check short screens, narrow layouts, German labels, reduced motion, mute, subtitles, blocked storage and interrupted loads. Repeat open, switch and close cycles to detect leaked scenes or sound.
- Inspect all twelve subjects at both zoom limits. Check human faces, hands and silhouettes in their individual and group views. Review the German recordings with a listener. Confirm that examples still make sense with sound off.
- Measure a current full mixed wave and the viewer separately. Compare the laptop at 720p Low with its baseline. Target 30 fps. For Enhanced, compare off and on with a verified RTX 3080 at a genuine 3840 × 2160 drawing buffer, not a scaled 1440p window. Record empty-page cadence, frame intervals, stalls, memory and cold and warm loads using the [performance targets](../../technical-design.md#performance-targets). Treat 60 fps at 4K as a stretch target until measured.

The builder may choose module names, the exact stand position after checking the artwork, camera limits within the elevated view, model budgets, transition thresholds and shot timings. The [implementation plan](../plans/2026-12-13-unit-archive.md) records completion and the deferred listening pass. See the [actual laptop measurements](../../performance/unit-archive.md). The existing station review and the hold on task 4.2 and later missions remain in effect.
