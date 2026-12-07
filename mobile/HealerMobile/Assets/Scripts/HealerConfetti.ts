// Soft end-of-session confetti: ~40 small pastel dots drift down from above the
// screen for `duration` seconds, fading out over the last 1.5 s, then all dot
// objects are destroyed. Dots have no InteractionComponent, so they never take touches.
@component
export class HealerConfetti extends BaseScriptComponent {
  @input dotPrefab: ObjectPrefab; // ScreenTransform + Image (dot.png) with its own material
  @input parent: SceneObject; // UI parent (full-frame ScreenTransform region)
  @input count: number = 40;
  @input duration: number = 6;

  private pieces: Array<{
    obj: SceneObject;
    mat: Material;
    st: ScreenTransform;
    rgb: [number, number, number];
    x: number;
    y: number;
    vx: number;
    vy: number;
    sway: number;
  }> = [];
  private t = 0;
  private running = false;
  private readonly fadeSeconds = 1.5;
  private readonly peakAlpha = 0.85;

  onAwake() {
    this.createEvent("UpdateEvent").bind(() => this.update(getDeltaTime()));
  }

  burst(colors: Array<[number, number, number]>) {
    this.clear(); // restart cleanly if already running
    if (!this.dotPrefab || !this.parent || !colors || colors.length === 0) {
      return;
    }
    this.running = true;
    this.t = 0;
    for (let i = 0; i < this.count; i++) {
      const obj = this.dotPrefab.instantiate(this.parent);
      const img = obj.getComponent("Component.Image") as Image;
      const st = obj.getComponent("Component.ScreenTransform") as ScreenTransform;
      // Prefab instances share the material asset; clone so each dot has its own colour/alpha.
      img.mainMaterial = img.mainMaterial.clone();
      const c = colors[i % colors.length];
      // Anchors are a point (moved each frame); offsets (world units) give the dot its size.
      const half = 0.25 + Math.random() * 0.2;
      const off = st.offsets;
      off.left = -half;
      off.right = half;
      off.top = half;
      off.bottom = -half;
      st.offsets = off;
      const p = {
        obj,
        mat: img.mainMaterial,
        st,
        rgb: c,
        x: (Math.random() - 0.5) * 1.8,
        y: 1.1 + Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.06,
        vy: -(0.3 + Math.random() * 0.25),
        sway: Math.random() * 6.28,
      };
      this.place(p);
      p.mat.mainPass.baseColor = new vec4(c[0], c[1], c[2], this.peakAlpha);
      this.pieces.push(p);
    }
  }

  isRunning(): boolean {
    return this.running;
  }

  private place(p: { st: ScreenTransform; x: number; y: number }) {
    const a = p.st.anchors;
    a.left = p.x;
    a.right = p.x;
    a.top = p.y;
    a.bottom = p.y;
    p.st.anchors = a;
  }

  private update(dt: number) {
    if (!this.running) return;
    this.t += dt;
    const fade = Math.max(0, 1 - Math.max(0, this.t - (this.duration - this.fadeSeconds)) / this.fadeSeconds);
    for (const p of this.pieces) {
      p.y += p.vy * dt;
      p.x += (p.vx + 0.05 * Math.sin(this.t * 1.6 + p.sway)) * dt;
      this.place(p);
      p.mat.mainPass.baseColor = new vec4(p.rgb[0], p.rgb[1], p.rgb[2], this.peakAlpha * fade);
    }
    if (this.t >= this.duration) {
      this.clear();
    }
  }

  private clear() {
    for (const p of this.pieces) {
      if (!isNull(p.obj)) p.obj.destroy();
    }
    this.pieces = [];
    this.running = false;
  }
}
