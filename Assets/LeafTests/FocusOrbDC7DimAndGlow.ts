import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC7DimAndGlow extends Scenario {
  async run(): Promise<void> {
    try {
      await this.body()
    } finally {
      // never leave the fast demo clock on in the running preview
      try { hook().setDemoMode(false) } catch (e) {}
      print(`[LEAFTEST] ${"FocusOrbDC7DimAndGlow"} finished: demo clock active=${hook().isDemoClockActive()}`)
    }
  }
  async body(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    h.setDemoMode(true, 1) // 25 "minutes" = 25 s so the dimming can be observed

    // Settings: gear at the top opens a menu; Glow Low / Med / High.
    expect(h.isGearVisible()).toBe(true)
    expect(h.isSettingsMenuVisible()).toBe(false)
    expect(h.getGlowLevel()).toBe(1)
    const aMed = h.getOrbBodyAlpha()
    const gearY = findSceneObjectByName("SettingsButton").getTransform().getWorldPosition().y
    const orbY = findSceneObjectByName("Orb").getTransform().getWorldPosition().y
    print(`[LEAFTEST] DC7 gearY=${gearY.toFixed(1)} orbY=${orbY.toFixed(1)}`)
    expect(gearY).toBeGreaterThan(orbY + 20) // at the top, well above the orb (not under the label)
    expect(gearY).toBeLessThan(11) // and fully inside the top of the view
    await ui.click("SettingsButton")
    await sleep(400)
    expect(h.isSettingsMenuVisible()).toBe(true)
    await ui.click("GlowOptionHigh")
    await sleep(300)
    const aHigh = h.getOrbBodyAlpha()
    expect(h.getGlowLevel()).toBe(2)
    await ui.click("GlowOptionLow")
    await sleep(300)
    const aLow = h.getOrbBodyAlpha()
    print(`[LEAFTEST] DC7 glow body alpha low=${aLow.toFixed(2)} med=${aMed.toFixed(2)} high=${aHigh.toFixed(2)} level=${h.getGlowLevel()}`)
    expect(h.getGlowLevel()).toBe(0)
    expect(aLow).toBeLessThan(aMed - 0.1)
    expect(aHigh).toBeGreaterThan(aMed + 0.1)
    await ui.click("GlowOptionMed")
    await sleep(300)
    expect(h.getGlowLevel()).toBe(1)
    expect(h.getOrbBodyAlpha()).toBeGreaterThan(aMed - 0.02)
    expect(h.getOrbBodyAlpha()).toBeLessThan(aMed + 0.02)
    await ui.click("SettingsButton") // gear closes the menu again
    await sleep(400)
    expect(h.isSettingsMenuVisible()).toBe(false)
    await ui.click("SettingsButton")
    await sleep(400)
    expect(h.isSettingsMenuVisible()).toBe(true)
    await sleep(5800) // closes itself after 5 s idle
    print(`[LEAFTEST] DC7 menu after idle visible=${h.isSettingsMenuVisible()}`)
    expect(h.isSettingsMenuVisible()).toBe(false)

    // Start a 25 s session.
    await ui.click("Orb")
    await sleep(900)
    await ui.click("Orb")
    await sleep(900)
    expect(h.isGearVisible()).toBe(false) // hidden while the timer panel is open
    await ui.click("TimerOption25")
    await sleep(300)
    await ui.click("TimerConfirmButton")
    await sleep(900)
    expect(h.isGearVisible()).toBe(true) // settings return once the timer is set
    await ui.doubleClickOrb()
    await sleep(500)
    expect(h.getPhase()).toBe("Running")
    expect(h.isGearVisible()).toBe(false) // the orb stands alone while running
    expect(h.isProgressVisible()).toBe(true)
    expect(h.isProgressDimmed()).toBe(false)

    await sleep(7000) // dims after 5 s, eases over 1.5 s
    print(`[LEAFTEST] DC7 after 7.5 s dimmed=${h.isProgressDimmed()} brightness=${h.getProgressBrightness().toFixed(2)}`)
    expect(h.isProgressDimmed()).toBe(true)
    expect(h.getProgressBrightness()).toBeLessThan(0.4)
    expect(h.isProgressVisible()).toBe(true) // faint line, not hidden

    await ui.click("Orb") // peek
    await sleep(2200)
    print(`[LEAFTEST] DC7 after peek dimmed=${h.isProgressDimmed()} brightness=${h.getProgressBrightness().toFixed(2)}`)
    expect(h.isProgressDimmed()).toBe(false)
    expect(h.getProgressBrightness()).toBeGreaterThan(0.9)

    await sleep(4500) // peek is 4 s, then it dims again
    print(`[LEAFTEST] DC7 after peek ends dimmed=${h.isProgressDimmed()} phase=${h.getPhase()}`)
    expect(h.getPhase()).toBe("Running")
    expect(h.isProgressDimmed()).toBe(true)
  }
}
