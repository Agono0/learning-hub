/**
 * Shared setup for the studios screenshot specs: theme, Arabic direction, reduced motion, and the
 * viewport each look is shot at. Screenshots go to ui-screenshots/, which CI uploads with the other
 * UI screenshots.
 *
 * A look carries a `width` when it is a phone look. `LOOKS` is the desktop four (light and dark, each
 * LTR and RTL) at 1280; `PHONE_LOOKS` is the same four at 360, the narrowest width this app supports.
 * A spec that only cares about one width keeps using `LOOKS`; a spec that must prove the phone
 * layout as well loops over `PHONE_LOOKS` too, and the file name carries the width so the two passes
 * never overwrite each other.
 */
import { mkdirSync } from 'node:fs'
import { expect, type Locator, type Page } from '@playwright/test'

export const SHOT_DIR = 'ui-screenshots'
mkdirSync(SHOT_DIR, { recursive: true })

/** 360 CSS pixels: the narrowest phone this app is expected to run on. */
export const PHONE_WIDTH = 360

export type Look = { theme: 'light' | 'dark'; rtl: boolean; width?: number }
export const LOOKS: Look[] = [
  { theme: 'light', rtl: false },
  { theme: 'dark', rtl: false },
  { theme: 'light', rtl: true },
  { theme: 'dark', rtl: true },
]

/** The same four looks at phone width. */
export const PHONE_LOOKS: Look[] = LOOKS.map((look) => ({ ...look, width: PHONE_WIDTH }))

/**
 * File name: ui-screenshots/<feature>-<state>-<light|dark>[-rtl][-<width>].png
 *
 * The width is only in the name for a phone look, so every existing desktop shot keeps the name it
 * already had.
 */
export const shotPath = (feature: string, state: string, look: Look) =>
  `${SHOT_DIR}/${feature}-${state}-${look.theme}${look.rtl ? '-rtl' : ''}${
    look.width ? `-${look.width}` : ''
  }.png`

/** The viewport a look is shot at: 1280 wide for a desktop look, the look's own width for a phone one. */
export const lookViewport = (look: Look) =>
  look.width ? { width: look.width, height: 800 } : { width: 1280, height: 900 }

/** Call before page.goto: reduced motion, the stored language, and the theme the page boots with. */
export async function prepare(page: Page, look: Look) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/settings', (route) =>
    route.fulfill({ json: { settings: { theme: look.theme } } }),
  )
  await page.addInitScript((rtl) => {
    if (rtl) window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    else window.localStorage.removeItem('language.locale')
  }, look.rtl)
}

/** Call before page.goto: sets the viewport this look is shot at. */
export async function applyViewport(page: Page, look: Look) {
  await page.setViewportSize(lookViewport(look))
}

/**
 * Call after the page has loaded: applies the theme class the way the other specs do.
 *
 * It does not set `dir`. The direction is the app's answer to the stored locale - `prepare()`
 * stores it and `locale-init` boots the document with it - so a spec that asserts `dir` is
 * asserting something the app decided. Writing it here made every such assertion true by
 * construction, which is why the Arabic frames in #3157 could pass this check while showing
 * English copy (#7914).
 */
export async function applyLook(page: Page, look: Look) {
  await page.evaluate((l) => {
    document.documentElement.classList.toggle('dark', l.theme === 'dark')
    document.documentElement.style.colorScheme = l.theme
  }, look)
  await page.waitForTimeout(300)
}

/** True when nothing pushes the page wider than the viewport. */
export const fitsViewport = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** The heading of the app's error boundary (GlobalErrorBoundary). Its card fits any viewport. */
export const ERROR_BOUNDARY_TEXT = 'Something unexpected happened'

/**
 * Fails when the page is the error boundary instead of the studio, and when the studio's own content
 * (`content`) never appears. Call it before the screenshot: a boundary card has no overflow, so a
 * layout check alone passes on it, which is how every studio shot once went green on a crashed shell
 * (#2080, #2081).
 */
export async function expectStudioRendered(page: Page, content: Locator) {
  await expect(content.first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText(ERROR_BOUNDARY_TEXT)).toHaveCount(0)
}
