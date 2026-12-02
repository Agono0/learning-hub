/**
 * Merge rules (spec 05.49, KNW-620 to KNW-622).
 */
import { describe, expect, it } from 'vitest'
import { planMergePreview } from '../src/knowledge/merge'
import type { MergeNote } from '../src/knowledge/merge'

const note = (over: Partial<MergeNote> = {}): MergeNote => ({
  id: 'n-target',
  title: 'Target',
  body: 'target body',
  aliases: [],
  tags: [],
  properties: {},
  workspaceId: 'w1',
  ...over,
})

describe('planMergePreview refusals', () => {
  it('refuses a note merged into itself', () => {
    const n = note()
    expect(planMergePreview(n, n)).toEqual({ ok: false, code: 'same-note' })
  })

  it('refuses a locked target or source', () => {
    expect(planMergePreview(note({ locked: true }), note({ id: 'n-src' }))).toEqual({
      ok: false,
      code: 'locked-target',
    })
    expect(planMergePreview(note(), note({ id: 'n-src', locked: true }))).toEqual({
      ok: false,
      code: 'locked-source',
    })
  })
})
