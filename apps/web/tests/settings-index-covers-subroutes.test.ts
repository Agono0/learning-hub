import { existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_NAV_ITEMS } from '../src/components/nav'
import { SETTINGS_INDEX_CARDS } from '../src/lib/settings-subroutes'

/**
 * `/settings` holds the settings forms inline, so a screen that has its own route is reachable only
 * when something links to it. The sidebar links most of them and `SETTINGS_INDEX_CARDS` lists the
 * rest. This guard is what stops the next batch of pages going invisible: a new settings route with
 * no sidebar row and no card fails here, named.
 */
const WEB = resolve(__dirname, '..')
const SETTINGS = join(WEB, 'app/settings')

function settingsPages(): string[] {
  return readdirSync(SETTINGS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SETTINGS, entry.name, 'page.tsx')))
    .map((entry) => `/settings/${entry.name}`)
    .sort()
}

describe('the settings index lists every sub-screen the sidebar does not', () => {
  it('enumerates the settings routes rather than pinning a count', () => {
    expect(settingsPages().length).toBeGreaterThan(0)
  })

  it('gives every settings page a sidebar row or a card on /settings', () => {
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    const cards = new Set(SETTINGS_INDEX_CARDS)
    const missing = settingsPages().filter((href) => !nav.has(href) && !cards.has(href))
    expect(missing, 'a settings page needs a sidebar row or a card on /settings').toEqual([])
  })

  it('keeps no card for a page that is gone or already has a sidebar row', () => {
    const pages = new Set(settingsPages())
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    const stale = SETTINGS_INDEX_CARDS.filter((href) => !pages.has(href) || nav.has(href))
    expect(stale, 'drop the card, or the sidebar row, so there is one inventory').toEqual([])
  })
})
