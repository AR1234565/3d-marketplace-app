/**
 * Production-dangerous toggles (see docs/ENV.md and .env.example).
 * Centralized here so route guards and docs stay aligned.
 */
export function isAllowDevTestRoutes(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_DEV_TEST_ROUTES === "true";
}

export function isAllowAdminMaintenance(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_ADMIN_MAINTENANCE === "true";
}
