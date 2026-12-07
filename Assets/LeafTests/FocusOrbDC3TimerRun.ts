import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro, colorStr, labelText} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC3TimerRun extends Scenario {
  async run(): Promise<void> {
    try {
      await this.body()
    } finally {
      // never leave the fast demo clock on in the running preview
      try { hook().setDemoMode(false) } catch (e) {}
      print(`[LEAFTEST] ${"FocusOrbDC3TimerRun"} finished: demo clock active=${hook().isDemoClockActive()}`)
    }
  }
  async body(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    h.setDemoMode(true, 1) // the shipped default is real minutes; this test needs the fast demo clock
    await ui.click("Orb") // pick
    await sleep(900)
    await ui.click("Orb") // open panel (deferred single)
    await sleep(900)
    expect(h.getPhase()).toBe("TimerPanelOpen")
    await ui.click("TimerOption10")
    await sleep(300)
    print(`[LEAFTEST] DC3 after pill minutes=${h.getSelectedMinutes()}`)
    expect(h.getSelectedMinutes()).toBe(10)
    await ui.click("TimerConfirmButton")
    await sleep(400)
    print(`[LEAFTEST] DC3 after tick phase=${h.getPhase()} panel=${h.isTimerPanelVisible()}`)
    expect(h.isTimerPanelVisible()).toBe(false)
    expect(h.getPhase()).toBe("TimerSet")

    await sleep(600)
    const elapsed = await ui.doubleClickOrb()
    print(`[LEAFTEST] DC3 double click elapsedMs=${elapsed.toFixed(0)}`)
    await sleep(500)
    expect(h.getPhase()).toBe("Running")
    expect(h.isProgressVisible()).toBe(true)
    const barY = findSceneObjectByName("ProgressBar").getTransform().getWorldPosition().y
    const orbY = findSceneObjectByName("Orb").getTransform().getWorldPosition().y
    expect(barY).toBeGreaterThan(orbY)
    const fill = findSceneObjectByName("Fill")
    const p1 = h.getProgress()
    const w1 = fill.getTransform().getWorldPosition().x
    await sleep(3000)
    const p2 = h.getProgress()
    const w2 = fill.getTransform().getWorldPosition().x
    print(`[LEAFTEST] DC3 progress ${p1.toFixed(3)} -> ${p2.toFixed(3)} fillCenterX ${w1.toFixed(2)} -> ${w2.toFixed(2)} barY=${barY.toFixed(1)} orbY=${orbY.toFixed(1)}`)
    expect(p2).toBeLessThan(p1 - 0.02)
    expect(w2).toBeLessThan(w1)
  }
}

