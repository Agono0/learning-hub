// Run: node --test scripts/check-hub-registry.test.mjs
//
// The cases for `findProblems`, the rule behind `check:hub-registry`: every hub handler the registry
// imports is added, every add() names an import, and an exemption is a sentence rather than a word.
//
// Why this is `node:test` and not `vitest`. It was written against vitest and sat in `scripts/`,
// which no vitest project includes, so no runner collected it: `check-unrun-tests` exempted it with
// a stated reason that said, in its own words, that nothing could run it (issue #6958). A test file
// nothing runs is not coverage, and the gate that exists to say so was the thing keeping quiet about
// it. `check:tooling` runs `node --test` over the files listed there, so this one is listed there.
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

test('findProblems: passes a handler the registry imports and adds', () => {
  const problems = findProblems({
    handlers: [handler('databases/[id]/views')],
    registry: registryWith([['databases/[id]/views', 'databaseViews']]),
    exemptions: {},
  })
  assert.deepEqual(problems, [])
})

test('findProblems: names a handler the registry never imports', () => {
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

test('findProblems: names an import that is never add()ed', () => {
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

test('findProblems: names an add() of a variable no import defines', () => {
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

test('findProblems: names the same module added twice at one path', () => {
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

test('findProblems: accepts an exemption that states a reason', () => {
  const problems = findProblems({
    handlers: [handler('web/only')],
    registry: registryWith([]),
    exemptions: { 'web/only': 'Serves a Next-only edge the hub runtime never exposes.' },
  })
  assert.deepEqual(problems, [])
})

test('findProblems: rejects a bare or short exemption', () => {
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

test('findProblems: rejects an exemption for a handler that is now registered or gone', () => {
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
