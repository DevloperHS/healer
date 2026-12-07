require("LensStudio:InternetModule")

import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {FocusOrbDC1Arrows} from "./FocusOrbDC1Arrows"
import {FocusOrbDC1HandPinch} from "./FocusOrbDC1HandPinch"
import {FocusOrbDC2PickAndPanel} from "./FocusOrbDC2PickAndPanel"
import {FocusOrbDC3TimerRun} from "./FocusOrbDC3TimerRun"
import {FocusOrbDC4NoTimer} from "./FocusOrbDC4NoTimer"
import {FocusOrbDC5Finish} from "./FocusOrbDC5Finish"
import {FocusOrbDC6RealTimeAndAudio} from "./FocusOrbDC6RealTimeAndAudio"
import {FocusOrbDC7DimAndGlow} from "./FocusOrbDC7DimAndGlow"
import {FocusOrbDC8AllTimersRealLength} from "./FocusOrbDC8AllTimersRealLength"
import {FocusOrbDC9StartScreen} from "./FocusOrbDC9StartScreen"
import {FocusOrbDC10SmoothWake} from "./FocusOrbDC10SmoothWake"
import {FocusOrbDC11RealClockSoak} from "./FocusOrbDC11RealClockSoak"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "dc1-arrows", typename: FocusOrbDC1Arrows.getTypeName()},
    {id: "dc1b-arrows-hand-pinch", typename: FocusOrbDC1HandPinch.getTypeName()},
    {id: "dc2-pick-and-timer-panel", typename: FocusOrbDC2PickAndPanel.getTypeName()},
    {id: "dc3-timer-run-progress", typename: FocusOrbDC3TimerRun.getTypeName()},
    {id: "dc4-double-tap-no-timer", typename: FocusOrbDC4NoTimer.getTypeName()},
    {id: "dc5-finish-confetti-clap", typename: FocusOrbDC5Finish.getTypeName()},
    {id: "dc6-real-5min-chant-preview", typename: FocusOrbDC6RealTimeAndAudio.getTypeName()},
    {id: "dc7-dim-progress-and-glow", typename: FocusOrbDC7DimAndGlow.getTypeName()},
    {id: "dc8-all-timers-real-length", typename: FocusOrbDC8AllTimersRealLength.getTypeName()},
    {id: "dc9-start-screen", typename: FocusOrbDC9StartScreen.getTypeName()},
    {id: "dc10-smooth-wake", typename: FocusOrbDC10SmoothWake.getTypeName()},
    {id: "dc11-real-clock-soak", typename: FocusOrbDC11RealClockSoak.getTypeName()},
  ]
}
