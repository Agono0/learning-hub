/**
 * `findProblems` on its own, with synthetic trees (#6958).
 *
 * These eight cases used to live in `scripts/check-hub-registry.test.mjs`, a directory no vitest
 * project collects, so they ran nowhere and `check:unrun-tests` carried an exemption whose reason
 * said exactly that. `apps/web/tests/hub-registry.test.ts` tests the live tree; these test the
 * checker's verdicts on inputs the live tree rarely offers: an unregistered handler, an import
 * nobody adds, an add of a variable nobody imports, the same module added twice, and the three
 * exemption verdicts.
 */
import { describe, expect, it } from 'vitest'
import { findProblems } from '../../../scripts/check-hub-registry.mjs'

interface Handler {
  rel: string
  source: string
}

const handler = (rel: string): Handler => ({
  rel,
  source: 'export const POST = withRoute(async () => {})',
})

const registryWith = (pairs: [string, string][]) =>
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
    expect(problems).toEqual([])
  })

  it('names a handler the registry never imports', () => {
    const problems = findProblems({
      handlers: [handler('nearby/conflicts')],
      registry: registryWith([]),
      exemptions: {},
    })
    expect(problems).toEqual([
      { rel: 'nearby/conflicts', kind: 'unregistered', note: expect.any(String) },
    ])
  })

  it('names an import that is never add()ed', () => {
    const problems = findProblems({
      handlers: [handler('a/b')],
      registry: `import * as ab from '../server/handlers/a/b/route'\n`,
      exemptions: {},
    })
    expect(problems.map((p) => p.kind)).toEqual(['imported-not-added'])
  })

  it('names an add() of a variable no import defines', () => {
    const problems = findProblems({
      handlers: [],
      registry: `add('a/b', nothingImported)\n`,
      exemptions: {},
    })
    expect(problems.map((p) => p.kind)).toEqual(['added-not-imported'])
  })

  it('names the same module added twice at one path', () => {
    const problems = findProblems({
      handlers: [handler('a/b')],
      registry: `${registryWith([['a/b', 'ab']])}\nadd('a/b', ab)`,
      exemptions: {},
    })
    expect(problems.map((p) => p.kind)).toEqual(['duplicate-add'])
  })

  it('accepts an exemption that states a reason', () => {
    const problems = findProblems({
      handlers: [handler('web/only')],
      registry: registryWith([]),
      exemptions: { 'web/only': 'Serves a Next-only edge the hub runtime never exposes.' },
    })
    expect(problems).toEqual([])
  })

  it('rejects a bare or short exemption', () => {
    const problems = findProblems({
      handlers: [handler('web/only')],
      registry: registryWith([]),
      exemptions: { 'web/only': 'web' },
    })
    expect(problems.map((p) => p.kind)).toEqual(['bare-exemption'])
  })

  it('rejects an exemption for a handler that is now registered or gone', () => {
    const registered = findProblems({
      handlers: [handler('a/b')],
      registry: registryWith([['a/b', 'ab']]),
      exemptions: { 'a/b': 'A reason that is long enough to count.' },
    })
    expect(registered.map((p) => p.kind)).toEqual(['stale-exemption'])
    const gone = findProblems({
      handlers: [],
      registry: registryWith([]),
      exemptions: { 'x/y': 'A reason that is long enough to count.' },
    })
    expect(gone.map((p) => p.kind)).toEqual(['stale-exemption'])
  })
})
