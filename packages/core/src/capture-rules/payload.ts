/**
 * Learning HUB: the one shared check for a capture payload (SHR-004, QCP-002).
 * Trim, refuse when empty, cut on whole code points, and say what was
 * received. Detection runs locally with no network call.
 */

export const FRONT_LIMIT = 1000
export const TITLE_LIMIT = 120
export const UNSUPPORTED_LOG_MAX = 50
export const MAX_FILE_BYTES = 25 * 1024 * 1024

/** Cuts on code points, never inside a surrogate pair, with no mark added. */
export function cutCodePoints(text: string, limit: number): string {
  const chars = Array.from(text)
  return chars.length <= limit ? text : chars.slice(0, limit).join('')
}

/** Whitespace runs collapse to one space, then the result is cut. */
export function cardFront(selection: string | undefined | null): string | null {
  if (selection == null) return null
  const t = selection.replace(/\s+/g, ' ').trim()
  return t === '' ? null : cutCodePoints(t, FRONT_LIMIT)
}

export type PayloadCheck = { ok: true; text: string } | { ok: false; reason: 'empty' }

/** The share sheet never calls save when the trimmed result is empty. */
export function checkText(raw: string | undefined | null): PayloadCheck {
  const t = (raw ?? '').trim()
  return t === '' ? { ok: false, reason: 'empty' } : { ok: true, text: t }
}

const SUPPORTED_SCHEMES = ['http:', 'https:']

export function usableAddress(raw: string | undefined | null): string | null {
  if (!raw) return null
  try {
    const u = new URL(raw.trim())
    return SUPPORTED_SCHEMES.includes(u.protocol) ? u.href : null
  } catch {
    return null
  }
}

export type SharedKind =
  'text' | 'url' | 'note' | 'image' | 'file' | 'contact' | 'audio' | 'unknown'

export interface UnsupportedMessage {
  receivedKind: SharedKind
  supported: ['text', 'a web address', 'a note']
  /** Shown only when text exists to save. */
  saveAsText: boolean
}

export function unsupportedMessage(kind: SharedKind, text: string | undefined): UnsupportedMessage {
  return {
    receivedKind: kind,
    supported: ['text', 'a web address', 'a note'],
    saveAsText: !!text && text.trim() !== '',
  }
}

export interface UnsupportedLogEntry {
  kind: SharedKind
  appId: string
  at: number
}

/** The local log keeps the kind, the app and a time, never the payload, and at most 50 entries. */
export function logUnsupported(
  log: readonly UnsupportedLogEntry[],
  entry: UnsupportedLogEntry,
): UnsupportedLogEntry[] {
  return [...log, { kind: entry.kind, appId: entry.appId, at: entry.at }].slice(
    -UNSUPPORTED_LOG_MAX,
  )
}

export type ItemType = 'text' | 'link' | 'image' | 'voice' | 'file'

export interface DetectInput {
  text?: string
  clipboardImage?: boolean
  fileBytes?: number
  voiceRequested?: boolean
}

export type Detection =
  | { type: ItemType; refused?: undefined }
  | { refused: 'file-too-large'; limitBytes: number; type?: undefined }

/**
 * A URL as the only content is a link. A URL inside other text stays text. A
 * clipboard image is an image. A file over the limit is refused before it is
 * attached. A voice note starts only on an explicit request.
 */
export function detectType(i: DetectInput): Detection {
  if (i.voiceRequested) return { type: 'voice' }
  if (i.fileBytes !== undefined) {
    return i.fileBytes > MAX_FILE_BYTES
      ? { refused: 'file-too-large', limitBytes: MAX_FILE_BYTES }
      : { type: 'file' }
  }
  if (i.clipboardImage) return { type: 'image' }
  const t = (i.text ?? '').trim()
  if (t !== '' && !/\s/.test(t) && usableAddress(t)) return { type: 'link' }
  return { type: 'text' }
}
