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
