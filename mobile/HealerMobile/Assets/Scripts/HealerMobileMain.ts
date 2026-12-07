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
    // Wire in OnStart: the Audio object sits lower in the hierarchy, so its script is not awake during our onAwake.
    this.createEvent("OnStartEvent").bind(() => this.init());
  }

  private init() {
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
      if (this.state.selectMinutes(m)) {
        this.audio.pop();
        this.ui.showTimerPanel(m);
      }
    });
    this.ui.onTimerConfirm(() => {
      if (this.state.confirm()) this.audio.pop();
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
      case "TimerSet":
        if (kind === "double") {
          this.audio.pop();
          this.beginSession();
        }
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
    if (this.state.phase !== "ChakraPicking") return;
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
      doubleTap: () => self.handleTap("double"),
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
