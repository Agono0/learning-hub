import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ALL_NAV_ITEMS } from '../src/components/nav'

/**
 * The app's reachability rule for a settings screen is: it is in the navigation, or another
 * screen links to it. A settings page that has neither cannot be opened by a user at all.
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

describe('every settings page has an entry point', () => {
  it('enumerates pages rather than pinning a hand-maintained route count', () => {
    expect(settingsPages().length).toBeGreaterThan(0)
  })

  it('gives every settings page a nav entry or a real inbound link', () => {
    const nav = new Set(ALL_NAV_ITEMS.map((item) => item.href))
    const unreachable = settingsPages().filter(
      (href) =>
        !nav.has(href) &&
        !(href in SETTINGS_NAV_EXCEPTIONS) &&
        inboundLinkSources(href).length === 0,
    )
    expect(
      unreachable,
      'a settings page needs a navigation entry or another screen that links to it',
    ).toEqual([])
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
