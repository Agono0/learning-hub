import { describe, expect, it } from 'vitest'
import {
  detectTrigger,
  joinSegments,
  listEnter,
  parseCallout,
  parseFence,
  parseFootnote,
  parseMath,
  parseToggle,
  resolveToggleOpen,
  setToggleOpen,
  toggleViewKey,
  replaceRange,
  replaceSegmentText,
  segmentIndexAt,
  splitSegments,
  textDirection,
  toggleWrap,
} from '../src/blocks/live-preview'

const kinds = (md: string) => splitSegments(md).map((s) => s.kind)

describe('splitSegments', () => {
  it('round-trips arbitrary documents', () => {
    const docs = [
      '',
      '\n',
      'a',
      '# T\n\ntext\nmore\n\n- a\n- b\n\n```js\ncode\n```\n> q\n> [!note] x',
      '```\nunclosed\n\n$$\nx',
      'مرحبا\n\n> [!tip] نصيحة\n> نص\n\n$$x^2$$',
      '- [ ] a\r\n- [x] b',
    ]
    for (const d of docs) expect(joinSegments(splitSegments(d))).toBe(d.replace(/\r\n?/g, '\n'))
  })

  it('classifies each construct', () => {
    expect(kinds('# H')).toEqual(['heading'])
    expect(kinds('---')).toEqual(['hr'])
    expect(kinds('- a\n1. b\n- [ ] c')).toEqual(['list', 'list', 'task'])
    expect(kinds('> plain\n> more')).toEqual(['quote'])
    expect(kinds('> [!warning] T\n> body\n> body2')).toEqual(['callout'])
    expect(kinds('```mermaid\ngraph TD\n```')).toEqual(['mermaid'])
    expect(kinds('```ts\nx\n```')).toEqual(['code'])
    expect(kinds('$$\nx\n$$')).toEqual(['math'])
    expect(kinds('$$x$$')).toEqual(['math'])
    expect(kinds('[^1]: note\n    more')).toEqual(['footnote'])
    expect(kinds('one\ntwo\n\nthree')).toEqual(['paragraph', 'blank', 'paragraph'])
  })

  it('keeps markers inside a fence as code, not blocks', () => {
    expect(kinds('```\n# not heading\n- not list\n> not quote\n```')).toEqual(['code'])
  })

  it('treats an unclosed fence as running to the end', () => {
    expect(kinds('```\na\n\nb')).toEqual(['code'])
  })

  it('a longer closing fence ends the block; a shorter one does not', () => {
    expect(kinds('````\n```\nx\n````\nafter')).toEqual(['code', 'paragraph'])
  })

  it('offsets index the document', () => {
    const md = 'ab\n\ncde'
    const s = splitSegments(md)
    expect(s.map((x) => [x.start, x.end])).toEqual([
      [0, 2],
      [3, 3],
      [4, 7],
    ])
    expect(md.slice(s[2]!.start, s[2]!.end)).toBe('cde')
    expect(segmentIndexAt(s, 0)).toBe(0)
    expect(segmentIndexAt(s, 2)).toBe(0)
    expect(segmentIndexAt(s, 3)).toBe(1)
    expect(segmentIndexAt(s, 6)).toBe(2)
    expect(segmentIndexAt(s, 99)).toBe(2)
  })

  it('offsets stay right with Arabic and emoji', () => {
    const md = 'مرحبا 👋\n# عنوان'
    const s = splitSegments(md)
    expect(md.slice(s[1]!.start, s[1]!.end)).toBe('# عنوان')
  })
})

describe('meta parsers', () => {
  it('parseCallout', () => {
    expect(parseCallout('> [!Note]- Title\n> line1\n>\n> line3')).toEqual({
      calloutKind: 'note',
      title: 'Title',
      body: 'line1\n\nline3',
      fold: '-',
    })
    expect(parseCallout('> plain')).toBeNull()
  })
  it('parseMath', () => {
    expect(parseMath('$$\nx^2\n$$').tex).toBe('x^2')
    expect(parseMath('$$ y $$').tex).toBe('y')
  })
  it('parseFootnote', () => {
    expect(parseFootnote('[^a]: first\n    second')).toEqual({ label: 'a', body: 'first\nsecond' })
    expect(parseFootnote('nope')).toBeNull()
  })
  it('parseFence', () => {
    expect(parseFence('```mermaid\ngraph TD\nA-->B\n```')).toEqual({
      info: 'mermaid',
      code: 'graph TD\nA-->B',
    })
    expect(parseFence('```\nopen').code).toBe('open')
  })
})

