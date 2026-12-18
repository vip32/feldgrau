# General tutorial in the command bunker

**18 December 2026 · Design approved · [Implementation plan for review](../plans/2026-12-18-bunker-tutorial.md)**

[Roadmap](../../roadmap.md#current-position) · [Current bunker](../../architecture.md#command-room-and-route-settings) · [Technical design](../../technical-design.md) · [Voice production](../../voices.md#unit-introductions)

## What the player should learn

A first-time player should be able to read an objective, place a crew with a clear shot, improve it and handle an attack in two to three minutes. A returning player should be able to look up one unfamiliar mechanic in a paused game. The test of learning is a decision the player can make on a different map.

The owner approved one general course for FELDGRAU with four quick-start lessons and six optional lessons. Each uses a short German instructional film, optional German subtitles and an interactive exercise. The monochrome projector introduces the problem and the illuminated tactical table lets the player solve it. The timing targets still need a first-time player test.

Use invented training sketches with unnamed roads, neutral objectives and numbered positions. Leave map layouts, deadlines, victory conditions, prices specific to a scenario, recommended builds, plot events and local logistics in the mission briefing. Explain conditional features as such. The tutorial is optional and available from the outset. Keep the existing in-mission hints, controls guide, unit archive and earned replay bonus independent.

## Approaches

- An illustrated field manual is easy to consult but asks the player to infer what moves and when. A film alone demonstrates movement but gives no feedback on the player's decisions. A standalone drill lets the player act immediately but assumes they understand the symbols.
- The selected combination uses a film to pose a problem and lets the player solve it on the same diagram. A chapter index keeps the reference value of a manual. Optional chapters keep the first visit short.
- The paper field map reads well as a printed reference. Monochrome film gives the introduction its period character. The dark green table makes friendly positions, threats and blocked fire easier to distinguish. Keep the last two in sequence with identical geometry. The three-way style selector belongs only to the disposable study.
- Use one animated vector drawing per lesson. Pre-rendered movies would duplicate the drawing for the interactive exercise and require larger downloads. A live 3D practice mission would couple the lesson to its scenery, rules and camera. Shared drawing elements keep the handoff exact and the cost low on laptops.

## A visit to the projector

1. **Find it.** Keep [projector 8](../../../src/ui/bunker.ts) and all nine shortcuts. Give its visible label and accessible name both tutorial and replay wording. Make the tutorial apparent without hovering. The projector opens a sheet with a prominent quick start and a chapter index. Keep the existing title, conditional checkpoint load and confirmed restart actions in a separate replay area. Never put focus on restart by default.
2. **Choose a path.** Quick start opens 01 and offers the next lesson through 04. Show progress within these four. The index lists 01–04 and 05–10 in two groups. Every entry opens directly, including on the first visit. A single lesson returns to its entry in the index, with replay available. No prerequisites or stored grades.
3. **Watch.** Start on explicit selection. Show a short numbered leader, projector sound, then two or three narrated moves on a fixed overhead diagram. Introduce one problem. Keep the solution for the player. Pause, resume, replay the film or skip straight to practice. Show the icons, names and applicable shortcuts from the real controls.
4. **Try.** Stop the reel and fade into the lit table without moving the pieces. Leave one short instruction visible. Make the relevant controls usable immediately and wait indefinitely. A mistake shows its physical consequence, gives a short explanation and allows another attempt. Success leaves the result visible with a one-sentence principle, repeat and continue actions. Offer a way to skip a lesson throughout quick start. No pass mark or countdown.
5. **Leave.** After 04 offer the existing mission entry action, more lessons or return to the room. Starting or returning to a mission is always explicit. Use the same entry path and readiness checks as the bunker's forward button. Never infer a new game, load a checkpoint or resume a tactical pause from lesson completion. At a finished run, return to the projector for its existing replay choices.

**Example, lesson 02.** Two positions can reach the same lead squad. A wall crosses one sightline. The film shows the road, the squad and both range arcs. On the table the player opens Build (**Z**), selects either site, reviews the coverage and confirms the purchase. Both sites are legal. Both spend the same practice money and keep the post in place. At one site the illustrated line stops at the wall with a cross. Explain that the crew cannot fire at this target. At the other site a shot reaches the squad. Retry restores the example and its funds. It grants no ability to undo real construction.

## Lesson content

Each chapter starts with its own illustrated example, including any crews or resources it needs. Keep a consistent legend. Lessons 02–04 can reuse the same drawing so it feels continuous even when entered separately.

Lessons 01 and 06 are marked recognition questions. Selecting a symbol answers a question. The other lessons rehearse commands using simplified copies of the relevant [order controls](../../../src/ui/orders.ts) and [input sequences](../../../src/ui/controls.ts). Match the action names, keyboard shortcuts, selection order and purchase or confirmation step. Omit unrelated controls. Keep the exercise visibly marked as practice. Never call a live order handler.

| # | Show | Ask the player to do | Visible consequence |
| --- | --- | --- | --- |
| 01 | A defended marker, two roads and an incoming arrow. Point out the plan and the objective readout. | Select the objective, then the threatened approach. | Trace the route to the marker. A breach example shows why to intercept early. |
| 02 | Two legal sites, equal reach and one obstruction. Distinguish occupying a building from establishing an outpost. | Place the crew where it has a clear shot. | The sightline stops at the wall or the crew fires at the target. |
| 03 | A staffed ground post, a close infantry group and limited practice funds. | Open upgrades (**X**), buy rapid fire, then reopen upgrades to add armor-piercing ammunition. | Show faster fire and the automatic switch between ordinary rounds for infantry and armor-piercing rounds for tanks. |
| 04 | A short column, a prepared crew and one fast straggler. | Start the wave, pause to inspect, resume and direct a burst at the leading threat. | Show automatic fire, the directed burst, cooldown and a defended objective. Hold the decision moment for input. |
| 05 | Money, command points and a delayed supply delivery where available. | Reserve a delivery while keeping a point for an ability. | Show money committed now, cargo arriving later and the separate point balance. No train schedule. |
| 06 | Infantry, a transport unloading, a command vehicle linked to an escort and a tank. | Identify which unit is capturing the objective. | Show the capture ring, automatic armored target selection by an equipped crew and the effect of stopping the tank. |
| 07 | Return fire, pressure, temporary interruption and persistent damage where enabled. | Identify the damaged crew and pay for a repair. | One timer clears by itself. Repair restores the damaged crew. Mention possible permanent losses at higher difficulty. |
| 08 | An air warning and exposed crews. | Equip an eligible position for air defense before the raid. | Show an intercepted attack and the remaining exposure. Demonstrate how blackout shortens an interruption. |
| 09 | A friendly Stuka pass, moving groups and a delay between confirmation and impact. | Choose a projected cluster and confirm the strike. | Show the fixed impact point, falling bombs and the effect on survivors. An empty impact explains why to lead a target. |
| 10 | A gap in coverage and a separate surge on a defended road. | Move a reserve to the gap, then order priority fire during the surge. | Show travel time before the reserve fires and the temporary increase in firing rate at staffed posts. |

Use **V** and a click on the lead squad or **I** in 04. Use requests (**L**) in 05 and 10, upgrades (**X**) in 07 and 08, and support (**K**) with aim and confirmation in 09. Use the [current controls](../../mixed-playtest.md#play-a-first-game) as a reference. Avoid promising that every ability, warning or upgrade is available on every map or older save.

Target 12–18 seconds of film and 15–25 seconds of practice per quick-start chapter. Aim for roughly 140 seconds total on a first successful pass, including transitions. Time real first-time players before claiming that target. The optional lessons can take longer.

## Implementation boundaries

```mermaid
flowchart LR
    Room["Bunker · 8"] --> Sheet["Projector"]
    Sheet -->|Quick start or chapter| Film["Film"]
    Film -->|End or skip| Try["Light table"]
    Try -->|Try again| Try
    Try -->|Replay or next| Film
    Film -->|Back| Sheet
    Try -->|Back| Sheet
    Sheet -->|Close| Room
    Try -->|Explicit entry after 04| Entry["Existing mission entry"]
    Sheet -->|Existing replay actions| Replay["Title, load or confirm restart"]
```

- **Ownership.** The bunker owns navigation. A separate tutorial controller owns only the path, chapter, film time, step and temporary exercise choices. Use small scripted examples with deterministic outcomes. Keep stable English lesson IDs, German content and accessible descriptions in game resources. Author original schematic artwork and reuse existing control icons. No additional engine, game session or dependency is needed.
- **Isolation.** Keep the bunker active and its simulation suspension in force. Do not send practice commands to the game, consume money, advance clocks, change queued orders, reveal archive entries, unlock training, write saves or record playtest attempts. Discard practice state on exit. Preserve the difference between a quick bunker visit and an explicitly paused mission. Allow only the normal user-controlled sound and subtitle settings to carry over. Respect any mandatory decision already blocking bunker access.
- **Playback.** Use one local timeline for motion, voice and captions. Load only the requested lesson's audio using the [existing German production process](../../voices.md#source-and-production). Keep projector noise below speech and stop it at practice. Honor master mute and captions. Essential instructions and feedback always remain readable. Offer a transcript and a silent fallback if playback fails. Pause on tab hide and require explicit resume. Cancel stale media, timers and listeners on replay, skip or exit.
- **Input.** Use native buttons with visible focus and meaningful names. Provide keyboard equivalents for every diagram action. While a lesson is open, route keys locally, including sound and captions. Escape returns to the index and restores focus. A second Escape closes the sheet and focuses the projector. A held key must never trigger the next screen. Keep close and back available during playback.
- **Readability.** Use shape, labels and contrast alongside color. Provide a brief text equivalent for each diagram and announce feedback once. Reduced motion uses still steps and direct cuts. No flicker, forced camera movement or timed input. At small sizes keep the current decision and controls visible together. Allow the index and transcript to scroll.

The implementer can choose module boundaries, diagram coordinates, cue timing within the budget and final German phrasing. Keep each exported TypeScript function documented and each file headed as required by the [repository guide](../../../AGENTS.md). Update architecture, voice credits, artwork records and player guidance with the implementation.

## Acceptance checks

- Exercise every lesson independently, both paths through 02, every retry, skip, replay and the four-lesson sequence. Verify that every advertised shortcut and rule matches the corresponding game action. Check the vocabulary against the actual German controls.
- Test keyboard-only and pointer use, reduced motion, muted playback, captions off, failed audio, rapid chapter changes, tab switching and a blocked storage origin. Check 640 × 360, 1280 × 720 and a large desktop. Test speech timing automatically and review pronunciation with a German listener.
- Compare fresh setup, a saved game, a quick visit and a paused run with queued orders before and after the tutorial. Verify unchanged mission state, recordings, checkpoint, archive and replay reward. Test title, load and confirmed restart separately. Run the existing unit, build and browser checks.
- In a manual review, time a new player's first quick start. Then show a separate static sketch with a different road and the obstruction on the opposite side. Ask where they would build and why. Look for an explanation using both distance and sight, independent of which button worked before. This is a facilitator's check outside the game. Keep campaign expansion and the station balance review separate.
