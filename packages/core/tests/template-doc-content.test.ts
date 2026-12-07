import { describe, expect, it } from 'vitest'
import {
  ASSET_LIMITS,
  TEXT_LIMITS,
  checkAssets,
  checkRuns,
  detectDirection,
  isSafeLink,
  keysWithoutDefault,
  languageDirection,
  missingStrings,
  parseTemplateDocument,
  pickLanguage,
  resolveString,
  runDirection,
  validateTextRuns,
  runsToPlainText,
  sanitizeSvg,
  sha256Hex,
  stripJpegMetadata,
  stripPngMetadata,
  parseTextRuns,
  type TemplateDocument,
} from '../src/template-doc'

const N1 = 'a'.repeat(21)

function doc(extra: Record<string, unknown> = {}): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: N1 }],
    nodes: { [N1]: { id: N1, kind: 'container' } },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    ...extra,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('text runs', () => {
  it('accepts https and internal page links, rejects script and data schemes', () => {
    expect(isSafeLink('https://example.com/a')).toBe(true)
    expect(isSafeLink('page:intro')).toBe(true)
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,x',
      'http://example.com',
      'vbscript:x',
      'file:///etc',
      '//x.com',
      'page:',
      'not a url',
    ]) {
      expect(isSafeLink(bad)).toBe(false)
    }
  })
  it('flags unsafe links and over-long runs', () => {
    const runs = parseTextRuns([
      { text: 'hi', marks: [{ type: 'link', href: 'javascript:1' }] },
      { text: 'ok', marks: [] },
    ])
    expect(checkRuns(runs)).toEqual([{ index: 0, message: expect.stringContaining('unsafe link') }])
    expect(
      'issues' in validateTextRuns([{ text: 'x'.repeat(TEXT_LIMITS.maxRunChars + 1) }]),
    ).toBe(true)
    expect(
      'issues' in validateTextRuns(Array.from({ length: 101 }, () => ({ text: 'a' }))),
    ).toBe(true)
  })
  it('detects direction for mixed text by first strong character', () => {
    expect(detectDirection('مرحبا hello')).toBe('rtl')
    expect(detectDirection('hello مرحبا')).toBe('ltr')
    expect(detectDirection('123 ... ')).toBe('ltr')
    expect(detectDirection('123', 'rtl')).toBe('rtl')
    expect(detectDirection('  ، مرحبا')).toBe('rtl')
  })
  it('uses the language tag before the text', () => {
    expect(runDirection({ text: 'abc', lang: 'ar-EG', marks: [] })).toBe('rtl')
    expect(runDirection({ text: 'مرحبا', lang: 'en', marks: [] })).toBe('rtl')
    expect(runDirection({ text: 'abc', marks: [] }, 'rtl')).toBe('ltr')
    expect(
      runsToPlainText([
        { text: 'a', marks: [] },
        { text: 'b', marks: [] },
      ]),
    ).toBe('ab')
  })
})

describe('strings per language', () => {
  const d = doc({
    meta: { language: 'en', languages: ['en', 'ar', 'fr'] },
    strings: {
      greet: { en: 'Hello', ar: 'مرحبا' },
      bye: { en: 'Bye' },
      lonely: { ar: 'x' },
    },
  })
  it('falls back: template language, then app language, then default', () => {
    expect(resolveString(d, 'str:greet', { templateLanguage: 'ar' })).toBe('مرحبا')
    expect(resolveString(d, 'str:greet', { appLanguage: 'ar-EG' })).toBe('مرحبا')
    expect(resolveString(d, 'str:greet', { templateLanguage: 'de', appLanguage: 'fr' })).toBe(
      'Hello',
    )
    expect(resolveString(d, 'str:bye', { templateLanguage: 'ar' })).toBe('Bye')
    expect(resolveString(d, 'plain text', {})).toBe('plain text')
    expect(resolveString(d, 'str:unknown', {})).toBe('str:unknown')
    expect(pickLanguage(d, { templateLanguage: 'ZZ' })).toBe('en')
  })
  it('counts missing keys per language and finds keys with no default', () => {
    const m = missingStrings(d)
    expect(m.perLanguage).toEqual({ ar: 1, fr: 3 })
    expect(m.keys.ar).toEqual(['bye'])
    expect(m.incomplete).toEqual(['ar', 'fr'])
    expect(keysWithoutDefault(d)).toEqual(['lonely'])
  })
  it('switches direction with an RTL language', () => {
    expect(languageDirection('ar-EG')).toBe('rtl')
    expect(languageDirection('en-US')).toBe('ltr')
  })
})

