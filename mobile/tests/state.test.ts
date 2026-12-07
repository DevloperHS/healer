import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerState } from "../HealerMobile/Assets/Scripts/logic/HealerState.ts";

function toTimerSet(s: HealerState, minutes = 5) {
  s.begin(); s.pick(); s.openTimerPanel(); s.selectMinutes(minutes); s.confirm();
}

test("starts on the start screen and begin moves to picking", () => {
  const s = new HealerState();
  assert.equal(s.phase, "Start");
  assert.equal(s.begin(), true);
  assert.equal(s.phase, "ChakraPicking");
  assert.equal(s.begin(), false);
});

test("next and prev wrap around seven chakras and notify", () => {
  const s = new HealerState(7);
  s.begin();
  const seen: number[] = [];
  s.addChakraListener(i => seen.push(i));
  s.prev();
  assert.equal(s.chakraIndex, 6);
  s.next();
  assert.equal(s.chakraIndex, 0);
  assert.deepEqual(seen, [6, 0]);
});

test("next is ignored outside chakra picking", () => {
  const s = new HealerState();
  assert.equal(s.next(), false);
  assert.equal(s.chakraIndex, 0);
});

test("full path to timer set", () => {
  const s = new HealerState();
  toTimerSet(s, 25);
  assert.equal(s.phase, "TimerSet");
  assert.equal(s.confirmedMinutes, 25);
});

test("confirm needs a selected length", () => {
  const s = new HealerState();
  s.begin(); s.pick(); s.openTimerPanel();
  assert.equal(s.confirm(), false);
  assert.equal(s.phase, "TimerPanelOpen");
});

test("start only works from timer set", () => {
  const s = new HealerState();
  s.begin();
  assert.equal(s.start(300, 1000), false);
  toTimerSet(s);
  assert.equal(s.start(300, 1000), true);
  assert.equal(s.phase, "Running");
});

test("elapsed time follows the real clock, not frame time", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(100, 1000);
  s.tick(0.016, 1000 + 25000);
  assert.ok(Math.abs(s.getFraction() - 0.75) < 1e-9);
  s.tick(0.016, 1000 + 20000);
  assert.ok(Math.abs(s.getFraction() - 0.75) < 1e-9, "elapsed never goes backwards");
});

test("session finishes when the real time has passed", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(100, 1000);
  const seen: string[] = [];
  s.addPhaseListener(p => seen.push(p));
  assert.equal(s.tick(0.016, 1000 + 100000), 0);
  assert.equal(s.phase, "Finished");
  assert.deepEqual(seen, ["Finished"]);
});

test("returning after a long pause finishes at once", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(300, 5000);
  s.tick(0.016, 5000 + 3600000);
  assert.equal(s.phase, "Finished");
});

test("a clock that goes backward ends the session", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(300, 5000);
  s.tick(0.016, 4000);
  assert.equal(s.phase, "Finished");
});

test("finished returns to picked and clears the timer", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(1, 0);
  s.tick(0.016, 5000);
  s.returnToPicked();
  assert.equal(s.phase, "Picked");
  assert.equal(s.confirmedMinutes, null);
});
