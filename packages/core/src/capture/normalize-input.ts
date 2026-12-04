/**
 * Payload normalization per kind (spec 17.06, CAP-002).
 *
 * Text loses trailing whitespace and gets one line ending, and nothing else about it changes. A
 * link keeps its fragment unless it is `#top` or the page is an app root. An image is hashed from its
 * bytes, so the same picture shared twice is the same picture. A file name keeps its extension and
 * loses path characters.
 */

/** Trim the end and convert line endings. Characters in the middle are never touched (rule 1). */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trimEnd()
}

/** A fragment is kept unless it is `#top` or the address is an app root (rule 2). */
export function normalizeLink(raw: string, appRoot: boolean): string {
  const trimmed = raw.trim()
  const hash = trimmed.indexOf('#')
  if (hash === -1) return trimmed
  const base = trimmed.slice(0, hash)
  const fragment = trimmed.slice(hash + 1).toLowerCase()
  if (fragment === 'top' || fragment.length === 0) return base
  if (appRoot) return base
  return trimmed
}

/** FNV-1a over the bytes, shared by the two hashes below so a text and an image hash agree. */
function fnv1a(bytes: Iterable<number>): string {
  let hash = 2166136261
  for (const byte of bytes) {
    hash ^= byte & 0xff
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return hash.toString(16)
}

/** The hash of the bytes, so the same image twice is one image (rule 3). */
export function imageHash(bytes: number[]): string {
  return `img-${fnv1a(bytes)}`
}

/**
 * The stable hash of a normalized text, and the key dedupe and the idempotency record compare on
 * (CAP-003 rule 1, CRL-001 rule 1).
 *
 * It is the same text on every device, so two surfaces can recognise a repeat without either of them
 * storing the other's text, and the `txt-` prefix keeps a text hash from ever being mistaken for an
 * image hash. Nothing here is a security hash: it decides "the same capture", not "an untampered one".
 */
export function contentHash(raw: string): string {
  return `txt-${fnv1a(new TextEncoder().encode(raw))}`
}

/** Keep the extension and drop path characters (rule 4). */
export function safeFileName(name: string): { name: string; extension: string } {
  const cleaned = name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
  const dot = cleaned.lastIndexOf('.')
  if (dot <= 0) return { name: cleaned, extension: '' }
  return { name: cleaned, extension: cleaned.slice(dot).toLowerCase() }
}
