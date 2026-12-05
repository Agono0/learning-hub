import { describe, expect, it } from 'vitest'
import { exportBundle } from '../src/private-vault/document-marks'
import {
  MARK_MEDIA_CAP_BYTES,
  MARKS_LIMITS,
  afterNewVersion,
  anchor,
  assistantPick,
  exportMarks,
  markRecord,
  marksBundle,
  marksLimits,
  noteMedia,
  rotateMarks,
  searchMarks,
} from '../src/private-vault'

const MIB = 1024 * 1024

describe('marks limits', () => {
  it('lists the six things a mark cannot do', () => {
    expect(marksLimits()).toEqual(MARKS_LIMITS)
    expect(MARKS_LIMITS.length).toBe(6)
    expect(MARKS_LIMITS).toContain('aMarkCannotHideHowManyMarksExist')
  })

  it('returns the same list on every call', () => {
    expect(marksLimits()).toBe(MARKS_LIMITS)
  })
})

describe('markRecord', () => {
  const mark = {
    start: 10,
    end: 42,
    colour: 'yellow',
    note: 'worth a second read',
    anchorHash: 'a1b2c3',
  }

  it('holds a range, a colour and an optional note', () => {
    expect(markRecord(mark).fields).toEqual(['start', 'end', 'colour', 'note', 'anchorHash'])
  })

  it('is stored beside the file and never inside it', () => {
    const record = markRecord(mark)
    expect(record.storedBesideFile).toBe(true)
    expect(record.insideTheFile).toBe(false)
    expect(record.changesTheFile).toBe(false)
    expect(record.encryptedWithDocumentKey).toBe(true)
  })

  it('admits the number of marks is visible', () => {
    expect(markRecord(mark).countIsVisible).toBe(true)
  })
})

describe('anchor', () => {
  it('keeps the position and the hash and no anchor text', () => {
    const made = anchor({ start: 3, end: 9, anchorHash: 'ff00' })
    expect(made.byPosition).toEqual({ start: 3, end: 9 })
    expect(made.byAnchorHash).toBe('ff00')
    expect(made.holdsAnchorText).toBe(false)
  })

  it('works on right to left text', () => {
    expect(anchor({ start: 0, end: 1, anchorHash: 'ab' }).worksOnRightToLeftText).toBe(true)
  })
})

describe('afterNewVersion', () => {
  it('keeps matching marks and orphans the rest without dropping them', () => {
    const next = afterNewVersion({ anchorsMatched: 5, anchorsLost: 2 })
    expect(next.kept).toBe(5)
    expect(next.orphaned).toBe(2)
    expect(next.orphansAreDropped).toBe(false)
  })
})

describe('marksBundle', () => {
  it('carries its own key and no document text', () => {
    const bundle = marksBundle({ recipientHasDocument: true })
    expect(bundle.ownKey).toBe(true)
    expect(bundle.holdsDocumentText).toBe(false)
    expect(bundle.anchorRevealsText).toBe(false)
    expect(bundle.recipientSeesMarks).toBe(true)
    expect(bundle.withoutDocument).toBeNull()
  })

  it('shows marks as orphaned to a recipient without the document', () => {
    const bundle = marksBundle({ recipientHasDocument: false })
    expect(bundle.recipientSeesMarks).toBe(false)
    expect(bundle.withoutDocument).toBe('orphaned')
  })

  it('admits an anchor hash can be tested by someone who has the text', () => {
    expect(marksBundle({ recipientHasDocument: false }).hashTestableByHolder).toBe(true)
  })
})

