# HEALER Mobile v1.1 (glasses look) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle HEALER Mobile so it matches the look of the submitted glasses demo video, with the live back camera dimmed behind the orb, as specified in section 14 of `snapchat-lens/docs/2026-12-07-healer-mobile-design.md`.

**Architecture:** No logic changes. The work is new image assets (generated with the existing Python script), scene changes in the Lens Studio project, and layout and visual changes inside `HealerUI`, `HealerOrbController` and the scene. `HealerUI`'s public interface and every logic file stay exactly as they are.

**Tech Stack:** Lens Studio 5.25 (phone Lens target), TypeScript, Python with Pillow, Node 24 test runner (existing 34 logic tests).

## Global Constraints

- Everything stays inside `snapchat-lens/`; nothing is shared with the glasses project.
- `HealerUI` public interface is unchanged: `showStart`, `showPicking(label)`, `setLabel(label)`, `showPicked`, `showTimerPanel(selected)`, `hideTimerPanel`, `showRunning`, `setProgress(fraction)`, `peekBar`, `showFinished`, `onArrow`, `onTimerPick`, `onTimerConfirm`, `onGlow`, `isAnimating`.
- Logic files in `Assets/Scripts/logic/` are not edited; `npm test` must keep passing (34 tests).
- The start screen stays wordless apart from HEALER; the only other added text is the one keep-screen-on line under the timer panel.
- Sentence case; timer pills read exactly `5 min`, `10 min`, `25 min`, `30 min`; Glow bar reads `Glow`, `Low`, `Med`, `High`; label format `English + " Chakra"` on line 1 and `(Sanskrit)` on line 2.
- Gear sits top left; Glow defaults to Med at Lens start.
- Reference look: the phone screenshots must be compared with the viewer frames of `devpost/video/healer-demo.mp4` (start 16 s, picking 26 s, timer 70 s, running 84 s, Glow 122 s).
- One material per image whose colour or alpha a script changes. Verify every Lens API name against the project's `Support/StudioLib.d.ts`; do not guess.
- Commits carry no co-author or tool lines and stage only explicit paths; never stage Lens Studio's `AGENTS.md`, `.clad`, `.codex`, `.cursor`, `.vscode`, `.gitattributes`, `.gitignore`, root project files, or `snapchat-lens/HealerMobile/Packages/`.
- Paths below are relative to the repository root; the Lens Studio project is `snapchat-lens/HealerMobile/`.

---

### Task 1: Camera background, dim overlay and the translucent orb

**Files:**
- Modify: `snapchat-lens/tools/make_assets.py` (new orb and rim images)
- Create: `snapchat-lens/HealerMobile/Assets/Images/orb.png`, `orb_rim.png` (regenerated or new)
- Modify: `snapchat-lens/HealerMobile/Assets/Scripts/HealerOrbController.ts`
- Modify: `snapchat-lens/HealerMobile/Assets/Scene.scene`, `snapchat-lens/HealerMobile/HealerMobile.esproj`

**Interfaces:**
- Consumes: `GLOW`, `GlowLevel` (logic folder, unchanged).
- Produces: `HealerOrbController` keeps `setColor`, `wake`, `isAnimating`, `applyGlow`, `pulse`, `hitTest`. `applyGlow` now sets the dim overlay's opacity instead of a solid room colour: Low 0.78, Med 0.62, High 0.45 (derive from `GLOW.sceneBrightness` as `overlayAlpha = 1.05 - 0.5 * sceneBrightness`, clamped to 0.4 to 0.85, which gives about 0.78, 0.62, 0.47).

- [ ] **Step 1: Re-enable the camera feed.** In the scene, re-enable the default `Camera Object` (disabled in an earlier task) so the device camera renders behind the UI camera, or add a camera-texture Image at the back of the hierarchy using `Device Camera Texture`. Keep the orthographic UI camera on top. Set the Lens to open on the back camera: in project settings set `activationCamera` to Back (read it back to confirm in `HealerMobile.esproj`).

- [ ] **Step 2: Turn `Room` into a dim overlay.** Keep the `Room` full-screen Image but make it black with alpha from `applyGlow` (so the camera shows through darkened). Keep the dark brown colour as the Room's fallback look when no camera is available (alpha 1 behind a disabled camera is not needed; the overlay simply stays semi-transparent over black).

