// FocusOrbUI.ts
// Passive frosted-glass view for HEALER (UIKit 4.0 RoundedRectangle visuals +
// SIK Interactables). All UI is world-anchored around the orb; neutral white only.
// Attach to the scene-authored host "FocusOrbUIRoot" (scene root, position 0,0,0).
// Named children (LeftArrowButton, RightArrowButton, ChakraLabel, TimerPanel{TimerOption10/25/30,
// TimerConfirmButton}, ProgressBar, InstructionText, LeaderLine) are adopted if authored in the
// scene, otherwise created at the spatial_layout poses.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {TargetingMode} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {IMAGE_MATERIAL_ASSET} from "UIKit.lspkg/Scripts/Utility/Assets"

const TAG = "[FocusOrbUI]"

// World layout (cm) from the plan's spatial_layout. Orb at (0,-10,-100), radius 12.5.
const ORB_Y = -10
const UI_Z = -100
const ORB_RADIUS = 12.5
const ARROW_SIZE = 8
const PANEL_Y = 12.5
const PANEL_W = 50
const PANEL_H = 10
const PILL_W = 9
const PILL_H = 7.5
const TICK_SIZE = 5
const PROGRESS_Y = 9.5
const PROGRESS_W = 30
const PROGRESS_H = 4
const INSTRUCTION_Y = 10
const INSTRUCTION_Z = -98
const LABEL_Y = -28.5
// Settings: a gear at the top right opens a small menu bar along the top (Glow: Low / Med / High).
// Start screen (no text): soft ripples around the waiting orb + two dot glyphs showing one tap, then two taps.
const START_RING_D = 24 // ring outline diameter at scale 1 (the sleeping orb is ~18 cm across)
const START_GLYPH_Y = -30
const START_TITLE_Y = 11 // wordmark above the waiting orb (clear of the ripples)
const APP_NAME = "H E A L E R" // spaced out for a calm, wide wordmark
const START_LOOP_SEC = 4.4
const GEAR_X = 21
const GEAR_Y = 18 // fully inside the top of the view; hidden while the timer panel (which reaches the same height) is open
const GEAR_SIZE = 5
const MENU_Y = 18
const MENU_W = 36
const MENU_H = 4.8
const MENU_PILL_W = 7.5
const MENU_PILL_H = 3.4
const MENU_IDLE_SEC = 5 // the menu closes itself after this long without a tap
const GLOW_OPTIONS = ["Low", "Med", "High"]
const PROGRESS_DIM = 0.28 // brightness of the progress bar while the session runs
const LEADER_BOTTOM = 2.5 // orb top
const LEADER_TOP = 7.5 // bottom of the upper surfaces
const LAYER_Z = 0.3 // one absolute +Z per stacked coplanar layer

const MINUTE_OPTIONS = [5, 10, 25, 30]

const FROST = new vec4(0.74, 0.79, 0.84, 0.42) // contrast floor: stays visible in bright rooms
const FROST_SELECTED = new vec4(0.97, 0.98, 1.0, 0.72)
const FROST_PRESSED = new vec4(1, 1, 1, 0.5)
const WHITE = new vec4(1, 1, 1, 1)

// PremultipliedAlphaAuto blend: colour must carry rgb*a or alpha reads as additive white.
function pm(c: vec4): vec4 {
  return new vec4(c.r * c.a, c.g * c.a, c.b * c.a, c.a)
}

type AlphaFn = (alpha: number) => void

class Group {
  public roots: SceneObject[] = []
  public items: AlphaFn[] = []
  public alpha: number = 0
  public target: number = 0
  public scale: number = 1 // extra dimming multiplier (1 = full)
  public scaleTarget: number = 1
  public visible: boolean = false

  public constructor(public name: string) {}

  public apply(): void {
    for (const f of this.items) {
      f(this.alpha * this.scale)
    }
  }

  public setEnabled(on: boolean): void {
    for (const r of this.roots) {
      r.enabled = on
    }
  }
}

interface Plate {
  obj: SceneObject
  rr: RoundedRectangle
  fill: vec4 // base fill colour (before fading)
  border: vec4 | null // base outline colour, or null when the plate has no outline
}

interface ButtonRec {
  obj: SceneObject
  plate: Plate
  selected: boolean
  pressed: boolean
  hovered: boolean
}

