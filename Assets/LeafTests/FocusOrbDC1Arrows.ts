import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {FocusOrbLeafInteractor, hook, waitForIntro, colorStr, labelText} from "./FocusOrbLeafCommon"
@component
export class FocusOrbDC1Arrows extends Scenario {
  async run(): Promise<void> {
    const ui = new FocusOrbLeafInteractor()
    await sleep(500)
    await waitForIntro()
    const h = hook()
    print(`[LEAFTEST] DC1 start chakra=${h.getChakraName()} color=${colorStr(h.getOrbColor())} label=${await labelText()}`)
    expect(h.getChakraName()).toBe("Root")
    expect((await labelText()).includes("Root")).toBe(true)
    const c0 = h.getOrbColor()
    expect(c0.r).toBeGreaterThan(0.9)
    expect(c0.g).toBeLessThan(0.5) // pastel red: still clearly red-dominant

    await ui.click("RightArrowButton")
    await sleep(300)
    const c1 = h.getOrbColor()
    print(`[LEAFTEST] DC1 after right chakra=${h.getChakraName()} color=${colorStr(c1)} label=${await labelText()}`)
    expect(h.getChakraName()).toBe("Sacral")
    expect((await labelText()).includes("Sacral")).toBe(true)
    expect(c1.r).toBeGreaterThan(0.9)
    expect(c1.g).toBeGreaterThan(0.5)
    expect(c1.g).toBeLessThan(0.75)

    await ui.click("LeftArrowButton")
    await sleep(300)
    const c2 = h.getOrbColor()
    print(`[LEAFTEST] DC1 after left chakra=${h.getChakraName()} color=${colorStr(c2)} label=${await labelText()}`)
    expect(h.getChakraName()).toBe("Root")
    expect((await labelText()).includes("Root")).toBe(true)
    expect(c2.g).toBeLessThan(0.5)

    // Wrap forward: 7 clicks right from Root returns to Root, passing Crown.
    let sawCrown = false
    for (let i = 0; i < 7; i++) {
      await ui.click("RightArrowButton")
      await sleep(200)
      if (h.getChakraName() === "Crown") {
        sawCrown = true
      }
    }
    print(`[LEAFTEST] DC1 after 7x right chakra=${h.getChakraName()} sawCrown=${sawCrown} label=${await labelText()}`)
    expect(sawCrown).toBe(true)
    expect(h.getChakraName()).toBe("Root")
    expect((await labelText()).includes("Root")).toBe(true)

    // Wrap backward: left from Root goes to Crown.
    await ui.click("LeftArrowButton")
    await sleep(300)
    print(`[LEAFTEST] DC1 left from Root chakra=${h.getChakraName()}`)
    expect(h.getChakraName()).toBe("Crown")
  }
}

