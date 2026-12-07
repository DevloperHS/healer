import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, nextFrame, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook} from "./FocusOrbLeafCommon"
// The wordless start screen: the orb waits small and dim, nothing else is active until the user
// taps it; then it wakes, the music fades in and the controls arrive.
@component
export class FocusOrbDC9StartScreen extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    const h = hook()
    let n = 0
    while (!h.isStartVisible() && n < 40) {
      await sleep(250)
      n++
    }
    print(`[LEAFTEST] DC9 start screen visible=${h.isStartVisible()} phase=${h.getPhase()}`)
    expect(h.getPhase()).toBe("Start")
    expect(h.isStartVisible()).toBe(true)

    // The app name is shown as the only text.
    const title = findSceneObjectByName("Title").getComponent("Component.Text") as Text
    print(`[LEAFTEST] DC9 title="${title.text}" enabled=${findSceneObjectByName("Title").isEnabledInHierarchy}`)
    expect(title.text.replace(/ /g, "")).toBe("HEALER")
    expect(findSceneObjectByName("Title").isEnabledInHierarchy).toBe(true)

    // While waiting: controls hidden, no music, no chant, orb small and dim.
    await sleep(2500)
    expect(h.isArrowsVisible()).toBe(false)
    expect(h.isGearVisible()).toBe(false)
    expect(h.isMusicPlaying()).toBe(false)
    expect(h.getPreviewCount()).toBe(0)
    expect(h.getFullChantCount()).toBe(0)
    expect(h.getOrbWake()).toBeLessThan(0.01)
    const dimAlpha = h.getOrbBodyAlpha()
    print(`[LEAFTEST] DC9 waiting: orb body alpha=${dimAlpha.toFixed(2)} wake=${h.getOrbWake().toFixed(2)}`)
    expect(dimAlpha).toBeLessThan(0.45) // clearly dimmer than the awake orb (0.6)
    expect(h.getPhase()).toBe("Start") // it waits as long as the user likes

    // A real tap on the orb begins. The click itself takes about a second, so record the music volume
    // and the orb's wake value every frame from the moment of the tap.
    let minVol = 1
    let minWake = 1
    let sampling = true
    const sampler = (async () => {
      while (sampling) {
        if (h.isMusicPlaying()) minVol = Math.min(minVol, h.getMusicVolume())
        if (h.getPhase() !== "Start") minWake = Math.min(minWake, h.getOrbWake())
        await nextFrame()
      }
    })()
    await ui.click("Orb")
    await sleep(600)
    print(`[LEAFTEST] DC9 after tap phase=${h.getPhase()} startVisible=${h.isStartVisible()} wake=${h.getOrbWake().toFixed(2)}`)
    expect(h.getPhase()).toBe("ChakraPicking")
    expect(h.isStartVisible()).toBe(false) // overlay fades out
    expect(h.isMusicPlaying()).toBe(true)

    // The controls and the chant preview arrive once the orb has woken.
    await sleep(3500)
    sampling = false
    await sampler
    print(`[LEAFTEST] DC9 lowest music volume seen=${minVol.toFixed(3)} (target 0.2), lowest wake after tap=${minWake.toFixed(3)}`)
    expect(minVol).toBeLessThan(0.08) // the music fades in from silence, not from full volume
    expect(minWake).toBeLessThan(0.5) // the orb wakes gradually
    expect(h.getMusicVolume()).toBeGreaterThan(0.19) // and reaches the 0.2 target
    expect(h.getOrbWake()).toBeGreaterThan(0.999)
    expect(h.isArrowsVisible()).toBe(true)
    expect(h.isGearVisible()).toBe(true)
    expect(h.getPreviewCount()).toBeGreaterThan(0)
    expect(h.getOrbBodyAlpha()).toBeGreaterThan(0.5) // fully awake (Med glow)
  }
}