@component
export class FocusOrbUI extends BaseScriptComponent {
  @input
  @hint("Seconds for panels to fade in")
  fadeInSec: number = 1.75

  @input
  @hint("Frosted fill opacity 0.25-0.35")
  panelOpacity: number = 0.3

  @input
  @hint("Bright outline width in cm")
  outlineWidthCm: number = 0.4

  @input
  @hint("Gap between orb edge and arrow tile edge in cm")
  arrowGapCm: number = 4.5

  @input
  instructionText: string = "Tap once to set timer"

  @input
  @hint("Label / pill text font size")
  textSize: number = 64

  private readonly onPrevChakraEvent = new Event<void>()
  public readonly onPrevChakra: PublicApi<void> = this.onPrevChakraEvent.publicApi()
  private readonly onNextChakraEvent = new Event<void>()
  public readonly onNextChakra: PublicApi<void> = this.onNextChakraEvent.publicApi()
  private readonly onMinutesSelectedEvent = new Event<number>()
  public readonly onMinutesSelected: PublicApi<number> = this.onMinutesSelectedEvent.publicApi()
  private readonly onConfirmTimerEvent = new Event<void>()
  public readonly onConfirmTimer: PublicApi<void> = this.onConfirmTimerEvent.publicApi()

  private readonly onGlowSelectedEvent = new Event<number>()
  public readonly onGlowSelected: PublicApi<number> = this.onGlowSelectedEvent.publicApi()
  private readonly onButtonPressedEvent = new Event<vec3>()
  /** Fires on every button click with the button's world position (used for the click sound). */
  public readonly onButtonPressed: PublicApi<vec3> = this.onButtonPressedEvent.publicApi()

  private built: boolean = false
  private pendingLabel: string = ""
  private labelText: Text | null = null // main line, e.g. "Root Chakra"
  private labelSubText: Text | null = null // second line, e.g. "(Muladhara)"
  private arrows = new Group("arrows")
  private timer = new Group("timer")
  private progress = new Group("progress")
  private instruction = new Group("instruction")
  private label = new Group("label")
  private start = new Group("start")
  private startAlpha: number = 0
  private startFading: boolean = false
  private startRings: Plate[] = []
  private startDots: {plate: Plate; t0: number}[] = []
  private labelAllowed: boolean = true
  private gear = new Group("gear")
  private menu = new Group("menu")
  private glowPills: {level: number; btn: ButtonRec}[] = []
  private glowLevel: number = 1
  private clock: number = 0
  private menuCloseAt: number = -1
  private leader = new Group("leader")
  private groups: Group[] = []
  private pills: {minutes: number; btn: ButtonRec}[] = []
  private selectedMinutes: number | null = null
  private progressValue: number = 1
  private progressFill: RoundedRectangle | null = null
  private progressFillObj: SceneObject | null = null
  private leaderHost: SceneObject | null = null

  onAwake(): void {
    this.build()
    this.createEvent("UpdateEvent").bind(() => this.update())
  }

  // ---------------------------------------------------------------- public API

  public setChakraLabel(text: string): void {
    this.pendingLabel = text
    // A label such as "Root Chakra" + newline + "(Muladhara)": the English name is the main line and
    // the Sanskrit name sits below it.
    const parts = text.split("\n")
    if (this.labelText) {
      this.labelText.text = parts[0]
    }
    if (this.labelSubText) {
      this.labelSubText.text = parts.length > 1 ? parts[1] : ""
    }
    if (!this.label.visible && this.labelAllowed) {
      this.fadeTo(this.label, true)
    }
  }

  public showArrows(): void {
    this.fadeTo(this.arrows, true)
  }

  public hideArrows(): void {
    this.fadeTo(this.arrows, false)
  }

  public isArrowsVisible(): boolean {
    return this.arrows.visible
  }

  public showTimerPanel(): void {
    this.fadeTo(this.timer, true)
    this.refreshLeader()
  }

  public hideTimerPanel(): void {
    this.fadeTo(this.timer, false)
    this.refreshLeader()
  }

  public isTimerPanelVisible(): boolean {
    return this.timer.visible
  }

  public setSelectedMinutes(minutes: number | null): void {
    this.selectedMinutes = minutes
    for (const p of this.pills) {
      p.btn.selected = minutes !== null && p.minutes === minutes
      this.paintButton(p.btn)
    }
  }

  private resetProgressDim(): void {
    this.progress.scale = 1
    this.progress.scaleTarget = 1
    this.leader.scale = 1
    this.leader.scaleTarget = 1
  }

