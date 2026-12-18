# Reviewing the bunker tutorial

[Play](https://vip32.github.io/feldgrau/) · [Architecture](architecture.md#projector-lessons) · [Lesson design](superpowers/specs/2026-12-18-bunker-tutorial-design.md) · [Implementation record](superpowers/plans/2026-12-18-bunker-tutorial.md) · [Voice production](voices.md#bunker-tutorial)

## Try it

Use a fresh browser profile. Enter the bunker from the train title and select the projector or press **8**. Quick start takes you through 01–04. Selecting one of the ten numbered entries opens only that lesson. From the yard, press **F2** then **8**. If a saved radio decision blocks practice, close the projector and choose Continue on the map table to answer the call.

Films run for 15 seconds. Pause, replay, open the transcript or go straight to practice. **Shift+M** toggles sound and **U** toggles subtitles. Hiding the tab pauses the film until you resume. At the table, use the pointers on the drawing, the controls below or **Tab** and **Enter**. Practice waits for you.

| Lesson | Try | What to look for |
| --- | --- | --- |
| 01 · Objective | Identify the flag, then the threatened approach. The boxed **B** shows how to open the plan during a mission. | Mistaking the attackers for the objective shows a breach. |
| 02 · Line of sight | **Z**, compare the two sites, build, then repeat. | Both cost 250 practice RM. The blocked crew stays on the board. Replaying the film preserves the purchase. Retrying resets it. |
| 03 · Upgrades | **X**, select the post, buy rapid fire, then reopen upgrades and add armor-piercing ammunition. | The post chooses ammunition by target. |
| 04 · Wave | **V** starts, pauses and resumes. Click the rear squad before the scout, or press **I** for a burst. | An unreachable target leaves the burst available. |
| 05 · Supply | **L**, reserve delivery and advance to arrival. | The 150 RM leaves immediately. One command point remains. |
| 06 · Threats | Identify the unit capturing the objective. | A capture ring distinguishes the tank. |
| 07 · Repairs | **X**, compare temporary interruption with damage, then repair. | The timer clears by itself. A lasting fault costs 50 RM to fix. |
| 08 · Air defense | **X**, specialize the eligible crew, then compare waiting with **O** for blackout. | The gun covers one target. The remaining crew shows the effect of blackout. |
| 09 · Air support | **K**, compare current and projected marks, switch with arrows and launch with **Enter**. | The isolated squad is already under fire. On a hit the tank keeps moving but cannot fire for three seconds. |
| 10 · Reserve | **L**, move the reserve, advance four seconds, reopen requests and choose priority. | The free move preserves the command point. Priority temporarily increases the firing rate. |

The examples have their own funds and orders. **Esc** returns to the index, then the bunker. With a quick visit from the yard, another **F2** returns to the same mission. **Esc** from the bare room goes to the title.

After Quick start, choose more lessons, the room or the station. With a fresh game, try the station and cancel the difficulty choice. The finish screen should remain open with the station button focused. Confirm deployment to see the arrival. With an active attempt, the same button returns directly to that attempt. After a finished mission, lesson four returns to the index. Use the map table to reopen the report and its Menu button to reach Restart in Pause.

## Checks on 18 December 2026

Before the [navigation update](superpowers/specs/2026-12-18-bunker-navigation-design.md), we ran the suite on Linux with system Chromium and OpenGL. The command `FELDGRAU_TEST_CHROMIUM=/usr/bin/chromium npm run check` passed 410 unit tests, the strict production build and 144 browser tests. During verification the air support test read a detached marker when reopening the targeting overlay. Clicking the current projected marker through a Playwright locator passed five consecutive trials. Game targeting and costs stayed unchanged.

After improving the original projector label, first focus and plan shortcut, we rebuilt, repeated the 410 unit tests and passed 21 focused browser checks. Run `npm run test:browser -- tutorialAccess tutorialQuick bunker.spec.ts tutorial.spec.ts tutorialTactics` after building to run the current versions of those files.

Use the [local setup](../README.md#run-the-demo-locally). For a focused pass run the following from the project root.

```sh
npx vitest run tests/unit/tutorial
npm run build
npm run test:browser -- tutorial
```

Run `npm run check` for the full suite. The browser tests use the production build at the Pages base path. The [recorder test](../tests/browser/tutorialRecorder.spec.ts) also opens a temporary loopback development server and intercepts the event before it reaches the file writer. Never use a player's actual session files for this check.

- [x] [Navigation and placement](../tests/browser/tutorial.spec.ts) preserve the same drawing and size through the natural cut. A blocked purchase survives another viewing. Repeated Escape returns focus to the correct index entry.
- [x] [Keyboard and layout](../tests/browser/tutorialAccess.spec.ts) cover every lesson, including retry paths at 640 × 360. Measured visible decisions and control hit areas at 640 × 360, 1280 × 720 and 3840 × 2160 in Chromium. These are viewport checks. They do not measure 4K rendering speed.
- [x] [Playback](../tests/browser/tutorialPlayback.spec.ts) and [decoded speech](../tests/browser/tutorialVoices.spec.ts) cover mute, captions, replay, tab changes, unavailable audio and all thirty speech windows. The [tactics check](../tests/browser/tutorialTactics.spec.ts) samples the two-second approach and three-second suppression separately.
- [x] [Return to play](../tests/browser/tutorialJourney.spec.ts) compares a timed bunker visit with and without a lesson. It also checks queued orders and undo, checkpoint, collection, reward, return to the report, pending radio and blocked storage. The [Quick start checks](../tests/browser/tutorialQuick.spec.ts) cover cancellation and deliberate deployment. A real order produces a recording event. Completing practice adds none.

## First-time player check

- [ ] Ask a new player to find the tutorial without guidance. Note any difficulty finding the projector. Start a timer on Quick start and stop when the completion choices appear. Include transitions and any retries. Record elapsed time, skips and where the player hesitated. The two-to-three-minute estimate assumes about 20 seconds of practice per chapter. The four films account for 60 seconds.
- [ ] Show the player only the [separate sketch](concepts/tutorial-transfer.svg), on paper or in its own tab. Ask which site they would build on to intercept the squad now and why. Record the explanation before discussing the answer.

![A curved road, an approaching squad, a wall and two possible sites](concepts/tutorial-transfer.svg)

<details>
<summary>Facilitator key</summary>

Both sites are in range. A has a clear shot. The wall crosses the line from B to the squad. Listen for both distance and sight. The wall has changed sides since lesson 02, so repeating the earlier button choice gives the wrong answer.

</details>

## German listening check

- [ ] Listen on laptop speakers with the projector running. Review each chapter once without subtitles and again against the transcript. Note the chapter, timestamp, unclear word, cut or masking noise, and the device. Listen especially for abbreviations and the ends of lines near 5, 10 and 15 seconds. Record any retakes in the [voice notes](voices.md#bunker-tutorial) and repeat the playback and decoded speech tests.

Keep observations anonymous. The game stores no lesson grades, timings or survey responses.
