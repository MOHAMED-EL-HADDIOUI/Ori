import test from "node:test";
import assert from "node:assert/strict";
import { quote } from "../lib/pricing.js";

test("monthly five seats is $60", () => {
  const q = quote({ seats: 5, annual: false });
  assert.equal(q.monthlyTotal, 60);
  assert.equal(q.billed, 60);
});

test("monthly thirty seats is $360", () => {
  const q = quote({ seats: 30, annual: false });
  assert.equal(q.monthlyTotal, 360);
});

test("annual five seats is $576", () => {
  const q = quote({ seats: 5, annual: true });
  assert.equal(q.pricePerUserYear, 115.2);
  assert.equal(q.annualTotal, 576);
  assert.equal(q.billed, 576);
});

test("annual thirty seats is $3456", () => {
  const q = quote({ seats: 30, annual: true });
  assert.equal(q.annualTotal, 3456);
});

test("clamps below min and above max", () => {
  assert.equal(quote({ seats: 1 }).seats, 5);
  assert.equal(quote({ seats: 99 }).seats, 30);
});
