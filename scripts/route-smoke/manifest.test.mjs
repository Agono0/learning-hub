/**
 * The manifest's route derivation, on a fixture tree rather than the real app.
 *
 * The real app has six dynamic pages and no route groups today; a test that read the real tree would
 * pass whether or not the conventions were handled. These fixtures carry every convention the App
 * Router has, so the day someone adds a `(group)`, a `@slot` or a `[...catchAll]`, the enumerator is
 * already known to handle it.
 */
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  buildManifest,
  enumerateRoutes,
  pathFromSegments,
  probeFromSegments,
  segmentKind,
  skippedDir,
} from './manifest.mjs'

function fixtureTree(files) {
  const root = mkdtempSync(join(tmpdir(), 'route-smoke-manifest-'))
  for (const file of files) {
    const full = join(root, file)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, 'export default function Page() { return null }\n')
  }
  return root
}

describe('skippedDir', () => {
  it('skips route groups, private folders, parallel slots and intercepting routes', () => {
    assert.equal(skippedDir('(marketing)'), 'route group')
    assert.equal(skippedDir('_components'), 'private folder')
    assert.equal(skippedDir('@modal'), 'parallel slot')
    assert.equal(skippedDir('(.)photo'), 'intercepting route')
    assert.equal(skippedDir('(..)photo'), 'intercepting route')
    assert.equal(skippedDir('(...)photo'), 'intercepting route')
  })

  it('keeps ordinary segments', () => {
    assert.equal(skippedDir('habits'), null)
    assert.equal(skippedDir('[id]'), null)
    assert.equal(skippedDir('@'), 'parallel slot')
  })
})

describe('segmentKind', () => {
  it('names the three dynamic forms and nothing else', () => {
    assert.equal(segmentKind('[id]'), 'dynamic')
    assert.equal(segmentKind('[...slug]'), 'catch-all')
    assert.equal(segmentKind('[[...path]]'), 'optional-catch-all')
    assert.equal(segmentKind('habits'), null)
    assert.equal(segmentKind('[...]'), null)
  })
})

describe('path derivation', () => {
  it('maps the root and nested segments', () => {
    assert.equal(pathFromSegments([]), '/')
    assert.equal(pathFromSegments(['habits']), '/habits')
    assert.equal(pathFromSegments(['reading', '[id]']), '/reading/[id]')
  })

  it('probes a dynamic segment with a concrete value and leaves literals alone', () => {
    assert.equal(probeFromSegments(['reading', '[id]']), '/reading/1')
    assert.equal(probeFromSegments(['s', '[publicId]', '[[...path]]']), '/s/1/1')
    assert.equal(probeFromSegments(['habits']), '/habits')
    assert.equal(probeFromSegments([]), '/')
  })
})

describe('enumerateRoutes', () => {
  it('drops the segments that are not part of a URL and keeps the rest', () => {
    const root = fixtureTree([
      'page.tsx',
      '(marketing)/pricing/page.tsx',
      '(marketing)/_sections/page.tsx',
      'dashboard/page.tsx',
      'dashboard/@modal/photo/page.tsx',
      'dashboard/_private/page.tsx',
      'dashboard/(.)photo/page.tsx',
      'reading/[id]/page.tsx',
      's/[publicId]/[[...path]]/page.tsx',
      'api/health/route.ts',
    ])
    const routes = enumerateRoutes(root).map((r) => ({
      path: r.path,
      kind: r.kind,
      probe: r.probe,
    }))
    assert.deepEqual(routes, [
      { path: '/', kind: 'page', probe: undefined },
      { path: '/api/health', kind: 'api', probe: undefined },
      { path: '/dashboard', kind: 'page', probe: undefined },
      { path: '/pricing', kind: 'page', probe: undefined },
      { path: '/reading/[id]', kind: 'page', probe: '/reading/1' },
      { path: '/s/[publicId]/[[...path]]', kind: 'page', probe: '/s/1/1' },
    ])
  })

  it('counts pages and API routes separately and sorts by path', () => {
    const root = fixtureTree(['b/page.tsx', 'a/page.tsx', 'api/x/route.ts'])
    const manifest = buildManifest(root)
    assert.deepEqual(manifest.counts, { page: 2, api: 1, total: 3, dynamicPages: 0 })
    assert.deepEqual(
      manifest.routes.map((r) => r.path),
      ['/a', '/api/x', '/b'],
    )
  })

  it('ignores files that are not routes', () => {
    const root = fixtureTree([
      'page.tsx',
      'layout.tsx',
      'loading.tsx',
      'page.css',
      'not-a-route.ts',
    ])
    assert.deepEqual(
      enumerateRoutes(root).map((r) => r.path),
      ['/'],
    )
  })
})
