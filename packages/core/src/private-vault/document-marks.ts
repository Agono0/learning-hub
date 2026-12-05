/**
 * Marks on a private document (spec 27.137, ENC-1292..1299).
 *
 * A highlight or a note on a vault document is a record beside the file,
 * encrypted with the document's key. The file itself never changes, so a new
 * version of the document keeps the marks whose anchors still match and keeps
 * the rest as orphans. Nothing here encrypts or hashes: callers supply the
 * anchors, the bundles and the counts.
 */

export const MARK_MEDIA_CAP_BYTES = 10 * 1024 * 1024

export const MARKS_LIMITS = [
  'aMarkCannotHideHowManyMarksExist',
  'aMarkCannotHideAnAnchorFromSomeoneWhoHasTheText',
  'aMarkCannotStopAPlainExportBeingACopy',
  'aMarkCannotTakeBackWhatARemovedPersonRead',
  'aMarkCannotKeepMediaSafeInMemoryWhileShown',
  'aMarkCannotUnsendAPickedMark',
] as const

export function marksLimits(): readonly string[] {
  return MARKS_LIMITS
}

export type Mark = {
  start: number
  end: number
  colour: string
  note: string | null
  anchorHash: string
}

/** ENC-1292: a mark is a range, a colour and an optional note, stored beside the file. */
export function markRecord(mark: Mark): {
  fields: readonly string[]
  storedBesideFile: true
  encryptedWithDocumentKey: true
  insideTheFile: false
  changesTheFile: false
  countIsVisible: true
} {
  return {
    fields: ['start', 'end', 'colour', 'note', 'anchorHash'],
    storedBesideFile: true,
    encryptedWithDocumentKey: true,
    insideTheFile: false,
    changesTheFile: false,
    countIsVisible: true,
  }
}

/** ENC-1292: the range is by position plus a short hash of the anchor text. */
export function anchor(input: { start: number; end: number; anchorHash: string }): {
  byPosition: { start: number; end: number }
  byAnchorHash: string
  holdsAnchorText: false
  worksOnRightToLeftText: true
} {
  return {
    byPosition: { start: input.start, end: input.end },
    byAnchorHash: input.anchorHash,
    holdsAnchorText: false,
    worksOnRightToLeftText: true,
  }
}

/** ENC-1292: a new version keeps the marks whose anchors match and orphans the rest. */
export function afterNewVersion(input: { anchorsMatched: number; anchorsLost: number }): {
  kept: number
  orphaned: number
  orphansAreDropped: false
} {
  return {
    kept: input.anchorsMatched,
    orphaned: input.anchorsLost,
    orphansAreDropped: false,
  }
}

/** ENC-1293: marks travel as their own bundle, with their own key. */
export function marksBundle(input: { recipientHasDocument: boolean }): {
  ownKey: true
  holdsDocumentText: false
  anchorRevealsText: false
  recipientSeesMarks: boolean
  withoutDocument: 'orphaned' | null
  hashTestableByHolder: true
} {
  return {
    ownKey: true,
    holdsDocumentText: false,
    anchorRevealsText: false,
    recipientSeesMarks: input.recipientHasDocument,
    withoutDocument: input.recipientHasDocument ? null : 'orphaned',
    hashTestableByHolder: true,
  }
}

/** ENC-1294: a note can hold an image or a sound, under the media rules. */
export function noteMedia(input: { bytes: number; locked: boolean }): {
  followsMediaRules: true
  placeholderWhileLocked: boolean
  plainCache: false
  withinCap: boolean
  mediaGoesWithTheNote: true
} {
  return {
    followsMediaRules: true,
    placeholderWhileLocked: input.locked,
    plainCache: false,
    withinCap: input.bytes <= MARK_MEDIA_CAP_BYTES,
    mediaGoesWithTheNote: true,
  }
}

/** ENC-1295: search over marks runs on the local index and returns nothing while locked. */
export function searchMarks(input: { locked: boolean; matches: number }): {
  results: number
  indexHoldsTextAndColours: true
  showsAnchorTextAfterUnlock: true
  logsQueries: false
  indexGrowsWithMarks: true
} {
  return {
    results: input.locked ? 0 : input.matches,
    indexHoldsTextAndColours: true,
    showsAnchorTextAfterUnlock: true,
    logsQueries: false,
    indexGrowsWithMarks: true,
  }
}

/** ENC-1296: an export is text with the anchors, and a plain one needs a confirm that names the count. */
export function exportMarks(input: { encrypted: boolean; confirmed: boolean; notes: number }): {
  made: boolean
  confirmNamesNotes: number
  holdsAnchorText: boolean
  holdsNotes: boolean
  plainExportIsACopy: true
} {
  return {
    made: input.encrypted || input.confirmed,
    confirmNamesNotes: input.notes,
    holdsAnchorText: true,
    holdsNotes: true,
    plainExportIsACopy: true,
  }
}

/** ENC-1296: a bundle export carries hashes only. */
export function exportBundle(): {
  holdsHashesOnly: true
  holdsNotes: false
  holdsDocumentText: false
} {
  return { holdsHashesOnly: true, holdsNotes: false, holdsDocumentText: false }
}

/** ENC-1297: marks reach an assistant only when picked, and a pick is single use. */
export function assistantPick(input: { picked: readonly string[]; used: boolean }): {
  coversNamedMarksOnly: true
  unpickedMarksInContext: false
  singleUse: boolean
  sheetShowsDestination: true
  sentMarkHasLeftTheDevice: boolean
} {
  return {
    coversNamedMarksOnly: true,
    unpickedMarksInContext: false,
    singleUse: !input.used,
    sheetShowsDestination: true,
    sentMarkHasLeftTheDevice: input.picked.length > 0,
  }
}

/** ENC-1298: a rotation re-encrypts the marks and leaves the anchors alone. */
export function rotateMarks(input: { stopped: boolean; marksLeft: number }): {
  reencrypted: boolean
  anchorsUnchanged: true
  opensWithNewKey: boolean
  keepsOldKeyWhenStopped: boolean
  statusCountsLeft: number
} {
  return {
    reencrypted: !input.stopped,
    anchorsUnchanged: true,
    opensWithNewKey: !input.stopped,
    keepsOldKeyWhenStopped: input.stopped,
    statusCountsLeft: input.marksLeft,
  }
}
