# LEAF test report: HEALER (final run)

Lens Studio 5.25.1, Interactive Preview (SPECS 27, Preview 1 panel), no device. Leaf 4.0.1, InteractionKit 4.0.0. LeafIndex attached to scene object "LeafIndex"; project saved via project.save().

Run 3 (final): against the finished app (FocusOrbRoot lowered 10 cm, non-intangible button colliders with TargetingMode.All, bigger text, 72 confetti pieces, audio fix). No workarounds. Preview 1 resumed and refreshed (waitForReady), then six scenarios run serially: **6 of 6 PASS** (five criteria plus one extra hand-pinch scenario for criterion 1).

## Results

| # | Criterion | Scenario id | Result | Evidence (Lens log) |
|---|---|---|---|---|
| 1 | Right arrow Root->Sacral (red->orange), left goes back, wrap past Crown | dc1-arrows | PASS | Real clicks via DefaultLeafInteractor. `chakra=Sacral color=(1.00,0.50,0.05) label=Sacral · Svadhisthana`; left: `chakra=Root color=(1.00,0.10,0.10) label=Root · Muladhara`; 7 right clicks gave `sawCrown=true` and return to Root; left from Root gives Crown |
| 1b | Same, via a simulated hand pinch (extra) | dc1b-arrows-hand-pinch | PASS | `LeafHandInteractor.get("right").trigger(...)`: right pinch `completed=true after 2864ms chakra=Sacral`; left pinch `completed=true chakra=Root` |
| 2 | Orb click picks + hides arrows; 2nd click pushes orb back and opens timer panel above with 10/25/30 + tick | dc2-pick-and-timer-panel | PASS | After 1st `phase=Picked arrows=false panel=false`; after 2nd `phase=TimerPanelOpen panel=true`; TimerOption10/25/30 and TimerConfirmButton enabled; `panelY=2.5 orbY=-20.0` (panel above orb); orb local z during click min -101.98, max -100.00 (about 2 cm push-back, asserted) |
| 3 | Pick time + tick closes panel; double click shows progress bar above orb; fill shrinks | dc3-timer-run-progress | PASS | `minutes=10`; `phase=TimerSet panel=false`; two real Orb clicks (651 ms) -> `tap=double`, `phase=Running`; `barY=-0.5 orbY=-20.0` (bar above orb); progress 0.922 -> 0.620 in 3 s, Fill world x -1.12 -> -5.47. Uses the app's default demo seconds (no override) |
| 4 | Double click before a timer is set shows "Tap once to set timer", no bar | dc4-double-tap-no-timer | PASS | Two real Orb clicks (481 ms): `tap=double`, `instruction=true progress=false panel=false text="Tap once to set timer"` |
| 5 | Timer reaches zero: confetti + clap | dc5-finish-confetti-clap | PASS | Default demo seconds, 10-min timer: `phase=Running` -> `Finished` -> `session finished`; `confetti 0 -> 1 clap 0 -> 1`; progress hidden; phase back to Picked (about 17 s) |

## Log check (all runs in this session)

- "Audio player is not enabled": 0. "[FocusOrb] audio warning": 0. UpdateDispatcher errors: 0. Error-level lines from Preview 1: 0. Clicks that hung past 1.5 s: 0.
- Assertions are relative, not tied to the old layout: panel/bar y are compared with the orb's y (`panelY > orbY`, `barY > orbY`); the printed values just show the new layout (orb -20, panel 2.5, bar -0.5). No test hard-codes old y values (checked by grep for 17.5, 14.5, -10). The only absolute expectations are chakra names, label text, selected minutes (10), phase names and the instruction string.

## Hand-pinch path (dc1b)

LEAF can drive a simulated hand through InteractionKit targeting: `LeafHandInteractor.get("right").trigger(interactable)`. It works for both arrows against the new colliders. The first pinch took about 2.9 s (the hand has to be placed and pinched), so any timing-sensitive step (the 0.5 s double tap) was not done with the hand. dc2 to dc5 still use DefaultLeafInteractor. The hand path was only added for the arrows (dc1), as requested.

## What the tests do not cover

