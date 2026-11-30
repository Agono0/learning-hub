import { describe, expect, it } from 'vitest'
import {
  ANCHOR_FORMAT_VERSION,
  CONTEXT_CHARS,
  createAnchor,
  findTextForReattach,
  reanchorAll,
  reattach,
  resolveAnchor,
} from '../src/anchors/index'

const DOC =
  'Spaced repetition schedules reviews just before you would forget. ' +
  'The forgetting curve falls fast at first and then slowly. ' +
  'Retrieval practice strengthens memory more than rereading does. ' +
  'Interleaving mixes topics so that you learn to tell them apart.'

const anchorOf = (doc: string, text: string, nth = 0) => {
  let from = -1
  for (let i = 0; i <= nth; i++) from = doc.indexOf(text, from + 1)
  return createAnchor(doc, from, from + text.length)!
}

describe('anchor model (STB-001)', () => {
  it('stores quote, 32 characters of context, position and a format version', () => {
    const a = anchorOf(DOC, 'forgetting curve')
    expect(a.version).toBe(ANCHOR_FORMAT_VERSION)
    expect(a.quote).toBe('forgetting curve')
    expect(a.prefix.length).toBeLessThanOrEqual(CONTEXT_CHARS)
    expect(a.suffix.length).toBeLessThanOrEqual(CONTEXT_CHARS)
    expect(a.prefix.endsWith('The ')).toBe(true)
    expect(a.start).toBe(DOC.indexOf('forgetting curve'))
  })
  it('keeps a viewer hint and refuses empty or out of range selections', () => {
    expect(createAnchor(DOC, 0, 5, 'p3')!.hint).toBe('p3')
    expect(createAnchor(DOC, 5, 5)).toBeNull()
    expect(createAnchor(DOC, -1, 5)).toBeNull()
    expect(createAnchor(DOC, 0, DOC.length + 1)).toBeNull()
    expect(createAnchor(DOC, 1.5, 4)).toBeNull()
    expect(createAnchor('a   b', 1, 4)).toBeNull() // whitespace only
  })
  it('context is clipped at the document edges', () => {
    const a = createAnchor(DOC, 0, 6)!
    expect(a.prefix).toBe('')
  })
})

describe('resolution (STB-002)', () => {
  it('finds an unchanged anchor exactly', () => {
    const a = anchorOf(DOC, 'Retrieval practice strengthens memory')
    const r = resolveAnchor(DOC, a)
    expect(r).toMatchObject({ kind: 'found', confidence: 'exact', start: a.start })
  })
  it('follows the text when text is inserted before it', () => {
    const a = anchorOf(DOC, 'Retrieval practice strengthens memory')
    const moved = 'A brand new opening paragraph was added here. ' + DOC
    const r = resolveAnchor(moved, a)
    expect(r.kind).toBe('found')
    if (r.kind === 'found') expect(moved.slice(r.start, r.end)).toBe(a.quote)
  })
  it('picks the right copy of a repeated quote by its context', () => {
    const doc = 'Intro. See the note. First case: the answer is yes. Second case: the answer is no.'
    const a = anchorOf(doc, 'the answer is', 1)
    const r = resolveAnchor(doc, a)
    expect(r.kind).toBe('found')
    if (r.kind === 'found') {
      expect(r.start).toBe(doc.lastIndexOf('the answer is'))
      expect(r.confidence).toBe('context')
    }
  })
  it('resolves across a reflow that changes whitespace and line breaks', () => {
    const a = anchorOf(DOC, 'falls fast at first and then slowly')
    const reflowed = DOC.replace(/ /g, '\n  ')
    const r = resolveAnchor(reflowed, a)
    expect(r).toMatchObject({ kind: 'found', confidence: 'flexible' })
    if (r.kind === 'found')
      expect(reflowed.slice(r.start, r.end).replace(/\s+/g, ' ')).toBe(a.quote)
  })
  it('resolves at three layout widths (fixture)', () => {
    const a = anchorOf(DOC, 'Interleaving mixes topics')
    for (const width of [30, 60, 120]) {
      const words = DOC.split(' ')
      let line = ''
      const lines: string[] = []
      for (const w of words) {
        if ((line + ' ' + w).length > width) {
          lines.push(line)
          line = w
        } else line = line ? line + ' ' + w : w
      }
      lines.push(line)
      const wrapped = lines.join('\n')
      const r = resolveAnchor(wrapped, a)
      expect(r.kind).toBe('found')
      if (r.kind === 'found')
        expect(wrapped.slice(r.start, r.end).replace(/\s+/g, ' ')).toBe(a.quote)
    }
  })
  it('finds a lightly edited quote with a fuzzy match and says so', () => {
    const a = anchorOf(DOC, 'Retrieval practice strengthens memory more than rereading does')
    const edited = DOC.replace('strengthens', 'strengthen').replace('rereading', 're-reading')
    const r = resolveAnchor(edited, a)
    expect(r.kind).toBe('found')
    if (r.kind === 'found') {
      expect(r.confidence).toBe('fuzzy')
      expect(edited.slice(r.start, r.end)).toContain('Retrieval practice')
      expect(r.score).toBeGreaterThan(0.75)
    }
  })
  it('never silently drops: a removed quote is an orphan', () => {
    const a = anchorOf(DOC, 'Interleaving mixes topics so that you learn to tell them apart')
    const r = resolveAnchor('Nothing of the old text is left in this document at all.', a)
    expect(r).toEqual({ kind: 'orphan' })
  })
  it('a short edited quote is an orphan rather than a bad fuzzy guess', () => {
    const a = anchorOf(DOC, 'memory')
    expect(resolveAnchor('mamory only', a)).toEqual({ kind: 'orphan' })
  })
  it('reports ambiguity when equal copies cannot be told apart', () => {
    const doc = 'same words here.  same words here.'
    const a = createAnchor(doc, 0, 15)!
    // Context is empty and the old start (9) is exactly 9 away from both copies (0 and 18).
    const r = resolveAnchor(doc, { ...a, prefix: '', suffix: '', start: 9 })
    expect(r.kind).toBe('ambiguous')
    if (r.kind === 'ambiguous') expect(r.candidates).toHaveLength(2)
  })
  it('works for Arabic text and ignores tatweel when reflowed', () => {
    const doc = 'التكرار المتباعد يرتب المراجعات قبل أن تنسى. منحنى النسيان يهبط بسرعة في البداية.'
    const a = anchorOf(doc, 'منحنى النسيان يهبط')
    const edited = 'مقدمة جديدة. ' + doc
    const r = resolveAnchor(edited, a)
    expect(r.kind).toBe('found')
    if (r.kind === 'found') expect(edited.slice(r.start, r.end)).toBe('منحنى النسيان يهبط')
    const stretched = doc.replace('النسيان', 'النســـيان')
    expect(resolveAnchor(stretched, anchorOf(doc, 'النسيان')).kind).toBe('found')
  })
  it('an empty quote is an orphan', () => {
    expect(resolveAnchor(DOC, { version: 1, quote: '', prefix: '', suffix: '', start: 0 })).toEqual(
      {
        kind: 'orphan',
      },
    )
  })
})

