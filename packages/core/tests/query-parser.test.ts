/**
 * Search operator parser (spec 04.02 PGS-041). The table pins the AST for
 * each operator, the literal rules for quotes and negation, and the error
 * codes with their character ranges.
 */
import { describe, expect, it } from 'vitest'

import {
  OPERATORS,
  OPERATOR_VALUES,
  parseSearchQuery,
  tagMatches,
  tagValue,
  type QueryTerm,
} from '../src/search/query-parser'

const shape = (term: QueryTerm) =>
  term.type === 'operator'
    ? `${term.negated ? '-' : ''}${term.name}:${term.value}`
    : `${term.negated ? '-' : ''}${term.type === 'phrase' ? `"${term.value}"` : term.value}`

const groups = (q: string) => parseSearchQuery(q).ast.groups.map((g) => g.terms.map(shape))

describe('parseSearchQuery', () => {
  it('parses plain words as one AND group', () => {
    expect(groups('arabic verbs')).toEqual([['arabic', 'verbs']])
  })

  it('splits OR into groups', () => {
    expect(groups('arabic verbs OR deck')).toEqual([['arabic', 'verbs'], ['deck']])
  })

  it('parses every operator name', () => {
    for (const name of OPERATORS) {
      const value = OPERATOR_VALUES[name]?.[0] ?? 'x'
      const parsed = parseSearchQuery(`${name}:${value}`)
      expect(parsed.errors).toEqual([])
      expect(parsed.ast.groups[0].terms[0]).toMatchObject({ type: 'operator', name, value })
    }
  })

  it('keeps quoted phrases literal, including colons and OR', () => {
    expect(groups('"tag:#bio OR x"')).toEqual([['"tag:#bio OR x"']])
  })

  it('reads a quoted operator value', () => {
    expect(groups('title:"exact phrase"')).toEqual([['title:exact phrase']])
  })

  it('negates only the following term', () => {
    expect(groups('-draft verbs')).toEqual([['-draft', 'verbs']])
    expect(groups('-tag:old')).toEqual([['-tag:old']])
  })

  it('reports an unbalanced quote with its position', () => {
    const { errors } = parseSearchQuery('verbs "unfinished')
    expect(errors).toHaveLength(1)
    expect(errors[0].code).toBe('unbalanced-quote')
    expect(errors[0].start).toBe(6)
    expect(errors[0].end).toBe(17)
  })

  it('reports an unknown operator and keeps the token searchable', () => {
    const parsed = parseSearchQuery('colour:red')
    expect(parsed.errors).toHaveLength(1)
    expect(parsed.errors[0].code).toBe('unknown-operator')
    expect(parsed.errors[0]).toMatchObject({ start: 0, end: 10 })
    expect(shape(parsed.ast.groups[0].terms[0])).toBe('colour:red')
  })

  it('reports an empty operator value', () => {
    const { errors } = parseSearchQuery('tag:')
    expect(errors[0]).toMatchObject({ code: 'empty-operator-value', start: 0, end: 4 })
  })

  it('reports an invalid enum value', () => {
    const { errors } = parseSearchQuery('is:maybe')
    expect(errors[0]).toMatchObject({ code: 'unknown-operator-value' })
  })

  it('counts positions in characters for Arabic text', () => {
    const { errors } = parseSearchQuery('كلمات "غير مغلقة')
    expect(errors[0].code).toBe('unbalanced-quote')
    expect(errors[0].start).toBe(6)
  })

  it('never throws on empty or whitespace input', () => {
    expect(parseSearchQuery('')).toEqual({ ast: { groups: [] }, errors: [] })
    expect(parseSearchQuery('   ')).toEqual({ ast: { groups: [] }, errors: [] })
  })
})

describe('tag operators', () => {
  const tag = (q: string) => parseSearchQuery(q).ast.groups[0].terms[0]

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
