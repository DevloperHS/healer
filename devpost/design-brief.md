---
status: approved
---

# Design brief: HEALER

> Updated to describe HEALER as it was built. The original idea (an orb that floats in your room and counts down a focus session) is unchanged; what changed is the detail: a wordless start screen, softer colors for dark and bright rooms, real-clock timers, a settings gear, and recorded chants.

## The one spatial moment
I put the glasses on and sit down. A small, dim orb waits about 1 m in front of me, breathing slowly, with the word HEALER above it. Nothing plays and nothing asks for anything. 
When I'm ready I tap the orb. It wakes, grows and brightens, quiet music fades in, and I choose a chakra. 
Its color fills the orb and I hear a short preview of its chant. I set a timer, double-tap, and the chant and music carry me through the session while a faint progress line above the orb shows how much time is left. 
At the end the orb bursts into a few soft confetti pieces and a short round of applause fades away.

## Why it belongs on glasses
- Uses: draws in the world (the orb sits in your real space); leaves your body free (eyes up, hands resting, no screen to hold).
- Why it's better than the phone or laptop version: you look into your own room at a calm object that's part of the space, instead of down at a bright screen full of notifications. The sound comes from the orb itself.
- It also respects the room: the orb is translucent and pastel, so it blends into a dark room without glaring and still shows in a bright one.

## Product or overlay
- Type: product. The orb is the experience.
- What the real version would sense: nothing.
- Stand-in for the preview: none needed. "Focusing" on the orb is a pinch (a tap) on the orb.

## Where things live
- Where the user is looking during the main task: straight ahead at the orb, about 1 m away.
- Orb: anchored in front of the user at start, about 100 cm away and a little below eye level (about 20 cm below the preview camera). Diameter about 25 cm when awake. On the start screen it is smaller (about 72% size) and dimmer until the user taps it.
- Start screen (the only time it shows): the word HEALER above the orb, two thin ripples that spread out from the orb, and two small pill glyphs below it. One dot means tap and two dots mean double-tap, and they pulse in turn.
- Chakra name label: just below the orb, centered, white text. It shows the English name on the main line and the Sanskrit name in parentheses on a smaller line below it, e.g. "Root Chakra" over "(Muladhara)". It appears once the orb has woken.
- Arrow buttons (left / right): one on each side of the orb, about 4.5 cm out from its edge, at orb height. Frosted tiles with a white chevron, about 8 cm, big enough to pinch easily.
- Settings gear: a small frosted button at the top right of the view. Tapping it opens a menu bar along the top: "Glow" with Low, Med and High. The selected option is highlighted. The menu closes by tapping the gear again, or by itself after 5 s with no taps.
- Timer setup panel: appears above the orb, with four choices (5, 10, 25 and 30 minutes) and a tick (confirm) button.
- Progress bar: above the orb, in the same spot as the timer panel. A rounded rectangle with a white outline and a translucent white fill that shrinks as time runs out, about 30 cm wide and 4 cm tall. A thin leader line connects it down to the orb.
- Instruction text ("Tap once to set timer"): above the orb, in the same spot as the timer panel.
- Confetti: a soft, slow burst from around the orb at the end of the session.

## Visual style (from the learner's reference image)
Reference image: `devpost/style-reference.png`. It shows a frosted-glass AR label reading "Coolant goes here" with a leader line pointing down to the part. The arrows, the timer panel, the settings gear and menu, and the progress bar all use this look:
- Surface: frosted, translucent, pale grey-white fill, so the room shows through softly. Opacity is about 42%, raised from the original 25–35% as a contrast floor so the controls stay visible in a bright room.
- Edge: thin, brighter white outline with softly rounded corners.
- Text and icons: white, clean sans-serif, centered, with no shadow. The gear is a white eight-tooth cog drawn for this project.
- Progress bar: a white outline; the fill is a stronger translucent white, so it is easier to read than a faint one.
- Only the orb carries color. All other UI stays neutral white and frosted, so the orb stays the focus.
- The orb: a pastel, 60%-opaque sphere with a soft glowing halo behind it that is brightest at the rim and fades outward. It is see-through (the room shows faintly through it) and does not block the halo, so it reads as soft light, not a solid block. Its brightness has three levels (Low, Med, High) in the settings menu; Med is the default.
- The start screen is wordless apart from the name: no title card, no instructions. The ripples and glyphs do the explaining.

