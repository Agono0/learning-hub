/**
 * Audio shared from another app or recorded on a watch (spec 17.05, VOX-004).
 *
 * A shared audio file is accepted in m4a, mp3, wav or opus and converted to the storage format. The
 * watch path needs the paired phone within thirty seconds; otherwise the recording stays on the
 * watch and is offered later. A file over the limit is refused with the limit named, the source app
 * is recorded when the platform gives it, and the transcription policy applies unchanged.
 */

export const AUDIO_SHARE_TYPES = [
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'audio/opus',
] as const
export const AUDIO_SHARE_MAX_BYTES = 200 * 1024 * 1024
export const WATCH_WAIT_MS = 30_000

/** Accept a shared audio file and name the format it is converted to (rules 1 and 3). */
export function acceptSharedAudio(
  mimeType: string,
  byteSize: number,
): {
  accepted: boolean
  convertsTo: 'opus' | null
  reason: 'unsupported-type' | 'too-large' | null
  limitBytes: number
} {
  const mime = mimeType.toLowerCase().split(';')[0].trim()
  if (byteSize > AUDIO_SHARE_MAX_BYTES) {
    return {
      accepted: false,
      convertsTo: null,
      reason: 'too-large',
      limitBytes: AUDIO_SHARE_MAX_BYTES,
    }
  }
  if (!AUDIO_SHARE_TYPES.includes(mime as (typeof AUDIO_SHARE_TYPES)[number])) {
    return {
      accepted: false,
      convertsTo: null,
      reason: 'unsupported-type',
      limitBytes: AUDIO_SHARE_MAX_BYTES,
    }
  }
  return { accepted: true, convertsTo: 'opus', reason: null, limitBytes: AUDIO_SHARE_MAX_BYTES }
}

/** The watch keeps the recording when the phone does not answer within thirty seconds (rule 2). */
export function watchPath(
  phoneReachable: boolean,
  waitedMs: number,
): { deliverNow: boolean; keepOnWatch: boolean; offerLater: boolean } {
  if (phoneReachable && waitedMs <= WATCH_WAIT_MS) {
    return { deliverNow: true, keepOnWatch: false, offerLater: false }
  }
  return { deliverNow: false, keepOnWatch: true, offerLater: true }
}

/** The source app is recorded when the platform provides it (rule 4). */
export function audioSourceApp(sourceApp: string | null): {
  sourceApp: string | null
  recorded: boolean
} {
  const value = sourceApp !== null && sourceApp.trim().length > 0 ? sourceApp.trim() : null
  return { sourceApp: value, recorded: value !== null }
}

/** The transcription policy from VOX-002 applies unchanged to a shared or watch recording (rule 5). */
export function sharedAudioTranscription(): { usesProviderPolicy: true; separateSetting: false } {
  return { usesProviderPolicy: true, separateSetting: false }
}