describe('performance (STB-007)', () => {
  it('resolves in a large document without stalling', () => {
    const big =
      'lorem ipsum dolor sit amet '.repeat(40_000) + 'the one unique sentence appears here once. '
    const a = anchorOf(big, 'the one unique sentence appears here once')
    const t = Date.now()
    const r = resolveAnchor(big, a)
    expect(r.kind).toBe('found')
    expect(Date.now() - t).toBeLessThan(1500)
  })
  it('gives up on a hopeless fuzzy search quickly', () => {
    const big = 'lorem ipsum dolor sit amet '.repeat(40_000)
    const a = createAnchor(
      'x'.repeat(10) + ' lorem ipsum dolor sit amez and more text here',
      0,
      40,
    )!
    const t = Date.now()
    resolveAnchor(big, a)
    expect(Date.now() - t).toBeLessThan(3000)
  })
})

describe('replaced files and orphans (STB-003, STB-004)', () => {
  it('re-matches anchors, keeps orphans and counts what needs attention', () => {
    const anchors = [
      { id: 1, anchor: anchorOf(DOC, 'Spaced repetition schedules reviews') },
      {
        id: 2,
        anchor: anchorOf(DOC, 'Interleaving mixes topics so that you learn to tell them apart'),
      },
      { id: 3, anchor: anchorOf(DOC, 'The forgetting curve falls fast at first') },
    ]
    const replaced = DOC.replace(/Interleaving[^.]*\./, '') + ' A new chapter.'
    const rep = reanchorAll(replaced, anchors)
    expect(rep.matched.map((m) => m.id).sort()).toEqual([1, 3])
    expect(rep.orphans).toEqual([2])
    expect(rep.summary).toBe('2 of 3 highlights matched, 1 need attention.')
  })
  it('an unchanged document matches everything and needs no attention', () => {
    const rep = reanchorAll(DOC, [{ id: 1, anchor: anchorOf(DOC, 'Retrieval practice') }])
    expect(rep.summary).toBe('1 of 1 highlights matched.')
  })
  it('searches the document to re-attach an orphan, ignoring case and spacing', () => {
    const hits = findTextForReattach(DOC, 'FORGETTING   curve')
    expect(hits).toHaveLength(1)
    expect(DOC.slice(hits[0]!.start, hits[0]!.end).toLowerCase()).toBe('forgetting curve')
    expect(findTextForReattach(DOC, '   ')).toEqual([])
    expect(findTextForReattach(DOC, 'e', 3)).toHaveLength(3)
  })
  it('re-attaches by making a fresh anchor at the chosen range', () => {
    const start = DOC.indexOf('Retrieval')
    const a = reattach(DOC, start, start + 9, 'p2')!
    expect(a.quote).toBe('Retrieval')
    expect(a.hint).toBe('p2')
  })
})