describe('textDirection', () => {
  it('uses the first strong letter and skips markers and digits', () => {
    expect(textDirection('## مرحبا hello')).toBe('rtl')
    expect(textDirection('12 - hello مرحبا')).toBe('ltr')
    expect(textDirection('123 ---')).toBeNull()
    expect(textDirection('שלום')).toBe('rtl')
  })
})

describe('detectTrigger', () => {
  it('finds a slash at line start and after a space', () => {
    expect(detectTrigger('/hea', 4)).toEqual({ kind: 'slash', query: 'hea', start: 0, end: 4 })
    expect(detectTrigger('a /', 3)).toEqual({ kind: 'slash', query: '', start: 2, end: 3 })
  })
  it('ignores a slash inside a word or URL', () => {
    expect(detectTrigger('a/b', 3)).toBeNull()
    expect(detectTrigger('http://x', 8)).toBeNull()
  })
  it('finds a wikilink query, including Arabic', () => {
    expect(detectTrigger('see [[Pa', 8)).toEqual({
      kind: 'wikilink',
      query: 'Pa',
      start: 4,
      end: 8,
    })
    expect(detectTrigger('[[صفحة', 6)).toEqual({
      kind: 'wikilink',
      query: 'صفحة',
      start: 0,
      end: 6,
    })
  })
  it('closes after ]] and on a new line', () => {
    expect(detectTrigger('[[A]] b', 7)).toBeNull()
    expect(detectTrigger('[[A\nB', 5)).toBeNull()
  })
  it('never triggers inside code or math', () => {
    expect(detectTrigger('```\n/x', 6)).toBeNull()
    expect(detectTrigger('```\n[[x', 7)).toBeNull()
    expect(detectTrigger('$$\n/x', 5)).toBeNull()
  })
  it('wikilink beats a slash in the query', () => {
    expect(detectTrigger('[[a/b', 5)?.kind).toBe('wikilink')
  })
})

describe('listEnter', () => {
  it('continues bullets, numbers and tasks', () => {
    expect(listEnter('- a')).toEqual({ kind: 'continue', prefix: '- ' })
    expect(listEnter('  9. a')).toEqual({ kind: 'continue', prefix: '  10. ' })
    expect(listEnter('- [x] done')).toEqual({ kind: 'continue', prefix: '- [ ] ' })
  })
  it('exits on an empty item and ignores other lines', () => {
    expect(listEnter('- ')).toEqual({ kind: 'exit' })
    expect(listEnter('1. ')).toEqual({ kind: 'exit' })
    expect(listEnter('text')).toBeNull()
  })
})

describe('toggleWrap and replaceRange', () => {
  it('wraps, then unwraps via surrounding markers', () => {
    const a = toggleWrap('hello world', 6, 11, '**')
    expect(a).toEqual({ text: 'hello **world**', start: 8, end: 13 })
    const b = toggleWrap(a.text, a.start, a.end, '**')
    expect(b.text).toBe('hello world')
    expect([b.start, b.end]).toEqual([6, 11])
  })
  it('unwraps a selection that includes the markers', () => {
    expect(toggleWrap('**x**', 0, 5, '**').text).toBe('x')
  })
  it('wraps an empty selection with the caret between', () => {
    expect(toggleWrap('ab', 1, 1, '*')).toEqual({ text: 'a**b', start: 2, end: 2 })
  })
  it('replaceRange clamps', () => {
    expect(replaceRange('abc', 1, 2, 'X')).toBe('aXc')
    expect(replaceRange('abc', -5, 99, 'X')).toBe('X')
  })
})

