import { describe, expect, it } from 'vitest'
import {
  SUGGESTION_GROUP_PAUSE_MS,
  acceptSuggestion,
  applySuggestionText,
  decideAll,
  extendSuggestion,
  isStale,
  markStale,
  newSuggestion,
  rebaseSuggestion,
  rejectSuggestion,
  renderSegments,
  resolveMode,
  shouldExtendGroup,
  type Suggestion,
} from '../src/comments/suggestions'

function suggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    id: 's1',
    pageId: 'p1',
    blockId: 'b1',
    kind: 'insert',
    payload: { startOffset: 1, endOffset: 1, text: 'XY' },
    createdBy: 'u1',
    createdAt: 100,
    updatedAt: 100,
    state: 'open',
    decidedBy: null,
    decidedAt: null,
    baseRevision: 1,
    ...overrides,
  }
}

describe('mode', () => {
  it('forces suggestion mode for a person without edit rights', () => {
    expect(resolveMode({ requested: 'edit', capabilities: ['content.comment'] })).toBe('suggest')
    expect(resolveMode({ requested: 'edit', capabilities: ['content.edit'] })).toBe('edit')
    expect(resolveMode({ requested: 'suggest', capabilities: ['content.edit'] })).toBe('suggest')
  })
})

describe('change groups', () => {
  it('extends a group up to a 3 second pause and closes it after', () => {
    expect(
      shouldExtendGroup({ lastEditAt: 0, nowMs: SUGGESTION_GROUP_PAUSE_MS, caretMoved: false }),
    ).toBe(true)
    expect(
      shouldExtendGroup({ lastEditAt: 0, nowMs: SUGGESTION_GROUP_PAUSE_MS + 1, caretMoved: false }),
    ).toBe(false)
  })

  it('closes a group on a caret move', () => {
    expect(shouldExtendGroup({ lastEditAt: 0, nowMs: 10, caretMoved: true })).toBe(false)
  })

  it('appends typed text to the same insert', () => {
    const first = newSuggestion({
      id: 's1',
      pageId: 'p1',
      blockId: 'b1',
      kind: 'insert',
      payload: { startOffset: 1, endOffset: 1, text: 'X' },
      authorId: 'u1',
      at: 100,
      baseRevision: 1,
    })
    const second = extendSuggestion(first, { at: 2, text: 'Y', nowMs: 500 })
    expect(second.payload.text).toBe('XY')
    expect(second.updatedAt).toBe(500)
  })

  it('inserts typed text in the middle of the group', () => {
    const extended = extendSuggestion(suggestion(), { at: 2, text: 'Z', nowMs: 200 })
    expect(extended.payload.text).toBe('XZY')
  })

  it('grows a delete group with each further deleted character', () => {
    const del = suggestion({
      kind: 'delete',
      payload: { startOffset: 1, endOffset: 3, text: 'bc' },
    })
    const extended = extendSuggestion(del, { at: 3, text: 'd', nowMs: 300 })
    expect(extended.payload.endOffset).toBe(4)
  })
})

describe('applying a suggestion', () => {
  it('inserts text at its offset', () => {
    expect(applySuggestionText('ab', suggestion())).toBe('aXYb')
  })

  it('removes a deleted range', () => {
    const del = suggestion({
      kind: 'delete',
      payload: { startOffset: 1, endOffset: 3, text: 'bc' },
    })
    expect(applySuggestionText('abcd', del)).toBe('ad')
  })

  it('counts Arabic letters as single code points', () => {
    const del = suggestion({
      kind: 'delete',
      payload: { startOffset: 0, endOffset: 2, text: 'مق' },
    })
    expect(applySuggestionText('مقدمة', del)).toBe('دمة')
  })
})

