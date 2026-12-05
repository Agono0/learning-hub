import { describe, expect, it } from 'vitest'
import {
  cellText,
  htmlPreText,
  isLargeTable,
  parseHtmlTable,
  preToFence,
  tableToMarkdown,
} from '../src/capture/tables'
import { htmlFragmentToMarkdown } from '../src/ingest'

const SAMPLE_TABLE = [
  '<table>',
  '<thead><tr><th scope="col">Name</th><th scope="col">Age</th></tr></thead>',
  '<tbody>',
  '<tr><td>Ann</td><td>31</td></tr>',
  '<tr><td>Bo</td><td>4</td></tr>',
  '</tbody>',
  '</table>',
].join('')

const CODE =
  '<pre><code class="language-python">def f():\n    if x:\n        return 1\n    pass</code></pre>'

describe('TXD-002 tables', () => {
  it('turns a table into a real Markdown table with a header row', () => {
    expect(tableToMarkdown(parseHtmlTable(SAMPLE_TABLE))).toBe(
      ['| Name | Age |', '| --- | --- |', '| Ann | 31 |', '| Bo | 4 |'].join('\n'),
    )
  })

  it('adds an empty header row when the table has no th cells', () => {
    const html = '<table><tr><td>A</td><td>B</td></tr><tr><td>1</td><td>2</td></tr></table>'
    expect(tableToMarkdown(parseHtmlTable(html))).toBe(
      ['|  |  |', '| --- | --- |', '| A | B |', '| 1 | 2 |'].join('\n'),
    )
  })

  it('escapes a pipe inside a cell and flattens a line break', () => {
    const html = '<table><tr><th>a|b</th></tr><tr><td>x<br>y</td></tr></table>'
    const markdown = tableToMarkdown(parseHtmlTable(html))
    expect(markdown).toContain('| a\\|b |')
    expect(markdown).toContain('| x y |')
  })

  it('repeats a rowspan and a colspan into every covered cell', () => {
    const html =
      '<table><tr><th>A</th><th>B</th><th>C</th></tr>' +
      '<tr><td rowspan="2">one</td><td colspan="2">two</td></tr>' +
      '<tr><td>three</td><td>four</td></tr></table>'
    const table = parseHtmlTable(html)
    // A merged cell is repeated into every cell it covers, so the grid stays flat.
    expect(table.rows[1]).toEqual(['one', 'two', 'two'])
    expect(table.rows[2]).toEqual(['one', 'three', 'four'])
  })

  it('keeps an image-only cell as an image instead of dropping it', () => {
    const html =
      '<table><tr><th>pic</th></tr><tr><td><img src="/a.png" alt="chart"></td></tr></table>'
    expect(tableToMarkdown(parseHtmlTable(html))).toContain('![chart](/a.png)')
  })

  it('marks a large table', () => {
    const rows = Array.from({ length: 51 }, (_, i) => `<tr><td>${i}</td></tr>`).join('')
    expect(isLargeTable(parseHtmlTable(`<table>${rows}</table>`))).toBe(true)
    expect(isLargeTable(parseHtmlTable(SAMPLE_TABLE))).toBe(false)
  })

  it('reads a cell as text with its tags gone', () => {
    expect(cellText('<b>Ann</b> &amp; Bo')).toBe('Ann & Bo')
  })
})

describe('TXD-002 code blocks', () => {
  it('keeps indentation exactly and adds no stray backticks', () => {
    const { text, language } = htmlPreText(CODE)
    expect(language).toBe('python')
    expect(text).toBe('def f():\n    if x:\n        return 1\n    pass')
    expect(preToFence(text, language)).toBe(
      '```python\ndef f():\n    if x:\n        return 1\n    pass\n```',
    )
  })

  it('uses a four backtick fence when the code holds three', () => {
    expect(preToFence('a ``` b')).toBe('````\na ``` b\n````')
  })

  it('keeps tabs and does not trim the block', () => {
    const { text } = htmlPreText('<pre>\tif x:\n\t\tpass</pre>')
    expect(text).toBe('\tif x:\n\t\tpass')
  })
})

describe('htmlFragmentToMarkdown keeps structure', () => {
  it('emits a Markdown table for an HTML table', () => {
    const markdown = htmlFragmentToMarkdown(`<p>Intro</p>${SAMPLE_TABLE}`)
    expect(markdown).toContain('| Name | Age |')
    expect(markdown).toContain('| Ann | 31 |')
    expect(markdown).not.toContain('NameAge')
  })

  it('emits a fence with the code indentation intact', () => {
    const markdown = htmlFragmentToMarkdown(`<p>Code</p>${CODE}`)
    expect(markdown).toContain('```python\ndef f():\n    if x:\n        return 1\n    pass\n```')
  })

  it('still converts inline code', () => {
    expect(htmlFragmentToMarkdown('<p>Use <code>a &lt; b</code> here</p>')).toBe('Use `a < b` here')
  })
})
