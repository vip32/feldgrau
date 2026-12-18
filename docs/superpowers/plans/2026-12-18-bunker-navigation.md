# Bunker Navigation Implementation Plan

> **For agentic workers** — REQUIRED SUB-SKILL — use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task by task. Track progress with the checkboxes below.

**Goal** — Let players start from four clearly labeled objects in the bunker, continue in one action from the train title and find Restart only in Pause.

**Architecture** — Keep one live session and one canvas. The controls module coordinates entry, keyboard priority and focus. Native dialogs suspend the existing mission clock while the play module owns confirmed commands and checkpoint writes.

**Tech Stack** — Strict TypeScript, HTML dialogs, CSS, Babylon.js, Web Audio, Vite, Vitest and Playwright.

**Spec** — [Approved navigation design](../specs/2026-12-18-bunker-navigation-design.md) · [Decision 71](../../decisions.md#agreed-direction) · [Phase 4.1](../../roadmap.md#phase-4)

## Verification on 18 December 2026

**All ten implementation tasks are in place.** The remaining field check is 10.9. Observe a new player without prompting. Record how they find the launch action, how they leave a wave and what they expect to happen to queued orders. The separate [German listening review](../../tutorial-review.md#german-listening-check) remains open.

- The [integrated build](https://github.com/vip32/feldgrau/commit/8810d6d2f9e90e10d22d4618ca297a4f4c5bcab4) passed 410 unit tests, strict compilation, production bundling and all 160 Chromium cases with Node 26.14.0 on Linux. Playwright's six shard lists contained 27, 27, 27, 27, 26 and 26 cases with no omissions or duplicates. These are local results. The [Pages workflow](../../../.github/workflows/checks.yml) runs separately on push.
- The [paired journey](../../../tests/browser/archiveJourney.spec.ts) produced identical Soldier checkpoints, discovery order and departure at 100 station points, seed 1942 with training off. Twenty archive visits released their temporary resources. The [recorder test](../../../tests/browser/tutorialRecorder.spec.ts) intercepted development events in memory. Navigation and failed recovery emitted no extra samples.
- The four objects worked with pointer and keyboard at all three target sizes. The title, room, difficulty sheet, yard menu and Pause passed layout checks at each supported scale. The smallest window uses the existing 100% cap. Inspection found a clipped help heading and a hidden first wave row. Both now fit at 640 × 360.
- The first review led to regression checks for double-clicking Load, repeated Escape on a pending call, a failed deletion followed by a second restart, title artwork clicks and a held map key. Final review caught **Tab** leaving photo mode when entered with a compact HUD. The new test reproduced the problem. A rebuild and all ten focused input and recovery tests passed after the guard was added.
- Both [hardware routes](../../../tools/benchmark/run.mjs) reached deployed setup through the title and map. The visible Chromium 159.0.8154.112 tests used Intel Iris Xe, Mesa OpenGL ES 3.2 and Low at 1280 × 720 on the integrated revision above. The first run rejected a 1279 × 719 buffer. A temporary [browser launcher](../../flyover-review.md) set `--force-device-scale-factor=1`. Production build SHA-256 was `01a34b3db5fc9fe9c38cf2bf270a34d3efb97be515d2303119f28e8aeffe4b41`.
- Three flyover laps sampled 803 frames at 60.03 FPS. Both cold and warm archive tests measured 60.02–60.03 FPS while turning the models or playing the film. The 95th percentile was 16.7 ms in each case with zero frames above 50 ms. The stationary viewer drew zero frames during the idle samples. The empty page also delivered 60.03 FPS, so the results do not establish maximum throughput. The later photo key fix is outside both routes.

## Global Constraints

- **18 December 2026 · Design and implementation plan approved.** The owner authorized all ten tasks. Keep the station rules, single save slot, replay versions, archive IDs, awards and development recorder intact. Hold 4.2 and new missions.
- Follow [AGENTS.md](../../../AGENTS.md). Use English for code, keys, tests and documentation. Keep German visible text, accessible names and errors in game resources. Start every TypeScript file with an English `/** @file … */` header and document each exported function and public method with JSDoc.
- Use Node `^22.12.0 || ^24.0.0 || >=26.0.0` and the existing lockfile. On a clean checkout run `npm ci` and install the browser if missing with `npx playwright install chromium --only-shell`. No new dependencies.
- Keep the illustrated room, elevated camera, train, two aircraft, interface scale, keyboard and pointer access. Check reduced motion, muted sound and captions independently. Test at 640 × 360, 1280 × 720 and 3840 × 2160.
- Navigation spends no mission time, applies no orders and writes no checkpoint. Preserve the active lens, selection, speed, queue, compact HUD and each HUD's map setting. Respect the [recording boundary](../../playtesting.md).

## Review Focus

1. A player deploys, spends nothing and leaves at 00:00. Continue must return to the same setup, even with no checkpoint (6).
2. A held key, delayed close event or a hidden tab crosses a dialog transition. One press affects one screen and no time leaks into play (1–3).
3. A saved radio call or an ending owns the screen. A menu visit must neither answer the call nor repeat a departure, reward or defeat (3, 5).
4. The live attempt is newer than its checkpoint, or storage fails. Show the right times, preserve the attempt on failed load and expose a failed deletion (4–6).
5. A film, tutorial or archive visit interrupts another screen. Restore its exact button and scroll position without losing orders, changing the next flyover or recording a new attempt (7–10).

---

## What the owner can try

| After task | In a disposable browser profile |
| --- | --- |
| 2 | Run at 3×. Compare Escape, B and V. Visit with F2 twice, then leave through Pause and compare the two returns. |
| 5 | Cancel both restart steps during a radio call. Return to the unanswered call. Restart again, confirm and check the new budget. |
| 7 | Open the game, choose the map, deploy, skip the arrival and leave before building. Continue should bring back that exact setup. |
| 9 | Finish quick start, cancel deployment, then enter deliberately. Inspect a threat from the plan and return to the same row. |
| 10 | Try the complete route on a laptop. Ask a new player to find the station, pause a wave and return to the bunker without prompting. |

## File ownership and sequence

| Tasks | Owner | Responsibilities |
| --- | --- | --- |
| 1–3 | `src/ui/{controls,panel,pause,play}.ts` | Input, modal parents, suspension, return and protected callers |
| 4–5 | `src/ui/{pause,play,deployment}.ts` | Confirmed commands using [Session](../../../src/simulation/session.ts), failure feedback and preferences |
| 6–8 | `src/ui/{opening,bunker,dossier,tutorial}.ts` | One map action, film, field files and lesson completion |
| 9 | `src/ui/{mission,refinement,research,archive}.ts` | Tactical information, setup controls and contextual inspection |
| 10 | `tests/browser/{stationDriver.ts,archiveJourney.spec.ts,tutorialRecorder.spec.ts}` | Full-run equivalence, recording, layout and release evidence |

**Execution record · 18 December 2026.** The title, room, projector and tactical plan were built in parallel with a single owner of the input and recovery code. Tasks 1–9 share the same screen transitions and browser drivers. Their proposed commit boundaries below were combined into one buildable integration, followed by verification evidence for task 10. The first failing Pause test and inspection of `23c7b04` established the common baseline for 1.2 through 5.2. The former controller sent Escape to the briefing and blocked it during a radio call. No Pause actions existed. Opening, field files, tutorial, disclosure and recorder checks also failed on their respective baselines.

The [updated architecture](../../architecture.md#chapter-entry) describes the shipped interfaces. The snippets below describe the test intent. The [browser cases](../../../tests/browser) are the executable versions. The [new room](../../prototype/navigation-room.jpg) and [Pause](../../prototype/navigation-pause.jpg) show the final labels. The existing scale limit applies to a 110% request in a 640 × 360 window.

Run commands from the repository root. Start the interactive game with `npm run dev` at [localhost](http://127.0.0.1:5173/). Each browser check below rebuilds and lets Playwright start its own preview on port 4173 under `/feldgrau/`. Test snippets extend the named cases using existing helpers and Playwright's `page`. Keep migration tests for existing behavior alongside the new cases.

**Planning baseline** — On 18 December 2026, `npm test` passed all 410 existing unit tests in 49 files. Playwright listed 144 cases in 23 files. The six shard lists in step 10.5 contained each case exactly once. These figures describe the build before the menu changes.

The [progress log](../../roadmap.md#progress-log) records verification and remaining player checks. The integrated suite in 10.5 covers the smaller test groups listed below.

### Task 1 — Separate Pause, the tactical plan and tactical pause

**Files** — Create `src/ui/pause.ts`, `src/ui/pause.css`, `src/content/navigation.ts` and `tests/browser/pause.spec.ts`. Edit `src/ui/{panel,controls,play,opening,bunker,mission}.ts`, `src/ui/{style,bunker,refinement}.css`, `src/content/de.ts` and `tests/browser/{stationDriver.ts,mission.spec.ts,yard.spec.ts,bunker.spec.ts}`.

**Interfaces** — In `pause.ts` export `pauseMarkup(): string` and `openPause(dialog: HTMLDialogElement, session: Session): void`. Mount `#pause` inside `#overlay` in `panel()` before `play()` registers dialog listeners. Return `pause` and `settings` as `HTMLDialogElement` on the panel. Use `data-action="menu"` to open Pause. Keep its `data-pause` actions separate from simulation `data-play`. Use `resume`, `plan`, `settings`, `controls`, `load`, `restart`, `bunker` in that order once tasks 1–5 are complete.

- [x] **1.1** Write “Escape suspends a 3× wave and one child closes at a time”. Use `prepared()`, advance the fixture 20,000 ms, `restore(page, session)`, resume with V and open Escape. Extend `yardState(page)` with `data-minimal` and `data-navigation`. Assert the same snapshot across a hidden-tab round trip, 70 seconds in each child and repeated Escape. In a separate case cancel an order, aiming and photo mode with one Escape each. Assert that Pause stays closed.

```ts
const before = await yardState(page)
await expect(page.locator('#pause [data-pause="resume"]')).toBeFocused()
await page.locator('#pause [data-pause="plan"]').click()
await advance(page, 70_000)
await page.keyboard.press('Escape')
await expect(page.locator('#pause [data-pause="plan"]')).toBeFocused()
expect(await yardState(page)).toEqual(before)
```

- [x] **1.2** Run `npm run build && npm run test:browser -- pause.spec.ts`. Expect Escape to open the old plan.
- [x] **1.3** Implement a short dark panel with mission, elapsed time, Resume, Tactical plan, Settings and Controls. Focus Resume. Replace the yard gear with Menu. Keep B on the objective, forecast and plan, and V on the time control. Remove Escape from the plan hint. Use B in existing plan tests. Exercise tab-only suspension via F2 in the old settings exit test. Add the remaining buttons in tasks 2, 4 and 5.
- [x] **1.4** Convert the one shared settings popover into a modal dialog. Update title, room, keyboard, styling and quality-change callers together. Keep four grouped sections. Move flight to weather and photo to camera, available in the yard. Remove the footer. Keep H, ?, comma, P and G. Return from settings or help to its actual caller. An explicit camera action dismisses the relevant menus to show the yard.
- [x] **1.5** Route input to the top screen first. Preserve aiming, order cancellation, photo exit, archive and lesson keys. Ignore held transition keys and gameplay shortcuts inside fields. Let native Escape close one dialog. Keep Pause open under children, reset elapsed references on entry and exit, and keep `yardSound.dialog` active when audible. Remove forced compact-to-full switches for menu visits and avoid stealing focus with `canvas.focus()`.
- [x] **1.6** Run `npm run build && npm run test:browser -- pause.spec.ts yard.spec.ts mission.spec.ts bunker.spec.ts`. Require green keyboard and pointer cases, including direct versus nested children, existing audio analyser, setup at zero, compact map, queued orders and exactly six mission seconds after two resumed seconds at 3×.
- [x] **1.7** Integrated with tasks 1–9 · Separate the pause menu from tactical orders and the wave plan.

### Task 2 — Distinguish a quick visit from leaving the mission

**Files** — Edit `src/ui/{controls,bunker,pause,mission,orders,play}.ts`, `src/ui/{pause,play}.css`, `src/content/navigation.ts` and `tests/browser/{pause,mission,bunker,deployment,tutorialJourney}.spec.ts`.

**Interfaces** — In `controls.ts` use `headquarters(quick: boolean): void` and a page-local quick-visit flag. In `pause.ts` export `confirmAction(dialog: HTMLDialogElement, heading: string, warning: string, accept: string): Promise<boolean>` for a separate `#confirmation` in `pauseMarkup()`. Use `data-cancel` and `data-accept`. Resolve once, defaulting to cancellation.

- [x] **2.1** Change the existing leave tests to “Pause warns on playing and paused runs, F2 preserves mode”. Queue a delivery on a restored unbooked run and save `before = await yardState(page)`. Open Pause and choose its last action.

```ts
await expect(page.locator('#confirmation [data-cancel]')).toBeFocused()
await page.keyboard.press('Escape')
await expect(page.locator('#pause [data-pause="bunker"]')).toBeFocused()
expect(await yardState(page)).toEqual(before)
```

- [x] **2.2** Run `npm run build && npm run test:browser -- pause.spec.ts`. Expect the missing bunker action.
- [x] **2.3** Move the warning from the plan to Pause. Explain tab-only suspension and no new checkpoint. Confirming calls `game.command('toggle')` only for a playing, holding run. Preserve a paused queue. Bypass the warning for setup and finished runs. Retire the plan exit, `leaveSheet()` and obsolete confirmation handlers.
- [x] **2.4** Let F2 suspend an unobstructed yard without toggling. Only a second F2 from that bare room returns directly. Clear the flag on exit or title. Escape in the bare room always opens the title. Guard child screens, title and fresh entry against F2.
- [x] **2.5** Run `npm run build && npm run test:browser -- pause.spec.ts mission.spec.ts bunker.spec.ts deployment.spec.ts tutorialJourney.spec.ts`. Require unchanged snapshots on cancel and F2 round trips. Check confirmed return from 3× re-enters paused, with the old slot unchanged. Compare setup at zero, playing and tactically paused states for Escape, B, V and F2. Of those four keys, only V may start or resume play and apply the tactical queue.
- [x] **2.6** Integrated with tasks 1–9 · Keep quick bunker visits separate from confirmed mission exits.

### Task 3 — Protect unanswered calls and finished missions

**Files** — Edit `src/ui/{controls,pause,play,orders,story,playback}.ts`, `src/ui/{story,refinement,pause}.css`, `src/content/navigation.ts` and `tests/browser/{pause,mission,refinement}.spec.ts`.

**Interfaces** — Extend `openPause` with `origin: 'yard' | 'radio' | 'report'`. In `controls.ts` use `resumeFromMenu(): void`. Preserve the mounted `#transmission` or `#order[data-sheet="result"]` underneath. Use `media.showReport()` once for the ending and `game.openReport()` for later visits.

- [x] **3.1** Write “Pause returns to the same unanswered call”. Use `prepared(false)` advanced 75,000 ms at 3×, restore it, then use Escape and the visible radio menu button separately.

```ts
await expect(page.locator('#pause [data-pause="bunker"]')).toBeDisabled()
await expect(page.locator('#pause [data-pause="plan"]')).toBeDisabled()
await page.keyboard.press('Escape')
await expect(page.locator('#transmission')).toBeVisible()
await expect(page.locator('#overlay')).toHaveAttribute('data-radio', 'pending')
```

- [x] **3.2** Run `npm run build && npm run test:browser -- pause.spec.ts`. Expect the mandatory call to swallow Escape.
- [x] **3.3** Add Menu to the call and report. Intercept the call's cancel once. Prevent automatic replies, duplicate radio cues and shortcuts into other mission screens. Allow preferences and help. Disable camera actions while a mandatory call or result owns the yard. Retain the free response at zero points.
- [x] **3.4** In both ending tests require the first Escape during the sequence to show the letter and report. Keep direct bunker return. Resume from Pause over a report or the frozen yard means Return to report. Preserve the playback latch, focus, scroll and reward. Prevent a second ending after closing the report.
- [x] **3.5** Run `npm run build && npm run test:browser -- pause.spec.ts mission.spec.ts refinement.spec.ts`. Require both outcomes, skipped and natural endings, and unchanged radio checkpoint bytes until an explicit reply.
- [x] **3.6** Integrated with tasks 1–9 · Open Pause over mandatory calls and both station results.

### Task 4 — Load the displayed checkpoint safely

**Files** — Edit `src/ui/{pause,play,controls,mission,orders,bunker,tutorial}.ts`, `src/content/navigation.ts` and `tests/browser/{pause,mission,yard,discovery,tutorialJourney,tutorialRecorder}.spec.ts`.

**Interfaces** — Export `checkpointTime(saved: string | null): number | null` from `pause.ts` for whole seconds from the already validated `session.saved`. Expose `loadCheckpoint(): boolean` from `play()`. The existing `Session.retry()` owns validation and replacement. Do not read local storage again or replay the slot to draw the menu.

- [x] **4.1** Write “Load uses the saved time and only confirmation discards queued orders”. Restore a real save, advance beyond it, pause and queue an order. Read `savedTick` from the fixture's saved JSON. Also exercise a missing slot, an older ruleset and a pending call. Snapshot the queued state as `before`.

```ts
await expect(page.locator('#pause [data-pause="load"] time'))
  .toHaveText(clock(Math.floor(savedTick / ticksPerSecond)))
await page.locator('#pause [data-pause="load"]').click()
await page.keyboard.press('Escape')
expect(await yardState(page)).toEqual(before)
```

- [x] **4.2** Run `npm run build && npm run test:browser -- pause.spec.ts`. Expect the checkpoint action to be missing.
- [x] **4.3** Place Load after Controls with a divider. Disable it with a reason when unavailable or blocked. Warn about progress after the displayed time and all queued orders. On success call `discoveries.restored()`, invalidate the HUD and clock, dismiss stale parents and enter tactical pause or the restored call. Retire old retry buttons, commands, projector paths and the unconditional briefing retry lookup in `play.refresh()` together. Move the disabled-load assertion in the yard test to Pause.
- [x] **4.4** In the isolated development test, make the next `Session.prototype.retry` return false after launch using the same Vite module in the page. Assert a localized menu error, identical state and no additional sample of any kind. Restore the original method. Mutating storage after launch would miss the validated in-memory slot.
- [x] **4.5** Run `npx vitest run tests/unit/{session,refinement,playtest}.test.ts` and `npm run build && npm run test:browser -- pause.spec.ts mission.spec.ts yard.spec.ts discovery.spec.ts tutorialJourney.spec.ts tutorialRecorder.spec.ts`. Require preserved rules, difficulty, seed, speed, training and radio state. Only successful load clears the queue.
- [x] **4.6** Integrated with tasks 1–9 · Confirm checkpoint loads against the saved mission time.

### Task 5 — Make Pause the only place to restart

**Files** — Edit `src/ui/{controls,play,pause,deployment,opening,bunker,tutorial,mission,orders,research}.ts`, `src/ui/{deployment,opening,pause}.css`, `src/content/navigation.ts` and `tests/browser/{pause,opening,bunker,deployment,discovery,mission,refinement,tutorialJourney}.spec.ts`.

**Interfaces** — In `deployment.ts` use `deployment(current: Difficulty, purpose: 'yard' | 'requests' | 'restart'): Promise<Difficulty | null>` until task 6 removes the old callers. Keep the chosen level local to `controls.ts` until `confirmAction` succeeds. Expose `restartMission(level: Difficulty): void` from `play()`.

- [x] **5.1** Write “Restart waits for the second confirmation”. Start on a saved Veteran run with seed 817 and a stored Soldier preference. Capture `before` with `yardState(page)` and the stored level as `preferenceBefore`. Verify the current level is preselected. Choose Recruit, proceed and press Escape twice.

```ts
await expect(page.locator('#pause [data-pause="restart"]')).toBeFocused()
expect(await yardState(page)).toEqual(before)
expect(await page.evaluate(() => localStorage.getItem('feldgrau.stalingrad.difficulty'))).toBe(preferenceBefore)
await expect(page.locator('[data-play="restart"], [data-room="restart"]')).toHaveCount(0)
```

- [x] **5.2** Run `npm run build && npm run test:browser -- pause.spec.ts`. Expect no restart in Pause.
- [x] **5.3** Place Restart between Load and Return to bunker. Show difficulty, then a loss warning naming the attempt and checkpoint. Focus Cancel. Back from confirmation returns to the chosen level. Guard double-click and held Enter. Allow restart from setup, a pending call, a report and a finished yard.
- [x] **5.4** After acceptance only, retain the seed, call `session.restart()` once, then `session.configure(level, seed)` with a known level from `levels`. Remember the choice and persist the cleared slot. Reset HUD, stale warnings, radio, report, view and timers. Enter deployed setup directly at zero, 1×, no queue or training. Do not invoke the fresh film or a second difficulty sheet. Show a failed `removeItem` even though `session.saved` is now null. Warn that reloading may restore the old checkpoint.
- [x] **5.5** Retire the shared recovery template, old restart sheets, title reset callback, projector links and `#order` reset/retry close routing. Keep the report's Menu and bunker actions, reward, letter and history. Preserve practice retry. Update discovery expectations so validated encounters recovered on Continue survive restart. A corrupt save grants only the normal first-entry aircraft.
- [x] **5.6** Run `npm run build && npm run test:browser -- pause.spec.ts opening.spec.ts bunker.spec.ts deployment.spec.ts discovery.spec.ts mission.spec.ts refinement.spec.ts tutorialJourney.spec.ts`. Confirm once from each protected state. Expect Recruit funds of 1,000 RM, original seed, current rules, retained collection, records and award. Include blocked removal, a subsequent reload and no synthetic reply.
- [x] **5.7** Integrated with tasks 1–9 · Choose difficulty before committing a pause-only restart.

### Task 6 — Start at the table and continue in one action

**Files** — Edit `src/ui/{controls,opening,deployment,bunker,play}.ts`, `src/ui/{opening,deployment,bunker}.css`, `src/content/{opening,bunker,refinement}.ts`, `tests/browser/stationDriver.ts` and `tests/browser/{opening,bunker,deployment,mission,refinement,yard,discovery,archive,archiveFilm,archiveManual,archiveScene,tutorialJourney,tutorialRecorder,archiveJourney}.spec.ts`. Create `tools/benchmark/entry.mjs` and update `tools/benchmark/{run,archive}.mjs`.

**Interfaces** — In `controls.ts` use `mapAction(): 'start' | 'continue' | 'report'` and `enterStation(): Promise<void>`. Pass both to `bunker()`. In `opening.ts` separate `titleScreen(canvas: HTMLCanvasElement, menu: Menu): Promise<'bunker' | 'continue'>` and `arrivalFilm(canvas: HTMLCanvasElement, yard: Awaited<ReturnType<typeof makeYard>>, menu: Menu): Promise<'completed' | 'skipped'>`. Retain settings, audio, subtitles and optional elapsed seconds on `Menu`. Narrow deployment purpose to `'start' | 'restart'`.

- [x] **6.1** Rewrite “the untouched station is still the current attempt”. On `./#yard`, verify the fresh title focuses bunker and ignores Escape. Open the map, cancel and retry, deploy, skip the film, then use F2 and Escape before spending anything.

```ts
const resume = page.locator('#opening [data-entry="continue"]')
await expect(resume).toBeFocused()
await expect(resume.locator('time')).toHaveText('00:00')
await resume.click()
await expect(page.locator('#yard')).toBeFocused()
await expect(page.locator('#deployment, #opening[data-stage="film"]')).toHaveCount(0)
```

- [x] **6.2** Run `npm run build && npm run test:browser -- opening.spec.ts deployment.spec.ts`. Expect the old title focus and chart route.
- [x] **6.3** Derive the map action from the live session. If `run.status !== 'holding'`, show View report. Otherwise show Start when `needsDeployment` is true and Continue when false. Use `openSession()` once per launch. Focus Continue only for unfinished deployed attempts and show whole mission seconds. Preserve invalid-slot notice, sound, captions and settings. Remove direct, watch and campaign detours. Never reload the slot when revisiting title.
- [x] **6.4** Table `1` opens one objective sheet with 1,000 / 850 / 750 RM for Recruit / Soldier / Veteran. Cancel restores the initiating button and leaves preferences alone. Confirm once, remember the level, then play the isolated eight-second arrival. Escape and reduced motion skip to setup. Only natural completion on fresh deployment suppresses the duplicate flyover. Preserve caption timing, hidden-tab pause, resize and audio cleanup.
- [x] **6.5** On entry clear the lobby, mark deployment complete, call `discoveries.enter()`, reset both clock references and restore the yard. Continue bypasses setup choices and film. Report opens the existing result. Remove the chart, extra station buttons and phone deployment together. Keep L and the yard timetable usable at zero. Update old chart, phone and room-return tests now.
- [x] **6.6** Export `deployFresh(page: Page): Promise<void>` from `stationDriver.ts` and a matching documented helper in `entry.mjs`. Start from the caller's loaded title, click bunker, table and deploy, skip only an actual film and wait for the focused ready yard. Preserve custom URLs, clocks, motion preferences, dynamic archive destinations and the recorder's private Vite origin. Keep dedicated film tests on real controls. Verify the pair is undiscovered before actual entry. Restore the voluntary replay test via field files in task 7. Leave `tools/benchmark/wave.mjs` on Continue with its version 7 and 9 fixtures.
- [x] **6.7** Run `npm run build && npm run test:browser -- opening.spec.ts deployment.spec.ts bunker.spec.ts mission.spec.ts discovery.spec.ts archiveScene.spec.ts tutorialRecorder.spec.ts`. Require normal playback, skip, reduced motion, invalid slot, same-tab newer time, restored tactical pause, pending call, finished map and no double deployment.
- [x] **6.8** Integrated with tasks 1–9 · Connect the train title and map to a single station entry.

### Task 7 — Give the room four permanent labels and one field file

**Files** — Edit `index.html`, `src/ui/{bunker,dossier,controls,archive,mission}.ts`, `src/ui/{bunker,dossier,story}.css`, `src/content/{bunker,dossier}.ts`, `tests/browser/stationDriver.ts` and `tests/browser/{bunker,opening,archive,archiveScene,archiveFilm,discovery,mission}.spec.ts`.

**Interfaces** — Replace `showDossier` with `showFieldFiles(session: Session, replay: () => Promise<void>): void` in `dossier.ts`. Use the existing `#dossier` and `data-tab` keys `chapter`, `situation`, `mail`. Reuse task 6's film without its deployment side effects.

- [x] **7.1** Write “four objects work without hover”. Compare the labels before pointer movement, test each key, and assert 2, 3, 5 and 7 leave the focused object unchanged.

```ts
const objects = page.locator('#bunker .room [data-object]')
expect(await objects.evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-object'), n.getAttribute('aria-keyshortcuts')]).sort()))
  .toEqual([['archive','9'], ['cabinet','4'], ['projector','8'], ['table','1']])
await expect(page.locator('#bunker [data-room="yard"], #bunker .pin')).toHaveCount(0)
```

- [x] **7.2** Run `npm run build && npm run test:browser -- bunker.spec.ts`. Expect extra objects or hidden labels.
- [x] **7.3** Use explicit shortcut keys independent of DOM order. Make the gold table primary, keep the projector, stand with unread miniature and cabinet quieter. Retain the illustration, light, dust and reduced motion. Place settings 6 upper right and title lower left. Keep the other furnishings passive. Block archive and practice for pending calls from title. Provide accessible reasons, also when the shortcut is used.
- [x] **7.4** Give the file a stable accessible heading and keyboard tabs. Reuse the chapter spread, optional passive `campaign.webp`, current arrival, `session.preview` situation figures and `letter(session.run)`. Keep history and fiction separate. Remove routes from the file and the plan's dossier listener and button. Preserve the archive's pending-call guard.
- [x] **7.5** Temporarily dismiss the native file and hide the room during voluntary film replay. Keep the lobby suspended. Restore chapter, scroll and replay focus on completion or skip. Leave lens, lighting, next flight, orders and slot untouched. Replaying before deployment must leave the collection empty. Move cabinet archive tests to stand 9 and individual threats.
- [x] **7.6** Run `npm run build && npm run test:browser -- bunker.spec.ts opening.spec.ts archive.spec.ts archiveScene.spec.ts archiveFilm.spec.ts discovery.spec.ts`. Require four readable labels at all three sizes. Verify one click on each table state with the same results as key 1. Compare `yardState(page)` before and after each replay path and check identical lighting and flyover controls.
- [x] **7.7** Integrated with tasks 1–9 · Reduce the bunker to four labeled objects and tabbed field files.

### Task 8 — Return from practice to the right place

**Files** — Edit `src/ui/{bunker,tutorial,controls}.ts`, `src/ui/tutorial.css`, `src/content/tutorialText.ts`, `tests/browser/tutorialDriver.ts` and `tests/browser/{tutorialQuick,tutorialJourney,tutorialAccess,tutorialRecorder}.spec.ts`.

**Interfaces** — Pass task 6's `enterStation` to `tutorial(dialog: HTMLDialogElement, prefs: TutorialPrefs, enterStation: () => Promise<void>)`. Keep access flags `pending` and `finished` only. Let the bunker close the course on accepted entry.

- [x] **8.1** Change the existing four-lesson test to “Cancelling deployment returns to the quick-start finish”. After the four skips, click the station action and cancel.

```ts
await expect(page.locator('#tutorial')).toHaveAttribute('data-view', 'finish')
await expect(page.locator('#tutorial [data-enter-mission]')).toBeFocused()
await expect(page.locator('#tutorial [data-room]')).toHaveCount(0)
```

- [x] **8.2** Run `npm run build && npm run test:browser -- tutorialQuick.spec.ts`. Expect cancellation to lose the finish screen.
- [x] **8.3** Remove the remaining projector footer and its title focus targets. Focus the dialog Close button when a pending call blocks all lessons. Preserve practice retry, film replay, four linked lessons and ten independent entries. Keep the record mounted under difficulty until acceptance, then close it before the film. Remove the eager `data-room` handler from the station action. Scope the projector close and reopen test to the course dialog.
- [x] **8.4** Run `npm run build && npm run test:browser -- tutorial`. Require More lessons, Room and the explicit map action after quick start. Confirm immediate continuation of a deployed attempt, return to index after a finished mission, and unchanged funds, queue, storage and recorder through practice.
- [x] **8.5** Integrated with tasks 1–9 · Preserve the tutorial finish screen until station entry is accepted.

### Task 9 — Keep the tactical plan about the current wave

**Files** — Edit `src/ui/{mission,controls,play,refinement,archive,alerts}.ts`, `src/ui/{briefing,intelligence,play,bunker,refinement}.css`, `src/content/de.ts`, `tests/browser/stationDriver.ts` and `tests/browser/{apOrders,archive,archiveFilm,archiveScene,mission,refinement,yard,pause}.spec.ts`.

**Interfaces** — Use `openPlan(): void` in `controls.ts` for B, objective, forecast, guide and Pause. Route `data-instruct="briefing"` through that same handler. Keep `#briefing`, `.trial` for `research()`, and `viewer.open(caller: HTMLElement, id?: ArchiveFile)`. Add native details keyed by `data-section="threats"` and `data-section="costs"`.

- [x] **9.1** Write “Inspecting a threat restores its expanded row and caller”. Open from Pause, expand threats, select a visible truck link, note scroll and close the archive.

```ts
await expect(page.locator('#briefing [data-archive="truck"]')).toBeFocused()
expect(await page.locator('#briefing').evaluate(el => el.scrollTop)).toBe(scrollBefore)
await expect(page.locator('#briefing [data-archive=""], #briefing [data-enter-yard], #briefing .recover')).toHaveCount(0)
await page.keyboard.press('Escape')
await expect(page.locator('#pause [data-pause="plan"]')).toBeFocused()
```

- [x] **9.2** Run `npm run build && npm run test:browser -- archive.spec.ts apOrders.spec.ts`. Expect no threat disclosure.
- [x] **9.3** Lead with objective, composition, timetable and live status. Keep the journal and setup controls, moving the `missionOptions()` insertion below the ledger. Preserve the setup lock after the first order and earned training in setup. Collapse threats and prices independently. Keep original-rule pricing and AP visibility. Remove general archive, deploy, stale recovery markup and matching listeners. Remove the unconditional `[data-enter-yard]` lookup in `controls.ts`. Preserve the archive guard and remove its obsolete dossier footer handling.
- [x] **9.4** Migrate inspection tests to stand 9 or a named threat inside expanded details. Keep locked files, scrolled returns, failed imports, canvas restoration and the AP cost check. Align help, objective, forecast and accessible shortcuts for Escape, B, V, F2, 1, 4, 6, 8 and 9 with their contexts. Keep typing and native selection inside setup fields isolated.
- [x] **9.5** Run `npm run build && npm run test:browser -- pause.spec.ts apOrders.spec.ts archive.spec.ts archiveFilm.spec.ts archiveScene.spec.ts mission.spec.ts refinement.spec.ts yard.spec.ts`. Check opening directly returns to the yard. Opening via Pause returns to Pause. Check that the closed costs section still updates when rules change.
- [x] **9.6** Integrated with tasks 1–9 · Lead the tactical plan with wave information and contextual inspection.

### Task 10 — Prove that navigating cannot change a mission

**Files** — Edit `tests/browser/{stationDriver.ts,archiveJourney.spec.ts,tutorialRecorder.spec.ts,bunker.spec.ts,pause.spec.ts}`, `README.md`, `docs/{architecture,art-direction,decisions,roadmap,station-review,tutorial-review,mixed-playtest,the-last-train,unit-archive}.md` and this plan. Audit current directions in `docs/{pilot-review,three-wave-playtest,winter-yard,flyover-review}.md`.

**Interfaces** — Extend the existing `journey(browser: Browser, visits: boolean)` and its private `visit(page: Page)`. Keep `{ saves, result, station, discovery }` unchanged. In the recorder test add `message.data.outcome` alongside ID, tick and order count. Keep the temporary Vite server's writer disabled.

- [x] **10.1** Extend “repeated inspections preserve the complete station run” with Pause → plan → threat, F2 → files and projector visits during setup, live play and queued orders. Compare with the uninterrupted Soldier run, seed 1942, training off.

```ts
const ordinary = await journey(browser, false)
const visited = await journey(browser, true)
expect(visited).toEqual(ordinary)
expect(new Set(visited.saves).size).toBe(12)
expect(visited).toMatchObject({ result: 'departed', station: 100 })
expect(new Set(visited.discovery)).toEqual(new Set(archiveIds))
```

- [x] **10.2** Add “Only an active confirmed recovery ends a recording”. Check an unchanged sample list through visits and cancellations. Assert exactly one `retried` or `restarted` outcome per corresponding active attempt, none before play or after a result. Confirmed leave may record ordinary pause progress. Use the existing WebSocket interception. Keep real playtest files untouched. Capture `prior` before opening Pause. Set `expected` to the chosen outcome, cancel once and reopen the same warning.

```ts
expect(await samples()).toEqual(prior)
await page.locator('#confirmation [data-accept]').click()
await expect.poll(async () => (await samples()).slice(prior.length).map(row => row[3])).toEqual([expected])
```

- [x] **10.3** Run `npm run build && npm run test:browser -- archiveJourney.spec.ts tutorialRecorder.spec.ts`. First require the new outcome assertions to expose the missing field in the test capture. Extend capture and repeat until both journeys pass.
- [x] **10.4** Check visible, unclipped and non-overlapping labels and buttons at all three target sizes and 80%, 90%, 100% and 110% scale. Test Tab, Shift+Tab, Enter, Escape, pointer, muted audio and reduced motion. Verify one WebGL context, no extra lesson or archive listeners and no shortcut that bypasses Pause for restart.
- [x] **10.5** Run `npm run check`. Require all unit tests, strict build and browser cases to pass. On a working Linux GL laptop the equivalent is `FELDGRAU_TEST_CHROMIUM=/usr/bin/chromium npm run check`. Compare `npm run test:browser -- --fully-parallel --list --shard=1/6 --reporter=list` through `6/6` against `npm run test:browser -- --list` with each case exactly once.
- [x] **10.6** On hardware WebGL 2, run `BENCHMARK_VISIBLE=1 npm run benchmark -- low` and `BENCHMARK_VISIBLE=1 npm run benchmark -- low archive` after the build. Verify both tools reach the real setup before measuring. Record renderer and any unavailable checks separately.
- [x] **10.7** Update live instructions and Mermaid diagrams for startup, room, projector, pause and recovery, input priority, session ownership, recording and archive return. Preserve dated measurements and label obsolete pictures as historical. Check relative links, fragments and image case. Record actual automated results and any outstanding first-time player or listening checks in the roadmap.
- [x] **10.8** Commit `git commit -m "Verify navigation across a complete station run and update the player guide"`. Review the whole change against all five [acceptance checks](../specs/2026-12-18-bunker-navigation-design.md#acceptance-checks) before pushing. Distinguish local evidence from GitHub Pages deployment.
- [ ] **10.9** Observe a new player entering the station, pausing and finding the bunker. Record where they hesitate and whether they can distinguish Pause from queued orders. Leave this step open until a person tries it.
