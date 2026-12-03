/**
 * Type detection in the capture box (spec 17.02, QCP-002).
 *
 * The box takes text, a link, an image, a voice note or a file, detects the type and shows it
 * before saving, and the person can override it (rule 3). A pasted URL becomes a link item; a URL
 * that sits inside other text stays text (rules 1 and 2). A file over the limit is refused with the
 * limit named before it is attached (rule 4), a voice note records only on an explicit press
 * (rule 5), and detection makes no network call (rule 6).
 *
 * Pure: the type is decided from what the caller passes in, never from a fetch.
 */

export type CaptureKind = 'text' | 'link' | 'image' | 'voice' | 'file'

/** QCP-002 rule 4: the size a file may reach before it is refused, 25 MiB. */
export const CAPTURE_FILE_MAX_BYTES = 25 * 1024 * 1024

export interface PasteInput {
  text: string
  hasImage: boolean
  fileBytes: number | null
  recordingStarted: boolean
}

export interface Detection {
  kind: CaptureKind
  /** QCP-002 rule 4: the limit that refused the file, named before it is attached. */
  refusal: { limitBytes: number } | null
  /** QCP-002 rule 6: detection is local, and this is the checkable form of that. */
  usedNetwork: false
}

const URL_ONLY = /^(https?:\/\/|www\.)\S+$/i

/** QCP-002 rules 1, 2 and 4: the order is file, image, recording, url-only, text. */
export function detectCaptureType(input: PasteInput): Detection {
  if (input.fileBytes !== null && input.fileBytes > CAPTURE_FILE_MAX_BYTES)
    return { kind: 'file', refusal: { limitBytes: CAPTURE_FILE_MAX_BYTES }, usedNetwork: false }
  if (input.fileBytes !== null) return { kind: 'file', refusal: null, usedNetwork: false }
  if (input.hasImage) return { kind: 'image', refusal: null, usedNetwork: false }
  if (input.recordingStarted) return { kind: 'voice', refusal: null, usedNetwork: false }
  const text = input.text.trim()
  if (URL_ONLY.test(text)) return { kind: 'link', refusal: null, usedNetwork: false }
  return { kind: 'text', refusal: null, usedNetwork: false }
}

/** QCP-002 rule 3: the chip shows the detection and the person may change it. */
export function overrideKind(
  detection: Detection,
  chosen: CaptureKind,
): {
  kind: CaptureKind
  overridden: boolean
} {
  return { kind: chosen, overridden: chosen !== detection.kind }
}

/** QCP-002 rule 5: a voice note never starts by itself. */
export function recordingStarts(explicitPress: boolean): boolean {
  return explicitPress
}

/** QCP-002 rule 4: the refusal names the limit rather than only saying no. */
export function fileRefusalMessage(limitBytes: number): { template: string; limitBytes: number } {
  return { template: 'capture.detect.fileTooLarge', limitBytes }
}
