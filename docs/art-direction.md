# Art direction, sound and controls

[Gallery](concepts/README.md) · [Costumes](costume-guide.md) · [Technical constraints](technical-design.md)

## Guiding the eye with light

On the [title screen](concepts/01-title.png), a locomotive headlamp cuts through snow. In the [command bunker](concepts/02-command-bunker.png), a desk lamp echoes the same cone of light. In the [freight yard](concepts/03-stalingrad.png), that light leads the eye to the platform. These three lights connect the scenes. They must still serve that purpose at the lowest graphics setting.

In the [winter yard](winter-yard.md), distinguish afternoon from dusk even with the weather frozen. Afternoon sun lights the snow and casts shadows across it. At dusk, let the lamps and windows draw attention to the platform and workshops. Keep the tracks visible in the blue shadows.

Set FELDGRAU in heavy, condensed, weathered capitals above a thin oxblood rule and the dates 1939–1945. Use clean numerals and command labels at small sizes. Keep wear on surfaces and the title, away from subtitles and numbers. Dossiers use typewritten text, stamps and fold lines. Check font licenses, German glyph coverage and numeral legibility before use.

| Working color | Suggested value | Use |
| --- | --- | --- |
| Charcoal | `#191D1D` | Instruments and backgrounds |
| Field gray | `#525C52` | Fabric and painted steel |
| Bone white | `#E4D9BD` | Lettering and paper |
| Dark red | `#8C2923` | Title rule, stamps and small fabric accents |
| Lamplight | `#F3BC70` | Selection and timetable |
| Snow shadow | `#8998AB` | Depth and cool ambient light |

Test text against its actual background. Pair color changes with an outline, icon or wording so a player can read a state without distinguishing red.

## The Stuka flyover

**Playable Chapter VI.** The [title](prototype/title.jpg) uses the original study with live controls in place of its printed prompt. The [3D arrival](prototype/arrival.jpg) follows the headlamp toward the platform. Two aircraft cross above it as the elevated camera eases back to its normal framing. An illustrated personnel file and a printed yard plan share the [dossier](prototype/dossier.jpg). The historical note and fictional order have separate headings. A direct route to the yard remains visible during the shot.

**Campaign proposal.** Let the train wheels set the rhythm of the opening. Two Stukas break through a gap in the snow clouds above the title. Their engines briefly drown out the wheels. As they recede, bring the rhythm of the rails back under the cut to the bunker. Keep the date, headlamp and key prompt clear throughout. A skipped intro goes straight to the menu.

Carry the pair into outdoor chapter art. In the [French valley](concepts/12-river-valley.png) their silhouettes cross the silver water. In the [Stalingrad yard](concepts/03-stalingrad.png) they pass between the camera and the roofs. Reserve open ground behind the nearer aircraft. Use the same restrained finish and fictional markings policy throughout. Review each location and date before treating a scene as historical.

The [mixed-wave playtest](mixed-playtest.md) distinguishes the truck by its canvas back and paired lamps, the command car by its pennant and escort link, and the tank by its tracks and capture ring. Red-tipped hostile aircraft bank away from protected crews. The water tower shows one or two moving beams. Blackouts dim the lamps while the HUD stays readable. Fire fades to debris. Damage to windows and roofs is cosmetic. All models and audio are original stylized game assets.

The [combat revision](combat-review.md) keeps the station silhouette and warm platform lights. Use short amber streaks from the crews, red return fire, kicked-up snow and a brief pool of light at an impact. The three winter silhouettes have distinct headgear and coats. A gold arrow and a shield distinguish the two special groups at low zoom. Bodies buckle, settle in the snow and fade without gore. The location ring and interrupted-post marker remain visible with reduced effects.

