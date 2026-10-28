import test from "node:test";
import assert from "node:assert/strict";

function billed(seats, annual) {
  const n = Math.min(30, Math.max(5, Number(seats) || 5));
  const monthly = n * 12;
  const yearly = Math.round(n * 115.2 * 100) / 100;
  return annual ? yearly : monthly;
}

test("five seats monthly is 60", () => {
  assert.equal(billed(5, false), 60);
});

test("five seats annual is 576", () => {
  assert.equal(billed(5, true), 576);
});

test("clamps seats", () => {
  assert.equal(billed(1, false), 60);
  assert.equal(billed(99, false), 360);
});
