/**
 * Search operator parser (spec 04.02 PGS-041), a superset of QRY-002's filter
 * syntax. The table pins the AST, the QRY-002-compatible ParsedQuery output,
 * and the typed errors with their character ranges.
 *
 * The differential block at the bottom is the guard main asked for: a corpus
 * of QRY-002-shaped queries goes through L6's parser in
 * `src/capture/filter-syntax.ts` and through this parser plus its adapter,
 * and the two ParsedQuery objects must be identical. That file arrives with
 * PR #424; until it is on main the block skips itself and says so. Add to
 * the corpus rather than editing expectations.
 */
import { describe, expect, it } from 'vitest'

import {
  EXTRA_OPERATORS,
  FILTER_KEYS,
  OPERATORS,
  isValidDateExpression,
  parseOperatorQuery,
  tagMatches,
  tagValue,
  toParsedQuery,
  type QueryTerm,
} from '../src/search/query-parser'

const shape = (term: QueryTerm) =>
  term.type === 'operator'
    ? `${term.negated ? '-' : ''}${term.name}:${term.value}`
    : `${term.negated ? '-' : ''}${term.type === 'phrase' ? `"${term.value}"` : term.value}`

const groups = (q: string) => parseOperatorQuery(q).ast.groups.map((g) => g.terms.map(shape))

describe('parseOperatorQuery AST', () => {
  it('parses plain words as one AND group', () => {
    expect(groups('arabic verbs')).toEqual([['arabic', 'verbs']])
  })

  it('splits OR into groups', () => {
    expect(groups('arabic verbs OR deck')).toEqual([['arabic', 'verbs'], ['deck']])
  })

  it('treats only the exact uppercase OR between groups as an operator', () => {
    expect(groups('arabic or deck')).toEqual([['arabic', 'or', 'deck']])
    expect(groups('"OR" deck')).toEqual([['"OR"', 'deck']])
    expect(groups('OR deck')).toEqual([['OR', 'deck']])
    expect(groups('arabic OR')).toEqual([['arabic', 'OR']])
  })

  it('parses every operator name', () => {
    const sample: Record<string, string> = {
      tag: 'bio',
      kind: 'note',
      source: 'obsidian',
      before: '2026-01-01',
      after: '2025-12-01',
      has: 'file',
      path: 'Courses/',
      title: 'exact',
      in: 'comments',
      is: 'unchecked',
      due: '<7d',
      created: '>2026-01-01',
    }
    for (const name of OPERATORS) {
      const parsed = parseOperatorQuery(`${name}:${sample[name]}`)
      expect(parsed.errors, name).toEqual([])
      expect(parsed.ast.groups[0].terms[0], name).toMatchObject({
        type: 'operator',
        name,
        value: sample[name],
      })
    }
  })

  it('keeps quoted phrases literal, including colons and OR', () => {
    expect(groups('"tag:#bio OR x"')).toEqual([['"tag:#bio OR x"']])
  })

  it('reads a quoted operator value', () => {
    expect(groups('tag:"deep work"')).toEqual([['tag:deep work']])
  })

  it('negates a free term and a PGS-041 operator', () => {
    expect(groups('-draft verbs')).toEqual([['-draft', 'verbs']])
    expect(groups('-path:old')).toEqual([['-path:old']])
  })

  it('reports an unbalanced quote with its position', () => {
    const { errors } = parseOperatorQuery('verbs "unfinished')
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatchObject({ code: 'unbalanced-quote', start: 6, end: 17 })
  })

  it('reports an invalid kind value with a range', () => {
    const { errors, parsed } = parseOperatorQuery('kind:cats')
    expect(errors[0]).toMatchObject({ code: 'invalid-operator-value', start: 0, end: 9 })
    // QRY-002 drops an unusable value rather than searching it as text.
    expect(parsed.terms).toEqual([])
    expect(parsed.problems[0]).toMatchObject({ type: 'invalid-value', key: 'kind' })
  })

  it('counts positions in characters for Arabic text', () => {
    const { errors } = parseOperatorQuery('كلمات "غير مغلقة')
    expect(errors[0].code).toBe('unbalanced-quote')
    expect(errors[0].start).toBe(6)
  })

  it('never throws on empty or whitespace input', () => {
    expect(parseOperatorQuery('').ast.groups).toEqual([])
    expect(parseOperatorQuery('   ').ast.groups).toEqual([])
  })

  it('validates relative and comparison date expressions', () => {
    expect(isValidDateExpression('<7d')).toBe(true)
    expect(isValidDateExpression('>=2026-01-01')).toBe(true)
    expect(isValidDateExpression('yesterday')).toBe(false)
    expect(isValidDateExpression('<=0d')).toBe(false)
  })

  it('the extra operators are the PGS-041 set', () => {
    expect(EXTRA_OPERATORS).toEqual(['path', 'title', 'in', 'is', 'due', 'created'])
  })
})

