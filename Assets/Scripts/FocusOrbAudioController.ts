/**
 * FocusOrbAudioController
 * Owns: all audio playback (chakra tones, music bed, clap + pinch SFX).
 * Inputs: audio track assets + volumes; all optional-safe (missing => logged once, skipped).
 * Must not: call into sibling components in onAwake; throw on missing assets.
 */
@component
export class FocusOrbAudioController extends BaseScriptComponent {
  // @input AudioTrackAsset[] chakraTones
  @input
  @hint("7 tones, index 0=Root .. 6=Crown")
  chakraTones: AudioTrackAsset[];

  @input
  @hint("Background music loop (BackgroundMusic_Healing.mp3)")
  backgroundMusic: AudioTrackAsset;

  @input
  @hint("End-of-session applause (Applause.mp3)")
  clap: AudioTrackAsset;

  @input
  @hint("Click sound (BubblePop.wav)")
  pinchChime: AudioTrackAsset;

  @input
  @hint("Chakra tone volume")
  chakraToneVolume: number = 0.5;

  @input
  @hint("Background music volume")
  musicVolume: number = 0.2;

  @input
  @hint("SFX volume (clap, click pop)")
  sfxVolume: number = 0.6;

  @input
  @hint("Length of the chant preview heard while picking a chakra, before the timer starts (s)")
  previewSec: number = 8;

  @input
  @hint("Preview volume as a fraction of the chant volume")
  previewGain: number = 0.7;

  @input
  @hint("Optional: the Orb. Parent for the positional chakra tone. Defaults to own object")
  spatialToneObject: SceneObject;

  private toneAudio: AudioComponent | null = null;
  private musicAudio: AudioComponent | null = null;
  private clapAudio: AudioComponent | null = null;
  private chimeAudio: AudioComponent | null = null;
  private clapCount: number = 0;
  private chimeCount: number = 0;
  private currentTone: number = -1;
  private musicStarted: boolean = false;
  private musicFadeT: number = 1;
  private musicFadeDur: number = 3;
  private previewLeft: number = -1;
  private previewCount: number = 0;
  private fullCount: number = 0;
  private warned: { [k: string]: boolean } = {};

