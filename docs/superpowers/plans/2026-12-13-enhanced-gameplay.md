# Optional Enhanced Gameplay Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offer richer close-ups during station play on powerful hardware while retaining the current laptop experience by default.

**Architecture:** Reuse the archive's model details inside the existing yard renderers. Choose the visible detail level by projected size, keeping one pose, one simulation and the original selection bounds. Store the choice separately on each device.

**Tech Stack:** Strict TypeScript, Babylon.js 9.39.0, WebGL 2, Vite, Vitest, Playwright and the production benchmark runner.

**Spec:** [Enhanced gameplay proposal](../specs/2026-12-13-unit-archive-design.md#optional-enhanced-gameplay) · [Archive prerequisites](2026-12-13-unit-archive.md) · [Performance targets](../../technical-design.md#performance-targets)

## Global Constraints

- **Separate owner decision.** Start only if the owner chooses this extension after reviewing the archive and its laptop measurements. The archive ships independently.
- Keep the existing lockfile and Node `^22.12.0 || ^24.0.0 || >=26.0.0`. Run commands at the repository root.
- English code, file names and documentation. German game text via English keys. Every TypeScript file gets an English `@file` header and each exported function or public method gets JSDoc.
- Keep the camera elevated, fictional markings and the [costume guide](../../costume-guide.md). Keep weather, terrain, all four preset budgets, mission rules, fog timing, saves and discoveries unchanged.
- Enhanced starts off. Archive detail is independent. A genuine 3840 × 2160 drawing buffer on an RTX 3080 is required for the reference comparison. 60 fps is a stretch target.
- Keep [roadmap](../../roadmap.md#station-collection), decisions and [architecture](../../architecture.md#graphics-presets) current. Record measurements only after successful runs. Review staged hunks and `git diff --cached --check` before each commit.

## Review Focus

1. A player changes presets. Their explicit detail preference survives (task 2).
2. A zoom hovers around a threshold. The model stays stable without alternating frames (task 1).
3. Storage is unavailable. The setting works for the open page and defaults safely on reload (task 2).
4. A close subject disappears into fog, falls or changes pose. The replacement respects the original timing and visibility (task 2).
5. A browser reports Ultra but selects integrated graphics or a scaled buffer. Exclude that run from the reference comparison (task 3).

---

## Ownership and order

| Task | Owner and output |
| --- | --- |
| 1 | Presentation math owns the size decision and reuse of archive detail. |
| 2 | The UI owns local preference. The yard owns geometry pools and swaps. Integrate both before exposing the switch. |
| 3 | Benchmark tooling owns paired evidence. Keep hardware work independent of gameplay changes. |

### Task 1 — Prove the detail transition without altering play

**Files** · Create `src/presentation/unitDetail.ts` and `tests/unit/unitDetail.test.ts`. Reuse archive tasks 5–6.

**Interfaces** · Export `type Family = 'person' | 'vehicle' | 'aircraft'` and `useDetail(family: Family, pixels: number, previous: boolean, enabled: boolean): boolean`. Measure longest projected subject extent in drawing-buffer pixels, excluding shadows.

- [ ] Check the threshold band, disabled mode, non-finite sizes and objects leaving the screen.

```ts
test('a small zoom reversal keeps the existing model', () => {
  expect(useDetail('person', 64, false, true)).toBe(true)
  expect(useDetail('person', 56, true, true)).toBe(true)
  expect(useDetail('person', 56, false, true)).toBe(false)
  expect(useDetail('person', 47, true, true)).toBe(false)
  expect(useDetail('person', 256, true, false)).toBe(false)
})
```

- [ ] Run `npx vitest run tests/unit/unitDetail.test.ts`. Expect a missing selector.
- [ ] Start with provisional enter and exit thresholds of 64/48 pixels per person, 144/108 per vehicle and 240/180 per aircraft. Enter at the upper bound, leave below the lower bound. Return false for hidden subjects or invalid inputs. Store prior state by visible subject identity, clearing recycled slots.
- [ ] Re-run the focused command. Expect all families to pass. Revisit these initial values using task 3 captures.
- [ ] Commit `git commit -m "Choose close-up detail from stable projected size bands"`.

### Task 2 — Opt in to richer yard models

**Files** · Create `tests/browser/enhanced.spec.ts`. Modify `src/content/de.ts`, `src/ui/{controls,panel}.ts`, `src/presentation/{scene,infantry,defenses,vehicles,vehicleModels,flyover,aircraft,airRaid,archivePeople,archiveMachines,unitDetail}.ts`, `tests/unit/winterUnits.test.ts` and `tests/browser/stationDriver.ts`.

**Interfaces** · Add `yard.setEnhanced(enabled: boolean): void` and `panel.toggleEnhanced(): boolean` to the returned APIs. Extend `journey(browser, visits, enhanced = false)` in `stationDriver.ts` to set the preference in its clean context before navigation. Use task 1's `useDetail` in existing pools. Reuse geometry alone, with no desk, narration or archive scene in the yard.

- [ ] Open settings from the bunker, expand the display section with `de.settingsGroups.display` and locate `[data-action="enhanced"]`. Define `openDisplay(page: Page): Promise<void>` using the bunker settings path in `tests/browser/bunker.spec.ts`. Test all four presets and blocked storage. After a denied write and reload assert `await expect(toggle).toHaveAttribute('aria-pressed','false')`.

```ts
test('presets keep the device choice', async ({page}) => {
  await openDisplay(page)
  const toggle = page.locator('[data-action="enhanced"]')
  await expect(toggle).toHaveAttribute('aria-pressed','false')
  await toggle.click()
  for (const quality of ['low','medium','high','ultra']) {
    await page.locator('#quality').selectOption(quality)
    await expect(toggle).toHaveAttribute('aria-pressed','true')
  }
})
```

- [ ] Run `npm run build && npm run test:browser -- tests/browser/enhanced.spec.ts`. Expect a missing toggle.
- [ ] Store only `on` or `off` in `feldgrau.settings.enhanced` following the routes pattern. Default unknown and unavailable values to off. Keep the current preference in memory on write failure. Trigger a redraw when paused.
- [ ] Lazily share detail geometry across visible subjects. Render exactly one level per subject. Use existing movement, pose, coat, fog fade, disabled and fallen states, shadows, bounds and timing. Keep standard assets while loading or on failure. Confirm that switching at both zoom limits leaves the richer archive subjects untouched. Release unused detail resources on disable. Preserve normal distant geometry and archive quality.
- [ ] Compare both modes at identical ticks. Assert `expect(enhanced.saves).toEqual(ordinary.saves)` and `expect(enhanced.discovery).toEqual(ordinary.discovery)` with the archive journey driver. At fog entry, pose change, fall and disappearance compare the visible subject IDs with `expect(detailedIds).toEqual(standardIds)`. Check selection and camera return. Run `npm run check` and expect all checks green.
- [ ] Commit `git commit -m "Offer optional close-up detail in the station graphics settings"`.

### Task 3 — Compare the two modes on verified hardware

**Files** · Modify `tools/benchmark/{run,wave}.mjs`, `tests/unit/benchmark.test.mjs`, `docs/performance/unit-archive.md` and `docs/technical-design.md`. Create `tools/benchmark/detail.mjs`.

**Interfaces** · Add `referenceDevice(renderer: string, width: number, height: number): boolean` in `detail.mjs`. Extend archive task 10's `current-wave` route with `BENCHMARK_ENHANCED=off|on`, verify the live setting and save separate reports.

- [ ] Test misidentified adapters and scaled buffers before running on hardware.

```js
test('only full-size reference draws qualify', () => {
  expect(referenceDevice('AMD Radeon',3840,2160)).toBe(false)
  expect(referenceDevice('NVIDIA GeForce RTX 3080',2560,1440)).toBe(false)
  expect(referenceDevice('NVIDIA GeForce RTX 3080',3840,2160)).toBe(true)
})
```

- [ ] Run `npx vitest run tests/unit/benchmark.test.mjs`. Expect a missing hardware check.
- [ ] Verify the actual WebGL adapter and drawing buffer on every pass. Reject software rendering and wrong hardware. Preserve the runner's optional process-only adapter selection. Record whether each family actually reached the detailed model in close views.
- [ ] Run `npm run check` and repeat the laptop's 720p Low baseline with Enhanced off. Expect the archive's 30 fps target and unchanged replay. On the linked Windows reference machine use the identical production build and record its hash. Run the new comparison in a visible, unlocked desktop session.

```powershell
$env:BENCHMARK_VISIBLE = '1'
$env:BENCHMARK_RENDERER = 'RTX 3080'
foreach ($mode in 'off','on') {
    $env:BENCHMARK_ENHANCED = $mode
    node tools/benchmark/run.mjs ultra current-wave
    if ($LASTEXITCODE -ne 0) { throw "Invalid reference run" }
}
```

- [ ] Compare the same cold and warm 1× and 3× runs, including empty-page cadence, frame intervals, p95, worst frame, stalls over 50 ms, memory and load times. Capture both zoom limits. A cadence below 60 fps leaves the stretch target unresolved. If the true buffer or adapter cannot be verified, leave this task open. Keep the switch off by default.
- [ ] Commit `git commit -m "Document verified 4K comparisons for optional unit detail"`.
