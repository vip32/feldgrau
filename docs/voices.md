# German chapter voices

The [transcript](../src/content/voice.ts) contains twenty-four original lines for the fictional crew and station staff. Each English cue key matches a [local MP3](../src/voices/). The first two share the [opening text](../src/content/opening.ts). All speech is synthetic. No line represents a quotation, historical recording or performance by a historical figure.

## Source and production

On 12 and 13 December 2026 we synthesized the lines locally with Piper TTS 1.9.1 using [Thorsten Medium](https://huggingface.co/rhasspy/piper-voices/tree/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium). The [model card](https://huggingface.co/rhasspy/piper-voices/blob/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium/MODEL_CARD) identifies the [Thorsten-Voice dataset](https://github.com/thorstenMueller/Thorsten-Voice) and the underlying Flemish voice data as CC0. Credit goes to Thorsten Müller and Dominik Kreutz for the [German speech data](https://doi.org/10.5281/zenodo.5525342). The provider [explains the project and its intended uses](https://www.thorsten-voice.de/en/). The voice model, training material and synthesis tool stay outside the game.

For replacement takes, use the same model and configuration at 22,050 Hz. Its ONNX SHA-256 is `fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f`. Expand the opening track number to a spoken numeral. Start at a length scale of 0.98 with 80 ms between sentences. Leave room inside each four-second opening cue. Regeneration can vary by take.

We processed the four roles with FFmpeg 9.1. The station loudspeaker has a short reflection. The flight crew has a narrow radio band, soft clipping and faint synthetic static. The stationmaster uses a lower register and slightly slower delivery. Ground crews speak slightly faster through a separate filtered channel. The ten added cues cover staffing, damage, repair, losses, relief, two station warnings and three final announcements. When the automatic passenger choice coincides with the minute warning, one combined line covers both. The additional 1.31-second [platform warning](../src/voices/standBack.mp3) at 10:21 uses the same loudspeaker treatment. All use one source voice. Final media are mono 64 kbps MP3 at 22,050 Hz. These are pilot performances. Review the delivery, speaker distinction and balance against the engine sounds with a German listener before production.

## Playback and checks

The [player](../src/presentation/voice.ts) starts muted. It loads a clip on demand, reuses one channel, supports a real-time offset and stops the previous line when another takes priority. Playback never advances the mission. Text and decision controls work with speech unavailable.

The [combat mixer](../src/presentation/battleSound.ts) synthesizes shots and impacts on the flyover audio context. **Shift+M** controls speech and all effects. During the mandatory radio pause the combat mixer stops. Check the station announcements against late-wave sound separately. They can coincide with a support pass or a cluster of shots. The [mixer tests](../tests/unit/battleSound.test.ts) exercise scheduling and cleanup. They cannot assess intelligibility. The mission prioritizes story lines over optional reports. Optional calls are at least 8.5 seconds apart. A visible cue reduces the battle and music levels even if subtitles are off.

**Stuka dive.** The [combat mixer](../src/presentation/battleSound.ts) synthesizes two slightly detuned tones with a low growl and brighter harmonics in one loop. The pair winds up before the first release and falls away as the aircraft climb. Compare a support order with **G**, which plays the ordinary flyover engines. The hostile warning has its own sound. No external recording is required.

**Falling whistle.** Listen to [both passes](mixed-playtest.md#watch-the-drops) at 1× and 3×. The mixer combines a wavering note, a quieter overtone and a rush of air. The fall gets louder as the pitch drops. Overlapping releases share a single voice. Speech lowers both the siren and whistle along with the rest of the combat mix. Reduced motion keeps the sound cues, and master mute stops them.

## Music and station ambience

[The score generator](../tools/score.mjs) renders three original stereo tracks using synthesized strings, bass pulses and piano. Run `node tools/score.mjs` with FFmpeg on the path to rebuild the [music files](../src/music/). This step is optional. The shipped files require no external sample library. The yard theme builds from dusk and station damage and fades in gaps between groups. From 09:30 the [countdown](../src/music/countdown.mp3) loops a 20-second bass double pulse under sustained strings. The cue grows through gaps, ducks under voices and fades over the final seconds. A separate ten-second theme follows the moving train.

**Final minute.** The [shared timetable](../src/presentation/stationCues.ts) drives boiler animation, [steam sounds](../src/presentation/yardSound.ts) and [speech](../src/ui/playback.ts). The engine vents at 09:45 and 10:08. The signal at 10:00 and the whistle at 10:15 have their own sound. Leave the platform warning clear at 10:21. The final steam release starts at 10:25. [Timing checks](../tests/unit/countdown.test.ts) exercise clock jumps, reduced motion and voice priority.

The [station mixer](../src/presentation/yardSound.ts) synthesizes snow underfoot, distant echoes, wind, steam, a signal and a whistle. The wind follows the same two squalls as the scene. The music setting leaves announcements and effects available. Muting the master silences them all.

**Waiting locomotive.** A hiss builds into a low, wavering chord, then trails off in two faint reflections. The [steam whistle](../src/presentation/trainSound.ts) alternates a long call with a short pair. It replaces an occasional steam release and sounds quieter in dialogs. Expect the first call about 20–28 seconds after enabling yard audio, then roughly every 60–100 real seconds. Speech and the radio decision take priority. From 09:30 the extra calls fall silent, leaving the higher 10:15 whistle and the departure sequence clear.

**While reading.** Yard dialogs and settings keep the wind blowing at a lower level. Steam and distant echoes occasionally break through. Speech softens the wind further during a busy wave and holds off new echoes. Footsteps, combat and the score stop. The final report keeps only wind beneath the spoken line. A plain tactical pause, photo mode, a hidden tab or a return to the command room silences the station mix.

The [mixer checks](../tests/unit/score.test.ts) cover skipped time, relative levels, whistle spacing, speech priority, wind continuity, timer cleanup and late music decoding. The [train tests](../tests/unit/openingSound.test.ts) check the hiss, gap between short notes and fading tails. The [browser checks](../tests/browser/mission.spec.ts) sample stereo output with weather frozen and music off.

The [wordless reactions](../src/presentation/reactionSound.ts) are original Web Audio synthesis. They rotate through a 0.71-second cry, a 0.43-second gasp and a 0.56-second groan. Any fresh infantry fall can trigger a call. When several squads fall together, only the most recent one sounds. The next short call waits at least seven real seconds, even at 3×. Speech lowers the level of these calls along with the other combat effects.

A final infantry defeat cuts off any overlapping call and alternates between two 2.45-second clips. A low impact, a strained vowel, breath, a landing and short echoes follow the fall. The combat cries setting silences both the ordinary calls and these endings. A vehicle finish uses 2.85 seconds of crumpling metal, loose fragments and low impacts. Ordinary wrecks use the same material at a higher playback rate and lower gain. These lengths precede small pitch variations. The master sound switch controls every layer. Check the mix against radio speech on laptop speakers.

The [rail track](../src/presentation/trainSound.ts) synthesizes wheel knocks against distance for both the arrival and departure. The exit adds a whistle, a steam release and accelerating exhaust. The track dips under the aircraft, fades as the wagons leave and stops at the report. All of these sounds are generated locally, with no added samples or voice model.

Run `npm test` to check clip inventory and [player behaviour](../tests/unit/voice.test.ts). Run `npm run build` and `npm run preview` to check the packaged version. Enable sound, watch the opening, test each crew reply and compare the two assignments. Repeat muted and with captions off. Check the sounds independently of mission speed and skip the opening halfway through each line to listen for sound continuing after the cut.

## Unit introductions

The [twelve original scripts](../src/content/archiveFilms.ts) have one German sentence per shot. They describe the fictional miniatures and station roles. The lines also supply optional captions and the permanent transcript. Each [nine-second take](../src/voices/units/) is a single local mono MP3. The encoded length including padding is approximately 9.024 seconds. Playback and captions share the film clock. Revisiting a file leaves the player at the desk until they deliberately replay the introduction.

We made the recordings on 13 December 2026 using the same pinned model and configuration as the station voices above. Synthesize each line separately with a length scale of 0.98. Mix at 125, 3,125 and 6,125 ms at the native sample rate. Filter to 135–5,400 Hz, compress at a 0.11 threshold and a 2.2 ratio, add a faint 47 ms reflection and limit peaks at 0.88. Pad or trim to nine seconds and encode at 64 kbps. Check the decoded audio for long gaps, clipping and any line crossing its cut.

The [projector soundtrack](../src/presentation/archiveSound.ts) combines a four-second loop of filtered air, a low motor and a 24 Hz shutter. The original nine-second musical cue layers a sustained low D, a second line from A to B-flat and back, and five felt piano notes. Web Audio generates both layers locally. No recorded music or external sample library is required.

All twelve takes decoded locally, with a signal in all 36 speech windows and quiet space at each cut. A German listener still needs to check pronunciation, delivery and the balance with the music during playback. See the [listening pass](station-review.md#explore-the-collection).

## Bunker tutorial

The [lesson catalogue](../src/content/tutorialFilms.ts) supplies the fictional instructor's thirty lines, captions and transcripts. Each of the [ten recordings](../src/voices/tutorial/) lasts fifteen seconds on the [projector clock](../src/presentation/tutorialFilm.ts). The opening number fits inside the first half-second. The three lines start at 0.5, 5.5 and 10.5 seconds, leaving at least 200 ms of quiet before each cut.

On 18 December 2026 we used Node 26.14.0, Piper TTS 1.9.1, FFmpeg 9.1 and the [same German voice and credits](#source-and-production). To replace the recordings, put the pinned [ONNX model](https://huggingface.co/rhasspy/piper-voices/resolve/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx) and [adjacent JSON](https://huggingface.co/rhasspy/piper-voices/resolve/5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx.json) together outside the repository. Set `PIPER_MODEL` to the ONNX path. With Node 24 or newer and `piper`, `ffmpeg` and `ffprobe` on the path, run these commands from the project root.

```sh
node tools/tutorial-voices.mjs --model "$PIPER_MODEL"
for clip in src/voices/tutorial/*.mp3; do
  ffprobe -v error -show_streams "$clip"
done
npm run build && npm run test:browser -- tutorialVoices
```

The [generator](../tools/tutorial-voices.mjs) verifies both SHA-256 digests, synthesizes each line separately at length scale 0.98 with 80 ms between sentences, then applies the [unit film filters](#unit-introductions). If a take exceeds 4.3 seconds, shorten its script and run the generator again. Only the MP3 files ship. Building the game and running the [browser audio check](../tests/browser/tutorialVoices.spec.ts) need no synthesis tools.

FFprobe reported mono 64 kbps MP3 at 22,050 Hz and 15.024 seconds including padding for all ten films. FFmpeg decoded speech in all thirty windows with quiet tails and no clipping. A German listener still needs to check pronunciation and delivery, especially the call over the air warning, and compare the voice with the projector on laptop speakers.
