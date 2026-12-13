# Repository skills

This repository includes all 15 skills from [obra/superpowers](https://github.com/obra/superpowers), installed on 13 December 2026 from commit [`522986dabe61efd8bee711a6ffe30df679cf6195`](https://github.com/obra/superpowers/commit/522986dabe61efd8bee711a6ffe30df679cf6195). They are available to agents that discover repository skills under `.agents/skills/`.

Start with [using-superpowers](skills/using-superpowers/SKILL.md). Each skill directory includes its upstream prompts, references and helper scripts. Agents should load skills by their frontmatter names. Runtimes that namespace plugin skills may present the existing plugin installation separately. The repository's [working instructions](../AGENTS.md), language policy and approved development scope take precedence over skill guidance.

The skills are distributed under the [upstream MIT license](SUPERPOWERS-LICENSE), copyright Jesse Vincent. This installation copies the skills and their supporting files; it does not install harness-specific plugins or hooks. Helpers run only when invoked. Generated session state under `.superpowers/` is ignored by Git.

## Local adaptations

The TypeScript waiting example has an English `@file` header and timeout failure documentation to satisfy repository documentation rules. It illustrates an external test harness and is outside the game's TypeScript build.

## Updating

Choose and review an upstream commit, replace the skill directories with the corresponding contents of upstream `skills/`, retain the MIT license and reapply the documented local adaptations. Update this revision record and the [progress log](../docs/roadmap.md#progress-log) in the same change. Check skill frontmatter, relative links and helper syntax before handing off.

Newly installed skills are available on the next agent turn after discovery refreshes. Agents without automatic discovery can read the skill files directly from this repository.
