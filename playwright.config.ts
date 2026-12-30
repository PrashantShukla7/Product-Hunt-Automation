import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // One worker keeps traffic to the live site low.
  workers: 1,
  // In CI, "github" also shows each error on the run's summary page.
  reporter: [["list"], ["html", { open: "never" }], ...(isCI ? [["github"] as const] : [])],
  use: {
    baseURL: "https://www.producthunt.com",
    testIdAttribute: "data-test",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
