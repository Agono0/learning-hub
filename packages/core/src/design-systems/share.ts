/**
 * Share and import for design systems (spec MKT-012).
 *
 * Three carriers, one validator:
 *
 * - **File**: a `.lhdesign` file is the canonical JSON document
 *   (`serializeDesignSystem`), so it diffs, greps and version-controls well.
 * - **String**: `lhd1.<base64url(deflate(json))>.<fnv1a>` is short enough to
 *   paste into a chat. Deflate because the document is repetitive JSON; base64url
 *   because it must survive URLs and message apps without escaping.
 * - **Link**: `learninghub://design/<id>` on native and
 *   `/settings/design?design=<id>` on web, pointing at a marketplace entry or a
 *   local design.
 *
 * Limits are enforced *before* work is done (MKT-012 acceptance 1): a string over
 * 8 KB is rejected without decoding, decompression is capped at 64 KB with a
 * streaming guard so a zip bomb cannot allocate its output, and the document cap
 * (32 KB) applies afterwards. A checksum catches truncation from a chat app
 * mangling the paste, which is the common real failure.
 */
import { deflateSync, Inflate } from 'fflate'
import {
  DESIGN_DOC_MAX_BYTES,
  parseDesignSystem,
  serializeDesignSystem,
  type DesignSystem,
  type ValidationResult,
} from './schema'

/** Longest share string we accept, in characters. */
export const SHARE_STRING_MAX_CHARS = 8 * 1024

/** Largest decompressed payload we will produce, in bytes (zip-bomb guard). */
export const SHARE_DECODED_MAX_BYTES = 64 * 1024

/** Prefix that carries the codec version. */
export const SHARE_STRING_PREFIX = 'lhd1'

const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** Encode bytes as unpadded base64url (no `=`, no `+`, no `/`). */
export function toBase64Url(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]
    const b = i + 1 < bytes.length ? bytes[i + 1] : undefined
    const c = i + 2 < bytes.length ? bytes[i + 2] : undefined
    out += BASE64URL_ALPHABET[a >> 2]
    out += BASE64URL_ALPHABET[((a & 0x03) << 4) | ((b ?? 0) >> 4)]
    if (b === undefined) break
    out += BASE64URL_ALPHABET[((b & 0x0f) << 2) | ((c ?? 0) >> 6)]
    if (c === undefined) break
    out += BASE64URL_ALPHABET[c & 0x3f]
  }
  return out
}

/** Decode base64url; `null` on any character outside the alphabet. */
export function fromBase64Url(text: string): Uint8Array | null {
  if (text.length % 4 === 1) return null
  const out: number[] = []
  let buffer = 0
  let bits = 0
  for (const char of text) {
    const value = BASE64URL_ALPHABET.indexOf(char)
    if (value === -1) return null
    buffer = (buffer << 6) | value
    bits += 6
    if (bits >= 8) {
      bits -= 8
      out.push((buffer >> bits) & 0xff)
    }
  }
  return Uint8Array.from(out)
}

