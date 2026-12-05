/**
 * UTF-8 decoding for imported files, with the BOM stripped and no guessing.
 *
 * IPT-002 rule 8: detect UTF-8 first, strip a byte-order mark, and report a
 * file that is not valid UTF-8 instead of guessing a legacy code page. Guessing
 * is how a Windows-1256 Arabic file becomes a page of question marks, and the
 * user only finds out after the import "succeeded".
 *
 * `TextDecoder` with `fatal: true` is available in Node and in the webview, so
 * this stays pure and dependency-free.
 */

export interface DecodedText {
  ok: boolean
  /** Decoded text with any BOM removed. Empty when ok is false. */
  text: string
  /** True when the input started with the UTF-8 byte-order mark. */
  hadBom: boolean
  /** Why decoding failed, when ok is false. */
  reason?: string
}

const UTF8_BOM = [0xef, 0xbb, 0xbf]

/** True when the bytes start with the UTF-8 byte-order mark. */
export function hasUtf8Bom(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === UTF8_BOM[0] &&
    bytes[1] === UTF8_BOM[1] &&
    bytes[2] === UTF8_BOM[2]
  )
}

/** Drop a leading UTF-8 BOM from bytes (a no-op when there is none). */
export function stripBomBytes(bytes: Uint8Array): Uint8Array {
  return hasUtf8Bom(bytes) ? bytes.subarray(3) : bytes
}

/** Drop a leading U+FEFF from text (some callers already decoded). */
export function stripBomText(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/**
 * Decode bytes as strict UTF-8. A BOM is stripped and reported, so the caller
 * can mention it without treating it as an error.
 */
export function decodeUtf8(bytes: Uint8Array): DecodedText {
  const hadBom = hasUtf8Bom(bytes)
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(stripBomBytes(bytes))
    return { ok: true, text: stripBomText(text), hadBom }
  } catch {
    return {
      ok: false,
      text: '',
      hadBom,
      reason: 'not valid UTF-8 (the file may be saved in a legacy encoding)',
    }
  }
}
