# Local playtest recording implementation plan

> **For agentic workers** — Follow the repository's Superpowers execution and verification guidance. Track progress with the checkboxes below.

**Goal** — Automatically leave readable records for the agent after playing the development build.

**Architecture** — Observe the live session at committed actions, wave boundaries and ending transitions. Send snapshots through Vite's development socket. Replace one private JSON file per attempt from the local server.

**Tech stack** — TypeScript, Vite, Node, Vitest and Playwright. No new dependencies.

**Spec** — [Local station playtests](../specs/2026-12-18-local-playtests-design.md).

## Global constraints

Local development only. Keep game rules, storage, German controls and the public build independent. Use English keys and descriptions. Keep the files out of Git and out of the web server's file responses.

## Review focus

- Starting at the title or reading a saved game creates no attempt.
- Tentative, rejected and undone orders stay out of committed history.
- A long frame can cross wave boundaries. A final order can follow the last checkpoint.
- Repeating a checkpoint or restarting preserves each earlier outcome.
- Invalid input or a failed write cannot break a game or choose a destination path.

## Tasks

### Task 1 — Capture live decisions

- [x] Write failing cases in `tests/unit/playtest.test.ts` for the first four review points. Run `npx vitest run tests/unit/playtest.test.ts`. Connect a development-only observer in `src/simulation/session.ts` to `src/development/playtest.ts`. Emit a versioned attempt snapshot with a partial or final outcome. Compare complete checkpoints, positions and scores with an unobserved session. Rerun and commit.

### Task 2 — Save private files

- [x] Test bounded, isolated, repeatable writes in `tests/unit/playtestFiles.test.ts`, including bad paths and failed storage. Use a Vite serve plugin in `tools/playtest/files.ts`, register it in `vite.config.ts`, ignore `playtest-sessions/` and connect only the live development session in `src/main.ts`. Run the focused tests, check the production build and commit.

### Task 3 — Verify and document

- [ ] Exercise the real development socket with Chromium. Check a defeat, retry, departure and partial play. Confirm the production output contains no recorder, update the architecture, balance notes and roadmap, and document the folder for future agents. Run `npm test`, `npm run build` and `npm run test:browser`, check links and staged files, then commit and push.
