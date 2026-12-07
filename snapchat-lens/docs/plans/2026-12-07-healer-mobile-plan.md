# HEALER Mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build HEALER Mobile, a standalone Snapchat phone Lens that guides a chakra meditation with touch controls, as described in `snapchat-lens/docs/2026-12-07-healer-mobile-design.md`.

**Architecture:** All decision logic (state machine, chakra table, tap and swipe detection, Glow levels) is pure TypeScript with no Lens Studio APIs, so it is built test-first and run with Node. Thin Lens Studio scripts (touch input, orb, UI, audio, confetti, main) wire that logic to screen-space scene objects. The project lives entirely in `snapchat-lens/` and shares nothing with any other project in the repository.

**Tech Stack:** Lens Studio 5.25 (phone Lens target), TypeScript, Node 24 built-in test runner (`node --test`), Python with Pillow for generating image assets.

## Global Constraints

- The project is standalone: nothing under `snapchat-lens/` imports from, links to, or reads files outside `snapchat-lens/`.
- Phone Lens target. Spectacles-only packages (Interaction Kit, UI Kit) are not used.
- Lens name is `HEALER`.
- Sentence case. The start screen is wordless: only the HEALER wordmark and the one-dot and two-dot symbols.
- Only extra text beyond chakra labels: one line on the timer panel reminding the user to keep the screen on.
- Timer lengths: 5, 10, 25 and 30 minutes, tied to the real clock (`Date.now()`).
- Chakra label format: `English + " Chakra\n(" + Sanskrit + ")"`.
- Seven chakras with chants: LAM, VAM, RAM, YAM, HAM, OM, AUM.
- Glow levels: Low, Med, High. Reset to Med each time the Lens opens.
- Applause fades over 5 to 7 seconds.
- If the clock goes backward, the session ends instead of extending.
- A missing audio file is logged once and skipped.
- Touches during an animation are ignored until it ends.
- Commits are authored as the repository's configured user and carry no co-author or tool lines.

## File Structure

```
snapchat-lens/
├── .gitignore
├── package.json                      # test runner config only
├── README.md                         # how to open, run and test
├── docs/                             # spec and this plan
├── tools/make_assets.py              # generates orb, halo, icons and wordmark images
├── tests/                            # Node tests for the pure logic
│   ├── tap-detector.test.ts
│   ├── state.test.ts
│   ├── chakras.test.ts
│   ├── touch-classifier.test.ts
│   └── glow.test.ts
├── Assets/
│   ├── Scripts/
│   │   ├── logic/                    # pure TypeScript, no Lens Studio APIs, no cross-imports
│   │   │   ├── HealerTapDetector.ts
│   │   │   ├── HealerState.ts
│   │   │   ├── HealerChakras.ts
│   │   │   ├── HealerTouchClassifier.ts
│   │   │   └── HealerGlow.ts
│   │   ├── HealerTouchInput.ts       # Lens component: touches to tap and swipe events
│   │   ├── HealerOrbController.ts    # Lens component: orb, halo, breathing, wake
│   │   ├── HealerUI.ts               # Lens component: screen-space UI
│   │   ├── HealerAudioController.ts  # Lens component: all sound
│   │   ├── HealerConfetti.ts         # Lens component: end confetti
│   │   ├── HealerMobileMain.ts       # Lens component: wiring and clock
│   │   └── HealerSelfTest.ts         # Lens component: in-preview flow check
│   ├── Audio/                        # this project's own audio files
│   └── Images/                       # generated images
└── HealerMobile.esproj               # created in Lens Studio
```

Pure-logic files import nothing from each other. Tests import them with the `.ts` extension, which Node needs. Lens scripts import them without an extension, which Lens Studio needs.

---

### Task 1: Project scaffold and test runner

**Files:**
- Create: `snapchat-lens/package.json`
- Create: `snapchat-lens/.gitignore`
- Create: `snapchat-lens/README.md`
- Create: `snapchat-lens/HealerMobile.esproj` (through Lens Studio)

**Interfaces:**
- Produces: the command `npm test` (run inside `snapchat-lens/`) that executes every `tests/*.test.ts`; an empty phone-target Lens Studio project.

- [ ] **Step 1: Write the test runner config**

`snapchat-lens/package.json`:

```json
{
  "name": "healer-mobile",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"tests/*.test.ts\""
  }
}
```

- [ ] **Step 2: Write `.gitignore`**

`snapchat-lens/.gitignore`:

```
Cache/
Workspaces/
Support/
PluginsUserPreferences/
*.esproj.*.lock
ls-live-instance.json
node_modules/
```

- [ ] **Step 3: Create the Lens Studio project**

In Lens Studio 5.25: File > New Project > choose the empty Lens template for Snapchat (phone, not Spectacles). Save it as `snapchat-lens/HealerMobile.esproj` (so the project files sit directly in `snapchat-lens/`). In Project Settings set Lens name to `HEALER`.

Run: `ls mobile` from the repository root.
Expected: `HealerMobile.esproj`, `Assets`, `Packages` or similar Lens Studio folders appear next to `package.json`.

- [ ] **Step 4: Confirm the target and no Spectacles packages**

Open Project Settings and confirm the Lens target is a phone (Snapchat) target. In the Asset Browser, confirm no Interaction Kit or UI Kit package is installed.

Run: `ls snapchat-lens/Packages` (if the folder exists).
Expected: no `InteractionKit.lspkg` and no `UIKit.lspkg`.

- [ ] **Step 5: Write the README**

`snapchat-lens/README.md`:

```markdown
# HEALER Mobile

A standalone phone Lens: a calm chakra meditation with touch controls.

- Open `HealerMobile.esproj` in Lens Studio 5.25 or newer.
- Run the logic tests: `npm test` (needs Node 24 or newer).
- Design: `docs/2026-12-07-healer-mobile-design.md`
- Plan: `docs/plans/2026-12-07-healer-mobile-plan.md`
```

- [ ] **Step 6: Verify the runner starts**

Run: `cd snapchat-lens && npm test`
Expected: exits with a "no test files" style message and no crash from the runner itself.

- [ ] **Step 7: Commit**

```bash
git add snapchat-lens/package.json snapchat-lens/.gitignore snapchat-lens/README.md snapchat-lens/HealerMobile.esproj snapchat-lens/Assets snapchat-lens/Packages
git commit -m "Scaffold the HEALER Mobile project and test runner"
```

---

### Task 2: Tap detector

**Files:**
- Create: `snapchat-lens/Assets/Scripts/logic/HealerTapDetector.ts`
- Test: `snapchat-lens/tests/tap-detector.test.ts`

**Interfaces:**
- Produces: `export type TapResult = "single" | "double" | "pending"` and `export class HealerTapDetector` with `constructor(windowSec = 0.5)`, `registerTap(nowSec: number, immediateSingle: boolean): TapResult`, `update(nowSec: number): boolean` (true when a deferred single tap should fire), `hasPending(): boolean`, `cancel(): void`.

- [ ] **Step 1: Write the failing tests**

`snapchat-lens/tests/tap-detector.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerTapDetector } from "../Assets/Scripts/logic/HealerTapDetector.ts";

test("immediate single tap returns single and arms a double", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(10, true), "single");
  assert.equal(d.registerTap(10.3, true), "double");
});

test("a second tap after the window is a new single", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(10, true), "single");
  assert.equal(d.registerTap(10.8, true), "single");
});

test("deferred tap is pending and fires after the window", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(5, false), "pending");
  assert.equal(d.hasPending(), true);
  assert.equal(d.update(5.4), false);
  assert.equal(d.update(5.5), true);
  assert.equal(d.hasPending(), false);
});

test("a second tap cancels a pending tap and is a double", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(5, false), "pending");
  assert.equal(d.registerTap(5.2, false), "double");
  assert.equal(d.hasPending(), false);
  assert.equal(d.update(6), false);
});

test("cancel clears pending and armed taps", () => {
  const d = new HealerTapDetector(0.5);
  d.registerTap(1, false);
  d.cancel();
  assert.equal(d.hasPending(), false);
  assert.equal(d.registerTap(1.1, true), "single");
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd snapchat-lens && npm test`
Expected: FAIL, cannot find module `HealerTapDetector.ts`.

- [ ] **Step 3: Write the implementation**

`snapchat-lens/Assets/Scripts/logic/HealerTapDetector.ts`:

```ts
// HealerTapDetector: pure tap and double-tap timing. No scene access.
// registerTap returns "double" if an earlier tap is still inside the window,
// "single" (immediate, and arms a possible double) or "pending" (deferred; update() fires it).

export type TapResult = "single" | "double" | "pending";

export class HealerTapDetector {
  private windowSec: number;
  private pending = false;
  private pendingTime = 0;
  private armed = false;
  private armedTime = 0;

  constructor(windowSec: number = 0.5) {
    this.windowSec = windowSec;
  }

  registerTap(nowSec: number, immediateSingle: boolean): TapResult {
    const armedLive = this.armed && nowSec - this.armedTime <= this.windowSec;
    if (this.pending || armedLive) {
      this.cancel();
      return "double";
    }
    this.armed = false;
    if (immediateSingle) {
      this.armed = true;
      this.armedTime = nowSec;
      return "single";
    }
    this.pending = true;
    this.pendingTime = nowSec;
    return "pending";
  }

  update(nowSec: number): boolean {
    if (this.armed && nowSec - this.armedTime > this.windowSec) this.armed = false;
    if (this.pending && nowSec - this.pendingTime >= this.windowSec) {
      this.pending = false;
      return true;
    }
    return false;
  }

  hasPending(): boolean {
    return this.pending;
  }

  cancel(): void {
    this.pending = false;
    this.armed = false;
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd snapchat-lens && npm test`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/logic/HealerTapDetector.ts snapchat-lens/tests/tap-detector.test.ts
git commit -m "Add tap and double-tap detector with tests"
```

---

### Task 3: Session state machine

**Files:**
- Create: `snapchat-lens/Assets/Scripts/logic/HealerState.ts`
- Test: `snapchat-lens/tests/state.test.ts`

**Interfaces:**
- Produces: `export type HealerPhase = "Start" | "ChakraPicking" | "Picked" | "TimerPanelOpen" | "TimerSet" | "Running" | "Finished"` and `export class HealerState` with:
  - `constructor(chakraCount = 7)`; the phase starts at `"Start"`.
  - fields `phase`, `chakraIndex`, `selectedMinutes: number | null`, `confirmedMinutes: number | null`, `elapsedSec`, `durationSec`.
  - `addPhaseListener(cb: (phase, prev) => void)`, `addChakraListener(cb: (index: number) => void)`.
  - transitions that return `boolean`: `begin()`, `next()`, `prev()`, `pick()`, `openTimerPanel()`, `selectMinutes(m)`, `confirm()`, `start(durationSec, nowMs)`.
  - `tick(dt: number, nowMs?: number): number` returns the remaining fraction (1 to 0); `getFraction(): number`; `returnToPicked(): void`.

- [ ] **Step 1: Write the failing tests**

`snapchat-lens/tests/state.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerState } from "../Assets/Scripts/logic/HealerState.ts";

