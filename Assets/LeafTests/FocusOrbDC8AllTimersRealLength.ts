import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro} from "./FocusOrbLeafCommon"
// Every timer must take its full real length on the bar: 5, 10, 25 and 30 minutes.
// Real mode (no demo clock). The wall clock is skipped forward to just before the end, then the last
// seconds run in real time, so each timer is proven end to end without waiting 70 minutes.
@component
export class FocusOrbDC8AllTimersRealLength extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    h.setDemoMode(false)
    const options: number[] = [5, 10, 25, 30]
    for (let i = 0; i < options.length; i++) {
      const m = options[i]
      const total = m * 60
      // open the panel: from the first chakra pick, later from Picked after the previous session
      await ui.click("Orb")
      await sleep(900)
      if (h.getPhase() === "Picked") {
        await ui.click("Orb")
        await sleep(900)
      }
      expect(h.getPhase()).toBe("TimerPanelOpen")
      await ui.click("TimerOption" + m)
      await sleep(300)
      expect(h.getSelectedMinutes()).toBe(m)
      await ui.click("TimerConfirmButton")
      await sleep(900)
      await ui.doubleClickOrb()
      await sleep(500)
      expect(h.getPhase()).toBe("Running")
      expect(h.getDurationSec()).toBe(total) // m minutes is exactly m * 60 seconds

      // At the start the bar is full and falls by exactly 1/total per second.
      const p0 = h.getProgress()
      const e0 = h.getElapsedSec()
      await sleep(4000)
      const p1 = h.getProgress()
      const e1 = h.getElapsedSec()
      const rate = (p0 - p1) / (e1 - e0)
      print(`[LEAFTEST] DC8 ${m} min: total=${total}s start progress=${p0.toFixed(4)} drain per s=${rate.toFixed(6)} expected=${(1 / total).toFixed(6)}`)
      expect(rate).toBeGreaterThan((1 / total) * 0.97)
      expect(rate).toBeLessThan((1 / total) * 1.03)

      // Skip to 6 s before the end: the bar must show 6 s of a total-second session left.
      const skip = total - e1 - 6
      h.skewClock(skip)
      await sleep(400)
      const pEnd = h.getProgress()
      const eEnd = h.getElapsedSec()
      print(`[LEAFTEST] DC8 ${m} min: after skip elapsed=${eEnd.toFixed(1)}s of ${total}s progress=${pEnd.toFixed(5)} expected~${((total - eEnd) / total).toFixed(5)}`)
      expect(h.getPhase()).toBe("Running")
      expect(pEnd).toBeGreaterThan(0)
      expect(Math.abs(pEnd - (total - eEnd) / total)).toBeLessThan(0.0006)

      // The last seconds run in real time; it finishes when elapsed reaches the full length.
      let waited = 0
      while (h.getPhase() === "Running" && waited < 12000) {
        await sleep(250)
        waited += 250
      }
      print(`[LEAFTEST] DC8 ${m} min: finished after ${waited} ms of the last stretch, phase=${h.getPhase()}`)
      expect(h.getPhase()).toBe("Picked") // Finished -> Picked
      expect(waited).toBeGreaterThan(4000) // ~5.6 s left when the wait began: not early
      expect(waited).toBeLessThan(8500) // and not late
      await sleep(600)
    }
  }
}
