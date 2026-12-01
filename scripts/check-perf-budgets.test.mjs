/**
 * Tests for the performance budget check (spec 22/01 REL-107).
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { checkBudgets, formatReport, readBudgets, readMeasurements } from './check-perf-budgets.mjs'
import {
  entryFilesFromClientManifest,
  measureBuild,
  routeBytes,
  routeFromDir,
} from './measure-web-perf.mjs'

const budgets = {
  version: 1,
  screens: [
    { id: 'today', route: '/today', maxRouteJsKb: 100 },
    { id: 'decks', route: '/decks', maxRouteJsKb: 100 },
  ],
}

const production = (routes) => ({
  build: 'production',
  measuredAt: '2026-12-01T00:00:00.000Z',
  routes,
})

describe('checkBudgets', () => {
  it('passes when every measured screen is inside its budget', () => {
    const result = checkBudgets(
      budgets,
      production({ '/today': { routeJsKb: 80 }, '/decks': { routeJsKb: 99.9 } }),
    )
    assert.equal(result.ok, true)
    assert.deepEqual(result.unmeasured, [])
  })

  it('fails a screen over budget and names the delta', () => {
    const result = checkBudgets(
      budgets,
      production({ '/today': { routeJsKb: 130 }, '/decks': { routeJsKb: 10 } }),
    )
    assert.equal(result.ok, false)
    assert.equal(result.reason, 'over-budget')
    assert.deepEqual(result.misses[0], {
      id: 'today',
      route: '/today',
      budgetKb: 100,
      measuredKb: 130,
      deltaKb: 30,
    })
    assert.match(
      formatReport(result),
      /OVER BUDGET today \(\/today\): 130 kB against 100 kB, 30 kB over/,
    )
  })

  it('lists a screen nobody measured instead of calling it a pass', () => {
    const result = checkBudgets(budgets, production({ '/today': { routeJsKb: 10 } }))
    assert.equal(result.ok, true)
    assert.deepEqual(result.unmeasured, ['decks'])
    assert.match(formatReport(result), /Unmeasured screens/)
  })

  it('refuses a development build and a missing measurement', () => {
    assert.equal(
      checkBudgets(budgets, { build: 'development', routes: {} }).reason,
      'not-a-production-build',
    )
    assert.equal(checkBudgets(budgets, null).reason, 'no-measurements')
    assert.match(formatReport(checkBudgets(budgets, null)), /No measurements found/)
  })
})

describe('reading the files', () => {
  it('refuses a budget file with a missing screen field or a duplicate id', () => {
    const root = mkdtempSync(join(tmpdir(), 'perf-'))
    mkdirSync(join(root, 'perf'))
    writeFileSync(
      join(root, 'perf/budgets.json'),
      JSON.stringify({
        version: 1,
        screens: [
          { id: 'a', route: '/a', maxRouteJsKb: 10 },
          { id: 'a', route: '/b', maxRouteJsKb: 10 },
        ],
      }),
    )
    assert.throws(() => readBudgets(root), /duplicate screen id a/)
  })

  it('returns null when no measurements file exists', () => {
    const root = mkdtempSync(join(tmpdir(), 'perf-'))
    assert.equal(readMeasurements(root), null)
  })
})

describe('measureBuild', () => {
  it('sums the files the manifest lists for a route', () => {
    const root = mkdtempSync(join(tmpdir(), 'next-'))
    mkdirSync(join(root, 'static/chunks'), { recursive: true })
    writeFileSync(join(root, 'static/chunks/app.js'), 'x'.repeat(2048))
    writeFileSync(join(root, 'static/chunks/route.js'), 'x'.repeat(1024))
    writeFileSync(
      join(root, 'app-build-manifest.json'),
      JSON.stringify({ pages: { '/today': ['static/chunks/app.js', 'static/chunks/route.js'] } }),
    )
    const measured = measureBuild(root)
    assert.equal(measured.build, 'production')
    assert.equal(measured.routes['/today'].routeJsKb, 3)
    assert.equal(routeBytes(root, ['static/chunks/missing.js']), 0)
  })

  it('refuses a directory that was never built', () => {
    assert.throws(() => measureBuild(join(tmpdir(), 'no-such-next-dir-xyz')), /No build in/)
  })

  it('reads the client reference manifests the current Next.js writes', () => {
    const root = mkdtempSync(join(tmpdir(), 'next-'))
    mkdirSync(join(root, 'static/chunks'), { recursive: true })
    mkdirSync(join(root, 'server/app/(main)/today'), { recursive: true })
    writeFileSync(join(root, 'static/chunks/a.js'), 'x'.repeat(2048))
    writeFileSync(join(root, 'static/chunks/b.js'), 'x'.repeat(1024))
    writeFileSync(
      join(root, 'server/app/(main)/today/page_client-reference-manifest.js'),
      'globalThis.__RSC_MANIFEST = {"x":1,"entryJSFiles":{"app/layout":["static/chunks/a.js"],"app/today/page":["static/chunks/a.js","static/chunks/b.js"]},"y":2}',
    )
    const measured = measureBuild(root)
    assert.equal(measured.source, 'page_client-reference-manifest.js')
    assert.equal(measured.routes['/today'].routeJsKb, 3)
    assert.equal(measured.routes['/today'].files, 2)
  })

  it('says every screen is unmeasured when no manifest lists any route', () => {
    const root = mkdtempSync(join(tmpdir(), 'next-'))
    mkdirSync(join(root, 'server/app'), { recursive: true })
    const measured = measureBuild(root)
    assert.deepEqual(measured.routes, {})
    assert.match(measured.note, /unmeasured/)
    assert.deepEqual(checkBudgets(budgets, measured).unmeasured, ['today', 'decks'])
  })

  it('maps directories to routes without route groups and parses entry files', () => {
    assert.equal(routeFromDir('(main)/decks/[id]'), '/decks/[id]')
    assert.equal(routeFromDir('.'), '/')
    assert.deepEqual(entryFilesFromClientManifest('no manifest here'), [])
    assert.deepEqual(entryFilesFromClientManifest('{"entryJSFiles":{"a":["x.js","x.css"]}}'), [
      'x.js',
    ])
  })
})