  public showProgress(): void {
    this.resetProgressDim()
    this.fadeTo(this.progress, true)
    this.refreshLeader()
  }

  public hideProgress(): void {
    this.fadeTo(this.progress, false)
    this.resetProgressDim()
    this.refreshLeader()
  }

  /** Running sessions: dim the bar (and its leader line) to a faint line, or bring it back. */
  public dimProgress(dim: boolean): void {
    const k = dim ? PROGRESS_DIM : 1
    this.progress.scaleTarget = k
    this.leader.scaleTarget = k
  }

  public isProgressDimmed(): boolean {
    return this.progress.scaleTarget < 1
  }

  public getProgressBrightness(): number {
    return this.progress.scale
  }

  /** The chakra label stays hidden on the start screen (no text), then fades in when allowed. */
  public setLabelAllowed(on: boolean): void {
    this.labelAllowed = on
    this.fadeTo(this.label, on)
  }

  public showStart(): void {
    this.startFading = false
    this.fadeTo(this.start, true)
  }

  /** Fades the start overlay out smoothly (instead of popping away). */
  public hideStart(): void {
    if (this.start.visible) this.startFading = true
  }

  public isStartVisible(): boolean {
    return this.start.visible && !this.startFading
  }

  public showGear(): void {
    this.fadeTo(this.gear, true)
  }

  /** Hides the gear (and its menu): used while a session runs so the orb stands alone. */
  public hideGear(): void {
    this.closeMenu()
    this.fadeTo(this.gear, false)
  }

  public isGearVisible(): boolean {
    return this.gear.visible
  }

  public isSettingsMenuVisible(): boolean {
    return this.menu.visible
  }

  /** Highlights the selected glow option in the menu. */
  public setGlowLevel(level: number): void {
    this.glowLevel = level
    for (const p of this.glowPills) {
      p.btn.selected = p.level === level
      this.paintButton(p.btn)
    }
  }

  private openMenu(): void {
    this.menuCloseAt = this.clock + MENU_IDLE_SEC
    this.fadeTo(this.menu, true)
  }

  private closeMenu(): void {
    this.menuCloseAt = -1
    if (this.menu.visible) this.fadeTo(this.menu, false)
  }

  private toggleMenu(): void {
    if (this.menu.visible) this.closeMenu()
    else this.openMenu()
  }

  public setProgress(fraction: number): void {
    this.progressValue = Math.max(0, Math.min(1, isNaN(fraction) ? 0 : fraction))
    this.layoutProgressFill()
  }

  public getProgress(): number {
    return this.progressValue
  }

  public isProgressVisible(): boolean {
    return this.progress.visible
  }

  public showInstruction(): void {
    this.fadeTo(this.instruction, true)
    this.refreshLeader()
  }

  public hideInstruction(): void {
    this.fadeTo(this.instruction, false)
    this.refreshLeader()
  }

  public isInstructionVisible(): boolean {
    return this.instruction.visible
  }

  public getSelectedMinutes(): number | null {
    return this.selectedMinutes
  }

  // ---------------------------------------------------------------- fading

  private fadeDuration(): number {
    return this.fadeInSec > 0 ? this.fadeInSec : 1.75
  }

  private fadeTo(g: Group, on: boolean): void {
    if (on) {
      if (g.visible) {
        return
      }
      g.visible = true
      g.alpha = 0
      g.target = 1
      g.apply()
      g.setEnabled(true)
    } else {
      g.visible = false
      g.alpha = 0
      g.target = 0
      g.apply()
      g.setEnabled(false)
    }
  }

  private refreshLeader(): void {
    const on = this.timer.visible || this.progress.visible || this.instruction.visible
    if (on && !this.leader.visible) {
      this.fadeTo(this.leader, true)
    } else if (!on && this.leader.visible) {
      this.fadeTo(this.leader, false)
    }
  }

