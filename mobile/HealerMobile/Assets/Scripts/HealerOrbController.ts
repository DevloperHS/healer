import { GLOW, GlowLevel, DEFAULT_GLOW } from "./logic/HealerGlow";

@component
export class HealerOrbController extends BaseScriptComponent {
  @input orbRoot: SceneObject;
  @input orbImage: Image;
  @input haloImage: Image;
  @input rimImage: Image;
  @input glowImage: Image;
  @input roomImage: Image;
  @input breathSeconds: number = 7;
  @input uiCamera: Camera;
  /** Hit radius as a fraction of screen HEIGHT. The orb image is 4.0 units wide each side (of a 20 unit tall screen); its visible edge sits at about 0.89 of that, so the drawn orb at full scale is about 0.18 of the height (36 percent diameter). */
  @input orbRadiusNorm: number = 0.18;

  private static readonly INTRO_END = 1.75; // start-up fade-in; the orb, rim and glow are done after 1.2 s
  private t = 0;
  private introT = 0;
  private introA = 0; // 0 at Lens start, smooth to 1
  private waking = false;
  private wakeT = 0;
  private baseScale = 0.45;
  private pulseT = 1;
  private haloFade = 1;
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
    return this.waking || this.introT < HealerOrbController.INTRO_END;
  }

  applyGlow(level: GlowLevel) {
    this.glow = GLOW[level];
    this.paint();
  }

  pulse() {
    this.pulseT = 0;
  }

  hitTest(nx: number, ny: number): boolean {
    // Touch coords: normalised, origin top-left, y down. The orb is drawn at OrbRoot's ScreenTransform centre
    // (anchor y -0.1, i.e. 0.55 from the top), so read the centre from the scene instead of hard-coding it.
    // Scale dx by aspect (width/height) so both axes are in screen-height units: a true circle.
    const aspect = this.uiCamera && this.uiCamera.aspect > 0 ? this.uiCamera.aspect : 0.5;
    const st = this.orbRoot.getComponent("Component.ScreenTransform");
    const c = st ? st.anchors.getCenter() : new vec2(0, -0.1);
    const dx = (nx - (c.x + 1) / 2) * aspect;
    const dy = ny - (1 - c.y) / 2;
    return Math.sqrt(dx * dx + dy * dy) <= this.orbRadiusNorm;
  }

  private paint() {
    const c = this.color;
    const a = this.introA;
    this.orbImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, this.glow.orbAlpha * a);
    this.rimImage.mainPass.baseColor = new vec4(Math.min(1, c.r + 0.25), Math.min(1, c.g + 0.25), Math.min(1, c.b + 0.25), 0.9 * a);
    this.glowImage.mainPass.baseColor = new vec4(c.r, c.g, c.b, 0.35 * this.glow.haloScale * a);
    this.haloImage.mainPass.baseColor = new vec4(1, 1, 1, 0.35 * this.glow.haloScale * this.haloFade * a);
    // Dim overlay over the room picture: darker for Low, lighter for High (Low 0.65, Med 0.45, High 0.25).
    const overlayAlpha = Math.min(0.8, Math.max(0.1, 1.02 - 0.67 * this.glow.sceneBrightness));
    this.roomImage.mainPass.baseColor = new vec4(0, 0, 0, overlayAlpha);
  }

  private update(dt: number) {
    const step = Math.min(dt, 0.05);
    this.t += step;
    if (this.introT < HealerOrbController.INTRO_END) {
      this.introT = Math.min(HealerOrbController.INTRO_END, this.introT + step);
      const x = Math.min(1, this.introT / 1.2);
      this.introA = x * x * (3 - 2 * x);
      this.paint();
    }
    if (this.waking) {
      this.wakeT = Math.min(1, this.wakeT + step / 1.6);
      const e = this.wakeT * this.wakeT * (3 - 2 * this.wakeT);
      this.baseScale = 0.45 + 0.55 * e;
      this.haloFade = 1 - e; // the halo ring belongs to the start screen
      this.paint();
      if (this.wakeT >= 1) {
        this.waking = false;
      }
    }
    // The orb breathes from the start (3 percent), so waking never jumps its scale.
    const breath = 1 + 0.03 * Math.sin((this.t * 2 * Math.PI) / this.breathSeconds);
    this.pulseT = Math.min(1, this.pulseT + step / 0.3);
    const pulse = 1 + 0.04 * Math.sin(this.pulseT * Math.PI);
    const s = this.baseScale * breath * pulse;
    this.orbRoot.getTransform().setLocalScale(new vec3(s, s, 1));
  }
}
