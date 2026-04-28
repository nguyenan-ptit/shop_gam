// Simple API helper for connecting FE <-> BE.
// Usage:
//   window.__APP_CONFIG__ = { API_BASE_URL: "http://localhost:3000" };
//   const res = await api.get("/accounts");
(() => {
  const DEFAULT_TIMEOUT_MS = 15000;

  function getBaseUrl() {
    const fromConfig = globalThis.__APP_CONFIG__ && globalThis.__APP_CONFIG__.API_BASE_URL;
    const fromStorage = (() => {
      try {
        return localStorage.getItem("API_BASE_URL");
      } catch {
        return null;
      }
    })();
    return (fromConfig || fromStorage || "").replace(/\/+$/, "");
  }

  function getAuthToken() {
    try {
      return localStorage.getItem("auth_token");
    } catch {
      return null;
    }
  }

  async function request(method, path, { query, body, headers, timeoutMs } = {}) {
    const baseUrl = getBaseUrl();
    if (!baseUrl) {
      const err = new Error("Missing API_BASE_URL. Set window.__APP_CONFIG__.API_BASE_URL or localStorage.API_BASE_URL.");
      err.code = "NO_BASE_URL";
      throw err;
    }

    const url = new URL(baseUrl + path);
    if (query && typeof query === "object") {
      Object.entries(query).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        url.searchParams.set(key, String(value));
      });
    }

    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs || DEFAULT_TIMEOUT_MS);

    const finalHeaders = new Headers(headers || {});
    finalHeaders.set("Accept", "application/json");
    if (body !== undefined) finalHeaders.set("Content-Type", "application/json");

    const token = getAuthToken();
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);

    const credentialsMode =
      (globalThis.__APP_CONFIG__ && globalThis.__APP_CONFIG__.API_CREDENTIALS) || "omit";

    try {
      const resp = await fetch(url.toString(), {
        method,
        headers: finalHeaders,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
        credentials: credentialsMode,
      });

      const contentType = resp.headers.get("content-type") || "";
      const isJson = contentType.includes("application/json");
      const payload = isJson ? await resp.json().catch(() => null) : await resp.text().catch(() => "");

      if (!resp.ok) {
        const err = new Error(
          (payload && payload.message) ||
            `Request failed: ${method} ${path} (${resp.status})`
        );
        err.status = resp.status;
        err.payload = payload;
        throw err;
      }

      return payload;
    } finally {
      clearTimeout(id);
    }
  }

  globalThis.api = {
    getBaseUrl,
    request,
    get: (path, opts) => request("GET", path, opts),
    post: (path, opts) => request("POST", path, opts),
    put: (path, opts) => request("PUT", path, opts),
    del: (path, opts) => request("DELETE", path, opts),
  };
})();
