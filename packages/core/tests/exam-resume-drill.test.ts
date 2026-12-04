import { describe, expect, it } from 'vitest'
import {
  mergeResumeDrafts,
  parseResumeDraft,
  pickWeakestSection,
  resumeDraftKey,
  type DraftAnswer,
} from '../src/exam-profiles'

const a = (
  cardId: number,
  value: DraftAnswer['value'],
  savedAtMs: number,
  changes?: number,
): DraftAnswer => ({
  cardId,
  value,
  savedAtMs,
  ...(changes === undefined ? {} : { changes }),
})

describe('mergeResumeDrafts', () => {
  it('keeps an answer only one side has, and counts the local-only ones as recovered', () => {
    const r = mergeResumeDrafts([a(1, 'x', 10)], [a(2, 'y', 20)])
    expect(r.answers.map((x) => x.cardId)).toEqual([1, 2])
    expect(r.recoveredFromLocal).toBe(1)
    expect(r.conflicts).toEqual([])
  })
  it('two drafts that differ: more edits wins, then later save, then the server', () => {
    const more = mergeResumeDrafts([a(1, 'old', 100, 1)], [a(1, 'new', 50, 3)])
    expect(more.answers[0]!.value).toBe('new')
    expect(more.conflicts[0]).toMatchObject({ cardId: 1, kept: 'local' })
    const later = mergeResumeDrafts([a(1, 'old', 100, 2)], [a(1, 'new', 200, 2)])
    expect(later.answers[0]!.value).toBe('new')
    const tie = mergeResumeDrafts([a(1, 'srv', 100, 2)], [a(1, 'loc', 100, 2)])
    expect(tie.answers[0]!.value).toBe('srv')
    expect(tie.conflicts[0]!.kept).toBe('server')
  })
  it('the same value on both sides is not a conflict', () => {
    const r = mergeResumeDrafts([a(1, 'same', 1)], [a(1, 'same', 2)])
    expect(r.conflicts).toEqual([])
    expect(r.answers).toHaveLength(1)
  })
})

describe('parseResumeDraft', () => {
  it('reads a stored draft and treats damage as no draft', () => {
    expect(parseResumeDraft(JSON.stringify([a(1, 'x', 5, 2)]))).toEqual([a(1, 'x', 5, 2)])
    expect(parseResumeDraft('{not json')).toEqual([])
    expect(parseResumeDraft(JSON.stringify([{ cardId: 'x' }, a(2, null, 3)]))).toEqual([
      a(2, null, 3),
    ])
    expect(parseResumeDraft(null)).toEqual([])
    expect(resumeDraftKey(7)).not.toBe(resumeDraftKey(8))
  })
})

describe('pickWeakestSection', () => {
  it('lowest latest fraction among sections with questions; ties go to the first', () => {
    expect(
      pickWeakestSection([
        { id: 'a', latest: 0.6, questions: 5 },
        { id: 'b', latest: 0.3, questions: 5 },
        { id: 'c', latest: 0.3, questions: 5 },
      ]),
    ).toBe('b')
  })
  it('skips empty and unscored sections, and returns null when none is left', () => {
    expect(
      pickWeakestSection([
        { id: 'a', latest: 0, questions: 0 },
        { id: 'b', latest: null, questions: 4 },
      ]),
    ).toBeNull()
    expect(pickWeakestSection([])).toBeNull()
  })
})
