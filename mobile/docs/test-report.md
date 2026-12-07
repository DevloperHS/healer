# HEALER Mobile test report

## 1. Logic tests
`cd mobile && npm test`:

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
