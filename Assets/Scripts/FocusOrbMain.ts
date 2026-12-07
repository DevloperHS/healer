// FocusOrbMain.ts
// Owns: orchestration of state machine, orb, UI, audio, confetti; session timer; LEAF test hook.
// Must not: build UI or hold view state. All cross-component calls happen from OnStart/Update.
import { FocusOrbUI } from "./FocusOrbUI";
import { FocusOrbOrbController } from "./FocusOrbOrbController";
import { FocusOrbAudioController } from "./FocusOrbAudioController";
import { FocusOrbConfetti } from "./FocusOrbConfetti";
import { FocusOrbState, FocusOrbPhase } from "./FocusOrbState";
import { FocusOrbTapDetector } from "./FocusOrbTapDetector";
import { CHAKRAS } from "./FocusOrbChakras";

@component
export class FocusOrbMain extends BaseScriptComponent {
    // ---- References (wired by bootstrap) ----
    @input
    @hint("FocusOrbOrbController on the Orb")
    orbController!: FocusOrbOrbController;
    @input
    @hint("FocusOrbUI script on FocusOrbUIRoot")
    ui!: FocusOrbUI;
    @input
    @hint("FocusOrbAudioController")
    audio!: FocusOrbAudioController;
    @input
    @hint("FocusOrbConfetti on the Confetti object")
    confetti!: FocusOrbConfetti;

    // ---- Tunables ----
    @input
    @hint("Demo: 1 session minute = demoSecondsPerMinute real seconds")
    demoMode: boolean = true;
    @input
    @hint("Seconds per session minute in demo mode")
    demoSecondsPerMinute: number = 1;
    @input
    @hint("Double-tap window (s)")
    doubleTapWindowSec: number = 0.5;
    @input
    @hint("How long the instruction text stays (s)")
    instructionDurationSec: number = 3;
    @input
    @hint("Show the wordless start screen (orb waits, tap to begin). Off = begin straight away, e.g. for recording")
    showStartScreen: boolean = true;
    @input
    @hint("Seconds for the music to fade in after Begin")
    musicFadeInSec: number = 3;
    @input
    @hint("Seconds for the orb to wake (grow and brighten) after Begin")
    wakeSec: number = 1.8;
    @input
    @hint("Seconds into a session before the progress bar dims to a faint line")
    progressDimAfterSec: number = 5;
    @input
    @hint("Seconds the progress bar stays bright after you tap the orb during a session")
    progressPeekSec: number = 4;
    @input
    @hint("Starting chakra 0-6")
    startChakraIndex: number = 0;
    @input
    @hint("Orb fade-in duration (s) before chakra UI appears")
    orbFadeInSec: number = 2;

    private state!: FocusOrbState;
    private tap!: FocusOrbTapDetector;
    private now: number = 0;
    private started: boolean = false;
    private uiVisibleAfter: number = 0;
    private arrowsReleased: boolean = false;
    private startShown: boolean = false;
    private instructionUntil: number = -1;
    private dimAt: number = -1;
    private clockSkewMs: number = 0; // test hook only: simulates real time passing while the Lens is stalled
    private glowLevel: number = 1;
    private runDemo: boolean = true;
    private runSecPerMin: number = 1;
    // The fast demo clock can be switched on from the scene input (demoMode) or, for tests, from the test hook.
    // A hook-set demo clock must never outlive its test, or later sessions would run fast: it expires by
    // itself after 90 s and also resets when a session finishes.
    private demoFromHook: boolean = false;
    private demoHookUntilMs: number = 0;