function toTimerSet(s: HealerState, minutes = 5) {
  s.begin(); s.pick(); s.openTimerPanel(); s.selectMinutes(minutes); s.confirm();
}

test("starts on the start screen and begin moves to picking", () => {
  const s = new HealerState();
  assert.equal(s.phase, "Start");
  assert.equal(s.begin(), true);
  assert.equal(s.phase, "ChakraPicking");
  assert.equal(s.begin(), false);
});

test("next and prev wrap around seven chakras and notify", () => {
  const s = new HealerState(7);
  s.begin();
  const seen: number[] = [];
  s.addChakraListener(i => seen.push(i));
  s.prev();
  assert.equal(s.chakraIndex, 6);
  s.next();
  assert.equal(s.chakraIndex, 0);
  assert.deepEqual(seen, [6, 0]);
});

test("next is ignored outside chakra picking", () => {
  const s = new HealerState();
  assert.equal(s.next(), false);
  assert.equal(s.chakraIndex, 0);
});

test("full path to timer set", () => {
  const s = new HealerState();
  toTimerSet(s, 25);
  assert.equal(s.phase, "TimerSet");
  assert.equal(s.confirmedMinutes, 25);
});

test("confirm needs a selected length", () => {
  const s = new HealerState();
  s.begin(); s.pick(); s.openTimerPanel();
  assert.equal(s.confirm(), false);
  assert.equal(s.phase, "TimerPanelOpen");
});

test("start only works from timer set", () => {
  const s = new HealerState();
  s.begin();
  assert.equal(s.start(300, 1000), false);
  toTimerSet(s);
  assert.equal(s.start(300, 1000), true);
  assert.equal(s.phase, "Running");
});

test("elapsed time follows the real clock, not frame time", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(100, 1000);
  s.tick(0.016, 1000 + 25000);
  assert.ok(Math.abs(s.getFraction() - 0.75) < 1e-9);
  s.tick(0.016, 1000 + 20000);
  assert.ok(Math.abs(s.getFraction() - 0.75) < 1e-9, "elapsed never goes backwards");
});

test("session finishes when the real time has passed", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(100, 1000);
  const seen: string[] = [];
  s.addPhaseListener(p => seen.push(p));
  assert.equal(s.tick(0.016, 1000 + 100000), 0);
  assert.equal(s.phase, "Finished");
  assert.deepEqual(seen, ["Finished"]);
});

test("returning after a long pause finishes at once", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(300, 5000);
  s.tick(0.016, 5000 + 3600000);
  assert.equal(s.phase, "Finished");
});

test("a clock that goes backward ends the session", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(300, 5000);
  s.tick(0.016, 4000);
  assert.equal(s.phase, "Finished");
});

test("finished returns to picked and clears the timer", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(1, 0);
  s.tick(0.016, 5000);
  s.returnToPicked();
  assert.equal(s.phase, "Picked");
  assert.equal(s.confirmedMinutes, null);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd snapchat-lens && npm test`
Expected: FAIL, cannot find module `HealerState.ts`.

- [ ] **Step 3: Write the implementation**

`snapchat-lens/Assets/Scripts/logic/HealerState.ts`:

```ts
// HealerState: the pure state machine for the HEALER flow. No scene access, no imports.
// Invalid transitions return false and change nothing. Phase is set before listeners are
// notified; listeners receive (newPhase, prevPhase).

export type HealerPhase = "Start" | "ChakraPicking" | "Picked" | "TimerPanelOpen" | "TimerSet" | "Running" | "Finished";

export class HealerState {
  readonly chakraCount: number;
  phase: HealerPhase = "Start";
  chakraIndex = 0;
  selectedMinutes: number | null = null;
  confirmedMinutes: number | null = null;
  elapsedSec = 0;
  durationSec = 0;
  private startMs: number | null = null;
  private phaseListeners: Array<(phase: HealerPhase, prev: HealerPhase) => void> = [];
  private chakraListeners: Array<(index: number) => void> = [];

  constructor(chakraCount: number = 7) {
    this.chakraCount = Math.max(1, Math.floor(chakraCount));
  }

  addPhaseListener(cb: (phase: HealerPhase, prev: HealerPhase) => void): void {
    this.phaseListeners.push(cb);
  }

  addChakraListener(cb: (index: number) => void): void {
    this.chakraListeners.push(cb);
  }

  begin(): boolean {
    if (this.phase !== "Start") return false;
    this.setPhase("ChakraPicking");
    return true;
  }

  next(): boolean {
    if (this.phase !== "ChakraPicking") return false;
    this.chakraIndex = (this.chakraIndex + 1) % this.chakraCount;
    this.fireChakra();
    return true;
  }

  prev(): boolean {
    if (this.phase !== "ChakraPicking") return false;
    this.chakraIndex = (this.chakraIndex - 1 + this.chakraCount) % this.chakraCount;
    this.fireChakra();
    return true;
  }

  pick(): boolean {
    if (this.phase !== "ChakraPicking") return false;
    this.setPhase("Picked");
    return true;
  }

  openTimerPanel(): boolean {
    if (this.phase !== "Picked" && this.phase !== "TimerSet" && this.phase !== "Finished") return false;
    this.selectedMinutes = this.confirmedMinutes;
    this.setPhase("TimerPanelOpen");
    return true;
  }

  selectMinutes(m: number): boolean {
    if (this.phase !== "TimerPanelOpen") return false;
    this.selectedMinutes = m;
    return true;
  }

  confirm(): boolean {
    if (this.phase !== "TimerPanelOpen" || this.selectedMinutes === null) return false;
    this.confirmedMinutes = this.selectedMinutes;
    this.setPhase("TimerSet");
    return true;
  }

  start(durationSec: number, nowMs: number): boolean {
    if (this.phase !== "TimerSet") return false;
    this.elapsedSec = 0;
    this.durationSec = durationSec;
    this.startMs = nowMs;
    this.setPhase("Running");
    return true;
  }

  /** Advances the countdown from a real-clock reading. A clock that goes backward ends the session. */
  tick(dt: number, nowMs?: number): number {
    if (this.phase !== "Running") return this.getFraction();
    if (this.startMs !== null && nowMs !== undefined) {
      if (nowMs < this.startMs) this.elapsedSec = this.durationSec;
      else this.elapsedSec = Math.max(this.elapsedSec, (nowMs - this.startMs) / 1000);
    } else {
      this.elapsedSec += dt;
    }
    const f = this.getFraction();
    if (f <= 0) {
      this.setPhase("Finished");
      return 0;
    }
    return f;
  }

  getFraction(): number {
    if (this.phase !== "Running" || this.durationSec <= 0) return 1;
    return Math.min(1, Math.max(0, 1 - this.elapsedSec / this.durationSec));
  }

  returnToPicked(): void {
    if (this.phase !== "Finished") return;
    this.confirmedMinutes = null;
    this.selectedMinutes = null;
    this.setPhase("Picked");
  }

  private setPhase(p: HealerPhase): void {
    const prev = this.phase;
    this.phase = p;
    for (const cb of this.phaseListeners.slice()) cb(p, prev);
  }

  private fireChakra(): void {
    for (const cb of this.chakraListeners.slice()) cb(this.chakraIndex);
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd snapchat-lens && npm test`
Expected: all state and tap tests pass.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/logic/HealerState.ts snapchat-lens/tests/state.test.ts
git commit -m "Add session state machine with real-clock timing and tests"
```

---

### Task 4: Chakra table

**Files:**
- Create: `snapchat-lens/Assets/Scripts/logic/HealerChakras.ts`
- Test: `snapchat-lens/tests/chakras.test.ts`

**Interfaces:**
- Produces: `export interface ChakraInfo { english: string; sanskrit: string; label: string; rgb: [number, number, number]; chant: string; audioFile: string }` and `export const CHAKRAS: ChakraInfo[]` (seven entries, Root to Crown). `rgb` values are 0 to 1.

- [ ] **Step 1: Write the failing tests**

`snapchat-lens/tests/chakras.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAKRAS } from "../Assets/Scripts/logic/HealerChakras.ts";

test("there are seven chakras, Root to Crown", () => {
  assert.equal(CHAKRAS.length, 7);
  assert.equal(CHAKRAS[0].english, "Root");
  assert.equal(CHAKRAS[6].english, "Crown");
});

test("labels use the two-line format", () => {
  assert.equal(CHAKRAS[0].label, "Root Chakra\n(Muladhara)");
  assert.equal(CHAKRAS[2].label, "Solar Plexus Chakra\n(Manipura)");
});

test("chants run LAM VAM RAM YAM HAM OM AUM", () => {
  assert.deepEqual(CHAKRAS.map(c => c.chant), ["LAM", "VAM", "RAM", "YAM", "HAM", "OM", "AUM"]);
});

test("colours are valid and soft, never fully saturated", () => {
  for (const c of CHAKRAS) {
    for (const v of c.rgb) assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.min(...c.rgb) >= 0.3, c.english + " should stay pastel");
  }
});

test("every chakra names its own audio file", () => {
  const files = new Set(CHAKRAS.map(c => c.audioFile));
  assert.equal(files.size, 7);
  for (const f of files) assert.match(f, /^Chakra\d.*\.mp3$/);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd snapchat-lens && npm test`
Expected: FAIL, cannot find module `HealerChakras.ts`.

- [ ] **Step 3: Write the implementation**

`snapchat-lens/Assets/Scripts/logic/HealerChakras.ts`:

```ts
// HealerChakras: the chakra content table. No scene access, no state.
// Colours are traditional chakra hues softened to pastel, so they glare less in a dark room.

export interface ChakraInfo {
  english: string;
  sanskrit: string;
  label: string;
  rgb: [number, number, number];
  chant: string;
  audioFile: string;
}

function mk(english: string, sanskrit: string, rgb: [number, number, number], chant: string, audioFile: string): ChakraInfo {
  return { english, sanskrit, label: english + " Chakra\n(" + sanskrit + ")", rgb, chant, audioFile };
}

export const CHAKRAS: ChakraInfo[] = [
  mk("Root", "Muladhara", [0.96, 0.42, 0.42], "LAM", "Chakra1Root.mp3"),
  mk("Sacral", "Svadhisthana", [0.98, 0.64, 0.32], "VAM", "Chakra2Sacral.mp3"),
  mk("Solar Plexus", "Manipura", [0.97, 0.87, 0.4], "RAM", "Chakra3SolarPlexus.mp3"),
  mk("Heart", "Anahata", [0.46, 0.86, 0.58], "YAM", "Chakra4Heart.mp3"),
  mk("Throat", "Vishuddha", [0.46, 0.68, 0.97], "HAM", "Chakra5Throat.mp3"),
  mk("Third Eye", "Ajna", [0.62, 0.54, 0.97], "OM", "Chakra6ThirdEye.mp3"),
  mk("Crown", "Sahasrara", [0.82, 0.64, 0.97], "AUM", "Chakra7Crown.mp3"),
];
```

- [ ] **Step 4: Run to verify pass**

Run: `cd snapchat-lens && npm test`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/logic/HealerChakras.ts snapchat-lens/tests/chakras.test.ts
git commit -m "Add the chakra table with tests"
```

---

### Task 5: Touch classifier (tap and swipe)

**Files:**
- Create: `snapchat-lens/Assets/Scripts/logic/HealerTouchClassifier.ts`
- Test: `snapchat-lens/tests/touch-classifier.test.ts`

**Interfaces:**
- Produces: `export type TouchGesture = "tap" | "swipeLeft" | "swipeRight" | "none"` and `export class HealerTouchClassifier` with `constructor(opts?: { tapMaxMove?: number; swipeMinMove?: number; swipeMaxSec?: number; tapMaxSec?: number })`, `start(x: number, y: number, tSec: number): void`, `end(x: number, y: number, tSec: number): TouchGesture`.
- Units: x and y are normalised screen units (0 to 1, x as a share of screen width). Defaults: `tapMaxMove = 0.035`, `swipeMinMove = 0.15` (about 60 points on a 400-point-wide phone), `swipeMaxSec = 0.4`, `tapMaxSec = 0.6`. Swipe left (finger moves left) means the next chakra.

- [ ] **Step 1: Write the failing tests**

`snapchat-lens/tests/touch-classifier.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerTouchClassifier } from "../Assets/Scripts/logic/HealerTouchClassifier.ts";

test("a short still touch is a tap", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.51, 0.5, 1.1), "tap");
});

