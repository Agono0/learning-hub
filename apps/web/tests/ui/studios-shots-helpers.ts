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

/** True when nothing pushes the page wider than the viewport. */
export const fitsViewport = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
