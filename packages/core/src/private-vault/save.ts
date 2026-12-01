/**
 * A save that cannot be written (ENC-411). Pure policy: the person keeps their text, nothing
 * reports success, and nothing is queued that cannot be written.
 */

export interface SaveSpaceFailure {
  template: 'vault.save.no-space'
  megabytesNeeded: number
  /** The text stays in the editor, unsaved (rule 1). */
  textKeptInEditor: true
  unsavedMarker: true
  /** Rule 2: the text is in memory only, and the error says so. */
  memoryOnly: true
  /** Rule 3: one action copies the whole text out. */
  copyAction: 'copy-all'
  /** Rule 5: a failed space save is never queued. */
  queued: false
  /** Rule 6: the previous version is untouched and no new version is recorded. */
  previousVersionIntact: true
  /** Rule 7: sizes are logged, never the content. */
  logFields: readonly ['attemptedBytes', 'freeBytes']
}

/** ENC-411 rule 1: the error names the megabytes needed. */
export function saveFailure(facts: {
  attemptedBytes: number
  freeBytes: number
}): SaveSpaceFailure {
  const needed = Math.max(0, Math.ceil((facts.attemptedBytes - facts.freeBytes) / (1024 * 1024)))
  return {
    template: 'vault.save.no-space',
    megabytesNeeded: needed,
    textKeptInEditor: true,
    unsavedMarker: true,
    memoryOnly: true,
    copyAction: 'copy-all',
    queued: false,
    previousVersionIntact: true,
    logFields: ['attemptedBytes', 'freeBytes'],
  }
}

/** ENC-411 rule 4: the save is retried when free space rises above the floor, unasked. */
export function retryWhenSpaceReturns(freeBytes: number, floorBytes: number): boolean {
  return freeBytes >= floorBytes
}

/** ENC-411 rule 5: a queued write that cannot be written is worse than a visible failure. */
export function failedSaveIsQueued(): false {
  return false
}

/** ENC-411 rule 7: the debug log holds sizes and never the content. */
export function saveFailureLogFields(): readonly string[] {
  return ['attemptedBytes', 'freeBytes']
}