## Design guidelines applied
These come from the learner's six sources and from Snap's own Spectacles guidance (design in an "inverted" color space where white is brightest, opacity acts as brightness, and black cannot be drawn because it appears transparent). The Android XR pages and Meta's hands guide are the most current. The Google Glass principles and the HoloLens holographic frame page are older or device-specific, so only their general ideas are kept.
1. **Legibility on a see-through display:** text is white, well spaced and not thin. Avoid small type. (Android XR; Snap UI guidance)
2. **Keep the frost subtle but readable:** large bright surfaces glare and bleed ("halation") on additive displays. Panels stay small and low-opacity, with a contrast floor so they don't vanish in a bright room. (Android XR)
3. **Muted UI, one color:** saturated colors glare in a dark room and fade in a bright one. The UI is near-white, and the chakra colors are softened to pastel tints. Only the orb is colored. (Android XR; Snap)
4. **Calm ambient motion:** the orb breathes slowly (one cycle about every 7 s) with an eased curve. Highlights respond instantly on pinch. Everything that appears on its own fades in or out over 1–4 s. The confetti is slow and soft, and the applause fades out. (Android XR; Meta hands)
5. **Show it when needed, then recede:** keep content density low. Panels appear only for their step. While a session runs, the controls are hidden and the progress bar dims to a faint line, so the orb stands alone. Tapping the orb brings the bar back for 4 s. (Android AI glasses; Google Glass)
6. **World-anchored, attached to the object:** all UI is anchored to the orb in the room, never stuck to the head. The settings gear sits at the top of the view and is hidden while the timer panel uses that space. (Microsoft holographic frame)
7. **Comfortable hands:** a single core interaction (pinch), big forgiving targets, arms low, no time pressure. Every pinch gets a soft bubble-pop click, since there's no physical touch. (Meta hands)
8. **Gentle audio:** the music and chants stay at low volume so the user keeps awareness of their surroundings. Nothing plays at launch; the music fades in over 3 s after the user taps. (Android AI glasses)
9. **Settle-in moment:** the orb fades in and waits on the start screen. Nothing starts until the user taps, and the orb takes about 1.8 s to wake. (Microsoft holographic frame)

## Chakras, colors and sounds
Orb colors are softened pastel versions of the traditional hues (less glare in a dark room, still readable in a bright one).

| # | Chakra | Sanskrit | Orb color | Seed sound (bija) |
|---|---|---|---|---|
| 1 | Root | Muladhara | Soft coral red | LAM |
| 2 | Sacral | Svadhisthana | Soft orange | VAM |
| 3 | Solar Plexus | Manipura | Soft yellow | RAM |
| 4 | Heart | Anahata | Soft green | YAM |
| 5 | Throat | Vishuddha | Soft blue | HAM |
| 6 | Third Eye | Ajna | Soft indigo | OM |
| 7 | Crown | Sahasrara | Soft violet | AUM |

## Sound
- Chakra chants: one recorded chanted section per chakra, from a recording the project owner supplied and cut at the owner's timestamps (each about 5 minutes). When a chakra is selected, you hear an 8 s preview at a lower volume that fades out. The full chant starts only when the session starts, loops for the whole session, and stops when it finishes. The sound plays from the orb.
- Background music: a 15-minute healing meditation track, supplied by the project owner, looped seamlessly for longer sessions and kept at a low volume. It starts when the user taps the orb on the start screen, fading in over 3 s.
- Click sound: a soft bubble pop for every orb and button press (generated).
- End of session: a short round of applause, cut to about 6.5 s with a fade-out (supplied by the project owner).
- The generated nature layers (forest, water, fire crackle, birdsong) were dropped at the owner's request, since the recorded music replaces them.
- Sourcing and rights (as stated by the project owner): the chants and the background music are the owner's own work ("Meditative Mind"); the applause is from Pixabay and used under Pixabay's licence; the click sound is generated for this project. The builder did not independently verify these. Every file's origin is recorded in `devpost/audio-credits.md`.
- Size: the chants are re-encoded small (mono, 32 kbps) so the project stays well under Spectacles' 25 MB Lens limit. The audio slots are inputs on the audio controller, so any file can be swapped.

