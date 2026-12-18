# Bunker Tutorial Implementation Plan

> **For agentic workers** — REQUIRED SUB-SKILL — use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task by task. Track progress with the checkboxes below.

**Goal** — Give a new player a two- to three-minute introduction to defending any map and let a returning player practise a single skill without affecting a mission.

**Architecture** — Projector **8** hosts a chapter index and one lesson at a time in the existing bunker dialog. A local clock drives three narrated beats on an overhead SVG. At the handoff the same diagram becomes an interactive light table with scripted outcomes and its own temporary funds.

**Tech Stack** — Strict TypeScript, native HTML, SVG, CSS, Web Audio, Vite, Vitest and Playwright. Use the existing lockfile.

**Spec** — [Approved general tutorial design](../specs/2026-12-18-bunker-tutorial-design.md) · [Decision 69](../../decisions.md#agreed-direction) · [Roadmap](../../roadmap.md#current-position)

**18 December 2026 · Approved and implemented · [Human review pending](../../tutorial-review.md#first-time-player-check)**

The ten lessons are available from projector 8. The checkboxes record verified outcomes. Commit titles and intermediate checks below describe the intended sequence. The shared controller for tasks 3, 4 and 8 landed together so a single component owns the transition from film to practice. Task 7 ran in parallel with the drawings. The [review guide](../../tutorial-review.md) covers direct access, replay, the separate placement sketch and repeatable checks.

Review found three details worth preserving. Film replay keeps an interrupted exercise, including spent funds. The player can click the illustrated units as well as their offset badges. A tank demonstrates suppression in 09 because a direct bomb hit would destroy an infantry squad under the current rules.

The [verification record](../../tutorial-review.md#checks-on-18-december-2026) covers the full local suite and the targeted rerun. The printable sketch is ready. Steps 10.5 and 10.6 stay open for a first-time player and a German listener. Automated tests cannot establish either result.

## Global Constraints

- Read the [design](../specs/2026-12-18-bunker-tutorial-design.md) and [repository instructions](../../../AGENTS.md) together. Use Node `^22.12.0 || ^24.0.0 || >=26.0.0` and `npm ci` on a clean checkout. No new runtime or test dependency.
- Keep code, filenames, keys, comments, tests, documentation and commits in English. German belongs in game resources, narration and visible artwork. Add an English `/** @file … */` header to every TypeScript file and JSDoc above exported functions and public methods.
- Use original diagrams, neutral objectives and numbered practice sites. Keep map names, local schedules, recommended builds and story outside the lessons. Keep 4.2 and new missions on hold. Follow the [art direction](../../art-direction.md#command-bunker) and [costume guide](../../costume-guide.md) for silhouettes.
- Lessons 01–04 target 12–18 seconds of film and 15–25 seconds of practice each. Budget 15 + 20 seconds per chapter including transitions, roughly 140 seconds total. No timed input or mandatory completion. All ten lessons open independently.
- Preserve saves, rules, balances, queued orders, collection, replay awards and local playtests. No second game session, mission commands, 3D scene, persistent grades or analytics. Share only the normal user-controlled audio and caption preferences.
- Keyboard and pointer must both work with sound off, captions off and reduced motion. Check 640 × 360, 1280 × 720 and a large desktop. Treat time and readability as targets until measured.

## Review Focus

1. A player confirms a poor placement. Both legal sites cost the same. Only an explicit exercise retry restores the funds (2–3).
2. A held key or stale dialog close crosses a screen change. Nothing starts, restarts or leaks into the yard (3, 9).
3. A delayed decode finishes after a skip, mute or new selection. The old film must never be audible. Hiding a tab requires explicit resume (8).
4. A player studies while orders are queued, or uses a quick visit during live play. Each return must preserve its own mode, clock, view, history and recorded attempt (9).
5. A small display, reduced motion or unavailable speech hides a cue. The decision, feedback and next action must remain usable without guessing from color or timing (8, 10).

---

## What to try along the way

| After task | Player check |
| --- | --- |
| 3 | Open the bunker and press **8**. Play the silent placement lesson, buy the obstructed site, then try the other side. |
| 4 | Complete the four-part quick start. Check that the game waits for an explicit mission entry. |
| 6 | Open any of the ten lessons directly. Practise a missed Stuka strike, retry and hit the projected group. |
| 8 | Turn on the German instructor, pause mid-line, skip and return. Check speech against movement. |
| 10 | Verify the whole journey, then ask a new player to explain a different approach unaided. |

Run `npm run dev` and [open locally](http://127.0.0.1:5173/) in a disposable browser profile. Keep early builds local. The owner requested subagents. Give each task a fresh implementer and reviewer. After task 1, narration production (7) can proceed alongside the visual work. After 3, prepare lesson groups 4–6 in separate files. One integrator updates the shared index, controller and records in order. The speech worker flags any line changes for that integrator. Review the complete change before publication.

## File ownership and checks

| Owner | Paths relative to the repository | Depends on |
| --- | --- | --- |
| Course and film clock | `src/content/tutorialFilms.ts`, `src/presentation/tutorialFilm.ts` | Start here |
| Practice rules and artwork | `src/content/tutorialPractice.ts`, the four lesson groups and their paired drawings in tasks 2, 4–6 | 1 → 2 |
| Projector and navigation | `src/ui/{tutorial,tutorialBoard,tutorialLessons,bunker,controls}.ts`, `src/ui/{tutorial,bunker}.css`, `src/content/{tutorialText,bunker}.ts` | 2 → 3 → 4–6 |
| Speech | `tools/tutorial-voices.mjs`, `src/voices/tutorial/`, `src/presentation/tutorialSound.ts` | 1 → 7, then 3 + 7 → 8 |
| Verification | `tests/unit/`, `tests/browser/`, development probe in task 9 and review notes in task 10 | 4–6 + 8 → 9 → 10 |

The following commands run from the project root. For browser tests rebuild first. [Playwright](../../../playwright.config.ts) starts its own production preview under `/feldgrau/` on 4173. A stale build is invalid evidence. Run `npx playwright install chromium --only-shell` if missing.

For each commit, update the checked steps, [progress log](../../roadmap.md#how-to-update-this-plan) and affected [architecture diagrams](../../architecture.md#command-room-and-route-settings). Record new illustrations in the [gallery](../../concepts/README.md) with provenance and limitations. Stage only that task's listed files and records with `git add -- <paths>`, inspect `git diff --cached` and run `git diff --cached --check`. The commit step supplies the message. Keep pending manual checks visible.

### Task 1 — Define the ten films and one clock

**Files** — Create `src/content/tutorialFilms.ts`, `src/presentation/tutorialFilm.ts` and `tests/unit/tutorialFilm.test.ts`.

**Interfaces** — Export the ordered tuple `lessonIds`, `type LessonId = typeof lessonIds[number]`, `films: Record<LessonId, { title: string, beats: readonly [string, string, string] }>` and `filmMs = 15000` from the dependency-free content file. Export `filmFrame(ms: number, reduced: boolean): { beat: 0 | 1 | 2, progress: number } | null` from presentation.

- [x] **1.1** Write the catalogue and cut tests. Assert three nonempty lines per title and a stable order.

```ts
test('the ten films share a fifteen-second clock', () => {
  expect(lessonIds).toEqual(['objective','placement','upgrades','wave','supply','threats','repair','airDefense','strike','reserve'])
  expect(Object.keys(films).sort()).toEqual([...lessonIds].sort())
  expect([0,4999,5000,9999,10000,14999,15000].map(t => filmFrame(t, false)?.beat ?? null))
    .toEqual([0,0,1,1,2,2,null])
  expect(filmFrame(6000, false)?.progress).toBeCloseTo(.2)
  expect(filmFrame(6000, true)?.progress).toBe(1)
})
```

- [x] **1.2** Run `npx vitest run tests/unit/tutorialFilm.test.ts`. Expect missing modules.
- [x] **1.3** Write the ten original German introductions from the [lesson table](../specs/2026-12-18-bunker-tutorial-design.md#lesson-content). Pose the problem without giving away the choice. Use the same lines as transcript and captions.
- [x] **1.4** Implement three five-second beats. Include the numbered leader inside the first beat. Progress runs from zero to one within a beat. Reduced motion holds each final pose. Return null at the cut.
- [x] **1.5** Repeat 1.2 and run `npm run build`. Expect green tests and a clean strict build.
- [x] **1.6** Commit with `git commit -m "Define the general course and shared film timing"`.

### Task 2 — Prove line of sight with two legal purchases

**Files** — Create `src/content/tutorialPractice.ts`, `src/content/tutorialPlacement.ts`, `src/ui/tutorialBoard.ts`, `src/ui/tutorialPlacement.ts` and `tests/unit/tutorialPlacement.test.ts`.

**Interfaces** — The practice module exports `Drill`, `Step` and `choose(drill: Drill, at: string, action: string): string` returning the next step ID. A drill has `description: string`, `actions: Record<string,{label:string,key?:string}>` and `steps: Record<string, Step>` starting at `start`. A step has `prompt: string`, `next: Record<string,string>` mapping action to step, optional `rm`, `points` and `post` numbers and optional `result: 'success' | 'retry'`. The board module exports `Board = { svg: string, pins: Record<string, readonly [number, number]> }` with percentage coordinates by action ID. Export `placement: Drill` and `placementBoard: Board` from the corresponding group files.

- [x] **2.1** Test preview, switching, confirmation, repeated input and reset. Verify both sites have distinct pins.

```ts
test.each([['left',1,'retry'],['right',2,'success']] as const)('buy %s once', (side,post,result) => {
  const d = placement
  const site = choose(d, choose(d,'start','build'), side)
  expect(d.steps[site].rm).toBe(250)
  const end = choose(d,site,'confirm')
  expect(d.steps[end]).toMatchObject({rm:0,post,result})
  expect(choose(d,end,'confirm')).toBe(end)
  expect(d.steps.start.rm).toBe(250)
})
```

- [x] **2.2** Run `npx vitest run tests/unit/tutorialPlacement.test.ts`. Expect missing practice definitions.
- [x] **2.3** Implement immutable lookup. Ignore unavailable actions. Build opens a two-site preview. Switching is free. Confirm debits 250 practice RM exactly once. Keep the crew in either outcome. Retry re-enters `start`. Reuse the same road, symbols and legend in 03–04 with fresh starting conditions. Use existing [labels](../../../src/content/de.ts) and distinguish occupation from construction.
- [x] **2.4** Draw the road, neutral objective, approaching squad, equal reach arcs, two numbered positions and wall on a common SVG viewBox. Expose layers for the beat and step names. Show a clipped dashed line and cross for blocked sight, a tracer only for clear fire. Reserve explanatory text and controls for HTML.
- [x] **2.5** Repeat 2.2, then `npm run build`. Expect both purchases to pass with no live session.
- [x] **2.6** Commit with `git commit -m "Model two practice sites and illustrate blocked fire"`.

### Task 3 — Make lesson 02 playable at projector 8

**Files** — Create `src/content/tutorialText.ts`, `src/ui/tutorial.ts`, `src/ui/tutorialLessons.ts`, `src/ui/tutorial.css`, `tests/browser/tutorialDriver.ts` and `tests/browser/tutorial.spec.ts`. Edit `src/content/bunker.ts`, `src/ui/{controls,bunker,tutorialBoard}.ts` and `src/ui/bunker.css`.

**Interfaces** — Register `lessons: Partial<Record<LessonId,{drill:Drill,board:Board}>>` in `tutorialLessons.ts`, initially placement only. Export `tutorial(dialog: HTMLDialogElement, prefs: TutorialPrefs)` returning `{open(access: {pending:boolean, finished:boolean}): void, settings(): void, close(): void}`. Export `TutorialPrefs` from `tutorial.ts` and append `prefs` to `bunker`. Its `read()` returns `{audible:boolean, subtitles:boolean, reducedMotion:boolean, device?:AudioContext}` and `toggle(key:'audio'|'captions'): void` delegates to controls.

- [x] **3.1** In the driver export `openIndex(page: Page): Promise<void>` (`./#yard` → `[data-entry="bunker"]` → **8**), `practice(page: Page, id: LessonId): Promise<void>` (from index, select then skip film) and `pick(page: Page, ...actions: string[]): Promise<void>` (click enabled `[data-practice]` values). Test both purchases, free reselection, repeat, exit and reopen.

```ts
test('a blocked site stays built until retry', async ({page}) => {
  await openIndex(page)
  await practice(page,'placement')
  await page.keyboard.press('z')
  await pick(page,'left','confirm')
  const host = page.locator('#tutorial')
  await expect(host).toHaveAttribute('data-result','retry')
  await expect(host).toHaveAttribute('data-rm','0')
  await host.locator('[data-retry]').click()
  await pick(page,'build','left','right','confirm')
  await expect(host).toHaveAttribute('data-result','success')
  await page.keyboard.press('Escape')
  await expect(host.locator('[data-lesson="placement"]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="projector"]')).toBeFocused()
})
```

- [x] **3.2** Run `npm run build && npm run test:browser -- tutorial.spec.ts`. Expect no lesson selector yet.
- [x] **3.3** Keep nine targets. Show tutorial and replay in the projector's label and accessible name even on narrow screens without hover. In [bunker.ts](../../../src/ui/bunker.ts) mount `#tutorial` in the shared record with a separate replay section. Show the modal once. Focus the first lesson or quick start. Preserve title, conditional load and confirmed restart. Reserve `data-room` for actual room actions. With pending radio keep replay accessible, explain the wait and block lesson entry.
- [x] **3.4** Render registered entries, one active lesson, back, close, pause, resume, replay, transcript and `[data-skip-film]`. Hide replay actions inside lessons. Drive `filmFrame` with a scoped animation frame and elapsed `performance.now()` excluding pauses. Freeze on hide until manual resume. End or skip at the first practice step. No running loop while waiting for input.
- [x] **3.5** Mount one SVG per lesson and update beat, progress and step in place. Reuse [control icons](../../../src/ui/icons.ts) with the matching names and shortcuts. Fade the monochrome reel into a dark green grid with ivory lines, gold choices and red threats. Align native buttons to pins. Show the prompt, budget and feedback in text. Retry restores the drill. Respect reduced motion. Keep the whole exercise silent at this milestone. Mark the table as practice and describe each result in one sentence. Leave success visible with repeat and return actions.
- [x] **3.6** Handle keyboard input inside the dialog before lobby routing. Consume only active shortcuts, ignore repeats, preserve Tab and native activation. Block yard and bunker shortcuts including **F2** and digits inside lessons. Intercept native dialog cancel during a lesson. First Escape restores index scroll and caller focus, second restores the projector. Remove handlers and cancel frames on every exit including form close, replay, room hide and rapid reopen. Guard late close events by visit identity.
- [x] **3.7** Run `npm run build && npm run test:browser -- tutorial.spec.ts bunker.spec.ts`. Expect one unchanged SVG across the automatic cut, a frozen beat on pause and no second activation from held Enter, Space or Escape. Send **F2** and **8** during practice and verify the same step remains. Close and reopen immediately, checking focus and both placements at 640 × 360.
- [x] **3.8** Commit with `git commit -m "Open a silent placement exercise on the bunker projector"`.

### Task 4 — Complete the four-part quick start

**Files** — Create `src/content/tutorialQuick.ts`, `src/ui/tutorialQuick.ts`, `tests/unit/tutorialQuick.test.ts` and `tests/browser/tutorialQuick.spec.ts`. Extend the registry, tutorial controller, copy and CSS from task 3.

**Interfaces** — Export `objective`, `upgrades`, `wave` drills and matching `objectiveBoard`, `upgradesBoard`, `waveBoard`. The controller owns `path: 'quick' | 'single'`. Add `[data-quick]`, `[data-next]`, `[data-skip-lesson]` and `[data-enter-mission]`. Keep `[data-lesson]` for index entries only.

- [x] **4.1** Test skipping a film versus skipping a whole lesson. Exercise direct entry to 04 separately. Assert a locked AP purchase is inert, a blocked click preserves the burst and repeated keys do nothing.

```ts
test('quick start ends before deployment', async ({page}) => {
  await openIndex(page)
  const host = page.locator('#tutorial')
  await host.locator('[data-quick]').click()
  for (const id of lessonIds.slice(0,4)) {
    await expect(host).toHaveAttribute('data-current',id)
    await host.locator('[data-skip-lesson]').click()
  }
  await expect(page.locator('#deployment')).toBeHidden()
  await host.locator('[data-enter-mission]').click()
  await expect(page.locator('#deployment')).toBeVisible()
})
```

- [x] **4.2** Run `npx vitest run tests/unit/tutorialQuick.test.ts` and `npm run build && npm run test:browser -- tutorialQuick`. Expect missing drills and quick entry.
- [x] **4.3** Implement 01 as recognition. Identify the defended marker, then one of two roads. Trace the approach and show a breach. Reuse 02 unchanged.
- [x] **4.4** For 03 seed one staffed post and 200 practice RM. **X** → select → rapid fire → reopen **X** → select → AP. Debit 100 each. Show double cadence, ordinary infantry and truck hits and automatic AP against tanks and command cars. Mirror the [upgrade sheet](../../../src/ui/orders.ts) and close it after each purchase.
- [x] **4.5** For 04 use **V** three times to start, pause and resume. Show automatic fire and hold the final decision. Click the reachable leader or press **I**. Both yield the same free burst, five-second cooldown and defended objective.
- [x] **4.6** Group the index into 01–04 and 05–10. Add four-step progress and separate replay, retry, skip and continue controls. After 04 show more lessons, room and explicit entry via `data-room="yard"` on the same button as `data-enter-mission`. This calls the existing `enterYard → prepare('yard')` path. For finished runs return to the replay choices. Direct lessons return to their own index entry. No auto-start or stored completion.
- [x] **4.7** Repeat 4.2 with `deployment.spec.ts` added. Expect all green. Complete the four exercises by keyboard and verify no deployment until entry.
- [x] **4.8** Commit with `git commit -m "Teach the opening decisions in four linked lessons"`.

### Task 5 — Teach resources, threats and repairs

**Files** — Create `src/content/tutorialSupport.ts`, `src/ui/tutorialSupport.ts`, `tests/unit/tutorialSupport.test.ts` and `tests/browser/tutorialSupport.spec.ts`. Integrate via `src/ui/tutorialLessons.ts`.

**Interfaces** — Export `supply`, `threats`, `repair` and their `Board` counterparts using task 2's types. In the unit suite add a local `follow(d: Drill, ...actions: string[]): Step` reducing `choose` from `start`.

- [x] **5.1** Check delayed credit, the difference between recognition and ordering, and automatic recovery versus lasting damage.

```ts
test('practice budgets and capture have independent outcomes', () => {
  expect(follow(supply,'request','delivery')).toMatchObject({rm:0,points:1})
  expect(follow(supply,'request','delivery','arrival')).toMatchObject({rm:350,points:1,result:'success'})
  expect(follow(threats,'truck').result).toBe('retry')
  expect(follow(threats,'tank').result).toBe('success')
  expect(follow(repair,'upgrade','damaged','repair')).toMatchObject({rm:0,result:'success'})
})
```

- [x] **5.2** Run `npx vitest run tests/unit/tutorialSupport.test.ts`. Expect the support lessons to be absent.
- [x] **5.3** In 05 use **L** to spend 150 RM on a delivery. Advance the example to arrival with a labelled time step, keeping the command point. In 06 identify the tank by its capture ring among infantry, an unloading truck and a linked command car. An equipped crew automatically interrupts capture.
- [x] **5.4** In 07 compare an automatically recovering crew with a damaged one. **X** → damaged post → repair for 50 RM. Illustrate slower fire and distinguish possible permanent loss and replacement at higher difficulty. No repair charge for a timer.
- [x] **5.5** Register the three entries under optional lessons. Add a browser test for each direct visit, its consequence and return focus. Repeat 5.2 and run `npm run build && npm run test:browser -- tutorialSupport`. Expect all three independent successes.
- [x] **5.6** Commit with `git commit -m "Illustrate deliveries, capture threats and crew recovery"`.

### Task 6 — Rehearse air defense, Stukas and reserve orders

**Files** — Create `src/content/tutorialTactics.ts`, `src/ui/tutorialTactics.ts`, `tests/unit/tutorialTactics.test.ts` and `tests/browser/tutorialTactics.spec.ts`. Edit `src/ui/tutorialLessons.ts` and `src/ui/tutorial.ts`.

**Interfaces** — Export `airDefense`, `strike`, `reserve` drills and matching boards. Require the registry to satisfy `Record<LessonId,{drill:Drill,board:Board}>` now. Expose `data-points` and `data-step` on the lesson host.

- [x] **6.1** Test the air warning, both marker types, cancelling before confirmation, switching targets with arrows and a second request after arrival. Verify that every point spend is guarded and that a missed strike can be retried.

```ts
test('both marks lead to one confirmed strike', async ({page}) => {
  await openIndex(page)
  await practice(page,'strike')
  const host = page.locator('#tutorial')
  await page.keyboard.press('k')
  for (const mark of ['currentCluster','projectedCluster']) {
    await pick(page,mark)
    await expect(host).toHaveAttribute('data-step','aimCluster')
    await expect(host).toHaveAttribute('data-points','1')
  }
  await page.keyboard.press('Enter')
  await expect(host).toHaveAttribute('data-points','0')
  await expect(host).toHaveAttribute('data-result','success')
})
```

- [x] **6.2** Run `npm run build && npm run test:browser -- tutorialTactics`. Expect missing lesson 09.
- [x] **6.3** In 08 mark two crews. **X** → healthy unspecialized outpost → AA for 200 RM. Lose ground fire and cover one target. Offer **O** before impact. One point cuts the remaining interruption from six seconds to two.
- [x] **6.4** In 09 mirror [support targeting](../../../src/ui/support.ts). **K** suggests the projected cluster. Either marker or the arrows updates selection and focuses launch. Confirm by click or Enter. Show the fixed two-second lead, falling bombs and three-second suppression while survivors move. The alternative target falls before impact. Explain the empty strike and offer retry. Provide a visible cancel action. Escape always returns to the lesson index.
- [x] **6.5** In 10 start with an arrived reserve. **L** → different ground site → free move. Show four seconds in transit without fire. Reopen **L** for priority. One point temporarily doubles ground-post cadence. Keep the exact window scenario-dependent.
- [x] **6.6** Repeat 6.2 and run `npx vitest run tests/unit/tutorialTactics.test.ts`. Expect all ten entries in order. Traverse the registry to assert every action and destination exists, all states are reachable and every drill has a reachable success.
- [x] **6.7** Commit with `git commit -m "Add the air and reserve drills and complete the chapter index"`.

### Task 7 — Produce and verify ten German introductions

**Files** — Create `tools/tutorial-voices.mjs`, `src/voices/tutorial/<lessonId>.mp3` for exactly the ten IDs from task 1 and `tests/browser/tutorialVoices.spec.ts`. Edit `docs/voices.md` and adjust overlong lines in `src/content/tutorialFilms.ts`.

**Interfaces** — Manual Node 24+ generator `node tools/tutorial-voices.mjs --model "$PIPER_MODEL"` reads the dependency-free catalogue. Use the same ID for clip, transcript and film. CI only reads the final assets.

- [x] **7.1** In Playwright add `test('three audible cues fit every film')`. Read each file with Node and decode in Chromium using Web Audio. For each decoded clip assert `expect(channels).toBe(1)`, `expect(Math.abs(duration - 15)).toBeLessThan(0.1)` and, on each five-second beat, `expect(speechRms).toBeGreaterThan(0.005)` between 0.5 and 4.8 seconds and `expect(tailRms).toBeLessThan(0.003)` thereafter. Check 22,050 Hz on a matching decoding context.
- [x] **7.2** Run `npm run build && npm run test:browser -- tutorialVoices`. Expect missing MP3 files.
- [x] **7.3** Obtain the pinned [Thorsten Medium model and adjacent JSON](../../voices.md#source-and-production) outside the repository. Verify `sha256sum "$PIPER_MODEL"` against the documented ONNX hash. Record tool versions. Keep local caches and intermediate WAVs out of Git.
- [x] **7.4** Render each line separately with Piper 1.9.1, length scale 0.98 and sentence silence 0.08. Apply the [existing voice filter](../../voices.md#unit-introductions) with FFmpeg. Start speech at 0.5, 5.5 and 10.5 seconds. Reject takes over 4.3 seconds and shorten the text before regenerating. Pad to 15 seconds and encode mono 64 kbps MP3 at 22,050 Hz.
- [x] **7.5** Run the generator, repeat 7.2 and check each stream with `ffprobe -v error -show_streams src/voices/tutorial/placement.mp3` substituting each ID. Expect ten passing files. Record source, settings and remaining listening review.
- [x] **7.6** Commit with `git commit -m "Produce one timed German narration per general lesson"`.

### Task 8 — Synchronize speech, captions and the projector

**Files** — Create `src/presentation/tutorialSound.ts`, `tests/unit/tutorialSound.test.ts` and `tests/browser/tutorialPlayback.spec.ts`. Edit `src/presentation/archiveSound.ts`, `src/ui/{controls,bunker,tutorial}.ts`, `src/content/tutorialText.ts` and `src/ui/tutorial.css`.

**Interfaces** — Export the existing `projector(context: AudioContext): AudioBuffer` helper. Export `tutorialSound()` returning `{play(device: AudioContext, id: LessonId, elapsedMs: () => number): Promise<void>, stop(): void}`. Reject only current failures. The controller handles rejection and reads task 3 preferences when `room.settings()` calls the active tutorial’s `settings()`.

- [x] **8.1** Test `late decode after replaying the same lesson` using deferred decodes and a stub device. Start twice, release the newer decode at 6100 ms then the older one. Assert `expect(voiceOffsets).toEqual([6.1])`. Stop twice and assert `expect(activeSources.size).toBe(0)`. Test cancellation on pause, exit, change, skip and mute, including before fetch finishes.
- [x] **8.2** Run `npx vitest run tests/unit/tutorialSound.test.ts`. Expect missing mixer.
- [x] **8.3** Borrow the running context from [engineSound](../../../src/presentation/engineSound.ts). Resolve only the requested URL with Vite's relative template ``new URL(`../voices/tutorial/${id}.mp3`, import.meta.url)``. Fetch with abort, guard each await by play generation, then start one quiet projector loop and one voice at the current offset in seconds. Stop and disconnect both on every transition. Never close the game device.
- [x] **8.4** Notify the controller on visibility, mute, audio readiness or failure, captions and motion changes alongside the archive. **Shift+M** and **U** use existing settings. Resume speech at the current offset on unmute. Caption changes leave audio alone. Show one current line, a transcript toggle and readable failure feedback. A rejected request leaves the film clock running.
- [x] **8.5** Repeat 8.2 and run `npm run build && npm run test:browser -- tutorialPlayback archiveFilm`. Check zero lesson requests while muted, only the selected clip when enabled, unchanged time after hide/show, manual resume, successful practice after a failed request and silence at the cut. Replay and skip rapidly. Assert no duplicate sources or captions after reopening.
- [x] **8.6** Commit with `git commit -m "Synchronize lesson audio and preserve silent playback"`.

### Task 9 — Prove that practice leaves the mission intact

**Files** — Create `tests/browser/tutorialJourney.spec.ts` and `tests/browser/tutorialRecorder.spec.ts`. Reuse [stationDriver](../../../tests/browser/stationDriver.ts). Restrict any required fixes to the tutorial and bunker wiring in task 8.

**Interfaces** — Add a local `visit(page: Page): Promise<void>` in the journey suite that starts in the room, opens **8**, makes a practice purchase, retries, completes quick start and chooses mission entry. Use skips where the fixture freezes time. Capture `yardState(page)` and raw `feldgrau.stalingrad.` keys for `checkpoint`, `units` and `research` before and after.

- [x] **9.1** Cover the [paused return sequence](../../../tests/browser/mission.spec.ts), including the undo button. Reuse a live control run without a tutorial to distinguish suspension from exercise effects.

```ts
test('a practice purchase never joins the real queue', async ({page}) => {
  const session = prepared(false)
  session.advance(20_000)
  await restore(page,session)
  await page.keyboard.press('l')
  await page.locator('[data-issue="delivery"]').click()
  const before = await yardState(page)
  await page.keyboard.press('Escape')
  await page.locator('#briefing [data-action="bunker"]').click()
  await page.locator('#order [data-action="confirmLeave"]').click()
  await visit(page)
  expect(await yardState(page)).toEqual(before)
  await expect(page.locator('[data-play="undo"]')).toBeVisible()
})
```

- [x] **9.2** Run `npm run build && npm run test:browser -- tutorialJourney`. Check equality first. If a mismatch appears, isolate the first changed field and reproduce it before editing. Add the remaining cases below even on a clean pass.
- [x] **9.3** Compare fresh deployment cancellation, saved games, live **F2** visits, paused orders, blocked storage and completed runs. Assert no implicit load, restart, title transition or clock jump. Verify separate title, conditional load and confirm/cancel restart paths. Use the archive's pending-radio fixture. No lesson or shortcut may bypass the decision.
- [x] **9.4** In the recorder suite start an isolated loopback Vite dev instance on a free port with `try/finally` shutdown. Before navigation intercept only outbound HMR `feldgrau:playtest` events in the test page and suppress their writes. Prove a real order produces a sample. After pause settles take a baseline. Exercise the projector before returning and assert `expect(samples).toEqual(baseline)`. Keep production free of hooks and player files untouched.
- [x] **9.5** Run `npm run build && npm run test:browser -- tutorialJourney tutorialRecorder bunker.spec.ts archiveJourney`. Expect the same mission data, undo behavior and rewards, no extra recording and no leftover server.
- [x] **9.6** Commit with `git commit -m "Verify projector isolation across live and saved missions"`.

### Task 10 — Check readability and learning on a new sketch

**Files** — Create `tests/browser/tutorialAccess.spec.ts` and `docs/tutorial-review.md`. Refine `src/ui/{tutorial,bunker}.css`, `src/ui/tutorial.ts` and `src/content/tutorialText.ts` where tests identify issues. Update `README.md`, `docs/{architecture,roadmap,voices}.md`, `docs/concepts/README.md` and this plan.

**Interfaces** — Use the task 3 driver and the ten-entry registry. The review record reports tested build, viewport, input method, timing, observations and open human checks. Keep individual identities and raw playtest data private.

- [x] **10.1** Add `test('current decision fits without scrolling')` for 640 × 360, 1280 × 720 and 3840 × 2160. For every exercise assert `await expect(prompt).toBeInViewport({ratio:1})` and the same for each active choice and confirmation. Check the projector label without hover, button names, visible focus, diagram summaries, scrollable index and transcript, one status announcement per outcome and focus restoration.
- [x] **10.2** Run `npm run build && npm run test:browser -- tutorialAccess`. Record any clipped controls, overlap or lost focus by lesson and size.
- [x] **10.3** Resolve layout issues with scoped styles and concise copy. Exercise every success and retry by pointer and keyboard, with muted sound, captions off and reduced motion. Check shape cues, instant cuts, no flicker and no slide at handoff. Compare every command with the actual German UI.
- [x] **10.4** Run `npm run check`. Expect all unit, strict build and browser checks to pass. Document projector discovery, chapter access and controls. Show navigation, clock, sound ownership and mission isolation in the architecture diagrams. Check links, artwork records and public file contents.
- [ ] **10.5** Time a first-time player's unaided 01–04 visit including transitions. Record elapsed time and hesitations against the 120–180 second target. Draw a separate paper sketch with a different road, two sites in range and the wall on the opposite side. Ask where to build and why. Look for an explanation using both reach and sight. Keep this check outside the game.
- [ ] **10.6** Ask a German listener to check word clarity, cuts and projector balance by lesson and timestamp. Record any retakes and rerun tasks 7–8 checks. Keep unobserved timing, comprehension or pronunciation items open.
- [x] **10.7** Review the full branch, record verified results and open items, then commit with `git commit -m "Verify tutorial access and document the new player review"`. Publish the reviewed changes from the project checkout. Keep campaign expansion and station balance separate.