    onAwake() {
        if (!this.orbController || !this.ui || !this.audio || !this.confetti) {
            print("[FocusOrb] FocusOrbMain: missing @input wiring (orbController/ui/audio/confetti)");
            return;
        }
        this.runDemo = this.demoMode;
        this.runSecPerMin = this.demoSecondsPerMinute;
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    private onStart() {
        const n = CHAKRAS.length;
        this.state = new FocusOrbState(
            n,
            Math.max(0, Math.min(n - 1, Math.round(this.startChakraIndex))),
            this.showStartScreen ? "Start" : "ChakraPicking"
        );
        this.tap = new FocusOrbTapDetector(this.doubleTapWindowSec);
        this.state.addPhaseListener((p, prev) => this.onPhase(p, prev));
        this.state.addChakraListener((i) => this.applyChakra(i, true));

        this.orbController.onTap.add(() => this.onOrbTap());
        this.ui.onPrevChakra.add(() => this.step(-1));
        this.ui.onNextChakra.add(() => this.step(1));
        this.ui.onMinutesSelected.add((m: number) => this.selectMinutes(m));
        this.ui.onConfirmTimer.add(() => this.confirmTimer());
        this.ui.onButtonPressed.add(() => this.clickFeedback());
        this.ui.onGlowSelected.add((level: number) => this.setGlow(level));

        this.audio.prepareChakra(this.state.chakraIndex); // load the first chant now, while nothing is moving
        if (this.state.phase === "Start") {
            this.ui.setLabelAllowed(false); // no text on the start screen
            this.orbController.setSleeping();
        } else {
            this.audio.startMusic(this.musicFadeInSec);
        }
        this.applyChakra(this.state.chakraIndex, false);
        this.orbController.setPulseEnabled(true);
        this.orbController.fadeIn(this.orbFadeInSec);
        this.uiVisibleAfter = this.orbFadeInSec;
        this.installHook();
        this.started = true;
        print("[FocusOrb] phase=" + this.state.phase);
    }

    private onUpdate() {
        if (!this.started) return;
        const dt = getDeltaTime();
        this.now += dt;
        if (this.state.phase === "Start") {
            if (!this.startShown && this.now >= this.uiVisibleAfter) {
                this.startShown = true;
                this.ui.showStart();
            }
        } else if (!this.arrowsReleased && this.now >= this.uiVisibleAfter) {
            this.arrowsReleased = true;
            this.ui.setLabelAllowed(true);
            if (this.state.phase === "ChakraPicking") this.ui.showArrows();
            this.ui.showGear();
            this.audio.playChakraPreview(this.state.chakraIndex);
        }
        if (this.tap.update(this.now)) {
            print("[FocusOrb] tap=single");
            this.onSingle();
        }
        if (this.instructionUntil >= 0 && this.now >= this.instructionUntil) {
            this.instructionUntil = -1;
            this.ui.hideInstruction();
        }
        if (this.dimAt >= 0 && this.now >= this.dimAt) {
            this.dimAt = -1;
            if (this.state.phase === "Running") this.ui.dimProgress(true);
        }
        if (this.state.phase === "Running") {
            const f = this.state.tick(dt, this.nowMs());
            this.ui.setProgress(f);
        }
    }

    /** The user tapped the waiting orb: wake it, fade the music in, then bring in the controls. */
    private beginExperience() {
        if (!this.started || !this.state.begin()) return;
        this.ui.hideStart();
        this.orbController.wake(this.wakeSec);
        this.audio.startMusic(this.musicFadeInSec);
        this.arrowsReleased = false;
        this.uiVisibleAfter = this.now + this.wakeSec * 0.9; // controls arrive as the orb finishes waking
        print("[FocusOrb] begin");
    }

    /** Puts the demo clock back to the scene's setting once a test-set demo clock is done or has expired. */
    private expireHookDemo(force: boolean = false) {
        if (!this.demoFromHook) return;
        if (force || Date.now() > this.demoHookUntilMs) {
            this.runDemo = this.demoMode;
            this.runSecPerMin = this.demoSecondsPerMinute;
            this.demoFromHook = false;
        }
    }

    /** Real wall-clock time in ms: the session countdown follows this, not frame time. */
    private nowMs(): number {
        return Date.now() + this.clockSkewMs;
    }

    // ---- Actions ----
    private step(dir: number) {
        if (!this.started || this.state.phase !== "ChakraPicking") return;
        if (dir > 0) this.state.next(); else this.state.prev();
    }

    private applyChakra(i: number, feedback: boolean) {
        const c = CHAKRAS[i];
        this.ui.setChakraLabel(c.label);
        this.orbController.setColor(c.color);
        if (feedback) {
            if (this.arrowsReleased) this.audio.playChakraPreview(i);
        }
        print("[FocusOrb] chakra=" + c.english);
    }

    /** Bubble pop sound for every click (orb or button). */
    private clickFeedback() {
        this.audio.playChime();
    }

    /** Glow setting from the settings menu: orb brightness Low (0) / Med (1) / High (2) for the room's light. */
    private setGlow(level: number) {
        this.glowLevel = Math.max(0, Math.min(2, Math.round(level)));
        this.orbController.setGlowLevel(this.glowLevel);
        this.ui.setGlowLevel(this.glowLevel);
    }

    private selectMinutes(m: number) {
        if (!this.started) return;
        if (this.state.selectMinutes(m)) this.ui.setSelectedMinutes(m);
    }

    private confirmTimer() {
        if (!this.started) return;
        this.state.confirm();
    }

    private onOrbTap() {
        if (!this.started) return;
        this.clickFeedback();
        this.orbController.pushBack();
        const ph = this.state.phase;
        if (ph === "Start") { this.beginExperience(); return; }
        if (ph === "Running") {
            // Peek: bring the progress bar back for a few seconds, then it dims again.
            this.ui.dimProgress(false);
            this.dimAt = this.now + Math.max(1, this.progressPeekSec);
        }
        if (ph === "TimerPanelOpen" || ph === "Running") { this.tap.cancel(); return; }
        if (ph === "ChakraPicking") {
            const r = this.tap.registerTap(this.now, true);
            if (r === "double") { print("[FocusOrb] tap=double"); this.onDouble(); }
            else { print("[FocusOrb] tap=single"); this.state.pick(); }
            return;
        }
        const r = this.tap.registerTap(this.now, false);
        if (r === "double") { print("[FocusOrb] tap=double"); this.onDouble(); }
    }

    private onSingle() {
        const ph = this.state.phase;
        if (ph === "Picked" || ph === "TimerSet" || ph === "Finished") this.state.openTimerPanel();
    }

    private onDouble() {
        const ph = this.state.phase;
        if (ph === "TimerSet") {
            const mins = this.state.confirmedMinutes || 0;
            this.expireHookDemo();
            const perMin = this.runDemo ? this.runSecPerMin : 60;
            this.state.start(mins * perMin, this.nowMs());
            print("[FocusOrb] session start: " + mins + " min = " + (mins * perMin) + " s on the " + (this.runDemo ? "DEMO (fast)" : "real") + " clock");
        } else if (ph === "Picked") {
            this.ui.showInstruction();
            this.instructionUntil = this.now + this.instructionDurationSec;
        }
    }

    private onPhase(p: FocusOrbPhase, _prev: FocusOrbPhase) {
        print("[FocusOrb] phase=" + p);
        switch (p) {
            case "ChakraPicking":
                if (_prev !== "Start") this.ui.showArrows(); // from Start, the controls arrive after the orb wakes
                break;
            case "Picked":
                this.ui.showGear();
                this.ui.hideArrows();
                this.ui.hideTimerPanel();
                this.ui.hideProgress();
                break;
            case "TimerPanelOpen":
                this.ui.hideGear(); // the panel occupies the gear's spot; settings return once the timer is set
                this.instructionUntil = -1;
                this.ui.hideInstruction();
                this.ui.showTimerPanel();
                this.ui.setSelectedMinutes(this.state.selectedMinutes);
                break;
            case "TimerSet":
                this.ui.showGear();
                this.ui.hideTimerPanel();
                break;
            case "Running":
                this.ui.hideTimerPanel();
                this.ui.hideInstruction();
                this.ui.showProgress();
                this.ui.setProgress(1);
                this.ui.hideGear();
                this.dimAt = this.now + Math.max(1, this.progressDimAfterSec);
                this.audio.playChakraTone(this.state.chakraIndex);
                break;
            case "Finished":
                this.expireHookDemo(true); // a test's fast clock never carries over to the next session
                this.dimAt = -1;
                this.ui.hideProgress();
                this.ui.showGear();
                this.audio.stopChakraTone();
                this.confetti.burst(this.orbController.getColor());
                this.audio.playClap();
                print("[FocusOrb] session finished");
                this.state.returnToPicked();
                break;
        }
    }

    // ---- LEAF test hook ----
    private installHook() {
        const self = this;
        (global as any).focusOrbTest = {
            getPhase: () => self.state.phase,
            getChakraIndex: () => self.state.chakraIndex,
            getChakraName: () => CHAKRAS[self.state.chakraIndex].english,
            getOrbColor: () => self.orbController.getColor(),
            getSelectedMinutes: () => self.state.selectedMinutes,
            getProgress: () => self.ui.getProgress(),
            isArrowsVisible: () => self.ui.isArrowsVisible(),
            isTimerPanelVisible: () => self.ui.isTimerPanelVisible(),
            isProgressVisible: () => self.ui.isProgressVisible(),
            isInstructionVisible: () => self.ui.isInstructionVisible(),
            getConfettiBurstCount: () => self.confetti.getBurstCount(),
            getClapPlayCount: () => self.audio.getClapPlayCount(),
            getChimeCount: () => self.audio.getChimeCount(),
            getPreviewCount: () => self.audio.getPreviewCount(),
            getFullChantCount: () => self.audio.getFullChantCount(),
            isChantPlaying: () => self.audio.isChantPlaying(),
            isPreviewActive: () => self.audio.isPreviewActive(),
            getDurationSec: () => self.state.durationSec,
            isStartVisible: () => self.ui.isStartVisible(),
            beginForTest: () => self.beginExperience(),
            getOrbWake: () => self.orbController.getWake(),
            isMusicPlaying: () => self.audio.isMusicPlaying(),
            getMusicVolume: () => self.audio.getMusicVolume(),
            getElapsedSec: () => self.state.elapsedSec,
            skewClock: (sec: number) => { self.clockSkewMs += sec * 1000; },
            isProgressDimmed: () => self.ui.isProgressDimmed(),
            getProgressBrightness: () => self.ui.getProgressBrightness(),
            getGlowLevel: () => self.orbController.getGlowLevel(),
            getOrbBodyAlpha: () => self.orbController.getBodyAlpha(),
            isGearVisible: () => self.ui.isGearVisible(),
            isSettingsMenuVisible: () => self.ui.isSettingsMenuVisible(),
            tapOrb: () => self.onOrbTap(),
            doubleTapOrb: () => { self.onOrbTap(); self.onOrbTap(); },
            nextChakra: () => self.step(1),
            prevChakra: () => self.step(-1),
            selectMinutes: (m: number) => self.selectMinutes(m),
            confirmTimer: () => self.confirmTimer(),
            isDemoClockActive: () => self.runDemo,
            setDemoMode: (on: boolean, secondsPerMinute?: number) => {
                self.demoFromHook = on !== self.demoMode;
                self.demoHookUntilMs = Date.now() + 90000; // see expireHookDemo
                self.runDemo = on;
                if (secondsPerMinute !== undefined) self.runSecPerMin = secondsPerMinute;
            },
        };
    }
}