- No pixel or visual checks. Orb colour is read from `focusOrbTest.getOrbColor()` and compared by threshold (red r>0.9 g<0.35; orange g 0.4-0.75), not exact RGB or rendered colour. Label text comes from the Text component. Visibility comes from script getters and `isEnabledInHierarchy`. Fade-in, frosted look, leader line, text size and whether the panel is actually inside the camera frustum are not checked ("above the orb" is a world-y comparison).
- Only criterion 1 has a hand-pinch scenario. Orb clicks, pills, tick and the double taps are driven by DefaultLeafInteractor triggers, which do not use SIK hand targeting. No IK reach scenario; no device run.
- The 0.5 s double-tap window is tight for real hardware and for the preview pinch tool; this feels unproven. My double clicks (651 and 481 ms measured over both clicks including click latency) only landed inside the window because LEAF triggers are fast and scripted. A real or slow hand double pinch may not.
- DC1: the label has two lines, "Root Chakra" and "(Muladhara)" (the test reads the main line); the test checks it contains the English name rather than equalling "Root".
- DC2: push-back is detected by per-frame sampling of the orb's z, not visually. The 0.8 s gap before the second click lets the deferred single tap resolve.
- DC3: "fill visibly shrinks" is shown by progress value and Fill position over 3 s, not a screenshot.
- DC4: the instruction's roughly 3 s auto-hide is not tested.
- DC5: "clap plays" is inferred from `getClapPlayCount()` (incremented before `play()`), not audible. Confetti is inferred from `getConfettiBurstCount()`; the 72 pieces, their tint, spread around the orb and fade are not checked. Real-minute sessions were not run.
- Only the Preview 1 panel in this editor was exercised.

## Files created

All under `C:/Users/asus/Documents/hackathon/specs-hackathon/specs/`:
- `Assets/LeafTests/LeafIndex.ts`
- `Assets/LeafTests/FocusOrbLeafCommon.ts`
- `Assets/LeafTests/FocusOrbDC1Arrows.ts`, `FocusOrbDC1HandPinch.ts`, `FocusOrbDC2PickAndPanel.ts`, `FocusOrbDC3TimerRun.ts`, `FocusOrbDC4NoTimer.ts`, `FocusOrbDC5Finish.ts`
- `devpost/leaf-test-report.md`
- Installed `Leaf.lspkg` 4.0.1; scene objects "LeafIndex" and the plugin's "LEAF Plugin Bridge"; a `leaf_plugin_settings.json` line in `.gitignore` added by the LEAF plugin.
- No `Assets/Scripts/*` file or other scene object was edited.

## Notes for rerunning

LEAF list/run calls time out unless Preview 1 is resumed; after each recompile it needs PreviewPanelTool resume + refresh (`waitForReady`). Run scenarios serially.

## Later additions (after the first five criteria)

All of these pass in Interactive Preview. None has run on glasses.

| Scenario id | What it proves |
|---|---|
| dc6-real-5min-chant-preview | A 5-minute timer is 300 s on the real clock; the chant preview plays on selection and the full chant only when the session starts; the bar follows a 120 s clock skip and a skip past the end finishes the session. |
| dc7-dim-progress-and-glow | The gear opens the Glow menu and Low/Med/High change the orb's brightness; the menu closes by itself after 5 s; during a session the bar dims to a faint line, a tap on the orb brings it back, and the gear is hidden. |
| dc8-all-timers-real-length | 5, 10, 25 and 30 minutes each last their full real length: 300, 600, 1500 and 1800 s, drain rate exactly 1/length per second, and the session finishes when the real clock reaches the length (the clock is skipped to 6 s before the end of each). |
| dc9-start-screen | The start screen waits with only the name and the tap glyphs; a tap wakes the orb, fades the music in and brings in the controls. |
| dc10-smooth-wake | The orb never jumps: biggest frame-to-frame size change 0.21 (it was 2.2 before the audio was preloaded). |
| dc11-real-clock-soak | A real 5-minute session on the real clock, sampled every 15 s for 150 s against Lens Studio's host timestamps: the log stamps of the first and last samples are 150.145 s apart and the bar moved from 0.9976 to 0.4971, which is 150.15 s of a 300 s timer. |

Demo clock safety: the tests that use the fast demo clock (dc3, dc5, dc7) switch it off when they end (the log shows "demo clock active=false" after each), a test-set demo clock also expires by itself after 90 s and resets when a session finishes, and every session start logs which clock it uses.
