/**
 * The text layer of a PDF, for search (COL-120).
 *
 * A PDF is a set of objects whose content streams carry the drawing and text operators, and the
 * text a person can select on a page is the string operands of the text-showing operators in those
 * streams (`Tj`, `TJ`, `'`, `"`). This module reads exactly that: it finds each stream, inflates the
 * Flate-compressed ones under a size bound, walks the content operators, and returns the text.
 *
 * It is deliberately not a PDF renderer, and it refuses to guess:
 *  - an encrypted file is `encrypted`: its strings are ciphertext;
 *  - a stream whose filter this module cannot undo (JPEG, JPX, JBIG2, CCITT, LZW, ASCII85,
 *    ASCIIHex, RunLength) is skipped, and if nothing readable is left the answer is
 *    `unreadable-encoding`, not silence;
 *  - a scanned or image-only page has no text operators at all: `no-text-layer`;
 *  - a stream whose bytes decode to mostly non-ASCII text is dropped, because that is a subset
 *    font or a CID encoding whose bytes are glyph ids, not characters. Text the app cannot read is
 *    not text it should put in the index.
 *
 * Page numbers are not recovered: that needs the page tree and the cross-reference table, and a
 * wrong page number is worse than none.
 *
 * No `node:*` imports. `packages/core` also runs in the browser and in the native webview, so the
 * inflater is fflate's (already a dependency of this package) rather than node's zlib.
 */
import { Decompress } from 'fflate'

const MiB = 1024 * 1024

/** A vault attachment is at most 12 MiB, so a PDF bigger than this cannot come from one. */
const PDF_MAX_BYTES = 16 * MiB
/** One stream may not inflate past this; a zip bomb is refused rather than materialized. */
const PDF_MAX_STREAM_BYTES = 8 * MiB
/** All streams together, so a file of many streams cannot add up to the same thing. */
const PDF_MAX_TOTAL_INFLATED = 32 * MiB
/** A file with more streams than this is not a handout; the tail is not read. */
const PDF_MAX_STREAMS = 500
/** Content beyond this is not tokenized: a search does not need the last pages of a 500 page scan. */
const PDF_MAX_CONTENT_CHARS = 4_000_000

/** Why a PDF has no text this app can trust. */
export type PdfTextFailure =
  'corrupt' | 'encrypted' | 'no-text-layer' | 'too_large' | 'unreadable-encoding'

export type PdfTextResult = { ok: true; text: string } | { ok: false; reason: PdfTextFailure }

/** Filters this module does not undo. A stream with one of these is skipped, not misread. */
const UNSUPPORTED_FILTER =
  /\/DCTDecode\b|\/JPXDecode\b|\/JBIG2Decode\b|\/CCITTFaxDecode\b|\/LZWDecode\b|\/ASCII85Decode\b|\/ASCIIHexDecode\b|\/RunLengthDecode\b|\/Crypt\b/

/** Bytes as one character per byte: PDF syntax is ASCII and strings are byte strings. */
function latin1(bytes: Uint8Array): string {
  let out = ''
  for (let at = 0; at < bytes.length; at += 8192)
    out += String.fromCharCode(...bytes.subarray(at, Math.min(at + 8192, bytes.length)))
  return out
}

function isSpace(c: string): boolean {
  return c === ' ' || c === '\n' || c === '\r' || c === '\t' || c === '\f' || c === '\0'
}

/**
 * Inflate one stream with a hard output bound. The bound is checked as each chunk arrives, so a
 * header that lies about its size cannot make this allocate the lie.
 */
function inflateBounded(data: Uint8Array, maxBytes: number): Uint8Array | 'too-large' | 'corrupt' {
  const parts: Uint8Array[] = []
  let total = 0
  let over = false
  const stream = new Decompress((chunk) => {
    total += chunk.length
    if (total > maxBytes) {
      over = true
      throw new Error('inflated past the limit')
    }
    parts.push(chunk)
  })
  try {
    for (let at = 0; at < data.length; at += 4096)
      stream.push(data.subarray(at, Math.min(at + 4096, data.length)), at + 4096 >= data.length)
  } catch {
    return over ? 'too-large' : 'corrupt'
  }
  const out = new Uint8Array(total)
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}

interface PdfStream {
  /** The object dictionary text before the `stream` keyword, which is where `/Filter` lives. */
  dict: string
  start: number
  end: number
}

/** Every `stream ... endstream` region, in file order. */
function* pdfStreams(src: string): Generator<PdfStream> {
  let at = 0
  while (at < src.length) {
    const keyword = src.indexOf('stream', at)
    if (keyword === -1) return
    at = keyword + 6
    // `endstream` contains `stream`; a keyword that follows `end` is not a stream start.
    if (src.slice(Math.max(0, keyword - 3), keyword) === 'end') continue
    let i = keyword + 6
    if (src[i] === '\r') i++
    if (src[i] !== '\n') continue
    i++
    const end = src.indexOf('endstream', i)
    if (end === -1) return
    yield { dict: src.slice(Math.max(0, keyword - 2048), keyword), start: i, end }
    at = end + 9
  }
}