  private update(): void {
    const dt = getDeltaTime()
    this.clock += dt
    if (this.menuCloseAt >= 0 && this.clock >= this.menuCloseAt) this.closeMenu()
    const step = dt / this.fadeDuration()
    if (this.startFading) {
      this.start.alpha = Math.max(0, this.start.alpha - dt / 0.9)
      this.start.apply()
      if (this.start.alpha <= 0) {
        this.startFading = false
        this.fadeTo(this.start, false)
      }
    }
    if (this.start.visible) this.animateStart()
    const dimStep = dt / 1.5 // dimming is a slow 1.5 s ease, never a pop
    for (const g of this.groups) {
      let changed = false
      if (g.visible && g.alpha < g.target) {
        g.alpha = Math.min(g.target, g.alpha + step)
        changed = true
      }
      if (g.scale !== g.scaleTarget) {
        const d = g.scaleTarget - g.scale
        g.scale = Math.abs(d) <= dimStep ? g.scaleTarget : g.scale + Math.sign(d) * dimStep
        changed = true
      }
      if (changed && g.visible) g.apply()
    }
  }

  // ---------------------------------------------------------------- build

  private build(): void {
    if (this.built) {
      return
    }
    this.built = true
    const root = this.sceneObject
    const op = this.panelOpacity > 0 ? this.panelOpacity : 0.3
    const outline = this.outlineWidthCm > 0 ? this.outlineWidthCm : 0.4
    const gap = this.arrowGapCm > 0 ? this.arrowGapCm : 4.5
    const frost = new vec4(FROST.r, FROST.g, FROST.b, op)
    this.groups = [this.arrows, this.timer, this.progress, this.instruction, this.label, this.leader, this.start, this.gear, this.menu]

    // Arrows
    const arrowX = ORB_RADIUS + gap + ARROW_SIZE / 2
    this.buildArrow("LeftArrowButton", -arrowX, "../Icons/chevron_left_wght700.png", frost, outline, () =>
      this.onPrevChakraEvent.invoke()
    )
    this.buildArrow("RightArrowButton", arrowX, "../Icons/chevron_right_wght700.png", frost, outline, () =>
      this.onNextChakraEvent.invoke()
    )

    // Chakra label (text only, below orb)
    const labelHost = this.adopt(root, "ChakraLabel", new vec3(0, LABEL_Y, UI_Z))
    this.label.roots.push(labelHost)
    const labelParts = this.pendingLabel.split("\n")
    const lt = this.makeText(labelHost, "Text", new vec3(0, 1.4, 0), labelParts[0], this.textSize * 2.5)
    this.labelText = lt
    this.label.items.push((a) => this.setTextAlpha(lt, a))
    const lsub = this.makeText(labelHost, "SubText", new vec3(0, -2.3, 0), labelParts.length > 1 ? labelParts[1] : "", this.textSize * 1.8)
    this.labelSubText = lsub
    this.label.items.push((a) => this.setTextAlpha(lsub, a * 0.85)) // the Sanskrit line is a touch softer

    // Start screen overlay (wordless)
    this.buildStart(root, frost, outline)

    // Settings: gear button (top right) + menu bar
    this.buildSettings(root, frost, outline)

    // Timer panel
    this.buildTimerPanel(root, frost, outline)

    // Progress bar
    this.buildProgress(root, frost, outline)

    // Instruction text
    const insHost = this.adopt(root, "InstructionText", new vec3(0, INSTRUCTION_Y, INSTRUCTION_Z))
    this.instruction.roots.push(insHost)
    const it = this.makeText(insHost, "Text", new vec3(0, 0, 0), this.instructionText, this.textSize * 2.45)
    this.instruction.items.push((a) => this.setTextAlpha(it, a))

    // Leader line
    const leaderLen = LEADER_TOP - LEADER_BOTTOM
    this.leaderHost = this.adopt(root, "LeaderLine", new vec3(0, (LEADER_TOP + LEADER_BOTTOM) / 2, UI_Z))
    this.leader.roots.push(this.leaderHost)
    const lp = this.makePlate(this.leaderHost, "Line", new vec3(0, 0, 0), 0.3, leaderLen, 0.15, new vec4(1, 1, 1, 0.85), 0, WHITE)
    this.leader.items.push((a) => this.fadePlate(lp, a))

    // Everything starts hidden; callers show what they need.
    for (const g of this.groups) {
      g.alpha = 0
      g.target = 0
      g.visible = false
      g.apply()
      g.setEnabled(false)
    }
    print(TAG + " built")
  }

