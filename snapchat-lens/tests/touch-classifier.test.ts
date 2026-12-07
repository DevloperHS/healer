import { test } from "node:test";
import assert from "node:assert/strict";
import { HealerTouchClassifier } from "../HealerMobile/Assets/Scripts/logic/HealerTouchClassifier.ts";

test("a short still touch is a tap", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.51, 0.5, 1.1), "tap");
});

test("a long press is not a tap", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 2.0), "none");
});

test("a fast leftward drag is swipe left", () => {
  const c = new HealerTouchClassifier();
  c.start(0.8, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.52, 1.2), "swipeLeft");
});

test("a fast rightward drag is swipe right", () => {
  const c = new HealerTouchClassifier();
  c.start(0.2, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 1.2), "swipeRight");
});

test("a slow drag is not a swipe", () => {
  const c = new HealerTouchClassifier();
  c.start(0.8, 0.5, 1.0);
  assert.equal(c.end(0.5, 0.5, 1.9), "none");
});

test("a mostly vertical drag is not a swipe", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.2, 1.0);
  assert.equal(c.end(0.3, 0.8, 1.2), "none");
});

test("a short drag between tap and swipe size is nothing", () => {
  const c = new HealerTouchClassifier();
  c.start(0.5, 0.5, 1.0);
  assert.equal(c.end(0.58, 0.5, 1.1), "none");
});

test("end without start is nothing", () => {
  const c = new HealerTouchClassifier();
  assert.equal(c.end(0.5, 0.5, 1), "none");
});
