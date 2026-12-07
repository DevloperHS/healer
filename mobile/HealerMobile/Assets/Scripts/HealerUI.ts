import { GlowLevel } from "./logic/HealerGlow";

@component
export class HealerUI extends BaseScriptComponent {
  @input wordmark: SceneObject;
  @input startDots: SceneObject;
  @input label: Text; // first line of the label
  @input label2: Text; // second line, dimmer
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
  @input glowFills: SceneObject[]; // grey fill behind each Glow pill, order: low, med, high
  @input timerPanel: SceneObject;
  @input timerTouches: InteractionComponent[]; // order: 5, 10, 25, 30
  @input timerTexts: Text[]; // same order
  @input timerFills: SceneObject[]; // grey fill behind each pill, same order; the chosen length's fill is on
  @input tickTouch: InteractionComponent;
  @input barObject: SceneObject;
  @input barImage: Image; // the outlined track
  @input barTransform: ScreenTransform; // the Fill container: its right edge moves left as the session runs
  @input barFillImages: Image[]; // left cap, middle, right cap of the fill (own material each)
  @input barConnectorImage: Image; // the line from the track down to the orb

  /** Smallest fill width as a fraction of the track's inner width: the fill's height (two end caps) over its full width, 0.9 / 7.4. */
  private static readonly FILL_MIN = 0.9 / 7.4;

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
  private arrowsWanted = false; // true only in the picking state

  onAwake() {
    // Taps on the controls must not fall through to Snapchat's own touch handling.
    global.touchSystem.touchBlocking = true;
    this.arrowLeftTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(-1)));
    this.arrowRightTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(1)));
    this.minutes.forEach((m, i) => this.timerTouches[i].onTap.add(() => this.timerCbs.forEach(cb => cb(m))));
    this.tickTouch.onTap.add(() => this.confirmCbs.forEach(cb => cb()));
    this.gearTouch.onTap.add(() => {
      this.glowMenu.enabled = !this.glowMenu.enabled;
      this.updateArrows();
    });
    const g = (l: GlowLevel) => () => {
      this.glowMenu.enabled = false;
      this.updateArrows();
      this.markGlow(l);
      this.glowCbs.forEach(cb => cb(l));
    };
    this.markGlow("med"); // Glow starts on Med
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
    this.arrowsWanted = false;
    this.glowMenu.enabled = false;
    this.updateArrows();
    this.gear.enabled = false;
    this.timerPanel.enabled = false;
    this.barObject.enabled = false;
    this.barVisible = false;
  }

  showPicking(label: string) {
    this.wordmark.enabled = false;
    this.startDots.enabled = false;
    this.labelObject.enabled = true;
    this.setLabel(label);
    this.arrowsWanted = true;
    this.updateArrows();
    this.gear.enabled = true;
    this.timerPanel.enabled = false;
  }

  /** The label is two lines separated by a newline, e.g. "Root Chakra\n(Muladhara)". */
  setLabel(label: string) {
    const i = label.indexOf("\n");
    this.label.text = i < 0 ? label : label.substring(0, i);
    this.label2.text = i < 0 ? "" : label.substring(i + 1);
  }

  showPicked() {
    this.arrowsWanted = false;
    this.updateArrows();
    this.timerPanel.enabled = false;
  }

  showTimerPanel(selected: number | null) {
    this.timerPanel.enabled = true;
    this.glowMenu.enabled = false;
    this.arrowsWanted = false;
    this.updateArrows();
    this.minutes.forEach((m, i) => {
      if (this.timerFills[i]) this.timerFills[i].enabled = m === selected;
    });
  }

  hideTimerPanel() {
    this.timerPanel.enabled = false;
  }

  showRunning() {
    this.arrowsWanted = false;
    this.updateArrows();
    this.timerPanel.enabled = false;
    this.glowMenu.enabled = false;
    this.gear.enabled = false;
    this.labelObject.enabled = false;
    this.barObject.enabled = true;
    this.barVisible = true;
    this.barBaseAlpha = 0.35;
    this.barBright = 0;
    this.setProgress(1);
  }

  setProgress(fraction: number) {
    this.barFraction = Math.min(1, Math.max(0, fraction));
    // The fill is anchored at the track's left end and its right edge drains leftwards (anchors run -1 to 1).
    const a = this.barTransform.anchors;
    a.left = -1;
    // Never narrower than the two round end caps (a full circle), so the caps never overlap and the ends stay round.
    a.right = -1 + 2 * Math.max(this.barFraction, HealerUI.FILL_MIN);
    this.barTransform.anchors = a;
    this.barTransform.getSceneObject().enabled = this.barFraction > 0.01;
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

  /** The arrows show only in the picking state and are hidden while the Glow bar is open. */
  private updateArrows() {
    const on = this.arrowsWanted && !this.glowMenu.enabled;
    this.arrowLeft.enabled = on;
    this.arrowRight.enabled = on;
  }

  /** Fill the pill of the current Glow level grey (fills are ordered low, med, high). */
  private markGlow(level: GlowLevel) {
    const order: GlowLevel[] = ["low", "med", "high"];
    order.forEach((l, i) => {
      if (this.glowFills[i]) this.glowFills[i].enabled = l === level;
    });
  }

  private update(dt: number) {
    if (!this.barVisible) return;
    this.barBright = Math.max(0, this.barBright - dt / 4);
    const alpha = this.barBaseAlpha + (0.95 - this.barBaseAlpha) * this.barBright;
    this.barImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    this.barConnectorImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    this.barFillImages.forEach(im => (im.mainPass.baseColor = new vec4(0.88, 0.88, 0.9, alpha)));
  }
}