  private buildArrow(
    name: string,
    x: number,
    iconPath: string,
    frost: vec4,
    outline: number,
    onClick: () => void
  ): void {
    const host = this.adopt(this.sceneObject, name, new vec3(x, ORB_Y, UI_Z))
    this.arrows.roots.push(host)
    const plate = this.makePlate(host, "Plate", new vec3(0, 0, 0), ARROW_SIZE, ARROW_SIZE, ARROW_SIZE / 3, frost, outline, WHITE)
    this.arrows.items.push((a) => this.fadePlate(plate, a))
    this.addIcon(host, "Icon", iconPath, new vec3(0, 0, LAYER_Z), 5.5, this.arrows)
    const btn = this.makeButton(host, plate, ARROW_SIZE + 1, ARROW_SIZE + 1, onClick, frost)
    void btn
  }

  private buildStart(root: SceneObject, frost: vec4, outline: number): void {
    const host = this.adopt(root, "StartScreen", new vec3(0, 0, 0))
    this.start.roots.push(host)
    this.start.items.push((a) => (this.startAlpha = a))

    // App name: a quiet wordmark; fades out with the rest of the start screen when the user begins.
    const title = this.makeText(host, "Title", new vec3(0, START_TITLE_Y, UI_Z), APP_NAME, this.textSize * 3.4)
    this.start.items.push((a) => this.setTextAlpha(title, a * 0.92))

    // Two slow ripples that invite a tap on the waiting orb (outline only, no fill).
    for (let i = 0; i < 2; i++) {
      const ring = this.makePlate(host, "Ripple" + i, new vec3(0, ORB_Y, UI_Z), START_RING_D, START_RING_D, START_RING_D / 2, new vec4(1, 1, 1, 0), 0.1, WHITE)
      this.fadePlate(ring, 0)
      this.startRings.push(ring)
    }

    // Gesture glyphs: one dot = tap, two dots = double-tap. They take turns pulsing.
    const pill = (name: string, x: number, w: number): void => {
      const p = this.makePlate(host, name, new vec3(x, START_GLYPH_Y, UI_Z), w, 4.2, 2.1, frost, outline * 0.6, WHITE)
      this.fadePlate(p, 0)
      this.start.items.push((a) => this.fadePlate(p, a))
    }
    pill("TapGlyph", -7, 6.6)
    pill("DoubleTapGlyph", 7, 10)
    const dot = (name: string, x: number, t0: number): void => {
      const d = this.makePlate(host, name, new vec3(x, START_GLYPH_Y, UI_Z + LAYER_Z), 1.5, 1.5, 0.75, new vec4(1, 1, 1, 1), 0, WHITE)
      this.fadePlate(d, 0)
      this.startDots.push({plate: d, t0})
    }
    dot("TapDot", -7, 0.3)
    dot("DoubleTapDotA", 5.6, 2.1)
    dot("DoubleTapDotB", 8.4, 2.6)
  }

  private animateStart(): void {
    const t = this.clock
    const a = this.startAlpha
    // ripples: expand and fade, offset by half a cycle
    for (let i = 0; i < this.startRings.length; i++) {
      const p = (t / 4.6 + i * 0.5) % 1
      const e = 1 - (1 - p) * (1 - p)
      const sc = 0.88 + 0.5 * e
      const r = this.startRings[i]
      r.obj.getTransform().setLocalScale(new vec3(sc, sc, 1))
      this.fadePlate(r, a * Math.sin(Math.PI * p) * 0.3)
    }
    // glyph dots: pulse in turn (tap, pause, tap-tap)
    const c = t % START_LOOP_SEC
    for (const d of this.startDots) {
      const u = (c - d.t0) / 0.45
      const v = u >= 0 && u <= 1 ? Math.sin(Math.PI * u) : 0
      const s = 1 + 0.7 * v
      d.plate.obj.getTransform().setLocalScale(new vec3(s, s, 1))
      this.fadePlate(d.plate, a * (0.5 + 0.5 * v))
    }
  }

