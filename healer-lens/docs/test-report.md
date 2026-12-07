# HEALER Mobile test report

## 1. Logic tests
`cd healer-lens && npm test`:

```
ℹ tests 32
ℹ suites 0
ℹ pass 32
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

## 2. Preview checks (Lens Studio 5.25.1, Preview 1, iPhone 14 Pro, 720x1280)

### Self-test (Task 14)
9 `[HEALER-TEST] PASSED` lines, 0 FAILED, no errors (start screen, wake, seven swipes wrap, pick, timer opens, 5 min, tick, double tap begins, session finishes on the real clock). autoRun is OFF in the saved scene.

### Real-clock soak (real 5 minute session, no clock skew)
Started with the test hook (global.healerTest tap/doubleTap), then logged `Date.now()` and the bar's ScreenTransform anchors every 30 s (temporary logging, removed afterwards). Bar remaining fraction = anchors.right / 0.4. Expected = 1 - elapsed / 300.

| elapsed (s) | bar | expected | diff |
|---|---|---|---|
| 30.03 | 0.8998 | 0.8999 | 0.0001 |
| 60.05 | 0.7997 | 0.7998 | 0.0001 |
| 90.08 | 0.6996 | 0.6997 | 0.0001 |
| 120.11 | 0.5995 | 0.5996 | 0.0001 |
| 150.13 | 0.4995 | 0.4996 | 0.0001 |
| 180.13 | 0.3995 | 0.3996 | 0.0001 |
| 210.13 | 0.2995 | 0.2996 | 0.0001 |
| 240.16 | 0.1994 | 0.1995 | 0.0001 |
| 270.19 | 0.0992 | 0.0994 | 0.0002 |
| 300.21 | 0.0000 (Finished) | 0.0 | session finished at 300.21 s real time |

Max deviation 0.0002 (0.02 percent), far inside the 1 percent target. The small offset is the bar showing the previous frame's value. Preview 1 renders frames normally, so frame pacing did not disturb the bar; the progress is clock-based (Date.now) in any case.

### Glow levels (screenshots in .superpowers/sdd/2026-12-07-healer-mobile-plan/)
Gear tapped, then Low / Med / High chosen. Sampled background pixel (40,40) and orb centre:

| level | background RGB | orb RGB | file |
|---|---|---|---|
| Low | 15,13,11 | 193,86,85 | task-15-glow-low.png |
| Med | 23,20,17 | 223,99,98 | task-15-glow-med.png |
| High | 31,26,23 | 239,105,105 | task-15-glow-high.png |

Ordered Low darkest to High brightest; room warmth, halo and orb all step up. The effect is visible but subtle at Low vs Med (background about 8 levels apart). The orb breathes, so orb values vary a little with capture timing. Menu choice does change the scene; no wiring bug.

### Running bar polish
Bar thickness cut from 0.5 to 0.17 units (offsets +-0.085), base alpha 0.25 to 0.2 (peek brightening to 0.9 kept). Screenshot task-15-bar-running.png shows a thin faint line above the orb.

### Lens name, icon, size
- Lens name: `HEALER` (already exact in the project and .esproj; re-assigned and read back as HEALER).
- Icon: devpost/healer-icon.png copied to Assets/Images/healer-icon.png and set via metaInfo.setIcon; iconHash changed 7e696f8c... -> b64167a0...; icon.png now matches.
- Size: the Lens Studio knowledge base could not be queried (needs a Snapchat login in the editor), so the phone limit is NOT confirmed; 8 MB is assumed. The audio was 13.1 MB, so it was shrunk in place (originals backed up outside the repo) into seamless loops: seven chants of 90 s each (32 kbps mono, 360,601 bytes each, was about 1.2 MB each; first 4 s still the real chant opening) and Music.mp3 of 120 s (40 kbps mono, 600,390 bytes, was 4.5 MB; taken from 170 s of the original). Loops are built with a 2 s equal-power crossfade of tail into head; seam checked numerically (no jump above the file's normal sample step, level within 0.5 dB of the original). Assets/Audio is now 3.26 MB; Assets 5.32 MB; project without Cache, Workspaces, Support and PluginsUserPreferences about 6.5 MB on disk (includes editor-only files, so the exported Lens should be smaller). Preview 1 loads with no missing-audio errors. Still NEEDS a check of the real size readout in Project Info / Publish against the phone limit.

## 3. Phone checks (fill in during Task 16)
Skipped by the owner on 2026-12-07; none of these were verified on a device.

- [ ] Swipe left/right changes chakra, feel and speed
- [ ] Double tap begins the session (timing of the 0.5 s window)
- [ ] Chant, music and applause audible, volume balance, no clipping
- [ ] Screen-lock behaviour during a session (does the timer finish on real time after unlocking)
- [ ] Bottom bar overlap on the timer row (5/10/25/30 and tick reachable)
- [ ] Top-right Snapchat buttons over the gear and Glow menu
- [ ] Loads with the audio size (load time, no failure to open) (audio now 3.26 MB; preview loads cleanly; still unverified on a device)
- [ ] Glow Low/Med/High brightness on the real screen
- [ ] Thin progress bar visible but faint

## Version 1.1 look

Side-by-side image: `healer-lens/docs/v1.1-side-by-side.png` (top row: the viewer frames of devpost/video/healer-demo.mp4 at 16 s, 26 s, 70 s, 84 s and 122 s; bottom row: the phone Preview 1 in the same state: start, picking, timer panel with `5 min` chosen, running about half way, Glow bar open).

Preview size: the visible Preview 1 panel at 9:16 portrait, 720 x 1280 pixels, for every capture (no device simulation, Multimedia input with the sample video as the camera). At this size the awake orb is about 56 percent of the screen width, and the label is the same size in the picking, picked and timer states (text sizes are fixed in the scene; nothing scales per state). The running capture used a temporary clock skew of 150 s on a 5 minute session (removed afterwards).

Polish done in this pass: timer panel pills are larger (about 65 percent of the panel height, was 58) with thicker outlines and `5 min` text size 23; dark translucent fill (black, alpha 0.4) behind the arrow buttons, the gear (now a ringed disc) and the progress track; the Glow bar now has the same dark fill and taller pills; the label is slightly smaller (56 / 33) with a soft dark shadow.

Start-up (image `healer-lens/docs/v1.2-start-up.png`: phone Preview 1 at 720 x 1280 at 0.3, 0.6, 1.0, 1.5, 2.2 and 4.0 s after Lens start, above the video frames at 8.0, 8.6, 9.2, 10.0, 11.0 and 12.5 s):
- The screen starts empty. The orb, rim and glow fade in over 1.2 s, the two pills from 0.4 s, the HEALER wordmark from 0.8 s; all are done at 1.75 s (smoothstep, one clock). Two ripple rings (halo.png, own material each) loop with period 4.6 s, the second half a cycle behind, scale 0.88 to 1.38, opacity a*sin(pi*p)*0.3. The orb breathes 3 percent over 7 s from the start (and through the wake, so no jump). The single dot pulses at 2.0 s of each cycle, the two dots together at 3.4 s.
- Taps on the orb during the fade-in are ignored (log: `busy=true phase=Start` for a tap sent during the fade-in; a tap after it logs `busy=false` and wakes the orb, label Root Chakra appears). On waking the start screen fades out over 0.6 s. The test hook bypasses the busy guard, so the self-test passes (9 PASSED).
- The frames were captured by holding the Lens clock at each time (temporary code, removed), so they are exact Lens times. Measured pacing: in Preview 1 the 1.75 s fade-in took about 2.6 to 2.7 s of wall time (about 0.65x real time), so the phone would run it faster than the Preview does.
- Arrows: not nudged outward; at 720 px wide the arrow frame's outer edge is only about 12 px from the screen edge, so a 10 px shift would leave them nearly clipped.

Remaining known differences from the video:
- The gear is top left (the video has it top right); this is intended, to stay clear of Snapchat's own buttons on the right.
- The arrows stay visible while the Glow bar is open (the video hides them); not changed because it is HealerUI logic.
- Start screen: our two buttons are larger with thicker outlines and the orb is a little smaller than the video's; the wordmark is bigger.
- Orb is about 31 percent of the screen height (the video viewer is wider, so its orb is about 36 percent of the viewer height).
- The label's second line and the `Keep your screen on...` line are dimmer/smaller than the video's; the keep-screen line is not in the video.
- The `5 min` selected fill is lighter and the pill text is not darkened as in the video.
- The progress track outline is thinner and whiter than the video's grey one.

Not verified on a device (the phone test was skipped by the owner): how dark the overlay looks on a real screen, and the layout against Snapchat's own buttons (the camera view described in this version was replaced by a still picture in version 1.3). The phone-checks list above is unchanged and still unticked.

## Version 1.2 look

Side-by-side image: `healer-lens/docs/v1.2-side-by-side.png` (same layout as v1.1: video viewer frames at 16 s, 26 s, 70 s, 84 s and 122 s on top; phone Preview 1 at 720 x 1280 below: start, picking, timer panel with `5 min` chosen, running at the start of a 5 minute session (full bar, no clock skew), Glow bar open). The video frames show other chakra colours than the phone captures; that is only which chakra was on screen.

Changed in this pass:
- Label: line 1 is size 34 (was 56) and line 2 size 20 (was 33, about 60 percent of line 1), white (line 2 at alpha 0.88), soft shadow kept; the gap under the orb is the same as before.
- Awake orb: the image is 8.0 units wide (was 6.75) in a 20 unit tall screen, so the drawn orb is about 36 percent of the screen height (460 px of 1280, was 385). The glow and halo scale with it. `orbRadiusNorm` is 0.18 (was 0.17); injected touches at the centre and at 0.375 and 0.725 from the top (just inside the edges) hit, at 0.355 and 0.745 (just outside) and 0.20 do not. The timer panel and bar connectors are shorter so they still reach the orb top.
- Arrows are hidden while the Glow bar is open and come back when it closes (picking state only).
- Start screen: the HEALER wordmark is size 34 (was 56) and the one-dot and two-dot pills are 1.9 x 0.95 units (were 3.4 x 1.7) with smaller dots.
- Orb body: centre alpha 0.6 (was 0.45), alpha near the rim 0.85 (was 0.8); soft edge unchanged.

Remaining known differences from the video:
- The gear is top left (intended, clear of Snapchat's buttons on the right).
- The orb is a little larger relative to its arrows than in the video; the arrows sit about 14 px from the orb edge.
- The start-screen pills are the same 2:1 shape for both (the video's two-dot pill is wider) and their outline is thinner than before but still a little heavier than the video's.
- The `5 min` selected fill is lighter and the pill text is not darkened as in the video.
- The progress track outline is whiter than the video's grey one.
- The keep-screen line is not in the video.
- The phone captures used the sample video as the camera, so the background looked different from the video's room (fixed in version 1.3 by using a picture of the same room).

Not verified on a device (the phone test was skipped by the owner): the overlay darkness on a real screen, and how the layout sits against Snapchat's own buttons (including the gear and Glow bar). The phone-checks list above is unchanged and still unticked.

## Version 1.3 background

Side-by-side image: `healer-lens/docs/v1.3-side-by-side.png` (top row: the viewer frames of devpost/video/healer-demo.mp4 at 16 s, 26 s, 70 s, 84 s and 122 s; middle row: visible Preview 1 at 720 x 1280: start, picking, timer panel with `5 min` chosen, running about half way (temporary clock skew of 150 s, removed), Glow bar open; bottom row: Glow Low, Med and High). The start and picking captures were taken while the fade-in was still finishing (the Preview runs slower than real time), so the wordmark looks faint.

- The background is now a still picture of the Evening Room (`Assets/Images/room.jpg`, 720 x 1280, 76 KB) on a full-screen `RoomBg` image behind everything, with its own unlit material `RoomBgMat`, stretch mode Fill (fills the screen and keeps the picture's shape, cropping if the screen is wider or taller). The default Camera Object is disabled and `activationCamera` is back to `Front`: the Lens no longer uses the camera, so the camera view mentioned in earlier sections is not part of the Lens any more.
- Dim overlay (`Room`, black): alpha = clamp(1.02 - 0.67 x sceneBrightness, 0.1, 0.8), which gives Low 0.65, Med 0.45, High 0.25 (Low darkest, High lightest). The old values for the live camera (0.775, 0.625, 0.475) were too dark for the already dim picture. `HealerGlow` was not changed.
- Readability: the label, arrows, gear, timer pills, Glow bar and progress bar are readable at Low, Med and High. The picture is a bit lighter than the video's room at Med; the white posters behind the timer panel and the progress bar are the brightest area.
- The phone-checks list above is unchanged and still unticked (the phone test was skipped by the owner). The right to ship the room picture inside a published Lens is not confirmed (see section 16 of the design).

## Orb placement (version 1.4)

Side-by-side image: `healer-lens/docs/v1.4-orb-on-table.png` (visible Preview 1, 720 x 1280: start, awake at rest, awake at the tap-pulse peak, timer panel open, running with the bar, Glow bar open with the timer panel; dashed line = table top).

- Table top: the top edge of the round coffee table's upper surface is at row 733 of 1280, i.e. 0.573 of the screen height from the top (measured on room.jpg and on a Preview 1 capture; RoomBg Fill maps the picture 1:1 at 9:16).
- Awake orb: centre 0.397 of the height from the top (OrbRoot anchor y 0.206), drawn diameter 0.30 of the height (OrbRoot scale 0.85 instead of 1.0, hit radius 0.153). It was centred at 0.55 with a 0.36 diameter and covered the table.
- Safety margin: at the largest size (breath 3 percent plus tap pulse 4 percent, rim included) the measured bottom edge is at 0.559 (rows 714 to 716 of 1280), so 0.014 of the height (about 18 px) above the table top. The start orb is unchanged (centre 0.55, small, as the owner likes it) and wake lifts it to the awake centre while it grows; its bottom edge rises at every frame, never lower than at the start.
- Moved with the orb: arrows (y 0.206), label (lines at 0.615 and 0.65 from the top, over the table surface), timer panel and progress bar (centre 0.1875 from the top, panel and pills shortened to fit between the gear/Glow row and the orb), connectors shortened. Timer panel top is 0.155 and the Glow bar bottom is 0.147: nothing overlaps, also with both open.
- Hit test: touches at the orb centre row 0.397: just inside the top (0.254) and bottom (0.54) edges are taps; just outside above (0.222) and below (0.572) are not.

## Texture binding fix

On the owner's phone the Lens showed a flat dark background, a grey placeholder where the orb rim should be and white blobs instead of outlined pills. The Lens Studio preview looked right because the editor kept the right textures in memory, but the saved materials pointed at the wrong pictures (three at the placeholder `Image.png`), and a built Lens uses the saved files.

- Rebound through Lens Studio and saved: RoomBgMat -> `room.jpg` (base texture on, opaque white, blend Disabled, as in version 1.3; it had been saved as a black 62 percent overlay), RimMat -> `orb_rim.png`, RoomMat -> new `white.png` (8 x 8 solid white; the script still tints it black), BtnLMat / BtnRMat -> `button.png`, BtnFillMat -> `button_fill.png`, GearFillMat -> `circle_fill.png`, PillFillMat -> `pill_fill.png`, PanelMat -> `panel.png`, new GlowBarMat (GlowBar only) -> `bar_outline.png`, BarFillMat -> `bar_fill.png`, FillLMat -> `cap_left.png`, FillRMat -> `cap_right.png`, ConnMat / BarConnMat -> `connector.png`, TickRingMat (Ring and Tick) -> `circle.png`.
- Two settings differ from the fix list, after checking the preview: FillMidMat (the middle of the progress fill) uses `white.png`, not `bar_fill.png`, because `bar_fill.png` is the dark see-through inside of the track and left a dark gap between the light caps; PillFillMat gets its grey (0.6, 0.6, 0.64, alpha 0.85) from version 1.1 back, which had never been saved, so the chosen Glow level and timer length are a readable grey pill rather than a white blob over the text.
- `python healer-lens/tools/audit_textures.py` on the saved files: 47 images, 0 flagged, exit 0; pictures not used: `bar.png`, `healer-icon.png`. Still shared on purpose: DotMat (Dot, DotA, DotB), PillMat (start pills and option pills, matches the version 1.4 look), TickRingMat (Ring and Tick, both `circle.png`).
- Visible Preview 1 at 720 x 1280: start, picking, timer panel with `5 min` chosen, running bar and Glow bar open all match `v1.4-orb-on-table.png`.
- `npm test`: 34 pass. In-preview self-test (`autoRun` on, then off again and saved): 9 PASSED, 0 FAILED.
- Not yet verified on the phone: re-send the Lens (Send to Snapchat) and check the room picture, orb rim and outlined controls there.
