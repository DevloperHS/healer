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
  @input ringA: SceneObject; // start-screen ripple rings (children of OrbRoot, own material each)
  @input ringB: SceneObject;
  @input oneDot: SceneObject; // start pills
  @input twoDots: SceneObject;
  @input dotSingle: SceneObject; // the dot inside the one-dot pill
  @input dotA: SceneObject; // the two dots inside the two-dot pill
  @input dotB: SceneObject;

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

  // Start screen animation (one clock: introT). Times in seconds from Lens start.
  private static readonly INTRO_END = 1.75;
  private static readonly OUT_SEC = 0.6; // start screen fades out over this long when the orb wakes
  private static readonly RING_PERIOD = 4.6;
  private introT = 0;
  private outT = -1; // -1: not fading out; otherwise seconds since the fade-out began
  private startActive = true;
  private pillMats: Pass[] = [];
  private pillBase: vec4[] = [];
  private dotMats: Pass[] = [];
  private dotBase: vec4[] = [];
  private ringMats: Pass[] = [];
  private wordText: Text;
  private wordBase: vec4;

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
    this.collectStartMaterials();
    this.showStart();
    this.updateStart(); // first frame: everything invisible
  }

  onArrow(cb: (d: -1 | 1) => void) { this.arrowCbs.push(cb); }
  onTimerPick(cb: (m: number) => void) { this.timerCbs.push(cb); }
  onTimerConfirm(cb: () => void) { this.confirmCbs.push(cb); }
  onGlow(cb: (l: GlowLevel) => void) { this.glowCbs.push(cb); }
  isAnimating(): boolean { return this.fades > 0 || this.introT < HealerUI.INTRO_END || (this.startActive && this.outT >= 0); }

  showStart() {
    this.wordmark.enabled = true;
    this.startDots.enabled = true;
    this.ringA.enabled = true;
    this.ringB.enabled = true;
    this.startActive = true;
    this.outT = -1;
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
    // The start screen fades out smoothly (updateStart disables the objects when it is done).
    if (this.startActive && this.outT < 0) this.outT = 0;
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
    this.updateStart(Math.min(dt, 0.05));
    if (!this.barVisible) return;
    this.barBright = Math.max(0, this.barBright - dt / 4);
    const alpha = this.barBaseAlpha + (0.95 - this.barBaseAlpha) * this.barBright;
    this.barImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    this.barConnectorImage.mainPass.baseColor = new vec4(1, 1, 1, alpha);
    this.barFillImages.forEach(im => (im.mainPass.baseColor = new vec4(0.88, 0.88, 0.9, alpha)));
  }

  private static ease(x: number): number {
    const c = Math.min(1, Math.max(0, x));
    return c * c * (3 - 2 * c);
  }

  private collectStartMaterials() {
    const pass = (o: SceneObject) => (o.getComponent("Component.Image") as Image).mainPass;
    this.pillMats = [pass(this.oneDot), pass(this.twoDots)];
    this.dotMats = [pass(this.dotSingle)]; // DotA and DotB share the same material
    this.ringMats = [pass(this.ringA), pass(this.ringB)];
    this.pillBase = this.pillMats.map(m => m.baseColor);
    this.dotBase = this.dotMats.map(m => m.baseColor);
    this.wordText = this.wordmark.getComponent("Component.Text") as Text;
    this.wordBase = this.wordText.textFill.color;
  }

  /** Drives the start screen: staggered fade-in, ripple rings, taking-turns dot pulses, fade-out on wake. */
  private updateStart(dt: number = 0) {
    if (!this.startActive) return;
    this.introT += dt;
    let out = 1;
    if (this.outT >= 0) {
      this.outT += dt;
      out = 1 - HealerUI.ease(this.outT / HealerUI.OUT_SEC);
    }
    const t = this.introT;
    const aOrb = HealerUI.ease(t / 1.2); // rings follow the orb
    const aPill = HealerUI.ease((t - 0.4) / 1.1) * out;
    const aWord = HealerUI.ease((t - 0.8) / (HealerUI.INTRO_END - 0.8)) * out;

    this.pillMats.forEach((m, i) => {
      const b = this.pillBase[i];
      m.baseColor = new vec4(b.r, b.g, b.b, b.a * aPill);
    });
    this.dotMats.forEach((m, i) => {
      const b = this.dotBase[i];
      m.baseColor = new vec4(b.r, b.g, b.b, b.a * aPill);
    });
    this.wordText.textFill.color = new vec4(this.wordBase.r, this.wordBase.g, this.wordBase.b, this.wordBase.a * aWord);

    // Ripples: period 4.6 s, second ring half a cycle behind; scale 0.88 to 1.38, opacity a * sin(pi p) * 0.3.
    [this.ringA, this.ringB].forEach((r, i) => {
      const p = (t / HealerUI.RING_PERIOD + i * 0.5) % 1;
      const e = 1 - (1 - p) * (1 - p);
      const sc = 0.88 + 0.5 * e;
      r.getTransform().setLocalScale(new vec3(sc, sc, 1));
      this.ringMats[i].baseColor = new vec4(1, 1, 1, aOrb * out * Math.sin(Math.PI * p) * 0.3);
    });

    // Dots take turns: the single dot first, then the two dots together, once per ring cycle.
    const c = t % HealerUI.RING_PERIOD;
    const pulse = (t0: number) => {
      const u = (c - t0) / 0.5;
      return u >= 0 && u <= 1 ? Math.sin(Math.PI * u) : 0;
    };
    const sSingle = 1 + 0.7 * pulse(2.0);
    const sPair = 1 + 0.7 * pulse(3.4);
    this.dotSingle.getTransform().setLocalScale(new vec3(sSingle, sSingle, 1));
    this.dotA.getTransform().setLocalScale(new vec3(sPair, sPair, 1));
    this.dotB.getTransform().setLocalScale(new vec3(sPair, sPair, 1));

    if (this.outT >= HealerUI.OUT_SEC) {
      this.startActive = false;
      this.outT = -1;
      this.introT = HealerUI.INTRO_END;
      this.wordmark.enabled = false;
      this.startDots.enabled = false;
      this.ringA.enabled = false;
      this.ringB.enabled = false;
    }
  }
}