/** FNV-1a 32-bit checksum, 8 lowercase hex characters. */
export function checksum(bytes: Uint8Array): string {
  let hash = 0x811c9dc5
  for (const byte of bytes) {
    hash ^= byte
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/**
 * Decompress with a hard output cap. `fflate`'s one-shot `inflateSync` with an
 * `out` buffer silently truncates, so the guard has to be streaming: the
 * callback throws as soon as the running total passes the cap and the caller
 * gets `null`.
 */
export function inflateCapped(data: Uint8Array, cap: number): Uint8Array | null {
  const chunks: Uint8Array[] = []
  let total = 0
  let overflowed = false
  const inflate = new Inflate((chunk) => {
    total += chunk.length
    if (total > cap) {
      overflowed = true
      throw new Error('share string exceeds the decoded size cap')
    }
    chunks.push(chunk)
  })
  try {
    inflate.push(data, true)
  } catch {
    return null
  }
  if (overflowed) return null
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.length
  }
  return out
}

export type ShareStringResult = { ok: true; value: string } | { ok: false; message: string }

/** Encode a design as a share string. Refuses documents over the document cap. */
export function encodeShareString(doc: DesignSystem): ShareStringResult {
  const json = serializeDesignSystem(doc)
  const bytes = new TextEncoder().encode(json)
  if (bytes.byteLength > DESIGN_DOC_MAX_BYTES) {
    return { ok: false, message: `document is larger than ${DESIGN_DOC_MAX_BYTES} bytes` }
  }
  const compressed = deflateSync(bytes, { level: 9 })
  const payload = toBase64Url(compressed)
  const value = `${SHARE_STRING_PREFIX}.${payload}.${checksum(compressed)}`
  if (value.length > SHARE_STRING_MAX_CHARS) {
    return {
      ok: false,
      message: `share string would be ${value.length} characters; the cap is ${SHARE_STRING_MAX_CHARS}`,
    }
  }
  return { ok: true, value }
}

/** Decode a share string back into a validated document. */
export function decodeShareString(input: string): ValidationResult {
  const text = input.trim()
  if (text.length > SHARE_STRING_MAX_CHARS) {
    return {
      ok: false,
      issues: [
        { path: '(share string)', message: `longer than ${SHARE_STRING_MAX_CHARS} characters` },
      ],
    }
  }
  const parts = text.split('.')
  if (parts.length !== 3 || parts[0] !== SHARE_STRING_PREFIX) {
    return {
      ok: false,
      issues: [
        { path: '(share string)', message: `expected ${SHARE_STRING_PREFIX}.<payload>.<checksum>` },
      ],
    }
  }
  const compressed = fromBase64Url(parts[1])
  if (!compressed) {
    return { ok: false, issues: [{ path: '(share string)', message: 'payload is not base64url' }] }
  }
  if (checksum(compressed) !== parts[2].toLowerCase()) {
    return {
      ok: false,
      issues: [
        {
          path: '(share string)',
          message: 'checksum mismatch (the string was truncated or edited)',
        },
      ],
    }
  }
  const inflated = inflateCapped(compressed, SHARE_DECODED_MAX_BYTES)
  if (!inflated) {
    return {
      ok: false,
      issues: [
        { path: '(share string)', message: 'payload could not be decompressed within the cap' },
      ],
    }
  }
  let json: string
  try {
    json = new TextDecoder('utf-8', { fatal: true }).decode(inflated)
  } catch {
    return { ok: false, issues: [{ path: '(share string)', message: 'payload is not UTF-8' }] }
  }
  return parseDesignSystem(json)
}

export interface DesignFile {
  filename: string
  content: string
}

/** The `.lhdesign` file for a document. */
export function exportDesignFile(doc: DesignSystem): DesignFile {
  return {
    filename: `${doc.id}.lhdesign`,
    content: serializeDesignSystem(doc),
  }
}

/** Import a `.lhdesign` file (or any JSON text) through the shared validator. */
export function importDesignFile(content: string): ValidationResult {
  return parseDesignSystem(content)
}

// ── Links ───────────────────────────────────────────────────────────────────

export const DESIGN_DEEP_LINK_SCHEME = 'learninghub://design/'

/** Native deep link for a design id. */
export function designDeepLink(id: string): string {
  return `${DESIGN_DEEP_LINK_SCHEME}${encodeURIComponent(id)}`
}

/** Web link to the editor with a design preselected. */
export function designWebLink(id: string, origin = ''): string {
  return `${origin}/settings/design?design=${encodeURIComponent(id)}`
}

/**
 * Parse either link form. Returns `null` for anything that is not a design
 * link, so callers can fall through to normal routing.
 */
export function parseDesignLink(url: string): { kind: 'deep' | 'web'; id: string } | null {
  if (url.startsWith(DESIGN_DEEP_LINK_SCHEME)) {
    const id = decodeURIComponent(url.slice(DESIGN_DEEP_LINK_SCHEME.length))
    return id.length > 0 ? { kind: 'deep', id } : null
  }
  const match = /^[a-z]+:\/\/[^/]*\/settings\/design\?(?:.*&)?design=([^&]+)/i.exec(url)
  if (match) return { kind: 'web', id: decodeURIComponent(match[1]) }
  if (url.startsWith('/settings/design?')) {
    const id = new URLSearchParams(url.split('?')[1]).get('design')
    return id ? { kind: 'web', id } : null
  }
  return null
}
