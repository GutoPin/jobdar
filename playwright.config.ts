import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  // not *.test.ts, which belongs to vitest
  testMatch: "**/*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
});
