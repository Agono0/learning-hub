import { describe, expect, it } from 'vitest'
import {
  compareSurfaces,
  describeParityGaps,
  isAtParity,
  type SurfaceEntry,
} from '../src/platform-server/parity'

const server: SurfaceEntry[] = ['GET /decks', 'POST /review', 'GET /healthz']
const web: SurfaceEntry[] = ['GET /decks', 'POST /review', 'GET /healthz', 'GET /today']
const mcp: SurfaceEntry[] = ['GET /decks', 'tool:decks.list']
const cli: SurfaceEntry[] = ['GET /decks', 'POST /review', 'GET /healthz', 'cli:review']

describe('surface parity (PLAT-1770)', () => {
  it('finds what every host declares and what each one is missing', () => {
    const report = compareSurfaces({ server, web, mcp, cli })
    expect(report.shared).toEqual(['GET /decks'])
    expect(report.gaps).toEqual([
      { entry: 'GET /healthz', missingFrom: ['mcp'] },
      { entry: 'POST /review', missingFrom: ['mcp'] },
    ])
  })

  it('separates entries only one host declares', () => {
    const report = compareSurfaces({ server, web, mcp, cli })
    expect(report.unique).toEqual([
      { entry: 'GET /today', host: 'web' },
      { entry: 'cli:review', host: 'cli' },
      { entry: 'tool:decks.list', host: 'mcp' },
    ])
  })

  it('collapses a duplicate inside one host rather than reporting it as parity', () => {
    const report = compareSurfaces({ server: [...server, 'GET /decks'], web })
    expect(report.gaps).toEqual([])
    // server and web agree on everything except /today, which only web declares
    expect(report.unique).toEqual([{ entry: 'GET /today', host: 'web' }])
  })

  it('reports parity only when the sets are identical', () => {
    expect(isAtParity(compareSurfaces({ server, web: server }))).toBe(true)
    expect(isAtParity(compareSurfaces({ server, web }))).toBe(false)
  })

  it('writes one readable line per gap', () => {
    const report = compareSurfaces({ server, web: [] })
    expect(describeParityGaps(report)).toEqual([])
    const partial = compareSurfaces({ server, web, mcp })
    expect(describeParityGaps(partial)).toContain('POST /review is missing from mcp')
  })

  it('handles a single host without inventing gaps', () => {
    const report = compareSurfaces({ server })
    expect(report.gaps).toEqual([])
    expect(report.shared).toEqual(['GET /decks', 'GET /healthz', 'POST /review'])
  })
})
