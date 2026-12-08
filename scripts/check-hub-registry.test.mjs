// Run: node --test scripts/check-hub-registry.test.mjs
//
// The hub registry gate's own cases: a handler the registry never imports, an import it never adds,
// an add() of a variable no import defines, a module added twice, and the exemption rules. Each
// case builds the two strings `findProblems` reads, so a pass means the gate named the problem it
// was built to name.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findProblems } from './check-hub-registry.mjs'

const handler = (rel) => ({ rel, source: 'export const POST = withRoute(async () => {})' })
const registryWith = (pairs) =>
  pairs
    .map(
      ([rel, mod]) =>
        `import * as ${mod} from '../server/handlers/${rel}/route'\nadd('${rel}', ${mod})`,
    )
    .join('\n')

test('passes a handler the registry imports and adds', () => {
  const problems = findProblems({
    handlers: [handler('databases/[id]/views')],
    registry: registryWith([['databases/[id]/views', 'databaseViews']]),
    exemptions: {},
  })
  assert.deepEqual(problems, [])
})

test('names a handler the registry never imports', () => {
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

test('names an import that is never add()ed', () => {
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

test('names an add() of a variable no import defines', () => {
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

test('names the same module added twice at one path', () => {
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

test('accepts an exemption that states a reason', () => {
  const problems = findProblems({
    handlers: [handler('web/only')],
    registry: registryWith([]),
    exemptions: { 'web/only': 'Serves a Next-only edge the hub runtime never exposes.' },
  })
  assert.deepEqual(problems, [])
})

test('rejects a bare or short exemption', () => {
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

test('rejects an exemption for a handler that is now registered or gone', () => {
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
