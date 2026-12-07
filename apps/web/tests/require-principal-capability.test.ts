/**
 * The capability a route names is a catalog id (#2736).
 *
 * Two layers here, and both matter. The type layer is the enforcement: `requirePrincipal`'s option
 * is `CapabilityId`, so a name the catalog does not know, and a plain `string`, are refused when the
 * program is compiled rather than at request time with `capability_missing`. The runtime layer
 * guards the catalog itself: unique ids, and every id the route table asks for is one of them.
 *
 * The calls below sit inside a function that is never invoked. They exist for the compiler; both
 * `@ts-expect-error` lines are load-bearing, and deleting either one fails a typecheck.
 */
import { describe, expect, it } from 'vitest'
import {
  CAPABILITIES,
  ROUTE_CAPABILITIES,
  type CapabilityId,
} from '@learning-hub/core/workspace/capabilities'

type RequirePrincipal = typeof import('@/lib/auth').requirePrincipal

declare const requirePrincipal: RequirePrincipal
declare const req: Request
declare const loose: string

function capabilityOptionTypeProbes(): void {
  // A catalog id, written out at the call site.
  requirePrincipal(req, { capability: 'content.read' })
  // Through the route table, whose entries keep their own literal type.
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsRead })
  // Through a module-level constant, which keeps the literal it was declared with.
  const PAIR = 'devices.pair'
  requirePrincipal(req, { capability: PAIR })
  // Through a union of catalog ids.
  const billing: 'billing.view' | 'billing.manage' = 'billing.view'
  requirePrincipal(req, { capability: billing })
  // @ts-expect-error a name the catalog does not know
  requirePrincipal(req, { capability: 'not.a.capability' })
  // @ts-expect-error a plain string is not a capability
  requirePrincipal(req, { capability: loose })
}

describe('the capability catalog', () => {
  it('has no duplicate ids', () => {
    const ids = CAPABILITIES.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('contains every id the route table asks for', () => {
    const ids = new Set<string>(CAPABILITIES.map((c) => c.id))
    const missing = Object.values(ROUTE_CAPABILITIES).filter((id) => !ids.has(id))
    expect(missing).toEqual([])
  })

  it('knows the six ids routes asked for before the catalog did', () => {
    const ids = new Set<string>(CAPABILITIES.map((c) => c.id))
    const six: CapabilityId[] = [
      'anki.sync',
      'cognitive.metacognition',
      'devices.pair',
      'journal.privacy',
      'platform.intake',
      'tutor.practice',
    ]
    expect(six.filter((id) => !ids.has(id))).toEqual([])
  })
})
