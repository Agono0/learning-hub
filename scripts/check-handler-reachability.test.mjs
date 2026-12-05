import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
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
    assert.deepEqual(problems, [])
  })
  it('names a handler with no app/api route', () => {
    const problems = findProblems({
      handlers: [handler('databases/[id]/merge')],
      apiSources: [],
      exemptions: {},
    })
    assert.deepEqual(
      problems.map((p) => ({ rel: p.rel, kind: p.kind })),
      [{ rel: 'databases/[id]/merge', kind: 'unreachable' }],
    )
    assert.equal(typeof problems[0].note, 'string')
  })
  it('accepts a route served under a different prefix, because it looks at the import', () => {
    const problems = findProblems({
      handlers: [handler('calendar')],
      apiSources: [shim('calendar')],
      exemptions: {},
    })
    assert.deepEqual(problems, [])
  })
  it('accepts an exemption that states a reason', () => {
    const problems = findProblems({
      handlers: [handler('internal/only')],
      apiSources: [],
      exemptions: {
        'internal/only': 'Called only by the digest scheduler inside the server, never over HTTP.',
      },
    })
    assert.deepEqual(problems, [])
  })
  it('rejects a bare or short exemption', () => {
    const problems = findProblems({
      handlers: [handler('internal/only')],
      apiSources: [],
      exemptions: { 'internal/only': 'internal' },
    })
    assert.deepEqual(
      problems.map((p) => p.kind),
      ['bare-exemption'],
    )
  })
  it('rejects an exemption for a handler that is now reachable or gone', () => {
    const reachable = findProblems({
      handlers: [handler('a/b')],
      apiSources: [shim('a/b')],
      exemptions: { 'a/b': 'A reason that is long enough to count.' },
    })
    assert.deepEqual(
      reachable.map((p) => p.kind),
      ['stale-exemption'],
    )
    const gone = findProblems({
      handlers: [],
      apiSources: [],
      exemptions: { 'x/y': 'A reason that is long enough to count.' },
    })
    assert.deepEqual(
      gone.map((p) => p.kind),
      ['stale-exemption'],
    )
  })
  it('ignores a module that exports no HTTP method', () => {
    assert.equal(exportsHttpMethod('export const helper = 1'), false)
    assert.equal(exportsHttpMethod("export { GET, POST } from './x'"), true)
    const problems = findProblems({
      handlers: [{ rel: 'helpers/only', source: 'export const helper = 1' }],
      apiSources: [],
      exemptions: {},
    })
    assert.deepEqual(problems, [])
  })
})