test("a long press is not a tap", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 2.0), "none");
});

test("a fast leftward drag is swipe left", () => {
  const c = new HealerTouchClassifier();
  c.start(0.8, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.52, 1.2), "swipeLeft");
});

test("a fast rightward drag is swipe right", () => {
  const c = new HealerTouchClassifier();
  c.start(0.2, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 1.2), "swipeRight");
});

test("a slow drag is not a swipe", () => {
  const c = new HealerTouchClassifier();
  c.start(0.8, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 1.9), "none");
});

test("a mostly vertical drag is not a swipe", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.2, 1.0);
  assert.equal(c.end(0.3, 0.8, 1.2), "none");
});

test("a short drag between tap and swipe size is nothing", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.58, 0.5, 1.1), "none");
});

test("end without start is nothing", () => {
  const c = new HealerTouchClassifier();
  assert.equal(c.end(0.5, 0.5, 1), "none");
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd snapchat-lens && npm test`
Expected: FAIL, cannot find module `HealerTouchClassifier.ts`.

- [ ] **Step 3: Write the implementation**

`snapchat-lens/Assets/Scripts/logic/HealerTouchClassifier.ts`:

```ts
// HealerTouchClassifier: turns one touch (start point, end point, times) into a gesture.
// Pure maths in normalised screen units. No scene access.

export type TouchGesture = "tap" | "swipeLeft" | "swipeRight" | "none";

export interface TouchOptions {
  tapMaxMove?: number;
  swipeMinMove?: number;
  swipeMaxSec?: number;
  tapMaxSec?: number;
}

export class HealerTouchClassifier {
  private tapMaxMove: number;
  private swipeMinMove: number;
  private swipeMaxSec: number;
  private tapMaxSec: number;
  private active = false;
  private x0 = 0;
  private y0 = 0;
  private t0 = 0;

  constructor(opts: TouchOptions = {}) {
    this.tapMaxMove = opts.tapMaxMove ?? 0.035;
    this.swipeMinMove = opts.swipeMinMove ?? 0.15;
    this.swipeMaxSec = opts.swipeMaxSec ?? 0.4;
    this.tapMaxSec = opts.tapMaxSec ?? 0.6;
  }

  start(x: number, y: number, tSec: number): void {
    this.active = true;
    this.x0 = x;
    this.y0 = y;
    this.t0 = tSec;
  }

  end(x: number, y: number, tSec: number): TouchGesture {
    if (!this.active) return "none";
    this.active = false;
    const dx = x - this.x0;
    const dy = y - this.y0;
    const dt = tSec - this.t0;
    if (Math.abs(dx) <= this.tapMaxMove && Math.abs(dy) <= this.tapMaxMove) {
      return dt <= this.tapMaxSec ? "tap" : "none";
    }
    if (Math.abs(dx) >= this.swipeMinMove && dt <= this.swipeMaxSec && Math.abs(dx) > Math.abs(dy) * 1.5) {
      return dx < 0 ? "swipeLeft" : "swipeRight";
    }
    return "none";
  }
}
```

- [ ] **Step 4: Run to verify pass**

Run: `cd snapchat-lens && npm test`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/logic/HealerTouchClassifier.ts snapchat-lens/tests/touch-classifier.test.ts
git commit -m "Add tap and swipe classifier with tests"
```

---

### Task 6: Glow levels

**Files:**
- Create: `snapchat-lens/Assets/Scripts/logic/HealerGlow.ts`
- Test: `snapchat-lens/tests/glow.test.ts`

**Interfaces:**
- Produces: `export type GlowLevel = "low" | "med" | "high"`, `export interface GlowSettings { sceneBrightness: number; haloScale: number; orbAlpha: number }`, `export const GLOW: Record<GlowLevel, GlowSettings>`, `export const DEFAULT_GLOW: GlowLevel = "med"`.

- [ ] **Step 1: Write the failing tests**

`snapchat-lens/tests/glow.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { GLOW, DEFAULT_GLOW } from "../Assets/Scripts/logic/HealerGlow.ts";

test("default is med", () => {
  assert.equal(DEFAULT_GLOW, "med");
});

test("every setting grows from low to med to high", () => {
  for (const key of ["sceneBrightness", "haloScale", "orbAlpha"] as const) {
    assert.ok(GLOW.low[key] < GLOW.med[key], key + " low < med");
    assert.ok(GLOW.med[key] < GLOW.high[key], key + " med < high");
  }
});

test("values stay in a safe range", () => {
  for (const level of ["low", "med", "high"] as const) {
    const g = GLOW[level];
    assert.ok(g.sceneBrightness > 0 && g.sceneBrightness <= 1.5);
    assert.ok(g.haloScale > 0 && g.haloScale <= 1.5);
    assert.ok(g.orbAlpha > 0 && g.orbAlpha <= 1);
  }
});
```

- [ ] **Step 2: Run to verify failure**

Run: `cd snapchat-lens && npm test`
Expected: FAIL, cannot find module `HealerGlow.ts`.

- [ ] **Step 3: Write the implementation**

`snapchat-lens/Assets/Scripts/logic/HealerGlow.ts`:

```ts
// HealerGlow: brightness settings for the three Glow levels. Pure data.

export type GlowLevel = "low" | "med" | "high";

export interface GlowSettings {
  sceneBrightness: number;
  haloScale: number;
  orbAlpha: number;
}

export const GLOW: Record<GlowLevel, GlowSettings> = {
  low: { sceneBrightness: 0.55, haloScale: 0.7, orbAlpha: 0.7 },
  med: { sceneBrightness: 0.85, haloScale: 1.0, orbAlpha: 0.85 },
  high: { sceneBrightness: 1.15, haloScale: 1.25, orbAlpha: 0.95 },
};

export const DEFAULT_GLOW: GlowLevel = "med";
```

- [ ] **Step 4: Run to verify pass**

Run: `cd snapchat-lens && npm test`
Expected: all five test files pass.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/logic/HealerGlow.ts snapchat-lens/tests/glow.test.ts
git commit -m "Add Glow level settings with tests"
```

---

### Task 7: Image and audio assets

**Files:**
- Create: `snapchat-lens/tools/make_assets.py`
- Create: `snapchat-lens/Assets/Images/orb.png`, `halo.png`, `glow.png`, `pill.png`, `dot.png`, `chevron_left.png`, `chevron_right.png`, `tick.png`, `gear.png`, `bar.png`
- Create: `snapchat-lens/Assets/Audio/` with 7 chants, `Music.mp3`, `Applause.mp3`, `Pop.wav`

**Interfaces:**
- Produces: the image file names above (square PNGs with transparency, white artwork unless noted, so Lens Studio tints them with `baseColor`) and the audio file names `Chakra1Root.mp3` ... `Chakra7Crown.mp3`, `Music.mp3`, `Applause.mp3`, `Pop.wav`.

- [ ] **Step 1: Write the asset generator**

`snapchat-lens/tools/make_assets.py`:

```python
"""Generates HEALER Mobile's own images. Run from the repository root: python snapchat-lens/tools/make_assets.py"""
import math, os
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "Assets", "Images")
os.makedirs(OUT, exist_ok=True)
S = 512

def save(img, name):
    img.save(os.path.join(OUT, name))

def radial(inner, outer, power=1.0):
    img = Image.new("RGBA", (S, S), (255, 255, 255, 0))
    px = img.load()
    c = (S - 1) / 2
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - c, y - c) / c
            a = 0.0 if d >= outer else (1.0 if d <= inner else (1 - (d - inner) / (outer - inner)) ** power)
            px[x, y] = (255, 255, 255, int(255 * a))
    return img

