import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";
import Event, { PublicApi } from "InteractionKit.lspkg/Utils/Event";
import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider";
import {IMAGE_MATERIAL_ASSET} from "UIKit.lspkg/Scripts/Utility/Assets";

@component
export class FocusOrbOrbController extends BaseScriptComponent {
  @input
  @hint("Seconds per breath pulse (slow, eased: about the pace of a calm breath cycle)")
  pulsePeriodSec: number = 7;

  @input
  @hint("Peak extra scale fraction during pulse")
  pulseScaleAmount: number = 0.06;

  @input
  @hint("Push-back distance in cm (local -z)")
  pushBackCm: number = 3;

  @input
  @hint("Push-back out-and-back duration in seconds")
  pushBackDurationSec: number = 0.15;

  @input
  @hint("Default fade-in duration in seconds")
  fadeInSec: number = 2;

  @input
  @hint("Orb body opacity 0-1 (below 1 so the orb is a soft, see-through glow, not a solid block)")
  bodyOpacity: number = 0.6;

  @input
  @hint("Glow halo strength 0-1 (rim and outer glow around the orb; 0 turns it off)")
  haloStrength: number = 1;

  @input
  @hint("Halo diameter in cm (orb is 25 cm across)")
  haloSizeCm: number = 46;

  @input
  @hint("Start screen: orb size while it waits, as a fraction of full size")
  sleepScale: number = 0.72;

  @input
  @hint("Start screen: orb opacity while it waits, as a fraction of full opacity")
  sleepDim: number = 0.6;

  @input
  @hint("Orb material (optional; falls back to the RenderMeshVisual mainMaterial)")
  orbMaterial: Material;

  @input
  @hint("SIK Interactable (optional; falls back to getComponent on this object)")
  interactable: Interactable;

  private onTapEvent: Event<void> = new Event<void>();
  readonly onTap: PublicApi<void> = this.onTapEvent.publicApi();

  private mat: Material = null;
  private started = false;
  private restPos: vec3 = vec3.zero();
  private baseScale: vec3 = vec3.one();

  private color: vec4 = new vec4(1, 1, 1, 1);
  private fromColor: vec4 = new vec4(1, 1, 1, 1);
  private toColor: vec4 = new vec4(1, 1, 1, 1);
  private colorT = 1;
  private readonly colorDur = 0.4;

  private alpha = 0;
  private fading = false;
  private fadeT = 0;
  private fadeDur = 2;
  private faded = false;

  private pushT = -1;
  private glowLevel = 1; // 0 low, 1 medium (default look), 2 high
  private wakeValue = 1; // 0 = waiting on the start screen (small, dim), 1 = fully awake
  private wakeFrom = 1;
  private wakeT = 1;
  private wakeDur = 2;
  private pendingColor: vec4 | null = null;
  private halo: SceneObject | null = null;
  private haloBaseSize = 46; // halo quad size (cm) at full orb size
  private haloImg: Image | null = null;
  private pulseOn = false;
  private pulseT = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  private onStart(): void {
    const tr = this.getSceneObject().getTransform();
    this.restPos = tr.getLocalPosition();
    this.baseScale = tr.getLocalScale();

    let src: Material = this.orbMaterial;
    let rmv: RenderMeshVisual = null;
    if (!src) {
      rmv = this.getSceneObject().getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      if (rmv) src = rmv.mainMaterial;
    }
    if (src) {
      this.mat = src.clone();
      if (rmv) {
        rmv.mainMaterial = this.mat;
      } else {
        const r = this.getSceneObject().getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        if (r && r.mainMaterial === this.orbMaterial) r.mainMaterial = this.mat;
      }
      try {
        // Translucent and non-occluding so the halo glow shows through and the body reads as soft light.
        this.mat.mainPass.blendMode = BlendMode.Normal;
        this.mat.mainPass.depthWrite = false;
      } catch (e) {
        print("[FocusOrb] orb blend setup failed " + e);
      }
      const c = this.mat.mainPass.baseColor;
      this.color = new vec4(c.r, c.g, c.b, 1);
      this.fromColor = this.color;
      this.toColor = this.color;
      if (this.pendingColor) {
        // A colour set before this component started wins over the material's authored colour.
        this.color = this.pendingColor;
        this.fromColor = this.pendingColor;
        this.toColor = this.pendingColor;
        this.pendingColor = null;
      }
    } else {
      print("[FocusOrb] orb material not found");
    }
    this.buildHalo();
    this.started = true;
    this.applyColor();

    let it = this.interactable;
    if (!it) it = this.getSceneObject().getComponent(Interactable.getTypeName()) as Interactable;
    if (it) {
      it.onTriggerEnd.add(() => this.onTapEvent.invoke());
    } else {
      print("[FocusOrb] orb interactable not found");
    }
  }

