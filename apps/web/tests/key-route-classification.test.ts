/**
 * The shapes a key-route classification has to get right, and the guard that keeps the next helper
 * from going stale.
 *
 * `apps/web/tests/key-route-policy.test.ts` asks whether the committed table matches the handlers.
 * That question cannot catch a table that is wrong about a shape the same way twice: a helper that
 * bounds a key by a capability its caller names reads, from its own body, as `capability:` with no
 * name, so every route gating through it was classified `refuse` while it refused every key. The four
 * vault history writes were exactly that, and `requireVaultHistoryScope` is the shape:
 * `requirePrincipal(req, { capability })` where `capability` is the helper's own parameter.
 *
 * Three things are asserted here, each on the real sources:
 *
 *   the four vault history writes  a named capability (`vault.write`) in the session column and
 *                                  `refuse` in the key column, both on main and with the pre-#6654
 *                                  identity-first ordering put back, so the answer does not depend
 *                                  on that reorder staying in place
 *   the published form submit      `public` in the session column, with the reason in the seed data
 *                                  rather than in a comment, because a comment cannot be compared
 *                                  with anything
 *   the shape guard                no exported handler helper takes its capability from its caller
 *                                  without a `KEY_CHECKS` entry saying which argument carries the name
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildKeyRoutePolicy,
  KEY_CHECKS,
  policyOfBody,
  PUBLIC_BY_DESIGN,
} from '../../../scripts/gen-key-route-policy.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const handlers = join(root, 'apps/web/src/server/handlers')

const VAULT_WRITES = ['delete', 'limit', 'pin', 'sync']

function source(rel: string) {
  return readFileSync(join(root, rel), 'utf8')
}

/** The method body, from `export const POST` to the end of the file. */
function postBody(text: string) {
  const at = text.indexOf('export const POST')
  expect(at, 'the file has no POST handler to read').toBeGreaterThan(-1)
  return text.slice(at)
}

/** Comments carry no policy, and a doc comment that says `capability` is not a capability read. */
function withoutComments(text: string) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
}

describe('the vault history writes are a named capability, not an identity-only route', () => {
  it.each(VAULT_WRITES)('%s names vault.write', (name) => {
    const file = join(handlers, 'vault/history', name, 'route.ts')
    expect(policyOfBody(postBody(readFileSync(file, 'utf8')), root, file)).toBe(
      'capability:vault.write',
    )
  })

  it.each(VAULT_WRITES)('%s still names it with the pre-#6654 ordering', (name) => {
    const file = join(handlers, 'vault/history', name, 'route.ts')
    const text = readFileSync(file, 'utf8')
    const anchor = 'withRoute(async (req: Request) => {'
    expect(text.includes(anchor), `${name} no longer starts its handler with ${anchor}`).toBe(true)
    // #6654 moved `requirePrincipal(req)` after the body read. Put it back where it was: the
    // classification must come from the helper's own capability argument either way.
    const reordered = text.replace(anchor, `${anchor}\n  requirePrincipal(req)`)
    expect(policyOfBody(postBody(reordered), root, file)).toBe('capability:vault.write')
  })

  it('says so in the generated table for every one of the four', () => {
    // The session column carries the capability the helper was handed; the key column says `refuse`,
    // because `requireVaultHistoryScope` hands that capability to `requirePrincipal` and never to a
    // key, so no key reaches these methods at all.
    const fresh = buildKeyRoutePolicy(root)
    for (const name of VAULT_WRITES) {
      const entry = fresh.routes[`/api/vault/history/${name}`]?.POST
      expect(entry?.session).toBe('capability:vault.write')
      expect(entry?.key).toBe('refuse')
    }
  })
})

