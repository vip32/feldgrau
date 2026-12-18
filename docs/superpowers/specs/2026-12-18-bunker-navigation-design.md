# Bunker navigation and the pause menu

**18 December 2026 · Phase 4.1 follow-up · Design approved · [Implementation plan](../plans/2026-12-18-bunker-navigation.md)**

[Current navigation](../../architecture.md#chapter-entry) · [Decision log](../../decisions.md#agreed-direction) · [Roadmap](../../roadmap.md#current-position)

## What should feel simpler

A new player should see where to start from the room itself. A returning player should be able to continue in one action from the title. During a wave, checking the timetable, queuing orders and leaving the game are three different intentions. Give each a predictable control. Closing a screen returns the player to the place they opened it.

The [previous room](../../prototype/bunker.jpg) had nine interactive objects plus separate forward and back controls. The map and radio both opened the same briefing. The projector and briefing both offered recovery actions. From the room, Escape could even send someone into deployment. The owner likes the illustrated room and wants fewer competing routes.

## Approaches

| Choice | Selected by the owner | Other approaches considered |
| --- | --- | --- |
| Home | Keep the train title and make the bunker the main menu. Continue remains a one-step shortcut. | A separate menu duplicates the room. Starting inside the room loses the opening image. |
| Room layout | A · Four named objects. The map is the primary action. | B · A side list scans quickly but covers the furnishings. C · A bottom bar clears the desk but disconnects actions from objects. |
| During play | A · A dedicated pause menu. **B** opens the plan and **V** handles tactical pause. | B · Combining the plan and pause under tabs adds reading to a quick interruption. C · A minimal menu sends players elsewhere to find recovery and help. |
| With a save | **B · Restart is available only in the pause menu.** | A · A second action under Continue saves a trip to the mission, but puts a destructive choice beside the most common action. |

The owner approved these choices and the routes, safeguards and focus behavior below on 18 December 2026. The examples describe controls in English. Player-facing text, accessible names and prompts remain German.

## From the title to the station

```mermaid
flowchart TD
    Title["Train title"] -->|Enter bunker| Home["Command bunker"]
    Title -->|Continue| Yard["Current mission"]
    Home -->|Map, fresh start| Level["Choose difficulty"]
    Level -->|Cancel| Home
    Level -->|Confirm| Film["Skippable arrival"]
    Film -->|End or skip| Setup["Station setup"]
    Setup -->|Start| Yard
    Home -->|Map, existing attempt| Yard
    Home <-->|Open and close| Other["Training, unit archive or field files"]
    Home -->|Back| Title
    Yard <-->|Esc| Pause["Pause menu"]
    Yard <-->|B and close| Plan["Tactical plan"]
    Pause <-->|Open and close| Plan
    Pause -->|Confirm return| Home
    Pause -->|Choose difficulty, then confirm restart| Setup
```

1. **Title.** Show it on every launch. Focus Enter bunker on a fresh visit. With a valid unfinished attempt, focus Continue and show the mission time. In the same tab, prefer the current attempt over an older checkpoint. After reload, use the existing checkpoint validator. An invalid slot permits fresh play with the existing notice. Escape on the bare title does nothing. Remove the separate campaign, direct mission, restart and film routes from the title. Keep sound, captions and settings accessible.
2. **Fresh mission.** The map opens one sheet with the station objective, the three difficulty choices, their budgets and a clear deploy action. Cancel returns to the map button, without changing preferences. Keep the existing rules for the remembered difficulty. After confirmation, play the eight-second arrival with the train and two aircraft. Escape skips straight to setup. Reduced motion skips automatically. No mandatory map, dossier or briefing step. The clock stays at zero until the player starts.
3. **Return.** After deployment, even at zero seconds, re-enter the same setup or attempt without another difficulty prompt or film. A restored checkpoint returns in tactical pause or to the pending radio call. A completed attempt in the current tab goes to its report via the map, labeled View report. The title then offers the bunker without a misleading Continue. Reload retains the existing single-slot rules.

## The illustrated room

Keep the elevated illustration, light, dust, miniature stand and reduced-motion behavior. Put the large gold action on the table and three quieter, always visible labels on the corresponding objects. No hover is needed to discover them. Keep settings at the upper right and the title return at the lower left. Escape from the bare room returns to the title. No second station button.

| Object | What it opens | What stays elsewhere |
| --- | --- | --- |
| Map table | Start, Continue or View report, exactly one action for the current state | Orders and supplies stay at the station. |
| Projector | Quick start and all ten independent lessons | Remove the replay footer. Lesson retry and film replay affect only practice. |
| Model table | The existing unit collection, with its unread cue | Keep the viewer, manual, films, discoveries and type identifiers intact. |
| Filing cabinet | One field file with chapter, situation and mail tabs | Keep the chapter map as an optional illustration in the chapter tab. It no longer launches a second mission route. |

Use the existing dossier, live situation figures and appropriate letter. Preserve the distinction between historical context and fiction. Allow film replay from the chapter tab using the isolated opening scene. Return to that tab on completion or skip, without changing the mission, lens, lighting or next flyover. Preserve the opening's normal duplicate-flyover suppression on fresh deployment.

Keep **1** for the map, **8** for training, **9** for the collection, **4** for field files and **6** for settings. Show shortcuts in the controls guide and accessible hints. Retire the other room digits. The radio, phone, wall and letter tray remain scenery. Keep supply orders on **L** and the yard controls, usable before the clock starts. At the end of quick start, offer more lessons, the room and the same explicit map action where applicable. Returning from a cancelled deployment restores the initiating screen. After a finished mission, completion returns to the lesson index.

## Three different ways to stop

| Input in the unobstructed yard | Effect | Return |
| --- | --- | --- |
| **Esc** or the menu button | Suspend the clock and open Pause. Keep ambient wind and station sounds when enabled. | Resume or Escape closes the menu and restores the previous mode. Setup stays at zero, playing continues at the previous speed and tactical pause keeps its queue. |
| **B** or the objective strip | Open the tactical plan. | Close to the yard. Opening the plan through Pause instead returns to Pause. |
| **V** or the existing time control | Start, tactically pause or resume with queued orders under the existing rules. | No menu opens. Only explicit simulation actions can apply orders. |

Use the current yard settings button position for the menu button. Keep the compact HUD uncluttered and let Escape work there. Preserve the caller's full or compact view and map visibility on return. Keep direct shortcuts for settings, help, photography and flyovers. Retain the grouped settings and help screens. Remove bunker and help links from the settings footer. Keep camera actions within their relevant yard settings groups, available by mouse. Closing a child restores its caller and focus, including when settings or help opened directly.

**Pause menu, in order.** Use a short dark panel over the visible yard. Show the mission and current time. Focus Resume. Then show Tactical plan, Settings and Controls. Separate Load checkpoint and Restart mission from the first group. Finish with Return to bunker. Show the checkpoint's own time when available and disable Load with an explanation otherwise. Support keyboard and pointer access without an extra settings screen.

**Tactical plan.** Lead with the objective, wave composition, timetable and live status. Retain seed and difficulty editing before the first order, the earned training option in setup, and the journal. Keep threat details and costs in expandable sections. Preserve contextual links on individual threats to inspect a unit and return to the same row. Remove general dossier, archive, load, restart, bunker and deploy buttons. Update the forecast, key hints and controls guide together.

## Returning, loading and starting over

- **Bunker return.** From Pause during a running or tactically paused attempt, keep the warning that the mission stays paused in this tab and no checkpoint is created. Focus Cancel. Confirming pauses a running mission and preserves queued orders. Setup and completed attempts need no warning. Keep **F2** as the existing quick visit from an unobstructed yard. It suspends time and preserves the prior mode. A second **F2** from the bare room returns to that yard. It cannot deploy a new mission from the title.
- **Load.** Warn that progress after the displayed checkpoint and queued orders will be lost. On confirmation, validate and restore through the existing retry path. Preserve the checkpoint's original rules, seed, speed, training and radio state. A failed restore leaves the current attempt intact and reports the error in the menu.
- **Restart.** The only entry is Pause, including after a win or loss. Pick difficulty with the current choice preselected, then explicitly confirm discarding the attempt and checkpoint. Focus Cancel. Escape goes back one step. Neither step changes anything until final confirmation. Then reset once, apply the selected difficulty under current rules, retain the scenario seed, clear queued orders and the old slot, and enter fresh setup directly. Skip the arrival on restart. Keep independently earned rewards, collection, records and preferences. Replay training starts off.
- **Pending call.** A mandatory radio choice must never become an automatic reply. Offer Pause by Escape or a visible menu control while the call is open. Resume returns to that same call. Allow confirmed restart so a returning player can start over without choosing a reply. Disable other mission navigation and checkpoint load until the call is resolved. Preserve the existing restriction on training and archive access when entering the bunker from a title with a pending call.
- **Ending and report.** Escape during the departure or defeat sequence still skips to the report. Keep the letter, result and replay reward. Replace the report's recovery buttons with a Menu action opening the same Pause menu. Keep the direct bunker return. Resume here reads Return to report. After closing the report to inspect the frozen yard, Escape also opens Pause. Never resume the simulation of a finished run or repeat the ending.

## Implementation boundaries

This is a presentation change within 4.1. No extra missions, campaign progress, new saves, balance changes or new rendering engine. Preserve one live [session](../../../src/simulation/session.ts), one canvas and the existing [recording boundary](../../playtesting.md). Navigation must never create an order, change a checkpoint or generate a restart or retry event. Only confirmed commands can do that. Keep in-memory play and visible storage failures.

Let [controls](../../../src/ui/controls.ts) coordinate screen transitions and input priority. Use [play](../../../src/ui/play.ts) for session commands and existing clock suspension. Keep modal transitions uninterrupted, reset elapsed-time references and avoid duplicate sound cues. One input affects only the topmost active screen. Preserve cancellation of aiming and order dialogs, photo exit, lesson navigation and archive back behavior before bare-yard shortcuts. Ignore held keys across transitions. Restore focus and scroll to the caller. Leave component boundaries, CSS details, exact German copy and test helpers to the implementer.

## Acceptance checks

1. From fresh title, reach the station through the bunker and one difficulty decision. Exercise cancel, film skip, reduced motion and voluntary replay. Continue from title and map takes one action with a valid save.
2. Check all four objects with mouse and keyboard at 640 × 360, 1280 × 720 and 3840 × 2160. Check focus, no clipping, compact HUD and interface scale. Confirm no duplicate station or restart buttons.
3. Try Escape, **B**, **V** and **F2** in setup, running at 3× and tactical pause with queued orders. Compare tick, speed, camera, selection, queue, checkpoint and audio before and after each round trip. Test closing a child from Pause and directly from the yard.
4. Cancel each recovery step, then confirm once. Exercise valid, invalid, older and blocked-storage saves, a pending radio call and both terminal outcomes. Confirm restart is reachable exclusively through Pause. Test hidden tabs, keyboard repeat and input focus inside fields.
5. Recheck tutorial and archive isolation, shortcut guidance and local attempt recording. Update the live architecture diagrams, player instructions and browser tests with implementation. Run the [full checks](../../../README.md#build-and-test) and review a first-time player's route into the station.
