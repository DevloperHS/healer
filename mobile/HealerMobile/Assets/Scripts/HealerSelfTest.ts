@component
export class HealerSelfTest extends BaseScriptComponent {
  @input autoRun: boolean = false;

  onAwake() {
    if (!this.autoRun) return;
    // global.healerTest is installed in HealerMobileMain's OnStartEvent, so wait until after start.
    const ev = this.createEvent("DelayedCallbackEvent");
    ev.bind(() => this.run());
    ev.reset(1.0);
  }

  private check(name: string, ok: boolean, why: string) {
    print("[HEALER-TEST] " + (ok ? "PASSED " + name : "FAILED " + name + ": " + why));
  }

  private run() {
    const h = (global as any).healerTest;
    if (!h) {
      print("[HEALER-TEST] FAILED hook: global.healerTest missing");
      return;
    }
    const s = h.state;
    this.check("starts on start screen", s.phase === "Start", "phase " + s.phase);
    h.tap();
    this.check("tap wakes the orb", s.phase === "ChakraPicking", "phase " + s.phase);
    for (let i = 0; i < 7; i++) h.swipe("left");
    this.check("seven swipes wrap to the same chakra", s.chakraIndex === 0, "index " + s.chakraIndex);
    h.tap();
    this.check("tap picks", s.phase === "Picked", "phase " + s.phase);
    h.tap();
    this.check("tap opens the timer", s.phase === "TimerPanelOpen", "phase " + s.phase);
    h.pickMinutes(5);
    this.check("5 minutes selected", s.selectedMinutes === 5, "selected " + s.selectedMinutes);
    s.confirm();
    this.check("tick confirms", s.phase === "TimerSet" && s.confirmedMinutes === 5, "phase " + s.phase);
    h.doubleTap();
    this.check("double tap begins", s.phase === "Running" && s.durationSec === 300, "phase " + s.phase + " duration " + s.durationSec);
    h.setClockSkewMs(301000);
    const wait = this.createEvent("DelayedCallbackEvent");
    wait.bind(() => {
      this.check("session finishes on the real clock", s.phase === "Finished", "phase " + s.phase);
      h.setClockSkewMs(0);
    });
    wait.reset(0.5);
  }
}
