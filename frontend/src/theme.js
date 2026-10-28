export const THEME_KEY = "ori_theme";

export function readStoredTheme(storage = typeof localStorage === "undefined" ? null : localStorage) {
  try {
    const value = storage?.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

export function systemPrefersDark(win = typeof window === "undefined" ? null : window) {
  return Boolean(win?.matchMedia?.("(prefers-color-scheme: dark)")?.matches);
}

export function resolveTheme(stored, prefersDark) {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

export function nextTheme(theme) {
  return theme === "dark" ? "light" : "dark";
}

export function applyTheme(theme, root = typeof document === "undefined" ? null : document.documentElement) {
  if (!root) return theme;
  root.dataset.theme = theme;
  if (root.style) root.style.colorScheme = theme;
  const meta = root.ownerDocument?.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#071614" : "#f3f7f6");
  return theme;
}

export function persistTheme(theme, storage = typeof localStorage === "undefined" ? null : localStorage) {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    /* private mode */
  }
  return theme;
}

export function initTheme(opts = {}) {
  const stored = readStoredTheme(opts.storage);
  const theme = resolveTheme(stored, opts.prefersDark ?? systemPrefersDark(opts.window));
  applyTheme(theme, opts.root);
  return theme;
}

export function cycleTheme(theme, opts = {}) {
  const next = nextTheme(theme);
  persistTheme(next, opts.storage);
  applyTheme(next, opts.root);
  return next;
}
