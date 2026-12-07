import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerTapDetector } from "../HealerMobile/Assets/Scripts/logic/HealerTapDetector.ts";

test("immediate single tap returns single and arms a double", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(10, true), "single");
  assert.equal(d.registerTap(10.3, true), "double");
});

test("a second tap after the window is a new single", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(10, true), "single");
  assert.equal(d.registerTap(10.8, true), "single");
});

test("deferred tap is pending and fires after the window", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(5, false), "pending");
  assert.equal(d.hasPending(), true);
  assert.equal(d.update(5.4), false);
  assert.equal(d.update(5.5), true);
  assert.equal(d.hasPending(), false);
});

test("a second tap cancels a pending tap and is a double", () => {
  const d = new HealerTapDetector(0.5);
  assert.equal(d.registerTap(5, false), "pending");
  assert.equal(d.registerTap(5.2, false), "double");
  assert.equal(d.hasPending(), false);
  assert.equal(d.update(6), false);
});

test("cancel clears pending and armed taps", () => {
  const d = new HealerTapDetector(0.5);
  d.registerTap(1, false);
  d.cancel();
  assert.equal(d.hasPending(), false);
  assert.equal(d.registerTap(1.1, true), "single");
});
