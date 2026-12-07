import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro, colorStr, labelText} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC4NoTimer extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    await ui.click("Orb") // pick
    await sleep(900)
    expect(h.getPhase()).toBe("Picked")
    const elapsed = await ui.doubleClickOrb()
    await sleep(300)
    const txtObj = findSceneObjectByName("InstructionText")
    let txt = ""
    for (let i = 0; i < txtObj.getChildrenCount(); i++) {
      const t = txtObj.getChild(i).getComponent("Component.Text") as Text
      if (t) txt = t.text
    }
    print(`[LEAFTEST] DC4 elapsedMs=${elapsed.toFixed(0)} phase=${h.getPhase()} instruction=${h.isInstructionVisible()} progress=${h.isProgressVisible()} panel=${h.isTimerPanelVisible()} text="${txt}"`)
    expect(h.isInstructionVisible()).toBe(true)
    expect(txt).toBe("Tap once to set timer")
    expect(h.isProgressVisible()).toBe(false)
    expect(h.getPhase()).toBe("Picked")
  }
}