- [ ] **Step 3: New orb art.** In `make_assets.py`, change `orb.png` to a translucent body (centre alpha about 0.45 rising to about 0.8 at the rim, with a soft inner falloff) and add `orb_rim.png`, a thin bright ring just inside the edge with a soft outer glow. Run `python snapchat-lens/tools/make_assets.py` and open both images to check them.

- [ ] **Step 4: Bigger orb.** In the scene, make the awake orb about 60 percent of the screen width and add `orb_rim.png` as a child Image (own material) tinted like the orb. Update `HealerOrbController.paint()` to tint the rim, keep the existing halo ring on the start screen, and update `orbRadiusNorm` so `hitTest` matches the larger drawn orb (check by printing a hit at the orb edge and just outside).

- [ ] **Step 5: Recompile and check.** Run `RecompileTypeScriptTool` (expect no errors), run the visible Preview 1, capture a screenshot and compare with the video's start frame (16 s) and picking frame (26 s). Expect a dimmed live view behind a larger glowing orb. Click through Glow Low, Med, High and confirm the overlay darkness changes in that order.

- [ ] **Step 6: Run the checks and commit.**

Run: `cd snapchat-lens && npm test` (expect 34 passing); run the in-preview self-test (`HealerSelfTest` `autoRun` on, expect 9 PASSED, then off).

```bash
git add snapchat-lens/tools/make_assets.py snapchat-lens/HealerMobile/Assets/Images snapchat-lens/HealerMobile/Assets/Scripts/HealerOrbController.ts snapchat-lens/HealerMobile/Assets/Scripts/HealerOrbController.ts.meta snapchat-lens/HealerMobile/Assets/Scene.scene snapchat-lens/HealerMobile/HealerMobile.esproj
git commit -m "Show the dimmed camera behind a larger translucent orb"
```

---

### Task 2: Controls restyle (arrows, label, gear and Glow bar)

**Files:**
- Modify: `snapchat-lens/tools/make_assets.py`, `snapchat-lens/HealerMobile/Assets/Images/` (rounded-square button and Glow bar images)
- Modify: `snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts`
- Modify: `snapchat-lens/HealerMobile/Assets/Scene.scene`

**Interfaces:**
- Consumes: the `HealerUI` interface from the Global Constraints (unchanged).
- Produces: the same interface, with new on-screen objects behind it: `ArrowLeft`/`ArrowRight` (button.png frames with a chevron), `Label` (larger text), `Gear` (top left), `GlowBar` (horizontal outlined bar holding the word `Glow`, then `Low`, `Med`, `High` pills, shown to the right of the gear when the gear is tapped).

- [ ] **Step 1: New images.** Add to `make_assets.py` a rounded-square outlined button (`button.png`, 512 by 512, radius about 110, white outline 14 px, transparent fill) and a wide outlined bar (`bar_outline.png`, 4:1, fully rounded). Run the script and open the images.

- [ ] **Step 2: Rebuild the arrow buttons.** Replace the pill-shaped arrow frames with `button.png` frames (each with its own material) beside the orb, with the chevron inside, sized to about 15 percent of the screen width. Keep the existing `InteractionComponent` taps and the `onArrow` wiring.

- [ ] **Step 3: Larger label.** Enlarge the label text so the first line is about 1.6 times the current size and the second line about 1.2 times, white at full opacity for line 1 and about 0.75 for line 2, centred under the orb with enough gap not to overlap it.

- [ ] **Step 4: Gear and Glow bar.** Move the gear to the top left. Replace the vertical Glow list with one horizontal outlined bar to the right of the gear containing the text `Glow` followed by pills `Low`, `Med`, `High`; the bar is hidden until the gear is tapped and hides again after a choice. Keep `onGlow` wiring. Show the current level pill filled grey.

- [ ] **Step 5: Check.** Recompile (no errors), run Preview 1, capture picking and Glow-open screenshots and compare them with the video's 26 s and 122 s frames. Nothing overlaps, text reads on a dimmed camera view, the controls sit clear of the top-right corner.

- [ ] **Step 6: Run the checks and commit.**

Run: `cd snapchat-lens && npm test` (34 passing) and the in-preview self-test (9 PASSED).

```bash
git add snapchat-lens/tools/make_assets.py snapchat-lens/HealerMobile/Assets/Images snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts.meta snapchat-lens/HealerMobile/Assets/Scene.scene
git commit -m "Restyle the arrows, label, gear and Glow bar to match the glasses"
```

---

### Task 3: Timer panel and progress bar above the orb