  /** Soft rim + outer glow: a camera-facing quad with a radial gradient texture, just behind the orb. */
  private buildHalo(): void {
    if (this.haloStrength <= 0) return;
    try {
      const N = 128;
      const tex = ProceduralTextureProvider.createWithFormat(N, N, TextureFormat.RGBA8Unorm);
      const data = new Uint8Array(N * N * 4);
      const orbR = 12.5;
      const half = Math.max(orbR * 1.2, this.haloSizeCm / 2);
      const rho0 = orbR / half; // where the orb edge sits in the texture (0 centre .. 1 edge)
      const sstep = (a: number, b: number, x: number) => {
        const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const dx = (x + 0.5) / N * 2 - 1;
          const dy = (y + 0.5) / N * 2 - 1;
          const rho = Math.sqrt(dx * dx + dy * dy);
          let a: number;
          if (rho < rho0) {
            a = 0.06 + 0.5 * sstep(rho0 - 0.2, rho0, rho); // faint inside, brighter toward the rim
          } else {
            const d = rho - rho0;
            a = 0.5 * Math.exp(-d / 0.05) + 0.3 * Math.exp(-d / 0.2);
          }
          a *= 1 - sstep(0.78, 1.0, rho); // always fades to nothing before the quad edge
          const i = (y * N + x) * 4;
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
        }
      }
      (tex.control as ProceduralTextureProvider).setPixels(0, 0, N, N, data);
      const h = global.scene.createSceneObject("OrbHalo");
      const par = this.getSceneObject().getParent();
      if (par) h.setParent(par);
      this.haloBaseSize = half * 2;
      h.getTransform().setLocalScale(new vec3(this.haloBaseSize, this.haloBaseSize, 1));
      const img = h.createComponent("Component.Image") as Image;
      img.mainMaterial = IMAGE_MATERIAL_ASSET.clone();
      img.mainPass.baseTex = tex;
      img.stretchMode = StretchMode.Stretch;
      img.mainPass.baseColor = new vec4(1, 1, 1, 0);
      this.halo = h;
      this.haloImg = img;
    } catch (e) {
      print("[FocusOrb] halo setup failed " + e);
    }
  }

  private updateHalo(): void {
    if (!this.halo || !this.haloImg) return;
    const tr = this.getSceneObject().getTransform();
    const ht = this.halo.getTransform();
    const pos = tr.getWorldPosition();
    let toCam = new vec3(0, 0, 1);
    try {
      const cam = WorldCameraFinderProvider.getInstance().getWorldPosition();
      const d = cam.sub(pos);
      if (d.length > 0.01) toCam = d.normalize();
    } catch (e) {}
    ht.setWorldPosition(pos.sub(toCam.uniformScale(1.5))); // just behind the orb centre
    // The halo's rim is drawn at the orb's edge, so it must grow and shrink WITH the orb (sleeping size,
    // waking, breathing). At a fixed size it floated as a separate ring around the small waiting orb.
    const mul = this.baseScale.x !== 0 ? tr.getLocalScale().x / this.baseScale.x : 1;
    const hs = this.haloBaseSize * mul;
    ht.setLocalScale(new vec3(hs, hs, 1));
    ht.setWorldRotation(quat.rotationFromTo(vec3.forward(), toCam));
    const breath = this.pulseOn ? 0.85 + 0.15 * Math.pow(Math.sin((this.pulseT / Math.max(0.1, this.pulsePeriodSec)) * Math.PI), 2) : 1;
    const c = this.color;
    // Tint toward white so the glow stays soft and pastel in dark rooms.
    this.haloImg.mainPass.baseColor = new vec4(
      c.r * 0.7 + 0.3, c.g * 0.7 + 0.3, c.b * 0.7 + 0.3,
      Math.max(0, Math.min(1, this.haloStrength * this.glowFactor() * this.wakeAlpha())) * this.alpha * breath
    );
  }

  private applyColor(): void {
    if (!this.mat) return;
    const c = this.color;
    const out = new vec4(c.r, c.g, c.b, this.alpha * this.bodyAlpha());
    try {
      this.mat.mainPass.baseColor = out;
    } catch (e) {
      print("[FocusOrb] orb baseColor error " + e);
    }
    try {
      const p: any = this.mat.mainPass;
      if (p.emissiveColor !== undefined) p.emissiveColor = new vec3(c.r, c.g, c.b);
      if (p.emissiveIntensity !== undefined) p.emissiveIntensity = p.emissiveIntensity;
    } catch (e) {}
  }

  private onUpdate(): void {
    if (!this.started) return;
    const dt = getDeltaTime();
    let dirty = false;

    if (this.colorT < 1) {
      this.colorT = Math.min(1, this.colorT + dt / this.colorDur);
      const k = this.colorT;
      this.color = new vec4(
        this.fromColor.r + (this.toColor.r - this.fromColor.r) * k,
        this.fromColor.g + (this.toColor.g - this.fromColor.g) * k,
        this.fromColor.b + (this.toColor.b - this.fromColor.b) * k,
        this.fromColor.a + (this.toColor.a - this.fromColor.a) * k
      );
      dirty = true;
    }
    if (this.fading) {
      this.fadeT = Math.min(1, this.fadeT + dt / Math.max(0.01, this.fadeDur));
      this.alpha = this.fadeT;
      if (this.fadeT >= 1) {
        this.fading = false;
        this.faded = true;
      }
      dirty = true;
    }
    if (dirty) this.applyColor();

    const tr = this.getSceneObject().getTransform();

    if (this.pushT >= 0) {
      this.pushT += dt;
      const d = Math.max(0.01, this.pushBackDurationSec);
      const u = Math.min(1, this.pushT / d);
      const off = -this.pushBackCm * Math.sin(Math.PI * u);
      tr.setLocalPosition(new vec3(this.restPos.x, this.restPos.y, this.restPos.z + off));
      if (u >= 1) {
        this.pushT = -1;
        tr.setLocalPosition(this.restPos);
      }
    }

    if (this.wakeT < 1) {
      // A frame hitch (e.g. an audio file loading) must not skip the animation ahead: advance by at most 50 ms.
      this.wakeT = Math.min(1, this.wakeT + Math.min(dt, 0.05) / this.wakeDur);
      const e = this.wakeT * this.wakeT * (3 - 2 * this.wakeT);
      this.wakeValue = this.wakeFrom + (1 - this.wakeFrom) * e;
      this.applyColor();
    }
    let s = this.sleepScale + (1 - this.sleepScale) * this.wakeValue;
    if (this.pulseOn) {
      this.pulseT += dt;
      const ph = (this.pulseT / Math.max(0.1, this.pulsePeriodSec)) * Math.PI;
      s *= 1 + this.pulseScaleAmount * Math.pow(Math.sin(ph), 2);
    }
    tr.setLocalScale(this.baseScale.uniformScale(s));
    this.updateHalo();
  }

  private glowFactor(): number {
    return [0.6, 1.0, 1.35][this.glowLevel];
  }

  private wakeAlpha(): number {
    return this.sleepDim + (1 - this.sleepDim) * this.wakeValue;
  }

  private bodyAlpha(): number {
    return Math.max(0, Math.min(1, this.bodyOpacity * this.glowFactor() * this.wakeAlpha()));
  }

  /** Start screen look: small, dim, breathing. Takes effect immediately. */
  setSleeping(): void {
    this.wakeValue = 0;
    this.wakeFrom = 0;
    this.wakeT = 1;
    this.applyColor();
  }

  /** Orb grows and brightens to its full look over `sec` seconds (the user tapped Begin). */
  wake(sec: number): void {
    this.wakeFrom = this.wakeValue;
    this.wakeDur = Math.max(0.1, sec);
    this.wakeT = 0;
  }

  getWake(): number {
    return this.wakeValue;
  }

  /** Orb brightness for the room: 0 low, 1 medium (default), 2 high. */
  setGlowLevel(level: number): void {
    this.glowLevel = Math.max(0, Math.min(2, Math.round(level)));
    this.applyColor();
  }

  getGlowLevel(): number {
    return this.glowLevel;
  }

  /** Current body opacity as drawn (after fade-in and glow level). */
  getBodyAlpha(): number {
    return this.alpha * this.bodyAlpha();
  }

  setColor(color: vec4): void {
    this.fromColor = this.color;
    this.toColor = color;
    this.colorT = this.started ? 0 : 1;
    if (!this.started) {
      this.color = color;
      this.pendingColor = color;
    }
  }

  getColor(): vec4 {
    return this.toColor;
  }

  pushBack(): void {
    this.pushT = 0;
  }

  setPulseEnabled(on: boolean): void {
    if (on && !this.pulseOn) this.pulseT = 0;
    this.pulseOn = on;
  }

  fadeIn(sec?: number): void {
    this.fadeDur = sec !== undefined && sec > 0 ? sec : this.fadeInSec;
    this.fadeT = 0;
    this.fading = true;
    this.faded = false;
  }

  isFadedIn(): boolean {
    return this.faded;
  }

  simulateTap(): void {
    this.onTapEvent.invoke();
  }
}
