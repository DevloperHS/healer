# HEALER Mobile v1.2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the five look tweaks and the start-up animation from section 15 of `snapchat-lens/docs/2026-12-07-healer-mobile-design.md`.

**Architecture:** Scene and visual changes in the Lens Studio project plus changes inside `HealerUI` and `HealerOrbController`. No logic-file changes. The `HealerUI` public interface is unchanged; the start animation is internal to `showStart()` and `HealerMobileMain`'s start-up.

**Tech Stack:** Lens Studio 5.25 (phone Lens target), TypeScript, Python with Pillow, Node 24 test runner (34 logic tests).

## Global Constraints

- Everything stays inside `snapchat-lens/`. Logic files in `Assets/Scripts/logic/` are not edited; `npm test` keeps passing (34).
- `HealerUI` public interface unchanged: `showStart`, `showPicking(label)`, `setLabel(label)`, `showPicked`, `showTimerPanel(selected)`, `hideTimerPanel`, `showRunning`, `setProgress(fraction)`, `peekBar`, `showFinished`, `onArrow`, `onTimerPick`, `onTimerConfirm`, `onGlow`, `isAnimating`.
- The start screen shows only HEALER, the orb, the rings and the one-dot and two-dot pills; no other text.
- Reference: viewer frames of `devpost/video/healer-demo.mp4` at 8.0, 8.6, 9.2, 10.0, 11.0 and 12.5 s (start-up), 26 s (picking), 122 s (Glow bar). Crop with `crop=800:960:1020:60`.
- Screenshots use one fixed Preview 1 size, 720x1280.
- One material per image whose colour or alpha a script changes. Verify Lens API names against `Support/StudioLib.d.ts`.
- The in-preview self-test must keep passing (HealerSelfTest autoRun ON, 9 PASSED, then OFF). Its first step expects the Start phase right after start-up; if the fade-in delays input, the test hook must still work.
- Commits carry no co-author or tool lines and stage only explicit paths; never stage Lens Studio's `AGENTS.md`, `.clad`, `.codex`, `.cursor`, `.vscode`, `.gitattributes`, `.gitignore`, root project files, or `snapchat-lens/HealerMobile/Packages/`.

---

### Task 1: Look tweaks

**Files:** `snapchat-lens/tools/make_assets.py`, `snapchat-lens/HealerMobile/Assets/Images/` (orb), `HealerUI.ts`, `HealerOrbController.ts`, `Scene.scene`, `snapchat-lens/docs/test-report.md`.

- [ ] **Step 1:** Label: line 1 to about 60 percent of its current size, line 2 about 60 percent of line 1; keep the gap under the orb and the soft shadow.
- [ ] **Step 2:** Orb: enlarge the awake orb to about 36 percent of the screen height; update `orbRadiusNorm`/hit radius so `hitTest` still matches the drawn orb (prove with injected touches: centre, just inside the top and bottom edges true; just outside false).
- [ ] **Step 3:** Arrows: hide both arrows while the Glow bar is open and show them again when it closes (and only in the picking state).
- [ ] **Step 4:** Start screen: shrink the HEALER wordmark and the one-dot and two-dot pills to match the video's relative size.
- [ ] **Step 5:** Orb body: in `make_assets.py` raise the orb's centre alpha to about 0.6 (edge soft falloff unchanged), regenerate and open the image.
- [ ] **Step 6:** Capture start, picking, timer, running and Glow screenshots at 720x1280 next to the video frames, rebuild `snapchat-lens/docs/v1.1-side-by-side.png` as `v1.2-side-by-side.png`, update the known-differences list in the test report.
- [ ] **Step 7:** Run `cd snapchat-lens && npm test` (34), the self-test (9 PASSED), then commit "Tweak the label, orb, arrows and start screen sizes to match the video".

### Task 2: Start-up animation

**Files:** `HealerUI.ts`, `HealerOrbController.ts`, `HealerMobileMain.ts`, `Scene.scene`, `snapchat-lens/docs/test-report.md`.

- [ ] **Step 1:** At Lens start, hide everything and fade in over about 1.75 s, staggered: orb (and its rim and glow) first, then the one-dot and two-dot pills about 0.4 s later, then the HEALER wordmark about 0.8 s after the orb starts. Use one clock and smooth easing (no pop-in).
- [ ] **Step 2:** Two thin rings ripple outward from the orb on a loop: period 4.6 s, second ring half a cycle behind, scale from 0.88 to 1.38 times the orb, opacity `a * sin(pi * p) * 0.3`. Implement with images that already exist (`halo.png` as the ring) and their own materials.
- [ ] **Step 3:** The orb breathes gently while waiting (about 3 percent, 7 s period; the wake logic already breathes after waking, extend it to the start).
- [ ] **Step 4:** The dots take turns pulsing: the single dot pulses first, then the two dots together, repeating with the ring cycle.
- [ ] **Step 5:** Touches during the fade-in are ignored (use the existing animating checks, `isAnimating()` returns true until the fade-in ends). After it, a tap wakes the orb as now, and the start screen fades out smoothly over about 0.6 s instead of disappearing.
- [ ] **Step 6:** Capture frames at roughly 0.3, 0.6, 1.0, 1.5, 2.2 and 4 s after Lens start (visible Preview 1 reload) and put them next to the video frames at 8.0 to 12.5 s in `snapchat-lens/docs/v1.2-start-up.png`; read it and fix obvious differences in order or timing.
- [ ] **Step 7:** Run `cd snapchat-lens && npm test` (34), the self-test (9 PASSED), one injected tap after the fade-in (wakes the orb) and one during it (ignored), then commit "Bring the start screen to life with a staggered fade-in and ripples".
