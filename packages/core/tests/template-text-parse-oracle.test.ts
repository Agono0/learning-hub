import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { TEXT_LIMITS, parseTextRuns, validateTextRuns } from '../src/template-doc/text'

// Oracles: the zod definitions this change removed, copied verbatim.
const markSchemaOracle = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }).strict(),
  z.object({ type: z.literal('italic') }).strict(),
  z.object({ type: z.literal('code') }).strict(),
  z.object({ type: z.literal('highlight') }).strict(),
  z.object({ type: z.literal('link'), href: z.string().min(1).max(2000) }).strict(),
])
const textRunSchemaOracle = z
  .object({
    text: z.string().max(TEXT_LIMITS.maxRunChars),
    lang: z
      .string()
      .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/)
      .optional(),
    marks: z.array(markSchemaOracle).max(8).default([]),
  })
  .strict()
const textRunsSchemaOracle = z.array(textRunSchemaOracle).max(TEXT_LIMITS.maxRunsPerNode)

const manyRuns = (n: number): unknown[] => Array.from({ length: n }, () => ({ text: 'a' }))
const marks = (...list: unknown[]): unknown => list

const CASES: unknown[] = [
  undefined,
  null,
  true,
  'x',
  42,
  NaN,
  () => 1,
  [],
  {},
  [[{ text: 'a' }]],
  [undefined],
  ['x'],
  [{}],
  [{ text: 'hi' }],
  [{ text: 'hi', marks: undefined }],
  [{ text: undefined }],
  [{ text: 1 }],
  [{ text: NaN }],
  [{ text: 'x'.repeat(TEXT_LIMITS.maxRunChars) }],
  [{ text: 'x'.repeat(TEXT_LIMITS.maxRunChars + 1) }],
  [{ text: 'a', lang: 'ar' }],
  [{ text: 'a', lang: 'ar-EG' }],
  [{ text: 'a', lang: 'ar_EG' }],
  [{ text: 'a', lang: 'a' }],
  [{ text: 'a', lang: 3 }],
  [{ text: 'a', lang: null }],
  [{ text: 'a', marks: [] }],
  [{ text: 'a', marks: null }],
  [{ text: 'a', marks: {} }],
  [{ text: 'a', marks: 'bold' }],
  [{ text: 'a', marks: marks({ type: 'bold' }) }],
  [{ text: 'a', marks: marks({ type: 'bold', x: 1 }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 'https://x' }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 'page:abc' }) }],
  [{ text: 'a', marks: marks({ type: 'link' }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: '' }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 5 }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 'h'.repeat(2000) }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 'h'.repeat(2001) }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: '', x: 1 }) }],
  [{ text: 'a', marks: marks({ type: 'link', href: 'https://x', x: 1, y: 2 }) }],
  [{ text: 'a', marks: marks({ type: 'nope' }) }],
  [{ text: 'a', marks: marks({}) }],
  [{ text: 'a', marks: marks({ type: 5 }) }],
  [{ text: 'a', marks: marks({ href: 'https://x' }) }],
  [{ text: 'a', marks: marks(null) }],
  [{ text: 'a', marks: marks([]) }],
  [{ text: 'a', marks: marks('bold') }],
  [{ text: 'a', marks: manyRuns(8).map(() => ({ type: 'bold' })) }],
  [{ text: 'a', marks: manyRuns(9).map(() => ({ type: 'bold' })) }],
  [{ text: 'a', marks: marks({ type: 'bold' }, { type: 'link', href: 'page:x' }) }],
  [{ text: 'a', extra: 1 }],
  [{ text: 'a', b: 1, c: 2 }],
  [{ text: 'a', extra: 1, marks: marks({ type: 'bold', z: 2 }) }],
  [{ text: 1, lang: 2, marks: 'no', extra: 1 }],
  [
    { text: 'a', extra: 1, lang: 'zz_' },
    { text: 'b', marks: marks({ type: 'nope' }) },
  ],
  manyRuns(TEXT_LIMITS.maxRunsPerNode),
  manyRuns(TEXT_LIMITS.maxRunsPerNode + 1),
  [...manyRuns(TEXT_LIMITS.maxRunsPerNode), { text: 1 }],
]

describe('textRunsSchema conversion', () => {
  it.each(CASES.map((c, i) => [`case ${i}: ${JSON.stringify(c) ?? String(c)}`, c] as const))(
    'agrees with the zod oracle on %s',
    (_label, input) => {
      const oracle = textRunsSchemaOracle.safeParse(input)
      const ours = validateTextRuns(input)
      expect('issues' in ours).toBe(!oracle.success)
      if (oracle.success) {
        expect(ours).toEqual({ data: oracle.data })
      } else {
        const issues = (ours as { issues: { path: (string | number)[]; message: string }[] }).issues
        expect(issues.map((i) => ({ path: i.path, message: i.message }))).toEqual(
          oracle.error.issues.map((i) => ({ path: i.path, message: i.message })),
        )
      }
    },
  )

  it('defaults marks to an empty list, as .default([]) did', () => {
    expect(validateTextRuns([{ text: 'hi' }])).toEqual({
      data: [{ text: 'hi', marks: [] }],
    })
    expect(validateTextRuns([{ text: 'hi', marks: undefined }])).toEqual({
      data: [{ text: 'hi', marks: [] }],
    })
  })

  it('rejects unknown keys, because both objects were .strict()', () => {
    expect(validateTextRuns([{ text: 'a', extra: 1 }])).toEqual({
      issues: [{ path: [0], message: 'Unrecognized key: "extra"' }],
    })
    expect(validateTextRuns([{ text: 'a', marks: [{ type: 'bold', x: 1 }] }])).toEqual({
      issues: [{ path: [0, 'marks', 0], message: 'Unrecognized key: "x"' }],
    })
  })

  it('throws from parseTextRuns with the failing paths', () => {
    expect(parseTextRuns([{ text: 'a', lang: 'ar-EG' }])).toEqual([
      { text: 'a', lang: 'ar-EG', marks: [] },
    ])
    expect(() => parseTextRuns([{ text: 'x'.repeat(TEXT_LIMITS.maxRunChars + 1) }])).toThrow(
      /Too big: expected string to have <=20000 characters/,
    )
    expect(() => parseTextRuns(manyRuns(TEXT_LIMITS.maxRunsPerNode + 1))).toThrow(
      /Too big: expected array to have <=100 items/,
    )
  })
})
