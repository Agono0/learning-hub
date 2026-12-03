import { describe, expect, it } from 'vitest'
import { exportsHttpMethod, findProblems } from './check-handler-reachability.mjs'

const handler = (rel, source = 'export const POST = withRoute(async () => {})') => ({ rel, source })
const shim = (rel) => `export { POST } from '@/server/handlers/${rel}/route'`

describe('findProblems', () => {
  it('passes a handler that an app/api route imports', () => {
    const problems = findProblems({
      handlers: [handler('databases/[id]/views')],
      apiSources: [shim('databases/[id]/views')],
      exemptions: {},
    })
    expect(problems).toEqual([])
  })
  it('names a handler with no app/api route', () => {
    const problems = findProblems({
      handlers: [handler('databases/[id]/merge')],
      apiSources: [],
      exemptions: {},
    })
    expect(problems).toEqual([
      { rel: 'databases/[id]/merge', kind: 'unreachable', note: expect.any(String) },
    ])
  })
  it('accepts a route served under a different prefix, because it looks at the import', () => {
    const problems = findProblems({
      handlers: [handler('calendar')],
      apiSources: [shim('calendar')],
      exemptions: {},
    })
    expect(problems).toEqual([])
  })
  it('accepts an exemption that states a reason', () => {
    const problems = findProblems({
      handlers: [handler('internal/only')],
      apiSources: [],
      exemptions: { 'internal/only': 'Called only by the digest scheduler inside the server, never over HTTP.' },
    })
    expect(problems).toEqual([])
  })
  it('rejects a bare or short exemption', () => {
    const problems = findProblems({
      handlers: [handler('internal/only')],
      apiSources: [],
      exemptions: { 'internal/only': 'internal' },
    })
    expect(problems.map((p) => p.kind)).toEqual(['bare-exemption'])
  })
  it('rejects an exemption for a handler that is now reachable or gone', () => {
    const reachable = findProblems({
      handlers: [handler('a/b')],
      apiSources: [shim('a/b')],
      exemptions: { 'a/b': 'A reason that is long enough to count.' },
    })
    expect(reachable.map((p) => p.kind)).toEqual(['stale-exemption'])
    const gone = findProblems({
      handlers: [],
      apiSources: [],
      exemptions: { 'x/y': 'A reason that is long enough to count.' },
    })
    expect(gone.map((p) => p.kind)).toEqual(['stale-exemption'])
  })
  it('ignores a module that exports no HTTP method', () => {
    expect(exportsHttpMethod('export const helper = 1')).toBe(false)
    expect(exportsHttpMethod("export { GET, POST } from './x'")).toBe(true)
    const problems = findProblems({
      handlers: [{ rel: 'helpers/only', source: 'export const helper = 1' }],
      apiSources: [],
      exemptions: {},
    })
    expect(problems).toEqual([])
  })
})
