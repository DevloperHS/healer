# Audio credits

Every audio file in the HEALER Lens, with its source and license.
All audio slots are `@input` fields on `FocusOrbAudioController`, so any file can be swapped in the Inspector.

## Licence summary (as stated by the project owner)

| Audio | Used for | Origin and licence |
|---|---|---|
| Chakra chants (`ChakraFull1Root.mp3` to `ChakraFull7Crown.mp3`) | The chant for each chakra | "Meditative Mind", the project owner's own work |
| `BackgroundMusic_Healing.mp3` | Background music | "Meditative Mind", the project owner's own work |
| `Applause.mp3` | End-of-session applause | Pixabay (Pixabay licence) |
| `BubblePop.wav` | Click sound | Generated for this project (original) |

The builder has not independently verified these origins and licences; they are recorded as the owner stated them.

## Generated audio

Only the click sound is generated now. It was made locally by algorithmic synthesis (a Node script, no samples, no third-party audio), so it is original with no third-party license obligations. The earlier generated hums, music bed, chime and clap were deleted because they were replaced by user-supplied files.

| File | What it is | Source | License |
|---|---|---|---|
| `Assets/GeneratedSFX/BubblePop.wav` | Bubble pop click sound (rising sine glide plus a small blip), used for every orb and button click | Generated locally | Original |

The generator script is `devpost/audio-tools/gen_bubble_pop.js` (run from the project root with `node devpost/audio-tools/gen_bubble_pop.js`).

## Chanted voice (user-supplied)

`FocusOrbAudioController.chakraTones` points at seven files, each the ENTIRE chakra section of one user-supplied recording, cut at the section start/end timestamps given by the project owner. Each file loops for the whole session via `play(-1)` (a 5 minute section plays about twice in a 10 minute session). Format: mono, 22.05 kHz, MP3 32 kbps (re-encoded from the source to keep the Lens under the 25 MB Spectacles limit; about 1.2 MB each), 100 ms fade in and 150 ms fade out only (no crossfade, no shortening), peak about -10 dBFS.

| File | Section cut from source (mm:ss) | Seed syllable |
|---|---|---|
| `Assets/GeneratedSFX/ChakraFull1Root.mp3` | 00:00 to 05:12 (312 s) | LAM |
| `Assets/GeneratedSFX/ChakraFull2Sacral.mp3` | 05:12 to 10:04 (292 s) | VAM |
| `Assets/GeneratedSFX/ChakraFull3SolarPlexus.mp3` | 10:04 to 15:04 (300 s) | RAM |
| `Assets/GeneratedSFX/ChakraFull4Heart.mp3` | 15:04 to 20:15 (311 s) | YAM |
| `Assets/GeneratedSFX/ChakraFull5Throat.mp3` | 20:15 to 25:05 (290 s) | HAM |
| `Assets/GeneratedSFX/ChakraFull6ThirdEye.mp3` | 25:05 to 30:01 (296 s) | OM |
| `Assets/GeneratedSFX/ChakraFull7Crown.mp3` | 30:01 to 35:17 (end, 316.4 s) | AUM |

- Source: the user-supplied file `7 Chakras Mantra Chanting Meditation LAM VAM RAM YAM HAM OM AUM 48KBPS.mp3` (35:17, MP3 44.1 kHz stereo), kept in `devpost/audio-inbox/`.
- Origin and licence: "Meditative Mind", the project owner's own work, as stated by the owner (the builder has not independently verified this).
- Not verified by ear: that each section starts and ends on the intended syllable. The owner must listen.

## End-of-session applause (user-supplied)

`FocusOrbAudioController.clap` points at `Assets/GeneratedSFX/Applause.mp3`, cut from the user-supplied file `vvqne-applause-383901.mp3` (26.2 s original, kept in `devpost/audio-inbox/`). Cut: the first 6.5 s, 0.1 s fade in, fade out over the last 2.5 s (from 4.0 s), stereo, 44.1 kHz, MP3 128 kbps (about 105 KB). It replaces the generated `Clap.wav`, which was deleted. Origin and licence: Pixabay, as stated by the project owner (the file name matches Pixabay's sound-effect naming). Used under Pixabay's licence for free audio (summary: https://pixabay.com/service/license-summary/); the builder has not independently verified this. Fade checked by level (about -23 dB at the start, about -33 dB in the last second); not heard by ear.

## Background music (user-supplied)

`FocusOrbAudioController.backgroundMusic` points at `Assets/GeneratedSFX/BackgroundMusic_Healing.mp3`.

- Cut from the user-supplied file `15 Minute Healing Meditation Music • Sound Healing For Deep Relaxation & Stress Relief 128KBPS.mp3` (15:15), kept in `devpost/audio-inbox/`.
- Processing: leading silence (first 0.45 s) and tail silence trimmed (audio ends at 910.2 s), then a 4 s equal-power crossfade of the end into the start so the loop wrap is seamless. Result: mono, 44.1 kHz, MP3 40 kbps (re-encoded from the 64 kbps stereo loop to save size, level kept), about 905.75 s (15:06), about 4.5 MB. Level-matched (one gain step, -5.5 dB) so it sits under the chants. The generated nature ambience (forest, stream, fire crackle, birdsong) was removed at the project owner's request; this music is the only background layer.
- Loops via `play(-1)` for any session length (10/25/30 minutes).
- Origin and licence: "Meditative Mind", the project owner's own work, as stated by the owner (the builder has not independently verified this).
- Not verified by ear: the loop wrap at about 15 minutes. The owner must listen.

Note: both large source files in `devpost/audio-inbox/` (the roughly 47 MB chant file and the roughly 21.5 MB music file) must NOT be committed to the public repo. Only the derived files (`ChakraFull*.mp3` and `BackgroundMusic_Healing.mp3`) are used.

## Voices

The chakra chants are a recording of a person's voice from a user-supplied audio file (see 'Chanted voice (user-supplied)' above; "Meditative Mind", the project owner's own work). No other recordings of people are used.
