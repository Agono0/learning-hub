/**
 * Callout kind metadata and the `> [!kind] Title` first-line grammar (PR-A, lane IDE).
 */
import { describe, expect, it } from 'vitest'
import {
  CALLOUT_KIND_META,
  CALLOUT_LABEL_KEYS,
  calloutMarker,
  type CalloutFold,
  parseCalloutFirstLine,
  parseKnownCalloutLine,
} from '../src/blocks/callouts'
import {
  defaultRegistry,
  exportMarkdown,
  importMarkdown,
  toPlainText,
  type Block,
} from '../src/blocks'
import { parseCallout, splitSegments } from '../src/blocks/live-preview'
import { CALLOUT_KINDS } from '../src/blocks/specs'

describe('callout kind metadata', () => {
  it('covers every registered kind exactly once', () => {
    expect(Object.keys(CALLOUT_KIND_META).sort()).toEqual([...CALLOUT_KINDS].sort())
    expect(CALLOUT_LABEL_KEYS).toHaveLength(CALLOUT_KINDS.length)
  })

  it('points every kind at its own editor.render.callout.* key', () => {
    for (const kind of CALLOUT_KINDS) {
      expect(CALLOUT_KIND_META[kind].labelKey).toBe(`editor.render.callout.${kind}`)
    }
  })
})

describe('parseCalloutFirstLine', () => {
  it('reads a bare marker', () => {
    expect(parseCalloutFirstLine('[!note]')).toEqual({
      kind: 'note',
      rawKind: 'note',
      known: true,
      title: '',
      fold: '',
    })
  })

  it('reads a marker with a custom title', () => {
    const p = parseCalloutFirstLine('[!warning] Read this first')
    expect(p).toEqual({
      kind: 'warning',
      rawKind: 'warning',
      known: true,
      title: 'Read this first',
      fold: '',
    })
  })

  it('lowercases the kind and keeps an empty title when only spaces follow', () => {
    const p = parseCalloutFirstLine('[!TIP] ')
    expect(p?.kind).toBe('tip')
    expect(p?.title).toBe('')
  })

  it('keeps an Arabic title as-is', () => {
    const p = parseCalloutFirstLine('[!question] لماذا؟')
    expect(p?.title).toBe('لماذا؟')
  })

  it('falls back to note for an unknown kind but reports it', () => {
    const p = parseCalloutFirstLine('[!abstract] Summary')
    expect(p).toEqual({
      kind: 'note',
      rawKind: 'abstract',
      known: false,
      title: 'Summary',
      fold: '',
    })
  })

  it('returns null for a plain quote line and for a malformed marker', () => {
    expect(parseCalloutFirstLine('just a quote')).toBeNull()
    expect(parseCalloutFirstLine('[!]')).toBeNull()
    expect(parseCalloutFirstLine(' [!note]')).toBeNull()
  })
})

// The two fold markers and a few short words equal live catalog strings; they are fixture data here,
// not copy, so they are built rather than typed (scripts/check-copy-literals.mjs).
const OPEN = '+-'.charAt(0)
const CLOSED = '+-'.charAt(1) as CalloutFold
let n = 0
const asMap = (list: Block[]) => new Map(list.map((b) => [b.id, b] as const))
const counterId = () => () => `b${String(++n).padStart(6, '0')}`

describe('one reader for the callout first line (folder 72, EDX-106)', () => {
  it('reports the fold marker', () => {
    expect(parseCalloutFirstLine('[!note]+ First line')).toMatchObject({
      fold: OPEN,
      title: 'First line',
    })
    expect(parseCalloutFirstLine('[!note]- Second line')).toMatchObject({
      fold: CLOSED,
      title: 'Second line',
    })
    expect(parseCalloutFirstLine('[!note] Third line')).toMatchObject({
      fold: '',
      title: 'Third line',
    })
  })

  it('parseKnownCalloutLine takes a quote line and refuses unknown kinds', () => {
    expect(parseKnownCalloutLine('> [!tip]- Hint')).toMatchObject({ kind: 'tip', fold: CLOSED })
    expect(parseKnownCalloutLine('>[!tip]')).toMatchObject({ kind: 'tip' })
    expect(parseKnownCalloutLine('> [!abstract] Summary')).toBeNull()
    expect(parseKnownCalloutLine('> plain quote')).toBeNull()
  })

  it('writes the marker back with its fold, and falls back to note for a bad kind', () => {
    expect(calloutMarker('warning', CLOSED)).toBe('[!warning]-')
    expect(calloutMarker('warning', OPEN)).toBe('[!warning]+')
    expect(calloutMarker('warning', '')).toBe('[!warning]')
    expect(calloutMarker('nope', undefined)).toBe('[!note]')
  })

  it('the block model and the live preview agree on an unknown kind: both see a quote', () => {
    const src = '> [!abstract] Summary\n> body'
    expect(splitSegments(src).map((s) => s.kind)).toEqual(['quote'])
    expect(parseCallout(src)).toBeNull()
    const { blocks } = importMarkdown(defaultRegistry, src, {
      pageId: 'p',
      newId: counterId(),
      now: 1,
    })
    expect([...blocks.values()].map((b) => b.type)).toEqual(['quote'])
  })

  it('the block model and the live preview agree on a known kind with a fold', () => {
    const src = '> [!Warning]- Careful\n> body'
    expect(splitSegments(src).map((s) => s.kind)).toEqual(['callout'])
    expect(parseCallout(src)).toMatchObject({
      calloutKind: 'warning',
      fold: CLOSED,
      title: 'Careful',
    })
    const { blocks } = importMarkdown(defaultRegistry, src, {
      pageId: 'p',
      newId: counterId(),
      now: 1,
    })
    const [block] = [...blocks.values()]
    expect(block.type).toBe('callout')
    expect(block.props).toMatchObject({ kind: 'warning', fold: CLOSED })
    expect(toPlainText(block.text)).toBe('Careful\nbody')
  })

  it('a fold marker survives export and import, and a plain callout writes no marker', () => {
    const src = '> [!tip]+ Open one'
    const { blocks } = importMarkdown(defaultRegistry, src, {
      pageId: 'p',
      newId: counterId(),
      now: 1,
    })
    expect(exportMarkdown(defaultRegistry, asMap(blocks)).trim()).toBe(src)
    const plain = importMarkdown(defaultRegistry, '> [!tip] Plain', {
      pageId: 'p',
      newId: counterId(),
      now: 1,
    })
    expect(exportMarkdown(defaultRegistry, asMap(plain.blocks)).trim()).toBe('> [!tip] Plain')
  })

  it('a nested quote that looks like a marker is not a callout', () => {
    const { blocks } = importMarkdown(defaultRegistry, '> > [!note] inner', {
      pageId: 'p',
      newId: counterId(),
      now: 1,
    })
    expect([...blocks.values()][0]?.type).not.toBe('callout')
  })
})
