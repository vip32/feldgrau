# Local station playtests

On 18 December 2026 the owner chose automatic JSON files during local development. The aim is to compare real decisions with scripted runs, particularly the point at which a Soldier opening can coast to departure. Keep the 100 RM rapid role and every simulation rule unchanged.

## Approaches

A special public link with browser storage and an export step would support remote sessions. Supporting both local and hosted recording would add a second storage path and require a transfer from the browser. The owner selected local development only. Use the existing Vite development connection so an agent working in this checkout can read the files directly.

## Recording contract

- Run `npm run dev` and play as usual. Write one JSON file per played attempt in the Git-ignored `playtest-sessions/` folder. Update it during play so that a stopped server or closed tab leaves a useful partial record. Keep wins, defeats, retries and restarts distinct. Ignore the title, previews and simulated checkpoint reconstruction.
- Include the recording format, rule version, seed, difficulty, training, starting point, accepted orders in mission ticks, wave boundaries, balances, crew performance, station damage and outcome. Distinguish an inherited command history from new actions when continuing a save.
- Record only game data. Exclude identity, raw inputs, browser information, chat, screenshots and audio. No external service, uploads, player reports, new settings or in-game analysis. Keep the public build, production preview and saved game independent.
- A disconnected recorder or unwritable directory must not interfere with play. Test stable checkpoints and results with and without recording. Document the local agent workflow and incomplete attempts.
