import { GLOW, GlowLevel, DEFAULT_GLOW } from "./logic/HealerGlow";

@component
export class HealerOrbController extends BaseScriptComponent {
  @input orbRoot: SceneObject;
  @input orbImage: Image;
  @input haloImage: Image;
  @input glowImage: Image;
  @input roomImage: Image;
  @input breathSeconds: number = 7;
  @input uiCamera: Camera;
  /** Hit radius as a fraction of screen HEIGHT. Drawn orb at full scale is 2.5/20 = 0.125. */
  @input orbRadiusNorm: number = 0.14;

  private t = 0;
  private waking = false;
  private wakeT = 0;
  private wakeDone = false;
  private baseScale = 0.45;
  private pulseT = 1;
  private glow = GLOW[DEFAULT_GLOW];
  private color = new vec4(0.96, 0.42, 0.42, 1);

  onAwake() {
    this.orbRoot.getTransform().setLocalScale(new vec3(this.baseScale, this.baseScale, 1));
    this.paint();
    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
  }

  setColor(rgb: [number, number, number]) {
    this.color = new vec4(rgb[0], rgb[1], rgb[2], 1);
    this.paint();
  }

  wake() {
    this.waking = true;
    this.wakeT = 0;
  }

  isAnimating(): boolean {
    return this.waking;
  }

  applyGlow(level: GlowLevel) {
    this.glow = GLOW[level];
    this.paint();
  }

  pulse() {
    this.pulseT = 0;
  }

  hitTest(nx: number, ny: number): boolean {
    // Touch coords: normalised, origin top-left, y down. Orb centre is 0.45 from the top (screen point y -0.1).
    // Scale dx by aspect (width/height) so both axes are in screen-height units: a true circle.
    const aspect = this.uiCamera && this.uiCamera.aspect > 0 ? this.uiCamera.aspect : 0.5;
    const dx = (nx - 0.5) * aspect;
    const dy = ny - 0.45;
    return Math.sqrt(dx * dx + dy * dy) <= this.orbRadiusNorm;
  }

  private paint() {
    const c = this.color;
    this.orbImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, this.glow.orbAlpha);
    this.glowImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, 0.35 * this.glow.haloScale);
    this.haloImage.mainPass.baseColor = new vec4(1, 1, 1, 0.35 * this.glow.haloScale);
    const b = this.glow.sceneBrightness;
    this.roomImage.mainPass.baseColor = new vec4(0.106 * b, 0.09 * b, 0.078 * b, 1);
  }

  private update(dt: number) {
    const step = Math.min(dt, 0.05);
    this.t += step;
    if (this.waking) {
      this.wakeT = Math.min(1, this.wakeT + step / 1.6);
      const e = this.wakeT * this.wakeT * (3 - 2 * this.wakeT);
      this.baseScale = 0.45 + 0.55 * e;
      if (this.wakeT >= 1) {
        this.waking = false;
        this.wakeDone = true;
      }
    }
    const breath = this.wakeDone ? 1 + 0.03 * Math.sin((this.t * 2 * Math.PI) / this.breathSeconds) : 1;
    this.pulseT = Math.min(1, this.pulseT + step / 0.3);
    const pulse = 1 + 0.04 * Math.sin(this.pulseT * Math.PI);
    const s = this.baseScale * breath * pulse;
    this.orbRoot.getTransform().setLocalScale(new vec3(s, s, 1));
  }
}
