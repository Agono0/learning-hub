/**
 * Links in a block's words (spec 06.99, DSG-10000..DSG-10004).
 *
 * The rules a reader would notice: only a web address becomes a link, the address is never
 * rewritten, an address the app cannot read stays words, a link is words inside the block rather
 * than a block, a second link is its own link, and the block refuses the fifty-first.
 */
import { describe, expect, it } from 'vitest'
import {
  LINK_REL,
  LINK_TARGET,
  MAX_LINKS_PER_BLOCK,
  canAddLink,
  countLinks,
  linkSpans,
  pasteIntoRuns,
  readWebAddress,
  safeHref,
  searchableText,
  spliceRuns,
} from '../src/blocks/links'
import { runsToMarkdown, markdownToRuns } from '../src/blocks/markdown-inline'
import { runsLength, textToRuns, toPlainText, type Runs } from '../src/blocks/text'

describe('reading a pasted address (DSG-10000, DSG-10002)', () => {
  it('keeps a web address exactly as it was pasted', () => {
    expect(readWebAddress('https://example.com/Path?q=1#x')).toBe('https://example.com/Path?q=1#x')
    expect(readWebAddress('  http://example.com  ')).toBe('http://example.com')
    // No normalisation: a browser's URL object would add a slash here.
    expect(readWebAddress('https://example.com')).toBe('https://example.com')
    expect(readWebAddress('https://Example.COM/A%20b')).toBe('https://Example.COM/A%20b')
  })

  it('refuses an address that would run something or open a program', () => {
    expect(readWebAddress('javascript:alert(1)')).toBeNull()
    expect(readWebAddress('JavaScript:alert(1)')).toBeNull()
    expect(readWebAddress('data:text/html,<b>x</b>')).toBeNull()
    expect(readWebAddress('vbscript:msgbox(1)')).toBeNull()
    expect(readWebAddress('mailto:someone@example.com')).toBeNull()
    expect(readWebAddress('tel:+201050741179')).toBeNull()
    expect(readWebAddress('myapp://open?id=1')).toBeNull()
  })

  it('never guesses a missing start and never splits a longer paste', () => {
    expect(readWebAddress('example.com/page')).toBeNull()
    expect(readWebAddress('www.example.com')).toBeNull()
    expect(readWebAddress('see https://example.com')).toBeNull()
    expect(readWebAddress('https://example.com\nsecond line')).toBeNull()
    expect(readWebAddress('')).toBeNull()
    expect(readWebAddress('https://')).toBeNull()
    expect(readWebAddress(`https://example.com/${'a'.repeat(4100)}`)).toBeNull()
  })

  it('guards the way out too, so a stored script address never becomes a live link', () => {
    expect(safeHref('https://example.com')).toBe('https://example.com')
    expect(safeHref('javascript:alert(1)')).toBeNull()
    expect(safeHref(undefined)).toBeNull()
    expect(LINK_REL).toContain('noopener')
    expect(LINK_TARGET).toBe('_blank')
  })
})