describe('assets', () => {
  const hash = 'a'.repeat(64)
  it('blocks publish on missing alt but not a draft', () => {
    const d = doc({ assets: { [hash]: { hash, mime: 'image/png', bytes: 100 } } })
    expect(checkAssets(d, 'draft')).toEqual([])
    expect(checkAssets(d, 'publish')[0].message).toContain('alt')
    const ok = doc({
      assets: { [hash]: { hash, mime: 'image/png', bytes: 100, decorative: true } },
    })
    expect(checkAssets(ok, 'publish')).toEqual([])
  })
  it('enforces image and package size', () => {
    const big = doc({
      assets: {
        [hash]: {
          hash,
          mime: 'image/png',
          bytes: ASSET_LIMITS.maxImageBytes + 1,
          decorative: true,
        },
      },
    })
    expect(checkAssets(big, 'draft')[0].message).toContain('400 KB')
    const many: Record<string, unknown> = {}
    for (let i = 0; i < 21; i++) {
      const h = String(i).padStart(64, '0')
      many[h] = { hash: h, mime: 'audio/mpeg', bytes: 400 * 1024 }
    }
    expect(
      checkAssets(doc({ assets: many }), 'draft').some((p) => p.message.includes('8 MB')),
    ).toBe(true)
  })
  it('rejects hostile svg and accepts a plain one', () => {
    expect(sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><circle r="4"/></svg>').ok).toBe(
      true,
    )
    const bad = [
      '<svg><script>alert(1)</script></svg>',
      '<svg onload="x()"></svg>',
      '<svg><foreignObject></foreignObject></svg>',
      '<svg><a href="https://evil.test"><rect/></a></svg>',
      '<svg><use href="http://evil.test/x.svg#a"/></svg>',
      '<svg><rect style="fill:url(http://evil.test/a)"/></svg>',
      '<!DOCTYPE svg [<!ENTITY a "b">]><svg></svg>',
      '<svg><image href="data:image/png;base64,AAAA"/></svg>',
      'not svg',
    ]
    for (const b of bad) expect(sanitizeSvg(b).ok).toBe(false)
    expect(sanitizeSvg('<svg><rect fill="url(#g)"/></svg>').ok).toBe(true)
  })
  it('strips JPEG metadata segments and keeps image data', () => {
    const jpeg = Uint8Array.from([
      0xff,
      0xd8,
      0xff,
      0xe1,
      0x00,
      0x06,
      0x45,
      0x78,
      0x69,
      0x66, // EXIF
      0xff,
      0xfe,
      0x00,
      0x04,
      0x61,
      0x62, // comment
      0xff,
      0xdb,
      0x00,
      0x04,
      0x01,
      0x02, // keep (quant table)
      0xff,
      0xda,
      0x00,
      0x04,
      0x00,
      0x00,
      0x11,
      0x22,
      0xff,
      0xd9,
    ])
    const out = stripJpegMetadata(jpeg)
    expect([...out]).toEqual([
      0xff, 0xd8, 0xff, 0xdb, 0x00, 0x04, 0x01, 0x02, 0xff, 0xda, 0x00, 0x04, 0x00, 0x00, 0x11,
      0x22, 0xff, 0xd9,
    ])
    expect(() => stripJpegMetadata(Uint8Array.from([1, 2]))).toThrow()
  })
  it('strips PNG text and exif chunks', () => {
    const chunk = (type: string, data: number[]) => {
      const len = data.length
      return [
        len >>> 24,
        (len >> 16) & 255,
        (len >> 8) & 255,
        len & 255,
        ...[...type].map((c) => c.charCodeAt(0)),
        ...data,
        0,
        0,
        0,
        0,
      ]
    }
    const png = Uint8Array.from([
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a,
      ...chunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
      ...chunk('tEXt', [65, 0, 66]),
      ...chunk('eXIf', [1, 2, 3]),
      ...chunk('IDAT', [9, 9]),
      ...chunk('IEND', []),
    ])
    const out = stripPngMetadata(png)
    const text = String.fromCharCode(...out)
    expect(text).toContain('IHDR')
    expect(text).toContain('IDAT')
    expect(text).not.toContain('tEXt')
    expect(text).not.toContain('eXIf')
  })
  it('hashes bytes with SHA-256', async () => {
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })
})
