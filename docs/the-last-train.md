# The Last Train

**Chapter VI · Stalingrad · December 1942**

A fictional pilot mission for the browser. The journey, the people on the platform and all values below are proposals for the first playtest. Dialogue examples are English translations for the design team.

[![Tracks cut diagonally across the snowy freight yard](concepts/03-stalingrad.png)](concepts/06-gameplay.png)

## What the player should see immediately

The water tower stands at the upper left. A railway cuts diagonally through the center. Warm platform lights lead the eye to the train. One shed is selectable. Only the outer walls of the factory remain. Side roads stay visible even in falling snow.

> **Fictional announcement**
>
> “Track two is still open. One carriage is left. We need your decision before departure.”

## Historical setting

The German Sixth Army was encircled in December 1942. The station is fictional. The train moves to a second gathering point within the scene. The story must avoid implying that scheduled supplies could arrive from outside or that this journey offered a historical escape from the encirclement. The [German Historical Museum's account of Stalingrad](https://www.dhm.de/lemo/kapitel/der-zweite-weltkrieg/kriegsverlauf/schlacht-um-stalingrad-194243) provides context for the debrief.

## Proposed sequence on Soldier difficulty

| Stage | Decision | Visible result |
| --- | --- | --- |
| Before wave 1 | Use the existing shed or choose a new grid site. | Preview the selection outline, cost and available space before confirmation. |
| Waves 1–3 | Pick a specialization and reserve space on the next local transport. | The model and order book change. The booked space disappears from the available inventory. |
| Wave 4 | The HUD study shows 850 RM, three command points and 01:20 until the train. Pause to plan the next action if needed. | Pausing stops the clock. The train schedule stays synchronized with the wave at 3×. |
| Waves 5–7 | Dusk and snow set in. An additional order requests transport for an archive. | The announcement appears as text. Another entry lists the people waiting on the platform. |
| Waves 8–9 | Assign the last carriage to people or files. Show both consequences before the player commits. | The platform reflects the selected cargo. The other task is marked incomplete. |
| Wave 10 | Keep the station running until departure. | The countdown ends. The train leaves. A report and a letter reflect the decision. |

**Primary objective.** Keep the station operational until the train leaves. The carriage options produce different secondary outcomes. If the player makes no choice, the playtest defaults to taking the waiting passengers. Announce this default in advance. The player loses if the station stops operating before departure. Playtesting will determine the exact failure threshold.

**Aftermath.** The historical timeline changes the letter. The alternate timeline may also unlock a different follow-up mission. Replaying a chapter from the selection screen must preserve the ongoing campaign.

## Playtest criteria

- A new player can identify the objective, free building sites, budget and arrival time within the first minute. A second attempt permits a different specialization.
- Both carriage choices are playable and produce distinct reports. Loading a checkpoint never duplicates a delivery, payout or letter.
- At all four rotations, maximum zoom out and 720p, the selection, clock, route and subtitles remain visible. Both gameplay and photo mode keep the camera above the scene.
- With sound off, the player can still understand every deadline. Dusk remains recognizable with particles disabled.
- Record actual frame rates during a full wave on a laptop and a desktop. Mark [performance targets](technical-design.md) as met only after measuring them.

[Campaign](campaign.md) · [Roadmap](roadmap.md)
