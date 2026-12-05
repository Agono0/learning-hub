/**
 * PLAT-1042 — headless route composition. `routes.ts` must stay a pure re-export, every area
 * table must contribute, and nothing may be registered twice.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  composeRouteNames,
  importedAreaModules,
  isMonolithResurrection,
  isPureReExport,
} from '../src/platform-headless-composition'

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')
const routesTs = read('apps/server/src/routes.ts')
const routesIndex = read('apps/server/src/routes/index.ts')

describe('routes.ts is a pure re-export (rule 1)', () => {
  it('is recognised as one', () => {
    expect(isPureReExport(routesTs)).toBe(true)
  })

  it('exports the surface index.ts depends on', () => {
    expect(routesTs).toContain('export { dispatch')
    expect(routesTs).toContain('routes')
    expect(routesTs).toContain("from './routes/index'")
  })
})

describe('a monolithic resurrection fails (rule 2)', () => {
  it('a file that defines handlers is not a pure re-export', () => {
    const monolith = `export function handleReview(req, res) { return res.end() }\n`
    expect(isPureReExport(monolith)).toBe(false)
    expect(isMonolithResurrection(monolith)).toBe(true)
  })
})

describe('every area module contributes (rule 3)', () => {
  it('the composer imports area modules', () => {
    const areas = importedAreaModules(routesIndex)
    expect(areas.length).toBeGreaterThanOrEqual(15)
    expect(areas).toContain('cognitive')
    expect(areas).toContain('review')
  })

  it('composition reports duplicates and empty areas', () => {
    const { names, duplicates, emptyAreas } = composeRouteNames({
      review: ['GET /review', 'POST /review'],
      cognitive: ['GET /review', 'GET /cognitive'],
      empty: [],
    })
    expect(names).toEqual(['GET /review', 'POST /review', 'GET /cognitive'])
    expect(duplicates).toEqual(['GET /review'])
    expect(emptyAreas).toEqual(['empty'])
  })

  it('a clean composition has neither', () => {
    const { duplicates, emptyAreas } = composeRouteNames({
      a: ['GET /a'],
      b: ['GET /b'],
    })
    expect(duplicates).toEqual([])
    expect(emptyAreas).toEqual([])
  })
})
