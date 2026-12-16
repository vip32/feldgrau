# Station difficulty implementation plan

> **For agentic workers:** Follow the repository's Superpowers execution and verification guidance. Track progress with the checkboxes below.

**Goal** — Make the choice of difficulty obvious and reward timely decisions after the two roofs and B+C have been established.

**Architecture** — The session owns deterministic purchases, damage and checkpoint rules. The UI confirms deployment before entry. The existing sound mixer consumes the resulting events.

**Tech stack** — TypeScript, Babylon.js, Web Audio, Vitest and Playwright.

**Spec** — [Station deployment and armor](../specs/2026-12-16-station-difficulty-design.md).

## Global constraints

German game text, English production files, no new dependencies. Preserve old saves and the station scope. Keep the presentation separate from simulated effects.

## Review focus

- Return from the bunker or continue without new setup.
- A denied write preserves the accepted choice for the current session. Cancel leaves the last confirmed choice unchanged.
- No second charge for queued AP, invalid positions or repeat clicks.
- Ordinary attacks and AP must differ on armored targets only.
- Legacy checkpoints retain their old version and replay outcomes.

## Tasks

- [x] **Deployment.** Exercise fresh entry, restart, campaign and continue in the browser suite. Connect the new step to `Session.configure` in `src/ui/controls.ts` with the three budgets from `startingFunds`. Check compact layout and keyboard access.
- [x] **Armor.** Add failing tests for the per-post `ap` order, automatic attacks, mixed groups, manual orders, pause and replay. Implement in `src/simulation/{run,combat,rules,session}.ts` with `mission.costs.ap` and version 10. Run `npm test`.
- [x] **Presentation.** Test the purchase on the upgrade sheet in `src/ui/orders.ts` and the optional `BattleEvent.ap` accent in `src/presentation/battleSound.ts`. Check blocked states and ordinary sounds.
- [x] **Balance.** Compare passive, occasional and active play against identical schedules, starting with seed 1942. Use the results to tune only the new rules. Pin outcomes and compare the tower route with ground posts.
- [x] **Release.** Run `npm run build` and `npm run test:browser`, document observations and limitations in the station guides and roadmap, check links and staged changes, then commit and push.
