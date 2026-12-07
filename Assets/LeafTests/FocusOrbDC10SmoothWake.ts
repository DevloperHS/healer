import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, nextFrame, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {hook} from "./FocusOrbLeafCommon"
// The orb must never jump: from the first frame through the start screen and the wake-up after the tap,
// its size and brightness change smoothly, frame to frame.
@component
export class FocusOrbDC10SmoothWake extends Scenario {
  async run(): Promise<void> {
    const h = hook()
    const orb = findSceneObjectByName("Orb")
    type S = {t: number; scale: number; alpha: number; phase: string}
    const samples: S[] = []
    let sampling = true
    const t0 = getTime()
    const sampler = (async () => {
      while (sampling) {
        samples.push({t: getTime() - t0, scale: orb.getTransform().getWorldScale().x, alpha: h.getOrbBodyAlpha(), phase: h.getPhase()})
        await nextFrame()
      }
    })()
    await sleep(4500) // load + start screen
    const beginAt = getTime() - t0
    h.beginForTest()
    await sleep(4500) // wake-up and the controls arriving
    sampling = false
    await sampler

    // Biggest frame-to-frame jumps and the longest freeze (gap between frames).
    let maxDScale = 0
    let maxDAlpha = 0
    let maxGap = 0
    let atScale = 0
    let atAlpha = 0
    let atGap = 0
    for (let i = 1; i < samples.length; i++) {
      const ds = Math.abs(samples[i].scale - samples[i - 1].scale)
      const da = Math.abs(samples[i].alpha - samples[i - 1].alpha)
      const gap = samples[i].t - samples[i - 1].t
      if (ds > maxDScale) { maxDScale = ds; atScale = samples[i].t }
      if (da > maxDAlpha) { maxDAlpha = da; atAlpha = samples[i].t }
      if (i > 5 && gap > maxGap) { maxGap = gap; atGap = samples[i].t }
    }
    const every = Math.max(1, Math.floor(samples.length / 60))
    let line = ""
    for (let i = 0; i < samples.length; i += every) {
      const s = samples[i]
      line += `${s.t.toFixed(2)}:${s.scale.toFixed(1)}/${s.alpha.toFixed(2)}${s.phase === "Start" ? "S" : "P"} `
    }
    print(`[LEAFTEST] DC10 begin at ${beginAt.toFixed(2)}s, frames=${samples.length}, maxFrameJump scale=${maxDScale.toFixed(3)} (t=${atScale.toFixed(2)}) alpha=${maxDAlpha.toFixed(4)} (t=${atAlpha.toFixed(2)}) longest freeze=${(maxGap * 1000).toFixed(0)} ms (t=${atGap.toFixed(2)})`)
    print(`[LEAFTEST] DC10 timeline t:scale/alpha ${line}`)
    expect(samples.length).toBeGreaterThan(100)
    // The wake-up grows steadily: no frame may change the orb by more than 0.6 of its 25 units (it was 2.2
    // when the music file loaded at the tap), its brightness by more than 0.03, or freeze the Lens for long.
    expect(maxDScale).toBeLessThan(0.6)
    expect(maxDAlpha).toBeLessThan(0.03)
    expect(maxGap).toBeLessThan(0.4)
  }
}
