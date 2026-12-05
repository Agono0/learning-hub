import { describe, expect, it } from 'vitest'
import {
  DUPLICATE_NEVER_CARRIED,
  DUPLICATE_NAME_SUFFIX,
  duplicateBoundaries,
  duplicateRun,
  planDuplicate,
} from '../src/admin/duplicate-workspace'

const base = {
  actorIsOwner: true,
  actorId: 'u1',
  sourceId: 'w1',
  sourceName: 'Atlas',
  requestedName: null,
  includeContent: true,
  planLimits: { cards: 1000, media_bytes: 5_000_000 },
  contentUsage: { cards: 400, media_bytes: 1_000_000 },
}

describe('duplicating a workspace (DWS-001 to DWS-003)', () => {
  it('carries structure and settings always, content by choice, and never people', () => {
    const plan = planDuplicate(base)
    if (!plan.ok) throw new Error(plan.reason)
    expect(plan.carried).toEqual(['structure', 'settings', 'content'])
    expect(plan.leftBehind.map((l) => l.what)).toEqual([...DUPLICATE_NEVER_CARRIED])
    expect(plan.memberCount).toBe(1)
    expect(plan.name).toBe(`Atlas${DUPLICATE_NAME_SUFFIX}`)
  })

  it('refuses a non-owner and names the meter when the content will not fit', () => {
    expect(planDuplicate({ ...base, actorIsOwner: false }).ok).toBe(false)
    const tooBig = planDuplicate({ ...base, contentUsage: { cards: 5000, media_bytes: 1_000_000 } })
    expect(tooBig.ok).toBe(false)
    if (tooBig.ok) throw new Error('expected a refusal')
    expect(tooBig.offendingMeter).toBe('cards')
    expect(tooBig.reason).toContain('Nothing was copied')
  })

  it('copies structure only when the content switch is off', () => {
    const plan = planDuplicate({ ...base, includeContent: false })
    if (!plan.ok) throw new Error(plan.reason)
    expect(plan.carried).toEqual(['structure', 'settings'])
    expect(plan.carriesContent).toBe(false)
  })

  it('lets the owner rename the copy before the run', () => {
    const plan = planDuplicate({ ...base, requestedName: 'Atlas Two' })
    if (!plan.ok) throw new Error(plan.reason)
    expect(plan.name).toBe('Atlas Two')
  })

  it('leaves no partial workspace when the run fails', () => {
    const failed = duplicateRun({
      manifest: {
        copied: ['notes'],
        leftBehind: [{ what: 'members', why: 'no copied membership' }],
      },
      succeeded: false,
      stoppedAt: 'cards',
      visibleWorkspace: false,
    })
    expect(failed.jobRecord).toEqual({ outcome: 'failed', stoppedAt: 'cards' })
    expect(failed.partialWorkspaceRemoved).toBe(true)
    expect(failed.workspaceVisible).toBe(false)
    const done = duplicateRun({
      manifest: { copied: ['notes', 'cards'], leftBehind: [] },
      succeeded: true,
      stoppedAt: null,
      visibleWorkspace: true,
    })
    expect(done.jobRecord.outcome).toBe('completed')
    expect(done.workspaceVisible).toBe(true)
  })

  it('keeps no link and locks no source', () => {
    const bounds = duplicateBoundaries()
    expect(bounds.sourceLocked).toBe(false)
    expect(bounds.linkAfterCopy).toBe(false)
    expect(bounds.editsPropagate).toBe(false)
  })
})
