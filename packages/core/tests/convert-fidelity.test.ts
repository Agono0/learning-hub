import { describe, expect, it } from 'vitest'
import {
  DEGRADED_RATIO,
  LARGE_CODE_BYTES,
  MAX_LIST_DEPTH,
  MAX_TABLE_COLUMNS,
  MAX_TABLE_ROWS,
  SNAPSHOT_MAX_BYTES,
  SNAPSHOT_TTL_DAYS,
  addLoss,
  byteLength,
  collapseOutsideFences,
  conversionReport,
  conversionState,
  convertFragment,
  convertHtml,
  decodeEntities,
  definitionListToMarkdown,
  dismissReport,
  fenceFor,
  imageMarkdown,
  inlineCode,
  languageHint,
  linkMarkdown,
  lossesByKind,
  preToFence,
  reconvertAllowed,
  reconvertResult,
  resolveUrl,
  snapshotCapped,
  snapshotExpires,
  snapshotInExport,
  snapshotPolicy,
  stripTracking,
  tableToMarkdown,
  totalLosses,
  type Cell,
} from '../src/convert'

const base = 'https://x.org/p'
const DAY = 24 * 60 * 60 * 1000

const convert = (html: string) => convertFragment(html, { base })

describe('CNV-001 loss list and state', () => {
  it('returns a loss list for an empty input', () => {
    const result = convertFragment('')
    expect(result.markdown).toBe('')
    expect(result.losses).toEqual({})
    expect(result.state).toBe('clean')
  })

  it('counts per kind and never merges kinds into one number', () => {
    const list = addLoss(addLoss({}, 'image', 20), 'table')
    expect(totalLosses(list)).toBe(21)
    expect(lossesByKind(list)).toEqual([
      { kind: 'image', count: 20 },
      { kind: 'table', count: 1 },
    ])
  })

  it('marks a capture degraded under forty percent of the source text', () => {
    expect(conversionState(1000, 1000 * DEGRADED_RATIO, {})).toBe('clean')
    expect(conversionState(1000, 399, {})).toBe('degraded')
    expect(conversionState(100, 100, { image: 1 })).toBe('lossy')
  })

  it('never throws on unknown markup and counts it once', () => {
    const result = convert('<p>Hello <blink>there</blink></p>')
    expect(result.markdown).toBe('Hello there')
    expect(result.losses.unknown_tag).toBe(1)
  })

  it('keeps a clean capture clean and shows no badge', () => {
    const result = convert('<p>Plain text.</p>')
    expect(result.state).toBe('clean')
    expect(result.markdown).toBe('Plain text.')
  })

  it('decodes entities and keeps a heading level', () => {
    expect(decodeEntities('a &lt; b &amp; c &#65;')).toBe('a < b & c A')
    expect(convert('<h2>Title</h2>').markdown).toBe('## Title')
  })
})

describe('CNV-002 links and images', () => {
  it('keeps the target as a markdown link', () => {
    const result = convert('<p>See <a href="https://x.org/a">the docs</a> now.</p>')
    expect(result.markdown).toBe('See [the docs](https://x.org/a) now.')
    expect(result.losses.link).toBeUndefined()
  })

  it('resolves a relative address against the page address', () => {
    expect(resolveUrl('/a', base)).toBe('https://x.org/a')
    expect(convert('<p><a href="/a">go</a></p>').markdown).toBe('[go](https://x.org/a)')
  })

  it('keeps only the text for a script, data or mail target', () => {
    expect(resolveUrl('javascript:void(0)', base)).toBeNull()
    expect(convert('<p><a href="javascript:void(0)">click</a></p>').markdown).toBe('click')
    expect(convert('<p><a href="mailto:a@x.org">mail</a></p>').markdown).toBe('mail')
    expect(convert('<p><a href="javascript:void(0)">click</a></p>').losses.link).toBe(1)
  })

  it('uses the address as the text of an empty anchor', () => {
    expect(convert('<p><a href="https://x.org/a"></a></p>').markdown).toBe(
      '[https://x.org/a](https://x.org/a)',
    )
  })

  it('keeps the image alt text and never fuses its neighbours', () => {
    const result = convert('<p>x<img src="https://x.org/a.png" alt="A chart">y</p>')
    expect(result.markdown).toBe('x ![A chart](https://x.org/a.png) y')
    expect(imageMarkdown('A chart', 'javascript:x', { base })).toEqual({
      markdown: '[A chart]',
      loss: 1,
    })
  })

  it('keeps a fragment link only when the target exists', () => {
    const options = { base, stripTracking: false, fragmentTargets: ['section'] }
    expect(linkMarkdown('jump', '#section', options).markdown).toBe('[jump](#section)')
    expect(linkMarkdown('jump', '#missing', options).markdown).toBe('jump')
  })

  it('removes tracking parameters only when the setting is on', () => {
    const url = 'https://x.org/a?utm_source=n&id=7&fbclid=z'
    expect(stripTracking(url, false)).toBe(url)
    expect(stripTracking(url, true)).toBe('https://x.org/a?id=7')
  })
})

