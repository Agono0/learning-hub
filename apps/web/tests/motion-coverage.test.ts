/**
 * Placement-map coverage.
 *
 * The blueprint (`docs/motion-blueprint.md` §6.2) enumerates every route in `apps/web/app`
 * and says, per route, which archetype it gets or why it is deliberately still. That map is
 * only true while it matches the router: a page added without a row is a surface nobody
 * decided about, which is exactly how motion systems rot.
 *
 * Two invariants:
 *
 * 1. Every `page.tsx` has a row, and every row names a route that exists. Deleting a page
 *    without deleting its row fails here too, so the map cannot grow stale in either
 *    direction.
 * 2. Every registered surface a row names is a real registry entry, so a typo in the map is
 *    caught rather than read as a decision.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { MOTION_SURFACES } from '../src/motion/surfaces'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')
const ROOT = resolve(WEB, '../..')

function pages(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) pages(path, out)
    else if (name === 'page.tsx') out.push(path)
  }
  return out
}

const routeOf = (file: string): string => {
  const rel = relative(join(WEB, 'app'), file).replace(/(^|\/)page\.tsx$/, '')
  return rel === '' ? '/' : `/${rel}`
}

const routes = new Set(pages(join(WEB, 'app')).map(routeOf))

const blueprint = readFileSync(join(ROOT, 'docs/motion-blueprint.md'), 'utf8')
const mapped = new Set(
  [...blueprint.matchAll(/^\| `(\/[^`]*)`\s+\|/gm)].map(
    (match) => match[1].replace(/\/$/, '') || '/',
  ),
)

describe('the placement map covers the router', () => {
  it('has a row for every route', () => {
    const missing = [...routes].filter((route) => !mapped.has(route))
    expect(missing).toEqual([])
  })

  it('has no row for a route that no longer exists', () => {
    const stale = [...mapped].filter((route) => !routes.has(route))
    expect(stale).toEqual([])
  })

  /**
   * The rows above are maintained by scripts/motion-map.mjs, which measures every page file and
   * writes the row a new route needs. Running its check here is what stops the map drifting again:
   * a page added without a row fails this test and the fix is one command, not a hand edit.
   */
  it('is what the map generator measures', () => {
    const result = spawnSync(process.execPath, [join(ROOT, 'scripts/motion-map.mjs'), '--check'], {
      encoding: 'utf8',
    })
    expect(result.stdout.trim()).toBe('motion map: the map matches the router')
    expect(result.status).toBe(0)
  })

  it('names only surfaces the registry knows', () => {
    const ids = new Set(Object.keys(MOTION_SURFACES))
    const unknown = new Set<string>()
    for (const line of blueprint.split('\n')) {
      if (!line.startsWith('| `/')) continue
      for (const match of line.matchAll(/`([a-z][a-z0-9]*\.[a-z0-9.-]+)`/g)) {
        if (!ids.has(match[1])) unknown.add(match[1])
      }
    }
    expect([...unknown]).toEqual([])
  })
})
