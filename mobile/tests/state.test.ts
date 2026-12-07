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

test("a second full run after finished starts clean", () => {
  const s = new HealerState();
  toTimerSet(s, 5);
  s.start(300, 0);
  s.tick(0.016, 400000);
  assert.equal(s.phase, "Finished");
  s.returnToPicked();
  assert.equal(s.phase, "Picked");
  assert.equal(s.openTimerPanel(), true);
  assert.equal(s.selectMinutes(10), true);
  assert.equal(s.confirm(), true);
  assert.equal(s.start(600, 500000), true);
  assert.equal(s.phase, "Running");
  assert.equal(s.elapsedSec, 0);
  assert.equal(s.tick(0, 500000), 1);
  assert.equal(s.elapsedSec, 0);
});

test("tick without a clock reading accumulates frame time and finishes", () => {
  const s = new HealerState();
  toTimerSet(s);
  s.start(10, 1000);
  let f = s.tick(4);
  assert.equal(s.elapsedSec, 4);
  assert.ok(Math.abs(f - 0.6) < 1e-9);
  assert.equal(s.phase, "Running");
  s.tick(4);
  assert.equal(s.phase, "Running");
  assert.equal(s.tick(3), 0);
  assert.equal(s.phase, "Finished");
});
