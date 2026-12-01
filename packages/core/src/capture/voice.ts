/**
 * Voice notes in the capture box (spec 17.02, QCP-005).
 *
 * Recording is local and shows elapsed time and a level meter, and stops at ten minutes with the
 * limit stated (rule 1). On-device transcription is the default where it exists; elsewhere the note
 * saves audio only and offers transcription (rule 2). Cloud transcription is off by default, names
 * the provider and says the audio leaves the device (rule 3). The transcript is editable and marked
 * machine made (rule 4), the audio lives in the same encrypted store as other attachments (rule 5),
 * and a failed transcription keeps the audio and offers a retry (rule 6).
 *
 * Pure: the platform capability and the person's choice go in, one decision comes out.
 */

/** QCP-005 rule 1: the recording limit, ten minutes. */
export const VOICE_MAX_MS = 10 * 60 * 1000

export type TranscriptSource = 'device' | 'cloud' | 'none'

export interface VoicePolicyInput {
  /** Whether the platform has on-device transcription. */
  onDeviceAvailable: boolean
  /** QCP-005 rule 3: the person turned cloud transcription on, which is off by default. */
  cloudEnabled: boolean
  providerName: string | null
}

export interface VoicePlan {
  transcription: TranscriptSource
  /** QCP-005 rule 3: shown before the first upload, never after. */
  leavesDevice: boolean
  providerName: string | null
  /** QCP-005 rule 2: offered when there is no transcription at all. */
  offersTranscription: boolean
}

export function voicePlan(input: VoicePolicyInput): VoicePlan {
  if (input.onDeviceAvailable)
    return {
      transcription: 'device',
      leavesDevice: false,
      providerName: null,
      offersTranscription: false,
    }
  if (input.cloudEnabled && input.providerName !== null)
    return {
      transcription: 'cloud',
      leavesDevice: true,
      providerName: input.providerName,
      offersTranscription: false,
    }
  return {
    transcription: 'none',
    leavesDevice: false,
    providerName: null,
    offersTranscription: true,
  }
}

/** QCP-005 rule 1: the meter and the limit, from the elapsed time. */
export function recordingState(elapsedMs: number): {
  elapsedMs: number
  atLimit: boolean
  stopsAtMs: number
} {
  return {
    elapsedMs: Math.max(0, elapsedMs),
    atLimit: elapsedMs >= VOICE_MAX_MS,
    stopsAtMs: VOICE_MAX_MS,
  }
}

/** QCP-005 rule 4: a machine made transcript is marked as such. */
export function transcriptLabel(source: TranscriptSource): {
  machineMade: boolean
  template: string | null
} {
  return source === 'none'
    ? { machineMade: false, template: null }
    : { machineMade: true, template: 'capture.voice.machineMade' }
}

/** QCP-005 rule 6: a failed transcription keeps the audio and offers one retry. */
export function transcriptionFailure(audioRef: string): {
  audioRef: string
  retry: true
  droppedAudio: false
} {
  return { audioRef, retry: true, droppedAudio: false }
}

/** QCP-005 rule 3: cloud transcription is off unless the person turned it on. */
export function cloudDefault(): { enabled: false } {
  return { enabled: false }
}
