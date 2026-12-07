import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAKRAS } from "../HealerMobile/Assets/Scripts/logic/HealerChakras.ts";

test("there are seven chakras, Root to Crown", () => {
  assert.equal(CHAKRAS.length, 7);
  assert.equal(CHAKRAS[0].english, "Root");
  assert.equal(CHAKRAS[6].english, "Crown");
});

test("labels use the two-line format", () => {
  assert.equal(CHAKRAS[0].label, "Root Chakra\n(Muladhara)");
  assert.equal(CHAKRAS[2].label, "Solar Plexus Chakra\n(Manipura)");
});

test("chants run LAM VAM RAM YAM HAM OM AUM", () => {
  assert.deepEqual(CHAKRAS.map(c => c.chant), ["LAM", "VAM", "RAM", "YAM", "HAM", "OM", "AUM"]);
});

test("colours are valid and soft, never fully saturated", () => {
  for (const c of CHAKRAS) {
    for (const v of c.rgb) assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.min(...c.rgb) >= 0.3, c.english + " should stay pastel");
  }
});

test("every chakra names its own audio file", () => {
  const files = new Set(CHAKRAS.map(c => c.audioFile));
  assert.equal(files.size, 7);
  for (const f of files) assert.match(f, /^Chakra\d.*\.mp3$/);
});