/** A literal string `( ... )` with its escapes undone, and the index after the closing paren. */
function readLiteralString(src: string, at: number): [string, number] {
  let out = ''
  let depth = 1
  let i = at + 1
  while (i < src.length) {
    const c = src[i]!
    if (c === '\\') {
      const next = src[i + 1] ?? ''
      i += 2
      if (next === 'n') out += '\n'
      else if (next === 'r') out += '\r'
      else if (next === 't') out += '\t'
      else if (next === 'b') out += '\b'
      else if (next === 'f') out += '\f'
      else if (next === '\n') {
        // A backslash at the end of a line continues the string with nothing added.
      } else if (next === '\r') {
        if (src[i] === '\n') i++
      } else if (next >= '0' && next <= '7') {
        let digits = next
        while (digits.length < 3 && src[i] !== undefined && src[i]! >= '0' && src[i]! <= '7') {
          digits += src[i]
          i++
        }
        out += String.fromCharCode(parseInt(digits, 8) & 0xff)
      } else out += next
      continue
    }
    if (c === '(') {
      depth++
      out += c
      i++
      continue
    }
    if (c === ')') {
      depth--
      i++
      if (depth === 0) break
      out += c
      continue
    }
    out += c
    i++
  }
  return [out, i]
}

/** A hex string `<...>` as bytes, and the index after the closing angle bracket. */
function readHexString(src: string, at: number): [string, number] {
  let digits = ''
  let i = at + 1
  while (i < src.length && src[i] !== '>') {
    const c = src[i]!
    if ((c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')) digits += c
    i++
  }
  i++
  if (digits.length % 2 === 1) digits += '0'
  let out = ''
  for (let j = 0; j < digits.length; j += 2)
    out += String.fromCharCode(parseInt(digits.slice(j, j + 2), 16))
  return [out, i]
}

/** Skip a `<< ... >>` dictionary, strings and nested dictionaries included. */
function skipDict(src: string, at: number): number {
  let depth = 0
  let i = at
  while (i < src.length) {
    if (src[i] === '<' && src[i + 1] === '<') {
      depth++
      i += 2
      continue
    }
    if (src[i] === '>' && src[i + 1] === '>') {
      depth--
      i += 2
      if (depth === 0) return i
      continue
    }
    if (src[i] === '(') {
      const [, next] = readLiteralString(src, i)
      i = next
      continue
    }
    i++
  }
  return i
}

/** Skip a `/Name` token. */
function skipName(src: string, at: number): number {
  let i = at + 1
  while (i < src.length) {
    const c = src[i]!
    if (
      isSpace(c) ||
      c === '/' ||
      c === '(' ||
      c === ')' ||
      c === '<' ||
      c === '>' ||
      c === '[' ||
      c === ']' ||
      c === '{' ||
      c === '}'
    )
      break
    i++
  }
  return i
}

/** A number operand, and the index after it. Anything unparsable reads as 0. */
function readNumber(src: string, at: number): [number, number] {
  let i = at
  while (
    i < src.length &&
    (src[i] === '-' || src[i] === '+' || src[i] === '.' || (src[i]! >= '0' && src[i]! <= '9'))
  )
    i++
  const value = Number.parseFloat(src.slice(at, i))
  return [Number.isFinite(value) ? value : 0, i]
}

type PdfToken =
  | { t: 'str'; v: string }
  | { t: 'num'; v: number }
  | { t: 'arr'; v: (string | number)[] }
  | { t: 'op'; v: string }

/** An array operand: strings, numbers, nested arrays and dictionaries inside it are skipped. */
function readArray(src: string, at: number): [(string | number)[], number] {
  const out: (string | number)[] = []
  let i = at + 1
  while (i < src.length) {
    const c = src[i]!
    if (isSpace(c)) {
      i++
      continue
    }
    if (c === ']') return [out, i + 1]
    if (c === '(') {
      const [value, next] = readLiteralString(src, i)
      out.push(value)
      i = next
      continue
    }
    if (c === '<') {
      if (src[i + 1] === '<') {
        i = skipDict(src, i)
        continue
      }
      const [value, next] = readHexString(src, i)
      out.push(value)
      i = next
      continue
    }
    if (c === '[') {
      const [inner, next] = readArray(src, i)
      for (const item of inner) out.push(item)
      i = next
      continue
    }
    if (c === '/') {
      i = skipName(src, i)
      continue
    }
    if (c === '-' || c === '+' || c === '.' || (c >= '0' && c <= '9')) {
      const [value, next] = readNumber(src, i)
      out.push(value)
      i = next
      continue
    }
    i++
  }
  return [out, i]
}

/** The operands and operators of a content stream, in order. */
function pdfTokens(src: string): PdfToken[] {
  const tokens: PdfToken[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]!
    if (isSpace(c)) {
      i++
      continue
    }
    if (c === '%') {
      while (i < src.length && src[i] !== '\n' && src[i] !== '\r') i++
      continue
    }
    if (c === '(') {
      const [value, next] = readLiteralString(src, i)
      tokens.push({ t: 'str', v: value })
      i = next
      continue
    }
    if (c === '<') {
      if (src[i + 1] === '<') {
        i = skipDict(src, i)
        continue
      }
      const [value, next] = readHexString(src, i)
      tokens.push({ t: 'str', v: value })
      i = next
      continue
    }
    if (c === '[') {
      const [value, next] = readArray(src, i)
      tokens.push({ t: 'arr', v: value })
      i = next
      continue
    }
    if (c === ']' || c === ')' || c === '>' || c === '{' || c === '}') {
      i++
      continue
    }
    if (c === '/') {
      i = skipName(src, i)
      continue
    }
    if (c === '-' || c === '+' || c === '.' || (c >= '0' && c <= '9')) {
      const [value, next] = readNumber(src, i)
      tokens.push({ t: 'num', v: value })
      i = next
      continue
    }
    if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || c === '*' || c === "'" || c === '"') {
      let j = i
      while (j < src.length) {
        const d = src[j]!
        if ((d >= 'A' && d <= 'Z') || (d >= 'a' && d <= 'z') || d === '*' || d === "'" || d === '"')
          j++
        else break
      }
      tokens.push({ t: 'op', v: src.slice(i, j) })
      i = j
      continue
    }
    i++
  }
  return tokens
}

