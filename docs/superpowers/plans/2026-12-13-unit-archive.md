# Station Unit Archive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let players discover twelve German and Soviet roles in the station, then return to the operations room to inspect, hear and understand each one.

**Follow-up on 13 December 2026.** [Decision 60](../../decisions.md) supersedes the original file count in this completed plan. The [current overview](../../station-review.md#explore-the-collection) groups the twelve encounters into ten unit types.

**Architecture:** The mission reports encounters through a short-lived session buffer. A separate local collection and one modal viewer serve the table, cabinet and briefing. The viewer borrows the existing Babylon engine and canvas while the yard sleeps.

**Tech Stack:** Strict TypeScript, Babylon.js 9.39.0, WebGL 2, native HTML dialogs, Vite, Vitest and Playwright.

**Spec:** [Approved station archive design](../specs/2026-12-13-unit-archive-design.md) · [Roadmap](../../roadmap.md#station-collection) · [Optional Enhanced gameplay](2026-12-13-enhanced-gameplay.md)

## Global Constraints

- Follow the [repository instructions](../../../AGENTS.md). Use the existing lockfile and Node `^22.12.0 || ^24.0.0 || >=26.0.0`. Run from the repository root. Use `npm ci` on a clean checkout.
- Write documentation, code and tests in English. German belongs in the game and its localized resources. Use English keys and filenames. Add `/** @file … */` to each TypeScript file and JSDoc to every exported function and public method.
- Stay at the station. Preserve versions 5–9, all mission rules, training, scores, command logs and checkpoint bytes. Keep 4.2 and new missions on hold.
- Keep every live camera elevated. Follow the [costume guide](../../costume-guide.md) and [art direction](../../art-direction.md#command-bunker). Use original or cleared assets and fictional emblems. Separate fiction, historical context and game values.
- The archive uses detailed figures on every preset. Only the twelve roles listed in task 7 qualify. Exclude buildings, the train, civilians, future armies and chapters. Keep ordinary yard rendering lightweight. Target 30 fps at 720p Low. Enhanced gameplay has its own review.
- Keep a task open until its checks pass. Update this checklist, [roadmap](../../roadmap.md#how-to-update-this-plan) and affected [architecture diagrams](../../architecture.md#unit-archive) in each change. Record new art and provenance in the [gallery](../../concepts/README.md).
- Each commit below covers only the named task files and its records. Stage reviewed hunks, inspect `git diff --cached` and run `git diff --cached --check` before committing. Keep unrelated work out.

## Review Focus

1. A paused order is undone or an invalid restore fails late. Neither may leave a permanent discovery (tasks 2–3).
2. A passenger appears and disappears between frames. The file still opens exactly once, even at triple speed (tasks 2–3).
3. Escape from a film above a scrolled briefing must leave the order queue, mission clock and caller intact (tasks 4 and 8).
4. A slow model or sound finishes loading after a switch, close or page hide. It must never replace the next subject or speak over play (tasks 5 and 8).
5. Changing a three-person crew to a single figure must refresh all plates and preserve the inspected pose after a demonstration (tasks 6–7).

---

## What to try as work lands

| Milestone | What the player can check | Ready after |
| --- | --- | --- |
| First visit | Open the empty collection with **9**, enter the yard, return with **F2** and open the Stuka pair's file. Try the same shortcut through the briefing. | 1–4 |
| First miniature | Turn and zoom the arriving pair. Inspect the other vehicles and hostile aircraft. Return to exactly the same yard view. | 5 |
| Complete desk | Find a scout among five people, compare winter coats and change the crew on the tower. | 6 |
| Complete file | Compare three drawings, run a silent example, then hear and skip the short film. | 7–8 |
| Station review | Compare the same mission with and without archive visits. Listen to the German recordings and measure performance on the laptop. | 9–10 |

Use `npm run dev` and [open locally](http://127.0.0.1:5173/) for these checks. Use disposable browser profiles for fresh starts. The owner's regular save stays intact. The early milestones are local review builds. Publish the connected feature after its release checks.

## File ownership and sequence

Paths below are relative to the repository. The task lists distinguish new files from existing ones. Use one implementer per task and a separate reviewer. Independent preparation can run in parallel. Merge shared edits in task order.

| Work | Files and responsibility | Depends on |
| --- | --- | --- |
| Collection | `src/content/archive.ts` owns file IDs, grouping and text. `src/ui/collection.ts` owns persistent and session selection state. | 1 first |
| Encounters | `src/simulation/encounters.ts` and `session.ts` collect facts. `src/ui/discovery.ts` bridges them to the collection and notices. | 2 after IDs, 3 after 1–2 |
| Viewer | `src/ui/archive.ts` owns modal navigation. `controls.ts` owns suspension. `src/presentation/archiveScene.ts` owns the borrowed surface and disposable scene. | 4 after 3, 5 after 4 |
| Subjects | `src/presentation/archiveMachines.ts` and `archivePeople.ts` build subjects through `archiveSubject.ts`. Keep yard pools separate. | 5–6, prepare people in parallel once the subject contract is fixed |
| Interpretation | `src/ui/archiveFacts.ts` reads the rules. `src/presentation/archivePlates.ts` and `archiveDemo.ts` produce the manual. `archiveFilm.ts` and `archiveSound.ts` handle the introduction. | 7–8 after 6, prepare audio separately |
| Verification | `tests/browser/archiveJourney.spec.ts` checks the whole visit. `tools/benchmark/` measures the viewer separately from the mixed wave. | 9–10, collect a pre-change baseline before the first runtime edit |

For the baseline, record `git rev-parse HEAD`, run `npm test && npm run build` and `BENCHMARK_VISIBLE=1 npm run benchmark -- low wave` on the unlocked laptop. Retain a copy of the complete baseline `dist/` and the report outside the tracked tree. For later comparisons use the original revision and verify the build hash. This existing route uses a version 7 checkpoint. Task 10 also compares the same current-rules fixture against the original build.

### Task 1 — A collection that survives a restart

**Files** · Create `src/content/archive.ts`, `src/ui/collection.ts` and `tests/unit/collection.test.ts`.

**Interfaces** · Export `archiveIds` as the tuple below, `ArchiveId = typeof archiveIds[number]`, `archiveText` with UI strings including `endurance`, and `openCollection(storage: () => Storage): Collection`. Expose ordered `discovered`, `read` and `viewed` arrays, `persistent: boolean`, `merge(ids: readonly ArchiveId[]): ArchiveId[]`, `highlight(): ArchiveId | null`, `open(id: ArchiveId): boolean` and `markViewed(id: ArchiveId): void`. Opening returns whether access is allowed.

- [x] Test discovery order, duplicates and deliberate opening with a fresh in-memory Storage fixture named `storage`. Also load malformed JSON, unknown versions and IDs, orphan flags, blocked getters and a failed write.

```ts
test('an unread file survives highlighting and reopening the collection', () => {
  const c = openCollection(() => storage)
  expect(archiveIds).toEqual(['roof','outpost','tower','reserve','stuka','line','runner','guard','truck','car','tank','flight'])
  expect(c.merge(['line','tower','line'])).toEqual(['line','tower'])
  expect(c.highlight()).toBe('tower')
  expect(c.read).toEqual([])
  expect(c.open('tank')).toBe(false)
  expect(c.open('tower')).toBe(true)
  expect(openCollection(() => storage).highlight()).toBe('line')
  expect(c.viewed).toEqual([])
})
```

- [x] Run `npx vitest run tests/unit/collection.test.ts`. Expect missing collection exports.
- [x] Define `archiveIds` and `archiveText` in `src/content/archive.ts`. Group five German and seven Soviet files by personnel, vehicles and aircraft. Write `feldgrau.stalingrad.units` as `{version:1, discovered, read, viewed}` only on change. Deduplicate in first-seen order and restrict flags to valid discoveries. Keep last inspection in memory. Prefer newest unread, last inspected, first discovered, then no selection. Keep this record local to the browser and site across retries, new seeds and difficulty changes. In-memory fallback keeps working and signals the viewer.
- [x] Re-run the focused command. Expect all cases green, including recovery after a failed write.
- [x] Commit `git commit -m "Keep station discoveries separate from mission saves"`.

### Task 2 — Record what really entered play

**Files** · Create `src/simulation/encounters.ts` and `tests/unit/encounters.test.ts`. Modify `src/simulation/{session,run,column,combat,rules}.ts` and `src/presentation/airRaid.ts`.

**Interfaces** · Use `Variant`, `Vehicle` and the live `Order`. Define `Encounter = {tick: number, role: Variant | Vehicle | 'roof' | 'outpost' | 'tower' | 'reserve' | 'flight'}` and `EncounterSink = (event: Encounter) => void`. Add `Session.drainEncounters(): Encounter[]` and `Session.takeRestored(): Encounter[]`. Each consumes its own buffer once.

- [x] Test committed setup, all three roofs, tower, four posts, reserve dispatch, refusals and queue undo. Adapt the timed cases from `tests/unit/escalation.test.ts` for vehicle precedence, dismount, same-tick removal, early start and 1× versus 3×. Compare the ordered first events. After settling a synthetic same-tick loss, assert `expect(s.drainEncounters().map(e => e.role)).toEqual(['line'])` even when the new group is gone.

```ts
test('only the committed placement reaches the collection', () => {
  const s = new Session()
  s.toggle()
  s.toggle()
  expect(s.order({kind:'occupy', id:'tower'})).toBe(true)
  s.undo()
  expect(s.drainEncounters()).toEqual([])
  s.order({kind:'occupy', id:'store'})
  expect(s.drainEncounters()).toEqual([])
  s.toggle()
  expect(s.drainEncounters()).toEqual([{tick:0, role:'roof'}])
  expect(s.drainEncounters()).toEqual([])
})
```

- [x] Run `npx vitest run tests/unit/encounters.test.ts`. Expect missing drains.
- [x] Record successful live `Session.order` calls only. Map `occupy` to `tower` for the tower and `roof` for the other sites, `build` to `outpost` and the first accepted dispatch to `reserve`. Add a trailing `sink?: EncounterSink` to `tick`, `earlyStart`, `enter`, `fight`, `settle` and `dismount`. Report `group.vehicle ?? group.variant` at admission and use the actual dismount tick. Leave forecasts and preview copies pure. Deduplicate first occurrences per attempt outside `Run`.
- [x] Share `rules.passLeadSeconds = 4` with `hostilePose`. After `airStep`, count the first assigned pass at `impactTick - 4 * ticksPerSecond`, including an intercepted pass. With the 350-second fixture assert `expect(firstFlight.tick).toBe(346 * ticksPerSecond)`. Empty targets and advance warnings award nothing.
- [x] Transfer replay candidates from the temporary session only after exact validation in `retry()`. Clear unused candidates on restart. Test the version 7 fixture from `tests/unit/refinement.test.ts`, the version 8 tower case and current saves. Assert `expect(new Session(corrupt).takeRestored()).toEqual([])` after changing the saved wave. Valid replay returns evidence once and no live alerts.
- [x] Run `npx vitest run tests/unit/{encounters,session,approach,escalation,refinement,tower,airRaid}.test.ts`. Expect green and identical saved strings for drained and untouched sessions.
- [x] Commit `git commit -m "Collect committed station encounters without changing replay"`.

### Task 3 — Award files and show quiet notices

**Files** · Create `src/ui/discovery.ts`, `src/ui/discovery.css` and `tests/browser/discovery.spec.ts`. Modify `src/ui/{controls,play}.ts` and `src/content/archive.ts`.

**Interfaces** · Connect tasks 1–2 in `discovery(overlay: HTMLElement, session: Session, collection: Collection)` returning `enter(): void`, `restored(): void` and `flush(quiet: boolean): void`. One collection lives for the page.

- [x] Test direct entry after a skipped title, title replay, bunker-only visits, retry from both callers, defeat and fresh start. Use `page.goto('./#yard')` in a clean profile. Add a case for multiple roles discovered on the same tick with `expect(await page.locator('[data-discovery]').count()).toBe(1)` and a localized count.

```ts
test('visiting only the bunker cannot award the pair', async ({page}) => {
  await page.goto('./#yard')
  await page.locator('[data-entry="bunker"]').click()
  const ids = () => page.evaluate(() => JSON.parse(localStorage.getItem('feldgrau.stalingrad.units') ?? '{}').discovered ?? [])
  expect(await ids()).toEqual([])
  await page.locator('#bunker .room [data-room="yard"]').click()
  await expect.poll(ids).toEqual(['stuka'])
})
```

- [x] Run `npm run build && npm run test:browser -- tests/browser/discovery.spec.ts`. Expect missing discoveries.
- [x] Call `enter` in `enterYard`. Merge the pair first, then validated history silently on continuation. Call `restored` on in-yard retry. Drain live facts before `play.sync` can return for an unchanged tick and after committed lobby actions. Separate replay candidates from lobby actions. Do not recover from scores, carriage choices or wave numbers.
- [x] Group new IDs by tick. Render one brief non-focusable portrait and name or a grouped count clear of captions. In minimal HUD, photo, decisions, lobby and closing shots keep only unread flags. Discard old notice timers on transitions. Include a lost-storage scenario.
- [x] Re-run the browser command. Expect no duplicate announcements, no focus movement and persistent unlocks across defeat and reset.
- [x] Commit `git commit -m "Award files on station entry and first encounters"`.

### Task 4 — One index and three safe ways back

**Files** · Create `src/ui/archive.ts`, `src/ui/archive.css` and `tests/browser/archive.spec.ts`. Modify `src/ui/{bunker,controls,dossier,mission,play}.ts`, `src/ui/{bunker,briefing,dossier}.css`, `src/content/{archive,bunker,de}.ts`, `tests/browser/bunker.spec.ts` and `README.md`.

**Interfaces** · Define `OpenArchive = (caller: HTMLElement, id?: ArchiveId) => void`. Return `{open: OpenArchive, active: () => boolean, close: () => void}` from `archive(collection: Collection, session: Session, suspend: (active: boolean) => void)`. Pass the opener to `bunker` and as the optional third argument of `showDossier`. Use a separate `data-archive` attribute.

- [x] Change the eight-target test to nine and retain every existing action. In a clean profile check the empty index. Add seeded cases for newest unread, explicit Enter, pointer, direct shortcuts, locked labels and reading order.

```ts
test('the ninth object returns to the stand', async ({page}) => {
  await page.goto('./#yard')
  await page.locator('[data-entry="bunker"]').click()
  await expect(page.locator('#bunker .room')).toBeVisible()
  await page.keyboard.press('9')
  await expect(page.locator('#archive [data-locked]')).toHaveCount(12)
  await expect(page.locator('#archive [data-open-file]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="archive"]')).toBeFocused()
})
```

- [x] Run `npm run build && npm run test:browser -- tests/browser/{archive,bunker}.spec.ts`. Expect eight objects and no viewer.
- [x] Append the lit stand and shortcut 9, starting near 73% across and 54% down the print. Check clearance at 640×360. Show the newest unread miniature or a covered plinth. Update legend, help and digit handling. Preserve objects 1–8. Connect the cabinet and both briefing contexts. Map `flights` to `flight` only for named briefing links. Preserve title and wave list behaviour.
- [x] Create one native `#archive` dialog above its caller. Group silhouette buttons by side and category. Render only generic side, category and file number for locked entries, including accessible names. Keep the selection in view on a narrow scrollable strip. Give each control a visible focus state and accessible German name. Mount the cover, read tab, open action, storage warning and a text desk for discovered files. Include a short discovery explanation when empty and an accessible unread tab for each new file. Highlight never marks read. Click, Enter and a direct link to a discovered file all open it and mark it read. A locked link highlights only. Returning to the index retains selection.
- [x] Guard pending radio, repeated keys, focus, shortcuts and pointer input before existing handlers. Freeze `draw` before lobby and mission branches. Silence yard mixers and stop chapter playback. Leave underlying dialogs open, store focus and scroll, preserve in-progress camera timing, reset both frame clocks on entry and exit, and request a clean return frame. Never call `Session.toggle` or `enterYard` to close the viewer.
- [x] Re-run the browser command. Check scrolled briefing and cabinet returns, pending radio and retained queue. Assert `await expect(page.locator('#elapsed')).toHaveText(before)` after a five-second visit. Verify all nine targets with trial clicks and check visible keyboard focus.
- [x] Commit `git commit -m "Connect the station archive to the desk, cabinet and briefing"`.

### Task 5 — Turn the first miniature under the desk lamp

**Files** · Create `src/presentation/{archiveSubject,archiveScene,archiveMachines}.ts`, `src/presentation/archive.{vert,frag}`, `tests/unit/archiveScene.test.ts` and `tests/browser/archiveScene.spec.ts`. Modify `src/presentation/{scene,airRaid}.ts`, `src/ui/{archive,controls}.ts`, `src/ui/archive.css` and `src/content/archive.ts`.

**Interfaces** · Add `yard.createArchiveScene(): Scene` on the existing engine. Define `Selection = {id: ArchiveId, member: number | null, upgrade: Post['upgrade'], mastered: boolean}` and `Orbit = {yaw: number, elevation: number, zoom: number}` in `archiveSubject.ts`. `buildSubject(scene: Scene, selection: Selection): Subject` returns `{root: TransformNode, sample(seconds: number): void, dispose(): void}`. `archiveScene(scene: Scene, host: HTMLElement)` exposes `show(selection: Selection): Promise<void>`, `resize(): void`, `draw(ms: number): void`, `orbit: Orbit` and `dispose(): void`.

- [x] Use a Babylon NullEngine named `engine` with a single `scene` and measured DOM stub `host` and a browser test for actual pixels. Cover each vehicle and both pairs at portrait and landscape aspect ratios. Delay one import, switch entries and close before it completes.

```ts
test('a late scene load cannot replace a closed file', async () => {
  const view = archiveScene(scene, host)
  const pending = view.show({id:'stuka', member:null, upgrade:null, mastered:false})
  view.dispose()
  await pending
  expect(engine.scenes).toHaveLength(0)
  expect(engine.isDisposed).toBe(false)
})
```

- [x] Run `npx vitest run tests/unit/archiveScene.test.ts`. Expect missing scene factory.
- [x] Dynamically import the renderer only on deliberate inspection. Move the existing inert `#yard` canvas into the visible modal stage, preserve its DOM position and attributes, and receive input on a separate surface. Route the existing frame scheduler to the archive only. Keep only the current subject and optional group loaded. Keep the text desk available for personnel until task 6 adds their subjects. On switch or exit invalidate pending loads, dispose owned resources, restore canvas and dimensions, invalidate the cached yard frame and redraw. Handle resize, context restoration, partial failures and retry.
- [x] Build four vehicles from `vehicleModels`, two instances of `aircraft` for the Stuka pair and the two existing hostile airframes in one file. Export `airframe(twinTail: boolean): Batch` from `airRaid.ts`. Normalize heading and local origins, unfreeze moving meshes and interpret each builder's paint codes consistently. Add a warm key light, contact shadow, brass base and paper file with name, side, role, recognition and behaviour.
- [x] Fit transformed bounds including wings. Start at 30° elevation, clamp to 12°–75° and 1–3× fit. Support drag, wheel, arrows, plus/minus, Home and labelled visible equivalents. Refit after a change of subject. Keep index-only visits free of scene allocations.
- [x] Run `npx vitest run tests/unit/{archiveScene,vehicleModels,airRaid}.test.ts` and `npm run build && npm run test:browser -- tests/browser/archiveScene.spec.ts`. Expect one WebGL context, visible subjects above all three callers, correct paused-yard return and text, retry and exit on load failure.
- [x] Commit `git commit -m "Inspect station vehicles and aircraft on a shared 3D turntable"`.

### Task 6 — Inspect all six personnel files

**Files** · Create `src/presentation/archivePeople.ts` and `tests/unit/archivePeople.test.ts`. Modify `src/presentation/{archiveSubject,defenses,infantry,squadMotion}.ts`, `src/ui/archive.ts`, `src/ui/archive.css`, `src/content/archive.ts` and `tests/browser/archiveScene.spec.ts`.

**Interfaces** · Use task 5's `Selection` and `Subject`. Add `members(selection: Selection): number`, `configurations(id: ArchiveId): Selection[]` and `people(scene: Scene, selection: Selection): Subject` in `archivePeople.ts`. Null member selects the group. Individual indices start at zero.

- [x] Test configurations in order of base, capacity, mastered capacity, range, mastered range and, where allowed, both gallery variants. Verify solo identity by matching outfit and member index to the group.

```ts
test('compatible crews and squads retain their actual sizes', () => {
  expect(configurations('roof').map(members)).toEqual([1,2,3,1,1])
  for (const id of ['outpost','tower'] as const)
    expect(configurations(id).map(members)).toEqual([1,2,3,1,1,2,2])
  for (const id of ['line','runner','guard'] as const)
    expect(configurations(id).map(members)).toEqual([5])
})
```

- [x] Run `npx vitest run tests/unit/archivePeople.test.ts`. Expect missing configurations.
- [x] Share formations, outfits and operator placements with the yard builders. Show roof context, recentered outpost and tower gallery. Keep both coats where present. Start in context, switch to a relaxed individual, allow member navigation and return to the same group. Reset invalid member choices when changing upgrade. Label each displayed configuration.
- [x] Add close-up seams, scarf, mittens, boots, facial features, fabric snow and varied wear. Offset small gestures by member and show breath only outdoors. Freeze optional motion when requested. Preserve normal yard geometry and wave cost.
- [x] Run `npx vitest run tests/unit/{archivePeople,winterUnits,infantry}.test.ts` and `npm run build && npm run test:browser -- tests/browser/archiveScene.spec.ts`. Expect all six groups and each member to fit after reset. Inspect hands, faces and silhouettes at maximum zoom.
- [x] Commit `git commit -m "Bring both sides' winter crews and individual figures to the archive"`.

### Task 7 — A manual that matches the selected model and saved rules

**Files** · Create `src/ui/archiveFacts.ts`, `src/presentation/{archivePlates,archiveDemo}.ts`, `tests/unit/archiveManual.test.ts` and `tests/browser/archiveManual.spec.ts`. Modify `src/ui/archive.ts`, `src/ui/archive.css`, `src/presentation/archiveScene.ts` and `src/content/archive.ts`.

**Interfaces** · `facts(run: Run, selection: Selection): {difficulty: Difficulty, site?: string, rows: {label: string, value: string | number}[]}`. `plates(subject: Subject): Promise<[ImageBitmap, ImageBitmap, ImageBitmap]>` returns side, front, overhead. `demo(id: ArchiveId, seconds: number): DemoFrame` returns `{selection: Selection, label: string, actors: {id: ArchiveId, position: XYZ, yaw: number}[]}` for the representative example. All three are read-only with respect to the mission.

- [x] Compare fresh and restored runs, including the version 8 tower fixture. In Chromium switch from mastered capacity to a single member. Assert `expect(afterHashes.map((hash, i) => hash !== beforeHashes[i])).toEqual([true,true,true])`, then return from a demonstration and assert `expect(afterOrbit).toEqual(beforeOrbit)`.

```ts
test('an eastern post example follows the selected rules', () => {
  const selection = configurations('outpost')[0]
  const run = createRun()
  expect(facts(run, selection)).toMatchObject({site:'grid4', difficulty:'soldier'})
  expect(facts(run, selection).rows).toContainEqual({label:archiveText.endurance, value:10})
  expect(facts({...run, ruleVersion:8}, selection).rows).toContainEqual({label:archiveText.endurance, value:7})
  expect(facts(run, selection).rows.length).toBeLessThanOrEqual(3)
})
```

- [x] Run `npx vitest run tests/unit/archiveManual.test.ts`. Expect missing facts.
- [x] Read costs from `mission.costs` and values from `balance`, `rules` and `endurance` using the current attempt or setup. Label difficulty, representative site, upgrades and any specific wave. Keep variable health qualitative. Show at most three facts on the desk. Use the same values and role annotations in the manual.
- [x] Project the current geometry into three flat drawings on a gridded page. Keep the live camera elevated. Project a fixed neutral pose so idle gestures cannot trigger redraws. Regenerate on every file, member or upgrade change. Close superseded bitmaps, including late completions. Preserve orientation between desk and manual.
- [x] Give every role one replayable, labelled example from the table below. Sample a local timeline with no `Session` or orders. Save and restore inspection on completion, skip or failure. Provide ordered stills for reduced motion.
- [x] Run `npx vitest run tests/unit/archiveManual.test.ts` and `npm run build && npm run test:browser -- tests/browser/archiveManual.spec.ts`. Expect fresh plates, faithful legacy values and an unchanged mission after all twelve examples.
- [x] Commit `git commit -m "Explain each station role with live game values and model plates"`.

| File ID | Recognition cue for film | Representative manual example |
| --- | --- | --- |
| `roof` | Winter coat above the eaves | Empty deck becomes staffed |
| `outpost` | Low yard platform | Compare base crew with an additional operator |
| `tower` | Raised gallery | Gallery changes to its alternate crew |
| `reserve` | Staff car | Car arrives at its assigned post |
| `stuka` | Paired silhouettes | Pair crosses the station skyline |
| `line` | Brown coats | Five walkers share one group indicator |
| `runner` | White hood | Scouts pass the slower group |
| `guard` | Heavy winter clothing | Compact formation rounds a corner |
| `truck` | Covered body | Vehicle stops and passengers appear |
| `car` | Pennant | Linked formation follows the car |
| `tank` | Tracked silhouette | Heavy model moves beside a walking group |
| `flight` | Two airframe profiles | Pass crosses the yard and turns away |

### Task 8 — Twelve introductions with sound and a silent alternative

**Files** · Create `src/content/archiveFilms.ts`, `src/presentation/{archiveFilm,archiveSound}.ts`, `src/voices/units/` with one MP3 named after each task 1 ID, `tests/unit/archiveFilm.test.ts` and `tests/browser/archiveFilm.spec.ts`. Modify `src/ui/{archive,controls}.ts`, `src/ui/archive.css`, `src/presentation/archiveScene.ts` and `docs/voices.md`.

**Interfaces** · Export `films: Record<ArchiveId, {beats: readonly [string,string,string]}>` and `beatAt(ms: number): 0 | 1 | 2 | null`. `archiveSound()` exposes `settings(audible: boolean, music: boolean): void`, `play(id: ArchiveId): Promise<void>` and `stop(): void`. Use the collection's separate read and viewed flags.

- [x] Check the three beats, twelve matching local clips and one shared narration channel. Cover skip, replay, rejection, muted audio, hidden tab, interrupted downloads and reduced motion. Resolve an earlier clip after close and assert `expect(play).not.toHaveBeenCalled()` using the mock in `tests/unit/voice.test.ts`. In a scrolled briefing press Escape once during film and assert `await expect(page.locator('#archive')).toHaveAttribute('data-view','desk')`. A second Escape must restore the trigger and scroll.

```ts
test('every file has a nine-second introduction with three beats', () => {
  expect(Object.keys(films).sort()).toEqual([...archiveIds].sort())
  for (const id of archiveIds) expect(films[id].beats).toHaveLength(3)
  expect([0,2999,3000,5999,6000,8999,9000].map(beatAt)).toEqual([0,0,1,1,2,2,null])
})
```

- [x] Run `npx vitest run tests/unit/archiveFilm.test.ts`. Expect missing film content.
- [x] Write original German narration for the task 7 subjects, using recognition, movement and role as the beats. Create one local clip per file following the [voice guide](../../voices.md#source-and-production). Record source, processing, durations and credits. Leave the existing chapter cue `src/voices/archive.mp3` untouched.
- [x] Animate an elevated, cool-lit in-engine sequence for each role. Add quiet room tone, an original short musical cue and narration ducking. Mirror master, music and subtitle preferences. Load media only on demand. Cancel stale sound, callbacks and captions when leaving, changing file or hiding the page.
- [x] Play automatically on first deliberate opening only. Mark viewed on finish or skip. Later openings go to the desk with replay. Reduced motion opens the desk with transcript and ordered stills. Keep transcripts, retry, skip and close usable on failure. Restore the exact previous configuration and view on exit.
- [x] Run `npx vitest run tests/unit/{archiveFilm,voice}.test.ts` and `npm run build && npm run test:browser -- tests/browser/{archiveFilm,opening}.spec.ts`. Expect no autoplay from selection, discovery or index return, no overlapping audio and a readable silent visit.
- [x] Commit `git commit -m "Introduce the twelve station files with voiced miniature films"`.

### Task 9 — Play a complete station mission both ways

**Files** · Create `tests/browser/archiveJourney.spec.ts` and `tests/browser/stationDriver.ts`. Modify `tests/browser/mission.spec.ts`, `docs/station-review.md` and `README.md`.

**Interfaces** · Extract the existing `prepared(book?: boolean): Session`, `restore(page: Page, session: Session): Promise<void>` and `advance(page: Page, ms: number): Promise<void>` helpers. Add `journey(browser: Browser, visits: boolean): Promise<{saves: string[], result: string, station: number, discovery: string[]}>` to `stationDriver.ts` using a clean context per run.

- [x] Run the same accepted actions at the same mission ticks. Compare checkpoint strings, mission results, station points and discovery order only. Exclude read and viewed flags from equality.

```ts
test('repeated inspections preserve the complete station run', async ({browser}) => {
  const ordinary = await journey(browser, false)
  const visited = await journey(browser, true)
  expect(ordinary.saves.length).toBeGreaterThan(1)
  expect(visited).toEqual(ordinary)
  expect(new Set(visited.discovery)).toEqual(new Set(archiveIds))
})
```

- [x] Run `npm run build && npm run test:browser -- tests/browser/archiveJourney.spec.ts`. Expect the missing journey driver before implementing it.
- [x] Start fresh on Soldier, seed 1942, training off. Use the accepted orders in `stationTrial` in `tests/unit/refinement.test.ts` with `grid3` and priority at 294, 408, 528, 597 and 610 seconds. Include the tower and reserve. In one run revisit every caller at setup, tactical pause, after a discovery and near departure. The unchanged simulation reached departure at tick 12600 with 100 station points and all twelve qualifying encounters in the planning check. Leave mandatory decisions to their own controls. Compare actual checkpoint strings as they change. Test defeat and restart separately.
- [x] Run 20 open, switch and close cycles. Check scene and listener counts return to baseline, sound stops and the camera, selected site, speed, queued orders and save remain intact. Exercise 375×667, 640×360, 1280×720 and 1920×1080 with keyboard, touch and pointer. Check readable labels, locked accessible names, focus containment and no caption overlap.
- [x] Run `npm run check`. Expect unit, production build and Chromium checks green. Review all twelve subjects at both zoom limits, six personnel files alone and in context, every manual example muted and all twelve recordings with timed captions.
- [ ] **Listening follow-up.** Review German delivery and the music mix with a listener. The owner deferred this on 13 December 2026. Record feedback separately from automated playback.
- [x] Commit `git commit -m "Verify archive visits across a full station playthrough"`.

### Task 10 — Measure the laptop and document the release decision

**Files** · Create `tools/benchmark/{archive,currentWave}.mjs`, `tools/benchmark/currentWave.d.mts` for the typed fixture import, `tests/unit/archiveBenchmark.test.ts` and `docs/performance/unit-archive.md`. Modify `tools/benchmark/{run,wave}.mjs`, `tests/unit/benchmark.test.mjs`, `docs/technical-design.md` and `docs/station-review.md`.

**Interfaces** · Export `currentWave(speed: 1 | 3): string` as a serialized checkpoint from `currentWave.mjs`. Test its exact reconstruction with `Session`. Extend `benchmarkWave(browser, assets, viewport, configure, checkpoint = ninthWave)` and add `benchmarkArchive(browser, assets, viewport, configure)` with the same metadata and separate output directories.

- [x] Verify the current fixture at both speeds in Vitest. Keep the existing `wave` route at version 7, tick 11204. Reject mixed revisions, software renderers, wrong drawing buffers and mislabelled cold or warm runs.

```ts
test.each([1,3] as const)('current mixed-wave fixture replays exactly at %ix', speed => {
  const saved = currentWave(speed)
  const session = new Session(saved)
  expect(session.saved).toBe(saved)
  expect(session.run).toMatchObject({ruleVersion:9, tick:11188, cleared:9, station:100, training:false})
  expect(session.speed).toBe(speed)
})
```

- [x] Run `npx vitest run tests/unit/archiveBenchmark.test.ts`. Expect missing fixture.
- [x] Rebuild the fixture with `Session` using the recipe below. Save the exact serialized value for the standalone runner. Replace the sample's hardcoded final tick check with validation against its supplied checkpoint. Preserve every legacy assertion. Allow `BENCHMARK_DIST` to select an archived production directory with explicit `BENCHMARK_REVISION`, defaulting to `dist` for local builds. Add `current-wave` and `archive` to the CLI and reuse hardware, cache and timing checks.
- [x] Measure active orbit, file switch, plates, film and idle separately. Seed only a disposable benchmark browser profile with all twelve discoveries. Open via key 9 and verify the active subject before timing. Use the largest group and widest aircraft. Capture first visible frame, load times, frame intervals, p95, worst frame, stalls over 50 ms, memory before and after repeated visits, empty-page cadence, build hash, renderer and buffer. Report idle draws separately from active fps.
- [x] Run `npm run check` and the following new routes after building. Compare before and after on the same laptop with identical runner and current fixture. Use the retained unmodified baseline build for the two wave routes, then the candidate for all three. Keep reports separate.

```bash
BENCHMARK_VISIBLE=1 npm run benchmark -- low wave
BENCHMARK_VISIBLE=1 npm run benchmark -- low current-wave
BENCHMARK_VISIBLE=1 npm run benchmark -- low archive
```

- [x] Expect a full wave at 1× and 3× with cold and warm caches. Check active viewer and yard separately against 30 fps at 1280×720 Low. Investigate stalls and regressions before release. Document actual results, unresolved art or audio feedback, checked links and the next review in the roadmap. Leave measurements open on unsupported hardware.
- [x] Commit `git commit -m "Measure archive visits and the current station wave on laptop hardware"`.

#### Reproducible current-wave fixture

Use a fresh Soldier game, seed 1942, training off, at the requested speed. Times below are mission seconds. Set speed before the first checkpoint. Preserve the command order within each row.

| Second | Session actions |
| --- | --- |
| 0 | Occupy store, capacity, occupy depot, capacity, book delivery, start. |
| 215 | Reply `schedule`. |
| 294 | Priority. |
| 330 | Build `grid3`, range there, build `grid4`. |
| 408 | Priority. |
| 450 | Assign `passengers`, range at `grid4`. |
| 520 | Dispatch reserve to `grid3`. |
| 528 | Priority. |
| 569 | Read the last saved string. Reload, start wave ten early and use the benchmark's existing first-group action at second 588. |

**Planning evidence, 13 December 2026.** Replaying the original benchmark commands in a fresh version 9 session ended during wave nine. The revised sequence above produced tick 11188 and an exact reload at both speeds. The deterministic simulation cleared wave ten at tick 12537 with 80 station points in both runs. Browser timing can vary. These checks cover the simulation only. See the [laptop measurements](../../performance/unit-archive.md) for the production browser runs. The separate [Enhanced proposal](2026-12-13-enhanced-gameplay.md) remains open.