During play, let the familiar engine sound fall away as a German voice breaks in. The [radio choice](the-last-train.md#thirty-seconds) stays readable independently of audio, shadows and the flight animation. Keep the elevated camera under player control. On Low, retain both silhouettes and simplify their shadows. Give aircraft no selection area so the player can still select a building underneath.

The [current yard](mixed-playtest.md#watch-a-wave) keeps one settings control at the right edge. The compact view keeps the unit controls and station sign. Use striped gateposts and warm lanterns to connect the six red approaches to the train. The sign turns red when attackers break through or a tank starts taking the gate.

For a final defeat, dim secondary controls and pick out the reward in brass. Lift the view if the workshop masks the figures. Give the fall or collapsing vehicle time to settle in slow motion. Return to the original framing over the last 1.4 seconds of a 3.85-second shot. Sound follows the group that fell even with camera movement disabled.

## Creative references

*Stalingrad*, *All Quiet on the Western Front* and *Band of Brothers* inform the sense of exhaustion, sound design and shifts between broad landscapes and personal stories. *Wolfenstein*, *Company of Heroes* and *Sniper Elite* inform architectural scale, legible miniatures and brief cinematic moments. Develop original scenes, characters, graphics, music and models for FELDGRAU.

## Camera and environment

- Use an elevated, nearly isometric 3D view with panning, bounded zoom and 90° rotations. Photo mode can hide the HUD within the same camera limits. Keep all transitions and spectator views above the scene. No first-person or ground-level camera.
- Vary the miniature effect across castles, industrial districts and forest bunkers. Keep the scale of people, paths and controls consistent. Fade or cut away tall roofs when they hide a selection.
- Build damage into modular industrial structures, railways, roads, vegetation, concrete and civilian buildings. Exclude dynamic collapse from the first version. Usable buildings should stand out from static scenery by shape.
- In the winter yard, let the wind build and fall away. Drive the flakes, loose powder and locomotive steam in the same direction. Keep the tracks and workshop outline legible through the strongest gust. Future scenes may add rain, thunderstorms, fog, searchlights, fires, ash, wet surfaces and traces of civilian life. Show casualties and blood with restraint. Make grain, scratches, camera shake and intense light effects optional.

## Command bunker

The [title](prototype/title.jpg) always appears. Selecting Campaign opens the [room](prototype/bunker.jpg), and watching the film leads through the dossier to the same desk. A player with a [checkpoint](prototype/continue.jpg) can continue directly or watch the opening without losing progress. **F2** brings the player back here from the yard and suspends the mission clock.

The fixed elevated illustration keeps the lamp, table and nine brass markers in the same positions across graphics presets. Dust drifts through the window light. The lamp glow shifts and the [paper map](prototype/campaign.jpg) unfolds unless the player requests reduced motion. Hover or focus reveals the name of the action. Each object has a numbered shortcut and a button in the tab order.

| Key | Object | Action in Chapter VI |
| --- | --- | --- |
| 1 | Map table | Select Stalingrad with the pin or the printed chapter card. Read the briefing or enter the station. |
| 2 | Wall map | Read a historical note and a separate fictional report on station condition, waves, cargo and funds. |
| 3 | Radio | Open the live briefing, timetable, decisions and available training. |
| 4 | Filing cabinet | Read the illustrated chapter dossier. |
| 5 | Telephone | Request supplies through the station order sheet. An unanswered radio call takes priority. |
| 6 | Desk lamp | Open the shared settings, including the red route switch. |
| 7 | Letter tray | Read the station master's first letter, then the outcome letter and report after the mission. |
| 8 | Projector | Show instruction and replay in the room without hover. Open [quick start or one of ten lessons](tutorial-review.md). Keep title, load and confirmed restart in a separate row. |
| 9 | Miniature stand | Inspect the ten unit types. The German crew has one silhouette across its three examples. New discoveries place a miniature on the stand. |

Only the current station is selectable. The wider campaign, additional archives and persistent correspondence remain proposals. The map is a stylized chapter selection screen. Its borders and geography are illustrative.

**Unit archive.** Warm lamp light falls on the stand at the free end of the desk. A covered plinth remains when no file is waiting. The inspector pairs a brass turntable with a paper file. The projection uses a cooler palette. The gridded field manual uses ink studies of the selected miniature. The [approved design](superpowers/specs/2026-12-13-unit-archive-design.md) keeps the existing map, cabinet and projector accessible.

The [gameplay HUD](concepts/06-gameplay.png) leaves the center clear. The top strip shows location, money, command points and wave. The bottom strip shows the minimap, build, upgrade, request, burst and support actions and timetable. Time controls sit under the budget. The crate next to the command point counter in the concept could be mistaken for a delivery. Test a distinct command icon and show the full name on focus.

## Sound and subtitles

Use German voices, light radio distortion, spatial carriage sounds, distant bells, sirens and wind. Give announcements room in the music. Let players reread important messages during a pause. Provide separate volume controls for speech, music and ambience.

**Subtitles** are optional and in German. Use at most two legible lines on a high-contrast background above the controls. Identify the speaker or source. The following fictional arrival cue is translated into English for the design team.

> **Station staff**
>
> One carriage is still available.

Repeat time-sensitive information in the HUD. Subtitles must leave buttons, countdowns and selection states visible. The whole game should work with sound off.
