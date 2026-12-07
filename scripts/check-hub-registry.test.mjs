// Run: node --test scripts/check-hub-registry.test.mjs
//
// Converted from vitest: `scripts/` has no vitest project, so the vitest import made this file
// impossible to collect under the only runner that reaches it (`node --test`), and it died in
// vitest's `initSuite` before a single case ran. `check-unrun-tests` carried a stated reason for it
// rather than running it, which recorded the problem instead of fixing it.
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { findProblems } from './check-hub-registry.mjs'

const handler = (rel) => ({ rel, source: 'export const POST = withRoute(async () => {})' })
const registryWith = (pairs) =>
  pairs
    .map(
      ([rel, mod]) =>
        `import * as ${mod} from '../server/handlers/${rel}/route'\nadd('${rel}', ${mod})`,
    )
    .join('\n')

describe('findProblems', () => {
  it('passes a handler the registry imports and adds', () => {
    const problems = findProblems({
      handlers: [handler('databases/[id]/views')],
      registry: registryWith([['databases/[id]/views', 'databaseViews']]),
      exemptions: {},
    })
    assert.deepEqual(problems, [])
  })

  it('names a handler the registry never imports', () => {
    const problems = findProblems({
      handlers: [handler('nearby/conflicts')],
      registry: registryWith([]),
      exemptions: {},
    })
    assert.equal(problems.length, 1)
    assert.equal(problems[0].rel, 'nearby/conflicts')
    assert.equal(problems[0].kind, 'unregistered')
    assert.equal(typeof problems[0].note, 'string')
  })

  it('names an import that is never add()ed', () => {
    const problems = findProblems({
      handlers: [handler('a/b')],
      registry: `import * as ab from '../server/handlers/a/b/route'\n`,
      exemptions: {},
    })
    assert.deepEqual(
      problems.map((p) => p.kind),
      ['imported-not-added'],
    )
  })

  it('names an add() of a variable no import defines', () => {
    const problems = findProblems({
      handlers: [],
      registry: `add('a/b', nothingImported)\n`,
      exemptions: {},
    })
    assert.deepEqual(
      problems.map((p) => p.kind),
      ['added-not-imported'],
    )
  })

  it('names the same module added twice at one path', () => {
    const problems = findProblems({
      handlers: [handler('a/b')],
      registry: `${registryWith([['a/b', 'ab']])}\nadd('a/b', ab)`,
      exemptions: {},
    })
    assert.deepEqual(
      problems.map((p) => p.kind),
      ['duplicate-add'],
    )
  })

  it('accepts an exemption that states a reason', () => {
    const problems = findProblems({
      handlers: [handler('web/only')],
      registry: registryWith([]),
      exemptions: { 'web/only': 'Serves a Next-only edge the hub runtime never exposes.' },
    })
    assert.deepEqual(problems, [])
  })

  it('rejects a bare or short exemption', () => {
    const problems = findProblems({
      handlers: [handler('web/only')],
      registry: registryWith([]),
      exemptions: { 'web/only': 'web' },
    })
    assert.deepEqual(
      problems.map((p) => p.kind),
      ['bare-exemption'],
    )
  })

  it('rejects an exemption for a handler that is now registered or gone', () => {
    const registered = findProblems({
      handlers: [handler('a/b')],
      registry: registryWith([['a/b', 'ab']]),
      exemptions: { 'a/b': 'A reason that is long enough to count.' },
    })
    assert.deepEqual(
      registered.map((p) => p.kind),
      ['stale-exemption'],
    )
    const gone = findProblems({
      handlers: [],
      registry: registryWith([]),
      exemptions: { 'x/y': 'A reason that is long enough to count.' },
    })
    assert.deepEqual(
      gone.map((p) => p.kind),
      ['stale-exemption'],
    )
  })
})
