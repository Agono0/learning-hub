/**
 * Every handler module is reachable, and every route answers what its handler exports.
 *
 * Three properties, checked by comparing the files to each other rather than to a list someone keeps by hand:
 * a handler under `src/server/handlers` has a route file at `app/api` that re-exports it, that route forwards
 * exactly the methods the handler exports, and the handler is registered in `src/hub/handlers-registry.ts`.
 *
 * The audit that started this check named two reading routes that already existed and missed routes that did not
 * answer, because it read a hand-kept table. This reads the source.
 *
 * The findings that were already in the tree are in `fixtures/route-wiring-baseline.json`, so the test guards
 * against new ones without going red on old ones. A fix shows up as a stale baseline entry, which also fails:
 * `node scripts/check-route-wiring.mjs --write-baseline` after a fix.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { checkRouteWiring, newFindings } from '../../../scripts/check-route-wiring.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const baseline = JSON.parse(readFileSync(join(here, 'fixtures/route-wiring-baseline.json'), 'utf8'))

const report = checkRouteWiring({ root })
const { added, fixed } = newFindings(report, baseline)

describe('route wiring', () => {
  it('walked the whole tree', () => {
    expect(report.counts.handlers).toBeGreaterThan(800)
    expect(report.counts.routes).toBeGreaterThan(800)
  })

  it('reaches every handler module with a route file', () => {
    expect(added.withoutRoute).toEqual([])
  })

  it('forwards every method each handler exports, and no method it does not', () => {
    expect(added.methodMismatches).toEqual([])
  })

  it('registers every handler module in the hub registry', () => {
    expect(added.notRegistered).toEqual([])
  })

  it('keeps the baseline honest: a fixed finding has to leave it', () => {
    expect(fixed).toEqual({ withoutRoute: [], notRegistered: [], methodMismatches: [] })
  })
})