  onAwake() {
    this.toneAudio = this.makeAudio("ChakraToneAudio", true, true);
    this.musicAudio = this.makeAudio("MusicAudio", false, false);
    this.clapAudio = this.makeAudio("ClapAudio", false, false);
    this.chimeAudio = this.makeAudio("ChimeAudio", false, true);

    this.safe("musicVolume", () => { if (this.musicAudio) this.musicAudio.volume = this.musicVolume; });
    this.safe("clapVolume", () => { if (this.clapAudio) this.clapAudio.volume = this.sfxVolume; });
    this.safe("chimeVolume", () => { if (this.chimeAudio) this.chimeAudio.volume = this.sfxVolume; });
    this.safe("toneVolume", () => { if (this.toneAudio) this.toneAudio.volume = this.chakraToneVolume; });

    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.updatePreview());
  }

  /** Fades out and stops the chant preview when its time is up. */
  private updatePreview() {
    if (this.musicFadeT < 1) {
      this.musicFadeT = Math.min(1, this.musicFadeT + getDeltaTime() / this.musicFadeDur);
      const ac = this.musicAudio;
      if (ac) this.safe("musicFade", () => { ac.volume = this.musicVolume * this.musicFadeT; });
    }
    if (this.previewLeft < 0) return;
    this.previewLeft -= getDeltaTime();
    if (this.previewLeft <= 0) {
      this.stopChakraTone();
      return;
    }
    const fade = Math.min(1, this.previewLeft / 1.5);
    const ta = this.toneAudio;
    if (ta) this.safe("previewFade", () => { ta.volume = this.chakraToneVolume * this.previewGain * fade; });
  }

  private onStart() {
    // Music no longer starts with the Lens: Main calls startMusic() when the user taps Begin.
    // But load it now, while nothing is moving: opening a multi-MB file at the moment of the tap
    // froze the Lens for about 0.8 s and made the orb's wake-up stutter and jump.
    const ac = this.musicAudio;
    if (ac && this.backgroundMusic) {
      this.safe("backgroundMusic.prepare", () => {
        ac.audioTrack = this.backgroundMusic;
        ac.volume = 0;
      });
    }
  }

  /** Loads a chakra's chant ahead of time (no sound) so playing it later does not hitch. */
  prepareChakra(index: number): void {
    const ta = this.toneAudio;
    const tones = this.chakraTones;
    const track = tones && index >= 0 && index < tones.length ? tones[index] : null;
    if (!ta || !track || this.currentTone >= 0) return;
    this.safe("chakraTone.prepare", () => {
      ta.audioTrack = track;
      ta.volume = 0;
    });
  }

  /** Starts the background music loop with a gentle fade-in (no abrupt launch). */
  startMusic(fadeSec: number = 3): void {
    if (this.musicStarted) return;
    this.musicStarted = true;
    const ac = this.musicAudio;
    if (!ac) return;
    if (!this.backgroundMusic) {
      this.warnOnce("backgroundMusic");
      return;
    }
    this.musicFadeDur = Math.max(0.1, fadeSec);
    this.musicFadeT = 0;
    this.safe("backgroundMusic.start", () => {
      if (ac.audioTrack !== this.backgroundMusic) ac.audioTrack = this.backgroundMusic; // already loaded in onStart
      ac.volume = 0;
      ac.play(-1);
    });
  }

  isMusicPlaying(): boolean {
    return this.musicStarted && !!this.musicAudio && this.musicAudio.isPlaying();
  }

  getMusicVolume(): number {
    return this.musicAudio ? this.musicAudio.volume : 0;
  }

  /** Runs an AudioComponent call; audio problems must never break an interaction. */
  private safe(name: string, fn: () => void): boolean {
    try {
      fn();
      return true;
    } catch (e) {
      print("[FocusOrb] audio warning (" + name + "): " + e);
      return false;
    }
  }

  private warnOnce(name: string) {
    if (this.warned[name]) return;
    this.warned[name] = true;
    print("[FocusOrb] audio missing: " + name);
  }

  private makeAudio(name: string, spatial: boolean, lowLatency: boolean): AudioComponent | null {
    try {
      const obj = global.scene.createSceneObject(name);
      const parentObj = spatial && this.spatialToneObject ? this.spatialToneObject : this.getSceneObject();
      obj.setParent(parentObj);
      const ac = obj.createComponent("Component.AudioComponent") as AudioComponent;
      ac.playbackMode = lowLatency
        ? Audio.PlaybackMode.LowLatency
        : Audio.PlaybackMode.LowPower;
      return ac;
    } catch (e) {
      print("[FocusOrb] audio component create failed: " + name);
      return null;
    }
  }

  private startLoop(ac: AudioComponent | null, track: AudioTrackAsset, name: string) {
    if (!ac) return;
    if (!track) {
      this.warnOnce(name);
      return;
    }
    this.safe(name + ".loop", () => {
      ac.audioTrack = track;
      ac.play(-1);
    });
  }

  private playOnce(ac: AudioComponent | null, track: AudioTrackAsset, name: string): boolean {
    if (!ac) return false;
    if (!track) {
      this.warnOnce(name);
      return false;
    }
    return this.safe(name + ".playOnce", () => {
      // Track first: stop() on a component without a track throws "Audio player is not enabled".
      ac.audioTrack = track;
      ac.volume = this.sfxVolume;
      if (ac.isPlaying()) ac.stop(false);
      ac.play(1);
    });
  }

  playChime(): void {
    if (this.playOnce(this.chimeAudio, this.pinchChime, "pinchChime")) {
      this.chimeCount++;
    }
  }

  /** Short preview of the chakra's chant (while picking, timer not started). */
  playChakraPreview(index: number): void {
    if (this.startTone(index, this.chakraToneVolume * this.previewGain)) {
      this.previewLeft = Math.max(1, this.previewSec);
      this.previewCount++;
    }
  }

  /** The full chant: loops until stopChakraTone(). Called only when the session starts. */
  playChakraTone(index: number): void {
    if (this.startTone(index, this.chakraToneVolume)) this.fullCount++;
  }

  private startTone(index: number, volume: number): boolean {
    this.stopChakraTone();
    if (!this.toneAudio) return false;
    const tones = this.chakraTones;
    const track = tones && index >= 0 && index < tones.length ? tones[index] : null;
    if (!track) {
      this.warnOnce("chakraTones[" + index + "]");
      return false;
    }
    const ta = this.toneAudio;
    if (this.safe("chakraTone.play", () => {
      if (ta.audioTrack !== track) ta.audioTrack = track; // reassigning the same track would reload it
      ta.volume = volume;
      ta.play(-1);
    })) {
      this.currentTone = index;
      return true;
    }
    return false;
  }

  stopChakraTone(): void {
    const ta = this.toneAudio;
    if (ta && this.currentTone >= 0) {
      this.safe("chakraTone.stop", () => { if (ta.isPlaying()) ta.stop(false); });
    }
    this.currentTone = -1;
    this.previewLeft = -1;
  }

  isChantPlaying(): boolean {
    return this.currentTone >= 0;
  }

  isPreviewActive(): boolean {
    return this.previewLeft >= 0 && this.currentTone >= 0;
  }

  getPreviewCount(): number {
    return this.previewCount;
  }

  getFullChantCount(): number {
    return this.fullCount;
  }

  playClap(): void {
    this.clapCount++;
    this.playOnce(this.clapAudio, this.clap, "clap");
  }

  getClapPlayCount(): number {
    return this.clapCount;
  }

  getChimeCount(): number {
    return this.chimeCount;
  }

  setChakraToneVolume(v: number): void {
    this.chakraToneVolume = v;
    this.safe("toneVolume", () => { if (this.toneAudio) this.toneAudio.volume = v; });
  }
}