describe('noteMedia', () => {
  it('holds a placeholder while the vault is locked', () => {
    expect(noteMedia({ bytes: MIB, locked: true }).placeholderWhileLocked).toBe(true)
    expect(noteMedia({ bytes: MIB, locked: false }).placeholderWhileLocked).toBe(false)
  })

  it('never caches media in plain form and follows the media rules', () => {
    const media = noteMedia({ bytes: MIB, locked: false })
    expect(media.plainCache).toBe(false)
    expect(media.followsMediaRules).toBe(true)
    expect(media.mediaGoesWithTheNote).toBe(true)
  })

  it('applies the ten megabyte cap', () => {
    expect(MARK_MEDIA_CAP_BYTES).toBe(10 * MIB)
    expect(noteMedia({ bytes: 10 * MIB, locked: false }).withinCap).toBe(true)
    expect(noteMedia({ bytes: 10 * MIB + 1, locked: false }).withinCap).toBe(false)
  })
})

describe('searchMarks', () => {
  it('returns nothing while locked and matches after unlock', () => {
    expect(searchMarks({ locked: true, matches: 3 }).results).toBe(0)
    expect(searchMarks({ locked: false, matches: 3 }).results).toBe(3)
  })

  it('keeps the index local and logs no queries', () => {
    const search = searchMarks({ locked: false, matches: 1 })
    expect(search.indexHoldsTextAndColours).toBe(true)
    expect(search.logsQueries).toBe(false)
    expect(search.showsAnchorTextAfterUnlock).toBe(true)
    expect(search.indexGrowsWithMarks).toBe(true)
  })
})

describe('exportMarks', () => {
  it('needs the confirm for a plain export and none for an encrypted one', () => {
    expect(exportMarks({ encrypted: false, confirmed: false, notes: 4 }).made).toBe(false)
    expect(exportMarks({ encrypted: false, confirmed: true, notes: 4 }).made).toBe(true)
    expect(exportMarks({ encrypted: true, confirmed: false, notes: 4 }).made).toBe(true)
  })

  it('names the number of notes in the confirm', () => {
    expect(exportMarks({ encrypted: false, confirmed: true, notes: 4 }).confirmNamesNotes).toBe(4)
  })

  it('holds anchors and notes and admits a plain export is a copy', () => {
    const made = exportMarks({ encrypted: false, confirmed: true, notes: 2 })
    expect(made.holdsAnchorText).toBe(true)
    expect(made.holdsNotes).toBe(true)
    expect(made.plainExportIsACopy).toBe(true)
  })

  it('keeps a bundle export to hashes', () => {
    expect(exportBundle()).toEqual({
      holdsHashesOnly: true,
      holdsNotes: false,
      holdsDocumentText: false,
    })
  })
})

describe('assistantPick', () => {
  it('covers named marks only and keeps the rest out of the context', () => {
    const pick = assistantPick({ picked: ['m1'], used: false })
    expect(pick.coversNamedMarksOnly).toBe(true)
    expect(pick.unpickedMarksInContext).toBe(false)
    expect(pick.sheetShowsDestination).toBe(true)
  })

  it('is single use', () => {
    expect(assistantPick({ picked: ['m1'], used: false }).singleUse).toBe(true)
    expect(assistantPick({ picked: ['m1'], used: true }).singleUse).toBe(false)
  })

  it('says a picked mark has left the device and an unpicked one has not', () => {
    expect(assistantPick({ picked: ['m1'], used: false }).sentMarkHasLeftTheDevice).toBe(true)
    expect(assistantPick({ picked: [], used: false }).sentMarkHasLeftTheDevice).toBe(false)
  })
})

describe('rotateMarks', () => {
  it('re-encrypts the marks and keeps the anchors', () => {
    const rotated = rotateMarks({ stopped: false, marksLeft: 0 })
    expect(rotated.reencrypted).toBe(true)
    expect(rotated.anchorsUnchanged).toBe(true)
    expect(rotated.opensWithNewKey).toBe(true)
    expect(rotated.keepsOldKeyWhenStopped).toBe(false)
  })

  it('keeps the old key and counts what is left when a rotation stops', () => {
    const stopped = rotateMarks({ stopped: true, marksLeft: 7 })
    expect(stopped.reencrypted).toBe(false)
    expect(stopped.opensWithNewKey).toBe(false)
    expect(stopped.keepsOldKeyWhenStopped).toBe(true)
    expect(stopped.statusCountsLeft).toBe(7)
  })
})
