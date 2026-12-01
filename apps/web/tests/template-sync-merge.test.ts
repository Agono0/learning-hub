/**
 * The template studio loads the device store asynchronously. A draft the learner creates or edits
 * before that answer lands must survive it (it used to be replaced, which closed the open editor
 * and made the canvas disappear in the UI smoke run).
 */
import { describe, expect, it } from 'vitest'
import { createStarter, type StoredDraft } from '@learning-hub/core/template-editor'
import { mergeSyncedDrafts } from '../src/lib/templates-api'

const draft = (title: string): StoredDraft => {
  const doc = createStarter('blank', title)
  return { id: doc.templateId, updatedAt: 1, doc }
}

describe('mergeSyncedDrafts', () => {
  it('returns the server list untouched when nothing changed during the load', () => {
    const a = draft('A')
    const server = [draft('S')]
    const r = mergeSyncedDrafts(server, [a], [a])
    expect(r.drafts).toBe(server)
    expect(r.toUpload).toEqual([])
  })

  it('keeps a draft created while the load was in flight and asks for it to be uploaded', () => {
    const created = draft('New')
    const server = [draft('S')]
    const r = mergeSyncedDrafts(server, [], [created])
    expect(r.drafts.map((d) => d.id)).toContain(created.id)
    expect(r.drafts).toHaveLength(2)
    expect(r.toUpload).toEqual([created])
  })

  it('prefers the in-memory copy of a draft edited during the load', () => {
    const before = draft('Old')
    const edited = { ...before, updatedAt: 2 }
    const r = mergeSyncedDrafts([before], [before], [edited])
    expect(r.drafts).toEqual([edited])
    expect(r.drafts[0]).toBe(edited)
    expect(r.toUpload).toEqual([edited])
  })

  it('does not resurrect a draft the server no longer has when it was not touched', () => {
    const untouched = draft('Gone')
    const r = mergeSyncedDrafts([], [untouched], [untouched])
    expect(r.drafts).toEqual([])
  })
})
