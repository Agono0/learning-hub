import { describe, expect, it } from 'vitest'
import {
  LINK_DEFAULT,
  changesToText,
  closePane,
  copyQuote,
  diffChanges,
  diffWords,
  emptySplit,
  focusPane,
  followerTarget,
  navigateChange,
  openPane,
  quoteCitation,
  rememberPair,
  scrollPane,
  swapPanes,
  toggleLink,
  undoCopy,
} from '../src/multidoc'

describe('WDW-001 side by side documents', () => {
  it('opens two documents, one on each side', () => {
    let state = emptySplit()
    state = openPane(state, 'doc-a')
    state = openPane(state, 'doc-b')
    expect(state.left!.documentId).toBe('doc-a')
    expect(state.right!.documentId).toBe('doc-b')
    expect(state.focused).toBe('right')
  })

  it('scrolls each pane independently', () => {
    let state = openPane(openPane(emptySplit(), 'a'), 'b')
    state = scrollPane(state, 'left', 0.4)
    expect(state.left!.scroll).toBeCloseTo(0.4, 10)
    expect(state.right!.scroll).toBe(0)
  })

  it('clamps a scroll past the end', () => {
    let state = openPane(emptySplit(), 'a')
    state = scrollPane(state, 'left', 1.7)
    expect(state.left!.scroll).toBe(1)
  })

  it('swaps the panes and keeps each document with its own scroll', () => {
    let state = openPane(openPane(emptySplit(), 'a'), 'b')
    state = scrollPane(state, 'left', 0.25)
    const swapped = swapPanes(state)
    expect(swapped.left!.documentId).toBe('b')
    expect(swapped.right!.documentId).toBe('a')
    expect(swapped.right!.scroll).toBeCloseTo(0.25, 10)
    expect(swapped.focused).toBe('left')
  })

  it('closing one pane leaves focus on the other', () => {
    let state = openPane(openPane(emptySplit(), 'a'), 'b')
    state = closePane(state, 'right')
    expect(state.right).toBeNull()
    expect(state.focused).toBe('left')
  })

  it('remembers the pair without duplicating it, most recent first', () => {
    let pairs = rememberPair([], { left: 'a', right: 'b' })
    pairs = rememberPair(pairs, { left: 'c', right: 'd' })
    pairs = rememberPair(pairs, { left: 'b', right: 'a' })
    expect(pairs).toHaveLength(2)
    expect(pairs[0]).toEqual({ left: 'b', right: 'a' })
  })

  it('keeps the pair memory bounded', () => {
    let pairs: { left: string; right: string }[] = []
    for (let i = 0; i < 15; i += 1)
      pairs = rememberPair(pairs, { left: `a${i}`, right: `b${i}` }, 5)
    expect(pairs).toHaveLength(5)
  })

  it('focus is explicit', () => {
    expect(focusPane(openPane(openPane(emptySplit(), 'a'), 'b'), 'left').focused).toBe('left')
  })
})

describe('WDW-002 linked scrolling', () => {
  it('is off by default and follows nothing', () => {
    expect(LINK_DEFAULT.mode).toBe('off')
    expect(followerTarget('off', 0.5, LINK_DEFAULT)).toBeNull()
  })

  it('cycles off, page, heading, off from one key', () => {
    let state = LINK_DEFAULT
    state = toggleLink(state)
    expect(state.mode).toBe('page')
    state = toggleLink(state)
    expect(state.mode).toBe('heading')
    state = toggleLink(state)
    expect(state.mode).toBe('off')
  })

  it('copies the fraction in page mode and applies the offset', () => {
    expect(followerTarget('page', 0.4, { mode: 'page', offset: 0 })!.position).toBeCloseTo(0.4, 10)
    expect(followerTarget('page', 0.4, { mode: 'page', offset: 0.1 })!.position).toBeCloseTo(
      0.5,
      10,
    )
  })

  it('says when the follower ran out of document', () => {
    const target = followerTarget('page', 0.95, { mode: 'page', offset: 0.2 })!
    expect(target.position).toBe(1)
    expect(target.clamped).toBe(true)
  })

  it('follows the heading index in heading mode', () => {
    const target = followerTarget(
      'heading',
      0.45,
      { mode: 'heading', offset: 0 },
      {
        leader: [0, 0.4, 0.8],
        follower: [0, 0.2, 0.9],
      },
    )!
    expect(target.position).toBeCloseTo(0.2, 10)
  })
})

describe('WDW-003 compare two versions', () => {
  it('marks a changed word as a removal and an addition', () => {
    const segments = diffWords('the cat sat', 'the dog sat')
    expect(
      segments
        .filter((s) => s.op === 'same')
        .map((s) => s.text)
        .join(''),
    ).toBe('the  sat')
    const changes = diffChanges(segments)
    expect(changes).toEqual([{ index: 0, removed: 'cat', added: 'dog' }])
  })

  it('reports an addition with nothing removed', () => {
    const changes = diffChanges(diffWords('one two', 'one two three'))
    expect(changes).toEqual([{ index: 0, removed: '', added: 'three' }])
  })

  it('reports a removal with nothing added', () => {
    const changes = diffChanges(diffWords('one two three', 'one two'))
    expect(changes).toEqual([{ index: 0, removed: 'three', added: '' }])
  })

  it('finds no changes in identical text', () => {
    expect(diffChanges(diffWords('same text', 'same text'))).toEqual([])
  })

  it('walks the changes and wraps at both ends', () => {
    expect(navigateChange(3, 0, 1)).toBe(1)
    expect(navigateChange(3, 2, 1)).toBe(0)
    expect(navigateChange(3, 0, -1)).toBe(2)
    expect(navigateChange(0, -1, 1)).toBe(-1)
  })

  it('exports the changes as lines', () => {
    const changes = diffChanges(diffWords('the cat sat', 'the dog sat'))
    expect(changesToText(changes)).toBe('1. "cat" became "dog"')
  })

  it('does not claim a word diff it did not do on a document too large for the table', () => {
    const big = Array.from({ length: 1300 }, (_, i) => `w${i}`).join(' ')
    const segments = diffWords(big, `${big} extra`)
    expect(segments.map((s) => s.op)).toEqual(['removed', 'added'])
  })
})

describe('WDW-004 copy between documents', () => {
  const source = { documentId: 'doc-a', page: 4, anchorStart: 10, anchorEnd: 20 }

  it('keeps the source with the quote', () => {
    const target = copyQuote({ text: 'notes: ', quotes: [] }, 'a quoted line', source)
    expect(target.text).toBe('notes: a quoted line')
    expect(target.quotes[0]!.source.documentId).toBe('doc-a')
    expect(quoteCitation(target.quotes[0]!)).toBe('"a quoted line" (doc-a, page 4)')
  })

  it('undoes the last copy without touching the rest of the text', () => {
    let target = copyQuote({ text: 'head tail', quotes: [] }, 'MIDDLE', source, 5)
    expect(target.text).toBe('head MIDDLEtail')
    target = undoCopy(target)
    expect(target.text).toBe('head tail')
    expect(target.quotes).toHaveLength(0)
  })

  it('does nothing when there is nothing to undo', () => {
    const target = { text: 'unchanged', quotes: [] }
    expect(undoCopy(target)).toEqual(target)
  })
})
