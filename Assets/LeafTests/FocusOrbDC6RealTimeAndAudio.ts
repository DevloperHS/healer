import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC6RealTimeAndAudio extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    h.setDemoMode(false) // real minutes
    // Intro preview of the first chakra: a preview, not the full chant.
    print(`[LEAFTEST] DC6 intro preview=${h.getPreviewCount()} full=${h.getFullChantCount()} previewActive=${h.isPreviewActive()}`)
    expect(h.getPreviewCount()).toBeGreaterThan(0)
    expect(h.getFullChantCount()).toBe(0)
    await ui.click("Orb")
    await sleep(900)
    await ui.click("Orb")
    await sleep(900)
    expect(h.getPhase()).toBe("TimerPanelOpen")
    await ui.click("TimerOption5")
    await sleep(300)
    expect(h.getSelectedMinutes()).toBe(5)
    await ui.click("TimerConfirmButton")
    await sleep(900)
    expect(h.getPhase()).toBe("TimerSet")
    expect(h.getFullChantCount()).toBe(0)
    await ui.doubleClickOrb()
    await sleep(500)
    expect(h.getPhase()).toBe("Running")
    print(`[LEAFTEST] DC6 duration=${h.getDurationSec()} full=${h.getFullChantCount()} chant=${h.isChantPlaying()} previewActive=${h.isPreviewActive()}`)
    expect(h.getDurationSec()).toBe(300)
    expect(h.getFullChantCount()).toBe(1)
    expect(h.isChantPlaying()).toBe(true)
    expect(h.isPreviewActive()).toBe(false)
    const p1 = h.getProgress()
    await sleep(6000)
    const p2 = h.getProgress()
    const rate = (p1 - p2) / 6
    print(`[LEAFTEST] DC6 progress ${p1.toFixed(4)} -> ${p2.toFixed(4)} per s=${rate.toFixed(5)} expected=${(1 / 300).toFixed(5)}`)
    expect(rate).toBeGreaterThan(0.0028)
    expect(rate).toBeLessThan(0.0040)

    // The countdown follows the real clock, not frames: skip 120 s of wall time (as if the Lens had
    // been stalled or paused) and the bar must jump to match, ending up ~0.6 of 300 s left.
    h.skewClock(120)
    await sleep(500)
    const p3 = h.getProgress()
    print(`[LEAFTEST] DC6 after 120 s clock skip progress=${p3.toFixed(3)} elapsed=${h.getElapsedSec().toFixed(1)} (expected ~0.59)`)
    expect(p3).toBeGreaterThan(0.55)
    expect(p3).toBeLessThan(0.63)
    expect(h.getPhase()).toBe("Running")
    // Skipping past the end finishes the session straight away.
    h.skewClock(400)
    await sleep(600)
    print(`[LEAFTEST] DC6 after skipping past the end phase=${h.getPhase()}`)
    expect(h.getPhase()).toBe("Picked") // Finished -> back to Picked
  }
}
