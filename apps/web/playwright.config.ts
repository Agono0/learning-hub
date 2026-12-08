import path from 'node:path'
import { defineConfig } from '@playwright/test'

/**
 * Browser-level smoke suite. Complements the API/CLI/MCP e2e tiers in
 * tests/e2e/ — this one drives real Chromium against `next dev` booted on an
 * isolated DB clone (see tests/ui/setup/with-test-server.mjs).
 *
 * Run: npm run test:ui   (from apps/web)
 * Shard: npm run test:ui -- --shard=1/3 with UI_SMOKE_PORT=3100|3101|3102 per shard. Each shard
 * boots its own server on its own port and DB clone, so shards never share state. Specs inside
 * one file stay ordered (workers: 1, fullyParallel: false keeps a file on one shard).
 */
export default defineConfig({
  testDir: './tests/ui',
  // These fixtures intentionally return 404 in production. A dedicated dev lane
  // executes their behavior tests; production has explicit unavailability checks.
  testIgnore:
    process.env.LH_PROD === '1'
      ? ['**/accessibility-controls.spec.ts', '**/accessibility-overlays.spec.ts']
      : ['**/accessibility-fixture-production.spec.ts'],
  // The dev server compiles a route on its first hit, which on this repo is 9-10 seconds for the
  // pages API; `warm-routes.ts` pays that once, after the server is up and before any spec runs.
  globalSetup: './tests/ui/setup/warm-routes.ts',
  // One worker: the suite shares one server + DB clone, so tests must run in order.
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  // CI: fail on a committed test.only, annotate PRs, and keep the list output.
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: {
    // Dev machines often run a system proxy (VirtualBox/VPN adapters). Without
    // this, Chromium proxies same-origin fetches to it and every client query
    // hangs — the app looks permanently "loading".
    launchOptions: { args: ['--no-proxy-server'] },
    baseURL: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}`,
    // The M18 offline service worker would cache the app shell mid-test and
    // make assertions flaky — block it for determinism.
    serviceWorkers: 'block',
    // The smoke server pairs an owner through the real pairing code and writes this file.
    storageState: path.join(
      __dirname,
      '../../data/test-dbs',
      `ui-owner-${process.env.UI_SMOKE_PORT ?? 3100}.json`,
    ),
    // A failed test keeps its trace (test-results/<test>/trace.zip), which the CI failure
    // artifact step already uploads, so a flaky UI failure can be replayed step by step.
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/ui/setup/with-test-server.mjs',
    url: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
})
