import test from "node:test";
import assert from "node:assert/strict";
import { isSensitiveQuery, redactText } from "../lib/redact.js";

test("redacts wifi passwords", () => {
  const { text, redacted } = redactText("Wifi password: hunter2-extra");
  assert.equal(redacted, true);
  assert.equal(text.includes("hunter2"), false);
});

test("redacts AWS keys", () => {
  const { text } = redactText("key AKIAIOSFODNN7EXAMPLE extra");
  assert.equal(text.includes("AKIAIOSFODNN7EXAMPLE"), false);
});

test("leaves ordinary handbook text", () => {
  const { redacted, text } = redactText("PTO is unlimited, expect 15 days.");
  assert.equal(redacted, false);
  assert.equal(text.includes("PTO"), true);
});

test("sensitive queries are flagged", () => {
  assert.equal(isSensitiveQuery("wifi password"), true);
  assert.equal(isSensitiveQuery("onboarding doc"), false);
});

test("false positive: password policy handbook is not redacted as a secret value", () => {
  const { redacted, text } = redactText("Require a strong password for Google SSO. See the handbook.");
  assert.equal(redacted, false);
  assert.equal(text.includes("handbook"), true);
});
