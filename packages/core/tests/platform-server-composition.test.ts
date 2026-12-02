import { describe, expect, it } from 'vitest'
import {
  analyseCompositionRoot,
  describeCompositionFailure,
  exportedNames,
  splitStatements,
  stripComments,
} from '../src/platform-server/composition'

const pure = `export { dispatch, prototypeExemplarRouteJson, routes, type Route } from './routes/index'\n`

describe('composition-root purity (PLAT-1775)', () => {
  it('accepts a single re-export clause and lists its names', () => {
    const report = analyseCompositionRoot(pure)
    expect(report.pure).toBe(true)
    expect(report.violations).toEqual([])
    expect(report.exports).toEqual(['dispatch', 'prototypeExemplarRouteJson', 'routes', 'Route'])
  })

  it('accepts several export statements and a type-only export', () => {
    const source = `${pure}export type { Handler } from './shared'\n`
    const report = analyseCompositionRoot(source)
    expect(report.pure).toBe(true)
    expect(report.exports).toContain('Handler')
  })

  it('fails when a handler is pasted into the composition file', () => {
    const source = `${pure}async function health(_req, res) { res.end('ok') }\n`
    const report = analyseCompositionRoot(source)
    expect(report.pure).toBe(false)
    expect(report.violations[0]?.token).toBe('async')
    expect(describeCompositionFailure(report)).toContain('must stay a pure re-export')
  })

  it('fails on a declaration, an import and a bare expression', () => {
    for (const offending of [
      'const routes = []',
      "import { x } from './x'",
      "console.log('boot')",
    ]) {
      expect(analyseCompositionRoot(`${pure}${offending}\n`).pure).toBe(false)
    }
  })

  it('ignores a commented-out handler', () => {
    const source = `${pure}// async function health() {}\n/* const x = 1 */\n`
    expect(analyseCompositionRoot(source).pure).toBe(true)
  })

  it('keeps a multi-line export clause as one statement', () => {
    const source = `export {\n  dispatch,\n  routes,\n} from './routes/index'\n`
    expect(splitStatements(stripComments(source))).toHaveLength(1)
    expect(analyseCompositionRoot(source).pure).toBe(true)
  })

  it('reports the alias a re-export exposes, not the local name', () => {
    expect(exportedNames("export { routes as routeTable } from './routes/index'")).toEqual([
      'routeTable',
    ])
  })

  it('says so plainly when the file is pure', () => {
    expect(describeCompositionFailure(analyseCompositionRoot(pure))).toBe(
      'composition root is a pure re-export',
    )
  })
})
