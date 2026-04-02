import { NextResponse } from "next/server";

/**
 * Dev/test UI routes (`/test-*`): off in production unless explicitly enabled.
 * Set `ALLOW_DEV_TEST_ROUTES=true` on the server (e.g. staging) to expose them.
 */
export function isDevTestRoutesAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_DEV_TEST_ROUTES === "true";
}

/**
 * Dangerous maintenance / bootstrap APIs: in production, require explicit opt-in.
 * Development: allowed (subject to per-route role checks).
 */
export function isAdminMaintenanceAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_ADMIN_MAINTENANCE === "true";
}

/**
 * Use at the start of maintenance API handlers (after imports).
 * Returns a 403 JSON response when maintenance endpoints must not run in this environment.
 */
export function guardAdminMaintenanceOrNull(): NextResponse | null {
  if (!isAdminMaintenanceAllowed()) {
    return NextResponse.json(
      {
        error: "Maintenance endpoints are disabled in this environment",
        code: "MAINTENANCE_DISABLED",
      },
      { status: 403 }
    );
  }
  return null;
}
