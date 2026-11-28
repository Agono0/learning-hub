import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { findDangling, routeResolves, toSegments } from '../../../scripts/check-api-flows.mjs'

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'api-flows-'))
  dirs.push(root)
  for (const [rel, body] of Object.entries(files)) {
    const full = join(root, rel)
    mkdirSync(join(full, '..'), { recursive: true })
    writeFileSync(full, body)
  }
  return root
}

describe('toSegments', () => {
  it('drops query strings, hashes and glued interpolations', () => {
    expect(toSegments('/api/decks?x=1')).toEqual(['decks'])
    expect(toSegments('/api/sync${id ? `?d=${id}` : ""}')).toEqual(['sync'])
    expect(toSegments('/api/decks/${id}/cards')).toEqual(['decks', '${id}', 'cards'])
    expect(toSegments('/api/')).toEqual([])
  })
})

describe('routeResolves', () => {
  const routes = [['decks'], ['decks', '[id]'], ['files', '[...path]'], ['(grp)', 'ping']]
  it('matches static, dynamic, catch-all and group routes', () => {
    expect(routeResolves(routes, ['decks'])).toBe(true)
    expect(routeResolves(routes, ['decks', '${id}'])).toBe(true)
    expect(routeResolves(routes, ['files', 'a', 'b'])).toBe(true)
    expect(routeResolves(routes, ['ping'])).toBe(true)
  })
  it('rejects unknown and too-deep paths', () => {
    expect(routeResolves(routes, ['nope'])).toBe(false)
    expect(routeResolves(routes, ['decks', '1', 'cards'])).toBe(false)
  })
})

describe('findDangling', () => {
  it('passes when every call has a route', () => {
    const root = fixture({
      'apps/web/app/api/decks/route.ts': 'export {}',
      'apps/web/app/page.tsx': "apiGet('/api/decks')",
    })
    expect(findDangling(root).dangling).toEqual([])
  })
  it('reports a call with no route, with file and line', () => {
    const root = fixture({
      'apps/web/app/api/decks/route.ts': 'export {}',
      'apps/web/app/page.tsx': "const a = 1\napiSend('/api/ghost', {})",
    })
    const { dangling } = findDangling(root)
    expect(dangling).toHaveLength(1)
    expect(dangling[0]).toMatchObject({ path: '/api/ghost', line: 2 })
  })
})
