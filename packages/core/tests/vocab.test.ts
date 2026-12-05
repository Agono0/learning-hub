import { describe, expect, it } from 'vitest'
import {
  addVocab,
  clearVocab,
  exportVocabCsv,
  foldWord,
  vocabForReview,
} from '../src/reading/vocab'

const entry = (id: string, word: string, context: string, addedAt: number) => ({
  id,
  word,
  language: 'ar',
  context,
  docId: 'd1',
  addedAt,
})

describe('vocabulary list (LKP-004)', () => {
  it('stores the sentence the reader met the word in', () => {
    const { list } = addVocab([], entry('1', 'كتاب', 'هذا كتاب جيد', 10))
    expect(list[0]!.context).toBe('هذا كتاب جيد')
  })

  it('dedupes by the folded word and keeps the first context', () => {
    const first = addVocab([], entry('1', 'كتاب', 'first sentence', 10))
    const second = addVocab(first.list, entry('2', 'كِتَاب', 'second sentence', 20))
    expect(second.added).toBe(false)
    expect(second.existingId).toBe('1')
    expect(second.list).toHaveLength(1)
    expect(second.list[0]!.context).toBe('first sentence')
  })

  it('folds case as well as Arabic marks', () => {
    expect(foldWord(' Reading ')).toBe('reading')
    expect(foldWord('كِتَاب')).toBe(foldWord('كتاب'))
  })

  it('exports CSV with the context escaped', () => {
    const { list } = addVocab([], entry('1', 'book', 'he said "read, then rest"', 10))
    const csv = exportVocabCsv(list)
    expect(csv.split('\n')[0]).toBe('word,language,context,doc_id,added_at')
    expect(csv).toContain('"he said ""read, then rest"""')
  })

  it('clears everything and hands review the newest words', () => {
    const one = addVocab([], entry('1', 'a', 'x', 10)).list
    const two = addVocab(one, entry('2', 'b', 'y', 20)).list
    expect(vocabForReview(two).map((e) => e.id)).toEqual(['2', '1'])
    expect(clearVocab()).toEqual([])
  })
})
