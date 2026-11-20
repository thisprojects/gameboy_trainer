import { defineConfig } from '@playwright/test'

// Always runs Playwright's own Chromium, headless, so local runs and CI behave the same.
// One-time setup on a machine: `npx playwright install chromium`.
// @playwright/test is pinned to 1.60.0 (exact version) because newer releases no longer
// support macOS 13, which the local dev machine runs; 1.60 still works everywhere, CI included.
// Raise the pin when the dev machine is upgraded.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4174',
    browserName: 'chromium',
    headless: true,
    trace: 'retain-on-failure',
  },
  // Test the production build, not the dev server. This project has its own port (the Z80 trainer uses 4173) and never
  // reuses a server that is already running: that could be the other trainer, or an old build, and the tests would
  // then silently run against the wrong app. With --strictPort a busy port stops the run with a clear message.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
