import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_NAV_ITEMS } from '../src/components/nav'

/**
 * Product-approved exceptions only. Each entry must name a real inbound link and why the page
 * belongs there instead of the navigation. An empty list deliberately exposes today's gaps.
 */
export const SETTINGS_NAV_EXCEPTIONS: Record<
  string,
  { source: string; href: string; reason: string }
> = {}

const WEB = resolve(__dirname, '..')
const SETTINGS = join(WEB, 'app/settings')

function settingsPages(): string[] {
  return readdirSync(SETTINGS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SETTINGS, entry.name, 'page.tsx')))
    .map((entry) => `/settings/${entry.name}`)
    .sort()
}

describe('every settings page has an entry point', () => {
  it('enumerates pages rather than pinning a hand-maintained route count', () => {
    const pages = settingsPages()
    expect(pages.length).toBeGreaterThan(0)
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    const missing = pages.filter((href) => !nav.has(href) && !(href in SETTINGS_NAV_EXCEPTIONS))
    expect(missing, 'settings pages need a nav entry or a reviewed exception below').toEqual([])
  })

  it('keeps every exception tied to an existing page and an actual inbound link', () => {
    const pages = new Set(settingsPages())
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    for (const [href, exception] of Object.entries(SETTINGS_NAV_EXCEPTIONS)) {
      expect(pages.has(href), `${href}: remove an exception for a deleted page`).toBe(true)
      expect(nav.has(href), `${href}: remove an exception once navigation includes it`).toBe(false)
      expect(exception.reason.trim().length, `${href}: explain the exception`).toBeGreaterThan(0)
      expect(exception.href, `${href}: the inbound link must target this page`).toBe(href)
      const source = readFileSync(resolve(WEB, exception.source), 'utf8')
      expect(source, `${href}: the documented inbound link disappeared`).toMatch(
        new RegExp(`href\\s*[:=]\\s*\\{?\\s*['\"]${href}['\"]`),
      )
    }
  })
})
