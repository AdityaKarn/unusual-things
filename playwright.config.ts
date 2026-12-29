import { defineConfig, devices } from "@playwright/test";

const port = 3111;
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

/** Runs against a production build in local mode, on a throwaway database. Run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 2,
  timeout: 30_000,
  use: { baseURL: `http://localhost:${port}`, launchOptions, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 }, launchOptions } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions } },
  ],
  webServer: {
    command: `rm -rf test-results/archive && npx next start -p ${port}`,
    url: `http://localhost:${port}/robots.txt`,
    env: {
      INDEX_LOCAL_MODE: "1", LOCAL_ARCHIVE_DIR: "test-results/archive", LOCAL_ADMIN_PASSWORD: "test-password",
      SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "", NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    },
  },
});