/** A `TJ` array as text: strings in order, a space where the array asks for a wide gap. */
function arrayText(items: readonly (string | number)[]): string {
  let out = ''
  for (const item of items) {
    if (typeof item === 'string') out += item
    else if (item <= -100) out += ' '
  }
  return out
}

/** The text a content stream shows, with a newline at each line-moving operator. */
function contentText(src: string): string {
  let out = ''
  let lastString: string | null = null
  let lastArray: (string | number)[] | null = null
  for (const token of pdfTokens(src)) {
    if (token.t === 'str') {
      lastString = token.v
      lastArray = null
      continue
    }
    if (token.t === 'arr') {
      lastArray = token.v
      lastString = null
      continue
    }
    if (token.t === 'num') continue
    if (token.v === 'Tj') {
      if (lastString !== null) out += lastString
    } else if (token.v === 'TJ') {
      if (lastArray !== null) out += arrayText(lastArray)
    } else if (token.v === "'" || token.v === '"') {
      out += '\n'
      if (lastString !== null) out += lastString
    } else if (
      token.v === 'T*' ||
      token.v === 'Td' ||
      token.v === 'TD' ||
      token.v === 'Tm' ||
      token.v === 'ET'
    ) {
      out += '\n'
    }
    lastString = null
    lastArray = null
  }
  return out
}

/**
 * Whether a stream's decoded bytes look like characters. A subset or CID font hands back glyph
 * ids, which come out as control bytes or high bytes: those are not text, so the stream is dropped
 * rather than indexed as noise.
 */
function looksLikeText(text: string): boolean {
  const visible = text.replace(/[\n\r\t]/g, ' ').trim()
  if (visible.length === 0) return false
  let ascii = 0
  for (const ch of visible) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= 32 && code < 127) ascii++
  }
  return ascii / visible.length >= 0.7
}

/**
 * The text layer of a PDF, or a named reason why there is none. Never throws: an attachment is
 * untrusted input and a search path has to be able to skip it and carry on.
 */
export function extractPdfText(bytes: Uint8Array): PdfTextResult {
  if (bytes.length > PDF_MAX_BYTES) return { ok: false, reason: 'too_large' }
  const src = latin1(bytes)
  if (!src.startsWith('%PDF-')) return { ok: false, reason: 'corrupt' }
  if (/\/Encrypt\b/.test(src)) return { ok: false, reason: 'encrypted' }

  const parts: string[] = []
  let unsupported = 0
  let broken = 0
  let seen = 0
  let inflated = 0
  for (const stream of pdfStreams(src)) {
    if (++seen > PDF_MAX_STREAMS) break
    if (/\/Subtype\s*\/Image\b/.test(stream.dict)) continue
    let content: Uint8Array
    if (/\/FlateDecode\b|\/Fl\b/.test(stream.dict)) {
      const out = inflateBounded(bytes.subarray(stream.start, stream.end), PDF_MAX_STREAM_BYTES)
      if (out === 'too-large') return { ok: false, reason: 'too_large' }
      if (out === 'corrupt') {
        broken++
        continue
      }
      content = out
    } else if (UNSUPPORTED_FILTER.test(stream.dict)) {
      unsupported++
      continue
    } else {
      content = bytes.subarray(stream.start, stream.end)
    }
    inflated += content.length
    if (inflated > PDF_MAX_TOTAL_INFLATED) return { ok: false, reason: 'too_large' }
    const text = contentText(latin1(content).slice(0, PDF_MAX_CONTENT_CHARS))
    if (looksLikeText(text)) parts.push(text.trim())
  }

  const text = parts.join('\n').trim()
  if (text !== '') return { ok: true, text }
  if (unsupported > 0) return { ok: false, reason: 'unreadable-encoding' }
  if (broken > 0) return { ok: false, reason: 'corrupt' }
  return { ok: false, reason: 'no-text-layer' }
}
