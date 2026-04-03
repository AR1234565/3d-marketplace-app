// authedFetch.ts
import { supabaseClient } from "@/lib/supabaseClient";
import { createLogger } from "@/lib/logger";

const log = createLogger("authedFetch");

function safeRequestTarget(input: RequestInfo | URL): string {
  try {
    if (typeof input === "string") {
      if (input.startsWith("http://") || input.startsWith("https://")) {
        return new URL(input).pathname;
      }
      return input.split("?")[0] || input;
    }
    if (input instanceof URL) return input.pathname;
    return "request";
  } catch {
    return "request";
  }
}

/**
 * Fetch helper that always:
 *  - includes cookies (so server routes using createRouteHandlerClient can read session)
 *  - attaches Authorization: Bearer <access_token> if a Supabase session exists
 *  - sets Content-Type: application/json when body is a plain object (not FormData/Blob)
 *  - preserves FormData and Blob uploads without modification
 */
export async function authedFetch(
  input: RequestInfo | URL,
  init: RequestInit & { jsonBody?: unknown } = {}
) {
  const headers = new Headers(init.headers || {});

  // If caller passed a plain object via jsonBody, serialize it and set JSON headers
  let body = init.body;
  if (init.jsonBody !== undefined) {
    // Only set Content-Type if not already set and not FormData/Blob
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(init.jsonBody);
  } else if (body && typeof body === "object" && !(body instanceof FormData) && !(body instanceof Blob)) {
    // Convenience: if a plain object was put directly in `body`, stringify it
    // Only set Content-Type if not already set and not FormData/Blob
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(body);
  }

  // Try to attach a Bearer token (harmless if no session yet)
  try {
    const { data } = await supabaseClient.auth.getSession();
    const token = data.session?.access_token;
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  } catch (error) {
    log.warn("session_unavailable", {
      path: safeRequestTarget(input),
      err: error instanceof Error ? error.message : "unknown",
    });
  }

  return fetch(input, {
    ...init,
    body,
    headers,
    // Critical: send sb-* cookies so server routes can read the session
    credentials: "include",
    // Avoid caching API responses by default
    cache: init.cache ?? "no-store",
  });
}
