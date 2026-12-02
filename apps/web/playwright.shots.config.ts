import { defineConfig } from '@playwright/test'

/**
 * Screenshot lane for visual checks. Reuses the smoke suite's ephemeral server
 * (tests/ui/setup/with-test-server.mjs) so the app boots the same way it does for
 * `npm run test:ui`, then drives the real Chromium against it.
 */
export default defineConfig({
  testDir: './tests/ui',
  testMatch: '**/reader-tools-shots.spec.ts',
  workers: 1,
  fullyParallel: false,
  timeout: 600_000,
  reporter: [['list']],
  use: {
    channel: 'chrome',
    baseURL: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}`,
    launchOptions: { args: ['--no-proxy-server', '--no-sandbox'] },
    serviceWorkers: 'block',
  },
  projects: [{ name: 'shots' }],
  webServer: {
    command: 'node tests/ui/setup/with-test-server.mjs',
    url: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}`,
    reuseExistingServer: true,
    timeout: 600_000,
  },
})
