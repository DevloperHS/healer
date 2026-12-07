import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, nextFrame, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro, colorStr, labelText} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC2PickAndPanel extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    expect(h.getPhase()).toBe("ChakraPicking")
    expect(h.isArrowsVisible()).toBe(true)

    await ui.click("Orb")
    await sleep(400)
    print(`[LEAFTEST] DC2 after 1st click phase=${h.getPhase()} arrows=${h.isArrowsVisible()} panel=${h.isTimerPanelVisible()}`)
    expect(h.getPhase()).toBe("Picked")
    expect(h.isArrowsVisible()).toBe(false)
    expect(h.isTimerPanelVisible()).toBe(false)

    // Wait out the double-tap window so the next click is a clean single.
    await sleep(800)
    const orb = findSceneObjectByName("Orb")
    // Push-back is a 0.15 s animation: sample orb z every frame during/after the click.
    let minZ = 1e9
    let maxZ = -1e9
    let sampling = true
    const sampler = (async () => {
      while (sampling) {
        const z = orb.getTransform().getLocalPosition().z
        minZ = Math.min(minZ, z)
        maxZ = Math.max(maxZ, z)
        await nextFrame()
      }
    })()
    await ui.click("Orb")
    const zNow = orb.getTransform().getLocalPosition().z
    await sleep(300)
    sampling = false
    await sampler
    print(`[LEAFTEST] DC2 orb local z range during click: min=${minZ.toFixed(2)} max=${maxZ.toFixed(2)}`)
    expect(minZ).toBeLessThan(maxZ - 0.5)
    await sleep(600) // deferred single (0.5 s) + panel fade
    const zLater = orb.getTransform().getLocalPosition().z
    print(`[LEAFTEST] DC2 after 2nd click phase=${h.getPhase()} panel=${h.isTimerPanelVisible()} orbZ(immediate)=${zNow.toFixed(2)} orbZ(settled)=${zLater.toFixed(2)}`)
    expect(h.getPhase()).toBe("TimerPanelOpen")
    expect(h.isTimerPanelVisible()).toBe(true)

    // Panel contents and placement above the orb.
    for (const n of ["TimerOption10", "TimerOption25", "TimerOption30", "TimerConfirmButton"]) {
      const o = findSceneObjectByName(n)
      expect(o.isEnabledInHierarchy).toBe(true)
    }
    const panelY = findSceneObjectByName("TimerPanel").getTransform().getWorldPosition().y
    const orbY = orb.getTransform().getWorldPosition().y
    print(`[LEAFTEST] DC2 panelY=${panelY.toFixed(1)} orbY=${orbY.toFixed(1)}`)
    expect(panelY).toBeGreaterThan(orbY)
    // Push-back: orb moved back (smaller z = further from camera is -z; baseline z=-100)
    print(`[LEAFTEST] DC2 pushback delta=${(zNow - zLater).toFixed(2)}cm`)
  }
}

