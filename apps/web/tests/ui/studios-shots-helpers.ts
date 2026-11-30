/**
 * Shared setup for the studios screenshot specs: theme, Arabic direction, reduced motion.
 * Screenshots go to ui-screenshots/, which CI uploads with the other UI screenshots.
 */
import { mkdirSync } from 'node:fs'
import type { Page } from '@playwright/test'

export const SHOT_DIR = 'ui-screenshots'
mkdirSync(SHOT_DIR, { recursive: true })

export type Look = { theme: 'light' | 'dark'; rtl: boolean }
export const LOOKS: Look[] = [
  { theme: 'light', rtl: false },
  { theme: 'dark', rtl: false },
  { theme: 'light', rtl: true },
  { theme: 'dark', rtl: true },
]

/** File name: ui-screenshots/<feature>-<state>-<light|dark>[-rtl].png */
export const shotPath = (feature: string, state: string, look: Look) =>
  `${SHOT_DIR}/${feature}-${state}-${look.theme}${look.rtl ? '-rtl' : ''}.png`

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
