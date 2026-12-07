import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro, colorStr, labelText} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC5Finish extends Scenario {
  async run(): Promise<void> {
    try {
      await this.body()
    } finally {
      // never leave the fast demo clock on in the running preview
      try { hook().setDemoMode(false) } catch (e) {}
      print(`[LEAFTEST] ${"FocusOrbDC5Finish"} finished: demo clock active=${hook().isDemoClockActive()}`)
    }
  }
  async body(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    h.setDemoMode(true, 1) // the shipped default is real minutes; this test needs the fast demo clock
    const confetti0 = h.getConfettiBurstCount()
    const clap0 = h.getClapPlayCount()
    await ui.click("Orb")
    await sleep(900)
    await ui.click("Orb")
    await sleep(900)
    await ui.click("TimerOption10")
    await sleep(300)
    await ui.click("TimerConfirmButton")
    await sleep(900)
    expect(h.getPhase()).toBe("TimerSet")
    await ui.doubleClickOrb()
    await sleep(500)
    expect(h.getPhase()).toBe("Running")
    let n = 0
    while (h.getConfettiBurstCount() === confetti0 && n < 40) {
      await sleep(500)
      n++
    }
    await sleep(500)
    print(`[LEAFTEST] DC5 confetti ${confetti0} -> ${h.getConfettiBurstCount()} clap ${clap0} -> ${h.getClapPlayCount()} phase=${h.getPhase()} progressVisible=${h.isProgressVisible()}`)
    expect(h.getConfettiBurstCount()).toBe(confetti0 + 1)
    expect(h.getClapPlayCount()).toBe(clap0 + 1)
    expect(h.isProgressVisible()).toBe(false)
  }
}
