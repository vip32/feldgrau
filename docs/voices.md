# German chapter voices

The [transcript](../src/content/voice.ts) contains twenty-three original lines for the fictional crew and station staff. Each English cue key matches a [local MP3](../src/voices/). The first two share the [opening text](../src/content/opening.ts). All speech is synthetic. No line represents a quotation, historical recording or performance by a historical figure.

## Source and production

On 12 December 2026 we synthesized the lines locally with Piper TTS 1.9.1 using [Thorsten Medium](https://huggingface.co/rhasspy/piper-voices/tree/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium). The [model card](https://huggingface.co/rhasspy/piper-voices/blob/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium/MODEL_CARD) identifies the [Thorsten-Voice dataset](https://github.com/thorstenMueller/Thorsten-Voice) and the underlying Flemish voice data as CC0. Credit goes to Thorsten Müller and Dominik Kreutz for the [German speech data](https://doi.org/10.5281/zenodo.5525342). The provider [explains the project and its intended uses](https://www.thorsten-voice.de/en/). The voice model, training material and synthesis tool stay outside the game.

For replacement takes, use the same model and configuration at 22,050 Hz. Its ONNX SHA-256 is `fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f`. Expand the opening track number to a spoken numeral. Start at a length scale of 0.98 with 80 ms between sentences. Leave room inside each four-second opening cue. Regeneration can vary by take.

We processed the four roles with FFmpeg 9.1. The station loudspeaker has a short reflection. The flight crew has a narrow radio band, soft clipping and faint synthetic static. The stationmaster uses a lower register and slightly slower delivery. Ground crews speak slightly faster through a separate filtered channel. The ten added cues cover staffing, damage, repair, losses, relief, two station warnings and three final announcements. When the automatic passenger choice coincides with the minute warning, one combined line covers both. All use one source voice. Final media are mono 64 kbps MP3 at 22,050 Hz. These are pilot performances. Review the delivery, speaker distinction and balance against the engine sounds with a German listener before production.

## Playback and checks

The [player](../src/presentation/voice.ts) starts muted. It loads a clip on demand, reuses one channel, supports a real-time offset and stops the previous line when another takes priority. Playback never advances the mission. Text and decision controls work with speech unavailable.

The [combat mixer](../src/presentation/battleSound.ts) synthesizes shots and impacts on the flyover audio context. **Shift+M** controls speech and all effects. During the mandatory radio pause the combat mixer stops. Check the station announcements against late-wave sound separately. They can coincide with a support pass or a cluster of shots. The [mixer tests](../tests/unit/battleSound.test.ts) exercise scheduling and cleanup. They cannot assess intelligibility. The mission prioritizes story lines over optional reports. Optional calls are at least 8.5 seconds apart. A visible cue reduces the battle and music levels even if subtitles are off.

## Music and station ambience

[The score generator](../tools/score.mjs) renders two original stereo tracks using synthesized strings and piano. Run `node tools/score.mjs` with FFmpeg on the path to rebuild the [music files](../src/music/). This step is optional. The shipped files require no external sample library. The shorter cue follows the ten-second departure. The longer cue builds from dusk and station damage and fades during gaps between groups.

The [station mixer](../src/presentation/yardSound.ts) synthesizes snow underfoot, distant echoes, wind, steam, a signal and a whistle. The wind follows the same two squalls as the scene. The music setting leaves announcements and effects available. Muting the master silences them all.

**Waiting locomotive.** A hiss builds into a low, wavering chord, then trails off in two faint reflections. The [steam whistle](../src/presentation/trainSound.ts) alternates a long call with a short pair. It replaces an occasional steam release and sounds quieter in dialogs. Expect the first call about 20–28 seconds after enabling yard audio, then roughly every 60–100 real seconds. Speech and the radio decision take priority. From 09:30 the extra calls fall silent, leaving the higher 10:15 whistle and the departure sequence clear.

**While reading.** Yard dialogs and settings keep the wind blowing at a lower level. Steam and distant echoes occasionally break through. Speech softens the wind further during a busy wave and holds off new echoes. Footsteps, combat and the score stop. The final report keeps only wind beneath the spoken line. A plain tactical pause, photo mode, a hidden tab or a return to the command room silences the station mix.

The [mixer checks](../tests/unit/score.test.ts) cover skipped time, relative levels, whistle spacing, speech priority, wind continuity, timer cleanup and late music decoding. The [train tests](../tests/unit/openingSound.test.ts) check the hiss, gap between short notes and fading tails. The [browser checks](../tests/browser/mission.spec.ts) sample stereo output with weather frozen and music off.

The [wordless reactions](../src/presentation/reactionSound.ts) are original Web Audio synthesis. They rotate through a 0.71-second cry, a 0.43-second gasp and a 0.56-second groan. Any fresh infantry fall can trigger a call. When several squads fall together, only the most recent one sounds. The next short call waits at least seven real seconds, even at 3×. Speech lowers the level of these calls along with the other combat effects.

A final infantry defeat cuts off any overlapping call and alternates between two 2.45-second clips. A low impact, a strained vowel, breath, a landing and short echoes follow the fall. The combat cries setting silences both the ordinary calls and these endings. A vehicle finish uses 2.85 seconds of crumpling metal, loose fragments and low impacts. Ordinary wrecks use the same material at a higher playback rate and lower gain. These lengths precede small pitch variations. The master sound switch controls every layer. Check the mix against radio speech on laptop speakers.

The [rail track](../src/presentation/trainSound.ts) synthesizes wheel knocks against distance for both the arrival and departure. The exit adds a whistle, a steam release and accelerating exhaust. The track dips under the aircraft, fades as the wagons leave and stops at the report. All of these sounds are generated locally, with no added samples or voice model.

Run `npm test` to check clip inventory and [player behaviour](../tests/unit/voice.test.ts). Run `npm run build` and `npm run preview` to check the packaged version. Enable sound, watch the opening, test each crew reply and compare the two assignments. Repeat muted and with captions off. Check the sounds independently of mission speed and skip the opening halfway through each line to listen for sound continuing after the cut.