describe('a route whose credential is the public id is public by design, in the data', () => {
  const key = 'POST /api/f/[publicId]/submit'

  it('is classified public rather than refuse', () => {
    const entry = buildKeyRoutePolicy(root).routes['/api/f/[publicId]/submit']?.POST
    expect(entry?.session).toBe('public')
    // The seed answers for the session, which this route does not bound. The key column is a
    // separate question and it still refuses every key - which is the seed's own reason.
    expect(entry?.key).toBe('refuse')
  })

  it('carries its reason in the seed, and the reason says what refuses a key', () => {
    const why = PUBLIC_BY_DESIGN.get(key)
    expect(typeof why).toBe('string')
    expect(why).toMatch(/publicId is the only credential/)
    expect(why).toMatch(/refuses an API key/)
  })

  it('agrees with the authority the seed answers to', () => {
    // `PUBLIC_ROUTES` in core is the list a seed is checked against; the seed cannot make a route
    // public on its own.
    expect(source('packages/core/src/permissions/guard.ts')).toMatch(
      /'api\/f\/\[publicId\]\/submit':/,
    )
  })
})

describe('a helper that takes its capability from its caller is in KEY_CHECKS', () => {
  /** Every `.ts` file under the handler tree, so a new helper directory is scanned too. */
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry)
      if (statSync(path).isDirectory()) return files(path)
      return path.endsWith('.ts') ? [path] : []
    })
  }

  /** Exported functions, their parameter list, and the body they own. */
  function exportedFunctions(text: string) {
    const clean = withoutComments(text)
    const out: { name: string; params: string; body: string }[] = []
    for (const m of clean.matchAll(/export (?:async )?function (\w+)\(([\s\S]*?)\)\s*(?::[^{]*)?\{/g)) {
      const start = m.index ?? 0
      const next = clean.indexOf('\nexport ', start + 1)
      out.push({
        name: m[1],
        params: m[2],
        body: clean.slice(start, next === -1 ? clean.length : next),
      })
    }
    return out
  }

  /**
   * The capability argument a helper hands `requirePrincipal`, when that argument is one of the
   * helper's own parameters: the name is only at the call site, so the table has to say where.
   */
  function capabilityFromCaller(params: string, body: string) {
    const values: string[] = []
    for (const call of body.matchAll(/requirePrincipal\(([\s\S]*?)\)/g)) {
      const named = /capability:\s*([A-Za-z_$][\w$]*)/.exec(call[1])
      if (named) values.push(named[1])
      else if (/\bcapability\b/.test(call[1])) values.push('capability')
    }
    return values.filter((value) =>
      new RegExp(`(^|[^\\w$.])${value}\\b(?!\\s*\\()`).test(params),
    )
  }

  const named = new Set(KEY_CHECKS.map((entry) => entry.name as string))
  const found = files(handlers).flatMap((file) =>
    exportedFunctions(readFileSync(file, 'utf8'))
      .filter((fn) => capabilityFromCaller(fn.params, fn.body).length > 0)
      .map((fn) => ({ file: relative(root, file), name: fn.name })),
  )

  it('finds the shape at all, so a clean result means something', () => {
    // A guard that scans nothing passes every time. `requireVaultHistoryScope` is the shape this
    // test exists for, and it is in the tree, so it has to be found.
    expect(found.map((fn) => fn.name)).toContain('requireVaultHistoryScope')
  })

  it('has an entry for every helper of that shape', () => {
    const missing = found
      .filter((fn) => !named.has(fn.name))
      .map((fn) => `${fn.file}:${fn.name}`)
    expect(missing).toEqual([])
  })
})

describe('the ratchet is empty on this tree', () => {
  it('admits no mutating route on a seat with no capability named', () => {
    // The successor quantity: `refuse` in the key column means "no key reaches this method", which
    // is safety rather than a finding, so the ratchet counts the bucket that is still a hole - a key
    // let through because something checked the seat and named nothing.
    expect(buildKeyRoutePolicy(root).counts.seat).toBe(0)
  })

  it('and the baseline has nothing left to carry', () => {
    const baseline = JSON.parse(source('scripts/key-seat-ratchet-baseline.json')) as {
      count: number
      mutating: string[]
      reasons: Record<string, string>
    }
    expect(baseline.count).toBe(baseline.mutating.length)
    expect(baseline.mutating).toEqual([])
    expect(Object.keys(baseline.reasons)).toEqual([])
  })
})