  private buildSettings(root: SceneObject, frost: vec4, outline: number): void {
    // Gear button
    const gearHost = this.adopt(root, "SettingsButton", new vec3(GEAR_X, GEAR_Y, UI_Z))
    this.gear.roots.push(gearHost)
    const gearPlate = this.makePlate(gearHost, "Plate", new vec3(0, 0, 0), GEAR_SIZE, GEAR_SIZE, GEAR_SIZE / 2, frost, outline * 0.75, WHITE)
    this.gear.items.push((a) => this.fadePlate(gearPlate, a))
    this.addIcon(gearHost, "Icon", "../Icons/settings.png", new vec3(0, 0, LAYER_Z), 3.2, this.gear)
    this.makeButton(gearHost, gearPlate, GEAR_SIZE + 1, GEAR_SIZE + 1, () => this.toggleMenu(), frost)

    // Menu bar: "Glow" label + Low / Med / High
    const menuHost = this.adopt(root, "SettingsMenu", new vec3(0, MENU_Y, UI_Z))
    this.menu.roots.push(menuHost)
    const bar = this.makePlate(menuHost, "Plate", new vec3(0, 0, 0), MENU_W, MENU_H, MENU_H / 2, frost, outline, WHITE)
    this.menu.items.push((a) => this.fadePlate(bar, a))
    const labelW = 6.5
    const gap = 1
    const total = labelW + GLOW_OPTIONS.length * MENU_PILL_W + GLOW_OPTIONS.length * gap
    let x = -total / 2
    const lt = this.makeText(menuHost, "Label", new vec3(x + labelW / 2, 0, LAYER_Z), "Glow", this.textSize * 1.4)
    this.menu.items.push((a) => this.setTextAlpha(lt, a))
    x += labelW + gap
    GLOW_OPTIONS.forEach((name, level) => {
      const cx = x + MENU_PILL_W / 2
      x += MENU_PILL_W + gap
      const so = this.adopt(menuHost, "GlowOption" + name, new vec3(cx, 0, LAYER_Z))
      const plate = this.makePlate(so, "Plate", new vec3(0, 0, 0), MENU_PILL_W, MENU_PILL_H, MENU_PILL_H / 2, frost, outline * 0.6, WHITE)
      this.menu.items.push((a) => this.fadePlate(plate, a))
      const t = this.makeText(so, "Label", new vec3(0, 0, LAYER_Z), name, this.textSize * 1.25)
      this.menu.items.push((a) => this.setTextAlpha(t, a))
      const btn = this.makeButton(so, plate, MENU_PILL_W + 0.5, MENU_PILL_H + 0.8, () => {
        this.menuCloseAt = this.clock + MENU_IDLE_SEC // keep it open while the user is choosing
        this.onGlowSelectedEvent.invoke(level)
      }, frost)
      btn.selected = level === this.glowLevel
      this.paintButton(btn)
      this.glowPills.push({level, btn})
    })
  }

  private buildTimerPanel(root: SceneObject, frost: vec4, outline: number): void {
    const host = this.adopt(root, "TimerPanel", new vec3(0, PANEL_Y, UI_Z))
    this.timer.roots.push(host)
    const panel = this.makePlate(host, "Plate", new vec3(0, 0, 0), PANEL_W, PANEL_H, PANEL_H / 3, frost, outline, WHITE)
    this.timer.items.push((a) => this.fadePlate(panel, a))

    // Row: three pills + tick, 2 cm spacing, centered.
    const spacing = 1.2
    const total = PILL_W * MINUTE_OPTIONS.length + TICK_SIZE + spacing * MINUTE_OPTIONS.length
    let x = -total / 2
    MINUTE_OPTIONS.forEach((m) => {
      const cx = x + PILL_W / 2
      x += PILL_W + spacing
      const so = this.adopt(host, "TimerOption" + m, new vec3(cx, 0, LAYER_Z))
      const plate = this.makePlate(so, "Plate", new vec3(0, 0, 0), PILL_W, PILL_H, PILL_H / 2, frost, outline * 0.75, WHITE)
      this.timer.items.push((a) => this.fadePlate(plate, a))
      const t = this.makeText(so, "Label", new vec3(0, 0, LAYER_Z), m + " min", this.textSize * 1.5)
      this.timer.items.push((a) => this.setTextAlpha(t, a))
      const btn = this.makeButton(so, plate, PILL_W + 0.5, PILL_H + 1, () => this.onMinutesSelectedEvent.invoke(m), frost)
      this.pills.push({minutes: m, btn})
    })
    const cx = x + TICK_SIZE / 2
    const tickObj = this.adopt(host, "TimerConfirmButton", new vec3(cx, 0, LAYER_Z))
    const tickPlate = this.makePlate(tickObj, "Plate", new vec3(0, 0, 0), TICK_SIZE, TICK_SIZE, TICK_SIZE / 2, frost, outline * 0.75, WHITE)
    this.timer.items.push((a) => this.fadePlate(tickPlate, a))
    this.addIcon(tickObj, "Icon", "../Icons/check.png", new vec3(0, 0, LAYER_Z), 3, this.timer)
    this.makeButton(tickObj, tickPlate, TICK_SIZE + 1, TICK_SIZE + 1, () => this.onConfirmTimerEvent.invoke(), frost)
  }

