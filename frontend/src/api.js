function csrfFromCookie() {
  const m = document.cookie.match(/(?:^|; )ori_csrf=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : "";
}

let csrfReady = null;

export async function ensureCsrf() {
  if (csrfFromCookie()) return csrfFromCookie();
  if (!csrfReady) {
    csrfReady = fetch("/api/csrf", { credentials: "include" })
      .then((r) => r.json().catch(() => null))
      .finally(() => {
        csrfReady = null;
      });
  }
  await csrfReady;
  return csrfFromCookie();
}

const headers = () => {
  const token = localStorage.getItem("ori_token") || "";
  const h = { "Content-Type": "application/json" };
  if (token) h["x-ori-session"] = token;
  const csrf = csrfFromCookie();
  if (csrf) h["x-ori-csrf"] = csrf;
  return h;
};

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(path, opts = {}) {
  const method = (opts.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && !csrfFromCookie()) {
    await ensureCsrf();
  }
  let res;
  try {
    res = await fetch(path, {
      credentials: "include",
      ...opts,
      headers: { ...headers(), ...(opts.headers || {}) },
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError(0, "network", e.message || "Network error");
  }
  const body = await res.json().catch(() => ({ success: false, error: { code: "parse", message: "Bad response" } }));
  if (!res.ok || body.success === false) {
    const err = body.error || { code: "error", message: "Request failed" };
    throw new ApiError(res.status, err.code, err.message);
  }
  return body.data;
}

export const get = (path, opts) => api(path, opts);
export const post = (path, data, opts = {}) =>
  api(path, { method: "POST", body: JSON.stringify(data || {}), ...opts });
