// authedFetch.ts
import { supabaseClient } from "@/lib/supabaseClient";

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
    console.log('authedFetch - Serializing jsonBody:', init.jsonBody, '→', body);
  } else if (body && typeof body === "object" && !(body instanceof FormData) && !(body instanceof Blob)) {
    // Convenience: if a plain object was put directly in `body`, stringify it
    // Only set Content-Type if not already set and not FormData/Blob
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    body = JSON.stringify(body);
    console.log('authedFetch - Serializing body:', body);
  }
  
  // Log FormData/Blob handling for debugging
  if (body instanceof FormData) {
    console.log('authedFetch - FormData detected, preserving multipart/form-data');
  } else if (body instanceof Blob) {
    console.log('authedFetch - Blob detected, preserving original content-type');
  }

  // Try to attach a Bearer token (harmless if no session yet)
  try {
    const { data } = await supabaseClient.auth.getSession();
    const token = data.session?.access_token;
    console.log('authedFetch - Session check:', { 
      hasSession: !!data.session, 
      hasToken: !!token,
      tokenLength: token?.length,
      url: input
    });
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
      console.log('authedFetch - Added Bearer token for:', input);
    } else {
      console.log('authedFetch - No token available for:', input);
    }
  } catch (error) {
    console.log('authedFetch - Session error:', error, 'for URL:', input);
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