describe('accept and reject', () => {
  const base = {
    blockText: 'ab',
    at: 500,
    pageOwnerId: 'owner',
    allowOwnerSelfAccept: false,
  }

  it('accepts another person suggestion, applying it and recording the decision', () => {
    const result = acceptSuggestion({ ...base, suggestion: suggestion(), actorId: 'u2' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.blockText).toBe('aXYb')
    expect(result.suggestion.state).toBe('accepted')
    expect(result.suggestion.decidedBy).toBe('u2')
    expect(result.suggestion.decidedAt).toBe(500)
  })

  it('refuses to accept your own suggestion', () => {
    expect(acceptSuggestion({ ...base, suggestion: suggestion(), actorId: 'u1' })).toEqual({
      ok: false,
      key: 'suggestions.self-accept',
    })
  })

  it('lets the page owner accept their own when the page allows it', () => {
    const result = acceptSuggestion({
      ...base,
      suggestion: suggestion({ createdBy: 'owner' }),
      actorId: 'owner',
      allowOwnerSelfAccept: true,
    })
    expect(result.ok).toBe(true)
  })

  it('refuses a stale suggestion until it is rebased', () => {
    expect(
      acceptSuggestion({ ...base, suggestion: markStale(suggestion()), actorId: 'u2' }),
    ).toEqual({ ok: false, key: 'suggestions.stale' })
  })

  it('refuses a suggestion that was already decided', () => {
    const decided = suggestion({ state: 'rejected', decidedBy: 'u2', decidedAt: 400 })
    expect(acceptSuggestion({ ...base, suggestion: decided, actorId: 'u2' })).toEqual({
      ok: false,
      key: 'suggestions.decided',
    })
  })

  it('rejects without changing the text', () => {
    const result = rejectSuggestion({ ...base, suggestion: suggestion(), actorId: 'u2' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.suggestion.state).toBe('rejected')
    expect(applySuggestionText('ab', suggestion())).toBe('aXYb')
  })
})

describe('stale and rebase', () => {
  it('goes stale when a later accepted change touched the same text', () => {
    const mine = suggestion({ id: 's1', payload: { startOffset: 1, endOffset: 3, text: 'XY' } })
    const later = suggestion({
      id: 's2',
      kind: 'delete',
      payload: { startOffset: 2, endOffset: 4, text: 'bc' },
      state: 'accepted',
      decidedAt: 200,
      updatedAt: 150,
    })
    expect(isStale(mine, [later])).toBe(true)
  })

  it('stays fresh when the later change is elsewhere, another block, or earlier', () => {
    const mine = suggestion()
    const elsewhere = suggestion({
      id: 's2',
      kind: 'delete',
      payload: { startOffset: 8, endOffset: 9, text: 'z' },
      state: 'accepted',
      decidedAt: 200,
    })
    const otherBlock = suggestion({
      ...elsewhere,
      id: 's3',
      blockId: 'b2',
    })
    const earlier = suggestion({ ...elsewhere, id: 's4', decidedAt: 50 })
    expect(isStale(mine, [elsewhere])).toBe(false)
    expect(isStale(mine, [otherBlock])).toBe(false)
    expect(isStale(mine, [earlier])).toBe(false)
  })

  it('rebases a stale suggestion back into review', () => {
    const stale = markStale(suggestion())
    const rebased = rebaseSuggestion(stale, 3)
    expect(rebased.state).toBe('open')
    expect(rebased.payload.startOffset).toBe(4)
    expect(rebased.payload.endOffset).toBe(4)
    expect(rebased.baseRevision).toBe(2)
  })
})

describe('accept all and reject all', () => {
  const suggestions = [
    suggestion({ id: 's1', createdBy: 'u1' }),
    suggestion({ id: 's2', createdBy: 'u2' }),
  ]
  const base = {
    suggestions,
    ids: ['s1', 's2'],
    action: 'accept' as const,
    actorId: 'u2',
    at: 900,
    pageOwnerId: 'owner',
    allowOwnerSelfAccept: false,
  }

  it('asks for confirmation with the count first', () => {
    expect(decideAll({ ...base, confirmed: false })).toEqual({
      needsConfirm: true,
      count: 2,
      ids: ['s1', 's2'],
    })
  })

  it('decides after confirmation and refuses the own suggestion', () => {
    const result = decideAll({ ...base, confirmed: true })
    if (!('decided' in result)) throw new Error('expected decisions')
    expect(result.decided.map((s) => s.id)).toEqual(['s1'])
    expect(result.refused).toEqual(['s2'])
  })
})

describe('marks on screen', () => {
  it('shows an insert as its own underlined segment with the author', () => {
    const segments = renderSegments('ab', [suggestion()], 'editor')
    expect(segments).toEqual([
      { text: 'a', mark: 'none', suggestionId: null, authorId: null, stale: false },
      { text: 'XY', mark: 'insert', suggestionId: 's1', authorId: 'u1', stale: false },
      { text: 'b', mark: 'none', suggestionId: null, authorId: null, stale: false },
    ])
  })

  it('shows a delete as struck text', () => {
    const del = suggestion({
      kind: 'delete',
      payload: { startOffset: 1, endOffset: 3, text: 'bc' },
    })
    const segments = renderSegments('abcd', [del], 'editor')
    expect(segments).toEqual([
      { text: 'a', mark: 'none', suggestionId: null, authorId: null, stale: false },
      { text: 'bc', mark: 'delete', suggestionId: 's1', authorId: 'u1', stale: false },
      { text: 'd', mark: 'none', suggestionId: null, authorId: null, stale: false },
    ])
  })

  it('marks a stale suggestion', () => {
    const segments = renderSegments('ab', [markStale(suggestion())], 'editor')
    expect(segments[1]?.stale).toBe(true)
  })

  it('never shows a mark to a public reader', () => {
    expect(renderSegments('ab', [suggestion()], 'public')).toEqual([
      { text: 'ab', mark: 'none', suggestionId: null, authorId: null, stale: false },
    ])
  })
})
