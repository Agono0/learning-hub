import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_NAV_ITEMS } from '../src/components/nav'
import { SETTINGS_INDEX_CARDS } from '../src/lib/settings-subroutes'

/**
 * The app's reachability rule for a settings screen is: it is in the navigation, it is a card on
 * /settings, or another screen links to it. A settings page with none of the three cannot be
 * opened by a user at all.
 *
 * The card arm reads `SETTINGS_INDEX_CARDS` instead of a literal href, because /settings draws one
 * card per entry from that list and the href is a variable at the JSX site, where this scanner
 * cannot see it. A list is weaker evidence than a link, so a test below proves the list is the one
 * the page actually renders, and another proves a page still fails once its card is taken away.
 *
 * The exception list is for pages whose only way in is a link this scanner cannot see
 * (a href assembled from a variable, a redirect, a deep link from outside the web app).
 * Every entry names the file that links in, and the second test proves that file still does.
 * It is not a place to silence a page that has no entry point.
 */
export const SETTINGS_NAV_EXCEPTIONS: Record<
  string,
  { source: string; href: string; reason: string }
> = {}

const WEB = resolve(__dirname, '..')
const SETTINGS = join(WEB, 'app/settings')
const SCAN_ROOTS = [join(WEB, 'app'), join(WEB, 'src')]

interface EntryPoints {
  nav: Set<string>
  cards: Set<string>
  exceptions: Record<string, { source: string; href: string; reason: string }>
}

function settingsPages(): string[] {
  return readdirSync(SETTINGS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(SETTINGS, entry.name, 'page.tsx')))
    .map((entry) => `/settings/${entry.name}`)
    .sort()
}

function sourceFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '__snapshots__') continue
      sourceFiles(path, out)
    } else if (/\.(tsx|jsx)$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name)) {
      out.push(path)
    }
  }
  return out
}

/** Files other than the page's own directory that render a link to `href`. */
function inboundLinkSources(href: string): string[] {
  const own = join(SETTINGS, href.slice('/settings/'.length))
  const pattern = new RegExp(`href\\s*[:=]\\s*\\{?\\s*['"\`]${href.replace(/[/]/g, '\\/')}['"\`]`)
  const found: string[] = []
  for (const root of SCAN_ROOTS) {
    for (const file of sourceFiles(root)) {
      if (file.startsWith(own + sep)) continue
      if (pattern.test(readFileSync(file, 'utf8'))) found.push(file)
    }
  }
  return found
}

function defaultEntryPoints(): EntryPoints {
  return {
    nav: new Set(ALL_NAV_ITEMS.map((item) => item.href)),
    cards: new Set(SETTINGS_INDEX_CARDS),
    exceptions: SETTINGS_NAV_EXCEPTIONS,
  }
}

/** A sidebar row, a card on /settings, a literal link from another screen, or a named exception. */
function reachable(href: string, points: EntryPoints = defaultEntryPoints()): boolean {
  return (
    points.nav.has(href) ||
    points.cards.has(href) ||
    href in points.exceptions ||
    inboundLinkSources(href).length > 0
  )
}

describe('every settings page has an entry point', () => {
  it('enumerates pages rather than pinning a hand-maintained route count', () => {
    expect(settingsPages().length).toBeGreaterThan(0)
  })

  it('gives every settings page a nav entry or a real inbound link', () => {
    const unreachable = settingsPages().filter((href) => !reachable(href))
    expect(
      unreachable,
      'a settings page needs a navigation entry, a card on /settings, or another screen that links to it',
    ).toEqual([])
  })

  it('counts a card on the settings index as an entry point', () => {
    // /settings/embeds is the case this arm exists for: no sidebar row and no literal href
    // anywhere, only the card /settings draws from SETTINGS_INDEX_CARDS.
    const points = defaultEntryPoints()
    expect(points.nav.has('/settings/embeds')).toBe(false)
    expect(inboundLinkSources('/settings/embeds')).toEqual([])
    expect(reachable('/settings/embeds')).toBe(true)
  })

  it('fails that same page once its card is gone, so the card arm is not a free pass', () => {
    const withoutCards: EntryPoints = { ...defaultEntryPoints(), cards: new Set<string>() }
    expect(inboundLinkSources('/settings/embeds')).toEqual([])
    expect(reachable('/settings/embeds', withoutCards)).toBe(false)
  })

  it('reads a card list that the settings page actually renders', () => {
    const page = readFileSync(join(WEB, 'app/settings/page.tsx'), 'utf8')
    expect(page, '/settings no longer mounts SubScreensSection').toContain('<SubScreensSection')
    const section = readFileSync(join(WEB, 'app/settings/sections/SubScreensSection.tsx'), 'utf8')
    expect(section, 'the card section stopped reading SETTINGS_INDEX_CARDS').toContain(
      'SETTINGS_INDEX_CARDS',
    )
    expect(section, 'the card section stopped drawing one link per entry').toMatch(
      /SETTINGS_INDEX_CARDS\.map\([\s\S]*?href=\{href\}/,
    )
  })

  it('keeps every exception tied to an existing page and an actual inbound link', () => {
    const pages = new Set(settingsPages())
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    for (const [href, exception] of Object.entries(SETTINGS_NAV_EXCEPTIONS)) {
      expect(pages.has(href), `${href}: remove an exception for a deleted page`).toBe(true)
      expect(nav.has(href), `${href}: remove an exception once navigation includes it`).toBe(false)
      expect(exception.reason.trim().length, `${href}: explain the exception`).toBeGreaterThan(0)
      expect(exception.href, `${href}: the inbound link must target this page`).toBe(href)
      const sourcePath = resolve(WEB, exception.source)
      expect(statSync(sourcePath).isFile(), `${href}: ${exception.source} is not a file`).toBe(true)
      expect(readFileSync(sourcePath, 'utf8'), `${href}: the documented inbound link disappeared`)
        .toMatch(new RegExp(`href\\s*[:=]\\s*\\{?\\s*['"\`]${href}['"\`]`))
    }
  })
})