describe('CNV-003 images through the converter', () => {
  it('keeps the alt text when the source is not an address', () => {
    const result = convert('<p><img src="data:image/png;base64,AAA" alt="Chart"></p>')
    expect(result.markdown).toBe('[Chart]')
    expect(result.losses.image).toBe(1)
  })

  it('gives an image without alt text a plain label', () => {
    expect(convert('<p><img src="https://x.org/a.png"></p>').markdown).toBe(
      '![image](https://x.org/a.png)',
    )
  })
})

describe('CNV-004 tables', () => {
  const sample = '<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ann</td><td>31</td></tr></table>'

  it('writes a header, a separator and a row', () => {
    expect(convert(sample).markdown).toBe('Name | Age\n--- | ---\nAnn | 31')
  })

  it('escapes a pipe inside a cell', () => {
    const html = '<table><tr><th>a</th></tr><tr><td>x | y</td></tr></table>'
    expect(convert(html).markdown).toContain('x \\| y')
  })

  it('guesses a header from the first row and counts it', () => {
    const html = '<table><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>'
    const result = convert(html)
    expect(result.markdown.split('\n')[0]).toBe('a | b')
    expect(result.losses.table_header_guess).toBe(1)
  })

  it('repeats a spanning cell and counts it', () => {
    const html = '<table><tr><th>a</th><th>b</th></tr><tr><td colspan="2">wide</td></tr></table>'
    const result = convert(html)
    expect(result.markdown).toContain('wide | wide')
    expect(result.losses.table_span).toBe(1)
  })

  it('falls back to text lines for a very large table', () => {
    const rows = Array.from({ length: MAX_TABLE_ROWS + 5 }, () => '<tr><td>a</td><td>b</td></tr>')
    const html = `<table>${rows.join('')}</table>`
    const result = convert(html)
    expect(result.markdown.split('\n')[0]).toBe('a | b')
    expect(result.markdown).not.toContain('---')
    expect(result.losses.table_too_large).toBe(1)
  })

  it('falls back for more than twelve columns', () => {
    const cells = Array.from({ length: MAX_TABLE_COLUMNS + 1 }, (_, i) => `<td>c${i}</td>`)
    const result = convert(`<table><tr>${cells.join('')}</tr><tr>${cells.join('')}</tr></table>`)
    expect(result.losses.table_too_large).toBe(1)
  })

  it('flattens a layout table without a loss', () => {
    const html = '<table><tr><td><p>One</p><p>Two</p></td></tr></table>'
    const result = convert(html)
    expect(result.markdown).toBe('One\n\nTwo')
    expect(totalLosses(result.losses)).toBe(0)
  })

  it('flattens a nested table and counts it', () => {
    const html =
      '<table><tr><th>a</th></tr><tr><td><table><tr><td>inner</td></tr></table></td></tr></table>'
    expect(convert(html).losses.nested_table).toBe(1)
  })

  it('turns a cell line break into a space', () => {
    const html = '<table><tr><th>a</th></tr><tr><td>x<br>y</td></tr></table>'
    expect(convert(html).markdown).toContain('x y')
  })
})

