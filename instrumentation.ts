/**
 * Server runtime hook — validates required server env on Node.js process start.
 * See https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureServerEnvLoaded } = await import("@/lib/env/serverEnv");
    ensureServerEnvLoaded();
  }
}
