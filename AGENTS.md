# Working on FELDGRAU

## Repository skills

- Superpowers skills are installed in [.agents/skills](.agents/skills). For development tasks, start with [using-superpowers](.agents/skills/using-superpowers/SKILL.md) and load the relevant skills from there.
- Follow the repository's language policy, approved scope and current development plan when applying a skill. See the [installation record](.agents/README.md) for the upstream revision, license and local adaptations.

## Language policy

- **Write all code and documentation in English.** This includes identifiers, comments, filenames, asset names, localization keys, schemas, configuration, logs, tests, developer tools, Markdown, prompts, production artwork labels and commit messages.
- **German is reserved for the game itself.** Use German for menus, player-facing errors, story text, dialogue, radio, optional subtitles and writing on in-world props. Mockups of these screens and props should show the same German a player would see.
- Keep German strings in game content or localization resources. Reference them from code and tests by English keys. Use English translations or descriptions for examples in documentation. Keep the title FELDGRAU, proper names and source URLs intact.

## TypeScript documentation

- Start every TypeScript file, including tests and configuration, with an English `/** @file ... */` header that explains its purpose.
- Put a JSDoc comment directly above each exported function, including arrow functions, and each public method of an exported class. Explain what callers can expect. Document units, side effects, return values and failure cases where they matter.

## Start here

1. Read the [overview](README.md), [decision log](docs/decisions.md) and [current position](docs/roadmap.md#current-position) in the development plan. Identify the next open task and its completion criteria.
2. For the first mission, read [The Last Train](docs/the-last-train.md) and compare the [scene](docs/concepts/03-stalingrad.png) with the [HUD](docs/concepts/06-gameplay.png). The images establish the intended look. The [game design](docs/game-design.md) defines the rules.
3. Check the working tree for existing changes. The owner approved the [Phase 1 visual prototype and tools](docs/decisions.md#phase-1-prototype-review) on 11 December 2026. Follow the [phase checklist](docs/roadmap.md#phase-1) and document install, launch, build and test commands in task 1.1. Mission rules and balance remain proposals.

## Design constraints

- Keep the single-player camera elevated, including photo mode and transitions. Exclude first-person and ground-level views. Build ruins into the scenery. Dynamic environmental destruction is outside the first prototype.
- Read the [costume guide](docs/costume-guide.md) before working on characters. Check the year, place, role and weather for every side. Use original fictional substitutes for Nazi symbols. Generated faces, documents and maps are illustrations.
- Keep documented history, fictional scenes and alternate outcomes distinct in the [campaign](docs/campaign.md). Identify gameplay attributes as game values. Never invent quotes for real people.
- Separate simulation from presentation. Mission rules, selection and subtitles must remain usable on laptops. Treat [performance figures](docs/technical-design.md) as targets until measured.
- For unit or roster changes, read [Maintaining the unit archive](docs/unit-archive.md). Keep one overview card per unit type and compare deployment examples inside it.
- When asked to review played games, follow [Reviewing local playtests](docs/playtesting.md). Keep the raw files in the ignored `playtest-sessions/` folder. Separate completed attempts, retries and partial runs before comparing results.

## Maintain the record

- Keep the [development plan and progress log](docs/roadmap.md#how-to-update-this-plan) current in the same change as the work. Check off verified tasks, record dated evidence and update the next action. Leave partial work open.
- Update the [architecture guide and Mermaid diagrams](docs/architecture.md) when a change affects runtime behaviour, ownership of state, rendering, tests or deployment. Label proposals separately and link to the [technical design](docs/technical-design.md) for future work.
- Update affected documents alongside each change. When direction changes, add the date, reason, consequences and any superseded decision to the [decision log](docs/decisions.md). Identify unconfirmed proposals.
- Record new artwork in the [gallery](docs/concepts/README.md) with its purpose, origin, references and limitations. Include only original or cleared assets. Link to sources and check reuse rights separately. Keep private paths, secrets and unreviewed third-party content out of this public repository.
- Check relative links and case-sensitive image paths after Markdown changes. Open the images. Check English production captions, German player-facing text, unintended markings, costumes and camera height. Inspect the staged files and check whitespace before committing.
- Once executable code exists, document reproducible launch and test commands. Report actual tests, remaining uncertainties and the next review point in each handoff.
