/**
 * Central environment entrypoints.
 *
 * - `getPublicEnv()` — NEXT_PUBLIC_* (Edge-safe, client-safe)
 * - `getServerEnv()` — public + SUPABASE_SERVICE_ROLE_KEY (server / Node only)
 * - Flags — production-dangerous overrides (see docs/ENV.md)
 */
export { getPublicEnv, type PublicEnv } from "./publicEnv";
export { getServerEnv, ensureServerEnvLoaded, type ServerEnv } from "./serverEnv";
export { isAllowDevTestRoutes, isAllowAdminMaintenance } from "./flags";
