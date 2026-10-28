import test from "node:test";
import assert from "node:assert/strict";
import {
  applyTheme,
  cycleTheme,
  initTheme,
  nextTheme,
  persistTheme,
  readStoredTheme,
  resolveTheme,
  THEME_KEY,
} from "./theme.js";

test("resolveTheme prefers stored light or dark over system", () => {
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme("light", true), "light");
});

test("resolveTheme follows system when nothing stored", () => {
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme(null, false), "light");
  assert.equal(resolveTheme("system", true), "dark");
});

test("nextTheme toggles light and dark", () => {
  assert.equal(nextTheme("light"), "dark");
  assert.equal(nextTheme("dark"), "light");
});

test("readStoredTheme only accepts light or dark", () => {
  const store = {
    getItem(key) {
      assert.equal(key, THEME_KEY);
      return "nope";
    },
  };
  assert.equal(readStoredTheme(store), null);
  assert.equal(readStoredTheme({ getItem: () => "dark" }), "dark");
  assert.equal(readStoredTheme({ getItem: () => "light" }), "light");
});

test("applyTheme sets data-theme and color-scheme", () => {
  const root = { dataset: {}, style: {} };
  applyTheme("dark", root);
  assert.equal(root.dataset.theme, "dark");
  assert.equal(root.style.colorScheme, "dark");
});

test("applyTheme updates theme-color meta", () => {
  const meta = {
    content: "",
    setAttribute(name, value) {
      if (name === "content") this.content = value;
    },
  };
  const root = {
    dataset: {},
    style: {},
    ownerDocument: { querySelector: () => meta },
  };
  applyTheme("dark", root);
  assert.equal(meta.content, "#071614");
  applyTheme("light", root);
  assert.equal(meta.content, "#f3f7f6");
});

test("persistTheme writes light or dark to storage", () => {
  const store = new Map();
  persistTheme("dark", {
    setItem(key, value) {
      store.set(key, value);
    },
  });
  assert.equal(store.get(THEME_KEY), "dark");
});

test("initTheme uses stored value then applies it", () => {
  const root = { dataset: {}, style: {} };
  const theme = initTheme({
    storage: { getItem: () => "dark" },
    prefersDark: false,
    root,
  });
  assert.equal(theme, "dark");
  assert.equal(root.dataset.theme, "dark");
});

test("initTheme follows system when nothing is stored", () => {
  const root = { dataset: {}, style: {} };
  const theme = initTheme({
    storage: { getItem: () => null },
    prefersDark: true,
    root,
  });
  assert.equal(theme, "dark");
  assert.equal(root.dataset.theme, "dark");
});

test("cycleTheme toggles, persists, and applies", () => {
  const store = new Map();
  const root = { dataset: {}, style: {} };
  const storage = {
    getItem(key) {
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
  };
  const next = cycleTheme("light", { storage, root });
  assert.equal(next, "dark");
  assert.equal(store.get(THEME_KEY), "dark");
  assert.equal(root.dataset.theme, "dark");
  assert.equal(root.style.colorScheme, "dark");
});