  private buildProgress(root: SceneObject, frost: vec4, outline: number): void {
    const host = this.adopt(root, "ProgressBar", new vec3(0, PROGRESS_Y, UI_Z))
    this.progress.roots.push(host)
    const track = this.makePlate(host, "Track", new vec3(0, 0, 0), PROGRESS_W, PROGRESS_H, PROGRESS_H / 3, new vec4(frost.r, frost.g, frost.b, frost.a * 0.6), outline, WHITE)
    this.progress.items.push((a) => this.fadePlate(track, a))
    const fill = this.makePlate(host, "Fill", new vec3(0, 0, LAYER_Z), PROGRESS_W - 1.2, PROGRESS_H - 1.2, (PROGRESS_H - 1.2) / 2, new vec4(1, 1, 1, 0.78), 0, WHITE)
    this.progressFill = fill.rr
    this.progressFillObj = fill.obj
    this.progress.items.push((a) => this.fadePlate(fill, a))
    this.layoutProgressFill()
  }

  private layoutProgressFill(): void {
    if (!this.progressFill || !this.progressFillObj) {
      return
    }
    const full = PROGRESS_W - 1.2
    const h = PROGRESS_H - 1.2
    const w = full * this.progressValue
    if (w < 0.1) {
      this.progressFillObj.enabled = false
      return
    }
    // Only enable if the progress group is visible (host enable handles the rest).
    this.progressFillObj.enabled = true
    this.progressFill.size = new vec2(w, h)
    this.progressFill.cornerRadius = Math.min(h / 2, w / 2)
    // Left-anchored: left edge fixed at -full/2.
    this.progressFillObj.getTransform().setLocalPosition(new vec3(-full / 2 + w / 2, 0, LAYER_Z))
  }

  // ---------------------------------------------------------------- primitives

  private adopt(parent: SceneObject, name: string, pos: vec3): SceneObject {
    const found = this.findDescendant(this.sceneObject, name)
    if (found) {
      return found
    }
    const o = createChildSceneObjectWithParentLayer(name, parent)
    o.getTransform().setLocalPosition(pos)
    return o
  }

  private findDescendant(node: SceneObject, name: string): SceneObject | null {
    const n = node.getChildrenCount()
    for (let i = 0; i < n; i++) {
      const c = node.getChild(i)
      if (c.name === name) {
        return c
      }
      const d = this.findDescendant(c, name)
      if (d) {
        return d
      }
    }
    return null
  }

  private makePlate(
    parent: SceneObject,
    name: string,
    pos: vec3,
    w: number,
    h: number,
    radius: number,
    color: vec4,
    borderCm: number,
    borderColor: vec4
  ): Plate {
    const o = createChildSceneObjectWithParentLayer(name, parent)
    o.getTransform().setLocalPosition(pos)
    const rr = o.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    rr.size = new vec2(w, h)
    rr.cornerRadius = radius
    rr.backgroundColor = pm(color)
    if (borderCm > 0) {
      rr.border = true
      rr.borderSize = borderCm
      rr.borderColor = pm(borderColor)
    } else {
      rr.border = false
    }
    rr.initialize()
    return {obj: o, rr, fill: color, border: borderCm > 0 ? borderColor : null}
  }

  /**
   * Fades a plate to alpha `a` (0..1): fill AND outline. RoundedRectangle.opacity alone leaves the
   * outline at full strength, so outlined controls (rings, pills, buttons, panels) used to snap on
   * at full brightness while their text faded in.
   */
  private fadePlate(p: Plate, a: number): void {
    p.rr.opacity = a
    if (p.border) {
      p.rr.borderColor = pm(new vec4(p.border.r, p.border.g, p.border.b, p.border.a * a))
    }
  }

  private makeText(parent: SceneObject, name: string, pos: vec3, str: string, size: number): Text {
    const o = createChildSceneObjectWithParentLayer(name, parent)
    o.getTransform().setLocalPosition(pos)
    const t = o.createComponent("Component.Text") as Text
    t.text = str
    t.size = size
    t.horizontalAlignment = HorizontalAlignment.Center
    t.verticalAlignment = VerticalAlignment.Center
    t.horizontalOverflow = HorizontalOverflow.Overflow
    t.verticalOverflow = VerticalOverflow.Overflow
    t.textFill.color = new vec4(1, 1, 1, 0)
    return t
  }