describe('pasting into a block (DSG-10000)', () => {
  it('turns one address into a link whose words are the address', () => {
    const { runs, kind } = pasteIntoRuns([], 0, 0, 'https://example.com/notes')
    expect(kind).toBe('link')
    expect(runs).toEqual([
      { t: 'https://example.com/notes', m: { href: 'https://example.com/notes' } },
    ])
    expect(countLinks(runs)).toBe(1)
  })

  it('keeps anything that is not one web address as words', () => {
    const { runs, kind } = pasteIntoRuns([], 0, 0, 'buy milk, then call Sam')
    expect(kind).toBe('text')
    expect(runs).toEqual([{ t: 'buy milk, then call Sam' }])
    expect(countLinks(runs)).toBe(0)
  })

  it('replaces the selection and keeps the words around it', () => {
    const start: Runs = textToRuns('a b')
    const { runs, kind } = pasteIntoRuns(start, 2, 3, 'https://example.com')
    expect(kind).toBe('link')
    expect(toPlainText(runs)).toBe('a https://example.com')
    expect(linkSpans(runs)).toEqual([{ start: 2, end: 21, href: 'https://example.com' }])

    const whole: Runs = textToRuns('old address')
    const replaced = pasteIntoRuns(whole, 0, 11, 'https://example.com')
    expect(toPlainText(replaced.runs)).toBe('https://example.com')
  })

  it('keeps two pasted links as two links', () => {
    const first = pasteIntoRuns([], 0, 0, 'https://a.example')
    const second = pasteIntoRuns(
      first.runs,
      runsLength(first.runs),
      runsLength(first.runs),
      ' and https://b.example',
    )
    expect(second.kind).toBe('text')
    const third = pasteIntoRuns(
      second.runs,
      runsLength(second.runs),
      runsLength(second.runs),
      'https://b.example',
    )
    expect(third.kind).toBe('link')
    expect(countLinks(third.runs)).toBe(2)
    expect(linkSpans(third.runs).map((s) => s.href)).toEqual([
      'https://a.example',
      'https://b.example',
    ])
  })

  it('refuses the fifty-first link in one line and leaves the words alone', () => {
    let runs: Runs = []
    for (let i = 0; i < MAX_LINKS_PER_BLOCK; i++) {
      const at = runsLength(runs)
      const step = pasteIntoRuns(runs, at, at, `https://example.com/${i} `)
      runs = step.runs
    }
    expect(countLinks(runs)).toBe(MAX_LINKS_PER_BLOCK)
    expect(canAddLink(runs)).toBe(false)
    const at = runsLength(runs)
    const refused = pasteIntoRuns(runs, at, at, 'https://example.com/one-too-many')
    expect(refused.kind).toBe('link-cap')
    // The words still land; only the link is refused.
    expect(toPlainText(refused.runs)).toBe(`${toPlainText(runs)}https://example.com/one-too-many`)
    expect(countLinks(refused.runs)).toBe(MAX_LINKS_PER_BLOCK)
  })

  it('never adds anything to the address the user pasted', () => {
    const raw = 'https://shop.example/item?id=7&ref=friend'
    const { runs } = pasteIntoRuns([], 0, 0, raw)
    expect(toPlainText(runs)).toBe(raw)
    expect(linkSpans(runs)[0].href).toBe(raw)
  })
})

describe('editing a link afterwards (DSG-10000 rule 1)', () => {
  it('keeps the address when the words change and drops it when the words go', () => {
    const { runs } = pasteIntoRuns([], 0, 0, 'https://example.com')
    const reworded = spliceRuns(runs, 'the notes page')
    expect(toPlainText(reworded)).toBe('the notes page')
    expect(linkSpans(reworded)).toEqual([{ start: 0, end: 14, href: 'https://example.com' }])

    const appended = spliceRuns(reworded, 'the notes page for Tuesday')
    expect(toPlainText(appended)).toBe('the notes page for Tuesday')
    expect(linkSpans(appended)).toHaveLength(1)

    const emptied = spliceRuns(appended, '')
    expect(emptied).toEqual([])
  })

  it('does not give plain typing the link', () => {
    const { runs } = pasteIntoRuns([], 0, 0, 'https://example.com')
    const mixed = spliceRuns(runs, 'notes https://example.com')
    expect(linkSpans(mixed)).toEqual([{ start: 6, end: 25, href: 'https://example.com' }])
    const plain = spliceRuns(mixed, 'notes')
    expect(countLinks(plain)).toBe(0)
  })
})

describe('a link in the page (DSG-10003, DSG-10004)', () => {
  it('draws as its words, and find searches the words rather than an address', () => {
    const { runs } = pasteIntoRuns(textToRuns('read '), 5, 5, 'https://example.com/secret-path')
    const reworded = spliceRuns(runs, 'read the notes')
    expect(searchableText(reworded)).toBe('read the notes')
    expect(searchableText(reworded)).not.toContain('secret-path')
  })

  it('round trips through Markdown without changing the address', () => {
    const { runs } = pasteIntoRuns([], 0, 0, 'https://example.com/a(b)')
    const markdown = runsToMarkdown(runs)
    const back = markdownToRuns(markdown)
    expect(linkSpans(back)[0]?.href).toBe('https://example.com/a(b)')
  })
})
