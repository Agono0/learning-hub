import { describe, expect, it } from 'vitest'
import {
  HIDDEN_FIELD_LIMITS,
  HiddenFieldError,
  captureHiddenFields,
  declareHiddenFields,
  splitResponsePayload,
} from '../src/forms/hidden-fields'

describe('declareHiddenFields', () => {
  it('accepts URL-key style names and trims them', () => {
    expect(declareHiddenFields([' source ', 'utm-campaign', 'ref_2'])).toEqual([
      'source',
      'utm-campaign',
      'ref_2',
    ])
  })

  it('refuses more than the stated maximum', () => {
    const names = Array.from({ length: HIDDEN_FIELD_LIMITS.maxDeclared + 1 }, (_, i) => `f${i}`)
    expect(() => declareHiddenFields(names)).toThrow(HiddenFieldError)
    try {
      declareHiddenFields(names)
    } catch (err) {
      expect((err as HiddenFieldError).code).toBe('too_many')
    }
  })

  it.each(['', '1source', 'Source', 'has space', 'a.b', 'x'.repeat(41)])(
    'refuses the invalid name %j',
    (name) => {
      try {
        declareHiddenFields([name])
        expect.unreachable('expected a HiddenFieldError')
      } catch (err) {
        expect(err).toBeInstanceOf(HiddenFieldError)
        expect((err as HiddenFieldError).code).toBe('invalid_name')
      }
    },
  )

  it('refuses a name declared twice, including after trimming', () => {
    try {
      declareHiddenFields(['source', ' source '])
      expect.unreachable('expected a HiddenFieldError')
    } catch (err) {
      expect((err as HiddenFieldError).code).toBe('duplicate_name')
    }
  })

  it('accepts an empty list', () => {
    expect(declareHiddenFields([])).toEqual([])
  })
})

describe('captureHiddenFields', () => {
  const declared = ['source', 'campaign']

  it('stores only declared names and counts everything else as dropped', () => {
    const result = captureHiddenFields(declared, [
      ['source', 'newsletter'],
      ['utm_medium', 'email'],
      ['fbclid', 'abc123'],
      ['campaign', 'autumn'],
    ])
    expect(result.values).toEqual({ source: 'newsletter', campaign: 'autumn' })
    expect(result.dropped).toBe(2)
    expect(result.truncated).toEqual([])
  })

  it('keeps the first value of a repeated declared name and drops the rest', () => {
    const result = captureHiddenFields(declared, [
      ['source', 'first'],
      ['source', 'second'],
    ])
    expect(result.values).toEqual({ source: 'first' })
    expect(result.dropped).toBe(1)
  })

  it('does not let a later repeat replace an empty first value', () => {
    const result = captureHiddenFields(declared, [
      ['source', '   '],
      ['source', 'later'],
    ])
    expect(result.values).toEqual({})
    expect(result.dropped).toBe(1)
  })

  it('skips empty values and removes control characters and outer spaces', () => {
    const result = captureHiddenFields(declared, [
      ['source', '  hello\u0000\u0007world  '],
      ['campaign', ''],
    ])
    expect(result.values).toEqual({ source: 'helloworld' })
  })

  it('cuts a value longer than the cap and reports the name as truncated', () => {
    const long = 'a'.repeat(HIDDEN_FIELD_LIMITS.maxValueChars + 50)
    const result = captureHiddenFields(declared, [['source', long]])
    expect(result.values.source).toHaveLength(HIDDEN_FIELD_LIMITS.maxValueChars)
    expect(result.truncated).toEqual(['source'])
  })

  it('counts the cap in code points, so an emoji is one character', () => {
    const exact = '😀'.repeat(HIDDEN_FIELD_LIMITS.maxValueChars)
    const result = captureHiddenFields(declared, [['source', exact]])
    expect(result.values.source).toBe(exact)
    expect(result.truncated).toEqual([])
  })

  it('accepts a value exactly at the cap without truncating it', () => {
    const exact = 'b'.repeat(HIDDEN_FIELD_LIMITS.maxValueChars)
    const result = captureHiddenFields(declared, [['campaign', exact]])
    expect(result.values.campaign).toBe(exact)
    expect(result.truncated).toEqual([])
  })

  it('reads from URLSearchParams', () => {
    const params = new URLSearchParams('?source=ads&gclid=xyz&campaign=spring')
    const result = captureHiddenFields(declared, params)
    expect(result.values).toEqual({ source: 'ads', campaign: 'spring' })
    expect(result.dropped).toBe(1)
  })
})

describe('splitResponsePayload', () => {
  it('keeps captured values out of the answers', () => {
    const answers = { name: 'Dana', email: 'dana@example.com' }
    const capture = captureHiddenFields(['source'], [['source', 'newsletter']])
    const payload = splitResponsePayload(answers, capture)
    expect(payload.hidden).toEqual({ source: 'newsletter' })
    expect(payload.answers).toEqual(answers)
    expect(Object.keys(payload.answers)).not.toContain('source')
  })

  it('does not change the answers object it was given', () => {
    const answers = { name: 'Dana' }
    const capture = captureHiddenFields(['source'], [['source', 'x']])
    splitResponsePayload(answers, capture)
    expect(answers).toEqual({ name: 'Dana' })
  })

  it('gives an empty hidden section when nothing was declared or captured', () => {
    const capture = captureHiddenFields([], [['source', 'x']])
    const payload = splitResponsePayload({ name: 'Dana' }, capture)
    expect(payload).toEqual({ answers: { name: 'Dana' }, hidden: {} })
  })
})