describe('tag operators', () => {
  const tag = (q: string) => parseOperatorQuery(q).ast.groups[0].terms[0]

  it('strips the leading # so tag:#bio and tag:bio agree', () => {
    expect(tagValue(tag('tag:#bio'))).toBe('bio')
    expect(tagValue(tag('tag:bio'))).toBe('bio')
  })

  it('matches the exact tag and its descendants only', () => {
    const term = tag('tag:bio')
    expect(tagMatches(term, 'bio')).toBe(true)
    expect(tagMatches(term, 'bio/cells')).toBe(true)
    expect(tagMatches(term, 'biology')).toBe(false)
  })

  it('plain text #bio is not a tag operator', () => {
    expect(tagValue(tag('#bio'))).toBeNull()
  })
})

/**
 * Differential corpus. Every entry is QRY-002-shaped, so the two parsers must
 * agree exactly. A bare `OR` is the one intentional divergence and is absent
 * by design.
 */
const CORPUS = [
  '',
  '   ',
  'arabic verbs',
  'arabic  verbs\tdeck',
  'tag:biology',
  'tag:bio/cells',
  'tag:"deep work"',
  'tag:#bio',
  'tag:',
  'kind:note',
  'kind:NOTE',
  'kind:cats',
  'source:obsidian',
  'has:file',
  'has:File',
  'has:attachment',
  'before:2026-01-01',
  'before:2026-02-30',
  'before:yesterday',
  'after:٢٠٢٦-٠١-٠١',
  'colour:red',
  'colour:',
  'one two three four five six seven eight',
  '-network spaced repetition',
  '-tag:old',
  '"spaced repetition"',
  '" spaced "',
  '"unfinished phrase',
  'tag:bio kind:note -draft "deep work" verbs',
  'قواعد عربية tag:نحو',
  'a\x00b',
  'verbs- verbs:',
]

const modPath = ['..', 'src', 'capture', 'filter-syntax'].join('/')
let qry002: { parseSearchQuery: (q: string) => unknown } | null = null
try {
  qry002 = (await import(/* @vite-ignore */ modPath)) as {
    parseSearchQuery: (q: string) => unknown
  }
} catch {
  qry002 = null
}

describe('differential: QRY-002 parity', () => {
  it('emits the same ParsedQuery for the whole corpus', (ctx) => {
    if (qry002 === null) {
      // The only legitimate skip: the QRY-002 module itself is not in the tree.
      // It arrives with PR #424; until then this line is the CI log's proof that
      // parity is not being checked, never a quiet pass.
      ctx.skip(
        'SKIPPED: packages/core/src/capture/filter-syntax.ts is absent (arrives with PR #424), so QRY-002 parity is not verified in this run',
      )
      return
    }
    for (const query of CORPUS) {
      const mine = toParsedQuery(parseOperatorQuery(query))
      const theirs = qry002.parseSearchQuery(query)
      expect(mine, `query: ${JSON.stringify(query)}`).toEqual(theirs)
    }
  })
})

describe('FILTER_KEYS', () => {
  it('keeps QRY-002 key order', () => {
    expect(FILTER_KEYS).toEqual(['tag', 'kind', 'source', 'before', 'after', 'has'])
  })
})
