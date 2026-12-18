let csrfToken;
export function setCsrf(value) {
  csrfToken = value;
}

export async function api(path, body, { publicRoute = false, signal, method = body ? "POST" : "GET", list = false, headers: extra = {} } = {}) {
  const headers = { ...extra };
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    if (csrfToken && !publicRoute) headers["X-CSRF-Token"] = csrfToken;
  }
  let response;
  try {
    response = await fetch("/api" + path, {
    method, credentials: "same-origin", signal: signal ?? AbortSignal.timeout(30000), headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Connection interrupted. Check your connection and try again.");
  }
  if (response.status === 204) return;
  if (response.status === 401 && !publicRoute) {
    window.dispatchEvent(new Event("session-expired"));
  }
  let result;
  try { result = await response.json(); }
  catch { throw new Error("The server response was incomplete. Please retry."); }
  if (!response.ok) {
    const error = result.error ?? {};
    throw Object.assign(new Error(error.message || "Request failed."), error, { status: response.status });
  }
  return list ? result : result.data;
}