save(radial(0.82, 0.98, 1.2), "orb.png")          # soft-edged disc
save(radial(0.0, 1.0, 2.2), "glow.png")           # soft glow behind the orb

halo = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
ImageDraw.Draw(halo).ellipse([8, 8, S * 2 - 9, S * 2 - 9], outline=(255, 255, 255, 255), width=6)
save(halo.resize((S, S), Image.LANCZOS), "halo.png")   # thin ring

pill = Image.new("RGBA", (S * 2, S), (255, 255, 255, 0))
ImageDraw.Draw(pill).rounded_rectangle([8, 8, S * 2 - 9, S - 9], radius=(S - 16) // 2, outline=(255, 255, 255, 255), width=10)
save(pill.resize((S, S // 2), Image.LANCZOS), "pill.png")   # wide outlined capsule, 2:1

dot = Image.new("RGBA", (S, S), (255, 255, 255, 0))
ImageDraw.Draw(dot).ellipse([96, 96, S - 96, S - 96], fill=(255, 255, 255, 255))
save(dot.filter(ImageFilter.GaussianBlur(1)), "dot.png")

def stroke_icon(name, draw_fn):
    img = Image.new("RGBA", (S * 2, S * 2), (255, 255, 255, 0))
    draw_fn(ImageDraw.Draw(img))
    save(img.resize((S, S), Image.LANCZOS), name)

stroke_icon("chevron_left.png", lambda d: d.line([(640, 280), (400, 512), (640, 744)], fill=(255, 255, 255, 255), width=70, joint="curve"))
stroke_icon("chevron_right.png", lambda d: d.line([(384, 280), (624, 512), (384, 744)], fill=(255, 255, 255, 255), width=70, joint="curve"))
stroke_icon("tick.png", lambda d: d.line([(300, 540), (450, 690), (740, 360)], fill=(255, 255, 255, 255), width=70, joint="curve"))

def gear(d):
    cx = cy = 512
    for i in range(8):
        a = math.radians(i * 45)
        x1, y1 = cx + math.cos(a) * 300, cy + math.sin(a) * 300
        d.line([(cx + math.cos(a) * 200, cy + math.sin(a) * 200), (x1, y1)], fill=(255, 255, 255, 255), width=96)
    d.ellipse([cx - 240, cy - 240, cx + 240, cy + 240], outline=(255, 255, 255, 255), width=70)
stroke_icon("gear.png", gear)

bar = Image.new("RGBA", (S, 32), (255, 255, 255, 0))
ImageDraw.Draw(bar).rounded_rectangle([0, 0, S - 1, 31], radius=16, fill=(255, 255, 255, 255))
save(bar, "bar.png")
print("images written to", os.path.abspath(OUT))
```

- [ ] **Step 2: Generate the images**

Run: `python snapchat-lens/tools/make_assets.py`
Expected: prints `images written to .../snapchat-lens/Assets/Images`, and ten PNG files exist there.

- [ ] **Step 3: Check the images by eye**

Open `snapchat-lens/Assets/Images/orb.png`, `halo.png`, `gear.png` and `tick.png`.
Expected: a soft white disc, a thin ring, a gear and a tick, all white on transparent. If any shape looks wrong, adjust the numbers in `make_assets.py` and run it again.

- [ ] **Step 4: Add the audio files**

These are the same recordings used for the Spectacles Lens. This one-time step puts a copy inside this project; after it, nothing refers to the other folder. Run from the repository root:

```bash
mkdir -p snapchat-lens/Assets/Audio
cp Assets/GeneratedSFX/ChakraFull1Root.mp3 snapchat-lens/Assets/Audio/Chakra1Root.mp3
cp Assets/GeneratedSFX/ChakraFull2Sacral.mp3 snapchat-lens/Assets/Audio/Chakra2Sacral.mp3
cp Assets/GeneratedSFX/ChakraFull3SolarPlexus.mp3 snapchat-lens/Assets/Audio/Chakra3SolarPlexus.mp3
cp Assets/GeneratedSFX/ChakraFull4Heart.mp3 snapchat-lens/Assets/Audio/Chakra4Heart.mp3
cp Assets/GeneratedSFX/ChakraFull5Throat.mp3 snapchat-lens/Assets/Audio/Chakra5Throat.mp3
cp Assets/GeneratedSFX/ChakraFull6ThirdEye.mp3 snapchat-lens/Assets/Audio/Chakra6ThirdEye.mp3
cp Assets/GeneratedSFX/ChakraFull7Crown.mp3 snapchat-lens/Assets/Audio/Chakra7Crown.mp3
cp Assets/GeneratedSFX/BackgroundMusic_Healing.mp3 snapchat-lens/Assets/Audio/Music.mp3
cp Assets/GeneratedSFX/Applause.mp3 snapchat-lens/Assets/Audio/Applause.mp3
cp Assets/GeneratedSFX/BubblePop.wav snapchat-lens/Assets/Audio/Pop.wav
```

Run: `du -sh snapchat-lens/Assets/Audio`
Expected: about 13 MB or less. If the Lens Studio project size warning appears later, re-encode the chants at a lower bitrate with ffmpeg.

- [ ] **Step 5: Verify the chakra table names match the files**

Run: `ls snapchat-lens/Assets/Audio`
Expected: the seven `Chakra*.mp3` names exactly as in `HealerChakras.ts`, plus `Music.mp3`, `Applause.mp3` and `Pop.wav`.

- [ ] **Step 6: Commit**

```bash
git add snapchat-lens/tools/make_assets.py snapchat-lens/Assets/Images snapchat-lens/Assets/Audio
git commit -m "Add generated images and this project's audio files"
```

---

### Task 8: Scene, orb and dim room

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerOrbController.ts`
- Modify: `snapchat-lens/Assets/Scene.scene` (through Lens Studio or the editor tools)

**Interfaces:**
- Consumes: `CHAKRAS`, `GLOW` and `GlowLevel` from the logic folder.
- Produces: `class HealerOrbController extends BaseScriptComponent` with methods `setColor(rgb: [number, number, number]): void`, `wake(): void` (smooth grow, no jump), `isAnimating(): boolean`, `applyGlow(level: GlowLevel): void`, `pulse(): void` (a small acknowledgement pulse for taps), and `hitTest(nx: number, ny: number): boolean` (does a normalised touch point land on the orb).

Scene hierarchy to create, all under one Orthographic Camera with a screen-space setup (every visual is an `Image` with a `ScreenTransform`):

| Object | Components | Notes |
|---|---|---|
| `Camera` | Orthographic camera | Clear colour near `#1b1714` (warm dark brown) |
| `Room` | Image (solid colour) | Full-screen rectangle, colour `#1b1714` scaled by Glow brightness |
| `OrbRoot` | ScreenTransform | Centre at 0.5, 0.45 of the screen; scales for breathing and wake |
| `OrbRoot/Glow` | Image (`glow.png`) | Soft light behind the orb |
| `OrbRoot/Orb` | Image (`orb.png`) | Tinted by the chakra colour |
| `OrbRoot/Halo` | Image (`halo.png`) | Thin ring, slightly larger than the orb |

- [ ] **Step 1: Create the scene objects**

In Lens Studio, build the table above. Import the images from `snapchat-lens/Assets/Images`. Name every object exactly as shown. Save the project.

- [ ] **Step 2: Write the orb controller**

`snapchat-lens/Assets/Scripts/HealerOrbController.ts`:

```ts
import { GLOW, GlowLevel, DEFAULT_GLOW } from "./logic/HealerGlow";

@component
export class HealerOrbController extends BaseScriptComponent {
  @input orbRoot: SceneObject;
  @input orbImage: Image;
  @input haloImage: Image;
  @input glowImage: Image;
  @input roomImage: Image;
  @input breathSeconds: number = 7;
  @input orbRadiusNorm: number = 0.2;

  private t = 0;
  private waking = false;
  private wakeT = 0;
  private wakeDone = false;
  private baseScale = 0.45;
  private pulseT = 1;
  private glow = GLOW[DEFAULT_GLOW];
  private color = new vec4(0.96, 0.42, 0.42, 1);

  onAwake() {
    this.orbRoot.getTransform().setLocalScale(new vec3(this.baseScale, this.baseScale, 1));
    this.paint();
    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
  }

  setColor(rgb: [number, number, number]) {
    this.color = new vec4(rgb[0], rgb[1], rgb[2], 1);
    this.paint();
  }

  wake() {
    this.waking = true;
    this.wakeT = 0;
  }

  isAnimating(): boolean {
    return this.waking;
  }

  applyGlow(level: GlowLevel) {
    this.glow = GLOW[level];
    this.paint();
  }

  pulse() {
    this.pulseT = 0;
  }

  hitTest(nx: number, ny: number): boolean {
    const dx = nx - 0.5;
    const dy = ny - 0.45;
    return Math.sqrt(dx * dx + dy * dy) <= this.orbRadiusNorm;
  }

  private paint() {
    const c = this.color;
    this.orbImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, this.glow.orbAlpha);
    this.glowImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, 0.35 * this.glow.haloScale);
    this.haloImage.mainPass.baseColor = new vec4(1, 1, 1, 0.35 * this.glow.haloScale);
    const b = this.glow.sceneBrightness;
    this.roomImage.mainPass.baseColor = new vec4(0.106 * b, 0.09 * b, 0.078 * b, 1);
  }

  private update(dt: number) {
    this.t += Math.min(dt, 0.05);
    if (this.waking) {
      this.wakeT = Math.min(1, this.wakeT + Math.min(dt, 0.05) / 1.6);
      const e = this.wakeT * this.wakeT * (3 - 2 * this.wakeT);
      this.baseScale = 0.45 + 0.55 * e;
      if (this.wakeT >= 1) {
        this.waking = false;
        this.wakeDone = true;
      }
    }
    const breath = this.wakeDone ? 1 + 0.03 * Math.sin((this.t * 2 * Math.PI) / this.breathSeconds) : 1;
    this.pulseT = Math.min(1, this.pulseT + dt / 0.3);
    const pulse = 1 + 0.04 * Math.sin(this.pulseT * Math.PI);
    const s = this.baseScale * breath * pulse;
    this.orbRoot.getTransform().setLocalScale(new vec3(s, s, 1));
  }
}
```

- [ ] **Step 3: Attach and wire the script**

Create a `Controllers` object, add `HealerOrbController`, and set its inputs to `OrbRoot`, `OrbRoot/Orb`, `OrbRoot/Halo`, `OrbRoot/Glow` and `Room`.

- [ ] **Step 4: Recompile and check for errors**

Run the Lens Studio tool `RecompileTypeScriptTool`.
Expected: no TypeScript errors. If an API name (such as `mainPass.baseColor` on `Image`) is rejected, check `Support/StudioLib.d.ts` in the new project for the correct property and fix the script.

- [ ] **Step 5: Look at it in the preview**

Run `CapturePanelScreenshotTool` on the Preview panel.
Expected: a dark warm screen with a small soft orb and a thin ring near the centre. The scale is 0.45 until `wake()` is called.

- [ ] **Step 6: Commit**

```bash
git add snapchat-lens/Assets snapchat-lens/HealerMobile.esproj
git commit -m "Add the dim room scene and orb controller"
```

---

### Task 9: Touch input

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerTouchInput.ts`

**Interfaces:**
- Consumes: `HealerTouchClassifier`, `HealerTapDetector` (logic folder), and an orb hit-test callback.
- Produces: `class HealerTouchInput extends BaseScriptComponent` with `onOrbTap(cb: (kind: "single" | "double" | "pending") => void)`, `onSwipe(cb: (dir: "left" | "right") => void)`, `update` handling of deferred single taps through `onOrbTapFired(cb: () => void)`, and `setHitTest(fn: (nx: number, ny: number) => boolean)`.

Rules from the spec: touches on UI controls are blocked from reaching this script (set each control's interaction to block touches in Task 10); a swipe only matters when the main script chooses to act on it.

- [ ] **Step 1: Write the script**

`snapchat-lens/Assets/Scripts/HealerTouchInput.ts`:

```ts
import { HealerTouchClassifier } from "./logic/HealerTouchClassifier";
import { HealerTapDetector, TapResult } from "./logic/HealerTapDetector";

@component
export class HealerTouchInput extends BaseScriptComponent {
  private classifier = new HealerTouchClassifier();
  private taps = new HealerTapDetector(0.5);
  private hitTest: (nx: number, ny: number) => boolean = () => true;
  private tapCbs: Array<(kind: TapResult) => void> = [];
  private firedCbs: Array<() => void> = [];
  private swipeCbs: Array<(dir: "left" | "right") => void> = [];
  private startedOnOrb = false;
  private immediateSingle = true;

  onAwake() {
    this.createEvent("TouchStartEvent").bind((e: TouchStartEvent) => {
      const p = e.getTouchPosition();
      this.startedOnOrb = this.hitTest(p.x, p.y);
      this.classifier.start(p.x, p.y, getTime());
    });
    this.createEvent("TouchEndEvent").bind((e: TouchEndEvent) => {
      const p = e.getTouchPosition();
      const g = this.classifier.end(p.x, p.y, getTime());
      if (g === "tap" && this.startedOnOrb) {
        const r = this.taps.registerTap(getTime(), this.immediateSingle);
        for (const cb of this.tapCbs) cb(r);
      } else if (g === "swipeLeft") {
        for (const cb of this.swipeCbs) cb("left");
      } else if (g === "swipeRight") {
        for (const cb of this.swipeCbs) cb("right");
      }
    });
    this.createEvent("UpdateEvent").bind(() => {
      if (this.taps.update(getTime())) for (const cb of this.firedCbs) cb();
    });
  }

  setHitTest(fn: (nx: number, ny: number) => boolean) {
    this.hitTest = fn;
  }

  /** true: a first tap reports "single" at once. false: it reports "pending" and fires later unless a second tap makes a double. */
  setImmediateSingle(v: boolean) {
    this.immediateSingle = v;
  }

  onOrbTap(cb: (kind: TapResult) => void) {
    this.tapCbs.push(cb);
  }

  onOrbTapFired(cb: () => void) {
    this.firedCbs.push(cb);
  }

  onSwipe(cb: (dir: "left" | "right") => void) {
    this.swipeCbs.push(cb);
  }
}
```

- [ ] **Step 2: Attach the script**

Add `HealerTouchInput` to the `Controllers` object.

- [ ] **Step 3: Recompile**

Run `RecompileTypeScriptTool`.
Expected: no errors. If `TouchStartEvent` or `getTouchPosition` differ in this Lens Studio version, correct them from `Support/StudioLib.d.ts`.

- [ ] **Step 4: Prove touches arrive**

Temporarily add `print("gesture " + g);` as the first line after `const g = ...` in the `TouchEndEvent` handler. Run the preview, click the screen centre with `PreviewInteractTool`, then read the logs with `RunAndCollectLogsTool`.
Expected: the log shows `gesture tap`. Remove the `print` line afterwards.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/HealerTouchInput.ts snapchat-lens/Assets/Scene.scene
git commit -m "Add touch input for taps and swipes"
```

---

### Task 10: Screen UI

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerUI.ts`
- Modify: `snapchat-lens/Assets/Scene.scene`

**Interfaces:**
- Consumes: `GLOW`, `GlowLevel`.
- Produces: `class HealerUI extends BaseScriptComponent` with:
  - `showStart()`, `showPicking(label: string)`, `setLabel(label: string)`, `showPicked()`, `showTimerPanel(selected: number | null)`, `hideTimerPanel()`, `showRunning()`, `setProgress(fraction: number)`, `peekBar()`, `showFinished()`.
  - listener registration: `onArrow(cb: (dir: -1 | 1) => void)`, `onTimerPick(cb: (minutes: number) => void)`, `onTimerConfirm(cb: () => void)`, `onGlow(cb: (level: GlowLevel) => void)`.
  - `isAnimating(): boolean` (true while a fade is running).

Scene objects to add under the camera, all `Image` or `Text` with `ScreenTransform`, each tappable control also gets an `InteractionComponent` with touch blocking on:

| Object | Visual | Position (screen) |
|---|---|---|
| `UI/Wordmark` | Text `HEALER`, letter-spaced, white | top third |
| `UI/StartDots/OneDot` | `pill.png` outline with one `dot.png` | bottom left of centre |
| `UI/StartDots/TwoDots` | `pill.png` outline with two `dot.png` | bottom right of centre |
| `UI/Label` | Text, two lines, white and a dimmer second line | below the orb |
| `UI/ArrowLeft`, `UI/ArrowRight` | `chevron_left.png`, `chevron_right.png` in `pill.png` outline | left and right of the orb |
| `UI/Gear` | `gear.png` | top right |
| `UI/GlowMenu` | three outlined labels `Low`, `Med`, `High` | below the gear, hidden at start |
| `UI/TimerPanel` | outlined row `5`, `10`, `25`, `30`, a `tick.png` button, and a one-line Text `Keep your screen on during the session.` | lower third, hidden at start |
| `UI/Bar` | `bar.png` full width, anchored at the top of the orb | above the orb, hidden at start |

- [ ] **Step 1: Create the objects**

Build the hierarchy above in Lens Studio. Name objects exactly as shown. Use white at partial opacity for outlines (0.7) so they read as frosted.

- [ ] **Step 2: Write the UI script**

`snapchat-lens/Assets/Scripts/HealerUI.ts`:

```ts
import { GlowLevel } from "./logic/HealerGlow";

@component
export class HealerUI extends BaseScriptComponent {
  @input wordmark: SceneObject;
  @input startDots: SceneObject;
  @input label: Text;
  @input labelObject: SceneObject;
  @input arrowLeft: SceneObject;
  @input arrowRight: SceneObject;
  @input arrowLeftTouch: InteractionComponent;
  @input arrowRightTouch: InteractionComponent;
  @input gear: SceneObject;
  @input gearTouch: InteractionComponent;
  @input glowMenu: SceneObject;
  @input glowLowTouch: InteractionComponent;
  @input glowMedTouch: InteractionComponent;
  @input glowHighTouch: InteractionComponent;
  @input timerPanel: SceneObject;
  @input timerTouches: InteractionComponent[]; // order: 5, 10, 25, 30
  @input tickTouch: InteractionComponent;
  @input barObject: SceneObject;
  @input barImage: Image;
  @input barTransform: ScreenTransform;

  private arrowCbs: Array<(d: -1 | 1) => void> = [];
  private timerCbs: Array<(m: number) => void> = [];
  private confirmCbs: Array<() => void> = [];
  private glowCbs: Array<(l: GlowLevel) => void> = [];
  private minutes = [5, 10, 25, 30];
  private fades = 0;
  private barBright = 0;
  private barBaseAlpha = 0;
  private barVisible = false;
  private barFraction = 1;

  onAwake() {
    this.arrowLeftTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(-1)));
    this.arrowRightTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(1)));
    this.minutes.forEach((m, i) => this.timerTouches[i].onTap.add(() => this.timerCbs.forEach(cb => cb(m))));
    this.tickTouch.onTap.add(() => this.confirmCbs.forEach(cb => cb()));
    this.gearTouch.onTap.add(() => (this.glowMenu.enabled = !this.glowMenu.enabled));
    const g = (l: GlowLevel) => () => {
      this.glowMenu.enabled = false;
      this.glowCbs.forEach(cb => cb(l));
    };
    this.glowLowTouch.onTap.add(g("low"));
    this.glowMedTouch.onTap.add(g("med"));
    this.glowHighTouch.onTap.add(g("high"));
    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
    this.showStart();
  }

  onArrow(cb: (d: -1 | 1) => void) { this.arrowCbs.push(cb); }
  onTimerPick(cb: (m: number) => void) { this.timerCbs.push(cb); }
  onTimerConfirm(cb: () => void) { this.confirmCbs.push(cb); }
  onGlow(cb: (l: GlowLevel) => void) { this.glowCbs.push(cb); }
  isAnimating(): boolean { return this.fades > 0; }

  showStart() {
    this.wordmark.enabled = true;
    this.startDots.enabled = true;
    this.labelObject.enabled = false;
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
    this.gear.enabled = false;
    this.glowMenu.enabled = false;
    this.timerPanel.enabled = false;
    this.barObject.enabled = false;
    this.barVisible = false;
  }

  showPicking(label: string) {
    this.wordmark.enabled = false;
    this.startDots.enabled = false;
    this.labelObject.enabled = true;
    this.setLabel(label);
    this.arrowLeft.enabled = true;
    this.arrowRight.enabled = true;
    this.gear.enabled = true;
    this.timerPanel.enabled = false;
  }

  setLabel(label: string) {
    this.label.text = label;
  }

  showPicked() {
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
    this.timerPanel.enabled = false;
  }

  showTimerPanel(selected: number | null) {
    this.timerPanel.enabled = true;
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
  }

  hideTimerPanel() {
    this.timerPanel.enabled = false;
  }

  showRunning() {
    this.timerPanel.enabled = false;
    this.glowMenu.enabled = false;
    this.gear.enabled = false;
    this.labelObject.enabled = false;
    this.barObject.enabled = true;
    this.barVisible = true;
    this.barBaseAlpha = 0.25;
    this.barBright = 0;
    this.setProgress(1);
  }

  setProgress(fraction: number) {
    this.barFraction = Math.min(1, Math.max(0, fraction));
    const a = this.barTransform.anchors;
    const half = 0.4 * this.barFraction;
    a.left = -half;
    a.right = half;
    this.barTransform.anchors = a;
  }

  peekBar() {
    this.barBright = 1;
  }

  showFinished() {
    this.barVisible = false;
    this.barObject.enabled = false;
    this.labelObject.enabled = true;
    this.gear.enabled = true;
  }

  private update(dt: number) {
    if (!this.barVisible) return;
    this.barBright = Math.max(0, this.barBright - dt / 4);
    const alpha = this.barBaseAlpha + (0.9 - this.barBaseAlpha) * this.barBright;
    this.barImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
  }
}
```

- [ ] **Step 3: Attach and wire**

Add `HealerUI` to `Controllers` and set every `@input` to the matching object or interaction component. Enable touch blocking on every `InteractionComponent`.

- [ ] **Step 4: Recompile**

Run `RecompileTypeScriptTool`.
Expected: no errors. If `ScreenTransform.anchors` or `onTap` differ, correct them from `Support/StudioLib.d.ts`.

- [ ] **Step 5: Check the start screen**

Run the preview and `CapturePanelScreenshotTool`.
Expected: the HEALER wordmark above the orb and the one-dot and two-dot symbols below it. No arrows, gear or bar.

- [ ] **Step 6: Commit**

```bash
git add snapchat-lens/Assets/Scripts/HealerUI.ts snapchat-lens/Assets/Scene.scene
git commit -m "Add the screen-space UI"
```

---

### Task 11: Audio controller

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerAudioController.ts`
- Modify: `snapchat-lens/Assets/Scene.scene`

