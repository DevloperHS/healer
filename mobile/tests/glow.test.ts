import { test } from "node:test";
import assert from "node:assert/strict";
import { GLOW, DEFAULT_GLOW } from "../HealerMobile/Assets/Scripts/logic/HealerGlow.ts";

test("default is med", () => {
  assert.equal(DEFAULT_GLOW, "med");
});

test("every setting grows from low to med to high", () => {
  for (const key of ["sceneBrightness", "haloScale", "orbAlpha"] as const) {
    assert.ok(GLOW.low[key] < GLOW.med[key], key + " low < med");
    assert.ok(GLOW.med[key] < GLOW.high[key], key + " med < high");
  }
});

test("values stay in a safe range", () => {
  for (const level of ["low", "med", "high"] as const) {
    const g = GLOW[level];
    assert.ok(g.sceneBrightness > 0 && g.sceneBrightness <= 1.5);
    assert.ok(g.haloScale > 0 && g.haloScale <= 1.5);
    assert.ok(g.orbAlpha > 0 && g.orbAlpha <= 1);
  }
});
