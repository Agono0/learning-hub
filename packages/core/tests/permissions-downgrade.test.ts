/**
 * The downgrade decision (spec 11 PRM-102 rules 3 and 5): what the client says and does when the
 * answer from the access route narrows.
 */
import { describe, expect, it } from 'vitest'
import {
  DOWNGRADE_NOTICE_KEY,
  REMOVED_NOTICE_KEY,
  SAVE_BLOCKED_KEY,
  decideAccessChange,
  saveBlockedNotice,
} from '../src/permissions/downgrade'

const editor = { role: 'editor', level: 'edit' as const }
const viewer = { role: 'viewer', level: 'view' as const }
const owner = { role: 'owner', level: 'full' as const }

describe('a first read', () => {
  it('is not a change, so it says nothing', () => {
    const change = decideAccessChange({ before: null, after: viewer, editing: true })
    expect(change.kind).toBe('none')
    expect(change.noticeKey).toBeNull()
    expect(change.readOnly).toBe(false)
    expect(change.blockSave).toBe(false)
    expect(change.level).toBe('view')
  })
})

describe('a downgrade (rule 5)', () => {
  it('names the new role and makes an open editor read-only', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: true })
    expect(change).toMatchObject({
      kind: 'downgrade',
      level: 'view',
      readOnly: true,
      blockSave: true,
      noticeKey: DOWNGRADE_NOTICE_KEY,
      role: 'viewer',
    })
  })

  it('blocks no save when nothing is open, so a read-only tab is only read-only', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: false })
    expect(change.readOnly).toBe(true)
    expect(change.blockSave).toBe(false)
  })

  it('treats every narrower step the same way, not only editor to viewer', () => {
    const steps = [
      { before: owner, after: editor },
      { before: editor, after: { role: 'commenter', level: 'comment' as const } },
      { before: { role: 'commenter', level: 'comment' as const }, after: viewer },
    ]
    for (const step of steps) {
      expect(decideAccessChange({ ...step, editing: false }).kind).toBe('downgrade')
    }
  })

  it('keeps the draft: nothing in the answer asks for the text to be dropped', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: true })
    expect(Object.keys(change)).not.toContain('clearDraft')
    expect(change.readOnly).toBe(true)
  })
})

describe('an upgrade', () => {
  it('says nothing, because nobody needs a toast for more access', () => {
    const change = decideAccessChange({ before: viewer, after: editor, editing: true })
    expect(change.kind).toBe('upgrade')
    expect(change.noticeKey).toBeNull()
    expect(change.blockSave).toBe(false)
    expect(change.readOnly).toBe(false)
  })
})

describe('the same level under another name', () => {
  it('is not a change of access', () => {
    const change = decideAccessChange({
      before: { role: 'editor', level: 'edit' },
      after: { role: 'custom-editor-role', level: 'edit' },
      editing: true,
    })
    expect(change.kind).toBe('none')
    expect(change.noticeKey).toBeNull()
  })
})

describe('losing the workspace (rule 4)', () => {
  it('is its own answer, with no role to name', () => {
    const change = decideAccessChange({ before: editor, after: null, editing: true })
    expect(change).toMatchObject({
      kind: 'removed',
      level: null,
      readOnly: true,
      blockSave: true,
      noticeKey: REMOVED_NOTICE_KEY,
      role: null,
    })
  })
})

describe('the sentence a refused save shows', () => {
  it('names the new role on a downgrade', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: true })
    expect(saveBlockedNotice(change)).toEqual({ key: SAVE_BLOCKED_KEY, role: 'viewer' })
  })

  it('is the removal sentence when the workspace is gone', () => {
    const change = decideAccessChange({ before: editor, after: null, editing: true })
    expect(saveBlockedNotice(change)).toEqual({ key: REMOVED_NOTICE_KEY, role: null })
  })

  it('is null when the save is not blocked, so no editor shows a refusal it did not earn', () => {
    expect(
      saveBlockedNotice(decideAccessChange({ before: editor, after: viewer, editing: false })),
    ).toBeNull()
    expect(
      saveBlockedNotice(decideAccessChange({ before: viewer, after: editor, editing: true })),
    ).toBeNull()
  })
})
