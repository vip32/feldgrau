# The Last Train · vehicles and the night raid

**Accepted design brief · 12 December 2026 · [Implementation, exact timing and playtests](mixed-playtest.md)**

[Earlier combat](combat-review.md) · [Story and historical setting](the-last-train.md) · [Development plan](roadmap.md#rail-yard-combat-review)

This is the original design brief. The owner accepted the recommendations and asked for each heavier unit to enter a mixed wave gradually. The [implemented schedule](mixed-playtest.md#what-changes-during-the-ten-waves) staggers the last truck five seconds behind the tank. The current guide also records mobile reserves, veterans, training and the tests. All encounters, timings and costs are fictional game values.

## The moment to aim for

At 09:32 the station clock shows 58 seconds to departure. The last carriage has been assigned. A warning sounds over the wind and two crew markers light up. A searchlight swings across the snow above the water tower. The player has one command point left. Spend it to keep the yard working through the raid, or save it for the Stukas?

At 09:50 the aircraft pass. A tank rolls out of the blowing snow while a truck stops beside the freight shed. The tank reaches the station and an eight-second ring starts to close. The player still has time to change the outcome. At 10:30 the whistle cuts through the engines and the train pulls away, even if the station has only ten points left.

**Recommended tone.** A desperate hold with moments of relief. Give the player time to notice what a purchase changed. Keep the elevated camera, winter lighting, fixed scenery, original story decisions and ten-wave clock.

## Three vehicles, three decisions

| First appearance | What the player sees | What changes |
| --- | --- | --- |
| Wave 3 · troop truck | Two headlights, a canvas back and two passenger marks. A stop is marked on the road. | At the stop, two squads disembark. If the truck is stopped early, one squad emerges there and the second is removed from the wave. The truck itself never scores a breach. |
| Wave 5 · command car | A small armoured car with a pennant. A short pulse links it to the squads in its pack. | While the car is present, each hit by a linked squad adds an extra pressure mark. The player can focus on the car or address a squad already close to the station. |
| Wave 7 · tank | A broad tracked silhouette, heavy engine rhythm and a visible countdown at the station. | On arrival, the tank starts an eight-second capture. Stopping it before the ring closes prevents a single 20-point loss. Every ground crew can contribute. |

Use the two wide service roads first. Keep the narrow passages for infantry. Replace two scheduled squad slots with a truck and its passengers, two with a car, or four with a tank. Start with one vehicle at a time. Try two together only in the finale. These exchanges are starting estimates for testing. Count passengers and unresolved captures before awarding the wave reward.

## The ten-wave arc

| Wave | New beat |
| --- | --- |
| 1–2 | Learn the current controls against infantry and scouts. |
| 3 | Introduce one truck in daylight. Move the first heavy infantry pack to the following wave so the truck gets a clear introduction. |
| 4 | Let the friendly radio call at 03:35 play on its own. Introduce the heavy squad after the reply. |
| 5 | Introduce the command car. Show the next raid in the wave preview before the delivery arrives. |
| 6 | Dusk at 05:30. One enemy flight at 05:50 teaches the warning and recovery. |
| 7 | Let the archive request finish before the first tank appears. No hostile aircraft this wave. |
| 8 | Bring trucks and infantry back while the player considers the carriage. Keep the first seconds of the choice window clear of new rules. |
| 9 | Two hostile flights at 08:55. A single basic AA crew can cover one. Show the uncovered marker before the player spends a point. |
| 10 | Resolve the passenger default at 09:30. Combine the two-flight raid at 09:50 with the truck and tank finale. Schedule the tank early enough for its full capture timer to finish before departure. |

## Make the water tower a landmark

Offer an **AA crew** as a permanent specialization at the water tower or at a ground outpost A–D. The tower gets a sweeping searchlight, a distinctive crew platform and a lit gallery. A ground installation uses a lower silhouette. Both provide the same protection for the whole yard. Choosing AA gives up that site's ground attack. The water tower keeps its existing ground options.

Each hostile flight marks a different ground crew 18 mission seconds in advance. Use a short siren, a distinct aircraft icon, a countdown and an on-map marker. Show which threats are already covered. AA resolves one marked flight automatically per raid. Friendly Stukas keep their existing controls and never cost an AA response.

An uncovered flight interrupts its marked crew for six seconds. A **blackout** order costing one command point shortens all uncovered interruptions in that raid to two seconds. Dim the yard lamps briefly while keeping selection, captions and timers readable. With no points left, the crews recover on their own. Raids never take station points directly, destroy a building or cancel the departure.

## Give an established crew one more upgrade

Keep the current starting crew. The first upgrade picks its role. From dusk, offer one additional purchase per specialized site. Each should change what the player can see the crew do.

| First upgrade | Final upgrade · 200 RM | How the player notices |
| --- | --- | --- |
| Rapid fire · 200 RM | Relief crew | A second crew takes over during the first ground suppression of each wave. A reserve badge disappears until the next wave. |
| Area damage · 250 RM | Vehicle slowdown | The first hit on a moving vehicle briefly slows it. Each vehicle can suffer this effect only once, even with multiple upgraded posts. Its capture clock is unaffected. |
| AA · 200 RM | Second response | A second light comes on. Two hostile flight markers can now be covered in one raid. |

### Can the player afford a choice?

The [current opening](pilot-review.md#play-a-first-game) spends all 850 RM on two rapid roof crews and the booking. Five 100 RM rewards and the 350 RM delivery return **850 RM by dusk** on either radio branch. This assumes no other spending or early starts. On 12 December 2026 both replies reached tick 6,600 with five cleared waves, delivered cargo and 850 RM in the [current simulation](../src/simulation/session.ts). The examples below check affordability only. The new roles still need playtesting.

| Dusk plan | Purchases | Left | Trade-off |
| --- | --- | ---: | --- |
| Water tower AA | Tower 150 + AA 200 + outpost C 250 + area upgrade 250 | 0 RM | Both roles are ready. The second flight still needs a decision later. |
| Ground AA | Outpost A 250 + AA 200 + outpost C 250 | 150 RM | The tower stays available. The next wave reward covers the remaining 100 RM for area damage. |
| Ground crews only | Outpost C 250 + area upgrade 250 + relief crew 200 | 150 RM | More ground activity. Spend command points on blackouts or accept temporary interruptions. |

Four further wave rewards before the finale provide 400 RM. That pays for two final upgrades or a crew and specialization at the workshop if the electricians arrived. Keep campaign research separate from purchases in this mission.

## What to prototype first

1. **Truck and passengers.** Test the daylight reveal in wave three. Check the two passenger outcomes, a paused order and a checkpoint retry. Watch for figures clipping through sheds or appearing under a vehicle.
2. **Water tower and first raid.** Test the 05:50 pass with a tower crew, a ground AA crew and neither. Repeat muted at 3× with reduced motion. A player should know which crew will stop and for how long without moving the camera.
3. **Mixed finale.** Add the car, tank and final upgrades. Test the final minute on both radio branches. Check that winning with and without AA is possible and that spending a point on a blackout matters. If one opening always wins, revisit the wave composition first.
4. **Readability and performance.** Check all four rotations and both zoom limits. Repeat the 720p Low laptop test with the busiest mixed wave, sound and a player-called pass. The earlier infantry measurements cannot establish performance here.

The open creative choice is how the finale should feel. A close escape rewards holding the station together. A more generous economy would let a fully upgraded yard dominate a larger last wave. Try the close escape first and judge it by whether players can explain what saved the train.
