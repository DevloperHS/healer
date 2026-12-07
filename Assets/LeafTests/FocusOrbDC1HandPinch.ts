import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {LeafHandInteractor} from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor"
import {hook, waitForIntro} from "./FocusOrbLeafCommon"

// DC1 via a simulated HAND (goes through InteractionKit hand targeting, unlike DefaultLeafInteractor).
@component
export class FocusOrbDC1HandPinch extends Scenario {
  async run(): Promise<void> {
    await sleep(500)
    await waitForIntro()
    const h = hook()
    const right = LeafHandInteractor.get("right")
    const next = findInteractablesByName("RightArrowButton", undefined, true)[0]
    const prev = findInteractablesByName("LeftArrowButton", undefined, true)[0]
    if (!next || !prev) {
      throw new Error("arrow interactables not found")
    }
    print(`[LEAFTEST] DC1H start chakra=${h.getChakraName()}`)
    const t0 = getTime()
    const done = await Promise.race([right.trigger(next).then(() => true), sleep(6000).then(() => false)])
    await sleep(400)
    print(`[LEAFTEST] DC1H right pinch completed=${done} after ${((getTime() - t0) * 1000).toFixed(0)}ms chakra=${h.getChakraName()}`)
    expect(h.getChakraName()).toBe("Sacral")
    const done2 = await Promise.race([right.trigger(prev).then(() => true), sleep(6000).then(() => false)])
    await sleep(400)
    print(`[LEAFTEST] DC1H left pinch completed=${done2} chakra=${h.getChakraName()}`)
    expect(h.getChakraName()).toBe("Root")
    await right.hand.hide()
  }
}
