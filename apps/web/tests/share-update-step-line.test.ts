/**
 * The subscriber's update line (UPN-001.2): the publisher's words when there are any, the counts
 * otherwise, and the local-edit note after either. The panel renders this and nothing else.
 */
import { describe, expect, it } from 'vitest'
import { stepLogLine } from '../src/components/share/UpdatesPanel'
import type { SyncPlanStepView } from '../src/components/share/types'

const step = (note?: string): SyncPlanStepView => ({
  version: 3,
  publishedAt: '2026-01-01T00:00:00.000Z',
  changelog: 'Update',
  ...(note === undefined ? {} : { note }),
  diff: { addedIds: ['a', 'b'], removedIds: [], changedIds: ['c'], unchangedIds: [] },
})

describe('stepLogLine', () => {
  it('shows the publisher note above the counts', () => {
    expect(stepLogLine(step('fixed two answers'))).toBe(
      'v3: fixed two answers (2 added, 1 changed, 0 removed) (kept locally)',
    )
  })

  it('falls back to the counts when the publisher wrote no note', () => {
    expect(stepLogLine(step())).toBe(
      'v3: The publisher updated this deck: 2 added, 1 changed, 0 removed (kept locally)',
    )
  })
})
