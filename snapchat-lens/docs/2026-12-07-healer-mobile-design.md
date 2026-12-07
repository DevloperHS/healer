# HEALER Mobile: design spec (version 1)

Date: 2026-12-07
Branch: `feat/mobile-build`
Status: draft, waiting for review

## 1. Goal

Build HEALER as a real meditation product for phones: a calm, guided chakra meditation that anyone can open in Snapchat, with no glasses. It is built around the same idea (an orb, seven chants, a timer), designed from the start for a phone screen and touch.

HEALER Mobile is a standalone project. It has its own code, assets, tests and project file, and it shares nothing with any other Lens or project in this repository.

## 2. Decisions

| Topic | Decision |
|---|---|
| Platform | Snapchat Lens for phones, built in Lens Studio |
| Location | Its own Lens Studio project in `snapchat-lens/`, fully self-contained |
| Background | Calm full-screen scene, no camera view |
| Look | Dim room: warm dark brown, pastel orb, thin halo ring, frosted outlines |
| Controls | Tap the orb, double tap, and swipe |
| Features kept | Seven chakras with chant preview, 5/10/25/30 minute timers with a fading bar, confetti and applause ending, Glow setting |
| Screen off mid-session | Accept it; the session shows as finished on return |

## 3. Scope

### In scope for version 1
- The full flow: start screen, wake, choose chakra, set timer, run, finish.
- Touch input: tap, double tap, swipe left and right.
- Chant preview, full chant loop, background music, click, applause.
- Timer tied to the real clock.
- Glow menu (Low, Med, High) that changes scene and orb brightness.
- Lens name HEALER and the existing icon.

### Out of scope for version 1
- Camera or AR view behind the orb.
- Saving settings between sessions.
- Pause or stop during a session.
- Keeping audio playing when the screen locks.
- Publishing to the Snapchat Lens gallery.
- Any dependency on, or shared code with, another project in this repository.

## 4. Experience

1. **Start screen.** Dim scene, a small quiet orb, the HEALER wordmark above it, and two dot symbols below (one dot for a tap, two dots for a double tap). No other text. Nothing plays until the first tap.
2. **Wake.** A tap makes the orb grow smoothly, quiet music fades in, and the chakra arrows and gear appear.
3. **Choose.** Tap an arrow or swipe left and right to change chakra. The orb changes colour, the two-line label updates (for example "Root Chakra" and "(Muladhara)"), and a short chant preview plays.
4. **Timer.** A tap on the orb opens the timer panel. Pick 5, 10, 25 or 30 minutes and press the tick.
5. **Run.** A double tap on the orb begins. The full chant loops, the controls fade, and the progress bar becomes a faint line above the orb. A tap on the orb brightens the bar for a few seconds.
6. **Finish.** Soft confetti drifts out and applause fades away over 5 to 7 seconds.
7. **Glow.** A gear at the top opens Low, Med and High. Low is darkest, High is brightest.

## 5. Architecture

Each unit has one job and talks to the others through a small interface. Everything is written for the phone Lens and lives inside `snapchat-lens/`.

| Unit | Job |
|---|---|
| `HealerMobileMain` | Wires everything together, owns the session timer and the real-clock logic |
| `HealerState` | Pure state machine: Start, ChakraPicking, Picked, TimerPanelOpen, TimerSet, Running, Finished |
| `HealerChakras` | Names, Sanskrit names, colours and chant list for the seven chakras |
| `HealerTapDetector` | Pure tap and double-tap timing |
| `HealerTouchInput` | Turns screen touches into tap, double tap and swipe events |
| `HealerOrbController` | Orb, halo, breathing and wake animation in screen space |
| `HealerUI` | Start screen, arrows, timer panel, progress bar, Glow menu, labels |
| `HealerAudioController` | Chant preview, full chant, music fade-in, click, applause |
| `HealerConfetti` | End-of-session confetti |

Folder layout:

```
snapchat-lens/
├── docs/                  # this spec and later notes
├── Assets/
│   ├── Scripts/           # the units above
│   ├── Audio/             # this project's own chant, music, applause and click files
│   └── LeafTests/         # touch versions of the test scenarios
└── HealerMobile.esproj    # created in Lens Studio with the phone Lens target
```

