# Reviewing local playtests

Start [the development server](../README.md#run-the-demo-locally) with `npm run dev` and play at [127.0.0.1:5173](http://127.0.0.1:5173/). Reload a tab opened before recording was added. The first live attempt creates `playtest-sessions/<id>.json` in this checkout. Playing on GitHub Pages or running `npm run preview` creates no files. There is no in-game analysis or export step.

An agent in this checkout can read the files when asked. For example, ask it to compare the last five fresh Soldier games and identify when station damage started. See the [scripted comparison](balance.md#how-soon-can-the-player-stop-giving-orders) before suggesting a change to difficulty.

## Reading the files

Use the latest five attempts as a starting point. From the repository root, with `jq` installed, run the following command after playing.

```sh
jq -s 'sort_by(.startedAt) | reverse | .[:5][] |
  {id, startedAt, ruleVersion, seed, difficulty, training, fromTick, outcome,
   newOrders: (.commands | length) - .inheritedCommands,
   throughWave: .state.cleared, points: .state.station, rm: .state.rm}' playtest-sessions/*.json
```

In [format 1](../src/development/playtest.ts), divide a tick by `ticksPerSecond` to get seconds on the mission clock. `startedAt` is the UTC time when the attempt began recording. The file ID identifies one attempt only.

- Match `ruleVersion`, `difficulty`, `seed`, `training` and `instructor` before comparing strategies. Use `fromTick == 0` for fresh starts. Resume or retry starts a new file once play continues. The first `inheritedCommands` orders and moments before `fromTick` belong to earlier play. Check the boundary tick for inherited events.
- `commands` contains accepted setup purchases, timed orders and story choices. Skip the inherited prefix when counting decisions. Paused orders enter the history on execution. Undoing or attempting an invalid order leaves no entry.
- From version 12 a confirmed support command contains a predicted ground point. For [strike comparisons](balance.md#support-timing), replay that point without applying a second lead. Compare the support event’s direct defeats and suppressions separately from later post fire.
- `waves` contains cumulative snapshots at each wave cleared during this attempt. Compare successive totals for spending and station damage. Check `moments` for individual breaches, damage, repairs and losses. `state` includes the latest post upgrades, crew results and balances, even when the station fell before a wave cleared.
- Only `departed` and `stationLost` are completed results. Report `retried` and `restarted` separately. A `partial` file may still be active. A closed tab or disconnected server leaves the last successful update. The recorder samples on committed orders, pauses, wave clears, transitions and every 15 seconds of mission time during normal play.

## Privacy and retention

The [development writer](../tools/playtest/files.ts) uses the loopback Vite connection. There is no outside service or player identifier. Files stay on this machine until removed. They are ignored by Git and excluded from Vite file serving. Keep raw records private. Share only aggregate findings in project documents. Removing a recording has no effect on a [browser checkpoint](architecture.md#checkpoint-replay).

If a file is missing, verify that play actually started on the local development server. Check the development console and terminal for connection or write errors. A failed write leaves the game playable. Prior games cannot be recovered from the recorder.
