/**
 * Voice notes in the vault (spec 27.28, ENC-1132..1139).
 *
 * Audio recorded for the vault is written in encrypted chunks as it is made,
 * never as a plain file, and playback decodes into a private buffer that is
 * cleared when the vault locks. Nothing here records, encrypts or plays:
 * callers supply chunk counts, clocks and buffers, and this module states what
 * is stored, what is dropped and what the product cannot promise.
 */

export const RECORDING_CHUNK_SECONDS = 30
export const TRIM_CONFIRM_FRACTION = 0.9
export const LOCK_STOPS_PLAYBACK_MS = 1000

export const RECORDING_LIMITS = [
  'aRecordingCannotHideAVoice',
  'aRecordingCannotProtectSoundOthersHear',
  'aRecordingCannotStopAnotherPersonRecording',
  'aRecordingCannotMakeATranscriptRight',
  'aRecordingCannotProtectMemoryWhileRecording',
  'aRecordingCannotDecideLegalRules',
] as const

export function recordingLimits(): readonly string[] {
  return RECORDING_LIMITS
}

/** ENC-1132: a recording is encrypted as it is made. */
export function recordingChunks(input: { seconds: number; crashedAfter: number }): {
  chunkSeconds: number
  chunks: number
  ownNoncePerChunk: true
  plainFileWritten: false
  readableAfterCrash: number
  itemKeyMadeAtStart: true
  memoryHoldsPlainAudio: true
} {
  const chunks = Math.max(1, Math.ceil(input.seconds / RECORDING_CHUNK_SECONDS))
  return {
    chunkSeconds: RECORDING_CHUNK_SECONDS,
    chunks,
    ownNoncePerChunk: true,
    plainFileWritten: false,
    readableAfterCrash: Math.min(chunks, input.crashedAfter),
    itemKeyMadeAtStart: true,
    memoryHoldsPlainAudio: true,
  }
}

export function recordingNeedsUnlock(input: { locked: boolean }): {
  canStart: boolean
  indicatorAlwaysVisible: true
} {
  return { canStart: !input.locked, indicatorAlwaysVisible: true }
}

/** ENC-1133: a transcript is made on the device and stored encrypted. */
export function transcriptRules(): {
  defaultOn: false
  madeBy: 'localModel'
  sentAnywhere: false
  ownMaskRule: true
  deletableWhileKeepingAudio: true
  canBeWrong: true
} {
  return {
    defaultOn: false,
    madeBy: 'localModel',
    sentAnywhere: false,
    ownMaskRule: true,
    deletableWhileKeepingAudio: true,
    canBeWrong: true,
  }
}

/** ENC-1134: no location, no device name, and a time rounded to the minute. */
export function recordingMetadata(input: { keepLocation: boolean; now: number }): {
  timeRoundedToMinute: number
  locationKept: boolean
  deviceNameStored: false
  sameFieldsWhenShared: true
} {
  const minute = 60 * 1000
  return {
    timeRoundedToMinute: Math.floor(input.now / minute) * minute,
    locationKept: input.keepLocation,
    deviceNameStored: false,
    sameFieldsWhenShared: true,
  }
}

/** ENC-1135: playback decodes to a private buffer and stops at lock. */
export function playback(input: { route: 'speaker' | 'headset' }): {
  route: 'speaker' | 'headset'
  stopsWithinMs: number
  bufferClearedAtLock: true
  fixedTitle: { key: 'vault.recording.playing' }
  lockScreenWaveform: false
} {
  return {
    route: input.route,
    stopsWithinMs: LOCK_STOPS_PLAYBACK_MS,
    bufferClearedAtLock: true,
    fixedTitle: { key: 'vault.recording.playing' },
    lockScreenWaveform: false,
  }
}

/** ENC-1136: an edit makes a new item and keeps the original until removed. */
export function trimRecording(input: { originalSeconds: number; keptSeconds: number }): {
  newItem: true
  newKey: true
  originalUnchanged: true
  asksConfirmation: boolean
  editedOnDecryptedCopyInMemory: true
  logNotes: 'thatAnEditHappened'
} {
  const kept = input.keptSeconds / Math.max(1, input.originalSeconds)
  return {
    newItem: true,
    newKey: true,
    originalUnchanged: true,
    asksConfirmation: kept < 1 - TRIM_CONFIRM_FRACTION,
    editedOnDecryptedCopyInMemory: true,
    logNotes: 'thatAnEditHappened',
  }
}

/** ENC-1137: a reminder to tell others, which decides no legal question. */
export function recordingReminder(input: { shownThisSession: boolean }): {
  shows: boolean
  oncePerSession: true
  canBeTurnedOff: true
  changesRecording: false
  claimsLegalAdvice: false
} {
  return {
    shows: !input.shownThisSession,
    oncePerSession: true,
    canBeTurnedOff: true,
    changesRecording: false,
    claimsLegalAdvice: false,
  }
}

export function workspaceStricterDefault(): { allowed: true; recordedAs: 'policy' } {
  return { allowed: true, recordedAs: 'policy' }
}

/** ENC-1138: a recording is shared as a wrap, never as a link to plain audio. */
export function shareRecording(input: { recipientHoldsKey: boolean; ended: boolean }): {
  wrapAndPointer: true
  plainAudioOnServer: false
  recipientCanListen: boolean
  oneRecordingPerShare: true
  wrapRemovedOnEnd: boolean
} {
  return {
    wrapAndPointer: true,
    plainAudioOnServer: false,
    recipientCanListen: input.recipientHoldsKey && !input.ended,
    oneRecordingPerShare: true,
    wrapRemovedOnEnd: input.ended,
  }
}
