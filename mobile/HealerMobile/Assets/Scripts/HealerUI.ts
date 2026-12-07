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
  @input timerTexts: Text[]; // same order, used to mark the selected option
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
    // Taps on the controls must not fall through to Snapchat's own touch handling.
    global.touchSystem.touchBlocking = true;
    this.arrowLeftTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(-1)));
    this.arrowRightTouch.onTap.add(() => this.arrowCbs.forEach(cb => cb(1)));
    this.minutes.forEach((m, i) => this.timerTouches[i].onTap.add(() => this.timerCbs.forEach(cb => cb(m))));
    this.tickTouch.onTap.add(() => this.confirmCbs.forEach(cb => cb()));
    this.gearTouch.onTap.add(() => (this.glowMenu.enabled = !this.glowMenu.enabled));
    const g = (l: GlowLevel) => () => {
      this.glowMenu.enabled = false;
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

  /** The label is two lines separated by a newline, e.g. "Root Chakra\n(Muladhara)". */
  setLabel(label: string) {
    const i = label.indexOf("\n");
    this.label.text = i < 0 ? label : label.substring(0, i);
    this.label2.text = i < 0 ? "" : label.substring(i + 1);
  }

  showPicked() {
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
    this.timerPanel.enabled = false;
  }

  showTimerPanel(selected: number | null) {
    this.timerPanel.enabled = true;
    this.glowMenu.enabled = false;
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
    this.minutes.forEach((m, i) => {
      const t = this.timerTexts[i];
      if (t) t.textFill.color = m === selected ? new vec4(1, 0.78, 0.55, 1) : new vec4(1, 1, 1, 0.9);
    });
  }

  hideTimerPanel() {
    this.timerPanel.enabled = false;
  }

  showRunning() {
    this.arrowLeft.enabled = false;
    this.arrowRight.enabled = false;
    this.timerPanel.enabled = false;
    this.glowMenu.enabled = false;
    this.gear.enabled = false;
    this.labelObject.enabled = false;
    this.barObject.enabled = true;
    this.barVisible = true;
    this.barBaseAlpha = 0.2;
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
    const alpha = this.barBaseAlpha + (0.9 - this.barBaseAlpha) * this.barBright;
    this.barImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
  }
}
