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
 * The findings already in the tree are in `fixtures/route-wiring-baseline.json`, each with the unit that owns it,
 * so the test guards against new ones without going red on old ones. A fix shows up as a stale baseline entry,
 * which also fails: `node scripts/check-route-wiring.mjs --write-baseline` after a fix.
 *
 * The counts are true of one commit. The baseline records the sha and branch it was measured on, and the first test
 * below names the tip it is running against, so a count can never be read as a fact about some other branch.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  checkRouteWiring,
  newFindings,
  tipOf,
  unownedEntries,
} from '../../../scripts/check-route-wiring.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const baseline = JSON.parse(readFileSync(join(here, 'fixtures/route-wiring-baseline.json'), 'utf8'))

const tip = tipOf(root)
const report = checkRouteWiring({ root })
const { added, fixed } = newFindings(report, baseline)
const findings =
  report.withoutRoute.length + report.notRegistered.length + report.methodMismatches.length

describe('route wiring', () => {
  it(`measures ${tip.branch} at ${tip.sha}: ${report.counts.handlers} handlers, ${report.counts.routes} routes, ${findings} findings`, () => {
    expect(tip.sha).not.toBe('unknown')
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

  it('puts an owner on every baseline entry, so none of them becomes permanent by default', () => {
    expect(unownedEntries(baseline)).toEqual([])
  })
})
