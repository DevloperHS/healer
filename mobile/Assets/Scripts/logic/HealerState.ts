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
