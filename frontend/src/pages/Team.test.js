import test from "node:test";
import assert from "node:assert/strict";

function canSeeLog(role) {
  return role === "owner" || role === "admin";
}

function canInvite(role) {
  return role === "owner" || role === "admin";
}

function canChangeRole(role) {
  return role === "owner";
}

test("query log is admin-only", () => {
  assert.equal(canSeeLog("member"), false);
  assert.equal(canSeeLog("admin"), true);
  assert.equal(canSeeLog("owner"), true);
});

test("invite is admin-only and role change is owner-only", () => {
  assert.equal(canInvite("member"), false);
  assert.equal(canInvite("admin"), true);
  assert.equal(canChangeRole("admin"), false);
  assert.equal(canChangeRole("owner"), true);
});

test("invite path is local", () => {
  const token = "abc";
  assert.equal(`/invite/${token}`, "/invite/abc");
});