describe('CNV-005 lists', () => {
  it('keeps ordered numbers', () => {
    expect(convert('<ol><li>One</li><li>Two</li></ol>').markdown).toBe('1. One\n2. Two')
  })

  it('starts at the start attribute and counts down when reversed', () => {
    expect(convert('<ol start="5"><li>a</li><li>b</li></ol>').markdown).toBe('5. a\n6. b')
    expect(convert('<ol reversed><li>a</li><li>b</li></ol>').markdown).toBe('2. a\n1. b')
  })

  it('counts a lettered list style as a loss', () => {
    const result = convert('<ol type="a"><li>a</li></ol>')
    expect(result.losses.list_style).toBe(1)
    expect(result.markdown).toBe('1. a')
  })

  it('puts a nested child on its own indented line', () => {
    const html = '<ul><li>Top<ul><li>Child</li></ul></li><li>Next</li></ul>'
    expect(convert(html).markdown).toBe('- Top\n  - Child\n- Next')
  })

  it('flattens past six levels and counts it', () => {
    const build = (level: number): string =>
      level === 0 ? '<li>deep</li>' : `<li>level ${level}<ul>${build(level - 1)}</ul></li>`
    const result = convert(`<ul>${build(MAX_LIST_DEPTH + 2)}</ul>`)
    expect(result.losses.list_depth ?? 0).toBeGreaterThanOrEqual(1)
  })

  it('keeps a task item checkbox', () => {
    const html =
      '<ul><li><input type="checkbox" checked> done</li><li><input type="checkbox"> todo</li></ul>'
    expect(convert(html).markdown).toBe('- [x] done\n- [ ] todo')
  })

  it('keeps a paragraph inside an item as a continuation line', () => {
    const html = '<ul><li><p>First</p><p>Second</p></li></ul>'
    expect(convert(html).markdown).toBe('- First\n  Second')
  })

  it('writes a definition list as bold terms and indented definitions', () => {
    const result = definitionListToMarkdown('<dt>Term</dt><dd>Meaning</dd>', (html) =>
      convertHtml(html, { base }),
    )
    expect(result.markdown).toBe('**Term**\n  Meaning')
  })

  it('keeps a flat unordered list as dashes', () => {
    expect(convert('<ul><li>Keep cards atomic</li></ul>').markdown).toBe('- Keep cards atomic')
  })
})

describe('CNV-006 code', () => {
  const python = '<pre><code class="language-python">def f():\n    return 1\n</code></pre>'

  it('writes a fence with the language and keeps the indent', () => {
    const result = convert(python)
    expect(result.markdown).toBe('```python\ndef f():\n    return 1\n```')
  })

  it('reads a hint from data-lang and writes none when unknown', () => {
    expect(languageHint({ 'data-lang': 'ts' })).toBe('ts')
    expect(languageHint({ class: 'lang-rs' })).toBe('rs')
    expect(languageHint({})).toBeNull()
  })

  it('keeps tabs inside a block', () => {
    const result = convert('<pre>a\n\tb</pre>')
    expect(result.markdown).toBe('```\na\n\tb\n```')
  })

  it('lengthens the outer fence when the code holds a fence line', () => {
    const result = convert('<pre>```\ninner\n```</pre>')
    expect(result.markdown.startsWith('````')).toBe(true)
    expect(fenceFor('```')).toBe('````')
  })

  it('keeps inline code and its backtick delimiter', () => {
    expect(convert('<p>Use <code>a &lt; b</code> here</p>').markdown).toBe('Use `a < b` here')
    expect(inlineCode('a `b` c')).toBe('``a `b` c``')
  })

  it('collapses whitespace outside fences only', () => {
    const text = 'a    b\n```\nc    d\n```'
    expect(collapseOutsideFences(text)).toBe('a b\n```\nc    d\n```')
  })

  it('flags a code block over two hundred kilobytes', () => {
    const big = 'x'.repeat(LARGE_CODE_BYTES + 1)
    const result = convert(`<pre>${big}</pre>`)
    expect(result.losses.large_code).toBe(1)
    expect(byteLength(big)).toBe(LARGE_CODE_BYTES + 1)
  })

  it('flattens highlighting spans with no loss', () => {
    const result = convert('<pre><code><span class="k">def</span> f():</code></pre>')
    expect(result.markdown).toBe('```\ndef f():\n```')
    expect(totalLosses(result.losses)).toBe(0)
  })

  it('exposes the fence of a pre with its hint', () => {
    expect(preToFence('x', { class: 'language-go' })).toEqual({
      markdown: '```go\nx\n```',
      language: 'go',
      large: false,
    })
  })
})

describe('CNV-007 conversion report', () => {
  it('lists only non zero kinds, most lost first', () => {
    const report = conversionReport({
      state: 'lossy',
      losses: { image: 3, table: 1 },
      sourceChars: 900,
      textChars: 500,
      hasSnapshot: false,
      dismissed: false,
    })
    expect(report.lines.map((line) => line.kind)).toEqual(['image', 'table'])
    expect(report.count).toBe(4)
    expect(report.collapsed).toBe(true)
    expect(report.modal).toBe(false)
    expect(report.fullLine).toBeNull()
  })

  it('shows a single line and no list for a clean capture', () => {
    const report = conversionReport({
      state: 'clean',
      losses: {},
      sourceChars: 10,
      textChars: 10,
      hasSnapshot: false,
      dismissed: false,
    })
    expect(report.lines).toEqual([])
    expect(report.fullLine).toBe('capture.conversion.convertedFully')
    expect(report.stateLine).toBeNull()
    expect(report.state).toBe('clean')
    expect(report.openSourceTemplate).toBe('capture.conversion.noSnapshot')
  })

  it('never claims a full conversion for a degraded capture that recorded no kind', () => {
    // A page the converter could not read leaves the degraded verdict and no per-kind entry (loss.ts
    // rule 5), and rule 3's single line is about a clean capture, not about an empty list.
    const report = conversionReport({
      state: 'degraded',
      losses: {},
      sourceChars: 18420,
      textChars: 1200,
      hasSnapshot: false,
      dismissed: false,
    })
    expect(report.lines).toEqual([])
    expect(report.fullLine).toBeNull()
    expect(report.stateLine).toBe('capture.conversion.notFullyKept')
    expect(report.count).toBe(0)
    expect(report.counts).toEqual({ sourceChars: 18420, textChars: 1200 })
  })

  it('offers the source when a snapshot exists and hides on dismiss without losing data', () => {
    const report = conversionReport({
      state: 'degraded',
      losses: { table: 1 },
      sourceChars: 900,
      textChars: 100,
      hasSnapshot: true,
      dismissed: false,
    })
    expect(report.offerOpenSource).toBe(true)
    const dismissed = dismissReport({ table: 1 })
    expect(dismissed.dismissed).toBe(true)
    expect(dismissed.losses).toEqual({ table: 1 })
  })
})

