/**
 * Every capability a route names is one the catalog declares (#2736).
 *
 * `packages/core/src/workspace/capabilities.ts` is the list of abilities a workspace can grant, and
 * the roles screen is generated from it. A route that asks for a name the catalog does not declare
 * is gated by a capability nothing can grant: either the route refuses everyone, or the check it
 * looks like it does is not the one it does, and no screen can show the ability to grant it.
 *
 * The table this reads is generated (`scripts/gen-key-route-policy.mjs`), so a route added tomorrow
 * is measured the moment it exists, and a route whose named capability drifts fails here instead of
 * shipping. The names come from the same generator the ratchet uses, which reads only quoted
 * literals in the argument list, so a capability passed as a variable is counted as a capability
 * read and not as a name; that is the generator's `capability` verdict and this test does not
 * invent a name for it.
 */
import { describe, expect, it } from 'vitest'
import { CAPABILITIES, isCapabilityId } from '@learning-hub/core/workspace/capabilities'
import { rowBounds } from '../../../scripts/gen-key-route-policy.mjs'
import policy from '@/lib/key-route-policy.json'

const table = policy as unknown as {
  routes: Record<string, Record<string, string>>
  bounds: Record<string, { need: string | null; write: boolean; keyNeeds: string[] | null }>
}

/** Every capability name a method names, from the verdict or from the bound it records. */
function namedCapabilities(): Set<string> {
  const named = new Set<string>()
  for (const methods of Object.values(table.routes)) {
    for (const row of Object.values(methods)) {
      for (const verdict of rowBounds(row)) {
        if (verdict.startsWith('capability:')) named.add(verdict.slice('capability:'.length))
      }
    }
  }
  for (const bound of Object.values(table.bounds)) {
    for (const need of bound.keyNeeds ?? []) named.add(need)
  }
  return named
}

describe('the capabilities routes name are catalog capabilities', () => {
  it('finds the names at all, so the assertion below is not vacuous', () => {
    const named = namedCapabilities()
    // A generator change that stopped reporting names would leave the set empty, and an empty set
    // passes an "every member is in the catalog" check without measuring anything.
    expect(named.size).toBeGreaterThan(30)
    expect(Object.keys(table.routes).length).toBeGreaterThan(500)
  })

  it('names no capability the catalog does not declare', () => {
    const unknown = [...namedCapabilities()].filter((id) => !isCapabilityId(id)).sort()
    expect(unknown).toEqual([])
  })

  it('reads a name the catalog does not declare as unknown, so the check can fail', () => {
    expect(isCapabilityId('courses.bank.manage.typo')).toBe(false)
    expect(CAPABILITIES.length).toBeGreaterThan(30)
  })
})