  private setTextAlpha(t: Text, a: number): void {
    t.textFill.color = new vec4(1, 1, 1, a)
  }

  private addIcon(parent: SceneObject, name: string, path: string, pos: vec3, sizeCm: number, group: Group): void {
    let tex: Texture | null = null
    // requireAsset needs a string LITERAL (dependencies are resolved statically at build time),
    // so each icon path is spelled out here rather than passed through a variable.
    try {
      switch (path) {
        case "../Icons/chevron_left_wght700.png":
          tex = requireAsset("../Icons/chevron_left_wght700.png") as Texture
          break
        case "../Icons/chevron_right_wght700.png":
          tex = requireAsset("../Icons/chevron_right_wght700.png") as Texture
          break
        case "../Icons/check.png":
          tex = requireAsset("../Icons/check.png") as Texture
          break
        case "../Icons/timer.png":
          tex = requireAsset("../Icons/timer.png") as Texture
          break
        case "../Icons/settings.png":
          tex = requireAsset("../Icons/settings.png") as Texture
          break
      }
    } catch (e) {
      print(TAG + " icon missing: " + path + " :: " + String(e))
      return
    }
    if (!tex) {
      print(TAG + " icon missing: " + path)
      return
    }
    const o = createChildSceneObjectWithParentLayer(name, parent)
    o.getTransform().setLocalPosition(pos)
    o.getTransform().setLocalScale(new vec3(sizeCm, sizeCm, 1))
    const img = o.createComponent("Component.Image") as Image
    img.mainMaterial = IMAGE_MATERIAL_ASSET.clone()
    img.mainPass.baseTex = tex
    img.stretchMode = StretchMode.Stretch
    img.mainPass.baseColor = new vec4(1, 1, 1, 0)
    group.items.push((a) => (img.mainPass.baseColor = new vec4(1, 1, 1, a)))
  }

  private makeButton(
    host: SceneObject,
    plate: Plate,
    w: number,
    h: number,
    onClick: () => void,
    frost: vec4
  ): ButtonRec {
    const rec: ButtonRec = {obj: host, plate, selected: false, pressed: false, hovered: false}
    ;(rec as any).baseFrost = frost
    const col = host.createComponent("Physics.ColliderComponent") as ColliderComponent
    const shape = Shape.createBoxShape()
    shape.size = new vec3(w, h, 1)
    // Mirror UIKit Element: tangible collider (SIK hand targeting does not pick intangible ones),
    // fixed box (no auto-fit to visual bounds), TargetingMode.All.
    col.fitVisual = false
    col.shape = shape
    col.intangible = false
    const inter = host.createComponent(Interactable.getTypeName()) as Interactable
    inter.targetingMode = TargetingMode.All
    inter.onHoverEnter.add(() => {
      rec.hovered = true
      this.paintButton(rec)
    })
    inter.onHoverExit.add(() => {
      rec.hovered = false
      rec.pressed = false
      this.paintButton(rec)
    })
    inter.onTriggerStart.add(() => {
      rec.pressed = true
      this.paintButton(rec)
    })
    inter.onTriggerEnd.add(() => {
      rec.pressed = false
      this.paintButton(rec)
      this.onButtonPressedEvent.invoke(host.getTransform().getWorldPosition())
      onClick()
    })
    inter.onTriggerEndOutside.add(() => {
      rec.pressed = false
      this.paintButton(rec)
    })
    return rec
  }

  private paintButton(rec: ButtonRec): void {
    const base: vec4 = (rec as any).baseFrost
    let c = base
    if (rec.selected) {
      c = FROST_SELECTED
    }
    if (rec.hovered && !rec.selected) {
      c = new vec4(base.r, base.g, base.b, Math.min(1, base.a + 0.12))
    }
    if (rec.pressed) {
      c = FROST_PRESSED
    }
    rec.plate.rr.backgroundColor = pm(c)
    rec.plate.rr.borderSize = rec.selected ? this.outlineWidthCm * 1.25 : rec.plate.rr.borderSize
    rec.obj.getTransform().setLocalScale(rec.pressed ? new vec3(0.94, 0.94, 1) : vec3.one())
  }
}
