# Decision log

**Design review · 11 December 2026** · [Overview](../README.md) · [Next review](roadmap.md)

These decisions record the intended game. The [roadmap](roadmap.md) tracks what exists. Record later changes with their dates and the decisions they replace.

## Agreed direction

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| 01 | FELDGRAU · 1939–1945, single player in a desktop browser | The campaign spans the war from a German perspective. Chapters can also be played individually. |
| 02 | Historically inspired locations, two timelines and endless mode | The player can distinguish history from fictional outcomes. In the alternate timeline, victories can replace later chapters. |
| 03 | Defined paths, changing objectives and a small number of mobile groups | Events shift priorities mid-wave while keeping planning manageable. Players can use a hidden building grid and occupy existing structures. |
| 04 | Money (RM) for construction and upgrades, command points for abilities, limited deliveries | Carriage capacity remains scarce even when funds are plentiful. This replaces the earlier general supply counter. |
| 05 | Five recurring mechanics | [Game design](game-design.md) connects The Last Train, Field Post, Orders, Course of the War and Dusk. |
| 06 | Handcrafted miniature landscapes with believable materials | Cold industrial architecture, red accents and warm task lighting set the palette. Weather, sound and wear carry the mood. |
| 07 | Elevated camera with pan, zoom and 90° rotation | The final camera decision removes all ground-level views, including fixed spectator positions. Photo mode and cinematic moves stay elevated. |
| 08 | Prebuilt ruins for the first version | This supersedes dynamic destruction. The first release excludes live building collapse, terrain deformation and persistent rubble states. |
| 09 | German-only game with optional German subtitles | This replaces the proposed bilingual interface. Decision 14 defines the boundary between the game and its development materials. |
| 10 | Period clothing for every side and fictional substitutes for Nazi symbols | This replaces the earlier request for original insignia. Cut, fabric, context and scale matter. The [costume guide](costume-guide.md) treats clothing and emblems separately. |
| 11 | Scalable graphics that include older laptops | Plan for integrated graphics from the start. Reducing effects must preserve the rules. |
| 12 | Concept art and documentation before a single pilot mission | Stalingrad will test the visual direction and technology. Twelve chapters remain the long-term goal. |
| 13 | Public GitHub repository with living Markdown documentation | Public visibility supersedes the initial private setup. The project license remains undecided. |
| 14 | English for development, German for the game | On 11 December 2026 the owner clarified decision 09. All code, documentation, paths, prompts and production labels use English. German belongs in player-facing content, including its appearance in screen and prop mockups. See the [agent guide](../AGENTS.md). |
| 15 | Separate officer dress, field clothing and civilian tailoring | On 11 December 2026 the owner clarified the visual reference in decision 10. The [costume guide](costume-guide.md#ss-officer-dress-reference) distinguishes the illustrated SS officer silhouettes from Army field clothing and the stationmaster's suit. Use fictional insignia throughout. |
| 16 | Stukas in the train opening, campaign landscapes and gameplay | On 11 December 2026 the owner requested a recurring aircraft motif with an active role. This extends decisions 05 and 06. The [art direction](art-direction.md#the-stuka-flyover) connects the opening to a choice during play. |

## For review

- **Technology.** The proposed stack is Babylon.js, TypeScript and Vite with WebGL 2 as the baseline. The [technical design](technical-design.md) lists responsibilities and measurements still needed.
- **Mission.** The pilot proposes a fictional local train journey in Stalingrad, ten test waves, a carriage choice and specific mission conditions. The logistics are a gameplay abstraction.
- **Stuka event.** In [Thirty seconds](the-last-train.md#thirty-seconds), a flight crew can relay one timetable change. Test whether a second workshop at dusk is worth a command point and a later delivery.
- **Artwork.** Three chimneys over two rails form the proposed factory emblem. The studies suggest material and scale. Other departments and fictional collar tabs still need their own designs.
- **Open questions.** Choose reference devices, the exact scope of the first playable build, licenses and the scope of later chapters. There are no plans for real-money purchases or online profiles.

## Recording changes

For each change, record the date, reason, decision, affected documents and any superseded ID. Update the relevant test example when a goal changes.
