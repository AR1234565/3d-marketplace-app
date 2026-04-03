import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts", "lib/**/*.smoke.test.ts"],
    // Match CI/build placeholders so modules that validate env (e.g. supabaseAdmin) can load.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "vitest-placeholder-anon",
      SUPABASE_SERVICE_ROLE_KEY: "vitest-placeholder-service-role",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
    },
  },
});