describe('toggle segments (BLK-044)', () => {
  const carrier = (open: boolean, title: string) =>
    `<!--lh:block {"type":"toggle","props":{"open":${open}}}-->${title}`

  it('keeps the carrier line and its indented children in one segment', () => {
    const md = `${carrier(false, 'Details')}\n  - a\n  - b\n\nafter`
    const segs = splitSegments(md)
    expect(segs.map((s) => s.kind)).toEqual(['toggle', 'blank', 'paragraph'])
    expect(segs[0]!.text).toBe(`${carrier(false, 'Details')}\n  - a\n  - b`)
    expect(joinSegments(segs)).toBe(md)
  })

  it('keeps children nested deeper than one level inside the toggle', () => {
    const md = `${carrier(true, 'T')}\n  - a\n    - nested`
    expect(kinds(md)).toEqual(['toggle'])
  })

  it('ends a paragraph before a toggle and ignores non-toggle carriers', () => {
    expect(kinds(`intro\n${carrier(true, 'T')}`)).toEqual(['paragraph', 'toggle'])
    expect(kinds('<!--lh:block {"type":"callout"}-->x')).toEqual(['paragraph'])
    expect(kinds('<!--lh:block {broken-->x')).toEqual(['paragraph'])
  })

  it('parses title, shared state and dedented Arabic body', () => {
    const t = parseToggle(`${carrier(true, 'عنوان')}\n  نص أول\n    - فرعي`)
    expect(t).toEqual({ open: true, title: 'عنوان', body: 'نص أول\n  - فرعي' })
    expect(parseToggle('plain')).toBeNull()
  })

  it('flips only props.open and keeps other props and children', () => {
    const src = `<!--lh:block {"type":"toggle","props":{"open":false,"x":1}}-->T\n  child`
    const out = setToggleOpen(src, true)
    expect(parseToggle(out)?.open).toBe(true)
    expect(out).toContain('"x":1')
    expect(out.endsWith('T\n  child')).toBe(true)
    expect(setToggleOpen('plain', true)).toBe('plain')
  })

  it('lets a per-user override win without touching the shared value', () => {
    expect(resolveToggleOpen(false, true)).toBe(true)
    expect(resolveToggleOpen(true, false)).toBe(false)
    expect(resolveToggleOpen(true, undefined)).toBe(true)
    expect(toggleViewKey(' Notes ', 1)).toBe('1:notes')
  })
})

describe('toggle strings (Arabic)', () => {
  it('has Arabic text for every toggle key', async () => {
    const { default: ar } = (await import('../src/i18n/catalogs/ar')) as {
      default?: Record<string, string>
      ar?: Record<string, string>
    }
    const cat =
      ar ??
      (
        (await import('../src/i18n/catalogs/ar')) as never as Record<string, Record<string, string>>
      )['ar']!
    for (const k of ['expand', 'collapse', 'empty']) {
      expect(cat[`editor.render.toggle.${k}`]).toMatch(/[\u0600-\u06FF]/)
    }
  })
})

/**
 * The write half of a nested block (#4733). This body is what a column or a tab hands its nested
 * segments: a nested callout, a nested toggle with props on its carrier line, a nested task list
 * and two paragraphs. One edit must change exactly one segment, and every other byte, carrier
 * lines included, must come back as it was.
 */
const NESTED_BODY = [
  '> [!note] Read this',
  '> quoted body',
  '',
  '<!--lh:block {"type":"toggle","props":{"open":true}}-->Details',
  '  child line inside the toggle',
  '',
  '- [ ] first task',
  '- [x] second task',
  '',
  'First paragraph line one',
  'First paragraph line two',
  '',
  'Second paragraph',
].join('\n')

describe('replaceSegmentText', () => {
  it('changes exactly one segment and keeps every other byte', () => {
    expect(joinSegments(splitSegments(NESTED_BODY))).toBe(NESTED_BODY)
    const before = splitSegments(NESTED_BODY)
    const task = before.find((s) => s.kind === 'task')!
    const next = replaceSegmentText(NESTED_BODY, task.index, '- [x] first task')
    expect(joinSegments(splitSegments(next))).toBe(next)
    expect(next).toBe(NESTED_BODY.replace('- [ ] first task', '- [x] first task'))
    const after = splitSegments(next)
    expect(after.map((s) => s.kind)).toEqual(before.map((s) => s.kind))
    expect(after.filter((s, i) => s.text !== before[i]!.text).map((s) => s.index)).toEqual([
      task.index,
    ])
    // By name, not by length: a dropped carrier silently deletes a block.
    const lines = next.split('\n')
    expect(lines).toContain('> [!note] Read this')
    expect(lines).toContain('<!--lh:block {"type":"toggle","props":{"open":true}}-->Details')
    expect(lines).toContain('  child line inside the toggle')
    expect(lines).toContain('Second paragraph')
  })

  it('rewrites a toggle and keeps the props on its carrier line', () => {
    const before = splitSegments(NESTED_BODY)
    const toggle = before.find((s) => s.kind === 'toggle')!
    const next = replaceSegmentText(
      NESTED_BODY,
      toggle.index,
      toggle.text.replace('Details', 'Shown'),
    )
    expect(next.split('\n')).toContain(
      '<!--lh:block {"type":"toggle","props":{"open":true}}-->Shown',
    )
    expect(splitSegments(next).map((s) => s.kind)).toEqual(before.map((s) => s.kind))
  })

  it('returns the body unchanged for an index it does not hold', () => {
    expect(replaceSegmentText(NESTED_BODY, -1, 'x')).toBe(NESTED_BODY)
    expect(replaceSegmentText(NESTED_BODY, 99, 'x')).toBe(NESTED_BODY)
  })
})