describe('CNV-008 snapshot and re-conversion', () => {
  it('keeps a snapshot for a degraded capture always and for a lossy one by setting', () => {
    expect(snapshotPolicy('degraded', false)).toEqual({ keep: true, reason: 'degraded' })
    expect(snapshotPolicy('lossy', false).keep).toBe(false)
    expect(snapshotPolicy('lossy', true)).toEqual({ keep: true, reason: 'setting' })
    expect(snapshotPolicy('clean', true).keep).toBe(false)
  })

  it('caps the snapshot at eight megabytes', () => {
    expect(snapshotCapped('small')).toEqual({ html: 'small', truncated: false })
    const big = 'x'.repeat(SNAPSHOT_MAX_BYTES + 10)
    const capped = snapshotCapped(big)
    expect(capped.truncated).toBe(true)
    expect(byteLength(capped.html)).toBe(SNAPSHOT_MAX_BYTES)
  })

  it('expires at thirty days and refuses after that', () => {
    const keptAt = 1_700_000_000_000
    expect(snapshotExpires(keptAt)).toBe(keptAt + SNAPSHOT_TTL_DAYS * DAY)
    expect(
      reconvertAllowed({
        snapshotExists: true,
        expiresAt: snapshotExpires(keptAt),
        userEdited: false,
        now: keptAt + SNAPSHOT_TTL_DAYS * DAY,
      }),
    ).toEqual({ allowed: false, reason: 'expired', template: 'capture.conversion.snapshotGone' })
  })

  it('refuses an edited item with its reason and allows the rest', () => {
    expect(
      reconvertAllowed({ snapshotExists: true, expiresAt: null, userEdited: true, now: 0 }),
    ).toEqual({ allowed: false, reason: 'edited', template: 'capture.conversion.editedRefused' })
    expect(
      reconvertAllowed({ snapshotExists: false, expiresAt: null, userEdited: false, now: 0 })
        .reason,
    ).toBe('no_snapshot')
    expect(
      reconvertAllowed({ snapshotExists: true, expiresAt: null, userEdited: false, now: 0 })
        .allowed,
    ).toBe(true)
  })

  it('keeps the old text as a revision', () => {
    expect(reconvertResult('old', 'new', ['older'])).toEqual({
      text: 'new',
      revisions: ['older', 'old'],
      template: 'capture.conversion.reconverted',
    })
  })

  it('includes the snapshot in an export only when source files are asked for', () => {
    expect(snapshotInExport(true)).toBe(true)
    expect(snapshotInExport(false)).toBe(false)
  })
})

describe('table module directly', () => {
  it('expands a rowspan across rows', () => {
    const html =
      '<table><tr><th>a</th><th>b</th></tr><tr><td rowspan="2">tall</td><td>1</td></tr><tr><td>2</td></tr></table>'
    const result = tableToMarkdown(html, (cell) => ({ markdown: cell, losses: {} }))
    expect(result.markdown).toBe('a | b\n--- | ---\ntall | 1\ntall | 2')
    expect(result.losses.table_span).toBe(1)
  })

  it('treats a single column table as layout text', () => {
    const html = '<table><tr><td>only</td></tr></table>'
    const result = tableToMarkdown(html, (cell) => ({ markdown: cell, losses: {} }))
    expect(result.markdown).toBe('only')
    expect(result.losses).toEqual({})
  })

  it('exposes the cell shape it parses', () => {
    const cells: Cell[] = [{ text: 'x', header: true, colspan: 1, rowspan: 1 }]
    expect(cells[0].text).toBe('x')
  })
})
