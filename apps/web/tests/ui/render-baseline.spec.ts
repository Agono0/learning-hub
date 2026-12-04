import { existsSync } from 'node:fs'
import { expect, test } from '@playwright/test'

/**
 * Pixel baselines (RV-9): a fixed set of ten routes - dashboard, review, focus,
 * planner, reading, settings, courses, tasks, notes, decks - at 1280 and 360,
 * dark and light, against the PRODUCTION build (the render job serves
 * `next start`, LH_PROD=1). Ten routes is enough to catch a token regression;
 * 258 would make every PR red for a copy change.
 *
 * Baselines live in tests/ui/__screenshots__/ and are committed. The snapshot
 * name is the relative path ['..', '__screenshots__', file] so Playwright's
 * resolver lands the PNG in that directory (the default template appends the
 * project name, so files read <route>-<width>-<theme>-chromium.png);
 * testInfo.snapshotPath resolves the exact same path for the existence check,
 * so the two can never disagree.
 *
 * A route whose baseline file is absent SKIPS, it does not fail: baselines are
 * generated once on a machine that can run the production build
 *   npm run build --workspace @learning-hub/web
 *   cd apps/web && LH_PROD=1 UI_SMOKE_PORT=3106 npx playwright test tests/ui/render-baseline.spec.ts --update-snapshots
 * and read by a person before they are committed - a baseline taken from a
 * broken screen locks the bug in (RV-9). Until the first set lands, every test
 * here reports itself skipped with the generation command as its reason.
 *
 * Theme is set the way the app sets it: localStorage 'lh-theme' before load
 * (app/layout.tsx THEME_INIT_SCRIPT toggles .dark), never a colorScheme context
 * (docs/render-verification.md: "Dark is a class, not a media query").
 */

const ROUTES: Array<[name: string, path: string]> = [
  ['dashboard', '/'],
  ['review', '/review'],
  ['focus', '/focus'],
  ['planner', '/planner'],
  ['reading', '/reading'],
  ['settings', '/settings'],
  ['courses', '/courses'],
  ['tasks', '/tasks'],
  ['notes', '/notes'],
  ['decks', '/decks'],
]
const WIDTHS: Array<[number, number]> = [
  [1280, 900],
  [360, 800],
]
const THEMES = ['dark', 'light'] as const

const GENERATE =
  'baseline not committed (RV-9 baselines unrun). Generate against a production build: ' +
  'LH_PROD=1 npx playwright test tests/ui/render-baseline.spec.ts --update-snapshots, ' +
  'then read the PNGs before committing them.'

for (const [name, route] of ROUTES) {
  for (const [width, height] of WIDTHS) {
    for (const theme of THEMES) {
      test(`${name} at ${width} in ${theme}`, async ({ page }, testInfo) => {
        const baselineName = ['..', '__screenshots__', `${name}-${width}-${theme}.png`]
        // kind 'snapshot' resolves through the same template as 'screenshot' here because
        // playwright.config.ts sets no snapshotPathTemplate/pathTemplate; the multi-segment
        // form with kind 'screenshot' is what toHaveScreenshot uses, but 1.65 types only
        // accept it for a single string name.
        const baseline = testInfo.snapshotPath(...baselineName)
        test.skip(!existsSync(baseline), GENERATE)
        await page.setViewportSize({ width, height })
        await page.addInitScript((value) => {
          localStorage.setItem('lh-theme', value)
          localStorage.setItem('lh-onboarding-dismissed', '1')
        }, theme)
        const response = await page.goto(route, { waitUntil: 'load' })
        if (!response || response.status() >= 400) {
          throw new Error(`${route} returned HTTP ${response?.status() ?? 'no response'}`)
        }
        // Same settle the sweep uses (scripts/ux-shots.mjs): let the page paint
        // before the shot. Animations are finished, not frozen mid-frame, so an
        // infinite CSS animation cannot flake the diff.
        await page.waitForTimeout(1800)
        await expect(page).toHaveScreenshot(baselineName, {
          fullPage: true,
          animations: 'disabled',
          // The threshold for a token regression; tune here, not per test.
          maxDiffPixelRatio: 0.01,
        })
      })
    }
  }
}
