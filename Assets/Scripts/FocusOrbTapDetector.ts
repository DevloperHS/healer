// FocusOrbTapDetector: pure tap/double-tap timing helper. No scene access.
// registerTap returns "double" if a prior tap is within the window, otherwise
// "single" (immediate, armed for double detection) or "pending" (deferred; update() fires it).

export type TapResult = "single" | "double" | "pending";

export class FocusOrbTapDetector {
  private windowSec: number;
  private pending: boolean = false;
  private pendingTime: number = 0;
  private armed: boolean = false;
  private armedTime: number = 0;

  constructor(windowSec: number = 0.5) {
    this.windowSec = windowSec;
  }

  setWindow(sec: number): void {
    this.windowSec = sec;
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
    if (this.armed && nowSec - this.armedTime > this.windowSec) {
      this.armed = false;
    }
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
