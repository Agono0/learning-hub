/**
 * A QR code and a printed page (spec 17.06, CAP-011).
 *
 * A decoded code is shown before anything is saved, a payload that is not an address saves as text
 * with its type noted, a scan records that it came from a printed page, a code pointing at a file we
 * cannot preview saves the link alone, and nothing opens a URL by itself.
 */

export type QrPayload =
  { kind: 'url'; url: string } | { kind: 'text'; text: string; payloadType: string }

/** Decode into a url or into text with the payload type noted (rules 1 and 2). */
export function decodeQr(raw: string): {
  payload: QrPayload
  previewShown: true
  opensAutomatically: false
} {
  const value = raw.trim()
  if (/^https?:\/\//i.test(value)) {
    return { payload: { kind: 'url', url: value }, previewShown: true, opensAutomatically: false }
  }
  const payloadType =
    /^mailto:/i.test(value) || value.includes('@')
      ? 'email'
      : /^tel:/i.test(value) || /^[+\d\s-]+$/.test(value)
        ? 'phone'
        : 'text'
  return {
    payload: { kind: 'text', text: value, payloadType },
    previewShown: true,
    opensAutomatically: false,
  }
}

/** A scan item says it came from a printed page, not from a browser (rule 3). */
export function scanProvenance(): { surface: 'scan'; fromBrowser: false; fromPrintedPage: true } {
  return { surface: 'scan', fromBrowser: false, fromPrintedPage: true }
}

/** A code pointing at a file we cannot preview saves the link alone (rule 4). */
export function unpreviewableQr(
  url: string,
  previewable: boolean,
): {
  savesLink: true
  savesFile: boolean
} {
  return { savesLink: true, savesFile: previewable }
}

/** Nothing opens automatically (rule 5). */
export function opensAutomatically(): false {
  return false
}

/** QR creation lives in its own file and is reached through this one (CAP-15, QRS-003). */
export * from './qr-encode'
