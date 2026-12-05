/**
 * The one shared check every capture path uses, and the cuts that go with it (spec 17.03, SHR-004).
 *
 * This entry exists because the paths on main disagree. The extension returns `null` for a selection
 * of only white space with no reason, so the person sees nothing; the command line prints a usage
 * line and exits 1; the HUD trims and silently does nothing. All three are the same decision, so it
 * lives here once (rule 9) and every caller asks this module.
 *
 * Two cuts are also fixed here. The card front on main cuts at 1000 UTF-16 units, which can end in
 * half an emoji, and a title is cut at 300 characters the same way. Both cuts here stop before a
 * surrogate pair instead of splitting it.
 */

/** The card front cap, in UTF-16 units, matching the deck path on main. */
export const SHARE_TEXT_CUT = 1000
/** The request title cap, matching the clip preview. */
export const SHARE_TITLE_CUT = 300

export type ShareRefusalReason = 'empty' | 'unsupported-url' | 'too-large'

export interface TrimResult {
  kind: 'accept' | 'refuse'
  text: string
  reason: ShareRefusalReason | null
  template: string | null
}

/**
 * Trim, then refuse when nothing is left (rule 9). The refusal carries a message template so every
 * caller shows the same sentence instead of staying silent.
 */
export function trimThenRefuse(raw: string | null | undefined): TrimResult {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (text.length === 0) {
    return { kind: 'refuse', text: '', reason: 'empty', template: 'capture.share.empty' }
  }
  return { kind: 'accept', text, reason: null, template: null }
}

/** True when the cut would land in the middle of a surrogate pair, which is what breaks the emoji. */
export function splitsSurrogate(text: string, index: number): boolean {
  if (index <= 0 || index >= text.length) return false
  const before = text.charCodeAt(index - 1)
  const at = text.charCodeAt(index)
  return before >= 0xd800 && before <= 0xdbff && at >= 0xdc00 && at <= 0xdfff
}

/** Cut without splitting a surrogate pair; the extra unit is dropped, so the result is never longer. */
export function cutSafely(text: string, limit: number): { text: string; truncated: boolean } {
  if (limit <= 0) return { text: '', truncated: text.length > 0 }
  if (text.length <= limit) return { text, truncated: false }
  const end = splitsSurrogate(text, limit) ? limit - 1 : limit
  return { text: text.slice(0, end), truncated: true }
}

/** The card front: collapsed white space runs, then a safe cut at the cap. */
export function cardFront(
  raw: string,
  limit: number = SHARE_TEXT_CUT,
): { text: string; truncated: boolean } {
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  return cutSafely(collapsed, limit)
}

const UNSUPPORTED_SCHEMES = ['ftp:', 'chrome:', 'file:', 'javascript:', 'data:', 'about:']

/**
 * Whether a shared address can be saved. Upper case https is accepted, as the extension accepts it
 * on main (rule 3); a scheme the app cannot open is refused with a named reason.
 */
export function isShareableUrl(raw: string | null | undefined): boolean {
  if (typeof raw !== 'string') return false
  const value = raw.trim()
  if (value.length === 0) return false
  const lower = value.toLowerCase()
  if (UNSUPPORTED_SCHEMES.some((scheme) => lower.startsWith(scheme))) return false
  return lower.startsWith('https://') || lower.startsWith('http://')
}

/** A title for a request: blank becomes absent, and a long one is cut without breaking a character. */
export function requestTitle(raw: string | null | undefined): string | null {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (value.length === 0) return null
  return cutSafely(value, SHARE_TITLE_CUT).text
}

/** A payload over the size limit is refused with a reason and is never retried (SHR-010 rule 5). */
export function tooLarge(byteSize: number, limitBytes: number): boolean {
  return byteSize > limitBytes
}

/** The kinds a share sheet can hand over; anything else arrives as 'unknown'. */
export type SharedKind =
  'text' | 'url' | 'note' | 'image' | 'file' | 'contact' | 'audio' | 'unknown'

/** The local unsupported-share log keeps at most this many entries (SHR-004). */
export const UNSUPPORTED_LOG_MAX = 50

export interface UnsupportedMessage {
  receivedKind: SharedKind
  /** What the app takes, in the words the person is shown. */
  supported: ['text', 'a web address', 'a note']
  /** Shown only when text exists to save. */
  saveAsText: boolean
}

/**
 * What an unsupported share says: which kind arrived, what the app takes, and whether there is
 * text to keep as a note instead of nothing (SHR-004).
 */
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

/**
 * The local log of unsupported shares keeps the kind, the app and a time, never the payload, and
 * at most UNSUPPORTED_LOG_MAX entries, so a share the app could not take still leaves a count
 * without keeping what the person shared (SHR-004).
 */
export function logUnsupported(
  log: readonly UnsupportedLogEntry[],
  entry: UnsupportedLogEntry,
): UnsupportedLogEntry[] {
  return [...log, { kind: entry.kind, appId: entry.appId, at: entry.at }].slice(
    -UNSUPPORTED_LOG_MAX,
  )
}
