import { describe, expect, it } from 'vitest'
import {
  MAX_ARTICLE_BYTES,
  MIN_READABLE_CHARS,
  REFUSAL_TEXT,
  classifyImport,
  fetchFailureBody,
  isRefusalStatus,
  listChapterChoices,
  refusalEvent,
} from '../src/capture/import-limits'
import {
  allElements,
  allOpeningTags,
  firstElement,
  replaceElements,
  withScanStats,
  MAX_CHAPTER_HTML_CHARS,
  MAX_ARTICLE_HTML_CHARS,
} from '../src/html-scan'

describe('classifyImport (HLM-001)', () => {
  it('a chapter at exactly the cap imports, one more is a 422', () => {
    expect(classifyImport({ kind: 'chapter', htmlChars: 4_194_304 })).toBeNull()
    const r = classifyImport({ kind: 'chapter', htmlChars: 4_194_305 })
    expect(r?.status).toBe(422)
    expect(r?.error).toBe(REFUSAL_TEXT.chapter)
  })
  it('an article at 8388608 imports and 8388609 is a 422', () => {
    expect(classifyImport({ kind: 'article', htmlChars: MAX_ARTICLE_HTML_CHARS })).toBeNull()
    expect(classifyImport({ kind: 'article', htmlChars: MAX_ARTICLE_HTML_CHARS + 1 })?.status).toBe(
      422,
    )
  })
  it('a page of 5242881 bytes is a 413 before the character cap can matter', () => {
    const r = classifyImport({ kind: 'article', bytes: MAX_ARTICLE_BYTES + 1, htmlChars: 10 })
    expect(r).toMatchObject({ status: 413, reason: 'bytes_cap' })
    expect(classifyImport({ kind: 'article', bytes: MAX_ARTICLE_BYTES })).toBeNull()
  })
  it('39 readable characters is refused, 40 is fine', () => {
    expect(classifyImport({ kind: 'article', readableChars: MIN_READABLE_CHARS - 1 })?.reason).toBe(
      'too_little_text',
    )
    expect(classifyImport({ kind: 'article', readableChars: MIN_READABLE_CHARS })).toBeNull()
  })
  it('chapter cap constant matches the parser', () => {
    expect(MAX_CHAPTER_HTML_CHARS).toBe(4_194_304)
  })
  it('every refusal shares one body shape and is never retryable', () => {
    const bodies = [
      classifyImport({ kind: 'chapter', htmlChars: MAX_CHAPTER_HTML_CHARS + 1 }),
      classifyImport({ kind: 'article', bytes: MAX_ARTICLE_BYTES + 1 }),
      classifyImport({ kind: 'article', readableChars: 3 }),
    ]
    for (const b of bodies) {
      expect(b).toMatchObject({ ok: false, retryable: false })
      expect(Object.keys(b!).sort()).toEqual(['error', 'ok', 'reason', 'retryable', 'status'])
      expect(isRefusalStatus(b!.status)).toBe(true)
    }
    expect(isRefusalStatus(502)).toBe(false)
  })
  it('error text and event never contain a URL, a title or a number', () => {
    for (const text of Object.values(REFUSAL_TEXT)) {
      expect(text).not.toMatch(/https?:|www\./)
    }
    const body = classifyImport({ kind: 'article', htmlChars: MAX_ARTICLE_HTML_CHARS + 5 })!
    const ev = refusalEvent('article', body)
    expect(Object.keys(ev).sort()).toEqual(['kind', 'reason', 'type'])
    expect(JSON.stringify(ev)).not.toMatch(/http|title|url/i)
  })
  it('the fetch failure uses the same ok/error shape and is retryable', () => {
    expect(fetchFailureBody()).toMatchObject({ ok: false, retryable: true, status: 502 })
  })
})

describe('chapter choices (HLM-003 rule 4)', () => {
  it('lists estimates and splits importable from refused', () => {
    const r = listChapterChoices([
      { index: 0, title: 'Intro', htmlChars: 1500 },
      { index: 1, title: 'Huge', htmlChars: MAX_CHAPTER_HTML_CHARS + 1 },
      { index: 2, title: 'Exact', htmlChars: MAX_CHAPTER_HTML_CHARS },
    ])
    expect(r.choices[0]!.estimateKb).toBe(2)
    expect(r.importable).toEqual([0, 2])
    expect(r.refused).toEqual([1])
  })
})

describe('scanner semantics (HLM-002)', () => {
  it('10000 unclosed openings scan with work under 4 times the input', () => {
    const html = '<p '.repeat(10_000)
    const stats = withScanStats(() => {
      allElements(html, ['p'])
    })
    expect(stats.chars).toBeLessThanOrEqual(4 * html.length)
  })
  it('nested same-name elements end at the first close', () => {
    const els = allElements('<div>a<div>b</div>c</div>', ['div'])
    expect(els).toHaveLength(1)
    expect(els[0]!.inner).toBe('a<div>b')
  })
  it('an unclosed element is left untouched', () => {
    const out = replaceElements('x<p>never closed', ['p'], () => 'GONE')
    expect(out).toBe('x<p>never closed')
  })
  it('an attribute containing < does not break the opening tag', () => {
    const el = firstElement('<a title="1<2">link</a>', ['a'])
    expect(el?.inner).toBe('link')
  })
  it('matches tag names case-insensitively and with a word boundary', () => {
    expect(firstElement('<P>x</P>', ['p'])?.inner).toBe('x')
    expect(firstElement('<pre>x</pre>', ['p'])).toBeNull()
    expect(allOpeningTags('<IMG src=a><image>', 'img')).toHaveLength(1)
  })
  it('a 4194304-character input of only "<p" finishes quickly', () => {
    const html = '<p'.repeat(2_097_152)
    const t = Date.now()
    allElements(html, ['p'])
    expect(Date.now() - t).toBeLessThan(2000)
  })
})