The audio files belong to this project and are stored in `snapchat-lens/Assets/Audio/`. The total project size must stay well under Snapchat's Lens size limit.

## 6. Input

- `HealerTouchInput` receives screen touches and passes events to `HealerTapDetector` for single and double taps.
- A swipe is a horizontal drag of at least 60 pixels that ends within 400 ms. Swipe left goes to the next chakra and swipe right to the previous one. Swipes only count while choosing a chakra.
- A touch on a UI control (arrow, tick, gear, timer option) goes to that control and not to the orb.

## 7. Timer and screen-off behaviour

- The session end time is the start time plus the chosen length, read from the system clock, by design, so a long session stays accurate.
- The progress bar is drawn from the real clock on every frame.
- If the phone locks or Snapchat leaves the front, audio and animation may stop. When the Lens returns, it checks the clock: if the end time has passed, it goes straight to the finished state.
- The timer panel shows one short line reminding the user to keep the screen on. This is the only text outside the chakra labels, and the start screen stays wordless.

## 8. Glow

| Level | Effect |
|---|---|
| Low | Darkest scene, smaller halo |
| Med | Default |
| High | Brighter scene, stronger halo |

The setting is reset each time the Lens opens.

## 9. Error handling

- A missing audio file is logged once and skipped; the rest of the Lens keeps working.
- A touch during an animation is ignored until the animation ends, to avoid half-states.
- If the clock goes backward (for example a time change), the session ends instead of extending.

## 10. Testing

- **Logic tests.** Checks for the state machine, the chakra list and the tap and swipe timing, written for this project.
- **Touch scenarios.** LEAF scenarios adapted for touch, covering: start to wake, swipe through all seven chakras, timer selection, double tap to begin, all four timer lengths, the fading bar, finish, and the Glow menu.
- **Real clock.** A soak test comparing the bar against Lens Studio's own clock over a real 5 minute run.
- **On a phone.** Pair a phone with Lens Studio and run a full 5 minute session. This checks touch feel, sound and what happens when the screen locks.

## 11. Risks and things to verify during the build

- **Lens target.** The project must use a phone Lens target. Spectacles-only packages, such as the Interaction Kit and UI Kit, are not used; all input and UI are built with phone touch and screen-space components.
- **Screen lock behaviour.** The assumption that audio stops when the screen locks must be checked on a phone. If audio keeps playing, the "finished on return" case matters less.
- **Audio size.** The project's audio must fit the Lens size limit for phones. If it does not, the chants are re-encoded smaller.
- **Touch handling.** Swipe thresholds and double-tap timing need tuning on a real phone.

## 12. Done when

- The Lens opens in Lens Studio's phone preview and on a paired phone.
- A full session runs: start, wake, swipe through chakras, set a timer, double tap, finish with confetti and applause.
- All four timers match the real clock.
- The Glow levels visibly change the scene.
- The touch LEAF scenarios pass.
- The `snapchat-lens/` folder opens and runs on its own, with nothing from outside it.

## 13. Notes after the build

- The Lens Studio project lives in `snapchat-lens/HealerMobile/`; the folder layout in section 5 reflects `snapchat-lens/HealerMobile/Assets/...`.
- The in-preview self-test (`HealerSelfTest.ts`) replaced the LEAF scenarios, because LEAF is built for Spectacles.
- The real-phone test was skipped by the owner, so the phone checks in `docs/test-report.md` remain unticked and phone behaviour (touch feel, audio, screen lock, Snapchat bar overlap, size limit) is unverified.

## 14. Version 1.1: match the glasses look

Decided 2026-12-07 after reviewing the submitted demo video. The phone Lens should read as the same product as the glasses Lens. Function is unchanged; only the look and the controls' layout change.

### Background
- The live back camera shows behind the orb, darkened by an overlay so the orb and text stay readable. It plays the part the real room plays on the glasses.
- The Lens opens on the back camera (`activationCamera: Back`).
- The overlay's darkness is the Glow setting: Low is darkest, High is lightest (the existing Glow levels, mapped to overlay opacity).
- If the camera is unavailable the overlay shows over the dark brown it has now.

