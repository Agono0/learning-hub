/** Voice note reports and hiding (COL-694). */
import { describe, expect, it } from 'vitest'
import { authorNoticeAfterHide, reportNote, restoreNote, visibleTo, type ReportableNote } from '../src/voice/safety'

const note: ReportableNote = { id: 'n1', authorId: 'a', hidden: false, authorNotifiedAboutHide: false }

describe('COL 694 reports hide a voice note', () => {
  it('a reported note is hidden from non-editors and visible to editors', () => {
    const hidden = reportNote(note)
    expect(visibleTo(hidden, 'viewer')).toBe(false)
    expect(visibleTo(hidden, 'editor')).toBe(true)
  })

  it('the author is told once when a note is hidden', () => {
    const first = authorNoticeAfterHide(reportNote(note))
    expect(first.notify).toBe(true)
    const second = authorNoticeAfterHide(first.note)
    expect(second.notify).toBe(false)
  })

  it('only an editor can restore a note', () => {
    const hidden = reportNote(note)
    expect(restoreNote(hidden, 'viewer').hidden).toBe(true)
    expect(restoreNote(hidden, 'owner').hidden).toBe(false)
  })
})
