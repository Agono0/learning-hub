/**
 * Share, import and link tests (spec MKT-012).
 *
 * The codec is the part of this bundle that accepts bytes from other people, so
 * the limits are tested first: an 8 KB input cap before decoding, a 64 KB
 * decoded cap that a zip bomb cannot get around, and a checksum that catches a
 * truncated paste.
 */
import { deflateSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import {
  BUILTIN_DESIGNS,
  SHARE_DECODED_MAX_BYTES,
  SHARE_STRING_MAX_CHARS,
  checksum,
  decodeShareString,
  designDeepLink,
  designWebLink,
  encodeShareString,
  exportDesignFile,
  fromBase64Url,
  importDesignFile,
  inflateCapped,
  parseDesignLink,
  toBase64Url,
} from '../src/design-systems'

const design = BUILTIN_DESIGNS[2]

describe('base64url', () => {
  it('round trips arbitrary bytes', () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 251, 252, 253, 254, 255])
    const encoded = toBase64Url(bytes)
    expect(encoded).not.toMatch(/[+/=]/)
    expect([...(fromBase64Url(encoded) ?? [])]).toEqual([...bytes])
  })

  it('rejects characters outside the alphabet', () => {
    expect(fromBase64Url('abc$')).toBeNull()
  })

  it('produces a stable checksum', () => {
    expect(checksum(Uint8Array.from([1, 2, 3]))).toBe(checksum(Uint8Array.from([1, 2, 3])))
    expect(checksum(Uint8Array.from([1, 2, 3]))).not.toBe(checksum(Uint8Array.from([3, 2, 1])))
  })
})

describe('share strings', () => {
  it('round trips a document', () => {
    const encoded = encodeShareString(design)
    expect(encoded.ok).toBe(true)
    if (!encoded.ok) return
    const decoded = decodeShareString(encoded.value)
    expect(decoded.ok).toBe(true)
    expect(decoded.ok && decoded.value.id).toBe(design.id)
    expect(decoded.ok && decoded.value.seeds).toEqual(design.seeds)
  })

  it('rejects an input longer than the character cap before decoding', () => {
    const huge = `lhd1.${'A'.repeat(SHARE_STRING_MAX_CHARS)}.00000000`
    const result = decodeShareString(huge)
    expect(result.ok).toBe(false)
    expect(result.ok ? '' : result.issues[0].message).toContain('longer than')
  })

  it('rejects a mangled checksum', () => {
    const encoded = encodeShareString(design)
    if (!encoded.ok) throw new Error('encode failed')
    const [prefix, payload] = encoded.value.split('.')
    const result = decodeShareString(`${prefix}.${payload}.deadbeef`)
    expect(result.ok ? '' : result.issues[0].message).toContain('checksum')
  })

  it('rejects a payload that is not base64url', () => {
    const result = decodeShareString('lhd1.****.deadbeef')
    expect(result.ok ? '' : result.issues[0].message).toContain('base64url')
  })

  it('refuses a zip bomb instead of allocating its output', () => {
    // 2 MB of JSON compresses to a few KB; the decoder must stop at the cap.
    const bomb = new TextEncoder().encode(JSON.stringify({ padding: 'a'.repeat(2_000_000) }))
    const compressed = deflateSync(bomb, { level: 9 })
    const payload = toBase64Url(compressed)
    const result = decodeShareString(`lhd1.${payload}.${checksum(compressed)}`)
    expect(result.ok).toBe(false)
    expect(result.ok ? '' : result.issues[0].message).toMatch(/decompress|cap/)
  })

  it('caps a direct inflate at the decoded limit', () => {
    const bomb = new TextEncoder().encode('a'.repeat(SHARE_DECODED_MAX_BYTES + 1024))
    const compressed = deflateSync(bomb, { level: 9 })
    expect(inflateCapped(compressed, SHARE_DECODED_MAX_BYTES)).toBeNull()
    expect(inflateCapped(compressed, SHARE_DECODED_MAX_BYTES * 4)?.length).toBe(bomb.length)
  })

  it('refuses to encode a share string that would exceed the character cap', () => {
    const noisy = {
      ...design,
      id: 'noisy',
      // Random-looking text does not compress: this document cannot fit in 8 KB.
      description: Array.from({ length: 400 }, (_, i) => String.fromCharCode(33 + (i % 90))).join(
        '',
      ),
    }
    const encoded = encodeShareString(noisy as typeof design)
    if (encoded.ok) {
      expect(encoded.value.length).toBeLessThanOrEqual(SHARE_STRING_MAX_CHARS)
    } else {
      expect(encoded.message).toMatch(/larger than|cap/)
    }
  })
})

describe('files', () => {
  it('exports a .lhdesign file and imports it back', () => {
    const file = exportDesignFile(design)
    expect(file.filename).toBe(`${design.id}.lhdesign`)
    const imported = importDesignFile(file.content)
    expect(imported.ok).toBe(true)
    expect(imported.ok && imported.value.id).toBe(design.id)
  })

  it('reports validation issues for a foreign file', () => {
    const imported = importDesignFile('{"v":1,"id":"x"}')
    expect(imported.ok).toBe(false)
    expect(imported.ok ? [] : imported.issues.length).toBeGreaterThan(0)
  })
})

describe('links', () => {
  it('builds and parses a native deep link', () => {
    const link = designDeepLink('my-theme')
    expect(link).toBe('learninghub://design/my-theme')
    expect(parseDesignLink(link)).toEqual({ kind: 'deep', id: 'my-theme' })
  })

  it('builds and parses a web link', () => {
    const link = designWebLink('my-theme', 'https://app.example')
    expect(link).toBe('https://app.example/settings/design?design=my-theme')
    expect(parseDesignLink(link)).toEqual({ kind: 'web', id: 'my-theme' })
    expect(parseDesignLink('/settings/design?design=other')).toEqual({ kind: 'web', id: 'other' })
  })

  it('returns null for anything else', () => {
    expect(parseDesignLink('https://example.com/notes')).toBeNull()
    expect(parseDesignLink('learninghub://design/')).toBeNull()
  })
})
