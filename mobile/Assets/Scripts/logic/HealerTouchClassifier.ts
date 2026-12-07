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
