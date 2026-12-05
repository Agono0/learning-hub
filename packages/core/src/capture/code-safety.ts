/**
 * Scanned code classification and link safety (spec 17.34 QRS-001, QRS-002, QRS-005).
 *
 * Pure. A scan result is text; this module says what kind of text it is and what to warn about
 * before the user acts. It never opens, resolves or follows anything: copy and open stay separate
 * actions in the UI and a redirect is never followed automatically. The warning lists are short and
 * incomplete on purpose; the UI says so.
 */

/** Hosts of well-known link shorteners. Data, not logic: extend the list, not the code. */
export const SHORTENER_HOSTS: readonly string[] = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
  'shorturl.at',
  'rb.gy',
  't.ly',
]

export type LinkWarning =
  'shortener' | 'punycode' | 'ip_host' | 'insecure_http' | 'credentials_in_url' | 'non_default_port'

export interface LinkSafety {
  /** The host to show in large text, lowercase, as the browser would connect to it. */
  host: string
  /** What to tell the user before they open the link. Text, never color alone. */
  warnings: LinkWarning[]
  /** True when the link has no warning. A clean result is not a guarantee the site is safe. */
  clean: boolean
}

/** Schemes a scan must never offer to open. */
const BLOCKED_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'file:', 'blob:']

/** Returns warnings for a scanned link, or null when it is not a web link. */
export function assessLink(input: string): LinkSafety | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const host = url.hostname.toLowerCase()
  const warnings: LinkWarning[] = []
  if (SHORTENER_HOSTS.some((s) => host === s || host.endsWith(`.${s}`))) warnings.push('shortener')
  if (host.split('.').some((label) => label.startsWith('xn--'))) warnings.push('punycode')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) warnings.push('ip_host')
  if (url.protocol === 'http:') warnings.push('insecure_http')
  if (url.username || url.password) warnings.push('credentials_in_url')
  if (url.port) warnings.push('non_default_port')
  return { host, warnings, clean: warnings.length === 0 }
}

export type ScanKind = 'url' | 'wifi' | 'contact' | 'isbn' | 'ean' | 'blocked' | 'text'

export interface ScanResult {
  kind: ScanKind
  /** The scanned text exactly as read. Stored as text. */
  raw: string
  /** Link details when kind is url. */
  link?: LinkSafety
  /** Network name when kind is wifi. The password is never kept. */
  ssid?: string
  /** Digits only, when kind is isbn or ean. */
  code?: string
}

/** True when a 10 character ISBN has a valid check digit. */
export function isValidIsbn10(code: string): boolean {
  if (!/^\d{9}[\dX]$/.test(code)) return false
  let sum = 0
  for (let i = 0; i < 10; i += 1) {
    const ch = code[i] as string
    sum += (10 - i) * (ch === 'X' ? 10 : Number(ch))
  }
  return sum % 11 === 0
}

/** True when a 13 digit EAN or ISBN-13 has a valid check digit. */
export function isValidEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false
  let sum = 0
  for (let i = 0; i < 12; i += 1) sum += Number(code[i]) * (i % 2 === 0 ? 1 : 3)
  return (10 - (sum % 10)) % 10 === Number(code[12])
}

/** Reads one field of a `WIFI:T:WPA;S:name;P:pass;;` payload, honoring backslash escapes. */
function wifiField(body: string, key: string): string | undefined {
  let i = 0
  while (i < body.length) {
    let value = ''
    while (i < body.length && body[i] !== ';') {
      if (body[i] === '\\' && i + 1 < body.length) i += 1
      value += body[i]
      i += 1
    }
    i += 1
    if (value.startsWith(`${key}:`)) return value.slice(key.length + 1)
  }
  return undefined
}

/**
 * Classifies one scanned or pasted code. Order matters: blocked schemes first, then structured
 * formats, then barcodes, then plain text.
 */
