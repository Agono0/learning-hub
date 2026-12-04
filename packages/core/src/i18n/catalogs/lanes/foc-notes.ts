/**
 * Message keys owned by lane foc-notes: session notes offline, on a shared device, and attached
 * to a subject (spec 08 file 26, AMB-2603 to AMB-2605). Add this lane's keys here, in both locales,
 * and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'focus.notes.queued': 'Saved on this device. It sends when you are back online.',
  'focus.notes.localOnly': 'Kept on this device for this session only.',
  'focus.notes.localFailed': 'This device would not store the note. Your text is still here.',
  'focus.notes.attach': 'Attach to {label}',
  'focus.notes.attached': 'Attached to {label}',
  'focus.notes.detach': 'Detach',
  'focus.notes.attachFailed': 'The note was not changed. Try again.',
  'focus.notes.unsyncedWarning': 'This note has not synced yet.',
  'focus.notesList.unsynced': 'Not synced yet',
  'focus.notesList.deletePending': 'Delete waiting to sync.',
  'focus.notesList.conflict': 'Other version kept',
  'focus.notesList.sharedNotice': 'On a shared device, notes stay for this session only.',
  'focus.notesList.sharedHidden': 'Past notes are hidden on a shared device.',
  'focus.notesList.sharedClear': 'Clear this device',
  'focus.notesList.sharedCleared': 'Removed the notes typed on this device.',
}
