import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Vitest 4 no longer excludes dist/ by default; limit to src so we don't run compiled tests
    dir: "src",
    // Exclude integration tests from default run (they need DB; run via test:integration)
    exclude: ["**/*.integration.test.ts"],
  },
});
