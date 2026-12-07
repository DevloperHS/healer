// Pastel confetti burst pooled as quad children around the orb centre.

interface Particle {
  obj: SceneObject;
  mat: Material;
  base: vec4;
  dir: vec3;
  radius: number;
  spin: number;
  rot0: number;
  fall: number;
}

@component
export class FocusOrbConfetti extends BaseScriptComponent {
  @input
  @hint("Unlit/transparent material; cloned per particle")
  particleMaterial: Material;

  @input
  @hint("Number of confetti pieces")
  particleCount: number = 48;

  @input
  @hint("Burst lifetime in seconds")
  burstDurationSec: number = 4;

  @input
  @hint("Outward travel in cm beyond the orb surface (start radius 13)")
  burstRadiusCm: number = 14;

  @input
  @widget(new ColorWidget())
  @hint("Primary confetti tint (soft pink)")
  colorA: vec4 = new vec4(1, 0.8, 0.9, 1);

  @input
  @widget(new ColorWidget())
  @hint("Secondary confetti tint (white-ish)")
  colorB: vec4 = new vec4(1, 1, 1, 1);

  private particles: Particle[] = [];
  private playing: boolean = false;
  private elapsed: number = 0;
  private burstCount: number = 0;
  private ready: boolean = false;
  private readonly startRadiusCm: number = 13;

  onAwake() {
    if (!this.particleMaterial) {
      print("[FocusOrb] confetti: particleMaterial missing");
      return;
    }
    const palette: vec4[] = [
      this.colorA,
      this.colorB,
      new vec4(0.75, 1, 0.88, 1),
      new vec4(0.7, 0.88, 1, 1),
      new vec4(0.84, 0.78, 1, 1),
      new vec4(1, 0.96, 0.7, 1),
      new vec4(1, 1, 1, 1),
    ];
    const mesh = this.buildQuad(1, 1.5);
    const SZ = [1.0, 1.4, 1.8, 2.2];
    const n = Math.max(1, Math.floor(this.particleCount));
    for (let i = 0; i < n; i++) {
      const obj = global.scene.createSceneObject("Confetti_" + i);
      obj.setParent(this.getSceneObject());
      const rmv = obj.createComponent("Component.RenderMeshVisual");
      rmv.mesh = mesh;
      const mat = this.particleMaterial.clone();
      rmv.mainMaterial = mat;
      const base = palette[i % palette.length];
      mat.mainPass.baseColor = base;
      const sz = SZ[i % SZ.length] * (0.9 + Math.random() * 0.3);
      obj.getTransform().setLocalScale(new vec3(sz, sz, sz));
      obj.enabled = false;
      this.particles.push({
        obj: obj,
        mat: mat,
        base: base,
        dir: new vec3(0, 0, 1),
        radius: 1,
        spin: 0,
        rot0: 0,
        fall: 0,
      });
    }
    this.ready = true;
    this.createEvent("UpdateEvent").bind(() => this.tick());
  }

  private buildQuad(w: number, h: number): RenderMesh {
    const b = new MeshBuilder([
      { name: "position", components: 3 },
      { name: "texture0", components: 2 },
    ]);
    b.topology = MeshTopology.Triangles;
    b.indexType = MeshIndexType.UInt16;
    const x = w / 2;
    const y = h / 2;
    b.appendVerticesInterleaved([
      -x, -y, 0, 0, 0,
      x, -y, 0, 1, 0,
      x, y, 0, 1, 1,
      -x, y, 0, 0, 1,
    ]);
    b.appendIndices([0, 1, 2, 0, 2, 3]);
    b.updateMesh();
    return b.getMesh();
  }

  private tint(c: vec4, i: number): vec4 {
    const w = [0.0, 0.25, 0.45, 0.6][i % 4];
    const k = 1.15;
    return new vec4(
      Math.min(1, (c.r * (1 - w) + w) * k),
      Math.min(1, (c.g * (1 - w) + w) * k),
      Math.min(1, (c.b * (1 - w) + w) * k),
      0.62
    );
  }

  burst(color?: vec4): void {
    this.burstCount++;
    if (!this.ready) {
      return;
    }
    this.elapsed = 0;
    this.playing = true;
    const chakra = color ? color : this.colorA;
    let idx = 0;
    for (const p of this.particles) {
      p.base = this.tint(chakra, idx++);
      // random 3D direction, biased toward camera (+Z) / outward
      let d = new vec3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 0.8,
        Math.random() * 1.2 - 0.2
      );
      if (d.length < 0.001) {
        d = new vec3(0, 1, 0.5);
      }
      p.dir = d.normalize();
      p.radius = this.burstRadiusCm * (0.5 + Math.random() * 0.5);
      p.spin = (Math.random() * 2 - 1) * 4;
      p.rot0 = Math.random() * Math.PI * 2;
      p.fall = 3 + Math.random() * 3;
      p.obj.getTransform().setLocalPosition(p.dir.uniformScale(this.startRadiusCm));
      p.mat.mainPass.baseColor = p.base;
      p.obj.enabled = true;
    }
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getBurstCount(): number {
    return this.burstCount;
  }

  private tick() {
    if (!this.playing) {
      return;
    }
    this.elapsed += getDeltaTime();
    const dur = Math.max(0.05, this.burstDurationSec);
    const u = Math.min(1, this.elapsed / dur);
    const out = 1 - Math.pow(1 - u, 3); // slow ease-out: drifts, does not burst
    for (const p of this.particles) {
      const r = this.startRadiusCm + p.radius * out;
      const pos = new vec3(
        p.dir.x * r,
        p.dir.y * r - p.fall * u * u,
        p.dir.z * r
      );
      const t = p.obj.getTransform();
      t.setLocalPosition(pos);
      t.setLocalRotation(quat.angleAxis(p.rot0 + p.spin * this.elapsed, vec3.forward()));
      const fade = u < 0.25 ? u / 0.25 : (1 - u) / 0.75; // gentle fade in and out
      const a = p.base.a * fade;
      p.mat.mainPass.baseColor = new vec4(p.base.r, p.base.g, p.base.b, a);
    }
    if (u >= 1) {
      this.playing = false;
      for (const p of this.particles) {
        p.obj.enabled = false;
      }
    }
  }
}