**Interfaces:**
- Produces: `class HealerAudioController extends BaseScriptComponent` with `prepare(): void` (loads music early so wake does not stall), `startMusic(): void` (fade in), `previewChant(index: number): void` (short preview), `playChant(index: number): void` (looping full chant), `stopChant(): void`, `pop(): void`, `applause(): void` (plays, then fades out so it ends about 6.5 seconds in), `stopAll(): void`.

Scene: one `Audio` object with six `AudioComponent`s, set up as the `@input` slots below; audio tracks come from `Assets/Audio`.

- [ ] **Step 1: Write the script**

`snapchat-lens/Assets/Scripts/HealerAudioController.ts`:

```ts
@component
export class HealerAudioController extends BaseScriptComponent {
  @input chantTracks: AudioTrackAsset[]; // seven, Root to Crown
  @input musicTrack: AudioTrackAsset;
  @input applauseTrack: AudioTrackAsset;
  @input popTrack: AudioTrackAsset;
  @input chantPlayer: AudioComponent;
  @input musicPlayer: AudioComponent;
  @input applausePlayer: AudioComponent;
  @input popPlayer: AudioComponent;
  @input previewSeconds: number = 4;
  @input musicVolume: number = 0.35;

  private missingLogged: { [k: string]: boolean } = {};
  private previewStop: DelayedCallbackEvent;
  private applauseStop: DelayedCallbackEvent;
  private previewing = false;

  onAwake() {
    this.previewStop = this.createEvent("DelayedCallbackEvent");
    this.previewStop.bind(() => {
      if (this.previewing) this.chantPlayer.stop(true);
      this.previewing = false;
    });
    this.applauseStop = this.createEvent("DelayedCallbackEvent");
    this.applauseStop.bind(() => this.applausePlayer.stop(true));
  }

  prepare() {
    if (this.musicTrack) this.musicPlayer.audioTrack = this.musicTrack;
    if (this.popTrack) this.popPlayer.audioTrack = this.popTrack;
    if (this.applauseTrack) this.applausePlayer.audioTrack = this.applauseTrack;
  }

  startMusic() {
    if (!this.have(this.musicTrack, "music")) return;
    this.musicPlayer.volume = this.musicVolume;
    this.musicPlayer.fadeInTime = 3;
    this.musicPlayer.play(-1);
  }

  previewChant(index: number) {
    if (!this.setChant(index)) return;
    this.chantPlayer.fadeInTime = 0.3;
    this.chantPlayer.fadeOutTime = 0.8;
    this.chantPlayer.play(1);
    this.previewing = true;
    this.previewStop.reset(this.previewSeconds);
  }

  playChant(index: number) {
    this.previewing = false;
    if (!this.setChant(index)) return;
    this.chantPlayer.fadeInTime = 1.5;
    this.chantPlayer.play(-1);
  }

  stopChant() {
    this.chantPlayer.fadeOutTime = 1.5;
    this.chantPlayer.stop(true);
  }

  pop() {
    if (!this.have(this.popTrack, "pop")) return;
    this.popPlayer.play(1);
  }

  applause() {
    if (!this.have(this.applauseTrack, "applause")) return;
    this.applausePlayer.fadeOutTime = 1.5;
    this.applausePlayer.play(1);
    this.applauseStop.reset(5.0); // starts a 1.5 second fade, so the applause ends about 6.5 seconds in
  }

  stopAll() {
    this.chantPlayer.stop(true);
    this.musicPlayer.stop(true);
    this.applausePlayer.stop(true);
  }

  private setChant(index: number): boolean {
    const t = this.chantTracks[index];
    if (!this.have(t, "chant " + index)) return false;
    this.chantPlayer.stop(true);
    this.chantPlayer.audioTrack = t;
    return true;
  }

  private have(t: AudioTrackAsset, name: string): boolean {
    if (t) return true;
    if (!this.missingLogged[name]) {
      this.missingLogged[name] = true;
      print("[HealerAudio] missing audio: " + name);
    }
    return false;
  }
}
```

