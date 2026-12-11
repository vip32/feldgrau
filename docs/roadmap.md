# Development roadmap

[Overview](../README.md) · [Decisions](decisions.md) · [Technical design](technical-design.md)

**Current status · Phase 0, design review.** Preproduction consists of concept art and Markdown. There is no playable build or benchmark data yet. Review the visual direction, pilot mission scope and proposed technology together. Starting implementation is a separate decision.

| Phase | Deliverable | Review before advancing |
| --- | --- | --- |
| 0 · Preproduction | [Concept art](concepts/README.md), [game rules](game-design.md), [campaign](campaign.md), [costumes](costume-guide.md) and technical design | Has the owner approved the design for visual prototyping? |
| 1 · Visual prototype | A real 3D freight yard with an elevated camera, a Stuka flyover, snow, lighting and four graphics presets | Compare all four orientations with image 03. Check aircraft visibility and building selection at 720p on a laptop. Record measurements before adding complexity. |
| 2 · Playable prototype | Build preview, costs, building use, waves, pause, one delivery window, victory and defeat | Reproduce a complete run and an intentional loss. Saving must preserve the outcome. |
| 3 · First complete mission | [The Last Train](the-last-train.md) with German audio, subtitles, HUD, a letter and both carriage choices | Meet the mission criteria, including 3× speed, silent play and laptop measurements. |
| 4 · Campaign | Bunker, map, dossiers, progression, two timelines and multiple saves | A decision changes a later chapter. The historical timeline and standalone mission remain independent. |
| 5 · More content | Reusable buildings, characters and chapters | Each mission has distinct goals, sources, a costume review and a verified resource budget. |
| 6 · Release | Static build, Docker, offline play and backups | Test a clean install, update, save migration, offline session and recovery on real target devices. |

## Questions to resolve first

- Which two devices represent Low and Medium? Enter performance results only after an actual run.
- Are the silhouettes legible from the planned distance? Compare winter coats in particular at 720p from all four angles.
- How much space do the longest German commands and two lines of subtitles need at the same time? Test the first rough HUD with a long announcement.
- Does the carriage choice lead to two understandable outcomes? Test whether players connect both outcomes to the later letter.
- Does the [wave 4 radio choice](the-last-train.md#thirty-seconds) make sense with sound off? Check that players distinguish the incoming delivery from the final departure.
- What rights apply to fonts, images, models and sound? Decide on licenses for source code and creative assets separately before release.

## After approval

Pair each observable change with a specific test. Record revision, device, expected result, observed result and remaining questions. Update the relevant document if results differ from the plan. Future contributors should be able to tell what works and what remains a proposal.
