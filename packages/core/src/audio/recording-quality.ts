/**
 * Recording quality for the two places the app records a voice (spec 13, settings > audio).
 *
 * `audio.recording-quality` is a device row with two choices, and until now both of them recorded
 * at whatever the browser picked: the capture panel's note recorder and the oral exam take
 * recorder each called `new MediaRecorder(stream)` with no options, so the row was a control that
 * changed nothing.
 *
 * The numbers are the encoder's target bit rate, not a promise about the file: a browser is free to
 * ignore the hint (Safari does for some containers), which is why the copy says "quality", not a
 * size. Speech at 64 kbps mono is transparent for a note; 128 kbps is for a take that may be
 * listened back to closely or re-encoded later.
 */

export type RecordingQuality = 'standard' | 'high'

/** Bits per second asked of the encoder for one quality choice. */
export function recordingBitrate(quality: RecordingQuality): number {
  return quality === 'high' ? 128_000 : 64_000
}

/**
 * The options for `new MediaRecorder(stream, ...)`. An unknown stored value records at the
 * standard rate rather than at the browser's default, so a corrupted setting never silently
 * produces a larger file than the person asked for.
 */
export function recorderOptions(quality: string): { audioBitsPerSecond: number } {
  return { audioBitsPerSecond: recordingBitrate(quality === 'high' ? 'high' : 'standard') }
}