## Hands and input
- **Start screen:** tap the orb (a pinch): the orb wakes, the music fades in, and the arrows, gear and label appear.
- Left / right arrow buttons (pinch): go to the previous / next chakra. The orb's color and the name label change, and a short chant preview plays. It wraps around from Crown to Root.
- Tap the orb while choosing a chakra (pinch): picks that chakra and hides the arrows.
- Tap the orb once after a chakra is picked (pinch): the orb pushes back like a button press and the timer setup panel opens above it.
- Timer panel buttons (pinch): choose 5, 10, 25 or 30 minutes, then pinch the tick to confirm. The panel closes.
- Double tap the orb (two quick pinches, within about 0.5 s): if a timer is set, the session starts and the progress bar appears. If no timer is set, the instruction "Tap once to set timer" appears instead.
- While a session runs, tap the orb once: the progress bar brightens for about 4 s and then dims again.
- Settings gear (pinch): opens the Glow menu; pinch Low, Med or High to change the orb's brightness for your room.
- Targets are big and highlight when aimed at. Voice: none.

## When things show
- Start screen (name, ripples, glyphs, small waiting orb): shows when the Lens opens and waits for as long as the user likes; fades out when they tap the orb.
- Chakra picker (arrows + name label): shows after the orb wakes; the arrows hide once a chakra is picked. The name label stays under the orb.
- Settings gear: shows after the orb wakes and while a timer is set; hidden while the timer panel is open and while a session runs. Its menu shows only when opened.
- Timer setup panel: shows after one tap on the orb; hides after the tick is pinched.
- "Tap once to set timer" instruction: shows on a double tap with no timer set; hides after about 3 s or when the timer panel opens.
- Progress bar: shows when a session starts with a double tap, at full brightness for the first 5 s, then dims to a faint line. It hides when the session ends.
- Orb breathing: the orb breathes slowly (about one cycle every 7 s) throughout.
- Chant: a preview when a chakra is selected; the full loop during the session only.
- Confetti and applause: when the timer reaches zero.
- If something needs attention out of view: none. Everything stays around the orb.

## Timing
Timers follow the real wall clock (the system clock, `Date.now()`), not frame time, so a stalled or paused Lens cannot stretch a session and nothing can speed it up. A 5-minute timer is 300 s, 10 is 600 s, 25 is 1,500 s and 30 is 1,800 s, and the bar drains by exactly one over that length.

A fast demo clock (1 minute = 1 second) exists only for testing. It is off in the shipped scene (`demoMode` is false). The tests switch it on through a test hook, but it can never leak into real use: a test-set demo clock switches itself off after 90 s and whenever a session finishes, the tests also switch it off when they end, and every session start writes a line to the log saying which clock it uses (for example "5 min = 300 s on the real clock").

Checked against an independent clock: a real 5-minute session was sampled every 15 s, and the bar's drain matched Lens Studio's own host clock (see the test report, dc11).

