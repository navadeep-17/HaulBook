let csrfToken;
export function setCsrf(value) {
  csrfToken = value;
}

export async function api(path, body, { publicRoute = false, signal } = {}) {
  const headers = {};
  if (body) {
    headers["Content-Type"] = "application/json";
    if (csrfToken && !publicRoute) headers["X-CSRF-Token"] = csrfToken;
  }
  const response = await fetch("/api" + path, {
    method: body ? "POST" : "GET", credentials: "same-origin", signal, headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return;
  if (response.status === 401 && !publicRoute) {
    window.dispatchEvent(new Event("session-expired"));
  }
  const result = await response.json();
  if (!response.ok) {
    const error = result.error ?? {};
    throw Object.assign(new Error(error.message || "Request failed."), error, { status: response.status });
  }
  return result.data;
}
