# The Last Train · rail yard combat

[Play the yard](https://vip32.github.io/feldgrau/) · [Local setup](../README.md#run-the-demo-locally) · [Chapter and story](the-last-train.md) · [How combat works](architecture.md#rail-yard-combat)

**Earlier infantry build.** The [mixed-wave playtest](mixed-playtest.md) supersedes this balance, benchmark route and checkpoint format. The following notes describe version 3.

**12 December 2026 · Soldier difficulty.** Keep the station above zero for 10:30. This update adds active defense to the existing winter yard. All numbers, unit roles, attacks and outcomes are fictional game rules. The two trains and the story decisions keep their original timetable.

[![Wave ten at dusk. The warehouse crew is firing and ground post C is briefly interrupted.](prototype/combat-wave.jpg)](prototype/combat-wave.jpg)

## Try a fight in under a minute

1. Enable sound with **Shift+M**. Click **B+** in the snow or press **Z** and select B. Confirm the price. A crew appears behind a ring of sandbags.
2. Press **N** and confirm. Four squads enter along separate roads. The crew fires automatically. Click a nearby squad or press **I** for an extra burst from an available crew. It costs no points and recharges in five mission seconds.
3. Press **K** while squads are active. The clock stops. Click a squad or cycle with the arrow keys. The ring marks the affected area. **Esc** restores the camera for free. **Enter** confirms the location for one command point. The impact comes two mission seconds later. The ring stays in place while squads move. A second call becomes available after 24 seconds if a point is available.
4. Watch the red bar over a crew. The original exclamation mark has become a [recovery countdown](mixed-playtest.md#watch-a-wave). At full pressure the crew takes cover for two seconds. Four pressure marks interrupt a roof crew. A fortified ground crew can absorb seven. In the [current yard](mixed-playtest.md#follow-the-approaches), defeated squads stagger, fall and fade over about seven mission seconds. A squad reaching the gate passes through and costs ten points.
5. Press **V** for tactical pause. You can queue construction, upgrades, bursts or a support order and undo before resuming. **J** changes speed. Use **R** for the wider combat view or **B** for the timetable. **F** freezes the weather and aircraft. The warning marker, impact and game clock still work. **U** controls subtitles.

[![A paused support preview shows the six approaches and the selected squad](prototype/combat-support.jpg)](prototype/combat-support.jpg)

## What changes during the ten waves

- **Infantry** have a plain bar and take 15 seconds to reach the station. **Scouts** have a gold arrow, two fewer health points and an 11-second crossing. **Heavy squads** have a shield, four extra health points and an 18-second crossing. Their return fire adds two pressure marks. The [station update](balance.md#spacing-within-waves) raises the figure count from three to five per shared health bar.
- **Buildings** cost 150 RM to occupy. **Outposts A–D** cost 250 RM and work independently of the buildings. Every crew fires as soon as it can reach a squad. It favours the earliest expected arrival. The permanent upgrade choice is faster single-target fire for 200 RM or slower area damage with longer reach for 250 RM.
- **Command points** recover once a minute up to three. Priority speeds up all crews for twelve seconds. Priority, air support and holding the train each cost one point. If none are available at 03:35, the on-time reply is still free.

| Wave | Starts | Squads | Entry pattern | Base health |
| ---: | ---: | ---: | --- | ---: |
| 1 | 00:30 | 8 | 2 packs of 4, every 9 s | 4 |
| 2 | 01:30 | 12 | 4 packs of 3, every 8 s | 4 |
| 3 | 02:30 | 16 | 4 packs of 4, every 10 s | 5 |
| 4 | 03:30 | 21 | 7 packs of 3, every 6 s | 5 |
| 5 | 04:30 | 24 | 8 packs of 3, every 5 s | 6 |
| 6 | 05:30 | 28 | 7 packs of 4, every 6 s | 6 |
| 7 | 06:30 | 32 | 8 packs of 4, every 5 s | 7 |
| 8 | 07:30 | 36 | 9 packs of 4, every 5 s | 7 |
| 9 | 08:30 | 40 | 8 packs of 5, every 5 s | 8 |
| 10 | 09:30 | 45 | 9 packs of 5, every 5 s | 8 |

The [schedule](../src/content/mission.ts) sends 262 squads, or 786 figures, across the full mission. Packs overlap. In a reference run with two upgraded buildings and outpost C, up to 16 squads were active together. The limit depends on which squads get through and when.

[![Two Stukas leave the frame as the support impact lights the snow](prototype/combat-impact.jpg)](prototype/combat-impact.jpg)

## Balance and recovery

For the default seed, occupy the warehouse and freight shed, choose rapid fire on both and reserve the delivery. Keep the train on time. Without additional orders the station falls at 08:10 in wave eight. Repeat and build outpost C with the area upgrade at 05:30. With no further purchases or active abilities the train leaves with 30 points. The [rules tests](../tests/unit/run.test.ts) also cover a single starting building, the free radio reply, two ground posts and priority.

The [browser tests](../tests/browser/mission.spec.ts) cover both radio replies, all four letters, the passenger default, defeat, retry and the two manual controls. A separate 720p playthrough with sound enabled reached departure after two air orders and reloaded wave nine in tactical pause. These checks use stepped time. Human feedback is still needed on the pressure of the final waves, the visibility of the ground crews and the mix of gunfire with German announcements.

The save version is now 3. Old checkpoints cannot reproduce the new waves. The game warns and starts a fresh setup. A new checkpoint replaces the old slot on that browser and origin. Current saves reconstruct the commands, including pending support, without charging twice. See [checkpoint replay](architecture.md#checkpoint-replay).

## Laptop check

Use the [full-wave procedure](pilot-review.md#repeat-the-measurement) on the current production build. Route `wave-v2` restores tick 8,670, starts wave eight at tick 9,000 and verifies completion at 9,994. It exercises the roof crews, an upgraded ground post, three roles, impacts, falls, dusk and snow. Manual attacks and sound are excluded from this route. The [earlier pilot measurements](pilot-review.md#hardware-results) cover a different workload.

On 12 December 2026 the laptop ran [the production revision](https://github.com/vip32/feldgrau/commit/cffc49de6b4ac6e62630f09d16dec3576e80faf7) on mains power at 1280 × 720 Low. Hardware WebGL 2 used Intel Iris Xe via ANGLE and Mesa 26.3.1 on the Core i7-1165G7, 31.1 GiB usable RAM, Linux 7.3.6-17-omarchy and headless Chromium 159.0.8154.58. The [raw report](performance/combat/iris-xe-low.json) records the renderer, build hash, cache checks and draw intervals.

| Speed | Cache | Load | Peak squads | Mean fps | P95 frame | Worst frame | Over 50 ms |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1× | Cold | 644 ms | 9 | 60.00 | 16.7 ms | 16.8 ms | 0 |
| 1× | Warm | 371 ms | 9 | 60.00 | 16.7 ms | 16.8 ms | 0 |
| 3× | Cold | 419 ms | 9 | 60.00 | 16.7 ms | 16.8 ms | 0 |
| 3× | Warm | 334 ms | 9 | 60.00 | 16.8 ms | 16.8 ms | 0 |

All four runs met the 30 fps target at 60.00 fps. None of the 7,956 draw intervals exceeded 50 ms. The longest was 16.8 ms. Each run completed all eight views. We recomputed the summaries from the raw intervals and verified the packaged files against the recorded hash. These numbers measure browser draws for wave eight. They do not measure uncapped throughput, battery operation, the final wave or the audio mix.
