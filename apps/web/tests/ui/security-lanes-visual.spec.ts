/**
 * L5 security screens, captured for design review (spec 11 audit log, roles, sessions, held
 * files, proof of identity). Each page is shot in light, dark and Arabic so the CI artifact shows the calm glass
 * look, the RTL mirroring and the light mode that no unit test can see.
 *
 * Screenshots go to ui-screenshots/l5-security/, which CI uploads as an artifact; nothing is
 * written to an absolute machine path. The Arabic pass also asserts that the document really
 * flipped to RTL, so a broken locale bootstrap fails here rather than looking merely odd.
 */
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5-security'
const PAGES = [
  ['audit', '/workspace-audit'],
  ['roles', '/workspace-roles'],
  ['sessions', '/sessions'],
  ['held-files', '/file-quarantine'],
  ['step-up', '/step-up'],
] as const

/** Seed the stored settings the app reads before first paint (locale, theme, onboarding). */
async function seed(
  page: import('@playwright/test').Page,
  opts: { locale?: 'en' | 'ar'; theme?: 'light' | 'dark' } = {},
) {
  const locale = opts.locale ?? 'en'
  const theme = opts.theme ?? 'light'
  await page.addInitScript(
    ([l, t]) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      window.localStorage.setItem('lh-theme', t as string)
      window.localStorage.setItem('language.locale', JSON.stringify(l))
    },
    [locale, theme] as const,
  )
}

for (const [name, path] of PAGES) {
  for (const locale of ['en', 'ar'] as const) {
    for (const theme of ['light', 'dark'] as const) {
      test(`screenshot: ${name} (${locale}, ${theme})`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 })
        await seed(page, { locale, theme })
        await page.goto(path)
        await page.waitForLoadState('networkidle')
        await page.evaluate(
          (t) => document.documentElement.classList.toggle('dark', t === 'dark'),
          theme,
        )
        await page.waitForTimeout(250)

        // The page drew its header, not an error boundary or a blank shell.
        await expect(page.locator('h1').first()).toBeVisible()

        if (locale === 'ar') {
          await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
        } else {
          await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
        }

        // Nothing spills sideways, which is the usual RTL regression.
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(1)

        await page.screenshot({ path: `${OUT}/${name}-${locale}-${theme}.png`, fullPage: true })
      })
    }
  }

  test(`screenshot: ${name} at 390px (light)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await seed(page, { locale: 'en', theme: 'light' })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(250)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)
    await page.screenshot({ path: `${OUT}/${name}-narrow-light.png`, fullPage: true })
  })
}
