/** Finding an answer that already exists (LMS-102): one course, no removed items, the preview. */
import { describe, expect, it } from 'vitest'
import {
  INDEX_DELAY_LINE,
  PREVIEW,
  SMALL_COURSE,
  emptyResultAction,
  search,
  showsSearch,
  type SearchAnswer,
  type SearchQuestion,
} from '../src/discussion/search'

const questions: SearchQuestion[] = [
  {
    id: 'q1',
    courseId: 'c1',
    lessonId: 'l1',
    body: 'Why is the past tense used here?',
    anonymous: false,
    authorId: 'u1',
  },
  {
    id: 'q2',
    courseId: 'c1',
    lessonId: 'l2',
    body: 'How do I save a deck?',
    anonymous: true,
    authorId: 'u2',
  },
  {
    id: 'q3',
    courseId: 'c2',
    lessonId: 'l3',
    body: 'Why is the past tense used here?',
    anonymous: false,
    authorId: 'u3',
  },
  {
    id: 'q4',
    courseId: 'c1',
    lessonId: 'l1',
    body: 'Removed past tense question',
    anonymous: false,
    authorId: 'u4',
    removedAt: 5,
  },
]

const answers: SearchAnswer[] = [
  {
    id: 'a1',
    questionId: 'q1',
    body: 'Because the action finished before now. '.repeat(10),
    accepted: true,
  },
  { id: 'a2', questionId: 'q2', body: 'Open the deck and press save.', accepted: false },
]

describe('search', () => {
  it('never returns a question from another course', () => {
    const hits = search({ query: 'past tense', courseId: 'c1', questions, answers })
    expect(hits.map((h) => h.questionId)).toEqual(['q1'])
  })

  it('drops a removed question even when it matches', () => {
    const hits = search({ query: 'removed past tense', courseId: 'c1', questions, answers })
    expect(hits.map((h) => h.questionId)).not.toContain('q4')
  })

  it('shows the accepted answer preview, clipped to two hundred characters', () => {
    const hit = search({ query: 'past tense', courseId: 'c1', questions, answers })[0]!
    expect(hit.acceptedPreview).not.toBeNull()
    expect(hit.acceptedPreview!.length).toBe(PREVIEW)
    expect(hit.lessonId).toBe('l1')
  })

  it('shows an anonymous question as asked by a learner, with no name', () => {
    const hit = search({ query: 'deck', courseId: 'c1', questions, answers })[0]!
    expect(hit.askedBy).toBe('learner')
    expect(hit.acceptedPreview).toBeNull()
  })

  it('ranks a matching question above one that only matches an answer', () => {
    const hits = search({ query: 'past tense save', courseId: 'c1', questions, answers })
    expect(hits[0]!.questionId).toBe('q1')
  })

  it('shows the list instead of a search box in a small course', () => {
    expect(showsSearch(SMALL_COURSE - 1)).toBe(false)
    expect(showsSearch(SMALL_COURSE)).toBe(true)
  })

  it('offers the ask action with the query filled in when nothing matches', () => {
    expect(emptyResultAction('what is a zettel?')).toEqual({
      kind: 'ask',
      body: 'what is a zettel?',
    })
    expect(INDEX_DELAY_LINE.en).toContain('minute')
    expect(INDEX_DELAY_LINE.ar).toContain('دقيقة')
  })
})