- [ ] **Step 2: Add the audio objects and import the files**

In Lens Studio create an `Audio` object with four `AudioComponent`s (chant, music, applause, pop). Import every file from `snapchat-lens/Assets/Audio` as an Audio Track asset. Add `HealerAudioController` and fill every input; list the chants in Root to Crown order.

- [ ] **Step 3: Recompile**

Run `RecompileTypeScriptTool`.
Expected: no errors. If `fadeInTime`, `fadeOutTime` or `DelayedCallbackEvent.reset` differ, correct them from `Support/StudioLib.d.ts`.

- [ ] **Step 4: Hear it**

Temporarily call `startMusic()` from `onAwake` in `HealerMobileMain` only after Task 13 exists; for now confirm the assets load with no "missing audio" lines in the logs from `RunAndCollectLogsTool`.
Expected: no `[HealerAudio] missing audio` lines.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/HealerAudioController.ts snapchat-lens/Assets/Scene.scene
git commit -m "Add the audio controller"
```

---

### Task 12: Confetti

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerConfetti.ts`
- Modify: `snapchat-lens/Assets/Scene.scene`

**Interfaces:**
- Produces: `class HealerConfetti extends BaseScriptComponent` with `burst(rgbList: Array<[number, number, number]>): void` (starts a soft fall of about 40 small dots from above the orb) and `isRunning(): boolean`.

