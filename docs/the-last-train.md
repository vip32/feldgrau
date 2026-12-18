# The Last Train

**Chapter VI · Stalingrad · December 1942**

A fictional ten-wave pilot for the browser. The prices and timings are provisional game values. Dialogue below is an English rendering of the scene. The [voice script](../src/content/voice.ts) contains the actual game lines.

[![Two Stukas cross the snowy freight yard above a steam train](concepts/03-stalingrad.png)](concepts/06-gameplay.png)

**Scope.** The [playable pilot](pilot-review.md) supersedes the [three-wave exercise](three-wave-playtest.md). The train at the platform departs at 10:30. A separate local service can bring cargo and electricians from a nearby siding.

## Playable opening

From a fresh title, enter the [command bunker](art-direction.md#command-bunker), choose the gold map table and confirm a difficulty. During the [eight-second arrival](prototype/arrival.jpg), the locomotive rolls to a stop while two Stukas cross overhead. **Esc** skips to setup at 00:00. Reduced motion skips automatically. The train, platform announcement and journey are fictional.

The filing cabinet (**4**) holds the chapter sketch, objective and timetable alongside the historical note. A replay returns to that page and consumes no mission time. The [title](prototype/title.jpg) and [chapter dossier](prototype/dossier.jpg) captures show earlier controls. See the [current shortcuts](../README.md#run-the-demo-locally).

## What the player should see immediately

The water tower stands at the upper left. A railway cuts diagonally through the center. Warm platform lights lead the eye to the train. Three buildings and [four fortified sites](mixed-playtest.md) are available at setup. Six approaches converge south of the railway. A fourth, the workshop, is selectable but locked. Only the outer walls of the factory remain. Side roads stay visible even in falling snow.

> **Fictional announcement**
>
> “Track two is still open. One carriage is left. We need your decision before departure.”

### Closing the yard

On a fresh Soldier game the two late raids threaten the busiest positions. As the final tank arrives the attackers close ranks. The [balance notes](balance.md#late-pressure-on-soldier) give the timings. Once every threat clears, the elevated camera settles on the locomotive. Steam and music bridge the wait until the scheduled departure and escort. The player can interrupt the camera move without changing the timetable.

## Historical setting

In December 1942 the German Sixth Army under [Friedrich Paulus](https://www.dhm.de/lemo/biografie/friedrich-paulus) was already encircled at Stalingrad. The station is fictional. The train moves to a second gathering point within the scene. The story must avoid implying that scheduled supplies could arrive from outside or that this journey offered a historical escape from the encirclement. The [German Historical Museum's account of Stalingrad](https://www.dhm.de/lemo/kapitel/der-zweite-weltkrieg/kriegsverlauf/schlacht-um-stalingrad-194243) provides context for the debrief. The [United States Holocaust Memorial Museum](https://encyclopedia.ushmm.org/content/en/timeline-event/holocaust/1942-1945/german-defeat-at-stalingrad) documents the German defeat in February 1943.

## Playable sequence on Soldier difficulty

| Stage | Decision | Visible result |
| --- | --- | --- |
| Before wave 1 | Use the existing shed or choose a new grid site. | Preview the selection outline, cost and available space before confirmation. |
| Waves 1–3 | Pick a specialization, try a direct burst or a support call, and reserve space on the next local transport. | Scouts join the second wave and a truck the third. Enemy return fire can briefly silence a crew. |
| Wave 4 | Two Stukas pass over the yard. Their crews can relay [one reply](#thirty-seconds) to a nearby siding. | The timetable shows delivery and electrician status. Heavy squads appear after the reply. |
| Waves 5–7 | A command car joins its escort. Choose air cover before the 05:50 pass or plan a blackout. An archive request precedes the first tank. | The announcement appears as text. Another entry lists the people waiting on the platform. |
| Waves 8–9 | Assign the last carriage to people or files. Show both consequences before the player commits. | The platform reflects the selected cargo. Two hostile flights mark crews in wave nine. |
| Wave 10 | Survive the two-flight pass and [mixed finale](mixed-playtest.md) with a tank and truck on opposite roads. | The countdown ends. The train leaves. A report and a letter reflect the decision. |

**Station replay.** Confirm the [difficulty](station-review.md) before deployment. Open the tactical plan with **B** to change the seed before the first order. From 04:00 the guide can suggest a [100 RM AP upgrade](balance.md#armor-and-station-difficulty) before the first command car. The run selects a secondary freight opportunity on one wave between four and eight. Holding every approach during that wave earns 50 RM. A missed bonus leaves the scheduled delivery intact. Damage to a crew and damage to the station have separate consequences.

**Primary objective.** Keep the station operational through the 10:30 departure. The attackers follow six approaches to the [gate](mixed-playtest.md#follow-the-approaches) beside the train. A squad or command car crossing the gate costs ten of the initial hundred points. An eight-second tank capture costs twenty. Zero ends the mission immediately, including on the departure tick. The carriage options produce different secondary outcomes. If the player makes no choice, the playtest defaults to taking the waiting passengers.

**Departure.** In the last minute two people board or a porter takes the case aboard. A low pulse enters the score at 09:30. The boiler vents at 09:45, the signal changes at 10:00 and another plume rises at 10:08. A whistle at 10:15, a final platform call at 10:21 and a rush of steam at 10:25 precede the first wheel knocks. The elevated camera follows the lit compartment or stays with the people left behind. The failure shot leaves the train at the dark platform. As the train picks up speed, the pair from the opening crosses the yard one last time. This fictional pass costs no points and changes no orders. The player can skip to the letter. Reduced motion goes directly to that result.

**Aftermath.** The stationmaster’s letter records the reply, assignment or default and whether the train left. Historical context appears separately. The service record compares station points by difficulty and training, without grading the carriage choice. Every breach or completed capture names the wave, approach, time and points lost. The small route map helps the player trace a loss back to the yard. Winning unlocks optional training for a replay of the yard. Campaign timelines and chapter selection remain proposals.

## Thirty seconds

**Stuka event · Wave 4.** The yard telephone has gone dead. As the two aircraft from the opening pass the water tower, a crew relays a call from the next siding. Two electricians are still making their way to the train. The flight can pass back one reply before it moves on. This incident and the radio exchange are fictional.

[![The crew asks whether to hold the local train for the electricians](concepts/06b-radio.png)](concepts/06b-radio.png)

> **Flight crew**
>
> “The electricians can see the train. They need another half minute. Do we ask the driver to wait?”

When the countdown to the incoming local delivery reaches **01:20**, pause the simulation and show both replies. The [HUD study](concepts/06-gameplay.png) shows the instant before the message opens. The locomotive already at the platform is waiting for the later departure.

| Reply | Cost | Delivery from the siding | At dusk |
| --- | --- | --- | --- |
| Keep the timetable | Free | All booked cargo arrives in 80 seconds. | Only the caretaker's lamp is lit. The spare workshop stays closed. |
| Hold for the electricians | 1 command point | All booked cargo and the crew arrive in 110 seconds. | Lamps come on in the spare workshop. It becomes an additional building site. |

Outline the spare workshop at the lower right while the message is open. On confirmation, update the clock and order book together. Resume at the previous speed. The 30-second delay applies only to this delivery. Dusk, the waves and the final departure keep their original times. The electricians ride with the train crew. Both choices leave the final carriage decision intact.

At dusk the lights come on window by window if the crew arrived. Otherwise, a closed sign appears beside the single lit window. A line in the stationmaster's letter recalls the choice. Schedule dusk after both possible delivery times. The free reply remains viable using one starting building and independent ground posts. The larger waves require more than the original single-shed plan.

## Playtest criteria

See the [pilot review](pilot-review.md) for reproduction steps, outcomes, measurements and remaining usability questions.

- A new player can identify the objective, free building sites, budget and arrival time within the first minute. A second attempt permits a different specialization.
- Both carriage choices are playable and produce distinct reports. Loading a checkpoint never duplicates a delivery, payout or letter.
- Start the flyover with three points at 3× speed. Check that the clock pauses at 01:20. On the first step after confirmation, expect 80 seconds and three points or 110 seconds and two points. Check the arrival time and workshop state on both paths. With zero points, explain the cost and keep the free reply available.
- Repeat muted, using only the keyboard, with the aircraft outside the camera view. Reload before and after the reply. The train must keep its time and the game must charge at most once.
- At all four rotations, maximum zoom out and 720p, the selection, clock, route and subtitles remain visible. Both gameplay and photo mode keep the camera above the scene.
- With sound off, the player can still understand every deadline. Dusk remains recognizable with particles disabled.
- Record actual frame rates during a full wave on a laptop and a desktop. Mark [performance targets](technical-design.md) as met only after measuring them.

[Campaign](campaign.md) · [Roadmap](roadmap.md)
