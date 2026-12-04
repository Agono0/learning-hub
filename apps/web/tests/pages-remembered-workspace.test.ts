/**
 * Which workspace the pages screen opens on (PGS-007, `workspaces/scope.ts`).
 *
 * The bug this pins down: `find(remembered) ?? workspaces[0]` does not pick a default, it can land
 * a person in a different workspace than the one they think they are in, and then they write there.
 * A remembered workspace that is gone resolves to nothing, and the screen is told which of the two
 * ways it is gone so it can name the next step.
 */
import { describe, expect, it } from 'vitest'
import { resolveRememberedWorkspace } from '@/components/pages/PageWorkspace'

// Real workspace ids are ULIDs; `requireWorkspace` refuses anything that is not one.
const A = '00000000000000000000000001'
const B = '00000000000000000000000002'
const live = (id: string) => ({ id, deletedAt: null })
const deleted = (id: string) => ({ id, deletedAt: 1000 })

describe('the workspace the pages screen opens on', () => {
  it('opens the remembered workspace while it is live', () => {
    expect(resolveRememberedWorkspace([live(A), live(B)], B)).toEqual({
      kind: 'resolved',
      id: B,
    })
  })

  it('does not fall back to the first workspace when the remembered one is deleted', () => {
    const resolved = resolveRememberedWorkspace([live(A), deleted(B)], B)
    // The old line answered 'a' here, which is another workspace than the one the person was in.
    expect(resolved).toEqual({ kind: 'deleted' })
  })

  it('does not fall back when the remembered workspace is not in the list at all', () => {
    expect(resolveRememberedWorkspace([live(A)], '00000000000000000000000003')).toEqual({
      kind: 'unavailable',
    })
  })

  it('treats a remembered value that is not a workspace id as unavailable, not as deleted', () => {
    expect(resolveRememberedWorkspace([live(A)], 'not-an-id')).toEqual({ kind: 'unavailable' })
  })

  it('opens the first live workspace only on a first visit, with nothing remembered', () => {
    expect(resolveRememberedWorkspace([deleted(B), live(A)], null)).toEqual({
      kind: 'first',
      id: A,
    })
    expect(resolveRememberedWorkspace([], null)).toEqual({ kind: 'none' })
  })
})