**Files:**
- Modify: `snapchat-lens/tools/make_assets.py` (panel image)
- Modify: `snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts`
- Modify: `snapchat-lens/HealerMobile/Assets/Scene.scene`

**Interfaces:**
- Consumes: `HealerUI` interface (unchanged); `state.selectedMinutes` arrives through `showTimerPanel(selected)`.
- Produces: `TimerPanel` (rounded outlined panel above the orb with pills `5 min`, `10 min`, `25 min`, `30 min`, a tick button and a thin vertical connector line to the orb) and `Bar` (wide rounded track above the orb on the same connector line, with a `Fill` image whose width is driven by `setProgress`).

- [ ] **Step 1: Panel and track images.** Add a wide rounded outlined panel image (`panel.png`, about 5.5:1, white outline 12 px, slightly dark translucent fill, radius fully rounded) and a thin connector line image (`connector.png`, a white 6 by 120 px bar). Run the script and open the images.

- [ ] **Step 2: Rebuild the timer panel.** Position the panel above the orb, containing four pill objects whose Text reads exactly `5 min`, `10 min`, `25 min`, `30 min` and the tick button, with the connector line from the panel down to the orb's top edge. The chosen length's pill is filled grey (use `showTimerPanel(selected)` to set it; `selected === null` fills none). Put the single line `Keep your screen on during the session.` just below the label. Keep `onTimerPick` and `onTimerConfirm` wiring.

- [ ] **Step 3: Rebuild the progress bar.** Make the bar a wide rounded track above the orb on the same connector line, with a light grey fill that drains from right to left as `setProgress(f)` goes from 1 to 0. Idle alpha about 0.35 so it is faint; `peekBar()` brightens it to about 0.95 for 4 seconds, as now.

- [ ] **Step 4: Check.** Recompile (no errors), run Preview 1, capture the timer panel with a length chosen and the running bar at two progress values, and compare with the video's 70 s and 84 s frames. The panel and bar must not overlap the orb or the Snapchat top area; confirm with the preview's phone-sized frame.

- [ ] **Step 5: Run the checks and commit.**

Run: `cd snapchat-lens && npm test` (34 passing) and the in-preview self-test (9 PASSED, including finish on the real clock).

```bash
git add snapchat-lens/tools/make_assets.py snapchat-lens/HealerMobile/Assets/Images snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts snapchat-lens/HealerMobile/Assets/Scripts/HealerUI.ts.meta snapchat-lens/HealerMobile/Assets/Scene.scene
git commit -m "Move the timer panel and progress bar above the orb like the glasses"
```

---

### Task 4: Side-by-side review and notes

**Files:**
- Modify: `snapchat-lens/docs/test-report.md`

- [ ] **Step 1: Compare.** Capture phone preview screenshots for start, picking, timer, running and Glow and place each next to the matching video viewer frame in one image; read it. List any remaining differences in the layout or style.

- [ ] **Step 2: Fix small differences.** For differences that are one-line changes (a size, an offset, an opacity), fix them in the scene or `HealerUI.ts`, recompile, re-capture.

- [ ] **Step 3: Update the report.** Add a "Version 1.1 look" section to `snapchat-lens/docs/test-report.md` with the side-by-side image path and a short list of known differences. State that the camera view, overlay and layout against Snapchat's buttons are unverified on a device.

- [ ] **Step 4: Final checks and commit.**

Run: `cd snapchat-lens && npm test` (34 passing) and the in-preview self-test (9 PASSED).

```bash
git add snapchat-lens/docs/test-report.md snapchat-lens/HealerMobile/Assets/Scripts snapchat-lens/HealerMobile/Assets/Scene.scene
git commit -m "Record the version 1.1 look review"
```

---

## Spec coverage check

| Spec item (section 14) | Task |
|---|---|
| Live back camera behind the orb, opens on the back camera | 1 |
| Overlay darkness follows Glow; dark fallback | 1 |
| Larger translucent orb with rim and glow; ring on start screen | 1 |
| Rounded-square arrow buttons | 2 |
| Larger two-line label | 2 |
| Gear top left; horizontal `Glow Low Med High` bar | 2 |
| Timer panel above the orb with `N min` pills, tick, connector, grey selected fill, one keep-screen-on line | 3 |
| Progress bar track above the orb on the connector, faint then brightens | 3 |
| Same look as the video, side by side | 4 |
| Logic, touch, audio, timers and `HealerUI` interface unchanged; tests still pass | all tasks (checks) |
