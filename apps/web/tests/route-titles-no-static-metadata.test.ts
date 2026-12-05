/**
 * A static metadata title must not block the translated one (#2595).
 *
 * `RouteTitle` writes the document title from the route registry, but only when
 * `shouldWriteTitle` accepts the current value - the app title, the title it wrote last, or empty.
 * A page that exports `metadata = { title: '…' }` sets a fourth value before hydration, so
 * `shouldWriteTitle` refuses and the tab keeps the English literal for every reader, in every
 * language, while the registry entry and its Arabic translation sit unused.
 *
 * `OWN_METADATA_ROUTES` names the routes that keep their own export on purpose (each carries a
 * description and its own wording); every other route with a registry entry must leave the title to
 * `RouteTitle`. Reverting any of the six deletions puts a route back in this list.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { OWN_METADATA_ROUTES, ROUTE_TITLE_KEYS } from '@/lib/route-titles'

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

describe('the translated route title is not shadowed by a static one', () => {
  it('no route with a registry entry also exports its own metadata', () => {
    const blocked = pageRoutes(APP_DIR).filter((route) => {
      if (!(route in ROUTE_TITLE_KEYS)) return false
      if (OWN_METADATA_ROUTES.includes(route)) return false
      const src = readFileSync(join(APP_DIR, route, 'page.tsx'), 'utf8')
      return /export const metadata/.test(src)
    })
    expect(blocked).toEqual([])
  })
})
