import test from "node:test";
import assert from "node:assert/strict";

function progress(steps) {
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, pct: (done / steps.length) * 100 };
}

test("setup progress counts completed steps", () => {
  const p = progress([
    { id: "workspace", done: true },
    { id: "connect", done: true },
    { id: "index", done: true },
    { id: "test", done: false },
  ]);
  assert.equal(p.done, 3);
  assert.equal(p.total, 4);
  assert.equal(p.pct, 75);
});
