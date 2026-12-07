import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {sleep, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"

// Read-only view of the app's test hook (global.focusOrbTest). Used for READING state only,
// except where a scenario explicitly notes a fallback.
export function hook(): any {
  const h = (global as any).focusOrbTest
  if (!h) {
    throw new Error("global.focusOrbTest is not installed")
  }
  return h
}

export class FocusOrbLeafInteractor extends DefaultLeafInteractor {
  // Real click on a named, enabled Interactable.
  async click(name: string, fresh: boolean = true): Promise<void> {
    const i = findInteractablesByName(name, undefined, true)[0]
    if (!i) {
      throw new Error(`Interactable "${name}" not found or not enabled`)
    }
    // The app's click handlers can throw (see report: playOnce -> AudioComponent.stop), which
    // leaves LEAF's trigger() promise pending. Race it so the scenario can still observe state.
    const done = await Promise.race([(fresh ? new DefaultLeafInteractor() : this).trigger(i).then(() => true), sleep(1500).then(() => false)])
    if (!done) {
      print(`[LEAFTEST] click("${name}") did not complete within 1.5 s (handler exception suspected)`)
    }
  }

  // Two real clicks on the orb back to back; returns elapsed ms between start of 1st and end of 2nd.
  async doubleClickOrb(): Promise<number> {
    const t0 = getTime()
    await this.click("Orb")
    await this.click("Orb")
    return (getTime() - t0) * 1000
  }
}

// Get past the start screen and wait for the controls: the orb waits on the start screen, then
// (here via the begin hook, so most scenarios stay short) wakes and releases the arrows. The real
// tap-to-begin flow is covered by its own scenario (dc9).
export async function waitForIntro(): Promise<void> {
  let n = 0
  while (hook().getPhase() === "Start" && !hook().isStartVisible() && n < 40) {
    await sleep(250)
    n++
  }
  if (hook().getPhase() === "Start") {
    hook().beginForTest()
  }
  n = 0
  while ((!hook().isArrowsVisible() || hook().getOrbWake() < 0.999) && n < 60) {
    await sleep(250)
    n++
  }
  if (!hook().isArrowsVisible()) {
    throw new Error("arrows never became visible after the start screen")
  }
}

export function colorStr(c: vec4): string {
  return `(${c.r.toFixed(2)},${c.g.toFixed(2)},${c.b.toFixed(2)})`
}

export async function labelText(): Promise<string> {
  const lbl = findSceneObjectByName("ChakraLabel")
  return (lbl.getChild(0).getComponent("Component.Text") as Text).text
}