### Orb
- Larger (about 60 percent of the screen width once awake), translucent, with a soft bright rim and a soft glow; the thin halo ring stays around it on the start screen.

### Controls
- Arrows: rounded-square, white-outlined, frosted buttons on either side of the orb, with a chevron inside.
- Label: two lines under the orb, larger, white (name on the first line, Sanskrit name on the second).
- Gear: top left, clear of Snapchat's own buttons at the top right. The Glow menu is one horizontal bar next to it reading `Glow`, `Low`, `Med`, `High`.
- Timer panel: a rounded outlined panel above the orb holding four pills reading `5 min`, `10 min`, `25 min`, `30 min` and a tick, joined to the orb by a thin vertical line. The chosen length is filled grey. The one keep-screen-on line sits under the panel.
- Progress bar: a wide rounded track above the orb, joined to it by the same thin line, with a fill that drains as time passes. It is faint until the orb is tapped, then brightens for a few seconds.
- Start screen: unchanged in content (HEALER, one-dot and two-dot pills), with the thin ring around the dim orb.

### Not changing
- All logic, the state machine, touch handling, audio and timers.
- `HealerUI`'s public interface (`showStart`, `showPicking`, `setLabel`, `showPicked`, `showTimerPanel`, `hideTimerPanel`, `showRunning`, `setProgress`, `peekBar`, `showFinished`, `onArrow`, `onTimerPick`, `onTimerConfirm`, `onGlow`, `isAnimating`).

### Done when
- Side by side with the video's viewer frames (start, picking, timer, running, Glow), the phone screenshots show the same layout and style.
- The camera view appears behind the orb in the preview and the overlay follows the Glow levels.
- The 34 logic tests and the in-preview self-test still pass.

## 15. Version 1.2: closer to the video, and a start that comes to life

Decided 2026-12-07 after comparing the phone preview with the demo video.

### Look tweaks
- Label: smaller. Line 1 about 60 percent of its current size, line 2 about 60 percent of line 1, white and quiet.
- Orb: awake orb about 36 percent of the screen height (it was about 31 percent).
- Arrows: hidden while the Glow bar is open and shown again when it closes.
- Start screen: the HEALER wordmark and the one-dot and two-dot pills are smaller, as in the video.
- Orb body: a little more solid in the middle (centre alpha about 0.6) so the camera shows through less; the soft bright rim stays.

### Start-up animation (matches the glasses video)
- On Lens start everything is invisible. The orb fades in first and the screen comes to life over about 1.75 seconds: orb, then the one-dot and two-dot pills, then the HEALER wordmark, each fading in slightly after the one before.
- Two thin rings then ripple outward from the orb on a slow loop (4.6 seconds per cycle, the second ring half a cycle behind), growing from about 0.88 to 1.38 times the orb size and fading in and out. The orb breathes gently while it waits.
- The dots take turns pulsing: the single dot first, then the two dots together.
- Touches during the fade-in are ignored; a tap after it wakes the orb as before.
- When the orb is tapped, the start screen fades out smoothly instead of disappearing at once.

## 16. Version 1.3: Evening Room background

Decided 2026-12-07.

- The background is a still picture of the Evening Room, the same room as in the glasses demo video. It is a portrait crop of Lens Studio's built-in Spectacles preview environment, saved as `Assets/Images/room.jpg` (720 x 1280).
- It replaces the live camera view from section 14. The Lens no longer uses the camera: the default Camera Object is disabled and `activationCamera` is back to `Front`.
- The picture is a full-screen `RoomBg` image (own material, Fill stretch so it covers the screen without distortion) behind the dim overlay and the UI.
- The dim overlay still follows the Glow level, with new values for the already dim picture: Low 0.65, Med 0.45, High 0.25 (was 0.775, 0.625, 0.475). Logic is unchanged.
- Open question: the right to ship the room picture inside a published Lens comes from Snap's Lens Studio environment and is not confirmed.
- The awake orb sits just above the coffee table and never covers it, including while pulsing (centre 0.397 of the screen height from the top, diameter 0.30; the small start orb keeps its place and wake lifts it).
