# HEALER Mobile: design spec (version 1)

Date: 2026-12-07
Branch: `feat/mobile-build`
Status: draft, waiting for review

## 1. Goal

Build HEALER as a real meditation product for phones: a calm, guided chakra meditation that anyone can open in Snapchat, with no glasses. It keeps the idea of the Spectacles Lens (an orb, seven chants, a timer) and is redesigned for a phone screen and touch.

The Spectacles Lens in `Assets/` is the hackathon submission and is not changed by this work.

## 2. Decisions

| Topic | Decision |
|---|---|
| Platform | Snapchat Lens for phones, built in Lens Studio |
| Location | New Lens Studio project in `mobile/`, separate from the glasses project |
| Background | Calm full-screen scene, no camera view |
| Look | Dim room: warm dark brown, pastel orb, thin halo ring, frosted outlines |
| Controls | Same gestures as the glasses, plus swipe |
| Features kept | Seven chakras with chant preview, 5/10/25/30 minute timers with a fading bar, confetti and applause ending, Glow setting |
| Reuse | Copy the parts that do not depend on glasses; rewrite orb scene, input and screen UI |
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
- Any change to the glasses project.

## 4. Experience

1. **Start screen.** Dim scene, a small quiet orb, the HEALER wordmark above it, and two dot symbols below (one dot for a tap, two dots for a double tap). No other text. Nothing plays until the first tap.
2. **Wake.** A tap makes the orb grow smoothly, quiet music fades in, and the chakra arrows and gear appear.
3. **Choose.** Tap an arrow or swipe left and right to change chakra. The orb changes colour, the two-line label updates (for example "Root Chakra" and "(Muladhara)"), and a short chant preview plays.
4. **Timer.** A tap on the orb opens the timer panel. Pick 5, 10, 25 or 30 minutes and press the tick.
5. **Run.** A double tap on the orb begins. The full chant loops, the controls fade, and the progress bar becomes a faint line above the orb. A tap on the orb brightens the bar for a few seconds.
6. **Finish.** Soft confetti drifts out and applause fades away over 5 to 7 seconds.
7. **Glow.** A gear at the top opens Low, Med and High. Low is darkest, High is brightest.

## 5. Architecture

Each unit has one job and talks to the others through a small interface, as in the glasses project.

| Unit | Job | Source |
|---|---|---|
| `HealerMobileMain` | Wires everything together, owns the session timer and the real-clock logic | Adapted from `FocusOrbMain.ts` |
| `HealerState` | Pure state machine: Start, ChakraPicking, Picked, TimerPanelOpen, TimerSet, Running, Finished | Copied from `FocusOrbState.ts` |
| `HealerChakras` | Names, Sanskrit names, colours and chant list for the seven chakras | Copied from `FocusOrbChakras.ts` |
| `HealerTapDetector` | Pure tap and double-tap timing | Copied from `FocusOrbTapDetector.ts` |
| `HealerTouchInput` | Turns screen touches into tap, double tap and swipe events | New |
| `HealerOrbController` | Orb, halo, breathing, wake animation | Adapted; scaled for a screen-space orb |
| `HealerUI` | Start screen, arrows, timer panel, progress bar, Glow menu, labels | Rewritten for screen-space UI and touch |
| `HealerAudioController` | Chant preview, full chant, music fade-in, click, applause | Adapted from `FocusOrbAudioController.ts` |
| `HealerConfetti` | End-of-session confetti | Adapted from `FocusOrbConfetti.ts` |

Folder layout:

```
mobile/
├── docs/                  # this spec and later notes
├── Assets/
│   ├── Scripts/           # the units above
│   ├── Audio/             # copies of the derived chant, music, applause and click files
│   └── LeafTests/         # touch versions of the test scenarios
└── HealerMobile.esproj    # created in Lens Studio with the phone Lens target
```

Audio files are copied from `Assets/GeneratedSFX/`. The total project size must stay well under Snapchat's Lens size limit.

## 6. Input

- `HealerTouchInput` receives screen touches and passes events to `HealerTapDetector` for single and double taps.
- A swipe is a horizontal drag of at least 60 pixels that ends within 400 ms. Swipe left goes to the next chakra and swipe right to the previous one. Swipes only count while choosing a chakra.
- A touch on a UI control (arrow, tick, gear, timer option) goes to that control and not to the orb.

## 7. Timer and screen-off behaviour

- The session end time is the start time plus the chosen length, read from the system clock, as in the glasses Lens.
- The progress bar is drawn from the real clock on every frame.
- If the phone locks or Snapchat leaves the front, audio and animation may stop. When the Lens returns, it checks the clock: if the end time has passed, it goes straight to the finished state.
- The timer panel shows one short line reminding the user to keep the screen on. This is the only text added beyond the glasses design, and the start screen stays wordless.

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

- **Logic tests.** Reuse the state, chakra and tap-timing checks from the glasses project, since those units are copied unchanged.
- **Touch scenarios.** LEAF scenarios adapted for touch, covering: start to wake, swipe through all seven chakras, timer selection, double tap to begin, all four timer lengths, the fading bar, finish, and the Glow menu.
- **Real clock.** A soak test comparing the bar against Lens Studio's own clock, as dc11 does for the glasses.
- **On a phone.** Pair a phone with Lens Studio and run a full 5 minute session. This checks touch feel, sound and what happens when the screen locks.

## 11. Risks and things to verify during the build

- **Lens target.** The existing project targets Spectacles and uses the Spectacles Interaction Kit. The new project must use a phone Lens target. The Interaction Kit and UI Kit may not work there, which is why the UI is rewritten.
- **Screen lock behaviour.** The assumption that audio stops when the screen locks must be checked on a phone. If audio keeps playing, the "finished on return" case matters less.
- **Audio size.** The copied audio must fit the Lens size limit for phones. If it does not, the chants are re-encoded smaller.
- **Touch handling.** Swipe thresholds and double-tap timing need tuning on a real phone.

## 12. Done when

- The Lens opens in Lens Studio's phone preview and on a paired phone.
- A full session runs: start, wake, swipe through chakras, set a timer, double tap, finish with confetti and applause.
- All four timers match the real clock.
- The Glow levels visibly change the scene.
- The touch LEAF scenarios pass.
- The glasses project is unchanged.