## Done criteria
Each one can be checked in Lens Studio's preview. The test ids are the LEAF scenarios.
1. Clicking the right arrow changes the orb from red to orange and the label from "Root" to "Sacral". The left arrow goes back. Cycling past Crown wraps to Root. (dc1-arrows; dc1b with a real hand pinch)
2. Clicking the orb picks the shown chakra and hides the arrows. Clicking it again makes the orb push back and opens the timer panel above it with the timer options and a tick. (dc2)
3. Picking a time and clicking the tick closes the panel. Double-clicking the orb then shows the progress bar above the orb, and its fill visibly shrinks over time. (dc3)
4. Double-clicking the orb before a timer is set shows "Tap once to set timer" instead of the progress bar. (dc4)
5. When the timer reaches zero, confetti bursts around the orb and applause plays. (dc5; the test uses the demo clock so the session takes seconds)
6. The start screen waits with only the name and the tap and double-tap glyphs visible, with no controls, no music and no chant. A tap on the orb wakes it, fades the music in and brings in the controls. (dc9)
7. A 5-minute timer exists and runs 300 s. The chant preview plays on selection and the full chant only when the session starts. (dc6)
8. Every timer (5, 10, 25, 30 minutes) takes its full real length on the bar, and the bar follows the real clock. (dc8, with the wall clock skipped to just before the end of each timer)
9. During a session the bar dims to a faint line and the controls are hidden. A tap on the orb brings the bar back. The gear opens a Glow menu and the choice changes the orb's brightness. (dc7)

## Out of scope
- Eye-gaze or "look to select". Focusing on the orb is a pinch.
- Swipe gestures. Arrow buttons replace them.
- Voice commands.
- Saving sessions, history or settings between launches (the Glow level resets to Med each time).
- Pause / stop mid-session.
- Breathing guidance or health claims.

## Risks and open questions
- Audio rights: the chants and background music are the owner's own work ("Meditative Mind") and the applause is from Pixabay, so all of it can be used in the Lens and in a public demo video. The builder has not independently verified this; the owner should keep the original files and the Pixabay page for the applause to hand. The large source recordings stay out of the public repo. See `devpost/audio-credits.md`.
- Audio quality: nobody has listened to the final audio. The chakra cuts, the chant loop seam (it repeats about every 5 minutes on long sessions), the volume balance, and the 32 kbps chants all need a listen.
- Double tap: buildable from two standard pinches, and clickable in the preview, but on real glasses two quick pinches may be less reliable than one. Feel unproven.
- The start screen glyphs: whether people read one dot as tap and two as double-tap without any words is untested.
- Brightness on the real display: the pastel orb, the halo, the frosted controls and the Glow levels were judged only in the preview. How they look in a dark room and a bright room needs real glasses.
- Performance: the orb, halo and confetti add draw cost. Not measured on a device.
- Size: the project's assets are about 13.4 MB. The published Lens also includes the packages, and Spectacles' limit is 25 MB. The exported size is not checked.
- A full 30-minute session has not been run live. The tests prove each timer's length by skipping the clock.
- The Lens name in Lens Studio's project settings is set to HEALER, and the Lens icon is set: a crisp pastel blue orb with thin blue ripples (the start-screen ripples) on a pure white background, with no tint, mist, glow or shadow. It is a full square with no baked-in corners (1024 px). The file is `devpost/healer-icon.png`, and the script that draws it is `devpost/tools/make_icon.py`.

## Build notes for CLAD
- Built for SPECS and tested in Lens Studio's preview. A push to a Spectacles device was attempted; no device was connected, so nothing has run on the glasses.
- Uses Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Real-world scale in centimeters. Content stays inside the user's view during the main task.
- The display is additive: black renders as transparent. Nothing relies on black or very dark content to be seen.
- All ten LEAF scenarios (dc1, dc1b, dc2 to dc9) passed in the preview. The last full run came just before the HEALER wordmark was added; after that, dc1, dc1b, dc5 and dc9 were re-run.
- The first LEAF run after a preview refresh often times out; running it again passes. dc8 takes about a minute, and the test tool can report a timeout even though the scenario passes (check the log).
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.**
   - Logic proven (tests and preview show it working): the full flow from the start screen to the finish; the chakra, timer and progress behavior; each timer's real length; the gear and Glow menu; the music fade-in; the chant preview and loop starting at the right times.
   - Feel unproven (only real glasses can tell you): double-tap reliability, hand reach to the gear and arrows, how the orb and controls look in a dark or bright room, comfort over a long session, the sound itself, and frame rate.
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder, but leave out `devpost/audio-inbox/` (the large source recordings; only the derived audio files in `Assets/GeneratedSFX/` are needed). Details are on the hackathon site: https://learn-specs.devpost.com/resources
