/**
 * A static metadata title must not shadow the translated one (#2595).
 *
 * `RouteTitle` writes the document title from the route registry, but only when `shouldWriteTitle`
 * accepts the current value - the app title, the title it wrote last, or empty. A page that exports
 * `metadata = { title: '…' }` sets a fourth value before hydration, so `shouldWriteTitle` refuses
 * and the tab keeps the English literal for every reader, in every language, while the registry
 * entry and its Arabic translation sit unused.
 *
 * The seven routes that used to keep their own title - the four studios, review ahead, course
 * dependencies and the account screen - keep their `description` through `pageMetadata` and take
 * the title from the table. So the assertion is not that their metadata is gone: it is that their
 * title is translated.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { OWN_METADATA_ROUTES, ROUTE_TITLE_KEYS, formatDocumentTitle } from '@/lib/route-titles'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')

/** The seven the change is about. */
const SEVEN = [
  '/review-ahead',
  '/anchored',
  '/courses/dependencies',
  '/argumentation',
  '/inquiry',
  '/reciprocal-teaching',
  '/settings/account',
] as const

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

describe('the translated route title is not shadowed by a static one', () => {
  it('no route with a registry entry exports its own metadata title', () => {
    const blocked = pageRoutes(APP_DIR).filter((route) => {
      if (!(route in ROUTE_TITLE_KEYS)) return false
      if (OWN_METADATA_ROUTES.includes(route)) return false
      const src = readFileSync(join(APP_DIR, route, 'page.tsx'), 'utf8')
      // Only a metadata export counts: `title:` also appears in component props on the page.
      return /export const metadata[\s\S]{0,400}?title\s*:|export (async )?function generateMetadata/.test(
        src,
      )
    })
    expect(blocked).toEqual([])
  })

  it('the seven titles resolve in both languages, and differ between them', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    for (const route of SEVEN) {
      const key = ROUTE_TITLE_KEYS[route]
      expect(key, route).toBeTruthy()
      const english = en.t(key!)
      const arabic = ar.t(key!)
      expect(english, route).not.toBe(key)
      expect(arabic, route).not.toBe(key)
      expect(arabic, route).not.toBe(english)
      // The suffix is the formatter's, so a table title never carries it itself.
      expect(english, route).not.toContain('|')
      expect(formatDocumentTitle(english)).toContain('Learning HUB')
    }
  })

  it('the four studios keep their description', () => {
    for (const route of ['/anchored', '/argumentation', '/inquiry', '/reciprocal-teaching']) {
      const src = readFileSync(join(APP_DIR, route, 'page.tsx'), 'utf8')
      expect(src, route).toContain('pageMetadata(')
      expect(src, route).not.toMatch(/title\s*:/)
    }
  })
})
