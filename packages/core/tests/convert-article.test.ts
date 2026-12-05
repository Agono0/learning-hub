/**
 * CNV-001 at the article level: the region an article's body is taken from is chosen once, and the
 * fidelity converter turns it into text with the loss list beside it (spec 17.09). The legacy
 * converter keeps its old output for the same page, so pointing a new caller at the fidelity one is
 * a decision and not a drift: the difference is exactly the link targets and the loss list.
 */
import { describe, expect, it } from 'vitest'
import { extractArticleFragment, extractArticleFromHtml, selectArticleRegion } from '../src/ingest'

/** Long enough that the article region wins over the whole document (the legacy converter's 200). */
const paragraph = (n: number) =>
  `<p>Paragraph ${n} explains spaced repetition in enough words that the article region wins over the whole document, because the legacy converter needs two hundred characters before it trusts a region.</p>`

const PAGE = `<!doctype html><html><head><title>Spaced repetition</title></head><body>
<nav><a href="/home">Home</a><a href="/about">About</a></nav>
<article>
<h1>Spaced repetition</h1>
${paragraph(1)}
<p>See <a href="/docs">the docs</a> for the schedule, and <a href="javascript:void(0)">a script link</a>.</p>
<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ann</td><td>31</td></tr></table>
${paragraph(2)}
<p><img src="chart.png" alt="A chart"> closes the section.</p>
</article>
<footer>Built by nobody</footer></body></html>`

const CLEAN_PAGE = `<!doctype html><html><head><title>Plain</title></head><body>
<article><h1>Plain</h1>${paragraph(1)}${paragraph(2)}</article>
</body></html>`

describe('selectArticleRegion', () => {
  it('picks the article region and its title', () => {
    const picked = selectArticleRegion(PAGE, 'https://example.com/a')
    expect(picked.title).toBe('Spaced repetition')
    expect(picked.region).toContain('<table>')
    expect(picked.region).not.toContain('<nav>')
    expect(picked.region).not.toContain('Built by nobody')
  })

  it('falls back to the page host when nothing names the article', () => {
    const picked = selectArticleRegion('<html><body><p>tiny</p></body></html>', 'https://x.test/p')
    expect(picked.title).toBe('x.test')
  })
})

describe('extractArticleFragment', () => {
  it('returns the text, the loss list and the state in one call', () => {
    const { title, conversion } = extractArticleFragment(PAGE, 'https://example.com/a')
    expect(title).toBe('Spaced repetition')
    // CNV-002: the anchor keeps its target, resolved against the page address.
    expect(conversion.markdown).toContain('[the docs](https://example.com/docs)')
    // CNV-004: the table keeps its header, its separator and its row.
    expect(conversion.markdown).toContain('Name | Age')
    expect(conversion.markdown).toContain('Ann | 31')
    // The script link keeps its text only and is the one thing counted as lost.
    expect(conversion.markdown).toContain('a script link')
    expect(conversion.losses).toEqual({ link: 1 })
    expect(conversion.state).toBe('lossy')
    expect(conversion.sourceChars).toBeGreaterThan(0)
    expect(conversion.textChars).toBe(conversion.markdown.length)
  })

  it('marks a page that converts with nothing dropped as clean', () => {
    const { conversion } = extractArticleFragment(CLEAN_PAGE, 'https://example.com/b')
    expect(conversion.losses).toEqual({})
    expect(conversion.state).toBe('clean')
  })

  it('never throws on markup it does not know', () => {
    const junk = `<html><body><article>${paragraph(1)}<p>before <foo data-x="1">inside</foo> after</p>${'<div>'.repeat(60)}</article></body></html>`
    const { conversion } = extractArticleFragment(junk, 'https://example.com/c')
    expect(conversion.markdown).toContain('before')
  })
})

describe('the legacy converter still answers the same page the same way', () => {
  it('drops link targets and emits its own pipe table, unchanged', () => {
    const legacy = extractArticleFromHtml(PAGE, 'https://example.com/a')
    expect(legacy.title).toBe('Spaced repetition')
    expect(legacy.content).toContain('See the docs for the schedule')
    expect(legacy.content).not.toContain('[the docs]')
    expect(legacy.content).toContain('| Name | Age |')
  })
})