- [ ] **Step 1: Write the script**

`snapchat-lens/Assets/Scripts/HealerConfetti.ts`:

```ts
@component
export class HealerConfetti extends BaseScriptComponent {
  @input dotPrefab: ObjectPrefab; // a ScreenTransform + Image using dot.png
  @input parent: SceneObject;
  @input count: number = 40;
  @input duration: number = 6;

  private pieces: Array<{ obj: SceneObject; img: Image; st: ScreenTransform; x: number; y: number; vx: number; vy: number; sway: number }> = [];
  private t = 0;
  private running = false;

  onAwake() {
    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
  }

  burst(colors: Array<[number, number, number]>) {
    this.clear();
    this.running = true;
    this.t = 0;
    for (let i = 0; i < this.count; i++) {
      const obj = this.dotPrefab.instantiate(this.parent);
      const img = obj.getComponent("Component.Image") as Image;
      const st = obj.getComponent("Component.ScreenTransform") as ScreenTransform;
      const c = colors[i % colors.length];
      img.mainPass.baseColor = new vec4(c[0], c[1], c[2], 0.9);
      this.pieces.push({
        obj, img, st,
        x: (Math.random() - 0.5) * 1.6,
        y: 1.1 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -(0.25 + Math.random() * 0.2),
        sway: Math.random() * 6.28,
      });
    }
  }

  isRunning(): boolean {
    return this.running;
  }

  private update(dt: number) {
    if (!this.running) return;
    this.t += dt;
    const fade = Math.max(0, 1 - Math.max(0, this.t - (this.duration - 1.5)) / 1.5);
    for (const p of this.pieces) {
      p.y += p.vy * dt;
      p.x += (p.vx + 0.05 * Math.sin(this.t * 1.6 + p.sway)) * dt;
      const a = p.st.anchors;
      const size = 0.012;
      a.left = p.x - size; a.right = p.x + size;
      a.top = p.y + size; a.bottom = p.y - size;
      p.st.anchors = a;
      const base = p.img.mainPass.baseColor;
      p.img.mainPass.baseColor = new vec4(base.r, base.g, base.b, 0.9 * fade);
    }
    if (this.t >= this.duration) {
      this.running = false;
      this.clear();
    }
  }

  private clear() {
    for (const p of this.pieces) p.obj.destroy();
    this.pieces = [];
  }
}
```

- [ ] **Step 2: Make the prefab and attach**

