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

/** The hash of the bytes, so the same image twice is one image (rule 3). */
export function imageHash(bytes: number[]): string {
  let hash = 2166136261
  for (const byte of bytes) {
    hash ^= byte & 0xff
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return `img-${hash.toString(16)}`
}

/** Keep the extension and drop path characters (rule 4). */
export function safeFileName(name: string): { name: string; extension: string } {
  const cleaned = name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
  const dot = cleaned.lastIndexOf('.')
  if (dot <= 0) return { name: cleaned, extension: '' }
  return { name: cleaned, extension: cleaned.slice(dot).toLowerCase() }
}
