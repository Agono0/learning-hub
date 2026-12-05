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
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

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

/** Call after the page has loaded: applies the theme class the way the other specs do. */
export async function applyLook(page: Page, look: Look) {
  await page.evaluate((l) => {
    document.documentElement.classList.toggle('dark', l.theme === 'dark')
    document.documentElement.style.colorScheme = l.theme
    if (l.rtl) document.documentElement.dir = 'rtl'
  }, look)
  await page.waitForTimeout(300)
}

/**
 * The copy the app's error boundary renders. A page that hits it shows this card and nothing else,
 * and the card fits the viewport, so a layout-only assertion is green on a page that never rendered.
 */
export const BOUNDARY_TEXT = 'Something unexpected happened'

/**
 * Call after the page has loaded and before the screenshot: the studio rendered its own content
 * rather than the error boundary. Three checks, in the order a reader would make them:
 *
 * 1. The boundary card is not on the page. This is the one that would have caught #2080, where every
 *    studio route rendered the boundary and the layout spec passed 16 of 16.
 * 2. No untranslated i18n key is rendered. A missing catalog entry prints the key, so this catches a
 *    page that rendered but with no words.
 * 3. The main region carries text. The boundary check alone would pass on a blank page.
 */
export async function expectStudioRendered(page: Page) {
  await expect(page.getByText(BOUNDARY_TEXT)).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/\b[a-z][a-z0-9]*\.[a-z][a-z0-9-]*\.\d{2}\b/)
  await expect(page.locator('main')).toContainText(/\S/)
}

/** True when nothing pushes the page wider than the viewport. */
export const fitsViewport = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