Create a prefab `ConfettiDot` (an object with `ScreenTransform` and an `Image` using `dot.png`). Add `HealerConfetti` to `Controllers` and set `dotPrefab` and `parent` (the camera's UI parent).

- [ ] **Step 3: Recompile**

Run `RecompileTypeScriptTool`.
Expected: no errors.

- [ ] **Step 4: See it fall**

In the editor, temporarily call `burst([[1,0.6,0.6],[0.6,0.8,1]])` from a one-off `onAwake` line, run the preview, and capture two screenshots a second apart with `CapturePanelScreenshotTool`.
Expected: small dots drifting down, spread across the width. Remove the temporary line.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/Assets/Scripts/HealerConfetti.ts snapchat-lens/Assets/Scene.scene
git commit -m "Add the end-of-session confetti"
```

---

### Task 13: Main wiring and the full flow

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerMobileMain.ts`
- Modify: `snapchat-lens/Assets/Scene.scene`

**Interfaces:**
- Consumes: every script above, `HealerState`, `CHAKRAS`.
- Produces: `class HealerMobileMain extends BaseScriptComponent`, plus a test hook `global.healerTest` with `{ state: HealerState, tap(), doubleTap(), swipe(dir), pickMinutes(m), setClockSkewMs(ms) }` used only by the self-test.

Flow (from the spec):
- Start: a tap on the orb wakes it (`state.begin()`, orb wake, music in, UI picking).
- ChakraPicking: arrows or swipe change chakra and play the chant preview; a tap on the orb picks.
- Picked: a tap opens the timer panel.
- TimerPanelOpen: a length button selects, the tick confirms.
- TimerSet: a double tap begins; a single tap (after the window) reopens the timer panel.
- Running: a tap peeks the bar; each frame ticks the state from `Date.now()`.
- Finished: confetti and applause, then a tap reopens the timer panel.

- [ ] **Step 1: Write the script**

`snapchat-lens/Assets/Scripts/HealerMobileMain.ts`:

```ts
import { HealerState } from "./logic/HealerState";
import { CHAKRAS } from "./logic/HealerChakras";
import { DEFAULT_GLOW } from "./logic/HealerGlow";
import { HealerOrbController } from "./HealerOrbController";
import { HealerUI } from "./HealerUI";
import { HealerAudioController } from "./HealerAudioController";
import { HealerConfetti } from "./HealerConfetti";
import { HealerTouchInput } from "./HealerTouchInput";

@component
export class HealerMobileMain extends BaseScriptComponent {
  @input orb: HealerOrbController;
  @input ui: HealerUI;
  @input audio: HealerAudioController;
  @input confetti: HealerConfetti;
  @input touch: HealerTouchInput;

  private state = new HealerState(CHAKRAS.length);
  private clockSkewMs = 0;

  onAwake() {
    this.audio.prepare();
    this.orb.applyGlow(DEFAULT_GLOW);
    this.orb.setColor(CHAKRAS[0].rgb);
    this.touch.setHitTest((x, y) => this.orb.hitTest(x, y));
    this.touch.setImmediateSingle(true);

    this.state.addPhaseListener((p, prev) => this.onPhase(p, prev));
    this.state.addChakraListener(i => this.onChakra(i));

    this.touch.onOrbTap(kind => this.onOrbTap(kind));
    this.touch.onOrbTapFired(() => this.onDeferredTap());
    this.touch.onSwipe(dir => this.changeChakra(dir === "left" ? 1 : -1));
    this.ui.onArrow(d => this.changeChakra(d));
    this.ui.onTimerPick(m => {
      this.audio.pop();
      this.state.selectMinutes(m);
    });
    this.ui.onTimerConfirm(() => {
      this.audio.pop();
      this.state.confirm();
    });
    this.ui.onGlow(level => {
      this.audio.pop();
      this.orb.applyGlow(level);
    });

    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
    this.installTestHook();
    // The test hook calls handleTap and doChangeChakra directly, so tests are not blocked by the wake animation.
  }

  private now(): number {
    return Date.now() + this.clockSkewMs;
  }

  private busy(): boolean {
    return this.orb.isAnimating() || this.ui.isAnimating();
  }

  private onOrbTap(kind: "single" | "double" | "pending") {
    if (this.busy()) return;
    this.handleTap(kind);
  }

  private handleTap(kind: "single" | "double" | "pending") {
    switch (this.state.phase) {
      case "Start":
        this.audio.pop();
        this.state.begin();
        break;
      case "ChakraPicking":
        this.audio.pop();
        this.orb.pulse();
        this.state.pick();
        break;
      case "Picked":
        this.audio.pop();
        this.state.openTimerPanel();
        break;
      case "Running":
        this.ui.peekBar();
        break;
      case "Finished":
        this.audio.pop();
        this.state.openTimerPanel();
        break;
      default:
        break;
    }
  }

  private onDeferredTap() {
    if (this.state.phase === "TimerSet") this.state.openTimerPanel();
  }

  private changeChakra(d: -1 | 1) {
    if (this.busy()) return;
    this.doChangeChakra(d);
  }

  private doChangeChakra(d: -1 | 1) {
    this.audio.pop();
    if (d === 1) this.state.next();
    else this.state.prev();
  }

  private onChakra(i: number) {
    this.orb.setColor(CHAKRAS[i].rgb);
    this.ui.setLabel(CHAKRAS[i].label);
    this.audio.previewChant(i);
  }

  private onPhase(p: string, prev: string) {
    const i = this.state.chakraIndex;
    switch (p) {
      case "ChakraPicking":
        this.orb.wake();
        this.audio.startMusic();
        this.ui.showPicking(CHAKRAS[i].label);
        this.audio.previewChant(i);
        break;
      case "Picked":
        this.ui.showPicked();
        break;
      case "TimerPanelOpen":
        this.ui.showTimerPanel(this.state.selectedMinutes);
        break;
      case "TimerSet":
        this.ui.hideTimerPanel();
        this.touch.setImmediateSingle(false);
        break;
      case "Running":
        this.touch.setImmediateSingle(true);
        this.ui.showRunning();
        this.audio.playChant(i);
        break;
      case "Finished":
        this.audio.stopChant();
        this.ui.showFinished();
        this.confetti.burst(CHAKRAS.map(c => c.rgb));
        this.audio.applause();
        break;
    }
  }

  private update(dt: number) {
    if (this.state.phase !== "Running") return;
    const f = this.state.tick(dt, this.now());
    this.ui.setProgress(f);
  }

  /** Double tap while the timer is set begins the session. Called from the touch callback via the tap kind. */
  private beginSession() {
    const minutes = this.state.confirmedMinutes;
    if (minutes === null) return;
    this.state.start(minutes * 60, this.now());
  }

  private installTestHook() {
    const self = this;
    (global as any).healerTest = {
      state: self.state,
      tap: () => self.handleTap("single"),
      doubleTap: () => self.beginSession(),
      swipe: (dir: "left" | "right") => self.doChangeChakra(dir === "left" ? 1 : -1),
      pickMinutes: (m: number) => {
        self.state.selectMinutes(m);
      },
      setClockSkewMs: (ms: number) => {
        self.clockSkewMs = ms;
      },
    };
  }
}
```

- [ ] **Step 2: Connect the double tap to the session start**

In `handleTap`, add a `TimerSet` case before the `default`:

```ts
      case "TimerSet":
        if (kind === "double") {
          this.audio.pop();
          this.beginSession();
        }
        break;
```

The first tap in `TimerSet` arrives as `"pending"` (because `setImmediateSingle(false)` was set in `onPhase`) and is handled by `onDeferredTap` when the window passes without a second tap.

- [ ] **Step 3: Attach and wire**

Add `HealerMobileMain` to `Controllers`, set `orb`, `ui`, `audio`, `confetti` and `touch` to the matching components.

- [ ] **Step 4: Recompile**

Run `RecompileTypeScriptTool`.
Expected: no errors.

- [ ] **Step 5: Walk the flow in the preview**

With `PreviewInteractTool`: click the orb (wakes), click the right arrow (next chakra and its colour), click the orb (picks), click the orb (opens the timer), click `5`, click the tick, double click the orb (begins).
Expected after each step, checked by `CapturePanelScreenshotTool`: wordmark gone and arrows shown; the label changes to "Sacral Chakra (Svadhisthana)"; the timer panel appears with the keep-screen-on line; the bar appears above the orb.

- [ ] **Step 6: Commit**

```bash
git add snapchat-lens/Assets/Scripts/HealerMobileMain.ts snapchat-lens/Assets/Scene.scene
git commit -m "Wire the full meditation flow"
```

---

### Task 14: In-preview self-test

**Files:**
- Create: `snapchat-lens/Assets/Scripts/HealerSelfTest.ts`
- Modify: `snapchat-lens/Assets/Scene.scene`

**Interfaces:**
- Consumes: `global.healerTest` from Task 13.
- Produces: log lines `[HEALER-TEST] PASSED <name>` or `[HEALER-TEST] FAILED <name>: <reason>` for a run triggered from the script's own `@input autoRun` flag (off by default).

The Spectacles LEAF framework is not used here, because it is built for the Spectacles target. This script gives the same kind of in-preview check using the test hook.

- [ ] **Step 1: Write the script**

`snapchat-lens/Assets/Scripts/HealerSelfTest.ts`:

```ts
@component
export class HealerSelfTest extends BaseScriptComponent {
  @input autoRun: boolean = false;

  onAwake() {
    if (!this.autoRun) return;
    const ev = this.createEvent("DelayedCallbackEvent");
    ev.bind(() => this.run());
    ev.reset(1.0);
  }

  private check(name: string, ok: boolean, why: string) {
    print("[HEALER-TEST] " + (ok ? "PASSED " + name : "FAILED " + name + ": " + why));
  }

  private run() {
    const h = (global as any).healerTest;
    if (!h) {
      print("[HEALER-TEST] FAILED hook: global.healerTest missing");
      return;
    }
    const s = h.state;
    this.check("starts on start screen", s.phase === "Start", "phase " + s.phase);
    h.tap();
    this.check("tap wakes the orb", s.phase === "ChakraPicking", "phase " + s.phase);
    for (let i = 0; i < 7; i++) h.swipe("left");
    this.check("seven swipes wrap to the same chakra", s.chakraIndex === 0, "index " + s.chakraIndex);
    h.tap();
    this.check("tap picks", s.phase === "Picked", "phase " + s.phase);
    h.tap();
    this.check("tap opens the timer", s.phase === "TimerPanelOpen", "phase " + s.phase);
    h.pickMinutes(5);
    this.check("5 minutes selected", s.selectedMinutes === 5, "selected " + s.selectedMinutes);
    s.confirm();
    this.check("tick confirms", s.phase === "TimerSet" && s.confirmedMinutes === 5, "phase " + s.phase);
    h.doubleTap();
    this.check("double tap begins", s.phase === "Running" && s.durationSec === 300, "phase " + s.phase);
    h.setClockSkewMs(301000);
    const wait = this.createEvent("DelayedCallbackEvent");
    wait.bind(() => {
      this.check("session finishes on the real clock", s.phase === "Finished", "phase " + s.phase);
      h.setClockSkewMs(0);
    });
    wait.reset(0.5);
  }
}
```

- [ ] **Step 2: Attach it and run it**

Add `HealerSelfTest` to `Controllers` with `autoRun` on. Run the preview and read the logs with `RunAndCollectLogsTool`.
Expected: nine `[HEALER-TEST] PASSED ...` lines and no `FAILED`.

- [ ] **Step 3: Turn the auto-run off and commit**

Set `autoRun` back to off, save, then:

```bash
git add snapchat-lens/Assets/Scripts/HealerSelfTest.ts snapchat-lens/Assets/Scene.scene
git commit -m "Add an in-preview flow self-test"
```

---

### Task 15: Real-clock check, Glow check, size and icon

**Files:**
- Modify: `snapchat-lens/Assets/Scene.scene`, `snapchat-lens/HealerMobile.esproj` (icon and name)
- Create: `snapchat-lens/docs/test-report.md`

**Interfaces:**
- Consumes: the finished Lens.
- Produces: a short test report with real measurements.

- [ ] **Step 1: Real-clock soak**

In the preview run a real 5 minute session (no clock skew). Every 30 seconds read the bar width with `QueryRuntimeSceneTool` or a screenshot, and compare it with `Date.now()` from the logs.
Expected: the bar's remaining fraction matches `1 - elapsed / 300` within about one percent at each sample.

- [ ] **Step 2: Glow levels**

Click the gear, then Low, then take a screenshot; repeat for Med and High.
Expected: three clearly different scene and orb brightnesses, ordered Low darkest to High brightest.

- [ ] **Step 3: Size**

Check the Lens size in Lens Studio's Project Settings or the Publish dialog.
Expected: comfortably under the phone Lens size limit shown there. If it is over, re-encode the chants smaller:

```bash
ffmpeg -i snapchat-lens/Assets/Audio/Chakra1Root.mp3 -b:a 48k -ac 1 snapchat-lens/Assets/Audio/tmp.mp3 && mv snapchat-lens/Assets/Audio/tmp.mp3 snapchat-lens/Assets/Audio/Chakra1Root.mp3
```

Repeat for the other six chants, then re-import them in Lens Studio.

- [ ] **Step 4: Icon**

Set the Lens icon in Project Settings to `devpost/healer-icon.png` copied into `snapchat-lens/Assets/Images/healer-icon.png` first:

```bash
cp devpost/healer-icon.png snapchat-lens/Assets/Images/healer-icon.png
```

- [ ] **Step 5: Write the report**

`snapchat-lens/docs/test-report.md` with three sections: logic tests (output of `npm test`), preview checks (self-test lines, soak numbers, Glow screenshots noted), and phone checks (filled in during Task 16).

- [ ] **Step 6: Commit**

```bash
git add snapchat-lens/docs/test-report.md snapchat-lens/Assets snapchat-lens/HealerMobile.esproj
git commit -m "Record real-clock, Glow and size checks"
```

---

### Task 16: Test on a real phone

**Files:**
- Modify: `snapchat-lens/docs/test-report.md`

**Interfaces:**
- Consumes: a phone with Snapchat signed in to the same account as Lens Studio.

- [ ] **Step 1: Pair the phone**

In Lens Studio use the pair-with-Snapchat button, scan the code in Snapchat, and send the Lens.

- [ ] **Step 2: Run a full session**

Do a complete session with a 5 minute timer: start, wake, swipe through chakras, set the timer, double tap, watch the bar, wait for the finish.
Expected: every step works by touch; sound plays; confetti and applause at the end.

- [ ] **Step 3: Check the open questions from the spec**

- Lock the screen for 30 seconds mid-session, then unlock. Note whether audio stopped and whether the session shows as finished when it should.
- Note whether a double tap is easy and whether swipes feel reliable.
- Note whether the Lens loads at all with this much audio.

- [ ] **Step 4: Record the results**

Add the answers to the phone section of `snapchat-lens/docs/test-report.md`. If swipe or double-tap timing feels off, change `HealerTouchClassifier` defaults or the `HealerTapDetector` window, add a test for the new value, and repeat.

- [ ] **Step 5: Commit**

```bash
git add snapchat-lens/docs/test-report.md snapchat-lens/Assets/Scripts/logic snapchat-lens/tests
git commit -m "Record phone test results and tune touch timing"
```

---

## Spec coverage check

| Spec item | Task |
|---|---|
| Standalone project in `snapchat-lens/`, phone target | 1 |
| Start screen, wake, choose, timer, run, finish | 8, 10, 13 |
| Touch: tap, double tap, swipe | 5, 9, 13 |
| Seven chakras, label format, chants | 4, 13 |
| Chant preview and full chant loop, music, click, applause | 11, 13 |
| Real-clock timer; backward clock ends the session; finished on return | 3, 13, 15 |
| Fading bar and tap to peek | 10, 13 |
| Confetti | 12 |
| Glow Low, Med, High | 6, 8, 10, 13, 15 |
| Keep-screen-on line on the timer panel only | 10 |
| Missing audio is logged once | 11 |
| Touches ignored during animation | 13 |
| Tests: logic, flow, real clock, phone | 2 to 6, 14, 15, 16 |
| Lens name HEALER and icon | 1, 15 |
| Nothing shared with other projects | Global constraints, 7 |
