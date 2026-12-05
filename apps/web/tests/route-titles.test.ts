import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  APP_TITLE,
  EXCLUDED_ROUTES,
  MAX_TITLE_LENGTH,
  OWN_METADATA_ROUTES,
  ROUTE_TITLE_KEYS,
  formatDocumentTitle,
  routeTitleKey,
  shouldWriteTitle,
} from '@/lib/route-titles'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')

function pageRoutes(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...pageRoutes(full))
    else if (name === 'page.tsx') {
      const rel = relative(APP_DIR, dir).split(sep).join('/')
      out.push(rel === '' ? '/' : `/${rel}`)
    }
  }
  return out.sort()
}

describe('page titles (16.82 PGT-001)', () => {
  const routes = pageRoutes(APP_DIR)

  it('finds the page routes', () => {
    expect(routes.length).toBeGreaterThan(100)
  })

  it('every page.tsx has a title entry, an exclusion with a reason, or its own metadata', () => {
    const missing = routes.filter(
      (r) =>
        !(r in ROUTE_TITLE_KEYS) && !(r in EXCLUDED_ROUTES) && !OWN_METADATA_ROUTES.includes(r),
    )
    // A new route fails here by name. Adding a route and removing another cannot cancel out.
    expect(missing).toEqual([])
  })

  it('has no entries for routes that no longer exist, and no route in two places', () => {
    const set = new Set(routes)
    for (const r of [...Object.keys(ROUTE_TITLE_KEYS), ...Object.keys(EXCLUDED_ROUTES)]) {
      expect(set.has(r), `${r} has no page.tsx`).toBe(true)
    }
    for (const r of Object.keys(EXCLUDED_ROUTES)) expect(r in ROUTE_TITLE_KEYS).toBe(false)
    for (const r of OWN_METADATA_ROUTES) {
      expect(r in ROUTE_TITLE_KEYS).toBe(false)
      const src = readFileSync(join(APP_DIR, r, 'page.tsx'), 'utf8')
      expect(/export (const metadata|(async )?function generateMetadata)/.test(src), r).toBe(true)
    }
    for (const [r, why] of Object.entries(EXCLUDED_ROUTES)) expect(why.length, r).toBeGreaterThan(5)
  })

  it('every title key exists in English and Arabic and stays within 60 characters', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    for (const [route, key] of Object.entries(ROUTE_TITLE_KEYS)) {
      const e = en(key)
      const a = ar(key)
      expect(e, `${route} en`).not.toBe(key)
      expect(a, `${route} ar`).not.toBe(key)
      expect(a, `${route} ar differs`).not.toBe(e)
      expect(formatDocumentTitle(e).length, route).toBeLessThanOrEqual(MAX_TITLE_LENGTH)
      expect(formatDocumentTitle(a).length, route).toBeLessThanOrEqual(MAX_TITLE_LENGTH)
    }
  })

  it('titles are distinct per route in English', () => {
    const en = createTranslator('en').t
    const byTitle = new Map<string, string>()
    for (const [route, key] of Object.entries(ROUTE_TITLE_KEYS)) {
      const t = en(key)
      expect(byTitle.has(t), `${route} repeats the title of ${byTitle.get(t)}`).toBe(false)
      byTitle.set(t, route)
    }
  })
})

describe('title formatting and precedence', () => {
  it('puts the page name first and the app name last', () => {
    expect(formatDocumentTitle('Review')).toBe('Review | Learning HUB')
    expect(formatDocumentTitle('  ')).toBe(APP_TITLE)
  })
  it('cuts a long name so the whole title fits', () => {
    const t = formatDocumentTitle('x'.repeat(100))
    expect(t.length).toBe(MAX_TITLE_LENGTH)
    expect(t.endsWith(' | Learning HUB')).toBe(true)
  })
  it('normalizes a trailing slash and a query when looking up a route', () => {
    expect(routeTitleKey('/review/')).toBe(routeTitleKey('/review'))
    expect(routeTitleKey('/review?x=1')).toBe(routeTitleKey('/review'))
    expect(routeTitleKey('/nope')).toBeNull()
  })
  it('lets the tracked task title win over the route title', () => {
    // useTrackedTitle writes "12m · Task"; RouteTitle must not overwrite it.
    expect(shouldWriteTitle('12m · Write essay', 'Review | Learning HUB')).toBe(false)
    expect(shouldWriteTitle('Today 1h 5m', null)).toBe(false)
    // The app default (also what useTrackedTitle restores on unmount) and our own last title may be replaced.
    expect(shouldWriteTitle(APP_TITLE, null)).toBe(true)
    expect(shouldWriteTitle('Review | Learning HUB', 'Review | Learning HUB')).toBe(true)
  })
})

describe('a settings screen names its tab', () => {
  it('localizes every settings title, the account screen included', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    const settingsRoutes = Object.keys(ROUTE_TITLE_KEYS).filter((r) => r.startsWith('/settings'))
    expect(settingsRoutes.length).toBeGreaterThan(20)
    for (const route of settingsRoutes) {
      const key = ROUTE_TITLE_KEYS[route]!
      expect(ar(key), route).not.toBe(en(key))
    }
    // The account screen kept its own English `metadata` export until the aside on #2897 was acted
    // on: its visible header was already a catalog key, its tab title was not. The two assertions
    // are one change - the guard above refuses a route that is on OWN_METADATA_ROUTES and in
    // ROUTE_TITLE_KEYS at the same time.
    expect(ROUTE_TITLE_KEYS['/settings/account']).toBe('route.title.settings.account')
    expect(OWN_METADATA_ROUTES).not.toContain('/settings/account')
  })
})