export function classifyScan(input: string): ScanResult {
  const raw = input.trim()
  const lower = raw.toLowerCase()
  if (BLOCKED_SCHEMES.some((s) => lower.startsWith(s))) return { kind: 'blocked', raw }
  const link = assessLink(raw)
  if (link) return { kind: 'url', raw, link }
  if (/^wifi:/i.test(raw)) {
    const ssid = wifiField(raw.slice(5), 'S')
    return ssid ? { kind: 'wifi', raw: `WIFI:S:${ssid}`, ssid } : { kind: 'text', raw }
  }
  if (/^begin:vcard/i.test(raw) || /^mecard:/i.test(raw)) return { kind: 'contact', raw }
  const digits = raw.replace(/[\s-]/g, '')
  if (isValidIsbn10(digits.toUpperCase())) return { kind: 'isbn', raw, code: digits.toUpperCase() }
  if (isValidEan13(digits)) {
    const isbn = digits.startsWith('978') || digits.startsWith('979')
    return { kind: isbn ? 'isbn' : 'ean', raw, code: digits }
  }
  return { kind: 'text', raw }
}

/**
 * Builds the quick capture body for a scan. A barcode becomes a note that keeps the code as text and
 * leaves the title to the user; no network lookup happens here. A Wi-Fi payload keeps the network
 * name only. A blocked scheme yields null: nothing is captured.
 */
export function scanToCapture(
  scan: ScanResult,
  title?: string,
): { text: string; sourceUrl: string | null; sourceTitle: string | null; tags: string[] } | null {
  if (scan.kind === 'blocked') return null
  const t = title?.trim() || null
  if (scan.kind === 'url') {
    return { text: scan.raw, sourceUrl: scan.raw, sourceTitle: t, tags: ['scanned'] }
  }
  if (scan.kind === 'isbn' || scan.kind === 'ean') {
    const label = scan.kind === 'isbn' ? 'ISBN' : 'EAN'
    const text = t ? `${t}\n${label} ${scan.code}` : `${label} ${scan.code}`
    return { text, sourceUrl: null, sourceTitle: t, tags: ['scanned', 'barcode'] }
  }
  if (scan.kind === 'wifi') {
    return {
      text: `Wi-Fi network: ${scan.ssid}`,
      sourceUrl: null,
      sourceTitle: t,
      tags: ['scanned'],
    }
  }
  return { text: scan.raw, sourceUrl: null, sourceTitle: t, tags: ['scanned'] }
}

/** The longest payload kept in a scan history row or shown as contact text. */
export const SCAN_PREVIEW_MAX = 200

export interface BarcodeNote {
  /** The code itself, digits (and a final X for ISBN-10). The note title. */
  title: string
  text: string
  tags: string[]
  /** Set for an ISBN: an address a person may tap to look the book up. Never fetched here. */
  lookupUrl: string | null
}

/**
 * A product barcode or ISBN as a note: the code is the title, nothing is looked up (QRS-005). An ISBN
 * also carries a lookup address that is only shown as a link the person chooses to open. No source
 * entry is made here. Returns null for any other kind of scan.
 */
export function barcodeNote(scan: ScanResult): BarcodeNote | null {
  if ((scan.kind !== 'isbn' && scan.kind !== 'ean') || !scan.code) return null
  const label = scan.kind === 'isbn' ? 'ISBN' : 'EAN'
  return {
    title: scan.code,
    text: `${label} ${scan.code}`,
    tags: ['scanned', 'barcode', scan.kind],
    lookupUrl: scan.kind === 'isbn' ? `https://openlibrary.org/isbn/${scan.code}` : null,
  }
}

/**
 * A vCard or MeCard payload as plain text for display (QRS-004). It is never parsed into fields and
 * never offered as a contact; the text is shown as read, cut at SCAN_PREVIEW_MAX * 10 characters.
 */
export function contactAsText(scan: ScanResult): { text: string; parsed: false } | null {
  if (scan.kind !== 'contact') return null
  return { text: scan.raw.slice(0, SCAN_PREVIEW_MAX * 10), parsed: false }
}

/**
 * What a scan history row may keep (QRS-006). A Wi-Fi scan keeps the network name only, a contact
 * card keeps no text at all, everything else keeps the first SCAN_PREVIEW_MAX characters. A blocked
 * scheme keeps nothing, so a refused payload is not stored.
 */
export function scanHistoryPreview(scan: ScanResult): string {
  if (scan.kind === 'blocked' || scan.kind === 'contact') return ''
  if (scan.kind === 'wifi') return scan.ssid ?? ''
  return scan.raw.slice(0, SCAN_PREVIEW_MAX)
}
