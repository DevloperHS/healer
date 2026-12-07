import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro} from "./FocusOrbLeafCommon"
// A real 5-minute session on the real clock, sampled every 15 s for 150 s. Each print carries Lens Studio's own
// host timestamp in the log, an independent clock to compare the bar against (done by hand from the log).
@component
export class FocusOrbDC11RealClockSoak extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    expect(h.isDemoClockActive()).toBe(false) // shipped default: real minutes
    await ui.click("Orb")
    await sleep(900)
    await ui.click("Orb")
    await sleep(900)
    await ui.click("TimerOption5")
    await sleep(300)
    await ui.click("TimerConfirmButton")
    await sleep(900)
    await ui.doubleClickOrb()
    await sleep(500)
    expect(h.getPhase()).toBe("Running")
    expect(h.getDurationSec()).toBe(300)
    const wall0 = Date.now()
    const p0 = h.getProgress()
    print(`[LEAFTEST] DC11 sample 0: wall=0.0s progress=${p0.toFixed(4)} elapsed=${h.getElapsedSec().toFixed(1)}s demoClock=${h.isDemoClockActive()}`)
    for (let i = 1; i <= 10; i++) {
      await sleep(15000)
      const wall = (Date.now() - wall0) / 1000
      const p = h.getProgress()
      print(`[LEAFTEST] DC11 sample ${i}: wall=${wall.toFixed(1)}s progress=${p.toFixed(4)} elapsed=${h.getElapsedSec().toFixed(1)}s demoClock=${h.isDemoClockActive()}`)
    }
    const wall = (Date.now() - wall0) / 1000
    const expected = 1 - (wall + 0.5) / 300
    expect(Math.abs(h.getProgress() - expected)).toBeLessThan(0.01)
    expect(h.isDemoClockActive()).toBe(false)
  }
}
