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
