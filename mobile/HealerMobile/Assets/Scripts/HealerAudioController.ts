// A pending volume ramp: waits until startAt, ramps the volume to 0 over dur, then stops the player.
// Done by hand each frame so the end time does not depend on how stop(true) fades.
interface FadeJob {
  player: AudioComponent;
  base: number;
  startAt: number;
  dur: number;
}

@component
export class HealerAudioController extends BaseScriptComponent {
  @input chantTracks: AudioTrackAsset[]; // seven, Root to Crown
  @input musicTrack: AudioTrackAsset;
  @input applauseTrack: AudioTrackAsset;
  @input popTrack: AudioTrackAsset;
  @input chantPlayer: AudioComponent;
  @input musicPlayer: AudioComponent;
  @input applausePlayer: AudioComponent;
  @input popPlayer: AudioComponent;
  @input previewSeconds: number = 4;
  @input musicVolume: number = 0.35;
  @input applauseFadeStart: number = 5.0;
  @input applauseFadeSeconds: number = 1.5;

  private missingLogged: { [k: string]: boolean } = {};
  private fades: FadeJob[] = [];

  onAwake() {
    this.createEvent("UpdateEvent").bind(() => this.tickFades());
  }

  prepare() {
    if (this.musicTrack && this.musicPlayer) this.musicPlayer.audioTrack = this.musicTrack;
    if (this.popTrack && this.popPlayer) this.popPlayer.audioTrack = this.popTrack;
    if (this.applauseTrack && this.applausePlayer) this.applausePlayer.audioTrack = this.applauseTrack;
  }

  startMusic() {
    if (!this.have(this.musicTrack, "music") || !this.musicPlayer) return;
    this.cancelFade(this.musicPlayer);
    this.musicPlayer.audioTrack = this.musicTrack;
    this.musicPlayer.volume = this.musicVolume;
    this.musicPlayer.fadeInTime = 3;
    this.musicPlayer.play(-1);
  }

  previewChant(index: number) {
    if (!this.setChant(index)) return;
    this.chantPlayer.volume = 1;
    this.chantPlayer.fadeInTime = 0.3;
    this.chantPlayer.play(1);
    // the fade is part of the preview length: it is silent at previewSeconds
    const fade = Math.min(0.8, this.previewSeconds);
    this.scheduleFade(this.chantPlayer, 1, this.previewSeconds - fade, fade);
  }

  playChant(index: number) {
    if (!this.setChant(index)) return;
    this.chantPlayer.volume = 1;
    this.chantPlayer.fadeInTime = 1.5;
    this.chantPlayer.play(-1);
  }

  stopChant() {
    if (!this.chantPlayer || !this.chantPlayer.isPlaying()) {
      this.cancelFade(this.chantPlayer);
      return;
    }
    this.scheduleFade(this.chantPlayer, 1, 0, 1.5);
  }

  pop() {
    if (!this.have(this.popTrack, "pop") || !this.popPlayer) return;
    this.popPlayer.audioTrack = this.popTrack;
    this.popPlayer.volume = 1;
    this.popPlayer.play(1);
  }

  applause() {
    if (!this.have(this.applauseTrack, "applause") || !this.applausePlayer) return;
    this.cancelFade(this.applausePlayer);
    this.halt(this.applausePlayer);
    this.applausePlayer.audioTrack = this.applauseTrack;
    this.applausePlayer.volume = 1;
    this.applausePlayer.fadeInTime = 0;
    this.applausePlayer.play(1);
    // fade starts at applauseFadeStart and finishes about 6.5 seconds in
    this.scheduleFade(this.applausePlayer, 1, this.applauseFadeStart, this.applauseFadeSeconds);
  }

  stopAll() {
    this.fades = [];
    for (const p of [this.chantPlayer, this.musicPlayer, this.applausePlayer, this.popPlayer]) {
      this.halt(p);
    }
    if (this.chantPlayer) this.chantPlayer.volume = 1;
    if (this.musicPlayer) this.musicPlayer.volume = this.musicVolume;
    if (this.applausePlayer) this.applausePlayer.volume = 1;
  }

  private scheduleFade(player: AudioComponent, base: number, delay: number, dur: number) {
    this.cancelFade(player);
    this.fades.push({ player: player, base: base, startAt: getTime() + Math.max(0, delay), dur: Math.max(0.01, dur) });
  }

  // stop() throws on a player that has no track yet, so only stop one that is playing
  private halt(p: AudioComponent) {
    if (!p || !p.audioTrack) return;
    try {
      if (p.isPlaying()) p.stop(false);
    } catch (e) {
      print("[HealerAudio] stop failed: " + e);
    }
  }

  private cancelFade(player: AudioComponent) {
    this.fades = this.fades.filter((f) => f.player !== player);
  }

  private tickFades() {
    if (this.fades.length === 0) return;
    const now = getTime();
    const keep: FadeJob[] = [];
    for (const f of this.fades) {
      if (now < f.startAt) {
        keep.push(f);
        continue;
      }
      const k = (now - f.startAt) / f.dur;
      if (k >= 1) {
        this.halt(f.player);
        f.player.volume = f.base;
      } else {
        f.player.volume = f.base * (1 - k);
        keep.push(f);
      }
    }
    this.fades = keep;
  }

  private setChant(index: number): boolean {
    const t = this.chantTracks ? this.chantTracks[index] : null;
    if (!this.have(t, "chant " + index) || !this.chantPlayer) return false;
    this.cancelFade(this.chantPlayer);
    this.halt(this.chantPlayer);
    this.chantPlayer.audioTrack = t;
    return true;
  }

  private have(t: AudioTrackAsset, name: string): boolean {
    if (t) return true;
    if (!this.missingLogged[name]) {
      this.missingLogged[name] = true;
      print("[HealerAudio] missing audio: " + name);
    }
    return false;
  }
}
